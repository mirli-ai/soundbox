/**
 * The prompt assistant and dubbing's translation share one llama-server: never
 * two at once, neither cut off by the other, and none left after shutdown.
 */

import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { createServer, type Server } from "node:http";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { Config } from "../src/config.js";
import { LlmRuntime } from "../src/llm/runtime.js";
import { LlmService } from "../src/llm/service.js";
import { llmModelSpec, TRANSLATION_MODEL, weightsPath } from "../src/models/llmCatalog.js";

const tick = (ms = 20) => new Promise((r) => setTimeout(r, ms));

describe("sharing the process", () => {
  let dir: string;
  let http: Server;
  let llm: LlmService;
  let log: string[];
  let answer: (() => void) | null;
  let base: string;

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), "mirli-llm-"));
    log = [];
    answer = null;
    // Stands in for llama-server: answers a chat once the test lets it.
    http = createServer((_req, res) => {
      log.push("asked");
      answer = () => {
        log.push("answered");
        res.setHeader("content-type", "application/json");
        res.end(JSON.stringify({ choices: [{ message: { content: "ok" }, finish_reason: "stop" }] }));
      };
    });
    await new Promise<void>((r) => http.listen(0, "127.0.0.1", r));
    base = `http://127.0.0.1:${(http.address() as { port: number }).port}`;

    const config = new Config(dir);
    config.settings.llm_mode = "managed";
    const assistant = llmModelSpec(config.settings.llm_model)!;
    for (const spec of [assistant, TRANSLATION_MODEL]) {
      const path = weightsPath(config.paths.models, spec);
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, "weights");
    }
    const binary = join(dir, "llama-server.exe");
    writeFileSync(binary, "");
    process.env.MIRLI_LLAMA_SERVER_BIN = binary;

    const runtime = {
      ensureRunning: async (_bin: string, model: string) => {
        log.push(model.endsWith(TRANSLATION_MODEL.filename) ? "translator" : "assistant");
        return { baseUrl: base };
      },
      stop: async () => void log.push("stop"),
      touch: () => {},
      isRunning: false,
    };
    llm = new LlmService(config, runtime as unknown as LlmRuntime);
  });
  afterEach(async () => {
    delete process.env.MIRLI_LLAMA_SERVER_BIN;
    http.closeAllConnections();
    await new Promise((r) => http.close(r));
    await rm(dir, { recursive: true, force: true });
  });

  it("lets the assistant finish its answer before swapping models", async () => {
    const chat = llm.chat([{ role: "user", content: "hi" }]);
    while (!answer) await tick(5);
    const translate = llm.withModel(TRANSLATION_MODEL, async () => void log.push("translating"));
    await tick();
    expect(log).not.toContain("translator");
    answer();
    expect(await chat).toBe("ok");
    await translate;
    expect(log.slice(log.indexOf("answered"))).toEqual(["answered", "translator", "translating", "stop"]);
  });

  it("makes the assistant, and a settings change, wait for a translation", async () => {
    let done!: () => void;
    const translate = llm.withModel(TRANSLATION_MODEL, () => new Promise<void>((r) => (done = r)));
    while (!done) await tick(5);
    llm.reconfigure();
    const chat = llm.chat([{ role: "user", content: "hi" }]);
    await tick();
    expect(log).toEqual(["translator"]);
    done();
    await translate;
    while (!answer) await tick(5);
    answer();
    expect(await chat).toBe("ok");
    expect(log.slice(0, 4)).toEqual(["translator", "stop", "stop", "assistant"]);
  });

  it("stops a translation at shutdown and starts nothing after", async () => {
    let done!: () => void;
    const translate = llm.withModel(TRANSLATION_MODEL, () => new Promise<void>((r) => (done = r)));
    while (!done) await tick(5);
    await llm.close();
    expect(log).toEqual(["translator", "stop"]);
    done();
    await translate;
    await expect(llm.withModel(TRANSLATION_MODEL, async () => {})).rejects.toThrow(/shutting down/);
    expect(log.filter((l) => l === "translator")).toHaveLength(1);
  });
});

describe("stopping a model that is still starting", () => {
  it("ends the process and does not try again", async () => {
    const started: ChildProcess[] = [];
    // A process that never answers its health check.
    const fake = ((_bin: string, _args: string[], opts: object) => {
      const proc = spawn(process.execPath, ["-e", "setInterval(() => {}, 1000)"], opts);
      started.push(proc);
      return proc;
    }) as unknown as typeof spawn;
    const runtime = new LlmRuntime(fake);
    const start = runtime.ensureRunning("llama-server", "model.gguf");
    const failed = expect(start).rejects.toThrow(/stopped while it was starting/);
    while (!started.length) await tick(5);
    await runtime.stop();
    await failed;
    expect(started).toHaveLength(1);
    expect(started[0]!.exitCode !== null || started[0]!.signalCode !== null).toBe(true);
  });

  it("starts nothing when a shutdown comes while one model makes way for another", async () => {
    const started: ChildProcess[] = [];
    // Healthy at once, on the port it was given.
    const healthy = `require("http").createServer((q, r) => r.end("ok")).listen(+process.argv[process.argv.indexOf("--port") + 1], "127.0.0.1")`;
    const fake = ((_bin: string, args: string[], opts: object) => {
      const proc = spawn(process.execPath, ["-e", healthy, "--", ...args], opts);
      started.push(proc);
      return proc;
    }) as unknown as typeof spawn;
    const runtime = new LlmRuntime(fake);
    await runtime.ensureRunning("llama-server", "assistant.gguf");
    const swap = expect(runtime.ensureRunning("llama-server", "translator.gguf")).rejects.toThrow(/stopped while/);
    await runtime.stop();
    await swap;
    expect(started).toHaveLength(1);
    expect(runtime.isRunning).toBe(false);

    // An ordinary swap still works.
    await runtime.ensureRunning("llama-server", "assistant.gguf");
    await runtime.ensureRunning("llama-server", "translator.gguf");
    expect(started).toHaveLength(3);
    await runtime.stop();
  });
});

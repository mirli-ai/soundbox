/** audio.cpp stopping, or being replaced, in the middle of its work. Real runtime, stand-in HTTP server. */
import { createServer, type RequestListener, type Server } from "node:http";
import { mkdir, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CancelledJob, LostConnection } from "../src/errors.js";
import { buildFailure, classify } from "../src/failure.js";
import { AudioCppModel, BIN_ENV, catalogById, setComputeDevice } from "../src/models/audiocpp.js";
import { AudioCppRuntime } from "../src/models/audiocppRuntime.js";

const servers: Server[] = [];
afterEach(async () => {
  setComputeDevice("auto");
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  for (const s of servers.splice(0)) await new Promise((resolve) => s.close(resolve));
});

type Running = { exited: unknown; resident: Set<string>; backend: string | null };

/** A runtime whose every process is the same HTTP server. `crash` ends the one running, late, as Windows reports it. */
async function engine(handler: RequestListener) {
  const server = createServer(handler);
  servers.push(server);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  const rt = new AudioCppRuntime();
  const inner = rt as unknown as { running: Running | null };
  const started: (string | null)[] = [];
  vi.spyOn(rt, "capability").mockResolvedValue({ available: true, reason: null, serverPath: "/audiocpp_server" });
  Object.assign(rt, {
    start: async (binaryPath: string, modelsRoot: string, backend: string | null) => {
      started.push(backend);
      const proc = { once: (_: string, done: () => void) => done(), kill() {} };
      return { proc, baseUrl: `http://127.0.0.1:${port}`, binaryPath, modelsRoot, backend, stderrTail: [], exited: null, resident: new Set() };
    },
  });
  const crash = (afterMs: number) => {
    const dying = inner.running!;
    setTimeout(() => {
      dying.exited = { code: 3221226505, signal: null };
      if (inner.running === dying) inner.running = null;
    }, afterMs);
  };
  return { rt, started, crash };
}

async function resident(id: string, rt: AudioCppRuntime) {
  const model = new AudioCppModel(catalogById().get(id)!, "/models", null, "/models/audiocpp", rt);
  Object.assign(model, { model: "/weights.gguf" });
  await (model as unknown as { makeResident(w: string): Promise<void> }).makeResident("/weights.gguf");
  return model as unknown as {
    serverRun(body: Record<string, unknown>, progress?: object): Promise<{ audio?: string } | null>;
    convertOnce(src: string, ref: null, options: Record<string, string>, more: object): Promise<unknown>;
  };
}

describe("when the engine crashes under a request", () => {
  it("reloads and tries once more, though the exit is reported after the request failed", async () => {
    let runs = 0;
    const { rt, started, crash } = await engine((req, res) => {
      if (req.url !== "/v1/tasks/run") return res.end("{}");
      if (++runs > 1) return res.end(JSON.stringify({ audio: "wav" }));
      crash(400);
      req.socket.destroy();
    });
    const model = await resident("audiocpp-chatterbox-turbo", rt);
    expect(await model.serverRun({ text: "Hi" })).toHaveProperty("audio", "wav");
    expect([runs, started.length]).toEqual([2, 2]);
  });

  it("says the engine stopped when the second try fails too", async () => {
    let runs = 0;
    const { rt, crash } = await engine((req, res) => {
      if (req.url !== "/v1/tasks/run") return res.end("{}");
      runs++;
      crash(0);
      req.socket.destroy();
    });
    const model = await resident("audiocpp-chatterbox-turbo", rt);
    const error = await model.serverRun({ text: "Hi" }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(LostConnection);
    expect(buildFailure(error).title).toBe("audio.cpp stopped before it finished");
    expect(runs).toBe(2);
  });

  it("hands a conversion to the CLI, which manages some the server can't", async () => {
    vi.stubEnv(BIN_ENV, process.execPath); // stands in for the CLI: it starts, and refuses the options
    const { rt, crash } = await engine((req, res) => {
      if (req.url !== "/v1/tasks/run") return res.end("{}");
      crash(0);
      req.socket.destroy();
    });
    const model = await resident("audiocpp-rvc", rt);
    const error = await model.convertOnce("in.wav", null, {}, {}).catch((e: unknown) => e);
    expect(error).not.toBeInstanceOf(LostConnection);
    expect(String(error)).toMatch(/exited with code 9/);
  });

  it("doesn't blame Hugging Face for a read that was being streamed", async () => {
    const { rt, crash } = await engine((req, res) => {
      res.setHeader("content-type", "text/event-stream").write("data: {}\n\n");
      setTimeout(() => {
        crash(0);
        req.socket.destroy();
      }, 30);
    });
    const events = await rt.streamSpeech({ model: "x" }, "/models", "cpu", new AbortController().signal);
    const error = await (async () => {
      for await (const _ of events!) void _;
    })().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(LostConnection);
    expect(classify(error)).toBe("no_audio");
  });
});

it("an ordinary failure isn't rendered twice when the device was changed meanwhile", async () => {
  let runs = 0;
  const { rt } = await engine((req, res) => {
    if (req.url !== "/v1/tasks/run") return res.end("{}");
    runs++;
    setComputeDevice("cpu");
    res.writeHead(500).end(JSON.stringify({ error: "bad lyrics" }));
  });
  vi.stubEnv("MIRLI_AUDIOCPP_BACKEND", "");
  const model = await resident("audiocpp-chatterbox-turbo", rt);
  await expect(model.serverRun({ text: "Hi" })).rejects.toThrow("bad lyrics");
  expect(runs).toBe(1);
});

it("a download goes on in the process a changed device starts", async () => {
  let installs = 0;
  let asked = 0;
  const { rt, started } = await engine((req, res) => {
    if (req.url === "/v1/ui/models/install") installs++;
    else if (req.url?.startsWith("/v1/ui/models/install-status")) asked++;
    const done = installs === 2;
    res.end(JSON.stringify({ exit_code: done ? 0 : -1, finished_at_ms: 0, total_bytes: 0, downloaded_bytes: 0, progress_percent: -1, message: "" }));
  });
  const download = rt.installPackage("p", "/models", "cuda");
  await vi.waitFor(() => expect(asked).toBeGreaterThan(0));
  expect([rt.busy, rt.rendering]).toEqual([true, false]);
  await rt.ensureRunning("/models", "cpu");
  await expect(download).resolves.toBe(true);
  expect(started).toEqual(["cuda", "cpu"]); // and not back to the one it began on
  expect([installs, rt.busy]).toEqual([2, false]);
});

describe("the partial folders of a killed process", () => {
  let root = "";
  const part = async (name: string) => {
    await mkdir(join(root, name));
    await writeFile(join(root, name, "model.gguf"), "x");
  };
  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), "mirli-partial-"));
    await part(".ACE-Step-GGUF.old"); // another program's, from before
  });
  afterEach(() => rm(root, { recursive: true, force: true, maxRetries: 5 }));

  /** Downloads, crashes once its first folder is there, and finishes. `during` runs as each install begins. */
  async function crashOnce(during: (install: number) => Promise<void>) {
    let installs = 0;
    let bytes = 0;
    const { rt, crash } = await engine(async (req, res) => {
      if (req.url === "/v1/ui/models/install") await during(++installs);
      else if (installs === 1) bytes++;
      res.end(JSON.stringify({ exit_code: installs === 2 ? 0 : -1, finished_at_ms: 0, total_bytes: 9, downloaded_bytes: 1, progress_percent: -1, message: "" }));
    });
    rt.freeBytes = async () => 1024 ** 4;
    rt.partialStillMs = 50;
    const download = rt.installPackage("turbo", root, "cpu");
    await vi.waitFor(() => expect(bytes).toBe(2), { timeout: 3000 });
    crash(0);
    await expect(download).resolves.toBe(true);
    await new Promise((resolve) => setTimeout(resolve, 300));
    return (await readdir(root)).sort();
  }

  it("are removed when they are its own", async () => {
    const left = await crashOnce((n) => part(`.ACE-Step-GGUF.ours${n}`));
    expect(left).toEqual([".ACE-Step-GGUF.old", ".ACE-Step-GGUF.ours2"]); // ours2 is the new engine's to clear
  });

  it("all stay when another program began a download at the same time, even one that stalled", async () => {
    const left = await crashOnce(async (n) => {
      if (n === 1) await part(".ACE-Step-GGUF.theirs");
      await part(`.ACE-Step-GGUF.ours${n}`);
    });
    expect(left).toEqual([".ACE-Step-GGUF.old", ".ACE-Step-GGUF.ours1", ".ACE-Step-GGUF.ours2", ".ACE-Step-GGUF.theirs"]);
  });
});

it("two requests after a crash start one process", async () => {
  const { rt, started, crash } = await engine((_req, res) => res.end("{}"));
  await rt.ensureRunning("/models", "cpu");
  crash(0);
  await vi.waitFor(() => expect(rt.isRunning).toBe(false));
  const urls = await Promise.all([rt.ensureRunning("/models", "cpu"), rt.ensureRunning("/models", "cpu")]);
  expect(urls[0]).toBe(urls[1]);
  expect(started).toHaveLength(2); // the first one, and its replacement
});

it("a job cancelled while the crash is being reported isn't loaded again", async () => {
  let runs = 0;
  const { rt, started, crash } = await engine((req, res) => {
    if (req.url !== "/v1/tasks/run") return res.end("{}");
    runs++;
    crash(300);
    req.socket.destroy();
  });
  const model = await resident("audiocpp-chatterbox-turbo", rt);
  const handle = { cancelled: false };
  const progress = Object.assign(() => {}, { handle });
  const job = model.serverRun({ text: "Hi" }, progress).catch((e: unknown) => e);
  await vi.waitFor(() => expect(runs).toBe(1));
  handle.cancelled = true;
  expect(await job).toBeInstanceOf(CancelledJob);
  expect([runs, started.length]).toEqual([1, 1]);
});

it("an answer that can't be read fails that request and leaves the engine running", async () => {
  const { rt } = await engine((_req, res) => res.end("<html>"));
  await expect(rt.runTask({ model: "x" }, "/models", "cpu")).rejects.toThrow("could not be read");
  expect(rt.isRunning).toBe(true);
});

describe("an engine that drops the connection and never exits", () => {
  it("is stopped, and the request tried on a new one", async () => {
    let runs = 0;
    const { rt, started } = await engine((req, res) => {
      if (req.url !== "/v1/tasks/run") return res.end("{}");
      if (++runs > 1) return res.end(JSON.stringify({ audio: "wav" }));
      req.socket.destroy();
    });
    rt.exitWaitMs = 100;
    const model = await resident("audiocpp-chatterbox-turbo", rt);
    expect(await model.serverRun({ text: "Hi" })).toHaveProperty("audio", "wav");
    expect([runs, started.length]).toEqual([2, 2]);
  });

  it.each(["before", "after"])("is stopped when it fails a stream %s the first answer", async (when) => {
    const { rt } = await engine((req, res) => {
      if (when === "after") res.setHeader("content-type", "text/event-stream").write("data: {}\n\n");
      setTimeout(() => req.socket.destroy(), 30);
    });
    rt.exitWaitMs = 100;
    const read = async () => {
      for await (const _ of (await rt.streamSpeech({ model: "x" }, "/models", "cpu", new AbortController().signal))!) void _;
    };
    await expect(read()).rejects.toThrow("stopped answering");
    expect([rt.isRunning, rt.busy]).toEqual([false, false]);
  });
});

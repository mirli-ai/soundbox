import { createServer, type RequestListener, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ModelError, RenderTimeout } from "../src/errors.js";
import { classify } from "../src/failure.js";
import { AudioCppRuntime } from "../src/models/audiocppRuntime.js";
import { ModelManager } from "../src/models/manager.js";

let server: Server | undefined;
afterEach(async () => {
  vi.restoreAllMocks();
  if (server) await new Promise<void>((resolve, reject) => server!.close((err) => err ? reject(err) : resolve()));
  server = undefined;
});

/** Its process is whatever listens on `port`, already reported dead so that nothing waits for it. */
function serveFrom(runtime: AudioCppRuntime, port: number, running = {}) {
  vi.spyOn(runtime as unknown as { ensureServer: () => Promise<unknown> }, "ensureServer").mockResolvedValue({
    baseUrl: `http://127.0.0.1:${port}`, stderrTail: [], exited: { code: 1, signal: null }, ...running,
  });
}

async function endpoint() {
  const bodies: Record<string, unknown>[] = [];
  server = createServer(async (req, res) => {
    const chunks: Buffer[] = [];
    for await (const chunk of req) chunks.push(Buffer.from(chunk));
    const body = JSON.parse(Buffer.concat(chunks).toString());
    bodies.push(body);
    expect(req.url).toBe("/v1/tasks/run");
    res.setHeader("content-type", "application/json");
    if (body.family === "fish_audio" && !body.options?.reference_text) {
      res.writeHead(500).end(JSON.stringify({ error: "requires reference_text option" }));
    } else res.end(JSON.stringify({ audio: "wav", sample_rate: 44100, channels: 1 }));
  });
  await new Promise<void>((resolve) => server!.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Missing port");
  const runtime = new AudioCppRuntime();
  serveFrom(runtime, address.port);
  return { runtime, bodies };
}

describe("audio.cpp task HTTP serialization", () => {
  it("translates request_options to the runtime's options map, preserving voice_ref", async () => {
    const { runtime, bodies } = await endpoint();
    const body = { model: "fish", family: "fish_audio", task: "tts", text: "New speech.",
      voice_ref: "C:/voices/reference.wav", request_options: { reference_text: "Exact words." } };
    await expect(runtime.runTask(body, "/models", "cpu")).resolves.toHaveProperty("audio");
    expect(bodies[0]).toEqual({ model: "fish", family: "fish_audio", task: "tts", text: "New speech.",
      voice_ref: "C:/voices/reference.wav", options: { reference_text: "Exact words." } });
    expect(body).toHaveProperty("request_options"); // caller's object is untouched
  });

  it("preserves other families' parameters and requests without options", async () => {
    const { runtime, bodies } = await endpoint();
    await runtime.runTask({ model: "chatterbox", voice_id: "alice", seed: 42,
      request_options: { exaggeration: "0.7" } }, "/models", "cpu");
    expect(bodies[0]).toEqual({ model: "chatterbox", voice_id: "alice", seed: 42,
      options: { exaggeration: "0.7" } });
    const separation = { model: "demucs", task: "sep", audio: "C:/source.wav" };
    await runtime.runTask(separation, "/models", "cpu");
    expect(bodies[1]).toEqual(separation);
  });
});

describe("a render that goes wrong", () => {
  async function serve(handler: RequestListener) {
    server = createServer(handler);
    await new Promise<void>((resolve) => server!.listen(0, "127.0.0.1", resolve));
    const { port } = server.address() as AddressInfo;
    const runtime = new AudioCppRuntime();
    serveFrom(runtime, port);
    return runtime;
  }

  it("is stopped at its own time limit, and says so", async () => {
    const runtime = await serve(() => {}); // never answers
    runtime.runTimeoutS = 0.1;
    const stop = vi.spyOn(runtime, "stop").mockResolvedValue();
    const failed = runtime.runTask({ model: "x" }, "/models", "cpu");
    await expect(failed).rejects.toThrow(RenderTimeout);
    await expect(failed).rejects.toThrow("did not finish within 0.1s");
    expect(stop).toHaveBeenCalledOnce();
  });

  it("isn't blamed on Hugging Face when audio.cpp dies", async () => {
    const runtime = await serve((req) => void req.socket.destroy());
    const error = await runtime.runTask({ model: "x" }, "/models", "cpu").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ModelError);
    expect(classify(error)).toBe("no_audio");
  });

  it("names the memory that ran out", async () => {
    const runtime = await serve((_req, res) =>
      res.writeHead(500).end(JSON.stringify({ error: { message: "failed to allocate VibeVoice decoder prefill graph" } })));
    serveFrom(runtime, (server!.address() as AddressInfo).port, { backend: "cuda" });
    const error = await runtime.runTask({ model: "x" }, "/models", "cuda").catch((e: unknown) => e);
    expect(classify(error)).toBe("gpu_oom");
  });

  it("does not use Node's fetch, which gives up after five minutes", async () => {
    const runtime = await serve((_req, res) => res.end(JSON.stringify({ audio: "wav" })));
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("fetch failed"));
    await expect(runtime.runTask({ model: "x" }, "/models", "cpu")).resolves.toHaveProperty("audio");
  });

  it("isn't stopped as idle while it works, however long that takes", async () => {
    let answer = () => {};
    const runtime = await serve((_req, res) => void (answer = () => res.end(JSON.stringify({ audio: "wav" }))));
    Object.assign(runtime, { running: { backend: "cpu", stderrTail: [], exited: null, resident: new Set() } });
    const stop = vi.spyOn(runtime, "stop").mockResolvedValue();
    const done = runtime.runTask({ model: "x" }, "/models", "cpu");
    await vi.waitFor(() => expect(runtime.busy).toBe(true));
    Object.assign(runtime, { lastUsed: 0 });
    expect(await runtime.maybeAutoStop(10)).toBe(false);
    answer();
    await done;
    expect(runtime.busy).toBe(false);
    expect(await runtime.maybeAutoStop(10)).toBe(false); // ten minutes from the end, not the start
    Object.assign(runtime, { lastUsed: 0 });
    expect(await runtime.maybeAutoStop(10)).toBe(true);
    expect(stop).toHaveBeenCalledOnce();
  });

  it("keeps its model loaded while it works", async () => {
    const models = new ModelManager("/models", null);
    const unload = vi.spyOn(models, "unload").mockResolvedValue(null);
    Object.assign(models, { _resident: "x", lastUsed: 0 });
    Object.assign(models.runtime, { working: 1 });
    expect(await models.maybeAutoUnload(10)).toBe(false);
    expect(unload).not.toHaveBeenCalled();
    Object.assign(models.runtime, { working: 0 });
    Object.assign(models, { lastUsed: 0 });
    expect(await models.maybeAutoUnload(10)).toBe(true);
  });
});

describe.each(["streamTask", "streamSpeech"] as const)("%s", (route) => {
  async function serve(handler: RequestListener) {
    server = createServer(handler);
    await new Promise<void>((resolve) => server!.listen(0, "127.0.0.1", resolve));
    const { port } = server.address() as AddressInfo;
    const runtime = new AudioCppRuntime();
    serveFrom(runtime, port);
    vi.spyOn(runtime, "stop").mockResolvedValue();
    return runtime;
  }
  const start = (runtime: AudioCppRuntime, signal = new AbortController().signal) =>
    runtime[route]({ model: "x", family: "f", text: "Hi" }, "/models", "cpu", signal);

  it("counts as work before the first answer, until the last", async () => {
    let answer = () => {};
    const runtime = await serve((_req, res) => void (answer = () => res.setHeader("content-type", "text/event-stream").end("")));
    const opening = start(runtime);
    await vi.waitFor(() => expect(runtime.busy).toBe(true));
    await new Promise((resolve) => setTimeout(resolve, 30));
    answer();
    for await (const _ of (await opening)!) void _;
    expect(runtime.busy).toBe(false);
  });

  it("is let go when it is refused, or left before it is heard", async () => {
    const refused = await serve((_req, res) => res.writeHead(500).end("no"));
    await expect(start(refused)).rejects.toThrow("HTTP 500");
    expect(refused.busy).toBe(false);
    await new Promise((resolve) => server!.close(resolve));

    const left = new AbortController();
    const runtime = await serve((_req, res) => res.setHeader("content-type", "text/event-stream").flushHeaders());
    await start(runtime, left.signal);
    expect(runtime.busy).toBe(true);
    left.abort();
    expect(runtime.busy).toBe(false);
  });

  it("gives up when the server goes quiet", async () => {
    const runtime = await serve(() => {});
    runtime.runTimeoutS = 0.1;
    await expect(start(runtime)).rejects.toThrow("sent nothing");
    expect(runtime.busy).toBe(false);
  });
});

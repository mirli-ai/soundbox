/** audio.cpp stopping, or being replaced, in the middle of its work. Real runtime, stand-in HTTP server. */
import { createServer, type RequestListener, type Server } from "node:http";
import { mkdir, mkdtemp, readdir, rm } from "node:fs/promises";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, describe, expect, it, vi } from "vitest";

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
  /** What each process was doing when it was stopped. */
  const stopped: string[] = [];
  vi.spyOn(rt, "capability").mockResolvedValue({ available: true, reason: null, serverPath: "/audiocpp_server" });
  Object.assign(rt, {
    start: async (binaryPath: string, modelsRoot: string, backend: string | null) => {
      started.push(backend);
      const proc = { once: (_: string, done: () => void) => done(), kill: () => void stopped.push(rt.busy ? "busy" : "idle") };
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
  return { rt, started, stopped, crash };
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

/** What audio.cpp says about a download. */
const installing = (done: boolean) =>
  JSON.stringify({ exit_code: done ? 0 : -1, finished_at_ms: 0, total_bytes: 9, downloaded_bytes: 1, progress_percent: -1, message: "" });

it("a changed device waits for a download to finish", async () => {
  let done = false;
  let asked = 0;
  const { rt, started } = await engine((req, res) => {
    if (req.url?.startsWith("/v1/ui/models/install-status")) asked++;
    res.end(installing(done));
  });
  rt.freeBytes = async () => 1024 ** 4;
  const download = rt.installPackage("p", "/models", "cuda");
  await vi.waitFor(() => expect(asked).toBeGreaterThan(0));
  await rt.ensureRunning("/models", "cpu");
  await rt.unloadModel("m", "/models", "cpu");
  expect(started).toEqual(["cuda"]);
  done = true;
  await expect(download).resolves.toBe(true);
  await rt.ensureRunning("/models", "cpu");
  expect(started).toEqual(["cuda", "cpu"]);
});

it("a download cut off by a crash starts again, and no partial folder is removed", async () => {
  const root = await mkdtemp(join(tmpdir(), "mirli-partial-"));
  const said = vi.spyOn(process.stderr, "write").mockReturnValue(true);
  let installs = 0;
  let asked = 0;
  const { rt, started, crash } = await engine(async (req, res) => {
    if (req.url === "/v1/ui/models/install") {
      // Another program's begins at the same moment, and then goes quiet.
      if (++installs === 1) await mkdir(join(root, ".ACE-Step-GGUF.theirs"));
      await mkdir(join(root, `.ACE-Step-GGUF.ours${installs}`));
    } else asked++;
    res.end(installing(installs === 2));
  });
  rt.freeBytes = async () => 1024 ** 4;
  try {
    const download = rt.installPackage("turbo", root, "cpu");
    await vi.waitFor(() => expect(asked).toBeGreaterThan(0));
    crash(0);
    await expect(download).resolves.toBe(true);
    expect((await readdir(root)).sort()).toEqual([".ACE-Step-GGUF.ours1", ".ACE-Step-GGUF.ours2", ".ACE-Step-GGUF.theirs"]);
    expect([installs, started.length]).toEqual([2, 2]);
    expect(said.mock.calls.join()).toContain(".ACE-Step-GGUF.ours1");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

it("a render goes to the CLI while a download holds the server on the old device, then back", async () => {
  vi.stubEnv("MIRLI_AUDIOCPP_BACKEND", "");
  setComputeDevice("cpu");
  let done = false;
  let asked = 0;
  const { rt, started } = await engine((req, res) => {
    if (req.url?.startsWith("/v1/ui/models/install-status")) asked++;
    res.end(req.url?.startsWith("/v1/ui/") ? installing(done) : JSON.stringify({ audio: "wav" }));
  });
  rt.freeBytes = async () => 1024 ** 4;
  const download = rt.installPackage("p", "/models/audiocpp", "cuda");
  await vi.waitFor(() => expect(asked).toBeGreaterThan(0));
  const model = await resident("audiocpp-chatterbox-turbo", rt);
  expect(await model.serverRun({ text: "Hi" })).toBeNull(); // the CLI's turn
  expect(started).toEqual(["cuda"]);
  done = true;
  await download;
  expect(await model.serverRun({ text: "Hi" })).toHaveProperty("audio", "wav");
  expect(started).toEqual(["cuda", "cpu"]);
});

it("a download cut off by a crash starts again on the device chosen since", async () => {
  let installs = 0;
  let asked = 0;
  const { rt, started, crash } = await engine((req, res) => {
    if (req.url === "/v1/ui/models/install") installs++;
    else asked++;
    res.end(installing(installs === 2));
  });
  rt.freeBytes = async () => 1024 ** 4;
  const download = rt.installPackage("p", "/models", "cuda");
  await vi.waitFor(() => expect(asked).toBeGreaterThan(0));
  expect(rt.heldByDownload("cpu")).toBe(true);
  crash(0);
  await expect(download).resolves.toBe(true);
  expect(started).toEqual(["cuda", "cpu"]);
});

describe("two models folders at once", () => {
  it("doesn't stop the first one's render or load under it", async () => {
    const { rt, started, stopped } = await engine((_req, res) => void setTimeout(() => res.end("{}"), 100));
    await Promise.all([rt.runTask({ model: "m" }, "/a", "cpu"), rt.ensureRunning("/b", "cpu")]);
    await Promise.all([
      rt.loadModel({ id: "m", path: "/m", family: "f", task: "tts" }, "/c", "cpu"),
      rt.ensureRunning("/d", "cpu"),
    ]);
    expect(started.length).toBe(3); // /b was asked for during the render, and waits for the next request
    expect(stopped).not.toContain("busy");
  });

  it("downloads only to its own", async () => {
    const roots: unknown[] = [];
    let rendering = true;
    const { rt } = await engine((req, res) => {
      if (req.url === "/v1/ui/models/install") roots.push((rt as unknown as { running: { modelsRoot: string } }).running.modelsRoot);
      if (req.url !== "/v1/tasks/run") return void res.end(installing(true));
      setTimeout(() => ((rendering = false), res.end("{}")), 300);
    });
    rt.freeBytes = async () => 1024 ** 4;
    const render = rt.runTask({ model: "m" }, "/a", "cpu");
    await vi.waitFor(() => expect(rt.rendering).toBe(true));
    const said: string[] = [];
    await rt.installPackage("p", "/b", "cpu", (_f, message) => said.push(message));
    await render;
    expect([roots, rendering, said[0]]).toEqual([["/b"], false, "Waiting for a render to finish"]);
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

  it.each(["a download", "a model load", "a render that outlives the listener"])("is kept for %s", async (work) => {
    let release = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    let streams = 0;
    const { rt, started } = await engine(async (req, res) => {
      if (req.url === "/v1/tasks/stream") return void (streams++, setTimeout(() => req.socket.destroy(), 30));
      if (req.url?.startsWith("/v1/ui/")) return res.end(installing(streams > 1));
      await held;
      res.end("{}");
    });
    rt.exitWaitMs = 300;
    rt.freeBytes = async () => 1024 ** 4;
    await rt.ensureRunning("/models", "cpu");
    const other =
      work === "a download"
        ? rt.installPackage("p", "/models", "cpu")
        : work === "a model load"
          ? rt.loadModel({ id: "m", path: "/m", family: "f", task: "tts" }, "/models", "cpu")
          : rt.runTask({ model: "m" }, "/models", "cpu");
    await vi.waitFor(() => expect(rt.busy).toBe(true));
    const listener = new AbortController();
    if (work.startsWith("a render")) setTimeout(() => listener.abort(), 150); // during the wait for its exit
    await expect(rt.streamTask({ model: "m" }, "/models", "cpu", listener.signal)).rejects.toThrow();
    expect([rt.isRunning, started.length]).toEqual([true, 1]);
    streams = 2;
    release();
    await other;
  });
});

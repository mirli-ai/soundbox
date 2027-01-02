/**
 * The speech WebSockets: `GET /api/speak/socket` and ElevenLabs'
 * `stream-input`, with a real client over real sockets. No model runs: the
 * service's stream is scripted.
 */

import { spawnSync } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { connect, type AddressInfo } from "node:net";
import { request as httpRequest } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { FastifyInstance } from "fastify";
import { WebSocket, type ClientOptions } from "ws";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { buildApp } from "../src/app.js";
import { Config } from "../src/config.js";
import { GpuBusy, ModelError } from "../src/errors.js";
import { registerIdleExit } from "../src/idle.js";
import type { ModelInfo, SpeakStreamRequest } from "../src/schemas.js";
import type { SpeakStreamEvent } from "../src/service.js";
import { shouldUpgrade } from "../src/sockets/server.js";
import { MAX_READING, MAX_SESSIONS, sessions } from "../src/sockets/session.js";

const MODEL = "endpoint:talk";
const TOKEN = "test-token-for-sockets";
const NATIVE = "/api/speak/socket";
const ELEVEN = "/elevenlabs/v1/text-to-speech/alloy/stream-input";
const PCM = "output_format=pcm_24000";
/** Any 16 bytes, for a handshake written by hand. */
const NONCE = Buffer.alloc(16).toString("base64");
const hasFfmpeg = spawnSync("ffmpeg", ["-version"], { stdio: "ignore" }).status === 0;

type Json = Record<string, unknown>;
type Script = (req: SpeakStreamRequest, signal: AbortSignal) => AsyncGenerator<SpeakStreamEvent>;

/** 100 ms of sound at 24 kHz for each read. */
const PIECE = Buffer.alloc(4800, 1);
async function* says(): AsyncGenerator<SpeakStreamEvent> {
  yield { kind: "start", sampleRate: 24_000, channels: 1 };
  yield { kind: "audio", pcm: PIECE, frames: 2400 };
  yield { kind: "done", durationS: 0.1, ttftMs: 1, modelTtftMs: 1, soundId: null };
}

/** One piece, then nothing until it is stopped. */
function endless(stopped: string[]): Script {
  return async function* (req, signal) {
    yield { kind: "start", sampleRate: 24_000, channels: 1 };
    yield { kind: "audio", pcm: PIECE, frames: 2400 };
    await new Promise((resolve) => signal.addEventListener("abort", resolve, { once: true }));
    stopped.push(req.text);
  };
}

class Client {
  readonly frames: (Json | Buffer)[] = [];
  closed: { code: number; reason: string } | null = null;

  private constructor(readonly ws: WebSocket) {
    ws.on("message", (data, binary) => this.frames.push(binary ? (data as Buffer) : (JSON.parse(String(data)) as Json)));
    ws.on("close", (code, reason) => (this.closed = { code, reason: String(reason) }));
    ws.on("error", () => {});
  }

  static open(url: string, options?: ClientOptions): Promise<Client> {
    const ws = new WebSocket(url, options);
    const client = new Client(ws);
    return new Promise((resolve, reject) => {
      ws.once("open", () => resolve(client));
      ws.once("unexpected-response", (_req, res) => {
        let body = "";
        res.on("data", (b) => (body += b)).on("end", () => reject(Object.assign(new Error(`HTTP ${res.statusCode}`), { status: res.statusCode, body })));
      });
      ws.once("error", reject);
    });
  }

  send(...messages: unknown[]): this {
    for (const m of messages) this.ws.send(typeof m === "string" ? m : JSON.stringify(m));
    return this;
  }

  json(): Json[] {
    return this.frames.filter((f): f is Json => !Buffer.isBuffer(f));
  }

  /** The order of everything received, audio folded to "pcm". */
  order(): string[] {
    return this.frames
      .map((f) => (Buffer.isBuffer(f) ? "pcm" : [f["type"], f["id"]].filter(Boolean).join(" ")))
      .filter((t, i, all) => t !== "pcm" || all[i - 1] !== "pcm");
  }

  until(match: (f: Json) => boolean): Promise<Json> {
    return vi.waitFor(() => {
      const found = this.json().find(match);
      if (!found) throw new Error(`not yet; got ${JSON.stringify(this.json())} ${JSON.stringify(this.closed)}`);
      return found;
    }, 4000);
  }

  type(type: string, id?: string): Promise<Json> {
    return this.until((f) => f["type"] === type && (id === undefined || f["id"] === id));
  }

  untilClosed(timeout = 4000): Promise<{ code: number; reason: string }> {
    return vi.waitFor(() => {
      if (!this.closed) throw new Error("still open");
      return this.closed;
    }, timeout);
  }

  audio(): Buffer {
    return Buffer.concat(this.json().flatMap((f) => (typeof f["audio"] === "string" ? [Buffer.from(f["audio"], "base64")] : [])));
  }
}

describe("speech sockets", () => {
  let app: FastifyInstance;
  let dataDir: string;
  let port = 0;
  let clients: Client[] = [];
  const spoken: SpeakStreamRequest[] = [];

  const script = (run: Script) =>
    vi.spyOn(app.soundbox, "speakStream").mockImplementation((req, signal) => {
      spoken.push(req);
      return run(req, signal);
    });
  const open = async (path: string, options?: ClientOptions) => {
    const client = await Client.open(`ws://127.0.0.1:${port}${path}`, options);
    clients.push(client);
    return client;
  };
  const configured = async () => {
    const client = (await open(NATIVE)).send({ type: "config", model: MODEL, voice_id: null });
    await client.type("ready");
    return client;
  };
  const texts = () => spoken.map((r) => r.text);

  beforeAll(async () => {
    dataDir = await mkdtemp(join(tmpdir(), "mirli-sockets-test-"));
    app = buildApp(new Config(dataDir), { serveUi: false });
    await app.listen({ port: 0, host: "127.0.0.1" });
    port = (app.server.address() as AddressInfo).port;
    const made = await app.inject({
      method: "PUT",
      url: "/api/endpoints/talk",
      payload: {
        name: "Stub speech",
        task: "speech",
        url: "http://127.0.0.1:9/speech",
        body_template: '{"input": "{{text}}", "voice": "{{voice}}"}',
        voices: ["alloy", "nova"],
      },
    });
    expect(made.statusCode, made.body).toBe(200);
  });

  beforeEach(async () => {
    const real = await app.soundbox.listModels();
    vi.spyOn(app.soundbox, "listModels").mockResolvedValue(
      real.map((m) => (m.id === MODEL ? ({ ...m, supports: { ...m.supports, streaming: true } } as ModelInfo) : m)),
    );
    script(says);
  });

  afterEach(async () => {
    for (const c of clients) c.ws.terminate();
    clients = [];
    await vi.waitFor(() => expect(sessions.size).toBe(0));
    vi.restoreAllMocks();
    spoken.length = 0;
  });

  afterAll(async () => {
    await app.close();
    await rm(dataDir, { recursive: true, force: true });
  });

  /* ------------------------------------------------------------ handshake */

  describe.each([NATIVE, `${ELEVEN}?${PCM}`])("%s", (path) => {
    it.each([
      ["another site", { origin: "https://example.com" }],
      ["a sandboxed page", { origin: "null" }],
      ["a cross-site request", { headers: { "sec-fetch-site": "cross-site" } }],
      ["a rebound host name", { headers: { host: "evil.example" } }],
    ])("refuses %s before the socket opens", async (_name, options) => {
      await expect(open(path, options)).rejects.toMatchObject({ status: 403 });
      expect(sessions.size).toBe(0);
    });

    it("accepts a page this server served", async () => {
      await open(path, { origin: `http://127.0.0.1:${port}` });
    });

    it("answers an ordinary request with 426", async () => {
      expect((await app.inject({ method: "GET", url: path })).statusCode).toBe(426);
    });

    it("closes on a message that is not JSON, one that is binary, and one that is too big", async () => {
      const text = (await open(path)).send("{nope");
      expect((await text.untilClosed()).code).toBe(1008);
      const binary = await open(path);
      binary.ws.send(Buffer.from('{"text":"hi"}'));
      expect((await binary.untilClosed()).code).toBe(1008);
      const big = (await open(path)).send({ text: "a".repeat(70_000) });
      expect((await big.untilClosed()).code).toBe(1009);
      expect(spoken).toEqual([]);
    });
  });

  it("limits how many are open", async () => {
    for (let i = 0; i < MAX_SESSIONS; i++) await open(NATIVE);
    expect((await (await open(NATIVE)).untilClosed()).code).toBe(1013);
    clients[0]!.ws.close();
    await vi.waitFor(() => expect(sessions.size).toBe(MAX_SESSIONS - 1));
    await configured();
  });

  it("leaves other requests that offer an upgrade alone", async () => {
    // Java's HttpClient sends this on every plain HTTP request.
    const headers = { connection: "Upgrade", upgrade: "h2c", "content-type": "application/json" };
    expect(shouldUpgrade({ headers, url: NATIVE } as never)).toBe(false);
    const status = await new Promise<number | undefined>((resolve, reject) => {
      const req = httpRequest({ port, host: "127.0.0.1", path: "/api/settings", method: "PATCH", headers }, (res) => {
        res.resume();
        resolve(res.statusCode);
      });
      req.on("error", reject);
      req.end(JSON.stringify({ trim_silence: true }));
    });
    expect(status).toBe(200);
    await expect(open("/api/models")).rejects.toMatchObject({ status: 200 });
  });

  /* --------------------------------------------------------------- native */

  it("reads each sentence as it is completed", async () => {
    const client = (await configured()).send({ type: "text", id: "u1", text: "Sure, I can" }, { type: "text", id: "u1", text: " help. Here" });
    await client.type("start", "u1");
    expect(texts()).toEqual(["Sure, I can help."]);
    client.send({ type: "text", id: "u1", text: " it is", flush: true });
    const done = await client.type("done", "u1");
    expect(texts()).toEqual(["Sure, I can help.", "Here it is"]);
    expect(client.order()).toEqual(["ready", "start u1", "pcm", "done u1"]);
    expect(client.json()[1]).toEqual({ type: "start", id: "u1", sample_rate: 24_000, channels: 1, encoding: "pcm_s16le" });
    expect(done).toMatchObject({ duration_s: 0.2, ttft_ms: expect.any(Number) });
    expect(client.frames.filter((f) => Buffer.isBuffer(f))).toHaveLength(2);
  });

  it("passes the config on, and a later one applies to the next utterance", async () => {
    const client = await open(NATIVE);
    client.send(
      { type: "config", model: MODEL, voice_id: "nova", seed: 7, read_numbers: "off", request_options: { temperature: "0.5" } },
      { type: "text", id: "a", text: "One.", flush: true },
      { type: "config", model: MODEL, voice_id: "alloy" },
      { type: "text", id: "b", text: "Two.", flush: true },
    );
    await client.type("done", "b");
    expect(spoken[0]).toMatchObject({ voice_id: "nova", seed: 7, read_numbers: "off", request_options: { temperature: "0.5" }, save: false });
    expect(spoken[1]).toMatchObject({ voice_id: "alloy" });
    expect(spoken[1]!.seed).toBeUndefined();
  });

  it("finishes one utterance before the next starts", async () => {
    const client = (await configured()).send(
      { type: "text", id: "a", text: "One. And a half" },
      { type: "text", id: "b", text: "Two.", flush: true },
    );
    await client.type("done", "b");
    expect(client.order()).toEqual(["ready", "start a", "pcm", "done a", "start b", "pcm", "done b"]);
    expect(texts()).toEqual(["One.", "And a half", "Two."]);
  });

  it("stops the model on cancel, drops the rest, and carries on", async () => {
    const stopped: string[] = [];
    script(endless(stopped));
    const client = (await configured()).send({ type: "text", id: "a", text: "First one. Second one. Third" });
    await client.type("start", "a");
    client.send({ type: "cancel", id: "a" }, { type: "text", id: "a", text: " late words. ", flush: true });
    await client.type("cancelled", "a");
    await vi.waitFor(() => expect(stopped).toEqual(["First one."]));
    script(says);
    client.send({ type: "text", id: "b", text: "New.", flush: true });
    await client.type("done", "b");
    expect(texts()).toEqual(["First one.", "New."]);
    expect(client.order()).toEqual(["ready", "start a", "pcm", "cancelled a", "start b", "pcm", "done b"]);
  });

  it("ignores late text for a cancelled utterance once the next has begun", async () => {
    const client = (await configured()).send(
      { type: "text", id: "a", text: "Old wor" },
      { type: "cancel", id: "a" },
      { type: "text", id: "b", text: "Hello wor" },
      { type: "text", id: "a", text: "ds. " },
      { type: "text", id: "b", text: "ld.", flush: true },
    );
    await client.type("done", "b");
    expect(texts()).toEqual(["Hello world."]);
    expect(client.json().filter((f) => f["type"] === "error")).toEqual([]);
  });

  it("limits how many configs and cancelled sentences can wait", async () => {
    script(endless([]));
    const configs = (await configured()).send({ type: "text", id: "a", text: "A story. " });
    await configs.type("start", "a");
    for (let i = 0; i < 9; i++) configs.send({ type: "config", model: MODEL });
    expect((await configs.untilClosed()).code).toBe(1008);
    expect(configs.json().at(-1)).toMatchObject({ code: "queue_full" });

    const texts = (await configured()).send({ type: "text", id: "a", text: "A story. " }, { type: "text", id: "b", text: "x" });
    await texts.type("start", "a");
    for (let i = 0; i < 6; i++) texts.send({ type: "text", id: `c${i}`, text: "Hi. ".repeat(3000) }, { type: "cancel", id: `c${i}` });
    expect((await texts.untilClosed()).code).toBe(1008);
  });

  it("stops the model at once on a message that is too big", async () => {
    const stopped: string[] = [];
    script(endless(stopped));
    const client = (await configured()).send({ type: "text", id: "a", text: "A story. " });
    await client.type("start", "a");
    // A client that never answers the close.
    client.ws.pause();
    client.send({ type: "text", id: "a", text: "x".repeat(70_000) });
    await vi.waitFor(() => expect(stopped).toEqual(["A story."]), 2000);
    client.ws.terminate();
  });

  it("adds a pause that ends the text", async () => {
    const client = (await configured()).send({ type: "text", id: "a", text: "Hello there. [pause 1.5s]", flush: true });
    expect((await client.type("done", "a"))["duration_s"]).toBeCloseTo(1.6, 3);
    expect(spoken.map((r) => r.text)).toEqual(["Hello there."]);
    client.send({ type: "text", id: "b", text: "[pause 1s]", flush: true });
    expect((await client.type("done", "b"))["ttft_ms"]).toBeLessThan(5000);
  });

  it("reads an utterance with the config that came before it", async () => {
    const client = (await configured()).send(
      { type: "text", id: "a", text: "Hello wor" },
      { type: "config", model: MODEL, seed: 9 },
      { type: "text", id: "a", text: "ld.", flush: true },
      { type: "text", id: "b", text: "Next.", flush: true },
    );
    await client.type("done", "b");
    expect(spoken.map((r) => r.seed === 9)).toEqual([false, true]);
  });

  it("stops the model when the client goes away", async () => {
    const stopped: string[] = [];
    script(endless(stopped));
    const client = (await configured()).send({ type: "text", id: "a", text: "A story. " });
    await client.type("start", "a");
    client.ws.terminate();
    await vi.waitFor(() => expect(stopped).toEqual(["A story."]));
    await vi.waitFor(() => expect(sessions.size).toBe(0));
  });

  it("says when the GPU is busy, and waits for it once an utterance has started", async () => {
    let busy = 1;
    script(async function* () {
      if (busy-- > 0) throw new GpuBusy("The GPU is busy.", 12);
      yield* says();
    });
    const client = (await configured()).send({ type: "text", id: "a", text: "One. ", flush: true });
    expect(await client.type("error", "a")).toMatchObject({ code: "busy", retry_after_s: 12 });
    client.send({ type: "text", id: "b", text: "Two. " });
    await client.type("start", "b");
    busy = 2;
    client.send({ type: "text", id: "b", text: "Three.", flush: true });
    await client.type("done", "b");
    expect(client.json().filter((f) => f["type"] === "error")).toHaveLength(1);
  });

  it("keeps the socket after a model error, and says which utterance failed", async () => {
    script(async function* () {
      throw new ModelError("It broke.");
    });
    const client = (await configured()).send({ type: "text", id: "a", text: "One. Two. Three.", flush: true });
    expect(await client.type("error", "a")).toMatchObject({ message: expect.stringContaining("It broke.") });
    script(says);
    client.send({ type: "text", id: "b", text: "Fine.", flush: true });
    await client.type("done", "b");
    expect(texts()).toEqual(["One.", "Fine."]);
  });

  it("refuses a config it cannot read with, and text with no config", async () => {
    const client = (await open(NATIVE)).send({ type: "text", id: "a", text: "Hi.", flush: true });
    expect(await client.type("error", "a")).toMatchObject({ code: "no_config" });
    client.send({ type: "config", model: "nope" });
    await client.until((f) => f["code"] === "model_not_found");
    vi.spyOn(app.soundbox, "listModels").mockResolvedValue([
      { id: MODEL, name: "Stub", task: "tts", supports: { streaming: false } } as ModelInfo,
    ]);
    client.send({ type: "config", model: MODEL });
    await client.until((f) => f["code"] === "unsupported");
    expect(client.closed).toBeNull();
  });

  it("refuses a used id, an unknown message, and too much text", async () => {
    const client = (await configured()).send({ type: "text", id: "a", text: "Hi.", flush: true });
    await client.type("done", "a");
    client.send({ type: "text", id: "a", text: "Again.", flush: true });
    expect(await client.type("error", "a")).toMatchObject({ code: "id_in_use" });
    expect((await client.send({ type: "dance" }).untilClosed()).code).toBe(1008);

    script(endless([]));
    const greedy = (await configured()).send({ type: "text", id: "a", text: "word ".repeat(4000) + "ab. " });
    expect(await greedy.type("error")).toMatchObject({ code: "text_too_long" });
    await greedy.untilClosed();
  });

  it("does not count text that has been read towards the limit", async () => {
    const client = await configured();
    for (let i = 0; i < 4; i++) {
      client.send({ type: "text", id: `u${i}`, text: "word ".repeat(1900), flush: true });
      await client.type("done", `u${i}`);
    }
    expect(client.closed).toBeNull();
  });

  /* ----------------------------------------------------------- elevenlabs */

  it("does what ElevenLabs' Python SDK expects", async () => {
    const client = await open(`${ELEVEN}?model_id=Ellipsis&${PCM}`, { headers: { "xi-api-key": "anything" } });
    client.send({
      text: " ",
      try_trigger_generation: true,
      voice_settings: null,
      generation_config: { chunk_length_schedule: [50] },
    });
    for (const text of ["Hello, how ", "are you? ", "I am "]) client.send({ text, try_trigger_generation: true });
    await client.until((f) => typeof f["audio"] === "string");
    client.send({ text: "fine " }, { text: "" });
    expect(await client.untilClosed()).toEqual({ code: 1000, reason: "" });
    expect(texts()).toEqual(["Hello, how are you?", "I am fine"]);
    const frames = client.json();
    expect(frames.at(-1)).toEqual({ audio: null, isFinal: true });
    expect(frames[0]).toEqual({ audio: expect.any(String), isFinal: null, alignment: null, normalizedAlignment: null });
    // The SDK takes any frame with this key as an error.
    expect(frames.some((f) => "message" in f)).toBe(false);
    expect(client.audio()).toHaveLength(2 * PIECE.length);
  });

  it("sends a last frame when there was nothing to read", async () => {
    const client = (await open(`${ELEVEN}?${PCM}`)).send({ text: " " }, { text: "" });
    expect((await client.untilClosed()).code).toBe(1000);
    expect(client.json()).toEqual([{ audio: null, isFinal: true }]);
  });

  it("leaves places in the queue for the app", async () => {
    const svc = app.soundbox;
    vi.mocked(svc.listModels).mockRestore();
    let waiting = 0;
    let free!: () => void;
    const held = new Promise<void>((resolve) => (free = resolve));
    vi.spyOn(svc, "submitSpeak").mockImplementation(() => {
      waiting++;
      return svc.jobs.submit("speak", { model: MODEL }, async () => {
        await held;
        return {};
      });
    });
    const gone = [];
    for (let i = 0; i < 12; i++) {
      gone.push((await open(`${ELEVEN}?${PCM}`)).send({ text: " " }, { text: "Hello there. ", flush: true }));
      // The first ones take the places, in order.
      if (i < MAX_READING) await vi.waitFor(() => expect(waiting).toBe(i + 1));
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(waiting).toBe(MAX_READING);
    expect(svc.jobs.queuedGenerations).toBeLessThan(MAX_READING);
    // Hanging up gives the places back, and the ones in line never start.
    // The line goes first, or its next one could start before its own hang-up
    // arrives.
    for (const client of gone.splice(MAX_READING)) client.ws.terminate();
    await vi.waitFor(() => expect(sessions.size).toBe(MAX_READING));
    for (const client of gone) client.ws.terminate();
    await vi.waitFor(() => expect(sessions.size).toBe(0));
    free();
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(waiting).toBe(MAX_READING);
    const after = (await open(`${ELEVEN}?${PCM}`)).send({ text: " " }, { text: "Hello there. ", flush: true });
    await vi.waitFor(() => expect(waiting).toBe(MAX_READING + 1));
    after.ws.terminate();
  });

  it("collects text by the schedule, and reads at once on flush or in auto mode", async () => {
    const client = await open(`${ELEVEN}?${PCM}`);
    client.send({ text: " ", generator_config: { chunk_length_schedule: [60, 500] } }, { text: "Short one. " }, { text: "Another. " });
    client.send({ text: "And this takes it over sixty characters. Rest" });
    await vi.waitFor(() => expect(texts()).toEqual(["Short one. Another. And this takes it over sixty characters."]));
    client.send({ text: " of it. More. " });
    client.send({ text: "End", flush: true });
    await vi.waitFor(() => expect(texts()[1]).toBe("Rest of it. More. End"));
    expect(client.closed).toBeNull();

    spoken.length = 0;
    (await open(`${ELEVEN}?${PCM}&auto_mode=true`)).send({ text: "Hi. There" });
    await vi.waitFor(() => expect(texts()).toEqual(["Hi."]));
  });

  it("passes seed on and resamples to the format", async () => {
    const client = (await open(`${ELEVEN}?output_format=ulaw_8000&seed=9&apply_text_normalization=on`)).send({ text: "Hi." }, { text: "" });
    await client.untilClosed();
    expect(spoken[0]).toMatchObject({ seed: 9, voice_id: "builtin:alloy", model: MODEL, read_numbers: "on" });
    // A third of the samples, one byte each.
    expect(client.audio().length).toBeCloseTo(800, -1);
  });

  it.runIf(hasFfmpeg)("sends MP3 by default, in frames that join", async () => {
    const client = (await open(ELEVEN)).send({ text: "One.", flush: true }, { text: "Two." }, { text: "" });
    expect((await client.untilClosed(15_000)).code).toBe(1000);
    const mp3 = client.audio();
    // A frame header, not an ID3 tag or a Xing frame.
    expect(mp3[0]).toBe(0xff);
    expect(mp3[1]! & 0xe0).toBe(0xe0);
    expect(mp3.includes("Xing") || mp3.includes("Info") || mp3.includes("ID3")).toBe(false);
  }, 20_000);

  it("splits a long piece into frames under 1 MiB", async () => {
    const long = Buffer.alloc(3_000_000, 1);
    script(async function* () {
      yield { kind: "start", sampleRate: 24_000, channels: 1 };
      yield { kind: "audio", pcm: long, frames: long.length / 2 };
    });
    const client = (await open(`${ELEVEN}?${PCM}`)).send({ text: "Hi." }, { text: "" });
    await client.untilClosed();
    expect(client.audio()).toHaveLength(long.length);
    for (const f of client.json()) expect(JSON.stringify(f).length).toBeLessThan(1_048_576);
  });

  it.each([
    ["an unknown voice", ELEVEN.replace("alloy", "nobody"), { text: " " }, "voice_not_found"],
    ["a schedule out of range", ELEVEN, { text: " ", generation_config: { chunk_length_schedule: [5] } }, "invalid_parameters"],
    ["a speed out of range", ELEVEN, { text: " ", voice_settings: { speed: 9 } }, "invalid_voice_settings"],
  ])("answers %s with an error frame and the same close code", async (_name, path, message, code) => {
    const client = (await open(`${path}?${PCM}`)).send(message);
    const closed = await client.untilClosed();
    expect(client.json()).toEqual([{ message: expect.any(String), error: code, code: 1008 }]);
    expect(closed.code).toBe(1008);
    expect(Buffer.byteLength(closed.reason)).toBeLessThanOrEqual(123);
  });

  it("closes with 1011 when the server is at fault, without the details", async () => {
    script(async function* () {
      throw new Error("secret path C:/somewhere");
    });
    const client = (await open(`${ELEVEN}?${PCM}`)).send({ text: "Hi." }, { text: "" });
    expect((await client.untilClosed()).code).toBe(1011);
    expect(JSON.stringify(client.json())).not.toContain("secret");
  });

  it.each([
    ["output_format=opus_48000_32", "invalid_output_format"],
    ["output_format=wav_44100", "invalid_output_format"],
    [`${PCM}&seed=-1`, "invalid_parameters"],
    [`${PCM}&apply_text_normalization=maybe`, "invalid_parameters"],
    [`${PCM}&inactivity_timeout=abc`, "invalid_parameters"],
  ])("refuses ?%s before the socket opens", async (query, code) => {
    const error = await open(`${ELEVEN}?${query}`).catch((e: { status: number; body: string }) => e);
    expect(error).toMatchObject({ status: 400 });
    expect(JSON.parse((error as { body: string }).body).detail.code).toBe(code);
  });

  it("closes after the idle time, which does not run while audio is being made", async () => {
    const quiet = (await open(`${ELEVEN}?${PCM}&inactivity_timeout=1`)).send({ text: " " });
    await quiet.until((f) => f["error"] === "input_timeout_exceeded");
    expect((await quiet.untilClosed()).code).toBe(1008);

    script(async function* () {
      await new Promise((r) => setTimeout(r, 2000));
      yield* says();
    });
    const slow = (await open(`${ELEVEN}?${PCM}&inactivity_timeout=1`)).send({ text: "Hi.", flush: true });
    await slow.until((f) => typeof f["audio"] === "string");
    expect(slow.closed).toBeNull();
  });
});

describe("a server with an access token", () => {
  let app: FastifyInstance;
  let dataDir: string;
  let base = "";

  beforeAll(async () => {
    dataDir = await mkdtemp(join(tmpdir(), "mirli-sockets-token-"));
    app = buildApp(new Config(dataDir), { serveUi: false, apiToken: TOKEN });
    await app.listen({ port: 0, host: "127.0.0.1" });
    base = `ws://127.0.0.1:${(app.server.address() as AddressInfo).port}`;
  });

  afterAll(async () => {
    await app.close();
    await rm(dataDir, { recursive: true, force: true });
  });

  it("hangs up on a refused handshake", async () => {
    const socket = connect(Number(new URL(base).port), "127.0.0.1");
    let answer = "";
    socket.on("data", (b) => (answer += b));
    socket.write(
      `GET ${NATIVE} HTTP/1.1\r\nHost: 127.0.0.1\r\nConnection: Upgrade\r\nUpgrade: websocket\r\n` +
        `Sec-WebSocket-Version: 13\r\nSec-WebSocket-Key: ${NONCE}\r\n\r\n`,
    );
    await new Promise((resolve) => socket.once("close", resolve));
    expect(answer).toMatch(/^HTTP\/1\.1 401 /);
    expect(answer).toContain("detail");
  });

  // What Node before 22.21 does with every upgrade, whatever its path.
  it("hangs up on any refused upgrade where Node does not ask first", async () => {
    (app.server as unknown as { shouldUpgradeCallback: () => boolean }).shouldUpgradeCallback = () => true;
    try {
      for (const upgrade of ["websocket", "h2c"]) {
        const socket = connect(Number(new URL(base).port), "127.0.0.1");
        let answer = "";
        socket.on("data", (b) => (answer += b));
        socket.write(`GET /api/models HTTP/1.1\r\nHost: 127.0.0.1\r\nConnection: Upgrade\r\nUpgrade: ${upgrade}\r\n\r\n`);
        await new Promise((resolve) => socket.once("close", resolve));
        expect(answer).toMatch(/^HTTP\/1\.1 401 /);
      }
    } finally {
      (app.server as unknown as { shouldUpgradeCallback: typeof shouldUpgrade }).shouldUpgradeCallback = shouldUpgrade;
    }
  });

  it("needs it at the handshake, on both", async () => {
    for (const path of [NATIVE, `${ELEVEN}?${PCM}`]) {
      await expect(Client.open(base + path)).rejects.toMatchObject({ status: 401 });
      await expect(Client.open(`${base}${path}${path.includes("?") ? "&" : "?"}authorization=${TOKEN}`)).rejects.toMatchObject({ status: 401 });
      const ok = await Client.open(base + path, { headers: { authorization: `Bearer ${TOKEN}` } });
      ok.ws.terminate();
    }
    const key = await Client.open(`${base}${ELEVEN}?${PCM}`, { headers: { "xi-api-key": TOKEN } });
    key.ws.terminate();
  });
});

describe("shutdown and idle exit", () => {
  it("closes open sockets, even ones that do not answer", async () => {
    const dataDir = await mkdtemp(join(tmpdir(), "mirli-sockets-close-"));
    const app = buildApp(new Config(dataDir), { serveUi: false });
    await app.listen({ port: 0, host: "127.0.0.1" });
    const { port } = app.server.address() as AddressInfo;
    const polite = await Client.open(`ws://127.0.0.1:${port}${NATIVE}`);
    const mute = connect(port, "127.0.0.1");
    mute.on("error", () => {});
    mute.write(
      `GET ${NATIVE} HTTP/1.1\r\nHost: 127.0.0.1\r\nConnection: Upgrade\r\nUpgrade: websocket\r\n` +
        `Sec-WebSocket-Version: 13\r\nSec-WebSocket-Key: ${NONCE}\r\n\r\n`,
    );
    await new Promise((resolve) => mute.once("data", resolve));
    await app.close();
    expect((await polite.untilClosed()).code).toBe(1001);
    await vi.waitFor(() => expect(sessions.size).toBe(0));
    await rm(dataDir, { recursive: true, force: true });
  }, 10_000);

  it("stays up while a socket is open, and is idle after it closes", async () => {
    vi.stubEnv("MIRLI_IDLE_EXIT_MINUTES", "");
    const dataDir = await mkdtemp(join(tmpdir(), "mirli-sockets-idle-"));
    const app = buildApp(new Config(dataDir), { serveUi: false });
    const onIdle = vi.fn();
    // Not idle before the client is in, however slow the machine.
    let opened = false;
    registerIdleExit(app, { busy: () => !opened || sessions.size > 0, minutes: 0.005, checkEveryMs: 50, onIdle });
    await app.listen({ port: 0, host: "127.0.0.1" });
    const client = await Client.open(`ws://127.0.0.1:${(app.server.address() as AddressInfo).port}${NATIVE}`);
    opened = true;
    await new Promise((r) => setTimeout(r, 700));
    expect(onIdle).not.toHaveBeenCalled();
    client.ws.close();
    await vi.waitFor(() => expect(onIdle).toHaveBeenCalled(), 3000);
    await app.close();
    vi.unstubAllEnvs();
    await rm(dataDir, { recursive: true, force: true });
  });
});

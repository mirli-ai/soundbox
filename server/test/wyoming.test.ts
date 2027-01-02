/**
 * The Wyoming server (src/wyoming), over real sockets.
 *
 * No model runs: speech is a stub HTTP endpoint or a scripted stream, and
 * transcription is a fake recogniser. The event orders are the ones Home
 * Assistant 2026.12.4 sends (homeassistant/components/wyoming).
 */

import { mkdtemp, rm } from "node:fs/promises";
import { createServer as createHttpServer, type Server } from "node:http";
import { connect, createServer, type AddressInfo, type Server as NetServer, type Socket } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setFlagsFromString } from "node:v8";
import { runInNewContext } from "node:vm";

import type { FastifyInstance } from "fastify";
import { WaveFile } from "wavefile";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { buildApp } from "../src/app.js";
import { Config } from "../src/config.js";
import { CancelledJob } from "../src/errors.js";
import type { JobHandle } from "../src/jobs.js";
import { type ModelInfo, speakRequestSchema } from "../src/schemas.js";
import type { SpeakStreamEvent } from "../src/service.js";
import { CLIP_GAP_MS, CLIP_OPEN_MS, IDLE_MS, MAX_HELD_BYTES, MAX_WORKING, WyomingConnection, WyomingLoad } from "../src/wyoming/connection.js";
import { EventReader, ProtocolError, encodeEvent, type WyomingEvent } from "../src/wyoming/protocol.js";
import { MAX_PER_ADDRESS, isPrivatePeer } from "../src/wyoming/server.js";

const ASR_ID = "audiocpp-qwen3-asr-0-6b";
const TALK = "endpoint:talk";

function wavBytes(seconds: number, rate: number): Buffer {
  const wav = new WaveFile();
  wav.fromScratch(1, rate, "16", Array.from({ length: Math.round(seconds * rate) }, (_, i) => Math.round(Math.sin(i / 10) * 8000)));
  return Buffer.from(wav.toBuffer());
}

describe("the wire format", () => {
  const all = Buffer.concat([
    encodeEvent("describe"),
    encodeEvent("synthesize", { text: "héllo\nthere" }),
    encodeEvent("audio-chunk", { rate: 16000, width: 2, channels: 1 }, Buffer.from([1, 10, 3, 4])),
  ]);

  it("counts bytes, not characters, and leaves out empty blocks", () => {
    expect(encodeEvent("describe").toString()).toBe('{"type":"describe"}\n');
    expect(encodeEvent("x", { text: "é" }).toString()).toBe('{"type":"x","data_length":13}\n{"text":"é"}');
  });

  it.each([1, 7, 10_000])("reads events cut into pieces of %i bytes", (size) => {
    const reader = new EventReader();
    const events: WyomingEvent[] = [];
    for (let i = 0; i < all.length; i += size) events.push(...reader.push(all.subarray(i, i + size)));
    expect(events.map((e) => e.type)).toEqual(["describe", "synthesize", "audio-chunk"]);
    expect(events[1]!.data).toEqual({ text: "héllo\nthere" });
    expect([...events[2]!.payload]).toEqual([1, 10, 3, 4]);
  });

  it("takes inline data, with the data block winning", () => {
    const block = '{"b":3}';
    const [event] = new EventReader().push(Buffer.from(`{"type":"x","data":{"a":1,"b":2},"data_length":${block.length}}\n${block}`));
    expect(event!.data).toEqual({ a: 1, b: 3 });
  });

  it.each([
    ["an HTTP request", "POST / HTTP/1.1\r\nHost: x\r\n\r\n"],
    ["a header that is not an object", "[]\n"],
    ["a header with no type", "{}\n"],
    ["a huge data block", '{"type":"x","data_length":99999999}\n'],
    ["a huge payload", '{"type":"x","payload_length":99999999}\n'],
    ["a length that is not a number", '{"type":"x","payload_length":"5"}\n'],
    ["an endless header line", "a".repeat(70_000)],
    ["a data block that is not JSON", '{"type":"x","data_length":3}\nabc'],
  ])("refuses %s", (_name, bytes) => {
    expect(() => new EventReader().push(Buffer.from(bytes))).toThrow(ProtocolError);
  });
});

describe("isPrivatePeer", () => {
  it.each(["127.0.0.1", "192.168.1.9", "::ffff:10.0.0.4", "172.17.0.1", "100.101.1.1"])("accepts %s", (ip) => {
    expect(isPrivatePeer(ip)).toBe(true);
  });
  it.each(["8.8.8.8", "172.32.0.1", "100.128.0.1", "2001:4860::1", "::ffff:8.8.8.8", "", undefined])("refuses %s", (ip) => {
    expect(isPrivatePeer(ip)).toBe(false);
  });
});

/** A client that collects events until one matches, or the socket closes. */
class Client {
  readonly events: WyomingEvent[] = [];
  closed = false;
  private readonly reader = new EventReader();

  private constructor(readonly socket: Socket) {
    socket.on("data", (b) => this.events.push(...this.reader.push(b as Buffer)));
    socket.on("error", () => {});
    socket.on("close", () => (this.closed = true));
  }

  static async open(port: number): Promise<Client> {
    const socket = connect(port, "127.0.0.1");
    await new Promise((resolve, reject) => socket.once("connect", resolve).once("error", reject));
    return new Client(socket);
  }

  send(type: string, data?: Record<string, unknown>, payload?: Buffer): this {
    this.socket.write(encodeEvent(type, data, payload));
    return this;
  }

  async until(type: string): Promise<WyomingEvent> {
    return vi.waitFor(() => {
      const found = this.events.find((e) => e.type === type);
      if (!found) throw new Error(`no ${type}; got ${this.types().join(", ")}${this.closed ? " and a close" : ""}`);
      return found;
    }, 5000);
  }

  async untilClosed(): Promise<void> {
    await vi.waitFor(() => expect(this.closed).toBe(true), 5000);
  }

  /** Event types, with runs of the same one folded. */
  types(): string[] {
    return this.events.map((e) => e.type).filter((t, i, all) => t !== all[i - 1]);
  }
}

describe("the server", () => {
  let app: FastifyInstance;
  let dataDir: string;
  let stub: Server;
  let port = 0;
  let clients: Client[] = [];
  const spoken: string[] = [];

  const settings = (payload: Record<string, unknown>) => app.inject({ method: "PATCH", url: "/api/settings", payload });
  const status = async () => (await app.inject({ method: "GET", url: "/api/wyoming" })).json();
  const open = async () => {
    const client = await Client.open(port);
    clients.push(client);
    return client;
  };
  const freePort = async () => {
    const probe = createServer().listen(0, "127.0.0.1");
    await new Promise((r) => probe.once("listening", r));
    const found = (probe.address() as AddressInfo).port;
    await new Promise((r) => probe.close(r));
    return found;
  };
  /** Pretend the stub speech model streams, reading each line as `events`. */
  const streaming = async (script: (text: string, signal: AbortSignal) => AsyncGenerator<SpeakStreamEvent>) => {
    const svc = app.soundbox;
    const models = (await svc.listModels()).map((m) => (m.id === TALK ? { ...m, supports: { ...m.supports, streaming: true } } : m));
    vi.spyOn(svc, "listModels").mockResolvedValue(models);
    vi.spyOn(svc, "speakStream").mockImplementation((req, signal) => script(req.text, signal));
  };

  beforeAll(async () => {
    dataDir = await mkdtemp(join(tmpdir(), "mirli-wyoming-test-"));
    app = buildApp(new Config(dataDir), { serveUi: false });
    await app.ready();
    stub = createHttpServer((req, res) => {
      let body = "";
      req.on("data", (c) => (body += c));
      req.on("end", () => {
        const { input } = JSON.parse(body) as { input: string };
        spoken.push(input);
        if (input.includes("explode")) res.writeHead(500).end("CUDA error: out of memory");
        else res.writeHead(200, { "Content-Type": "audio/wav" }).end(wavBytes(0.2, 22_050));
      });
    });
    await new Promise<void>((r) => stub.listen(0, "127.0.0.1", r));
    const made = await app.inject({
      method: "PUT",
      url: "/api/endpoints/talk",
      payload: {
        name: "Stub speech",
        task: "speech",
        url: `http://127.0.0.1:${(stub.address() as AddressInfo).port}/speech`,
        body_template: '{"input": "{{text}}", "voice": "{{voice}}"}',
        voices: ["alloy", "nova"],
      },
    });
    expect(made.statusCode, made.body).toBe(200);
  });

  beforeEach(async () => {
    port = await freePort();
    await settings({ wyoming_enabled: true, wyoming_port: port });
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    for (const c of clients) c.socket.destroy();
    clients = [];
    spoken.length = 0;
    await settings({ wyoming_enabled: false, wyoming_lan: false });
  });

  afterAll(async () => {
    await app.close();
    await new Promise((r) => stub.close(r));
    await rm(dataDir, { recursive: true, force: true });
  });

  /* ------------------------------------------------------------- the port */

  it("is off, and on this machine only, by default", () => {
    const fresh = new Config(join(dataDir, "fresh")).settings;
    expect(fresh).toMatchObject({ wyoming_enabled: false, wyoming_lan: false, wyoming_port: 10200 });
  });

  it("follows the settings", async () => {
    expect(await status()).toEqual({ enabled: true, listening: true, addresses: [`127.0.0.1:${port}`], error: null });
    const moved = await freePort();
    await settings({ wyoming_port: moved });
    await expect(Client.open(port)).rejects.toThrow();
    port = moved;
    const client = await open();
    await settings({ wyoming_enabled: false });
    await client.untilClosed();
    expect(await status()).toEqual({ enabled: false, listening: false, addresses: [], error: null });
    await expect(Client.open(port)).rejects.toThrow();
  });

  it("says when the port is taken", async () => {
    const other = createServer().listen(await freePort(), "127.0.0.1");
    await new Promise((r) => other.once("listening", r));
    const taken = (other.address() as AddressInfo).port;
    expect((await settings({ wyoming_port: taken })).statusCode).toBe(200);
    expect(await status()).toMatchObject({ enabled: true, listening: false, error: `Port ${taken} is in use by another program.` });
    await new Promise((r) => other.close(r));
  });

  it("refuses a privileged port", async () => {
    expect((await settings({ wyoming_port: 80 })).statusCode).toBe(422);
  });

  it("drops anything that is not Wyoming without an answer", async () => {
    const client = await open();
    client.socket.write(
      'POST / HTTP/1.1\r\nHost: 127.0.0.1\r\nContent-Type: text/plain\r\n\r\n{"type":"synthesize","data":{"text":"Hi."}}\n',
    );
    await client.untilClosed();
    expect(client.events).toEqual([]);
    expect(spoken).toEqual([]);
  });

  it("limits how many connections one address has open", async () => {
    for (let i = 0; i < MAX_PER_ADDRESS; i++) await open();
    await clients[0]!.send("describe").until("info");
    const extra = await open();
    await extra.untilClosed();
    clients[0]!.socket.destroy();
    await clients[0]!.untilClosed();
    await vi.waitFor(async () => {
      const again = await open();
      again.send("ping", { text: "hi" });
      await vi.waitFor(() => expect(again.closed || again.events.length > 0).toBe(true));
      expect(again.types()).toEqual(["pong"]);
    }, 4000);
  });

  it("drops a client that sends and never reads", async () => {
    const client = await open();
    client.socket.pause();
    const flood = encodeEvent("ping", { text: "a".repeat(1000) });
    const batch = Buffer.concat(Array.from({ length: 1000 }, () => flood));
    const started = Date.now();
    while (!client.socket.destroyed && Date.now() - started < 15_000) {
      if (!client.socket.write(batch)) await new Promise((r) => setTimeout(r, 5));
      if (client.socket.bytesWritten > 200_000_000) break;
    }
    client.socket.resume();
    await client.untilClosed();
  }, 20_000);

  it("is not slowed by a flood of tiny pieces of text", async () => {
    const client = (await open()).send("synthesize-start").send("synthesize-chunk", { text: "\n".repeat(598) });
    const empty = encodeEvent("synthesize-chunk");
    client.socket.write(Buffer.concat(Array.from({ length: 30_000 }, () => empty)));
    for (let i = 0; i < 2000; i++) client.send("synthesize-chunk", { text: i % 2 ? " " : "." });
    const started = Date.now();
    await client.send("ping", { text: "x" }).until("pong");
    expect(Date.now() - started).toBeLessThan(3000);
  });

  /* ----------------------------------------------------------------- info */

  it("describes voices and recognisers with every field the client needs", async () => {
    const svc = app.soundbox;
    await svc.updateSettings({ enabled_audiocpp_models: [ASR_ID] });
    const real = await svc.listModels();
    vi.spyOn(svc, "listModels").mockResolvedValue(
      real.map((m) => (m.id === ASR_ID ? ({ ...m, status: "installed" } as ModelInfo) : m)),
    );
    const { data } = await (await open()).send("describe").until("info");
    const [tts] = data["tts"] as Record<string, unknown>[];
    const [asr] = data["asr"] as Record<string, unknown>[];
    expect(tts).toMatchObject({ name: "Mirli", installed: true, supports_synthesize_streaming: true });
    expect(asr).toMatchObject({ name: "Mirli", installed: true, requires_external_vad: true });
    const voices = tts!["voices"] as Record<string, unknown>[];
    const models = asr!["models"] as Record<string, unknown>[];
    expect(voices.map((v) => v["name"])).toEqual(expect.arrayContaining(["alloy", "nova", "default"]));
    expect(models.map((m) => m["name"])).toEqual([ASR_ID]);
    expect(models[0]!["languages"]).toContain("en");
    for (const entry of [tts!, asr!, ...voices, ...models]) {
      expect(entry).toMatchObject({ name: expect.any(String), attribution: { name: "Mirli", url: expect.any(String) }, installed: true });
    }
    for (const entry of [...voices, ...models]) expect((entry["languages"] as string[]).length).toBeGreaterThan(0);
  });

  it("offers each model's own languages", async () => {
    const svc = app.soundbox;
    const real = await svc.listModels();
    const languages = async (change: Partial<ModelInfo>) => {
      vi.spyOn(svc, "listModels").mockResolvedValue(real.map((m) => (m.id === TALK ? { ...m, ...change } : m)));
      const { data } = await (await open()).send("describe").until("info");
      const [tts] = data["tts"] as { voices: { name: string; languages: string[] }[] }[];
      return tts!.voices.find((v) => v.name === "default")!.languages;
    };
    expect(await languages({ family: "voxcpm2" })).toEqual(expect.arrayContaining(["en", "de", "hi", "ar", "vi"]));
    expect(await languages({ family: "irodori_tts" })).toEqual(["ja"]);
    expect(await languages({ family: "something_new" })).toEqual(["en"]);
  });

  it("leaves out what has no model, and a model that may charge", async () => {
    const svc = app.soundbox;
    const real = await svc.listModels();
    vi.spyOn(svc, "listModels").mockResolvedValue(real.map((m) => ({ ...m, metered: true })));
    const client = await open();
    expect((await client.send("describe").until("info")).data).toEqual({ asr: [], tts: [] });
    client.send("synthesize", { text: "Hi.", voice: { name: "alloy" } });
    await client.until("error");
    expect(spoken).toEqual([]);
  });

  /* --------------------------------------------------------------- speech */

  it("reads text in one audio group and keeps nothing", async () => {
    const client = (await open()).send("synthesize", { text: "Hello there. Second sentence.", voice: { name: "nova" } });
    await client.until("audio-stop");
    expect(client.types()).toEqual(["audio-start", "audio-chunk", "audio-stop"]);
    expect(client.events[0]!.data).toEqual({ rate: 22_050, width: 2, channels: 1 });
    const bytes = client.events.reduce((n, e) => n + e.payload.length, 0);
    expect(bytes).toBeCloseTo(0.2 * 22_050 * 2, -3);
    expect(spoken).toEqual(["Hello there. Second sentence."]);
    expect((await app.inject({ method: "GET", url: "/api/sounds" })).json().total).toBe(0);
  });

  it("reads streamed text a sentence at a time, once", async () => {
    const client = (await open()).send("synthesize-start", { voice: { name: "alloy" } });
    for (const text of ["One is", " done. Two", " is not"]) client.send("synthesize-chunk", { text });
    await client.until("audio-chunk");
    expect(spoken).toEqual(["One is done."]);
    // The whole text again, which Home Assistant adds for older servers.
    client.send("synthesize", { text: "One is done. Two is not", voice: { name: "alloy" } }).send("synthesize-stop");
    await client.until("synthesize-stopped");
    expect(client.types()).toEqual(["audio-start", "audio-chunk", "audio-stop", "synthesize-stopped"]);
    expect(spoken).toEqual(["One is done.", "Two is not"]);
  });

  it("finishes a stream of many short sentences", async () => {
    const client = (await open()).send("synthesize-start");
    for (let i = 0; i < 12; i++) client.send("synthesize-chunk", { text: `Number ${i}. ` });
    client.send("synthesize-stop");
    await client.until("synthesize-stopped");
    expect(spoken).toHaveLength(12);
  });

  it("answers text with no words in it", async () => {
    const client = (await open()).send("synthesize", { text: " " });
    await client.until("audio-stop");
    expect(client.types()).toEqual(["audio-start", "audio-stop"]);
  });

  it("keeps the first sentence's rate when the next one differs", async () => {
    let n = 0;
    await streaming(async function* () {
      const sampleRate = n++ ? 48_000 : 24_000;
      yield { kind: "start", sampleRate, channels: 1 };
      yield { kind: "audio", pcm: Buffer.alloc(sampleRate / 5), frames: sampleRate / 10 };
      yield { kind: "done", durationS: 0.1, ttftMs: 1, modelTtftMs: 1, soundId: null };
    });
    const client = (await open()).send("synthesize-start").send("synthesize-chunk", { text: "One. Two. " }).send("synthesize-stop");
    await client.until("synthesize-stopped");
    const chunks = client.events.filter((e) => e.type === "audio-chunk");
    expect(new Set(chunks.map((c) => c.data["rate"]))).toEqual(new Set([24_000]));
    expect(chunks.reduce((total, c) => total + c.payload.length, 0)).toBe(2 * 4800);
  });

  it("stops the model when the client hangs up", async () => {
    let stopped = false;
    await streaming(async function* (_text, signal) {
      yield { kind: "start", sampleRate: 24_000, channels: 1 };
      yield { kind: "audio", pcm: Buffer.alloc(4800), frames: 2400 };
      await new Promise((resolve) => signal.addEventListener("abort", resolve, { once: true }));
      stopped = true;
    });
    const client = (await open()).send("synthesize", { text: "A long story." });
    await client.until("audio-chunk");
    client.socket.destroy();
    await vi.waitFor(() => expect(stopped).toBe(true));
  });

  it("answers describe and ping while a read is running", async () => {
    await streaming(async function* (_text, signal) {
      yield { kind: "start", sampleRate: 24_000, channels: 1 };
      yield { kind: "audio", pcm: Buffer.alloc(4800), frames: 2400 };
      await new Promise((resolve) => signal.addEventListener("abort", resolve, { once: true }));
    });
    const client = (await open()).send("synthesize", { text: "A long story." });
    await client.until("audio-chunk");
    await client.send("describe").until("info");
    expect((await client.send("ping", { text: "x" }).until("pong")).data).toEqual({ text: "x" });
  });

  it.each([
    ["an unknown voice", { text: "Hi.", voice: { name: "nobody" } }],
    ["too much text", { text: "a ".repeat(15_000) }],
    ["a model failure", { text: "explode" }],
  ])("answers %s with an error, then closes", async (_name, data) => {
    const client = (await open()).send("synthesize", data);
    expect((await client.until("error")).data).toMatchObject({ text: expect.any(String), code: expect.any(String) });
    await client.untilClosed();
    expect(client.types()).toEqual(["error"]);
  });

  it("keeps a model's own words out of the error, which nobody signed in to see", async () => {
    const error = await (await open()).send("synthesize", { text: "explode" }).until("error");
    expect(error.data["code"]).toBe("model_error");
    expect(JSON.stringify(error.data)).not.toMatch(/CUDA|127\.0\.0\.1/);
  });

  /* ------------------------------------------------------- transcription */

  it("transcribes what it is sent, in the language asked for", async () => {
    const svc = app.soundbox;
    vi.spyOn(svc, "pickTranscriber").mockResolvedValue(ASR_ID);
    const submit = vi.spyOn(svc, "submitTranscribe").mockImplementation((clip, model, language) =>
      svc.jobs.submit("transcribe", { model }, () => ({ text: `${clip.audio[0]!.length} frames`, language })),
    );
    const client = (await open()).send("transcribe", { language: "de" }).send("audio-start", { rate: 16_000, width: 2, channels: 1 });
    for (let i = 0; i < 50; i++) client.send("audio-chunk", { rate: 16_000, width: 2, channels: 1 }, Buffer.alloc(320));
    client.send("audio-stop");
    expect((await client.until("transcript")).data).toEqual({ text: "8000 frames", language: "de" });
    expect(submit.mock.calls[0]![0].sampleRate).toBe(16_000);
    expect(submit.mock.calls[0]!.slice(1)).toEqual([ASR_ID, "de"]);
    // Home Assistant closes the connection itself.
    expect(client.closed).toBe(false);
  });

  it("answers a clip with no audio with no words", async () => {
    const client = (await open()).send("transcribe").send("audio-start", { rate: 16_000, width: 2, channels: 1 }).send("audio-stop");
    expect((await client.until("transcript")).data).toEqual({ text: "" });
  });

  it("refuses audio it cannot read and a clip that never ends", async () => {
    const odd = (await open()).send("audio-start").send("audio-chunk", { rate: 16_000, width: 4, channels: 1 }, Buffer.alloc(4));
    expect((await odd.until("error")).data["code"]).toBe("invalid_audio");
    const endless = (await open()).send("audio-start");
    for (let i = 0; i < 11; i++) endless.send("audio-chunk", { rate: 16_000, width: 2, channels: 1 }, Buffer.alloc(1_000_000));
    expect((await endless.until("error")).data["code"]).toBe("audio_too_long");
  });
});

describe("requests from many clients", () => {
  let app: FastifyInstance;
  let dataDir: string;
  let port = 0;
  let clients: Client[] = [];
  const load = new WyomingLoad();
  let server: NetServer;

  beforeAll(async () => {
    dataDir = await mkdtemp(join(tmpdir(), "mirli-wyoming-load-"));
    app = buildApp(new Config(dataDir), { serveUi: false });
    await app.ready();
    server = createServer((socket) => {
      socket.on("error", () => {});
      new WyomingConnection(app.soundbox, socket, load, () => {});
    });
    await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
    port = (server.address() as AddressInfo).port;
  });
  afterEach(async () => {
    for (const c of clients) c.socket.destroy();
    clients = [];
    await vi.waitFor(() => expect(load.held).toBe(0), 4000);
    vi.restoreAllMocks();
  });
  afterAll(async () => {
    await new Promise((r) => server.close(r));
    await app.close();
    await rm(dataDir, { recursive: true, force: true });
  });

  /** A recogniser that runs until it is stopped, and then until `settle`. */
  const stuck = (settle: Promise<void> = Promise.resolve()) => {
    const svc = app.soundbox;
    vi.spyOn(svc, "pickTranscriber").mockResolvedValue(ASR_ID);
    return vi.spyOn(svc, "submitTranscribe").mockImplementation((_clip, model) =>
      svc.jobs.submit("transcribe", { model }, async (handle) => {
        if (!handle.cancelled) await new Promise((r) => handle.signal.addEventListener("abort", r, { once: true }));
        await settle;
        throw new CancelledJob();
      }),
    );
  };
  const open = async () => {
    const client = await Client.open(port);
    clients.push(client);
    return client;
  };
  const sendClip = async (megabytes: number) => {
    const client = (await open()).send("audio-start");
    for (let i = 0; i < megabytes; i++) client.send("audio-chunk", { rate: 48_000, width: 2, channels: 2 }, Buffer.alloc(1_000_000));
    client.send("audio-stop").send("ping");
    await client.until("pong");
    return client;
  };

  it("leaves places in the queue for the app", async () => {
    const submitted = stuck();
    for (let i = 0; i < MAX_WORKING + 3; i++) await sendClip(1);
    await vi.waitFor(() => expect(submitted).toHaveBeenCalledTimes(MAX_WORKING));
    await new Promise((r) => setTimeout(r, 50));
    expect(submitted).toHaveBeenCalledTimes(MAX_WORKING);
    expect(load.held).toBe((MAX_WORKING + 3) * 1_000_000);
  });

  it("refuses more audio than it may hold", async () => {
    stuck();
    const each = 15;
    const fit = Math.floor(MAX_HELD_BYTES / (each * 1_000_000));
    for (let i = 0; i < fit; i++) await sendClip(each);
    const extra = (await open()).send("audio-start");
    for (let i = 0; i < each; i++) extra.send("audio-chunk", { rate: 48_000, width: 2, channels: 2 }, Buffer.alloc(1_000_000));
    expect((await extra.until("error")).data["code"]).toBe("queue_full");
  });

  it("forgets a clip when its client hangs up in line, and counts a running one until it ends", async () => {
    let settle!: () => void;
    const submitted = stuck(new Promise((r) => (settle = r)));
    for (let i = 0; i < MAX_WORKING; i++) await sendClip(1);
    await vi.waitFor(() => expect(submitted).toHaveBeenCalledTimes(MAX_WORKING));
    await vi.waitFor(() => expect(app.soundbox.jobs.queueLength).toBe(MAX_WORKING - 1));
    for (let i = 0; i < 20; i++) (await sendClip(2)).socket.destroy();
    await vi.waitFor(() => expect(load.held).toBe(MAX_WORKING * 1_000_000));
    for (const c of clients) c.socket.destroy();
    // The three that had not started are dropped, runner and all.
    await vi.waitFor(() => expect(load.held).toBe(1_000_000));
    expect(app.soundbox.jobs.queueLength).toBe(0);
    await new Promise((r) => setTimeout(r, 50));
    expect(load.held).toBe(1_000_000);
    settle();
    await vi.waitFor(() => expect(load.held).toBe(0));
    expect(submitted).toHaveBeenCalledTimes(MAX_WORKING);
  });

  it("lets go of the audio when a transcription fails, even while the client stays", async () => {
    setFlagsFromString("--expose_gc");
    const gc = runInNewContext("gc") as () => void;
    const svc = app.soundbox;
    vi.spyOn(svc, "pickTranscriber").mockResolvedValue(ASR_ID);
    const real = svc.submitTranscribe;
    // Not a spy, which would keep the clips itself.
    svc.submitTranscribe = () => {
      throw new Error("no");
    };
    try {
      const sockets = await Promise.all(
        Array.from({ length: 4 }, async () => {
          const socket = connect({ port, host: "127.0.0.1", allowHalfOpen: true });
          socket.on("error", () => {});
          socket.write(encodeEvent("audio-start"));
          for (let i = 0; i < 15; i++) socket.write(encodeEvent("audio-chunk", { rate: 48_000, width: 2, channels: 2 }, Buffer.alloc(1_000_000)));
          socket.write(encodeEvent("audio-stop"));
          await new Promise((r) => socket.resume().once("end", r));
          return socket;
        }),
      );
      await vi.waitFor(() => {
        gc();
        expect(process.memoryUsage().arrayBuffers).toBeLessThan(20_000_000);
      }, 2000);
      for (const socket of sockets) socket.destroy();
    } finally {
      svc.submitTranscribe = real;
    }
  });

  it("leaves no empty session when a client hangs up before its read starts", async () => {
    const svc = app.soundbox;
    const made = await app.inject({
      method: "PUT",
      url: "/api/endpoints/talk",
      payload: { name: "Stub", task: "speech", url: "http://127.0.0.1:9/speech", body_template: '{"input": "{{text}}"}' },
    });
    expect(made.statusCode, made.body).toBe(200);
    const blocker = svc.jobs.submit("speak", { model: TALK }, (handle) =>
      new Promise((_resolve, reject) => handle.signal.addEventListener("abort", () => reject(new CancelledJob()), { once: true })),
    );
    const client = (await open()).send("synthesize", { text: "Hello." });
    const count = async () => (await app.inject({ method: "GET", url: "/api/sessions" })).json();
    await vi.waitFor(() => expect(svc.jobs.queueLength).toBe(1));
    expect(JSON.stringify(await count())).toContain("Hello.");
    client.socket.destroy();
    await vi.waitFor(() => expect(svc.jobs.queueLength).toBe(0));
    expect(JSON.stringify(await count())).not.toContain("Hello.");
    svc.jobs.cancel(blocker.id);
  });

  it("keeps a session another queued read still needs", async () => {
    const svc = app.soundbox;
    const run = (handle: JobHandle) =>
      new Promise<never>((_resolve, reject) => handle.signal.addEventListener("abort", () => reject(new CancelledJob()), { once: true }));
    const read = (text: string, session_id?: string) =>
      svc.submitSpeak(speakRequestSchema.parse({ model: TALK, lines: [{ text }], session_id }));
    const sessions = () => svc.db.listSessions().map((s) => s.id);
    const blocker = svc.jobs.submit("speak", { model: TALK }, run);
    const first = read("First.");
    const session = first.request.session_id as string;
    const second = read("Second.", session);
    svc.jobs.cancel(first.id);
    expect(sessions()).toContain(session);
    // One that fails while it runs leaves it to the other as well.
    const third = read("Third.", session);
    svc.jobs.cancel(blocker.id);
    await vi.waitFor(() => expect(svc.jobs.get(third.id)?.status).toBe("error"), 4000);
    expect(svc.jobs.get(second.id)?.error).not.toContain("FOREIGN KEY");
    expect(svc.jobs.get(third.id)?.error).not.toContain("FOREIGN KEY");
    expect(sessions()).not.toContain(session);
  });

  it("cancels a queued read even when tidying up after it fails", async () => {
    const { jobs } = app.soundbox;
    const blocker = jobs.submit("speak", {}, (handle) =>
      new Promise((_resolve, reject) => handle.signal.addEventListener("abort", () => reject(new CancelledJob()), { once: true })),
    );
    const queued = jobs.submit("speak", {}, async () => ({}), () => {
      throw new Error("The database connection is not open");
    });
    expect(jobs.cancel(queued.id)?.status).toBe("cancelled");
    jobs.cancel(blocker.id);
  });

  it.each([
    ["stops sending", CLIP_GAP_MS, false],
    ["never ends", CLIP_OPEN_MS, true],
  ])("lets go of a clip whose client %s", async (_what, after, trickle) => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "Date"] });
    try {
      const client = (await open()).send("audio-start");
      const sound = { rate: 48_000, width: 2, channels: 2 };
      client.send("audio-chunk", sound, Buffer.alloc(1_000_000)).send("ping");
      await client.until("pong");
      // A ping keeps the connection, not the clip.
      for (let waited = 10_000; waited < after; waited += 10_000) {
        vi.advanceTimersByTime(10_000);
        expect(load.held).toBeGreaterThan(0);
        if (trickle) client.send("audio-chunk", sound, Buffer.alloc(4));
        client.send("ping");
        await new Promise((r) => setTimeout(r, 15));
      }
      vi.advanceTimersByTime(30_000);
      expect(load.held).toBe(0);
      expect((await client.until("error")).data["code"]).toBe("audio_timeout");
    } finally {
      vi.useRealTimers();
    }
  });

  it("closes a connection nobody uses", async () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "Date"] });
    try {
      const client = (await open()).send("ping");
      await vi.waitFor(() => expect(client.types()).toEqual(["pong"]));
      vi.advanceTimersByTime(IDLE_MS - 30_000);
      await new Promise((r) => setTimeout(r, 30));
      expect(client.closed).toBe(false);
      vi.advanceTimersByTime(60_000);
      await client.untilClosed();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("Mirli's own port", () => {
  it.each([false, true])("is never taken by Wyoming, at the start or later (other devices: %s)", async (lan) => {
    const dataDir = await mkdtemp(join(tmpdir(), "mirli-wyoming-port-"));
    const probe = createServer().listen(0, "127.0.0.1");
    await new Promise((r) => probe.once("listening", r));
    const { port } = probe.address() as AddressInfo;
    await new Promise((r) => probe.close(r));
    const config = new Config(dataDir);
    config.updateSettings({ wyoming_enabled: true, wyoming_port: port, wyoming_lan: lan });
    const app = buildApp(config, { serveUi: false });
    const status = async () => (await app.inject({ method: "GET", url: "/api/wyoming" })).json();
    try {
      await app.listen({ port, host: "127.0.0.1" });
      const refused = { listening: false, error: `Port ${port} is the one Mirli uses. Choose another.` };
      await vi.waitFor(async () => expect(await status()).toMatchObject(refused));
      await app.inject({ method: "PATCH", url: "/api/settings", payload: { wyoming_enabled: false } });
      await app.inject({ method: "PATCH", url: "/api/settings", payload: { wyoming_enabled: true } });
      expect(await status()).toMatchObject(refused);
    } finally {
      await app.close();
      await rm(dataDir, { recursive: true, force: true });
    }
  });
});

describe("a server that may not open ports", () => {
  it("ignores the settings and stays shut", async () => {
    vi.stubEnv("MIRLI_DISABLE", "wyoming");
    const dataDir = await mkdtemp(join(tmpdir(), "mirli-wyoming-off-"));
    const config = new Config(dataDir);
    config.updateSettings({ wyoming_enabled: true, wyoming_port: 10_299 });
    const app = buildApp(config, { serveUi: false });
    try {
      await app.ready();
      expect((await app.inject({ method: "GET", url: "/api/wyoming" })).json()).toMatchObject({ enabled: false, listening: false });
      await app.inject({ method: "PATCH", url: "/api/settings", payload: { wyoming_port: 10_298 } });
      expect(config.settings.wyoming_port).toBe(10_299);
    } finally {
      vi.unstubAllEnvs();
      await app.close();
      await rm(dataDir, { recursive: true, force: true });
    }
  });
});

/**
 * The ElevenLabs-compatible routes under `/elevenlabs`.
 *
 * No model runs, as in openai.test.ts: speech and sound effects go to custom
 * endpoints backed by a stub HTTP server, the streaming path is a scripted
 * generator, and transcription is a fake recogniser. Requests have the paths,
 * query strings, headers and bodies the official JS SDK
 * (@elevenlabs/elevenlabs-js 2.86.0) sends.
 */

import { spawnSync } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { createServer, type Server } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { FastifyInstance } from "fastify";
import { WaveFile } from "wavefile";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { buildApp } from "../src/app.js";
import * as dsp from "../src/audio/dsp.js";
import { isProtectedPath, MAX_FAILURES } from "../src/auth.js";
import { Config } from "../src/config.js";
import { GpuBusy, QueueFull } from "../src/errors.js";
import { paramsFor } from "../src/models/params.js";
import {
  elevenLabsErrorResponse,
  languageOption,
  toAlaw,
  toMulaw,
  transcriptLanguage,
} from "../src/routes/elevenlabs.js";
import { resolveSpeech } from "../src/routes/openai.js";
import type { ModelInfo } from "../src/schemas.js";
import { toPcm16, type MirliService, type SpeakStreamEvent } from "../src/service.js";

const ASR_ID = "audiocpp-qwen3-asr-0-6b";
const TALK = "endpoint:talk";
const FX = "endpoint:fx";
const hasFfmpeg = spawnSync("ffmpeg", ["-version"], { stdio: "ignore" }).status === 0;

function wavBytes(seconds = 1, rate = 22_050, channels = 1): Buffer {
  const ch = Array.from({ length: Math.round(seconds * rate) }, (_, i) => Math.round(Math.sin(i / 10) * 8000));
  const wav = new WaveFile();
  wav.fromScratch(channels, rate, "16", channels === 1 ? ch : Array.from({ length: channels }, () => ch));
  return Buffer.from(wav.toBuffer());
}

function urlOf(server: Server): string {
  const address = server.address();
  return `http://127.0.0.1:${typeof address === "object" && address ? address.port : 0}`;
}

function multipart(fields: Record<string, string>, file: Buffer | null): { payload: Buffer; headers: Record<string, string> } {
  const boundary = "----testboundary7MA4YWxkTrZu0gW";
  const parts = Object.entries(fields).map(([name, value]) =>
    Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${name}"\r\n\r\n${value}\r\n`),
  );
  if (file) {
    parts.push(
      Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="a.wav"\r\nContent-Type: audio/wav\r\n\r\n`,
      ),
      file,
      Buffer.from("\r\n"),
    );
  }
  parts.push(Buffer.from(`--${boundary}--\r\n`));
  return { payload: Buffer.concat(parts), headers: { "content-type": `multipart/form-data; boundary=${boundary}` } };
}

/* ------------------------------------------------------------- pure parts */

describe("G.711", () => {
  // Every 16-bit sample, decoded by an independent implementation.
  const samples = Int16Array.from({ length: 65_536 }, (_, i) => i - 32_768);
  const pcm = Buffer.from(samples.buffer);

  it.each([
    ["mu-law", toMulaw, "8m", "fromMuLaw"],
    ["A-law", toAlaw, "8a", "fromALaw"],
  ] as const)("encodes %s within its step size", (_name, encode, depth, decode) => {
    const bytes = encode(pcm);
    expect(bytes.length).toBe(samples.length);
    const wav = new WaveFile();
    wav.fromScratch(1, 8000, depth, bytes);
    wav[decode]();
    const back = wav.getSamples(false, Int16Array) as unknown as Int16Array;
    let worst = 0;
    for (let i = 0; i < samples.length; i++) {
      const s = samples[i]!;
      // Mu-law clips at 32635; a segment's step is at most 1/16 of its level.
      const error = Math.abs(back[i]! - Math.max(-32_635, Math.min(32_635, s)));
      worst = Math.max(worst, error / (Math.abs(s) / 16 + 16));
    }
    expect(worst).toBeLessThanOrEqual(1);
  });

  it("encodes silence as the standard's idle bytes", () => {
    expect(toMulaw(Buffer.alloc(2))[0]).toBe(0xff);
    expect(toAlaw(Buffer.alloc(2))[0]).toBe(0xd5);
  });
});

describe("languageOption", () => {
  const model = (family: string) => ({ params: paramsFor(family) }) as ModelInfo;

  it("uses the model's own option name and regional code", () => {
    expect(languageOption(model("magpie_tts"), "fr")).toEqual({ language: "fr" });
    expect(languageOption(model("magpie_tts"), "pt")).toEqual({ language: "pt-BR" });
    expect(languageOption(model("index_tts2"), "JA")).toEqual({ lang: "ja" });
  });

  it("ignores a code the model lacks, one that fits several, and a model with no setting", () => {
    expect(languageOption(model("index_tts2"), "pl")).toEqual({});
    expect(languageOption(model("magpie_tts"), "ar")).toEqual({});
    expect(languageOption(model("chatterbox"), "fr")).toEqual({});
  });
});

describe("transcriptLanguage", () => {
  it("takes ISO 639-1 and 639-3, and refuses anything else", () => {
    expect(transcriptLanguage("en")).toBe("en");
    expect(transcriptLanguage("DEU")).toBe("de");
    expect(transcriptLanguage(undefined)).toBeNull();
    expect(() => transcriptLanguage("klingon")).toThrow(/language_code 'klingon'/);
  });
});

describe("resolveSpeech with no voice named", () => {
  const tts = (id: string, clones: boolean, status = "installed") =>
    ({ id, name: id, task: "tts", status, metered: false, voice_ids: [], requires_voice_reference: clones }) as unknown as ModelInfo;
  const pick = async (...models: ModelInfo[]) =>
    (await resolveSpeech({ listModels: async () => models } as unknown as MirliService, "eleven_multilingual_v2", "default")).model.id;

  it("skips a model that only clones, even one in memory", async () => {
    expect(await pick(tts("clone", true, "loaded"), tts("talk", false))).toBe("talk");
  });

  it("still names the clone-only model when it is all there is", async () => {
    expect(await pick(tts("clone", true))).toBe("clone");
  });
});

describe("elevenLabsErrorResponse", () => {
  it("answers a busy server as 429 system_busy and hides a crash", () => {
    for (const exc of [new GpuBusy("busy", 5), new QueueFull("full")]) {
      const { status, body } = elevenLabsErrorResponse(exc, "r1");
      expect(status).toBe(429);
      expect(body.detail).toMatchObject({ type: "rate_limit_error", code: "system_busy", request_id: "r1" });
    }
    const crash = elevenLabsErrorResponse(new Error("secret path C:/x"), "r2");
    expect(crash.status).toBe(500);
    expect(crash.body.detail).toMatchObject({ type: "internal_error", code: "internal_error", message: "Internal Server Error" });
  });
});

/* ------------------------------------------------------------ the routes */

describe("ElevenLabs-compatible routes", () => {
  let app: FastifyInstance;
  let dataDir: string;
  let stub: Server;
  let fail = false;
  let narratorId = "";
  let strandedId = "";
  const received: Record<string, unknown>[] = [];

  const post = (url: string, payload: Record<string, unknown>, headers: Record<string, string> = {}) =>
    app.inject({ method: "POST", url: `/elevenlabs${url}`, payload, headers });
  const get = (url: string) => app.inject({ method: "GET", url: `/elevenlabs${url}` });
  const speak = (voice: string, body: Record<string, unknown> = {}, format = "wav_24000") =>
    post(`/v1/text-to-speech/${encodeURIComponent(voice)}?output_format=${format}`, {
      text: "Hi.",
      model_id: "eleven_multilingual_v2",
      ...body,
    });
  const soundCount = async () => (await app.inject({ method: "GET", url: "/api/sounds" })).json().total as number;

  beforeAll(async () => {
    dataDir = await mkdtemp(join(tmpdir(), "mirli-elevenlabs-test-"));
    app = buildApp(new Config(dataDir), { serveUi: false });
    await app.ready();
    stub = createServer((req, res) => {
      let body = "";
      req.on("data", (c) => (body += c));
      req.on("end", () => {
        received.push(JSON.parse(body));
        if (fail) {
          res.statusCode = 500;
          res.end("CUDA error: out of memory");
          return;
        }
        res.setHeader("Content-Type", "audio/wav");
        res.end(wavBytes(1, 22_050, req.url === "/sfx" ? 2 : 1));
      });
    });
    await new Promise<void>((r) => stub.listen(0, "127.0.0.1", r));

    const put = async (id: string, payload: Record<string, unknown>) => {
      const resp = await app.inject({ method: "PUT", url: `/api/endpoints/${id}`, payload });
      expect(resp.statusCode).toBe(200);
    };
    await put("fx", {
      name: "Stub SFX",
      task: "sfx",
      url: `${urlOf(stub)}/sfx`,
      body_template: '{"text": "{{prompt}}", "seconds": "{{duration}}"}',
      max_duration_s: 20,
    });
    await put("talk", {
      name: "Stub speech",
      task: "speech",
      url: `${urlOf(stub)}/speech`,
      body_template: '{"input": "{{text}}", "voice": "{{voice}}"}',
      voices: ["alloy", "nova"],
    });
    const save = async (payload: Record<string, unknown>): Promise<string> => {
      const resp = await app.inject({ method: "POST", url: "/api/voices", payload });
      expect(resp.statusCode, resp.body).toBe(201);
      return resp.json().id as string;
    };
    narratorId = await save({ name: "Narrator", kind: "builtin", voice_id: "nova", model_id: TALK });
    const patched = await app.inject({
      method: "PATCH",
      url: `/api/voices/${narratorId}`,
      payload: { notes: "Calm.", attributes: { gender: "female", language: "en" } },
    });
    expect(patched.statusCode, patched.body).toBe(200);
    // A voice whose model has since been removed.
    await put("gone", {
      name: "Removed speech",
      task: "speech",
      url: `${urlOf(stub)}/speech`,
      body_template: '{"input": "{{text}}", "voice": "{{voice}}"}',
      voices: ["echo"],
    });
    strandedId = await save({ name: "Stranded", kind: "builtin", voice_id: "echo", model_id: "endpoint:gone" });
    const removed = await app.inject({ method: "DELETE", url: "/api/endpoints/gone", headers: { "x-soundbox": "1" } });
    expect(removed.statusCode, removed.body).toBeLessThan(300);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    fail = false;
    received.length = 0;
  });

  afterAll(async () => {
    await app.close();
    await new Promise((r) => stub.close(r));
    await rm(dataDir, { recursive: true, force: true });
  });

  it("refuses a clone its own model no longer takes a clip for, and a clone-only model with no voice", async () => {
    const svc = (app as unknown as { soundbox: MirliService }).soundbox;
    const voices = svc.listVoices();
    const clone = { ...voices.find((v) => v.id === narratorId)!, id: "clone-1", name: "Cloned", kind: "clone", voice_id: null };
    vi.spyOn(svc, "listVoices").mockReturnValue([...voices, clone as (typeof voices)[number]]);
    const speak = (voice: string, model_id: string) =>
      app.inject({ method: "POST", url: `/elevenlabs/v1/text-to-speech/${voice}?output_format=wav_44100`, payload: { text: "Hi.", model_id } });
    const dropped = await speak("clone-1", TALK);
    expect(dropped.statusCode, dropped.body).toBe(400);
    expect(dropped.json().detail).toMatchObject({ code: "invalid_voice_id" });

    const real = svc.listModels.bind(svc);
    vi.spyOn(svc, "listModels").mockImplementation(async () =>
      (await real()).map((m) => (m.id === TALK ? { ...m, requires_voice_reference: true } : m)),
    );
    const silent = await speak("default", TALK);
    expect(silent.statusCode, silent.body).toBe(400);
    expect(silent.json().detail.message).toMatch(/only speaks in a cloned voice/);
  });

  /* ------------------------------------------------------------- listings */

  it("lists voices once each, with the fields the schema requires", async () => {
    const body = (await get("/v1/voices?show_legacy=false")).json();
    const names = body.voices.map((v: { name: string }) => v.name);
    expect(names).toEqual(expect.arrayContaining(["Narrator", "alloy", "nova", "Model default"]));
    const ids = body.voices.map((v: { voice_id: string }) => v.voice_id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const v of body.voices) {
      for (const key of ["voice_id", "name", "category", "labels", "available_for_tiers", "high_quality_base_model_ids"]) {
        expect(v, key).toHaveProperty(key);
      }
    }
    expect(body.voices.find((v: { voice_id: string }) => v.voice_id === narratorId)).toMatchObject({
      category: "premade",
      labels: { gender: "female", language: "en" },
      description: "Calm.",
      high_quality_base_model_ids: [TALK],
      is_owner: true,
      created_at_unix: expect.any(Number),
    });
  });

  it("answers one voice by id, and 404 for an unknown one", async () => {
    expect((await get(`/v1/voices/${narratorId}`)).json().name).toBe("Narrator");
    const missing = await get("/v1/voices/21m00Tcm4TlvDq8ikWAM");
    expect(missing.statusCode).toBe(404);
    expect(missing.json().detail).toMatchObject({ type: "not_found", code: "voice_not_found", param: "voice_id" });
  });

  it("searches, filters, sorts and pages /v2/voices", async () => {
    const all = (await get("/v2/voices?page_size=100&include_total_count=true")).json();
    expect(all).toMatchObject({ has_more: false, next_page_token: null, total_count: all.voices.length });

    const names: string[] = [];
    let token: string | null = null;
    do {
      const page = (await get(`/v2/voices?page_size=2&sort=name&sort_direction=asc${token ? `&next_page_token=${token}` : ""}`)).json();
      names.push(...page.voices.map((v: { name: string }) => v.name));
      token = page.next_page_token;
      expect(page.has_more).toBe(token !== null);
    } while (token);
    expect(names).toEqual(all.voices.map((v: { name: string }) => v.name).sort((a: string, b: string) => a.localeCompare(b)));

    const found = async (q: string) => (await get(`/v2/voices?${q}`)).json().voices.map((v: { name: string }) => v.name);
    expect(await found("search=NARR")).toEqual(["Narrator"]);
    expect(await found("gender=female&language=en&language=fr")).toEqual(["Narrator"]);
    expect(await found(`voice_ids=${narratorId}&voice_ids=alloy`)).toEqual(["Narrator", "alloy"]);
    expect(await found("voice_type=default")).not.toContain("Narrator");
    expect(await found("category=professional")).toEqual([]);
  });

  it("refuses a bad page size, page token and filter value", async () => {
    for (const [q, code] of [
      ["page_size=0", "invalid_page_size"],
      ["page_size=101", "invalid_page_size"],
      ["next_page_token=abc", "invalid_cursor"],
      ["sort=age", "invalid_parameters"],
      ["voice_type=constructor", "invalid_parameters"],
    ]) {
      const resp = await get(`/v2/voices?${q}`);
      expect(resp.statusCode, q).toBe(400);
      expect(resp.json().detail).toMatchObject({ type: "validation_error", code });
    }
  });

  it("lists the ready speech models as a bare array", async () => {
    const models = (await get("/v1/models")).json();
    expect(models).toHaveLength(1);
    expect(models[0]).toMatchObject({
      model_id: TALK,
      name: "Stub speech",
      can_do_text_to_speech: true,
      maximum_text_length_per_request: 20_000,
      languages: [],
      model_rates: { character_cost_multiplier: 0 },
    });
  });

  it("names a language whose code is not a valid tag by its code", async () => {
    const svc = app.soundbox;
    const real = svc.listModels.bind(svc);
    vi.spyOn(svc, "listModels").mockImplementation(async () =>
      (await real()).map((m) => (m.id === TALK ? { ...m, params: paramsFor("magpie_tts") } : m)),
    );
    const { languages } = (await get("/v1/models")).json()[0];
    expect(languages).toContainEqual({ language_id: "fr", name: "French" });
    expect(languages.some((l: { language_id: string }) => l.language_id === "ar-MSA")).toBe(true);
  });

  it("leaves OpenAI's /v1/models alone", async () => {
    const resp = await app.inject({ method: "GET", url: "/v1/models" });
    expect(resp.json().object).toBe("list");
  });

  /* --------------------------------------------------------------- speech */

  it("reads in a saved voice on its own model, whatever eleven_* model is named", async () => {
    const before = await soundCount();
    const resp = await speak(narratorId, {
      voice_settings: { stability: 0.5, similarity_boost: 0.75, style: 0, use_speaker_boost: true },
      previous_text: "Before.",
    });
    expect(resp.statusCode).toBe(200);
    expect(resp.headers["content-type"]).toBe("audio/wav");
    expect(resp.headers["x-soundbox-model"]).toBe(TALK);
    expect(resp.headers["request-id"]).toMatch(/^[0-9a-f]{32}$/);
    expect(resp.headers["x-request-id"]).toBe(resp.headers["request-id"]);
    expect(received).toEqual([{ input: "Hi.", voice: "nova" }]);
    const clip = dsp.decodeWav(resp.rawPayload);
    expect(clip.sampleRate).toBe(24_000);
    expect(Math.abs(dsp.frameCount(clip.audio) - 24_000)).toBeLessThanOrEqual(2);
    // The library is left as it was.
    expect(await soundCount()).toBe(before);
  });

  it("refuses an unknown voice instead of reading in a default one", async () => {
    for (const path of ["/v1/text-to-speech/21m00Tcm4TlvDq8ikWAM", "/v1/text-to-speech/21m00Tcm4TlvDq8ikWAM/stream"]) {
      const resp = await post(`${path}?output_format=pcm_16000`, { text: "Hi." });
      expect(resp.statusCode).toBe(404);
      const { detail } = resp.json();
      expect(detail).toEqual({
        type: "not_found",
        code: "voice_not_found",
        status: "voice_not_found",
        message: expect.stringContaining("21m00Tcm4TlvDq8ikWAM"),
        request_id: resp.headers["request-id"],
        param: "voice_id",
      });
    }
    for (const empty of ["/v1/text-to-speech/", "/v1/text-to-speech/%20"]) {
      const resp = await post(`${empty}?output_format=pcm_16000`, { text: "Hi." });
      expect(resp.statusCode, empty).toBeGreaterThanOrEqual(400);
      expect(resp.json().detail.code).toBeTruthy();
    }
    expect(received).toEqual([]);
  });

  it("refuses a saved voice whose own model is not installed", async () => {
    expect(strandedId).not.toBe("");
    const resp = await speak(strandedId);
    expect(resp.statusCode).toBe(400);
    expect(resp.json().detail).toMatchObject({ code: "invalid_voice_id", param: "voice_id" });
    expect(resp.json().detail.message).toMatch(/endpoint:gone/);
    expect(received).toEqual([]);
  });

  it("reads 'default' on the model's default voice, because that was asked for by name", async () => {
    expect((await speak("default")).statusCode).toBe(200);
  });

  it("answers each headerless format at its own rate", async () => {
    for (const [format, type, bytes] of [
      ["pcm_8000", "audio/pcm", 16_000],
      ["pcm_16000", "audio/pcm", 32_000],
      ["pcm_44100", "audio/pcm", 88_200],
      ["ulaw_8000", "audio/basic", 8000],
      ["alaw_8000", "audio/x-alaw-basic", 8000],
    ] as const) {
      const resp = await speak("alloy", {}, format);
      expect(resp.statusCode, format).toBe(200);
      expect(resp.headers["content-type"]).toBe(type);
      expect(Math.abs(resp.rawPayload.length - bytes), format).toBeLessThanOrEqual(4);
    }
  });

  it.skipIf(!hasFfmpeg)("answers mp3_44100_128 by default", async () => {
    const resp = await post("/v1/text-to-speech/alloy", { text: "Hi." });
    expect(resp.statusCode).toBe(200);
    expect(resp.headers["content-type"]).toBe("audio/mpeg");
    expect(resp.headers["x-soundbox-sample-rate"]).toBe("44100");
    expect(resp.rawPayload.length).toBeGreaterThan(8000);
  });

  it("says ffmpeg is missing, and what works, before anything runs", async () => {
    const path = process.env["PATH"];
    process.env["PATH"] = "";
    try {
      const resp = await post("/v1/text-to-speech/alloy", { text: "Hi." });
      expect(resp.statusCode).toBe(400);
      expect(resp.json().detail).toMatchObject({ type: "validation_error", code: "invalid_output_format" });
      expect(resp.json().detail.message).toMatch(/default output_format.*ffmpeg.*pcm_24000/);
    } finally {
      process.env["PATH"] = path;
    }
    expect(received).toEqual([]);
  });

  it("refuses opus and made-up formats, and WAV on the stream", async () => {
    for (const format of ["opus_48000_64", "flac"]) {
      const resp = await speak("alloy", {}, format);
      expect(resp.statusCode).toBe(400);
      expect(resp.json().detail).toMatchObject({ code: "invalid_output_format", param: "output_format" });
    }
    const wav = await post("/v1/text-to-speech/alloy/stream?output_format=wav_44100", { text: "Hi." });
    expect(wav.statusCode).toBe(400);
    expect(received).toEqual([]);
  });

  it("names the field in a bad body", async () => {
    for (const [body, code, param] of [
      [{ text: undefined }, "missing_required_field", "text"],
      [{ text: "" }, "empty_text", "text"],
      [{ text: "x".repeat(20_001) }, "text_too_long", "text"],
      [{ voice_settings: { speed: "fast" } }, "invalid_voice_settings", "voice_settings.speed"],
      [{ seed: -1 }, "invalid_parameters", "seed"],
    ] as const) {
      const resp = await speak("alloy", body);
      expect(resp.statusCode, code).toBe(400);
      expect(resp.json().detail).toMatchObject({ type: "validation_error", code, param });
    }
    const wrong = await speak("alloy", { model_id: FX });
    expect(wrong.json().detail).toMatchObject({ code: "unsupported_model", param: "model_id" });
  });

  it("maps speed, language and seed where the model has them", async () => {
    const svc = app.soundbox;
    const real = svc.listModels.bind(svc);
    vi.spyOn(svc, "listModels").mockImplementation(async () =>
      (await real()).map((m) =>
        m.id === TALK ? { ...m, params: [...paramsFor("omnivoice"), ...paramsFor("magpie_tts")] } : m,
      ),
    );
    const spy = vi.spyOn(svc, "submitSpeak");
    await speak("alloy", { voice_settings: { speed: 1.1, stability: 0.2 }, language_code: "pt", seed: 2 ** 31 + 7 });
    expect(spy.mock.calls[0]![0]).toMatchObject({ request_options: { speed: "1.1", language: "pt-BR" }, seed: 7 });
    expect(Object.keys(spy.mock.calls[0]![0].request_options)).toHaveLength(2);
  });

  it("passes a failed read on as a 500 in the error shape", async () => {
    fail = true;
    const resp = await speak("alloy");
    expect(resp.statusCode).toBe(500);
    expect(resp.json().detail).toMatchObject({ type: "internal_error", code: "internal_error" });
    expect(resp.json().detail.message).toMatch(/^The GPU ran out of memory\./);
  });

  /* ------------------------------------------------------------- streaming */

  function streaming(script: () => AsyncGenerator<SpeakStreamEvent>) {
    const svc = app.soundbox;
    const real = svc.listModels.bind(svc);
    vi.spyOn(svc, "listModels").mockImplementation(async () =>
      (await real()).map((m) => (m.id === TALK ? { ...m, supports: { ...m.supports, streaming: true } } : m)),
    );
    return vi.spyOn(svc, "speakStream").mockImplementation(script as typeof svc.speakStream);
  }

  async function* stereo48k(): AsyncGenerator<SpeakStreamEvent> {
    yield { kind: "start", sampleRate: 48_000, channels: 2 };
    for (let c = 0; c < 10; c++) {
      const ch = Float32Array.from({ length: 4800 }, (_, i) => Math.sin((c * 4800 + i) / 9) * 0.4);
      yield { kind: "audio", pcm: toPcm16([ch, ch]), frames: 4800 };
    }
    yield { kind: "done", durationS: 1, ttftMs: 5, modelTtftMs: null, soundId: null };
  }

  it("streams PCM and G.711 as the model makes them, at the rate asked for", async () => {
    for (const [format, bytes] of [["pcm_16000", 32_000], ["pcm_44100", 88_200], ["ulaw_8000", 8000]] as const) {
      const spy = streaming(stereo48k);
      const resp = await post(`/v1/text-to-speech/${narratorId}/stream?output_format=${format}`, { text: "Hi.", seed: 3 });
      expect(resp.statusCode).toBe(200);
      expect(resp.rawPayload.length, format).toBe(bytes);
      expect(resp.headers["request-id"]).toMatch(/^[0-9a-f]{32}$/);
      expect(spy.mock.calls[0]![0]).toMatchObject({ model: TALK, seed: 3, save: false });
      vi.restoreAllMocks();
    }
    expect(received).toEqual([]);
  });

  it("falls back to the queue when the GPU is busy or the model can't stream", async () => {
    // eslint-disable-next-line require-yield
    streaming(async function* () {
      throw new GpuBusy("busy", 5);
    });
    const busy = await post("/v1/text-to-speech/alloy/stream?output_format=pcm_16000", { text: "Hi." });
    expect(busy.statusCode).toBe(200);
    vi.restoreAllMocks();
    const whole = await post("/v1/text-to-speech/alloy/stream?output_format=pcm_16000", { text: "Hi." });
    expect(Math.abs(whole.rawPayload.length - 32_000)).toBeLessThanOrEqual(4);
    expect(received).toHaveLength(2);
  });

  /* --------------------------------------------------------- sound effects */

  it("renders a sound effect on a ready model and leaves the library alone", async () => {
    const before = await soundCount();
    const resp = await post("/v1/sound-generation?output_format=wav_44100", {
      text: "Glass breaking",
      duration_seconds: 2,
      prompt_influence: 0.3,
      model_id: "eleven_text_to_sound_v2",
    });
    expect(resp.statusCode, resp.body.slice(0, 300)).toBe(200);
    expect(resp.headers["x-soundbox-model"]).toBe(FX);
    expect(received).toEqual([{ text: "Glass breaking", seconds: 2 }]);
    const clip = dsp.decodeWav(resp.rawPayload);
    expect([clip.sampleRate, clip.audio.length]).toEqual([44_100, 2]);
    expect(await soundCount()).toBe(before);
  });

  it("uses five seconds when no length is given, and refuses what it can't render", async () => {
    await post("/v1/sound-generation?output_format=pcm_16000", { text: "Rain" });
    expect(received).toEqual([{ text: "Rain", seconds: 5 }]);
    const long = await post("/v1/sound-generation?output_format=pcm_16000", { text: "Rain", duration_seconds: 31 });
    expect(long.json().detail).toMatchObject({ code: "invalid_parameters", param: "duration_seconds" });
    const over = await post("/v1/sound-generation?output_format=pcm_16000", { text: "Rain", duration_seconds: 25 });
    expect(over.statusCode).toBe(400);
    expect(over.json().detail.message).toMatch(/at most 20s/);
    const wrong = await post("/v1/sound-generation?output_format=pcm_16000", { text: "Rain", model_id: TALK });
    expect(wrong.json().detail.code).toBe("unsupported_model");
  });

  /* -------------------------------------------------------- speech to text */

  const transcribe = (fields: Record<string, string>, file: Buffer | null = wavBytes(0.5, 44_100, 2)) => {
    const { payload, headers } = multipart({ model_id: "scribe_v1", ...fields }, file);
    return app.inject({ method: "POST", url: "/elevenlabs/v1/speech-to-text", payload, headers });
  };

  it("refuses options it has nothing behind, by name", async () => {
    for (const [name, value] of [
      ["diarize", "true"],
      ["webhook", "true"],
      ["use_multi_channel", "true"],
      ["source_url", "https://example.com/a.mp3"],
      ["entity_redaction", "pii"],
      ["timestamps_granularity", "word"],
      ["additional_formats", '[{"format":"srt"}]'],
      ["language_code", "xx"],
    ] as const) {
      const resp = await transcribe({ [name]: value });
      expect(resp.statusCode, name).toBe(400);
      expect(resp.json().detail).toMatchObject({ code: "invalid_parameters", param: name });
    }
    const empty = await transcribe({}, null);
    expect(empty.json().detail).toMatchObject({ code: "missing_required_field", param: "file" });
  });

  it("takes the literal null that ElevenLabs' Python SDK sends for a field left out", async () => {
    const unset = { webhook_metadata: "null", entity_detection: "null", entity_redaction: "null" };
    // Past the checks: the missing model is the next thing to fail.
    expect((await transcribe(unset)).json().detail.code).toBe("model_not_found");
  });

  it("says no transcription model is installed", async () => {
    const resp = await transcribe({});
    expect(resp.statusCode).toBe(404);
    expect(resp.json().detail).toMatchObject({ type: "not_found", code: "model_not_found", param: "model_id" });
  });

  it("answers a transcript with the fields the schema requires", async () => {
    const svc = app.soundbox;
    await svc.updateSettings({ enabled_audiocpp_models: [ASR_ID] });
    const real = svc.models.get(ASR_ID);
    const fake = Object.create(real) as typeof real;
    const languages: (string | null)[] = [];
    Object.defineProperty(fake, "loaded", { get: () => true });
    fake.transcribe = async (_path, options) => {
      languages.push(options?.language ?? null);
      return { text: "hello there", language: "English" };
    };
    const getModel = svc.models.get.bind(svc.models);
    vi.spyOn(svc.models, "get").mockImplementation((id) => (id === ASR_ID ? fake : getModel(id)));
    vi.spyOn(svc, "pickTranscriber").mockResolvedValue(ASR_ID);

    const resp = await transcribe({ language_code: "eng", diarize: "false", tag_audio_events: "true" });
    expect(resp.statusCode, resp.body).toBe(200);
    expect(resp.json()).toEqual({
      language_code: "eng",
      language_probability: 0,
      text: "hello there",
      words: [],
      audio_duration_secs: 0.5,
    });
    const raw = await transcribe({ file_format: "pcm_s16le_16" }, Buffer.alloc(32_000));
    expect(raw.json().audio_duration_secs).toBe(1);
    expect(languages).toEqual(["en", null]);
  });

  /* ------------------------------------------------- checks before routing */

  it("answers an unknown path in the error shape", async () => {
    const resp = await get("/v1/text-to-speech/alloy/with-timestamps?model_id=x");
    expect(resp.statusCode).toBe(404);
    expect(resp.json().detail).toMatchObject({
      type: "not_found",
      message: "Mirli does not provide GET /v1/text-to-speech/alloy/with-timestamps.",
    });
    const malformed = await app.inject({
      method: "POST",
      url: "/elevenlabs/v1/text-to-speech/alloy",
      payload: "{",
      headers: { "content-type": "application/json" },
    });
    expect(malformed.statusCode).toBe(400);
    expect(malformed.json().detail.type).toBe("invalid_request");
  });

  it("refuses a foreign Host, and simple requests from another site", async () => {
    const host = await app.inject({ method: "GET", url: "/elevenlabs/v1/voices", headers: { host: "evil.example" } });
    expect(host.statusCode).toBe(403);
    expect(host.json().detail).toMatchObject({ type: "authorization_error", code: "forbidden", message: "Forbidden host" });

    const form = multipart({ model_id: "scribe_v1" }, wavBytes(0.2));
    for (const url of ["/elevenlabs/v1/speech-to-text", "/%65levenlabs/v1/speech-to-text"]) {
      for (const extra of [{ origin: "https://evil.example" }, { "sec-fetch-site": "cross-site" }]) {
        const resp = await app.inject({ method: "POST", url, payload: form.payload, headers: { ...form.headers, ...extra } });
        expect(resp.statusCode).toBe(403);
        expect(resp.json().detail.type).toBe("authorization_error");
      }
    }
    const json = await speak("alloy");
    expect(json.headers["access-control-allow-origin"]).toBeUndefined();
  });
});

/* ------------------------------------------------------------ access token */

describe("ElevenLabs-compatible routes on a server with an access token", () => {
  const TOKEN = "test-token-for-the-tests";
  let app: FastifyInstance;
  let dataDir: string;

  beforeAll(async () => {
    dataDir = await mkdtemp(join(tmpdir(), "mirli-elevenlabs-token-"));
    app = buildApp(new Config(dataDir), { serveUi: false, apiToken: TOKEN });
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
    await rm(dataDir, { recursive: true, force: true });
  });

  const get = (url: string, headers: Record<string, string> = {}) => app.inject({ method: "GET", url, headers });

  it("protects every spelling of the prefix", () => {
    for (const p of ["/elevenlabs", "/elevenlabs/v1/voices", "/%65levenlabs/v1/voices"]) expect(isProtectedPath(p)).toBe(true);
    expect(isProtectedPath("/elevenlabsx")).toBe(false);
  });

  it("refuses every route without the token", async () => {
    const form = multipart({ model_id: "scribe_v1" }, wavBytes(0.2));
    const calls = [
      get("/elevenlabs/v1/models"),
      get("/elevenlabs/v1/voices"),
      get("/elevenlabs/v1/voices/default"),
      get("/elevenlabs/v2/voices"),
      get("/%65levenlabs/v1/voices"),
      app.inject({ method: "POST", url: "/elevenlabs/v1/text-to-speech/default", payload: { text: "Hi." } }),
      app.inject({ method: "POST", url: "/elevenlabs/v1/text-to-speech/default/stream", payload: { text: "Hi." } }),
      app.inject({ method: "POST", url: "/elevenlabs/v1/sound-generation", payload: { text: "Hi." } }),
      app.inject({ method: "POST", url: "/elevenlabs/v1/speech-to-text", payload: form.payload, headers: form.headers }),
    ];
    for (const resp of await Promise.all(calls)) {
      expect(resp.statusCode).toBe(401);
      expect(resp.json().detail).toMatchObject({ type: "authentication_error", code: "missing_api_key" });
    }
  });

  it("takes the token as xi-api-key or as a bearer token, here and nowhere else", async () => {
    expect((await get("/elevenlabs/v1/voices", { "xi-api-key": TOKEN })).statusCode).toBe(200);
    expect((await get("/elevenlabs/v1/voices", { authorization: `Bearer ${TOKEN}` })).statusCode).toBe(200);
    expect((await get("/v1/models", { "xi-api-key": TOKEN })).statusCode).toBe(401);
    expect((await get("/api/settings", { "xi-api-key": TOKEN })).statusCode).toBe(401);
  });

  it("refuses a cross-site upload that carries the token", async () => {
    const form = multipart({ model_id: "scribe_v1" }, wavBytes(0.2));
    const resp = await app.inject({
      method: "POST",
      url: "/elevenlabs/v1/speech-to-text",
      payload: form.payload,
      headers: { ...form.headers, "xi-api-key": TOKEN, origin: "https://evil.example" },
    });
    expect(resp.statusCode).toBe(403);
  });

  it("counts wrong keys as guesses, then locks the address out", async () => {
    for (let i = 0; i < MAX_FAILURES; i++) {
      const resp = await get("/elevenlabs/v1/voices", i % 2 ? { authorization: `Bearer ${TOKEN}${i}` } : { "xi-api-key": `${TOKEN}${i}` });
      expect(resp.statusCode).toBe(401);
      expect(resp.json().detail.code).toBe("invalid_api_key");
    }
    const locked = await get("/elevenlabs/v1/voices", { "xi-api-key": TOKEN });
    expect(locked.statusCode).toBe(429);
    expect(locked.headers["retry-after"]).toBeDefined();
    expect(locked.json().detail).toMatchObject({ type: "rate_limit_error", code: "rate_limit_exceeded" });
  });
});

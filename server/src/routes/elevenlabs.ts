/**
 * ElevenLabs-compatible routes, so a program written for ElevenLabs can use
 * this server by changing its base URL to `<server>/elevenlabs`:
 *
 *   POST /v1/text-to-speech/:voice_id          text to speech
 *   POST /v1/text-to-speech/:voice_id/stream   the same, sent as it is made
 *   POST /v1/text-to-speech/:voice_id/with-timestamps   the audio and when each character is said
 *   GET  /v1/text-to-speech/:voice_id/stream-input   a WebSocket, in elevenlabsSocket.ts
 *   POST /v1/sound-generation                  text to sound effect
 *   POST /v1/speech-to-text                    speech to text
 *   GET  /v1/voices, /v1/voices/:voice_id, /v2/voices
 *   GET  /v1/models
 *
 * They sit under a prefix because `/v1/models` is already OpenAI's. Like the
 * routes in openai.ts they run what the app runs, through the steps that file
 * exports; only the request and response shapes differ.
 *
 * The shapes follow ElevenLabs' public OpenAPI document
 * (https://api.elevenlabs.io/openapi.json) and its errors page
 * (https://elevenlabs.io/docs/eleven-api/resources/errors). What this server
 * can't do is refused when ignoring it would give a wrong answer, and ignored
 * otherwise. docs/API-ELEVENLABS.md lists which is which.
 */

import { READ_NUMBERS, type ReadNumbers } from "../speech/prepare.js";
import { characterTimes } from "../speech/words.js";
import { randomUUID } from "node:crypto";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z, ZodError } from "zod";

import * as dsp from "../audio/dsp.js";
import { runFfmpeg, wav16Bytes, writeWav16 } from "../audio/encode.js";
import { ELEVENLABS_PREFIX } from "../auth.js";
import { decodeAudio, decodePcm16 } from "../endpoints/client.js";
import { GpuBusy } from "../errors.js";
import { asrLanguage } from "../models/audiocpp.js";
import { generateRequestSchema, type ModelInfo, type Voice } from "../schemas.js";
import { toPcm16, type MirliService } from "../service.js";
import { formatProblem, resampleExact } from "../soundExport/encode.js";
import {
  DEFAULT_VOICE,
  OpenAiHttpError,
  READY,
  STREAM_MAX_CHARS,
  deliveryOptions,
  detailText,
  errorResponse,
  findModel,
  finishSound,
  headerSafe,
  openSpeechStream,
  parseMultipart,
  queueSpeech,
  resolveSpeech,
  sendStream,
  transcribeClip,
  type SpeechChoice,
  type SpeechRead,
} from "./openai.js";
import { hangUpSignal } from "./render.js";

export const CLIENT = "ElevenLabs-compatible API";
const MAX_TEXT = 20_000;

/* ------------------------------------------------------------------ errors */

/** The body of every error, as documented on ElevenLabs' errors page. */
export interface ElevenLabsError {
  detail: {
    type: string;
    code: string;
    message: string;
    /** Their legacy name for `code`. */
    status: string;
    request_id: string;
    param: string | null;
  };
}

/** An error with one of ElevenLabs' own codes. */
export class ElevenLabsHttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly code: string,
    readonly param: string | null = null,
  ) {
    super(message);
  }
}

/** `type` and the general `code` for a status, from the errors page. */
function kindOf(status: number): { type: string; code: string } {
  if (status === 401) return { type: "authentication_error", code: "invalid_api_key" };
  if (status === 403) return { type: "authorization_error", code: "forbidden" };
  if (status === 404) return { type: "not_found", code: "not_found" };
  if (status === 409) return { type: "conflict", code: "conflict" };
  if (status === 429) return { type: "rate_limit_error", code: "rate_limit_exceeded" };
  if (status === 413) return { type: "invalid_request", code: "request_too_large" };
  if (status === 415) return { type: "invalid_request", code: "invalid_content_type" };
  if (status >= 500) return { type: "internal_error", code: "internal_error" };
  return { type: "invalid_request", code: "bad_request" };
}

const VALIDATION_CODES = new Set([
  "empty_text",
  "text_too_long",
  "invalid_parameters",
  "missing_required_field",
  "invalid_voice_settings",
  "invalid_voice_id",
  "unsupported_model",
  "invalid_audio",
  "invalid_output_format",
  "invalid_page_size",
  "invalid_cursor",
]);

export function elevenLabsError(
  status: number,
  message: string,
  requestId: string,
  code: string | null = null,
  param: string | null = null,
): ElevenLabsError {
  const kind = kindOf(status);
  const named = code ?? kind.code;
  const type = status === 400 && VALIDATION_CODES.has(named) ? "validation_error" : kind.type;
  return { detail: { type, code: named, message, status: named, request_id: requestId, param } };
}

/** openai.ts's codes, as status and code here. Codes left out take the
 *  general one for their status. */
const FROM_OPENAI: Record<string, { status: number; code: string; param?: string }> = {
  voice_not_found: { status: 404, code: "voice_not_found", param: "voice_id" },
  model_not_installed: { status: 404, code: "model_not_found", param: "model_id" },
  model_not_found: { status: 400, code: "unsupported_model", param: "model_id" },
  gpu_busy: { status: 429, code: "system_busy" },
  queue_full: { status: 429, code: "system_busy" },
};

function zodError(exc: ZodError): { message: string; code: string; param: string | null } {
  const issue = exc.issues[0];
  const param = issue?.path.length ? issue.path.map(String).join(".") : null;
  const message = issue ? (param ? `${param}: ${issue.message}` : issue.message) : "Invalid request";
  let code = "invalid_parameters";
  if (param === "text" && issue?.code === "too_small") code = "empty_text";
  else if (param === "text" && issue?.code === "too_big") code = "text_too_long";
  else if (param?.startsWith("voice_settings")) code = "invalid_voice_settings";
  else if (issue?.code === "invalid_type" && /undefined/.test(issue.message)) code = "missing_required_field";
  return { message, code, param };
}

/** The status and body for anything thrown inside these routes. */
export function elevenLabsErrorResponse(exc: unknown, requestId: string): { status: number; body: ElevenLabsError } {
  if (exc instanceof ElevenLabsHttpError) {
    return { status: exc.status, body: elevenLabsError(exc.status, exc.message, requestId, exc.code, exc.param) };
  }
  if (exc instanceof ZodError) {
    const { message, code, param } = zodError(exc);
    return { status: 400, body: elevenLabsError(400, message, requestId, code, param) };
  }
  const { status, body } = errorResponse(exc);
  const mapped = body.error.code ? FROM_OPENAI[body.error.code] : undefined;
  const answer = mapped?.status ?? status;
  return {
    status: answer,
    body: elevenLabsError(answer, body.error.message, requestId, mapped?.code ?? null, mapped?.param ?? null),
  };
}

/** The id sent as `request-id` and in error bodies, made on first use. The JS
 *  SDK's `requestId` reads `x-request-id`, so it goes out under both names. */
function requestIdOf(reply: FastifyReply): string {
  const existing = reply.getHeader("request-id");
  if (typeof existing === "string") return existing;
  const id = randomUUID().replaceAll("-", "");
  reply.header("request-id", id).header("x-request-id", id);
  return id;
}

/** The answer for a path under the prefix that no route matches. */
export function elevenLabsNotFound(request: FastifyRequest, reply: FastifyReply): FastifyReply {
  const path = request.url.split("?")[0]!.slice(ELEVENLABS_PREFIX.length);
  const message = `Mirli does not provide ${request.method} ${path}.`;
  return reply.code(404).send(elevenLabsError(404, message, requestIdOf(reply)));
}

/* ----------------------------------------------------------------- formats */

export interface OutputFormat {
  name: string;
  codec: "mp3" | "pcm" | "ulaw" | "alaw" | "wav";
  rate: number;
  kbps: number;
}

const DEFAULT_FORMAT = "mp3_44100_128";

/** The `output_format` values of ElevenLabs' spec that can be made here.
 *  Opus is left out: the spec names the codec and bitrate but not the
 *  container, so there is nothing to match. */
const MP3_FORMATS = ["22050_32", "24000_48", "44100_32", "44100_64", "44100_96", "44100_128", "44100_192"];
const RATES = [8000, 16000, 22050, 24000, 32000, 44100, 48000];

function formatTable(wav: boolean): Map<string, OutputFormat> {
  const all: OutputFormat[] = MP3_FORMATS.map((f) => {
    const [rate, kbps] = f.split("_").map(Number) as [number, number];
    return { name: `mp3_${f}`, codec: "mp3", rate, kbps };
  });
  for (const rate of RATES) all.push({ name: `pcm_${rate}`, codec: "pcm", rate, kbps: 0 });
  if (wav) for (const rate of RATES) all.push({ name: `wav_${rate}`, codec: "wav", rate, kbps: 0 });
  all.push({ name: "ulaw_8000", codec: "ulaw", rate: 8000, kbps: 0 });
  all.push({ name: "alaw_8000", codec: "alaw", rate: 8000, kbps: 0 });
  return new Map(all.map((f) => [f.name, f]));
}

const WHOLE_FORMATS = formatTable(true);
/** Their streaming endpoint takes no WAV. */
export const STREAM_FORMATS = formatTable(false);

const CONTENT_TYPES: Record<OutputFormat["codec"], string> = {
  mp3: "audio/mpeg",
  pcm: "audio/pcm",
  ulaw: "audio/basic",
  alaw: "audio/x-alaw-basic",
  wav: "audio/wav",
};

type Query = Record<string, string | string[] | undefined>;

export function queryOne(request: FastifyRequest, name: string): string | null {
  const raw = (request.query as Query)[name];
  const value = Array.isArray(raw) ? raw[raw.length - 1] : raw;
  return value === undefined || value === "" ? null : value;
}

function queryAll(request: FastifyRequest, name: string): string[] {
  const raw = (request.query as Query)[name];
  return (Array.isArray(raw) ? raw : raw === undefined ? [] : [raw]).filter(Boolean);
}

/** The `output_format` asked for, checked before any model runs. */
export async function outputFormat(request: FastifyRequest, formats: Map<string, OutputFormat>): Promise<OutputFormat> {
  const asked = queryOne(request, "output_format") ?? DEFAULT_FORMAT;
  const format = formats.get(asked);
  if (!format) {
    throw new ElevenLabsHttpError(
      400,
      `output_format '${asked}' is not available here. Formats that work: ${[...formats.keys()].join(", ")}.`,
      "invalid_output_format",
      "output_format",
    );
  }
  if (format.codec === "mp3" && (await formatProblem("mp3")) !== null) {
    throw new ElevenLabsHttpError(
      400,
      `${asked}${queryOne(request, "output_format") ? "" : " (the default output_format)"} needs ffmpeg with an MP3 ` +
        "encoder on the server's PATH. Formats that work without it: " +
        `${[...formats.values()].filter((f) => f.codec !== "mp3").map((f) => f.name).join(", ")}.`,
      "invalid_output_format",
      "output_format",
    );
  }
  return format;
}

/** 16-bit PCM to G.711 (ITU-T G.711), one byte a sample. */
export function toMulaw(pcm: Buffer): Buffer {
  const out = Buffer.allocUnsafe(pcm.length >> 1);
  for (let i = 0; i < out.length; i++) {
    const s = pcm.readInt16LE(i * 2);
    const sign = s < 0 ? 0x80 : 0;
    const m = Math.min(Math.abs(s), 32635) + 132;
    const exponent = 31 - Math.clz32(m) - 7;
    out[i] = ~(sign | (exponent << 4) | ((m >> (exponent + 3)) & 0x0f)) & 0xff;
  }
  return out;
}

export function toAlaw(pcm: Buffer): Buffer {
  const out = Buffer.allocUnsafe(pcm.length >> 1);
  for (let i = 0; i < out.length; i++) {
    const s = pcm.readInt16LE(i * 2);
    // A-law marks a positive sample with the sign bit set.
    const sign = s < 0 ? 0 : 0x80;
    const m = s < 0 ? ~s : s;
    const exponent = m < 256 ? 0 : 31 - Math.clz32(m) - 7;
    const mantissa = (m >> (exponent === 0 ? 4 : exponent + 3)) & 0x0f;
    out[i] = (sign | (exponent << 4) | mantissa) ^ 0x55;
  }
  return out;
}

export const ENCODERS: Partial<Record<OutputFormat["codec"], (pcm: Buffer) => Buffer>> = { ulaw: toMulaw, alaw: toAlaw };

/** A finished sound's WAV as the format asked for. */
async function encodeSound(path: string, format: OutputFormat): Promise<Buffer> {
  const clip = dsp.readWav(path);
  const headerless = format.codec !== "wav" && format.codec !== "mp3";
  const audio = dsp.clip(
    resampleExact(headerless ? [dsp.mixToMono(clip.audio)] : clip.audio, clip.sampleRate, format.rate),
  );
  if (format.codec === "wav") return wav16Bytes(audio, format.rate);
  if (format.codec !== "mp3") {
    const pcm = toPcm16(audio);
    return ENCODERS[format.codec]?.(pcm) ?? pcm;
  }
  const dir = await mkdtemp(join(tmpdir(), "mirli-elevenlabs-"));
  try {
    const src = join(dir, "in.wav");
    const dst = join(dir, "out.mp3");
    writeWav16(src, audio, format.rate);
    const codec = ["-c:a", "libmp3lame", "-b:a", `${format.kbps}k`, "-f", "mp3"];
    const r = await runFfmpeg(
      ["-y", "-loglevel", "error", "-i", src, "-map_metadata", "-1", ...codec, dst],
      dsp.TRANSCODE_TIMEOUT_MS,
    );
    if (!r.ok) throw new Error(`MP3 encode failed: ${r.error}`);
    return await readFile(dst);
  } finally {
    await rm(dir, { recursive: true, force: true }).catch(() => {});
  }
}

/** Encode a sound that was made for this request, drop it from the library,
 *  and send it. */
async function sendSound(
  svc: MirliService,
  reply: FastifyReply,
  sound: { soundId: string; path: string },
  format: OutputFormat,
): Promise<FastifyReply> {
  let bytes: Buffer;
  try {
    bytes = await encodeSound(sound.path, format);
  } finally {
    await svc.discardSound(sound.soundId).catch(() => {});
  }
  return reply
    .header("Content-Type", CONTENT_TYPES[format.codec])
    .header("X-Soundbox-Sample-Rate", String(format.rate))
    .send(bytes);
}

/* ------------------------------------------------------------------ speech */

/** `speed` is the one setting with a counterpart here. The others are typed
 *  so a malformed request is caught, then ignored. */
export const voiceSettingsSchema = z.object({
  speed: z.number().min(0.25).max(4).nullish(),
  stability: z.number().nullish(),
  similarity_boost: z.number().nullish(),
  style: z.number().nullish(),
  use_speaker_boost: z.boolean().nullish(),
});

const speechSchema = z.object({
  text: z.string().min(1).max(MAX_TEXT),
  model_id: z.string().max(200).nullish(),
  language_code: z.string().max(40).nullish(),
  voice_settings: voiceSettingsSchema.nullish(),
  seed: z.number().int().min(0).max(4_294_967_295).nullish(),
  apply_text_normalization: z.enum(READ_NUMBERS).nullish(),
});

/** Mirli's seeds are 31-bit. A larger one is folded, so the same seed still
 *  gives the same read. */
export const foldSeed = (seed: number | null | undefined): number | null => (seed == null ? null : seed % 2 ** 31);

/** The model's own language setting: its option name and choices. */
export function languageParam(model: ModelInfo): { name: string; choices: string[] } | null {
  const param = model.params.find((p) => p.name === "language" || p.name === "lang");
  const choices = (param?.choices ?? []).map(String).filter((c) => c !== "auto");
  return param && choices.length ? { name: param.name, choices } : null;
}

/** `language_code` as the model's own option. A code it does not have is
 *  ignored, which is what ElevenLabs documents for an unsupported one. */
export function languageOption(model: ModelInfo, code: string | null | undefined): Record<string, string> {
  const param = code ? languageParam(model) : null;
  if (!param) return {};
  const wanted = code!.toLowerCase();
  const exact = param.choices.find((c) => c.toLowerCase() === wanted);
  // `pt` means the model's `pt-BR` when that is its only Portuguese.
  const regional = param.choices.filter((c) => c.toLowerCase().startsWith(`${wanted}-`));
  const choice = exact ?? (regional.length === 1 ? regional[0] : undefined);
  return choice ? { [param.name]: choice } : {};
}

/** Whether a model can speak in a saved voice, or in none. */
export function voiceFits(model: ModelInfo, saved: Voice | undefined): boolean {
  if (!saved) return true;
  if (saved.kind === "builtin") return saved.model_id === model.id || model.voice_ids.includes(saved.voice_id ?? "");
  // A clone needs a model that takes a clip, even the one it was made on: a
  // custom endpoint's template can change afterwards.
  return model.supports.voice_reference;
}

/** Model and voice for a request. The voice must be one the model can really
 *  speak in: an unknown id, or a saved voice tied to a model that is not the
 *  one reading, is refused instead of falling back to a default voice. */
export async function chooseSpeech(svc: MirliService, voiceId: string, modelId: string | null): Promise<SpeechChoice> {
  if (!voiceId.trim()) {
    throw new ElevenLabsHttpError(400, "The path has no voice_id.", "invalid_voice_id", "voice_id");
  }
  let choice: SpeechChoice;
  try {
    choice = await resolveSpeech(svc, modelId, voiceId);
  } catch (exc) {
    if (exc instanceof OpenAiHttpError && exc.code === "voice_not_found") {
      throw new ElevenLabsHttpError(
        404,
        `No voice has the id '${voiceId}'. GET ${ELEVENLABS_PREFIX}/v1/voices lists the voices on this server.`,
        "voice_not_found",
        "voice_id",
      );
    }
    throw exc;
  }
  const { model } = choice;
  const saved = svc.listVoices().find((v) => v.id === choice.voiceId);
  if (!choice.voiceId && model.requires_voice_reference) {
    throw new ElevenLabsHttpError(
      400,
      `${model.name} only speaks in a cloned voice. Name one from GET ${ELEVENLABS_PREFIX}/v1/voices.`,
      "invalid_voice_id",
      "voice_id",
    );
  }
  if (saved && !voiceFits(model, saved)) {
    throw new ElevenLabsHttpError(
      400,
      `${saved.name} can't be read on ${model.name}.` +
        (saved.model_id ? ` It was made on ${saved.model_id}, which has to be installed.` : ""),
      "invalid_voice_id",
      "voice_id",
    );
  }
  return choice;
}

/** "auto" is what their SDK sends for "no preference", so the setting decides:
 *  someone who turned it off here keeps it off. */
export const normalizationOf = (mode: ReadNumbers | null | undefined): ReadNumbers | null =>
  mode === "on" || mode === "off" ? mode : null;

function registerSpeech(app: FastifyInstance, svc: MirliService): void {
  const prepare = async (request: FastifyRequest, reply: FastifyReply, formats: Map<string, OutputFormat>) => {
    const body = speechSchema.parse(request.body ?? {});
    const format = await outputFormat(request, formats);
    const { voice_id } = request.params as { voice_id: string };
    const choice = await chooseSpeech(svc, voice_id, body.model_id ?? null);
    const read: SpeechRead = {
      choice,
      text: body.text,
      requestOptions: {
        ...deliveryOptions(choice.model, body.voice_settings?.speed ?? 1, null),
        ...languageOption(choice.model, body.language_code),
      },
      seed: foldSeed(body.seed),
      readNumbers: normalizationOf(body.apply_text_normalization),
      keep: false,
      client: CLIENT,
    };
    reply.header("X-Soundbox-Model", choice.model.id).header("X-Soundbox-Voice", headerSafe(choice.voiceName));
    return { format, read, language: body.language_code };
  };

  app.post("/v1/text-to-speech/:voice_id", async (request, reply) => {
    const { format, read } = await prepare(request, reply, WHOLE_FORMATS);
    return sendSound(svc, reply, await queueSpeech(svc, hangUpSignal(reply), read), format);
  });

  app.post("/v1/text-to-speech/:voice_id/with-timestamps", async (request, reply) => {
    const { format, read, language } = await prepare(request, reply, WHOLE_FORMATS);
    await svc.requireAligner();
    const sound = await queueSpeech(svc, hangUpSignal(reply), { ...read, wordTimings: true, language });
    try {
      const timed = svc.soundWords(sound.soundId);
      const characters = timed?.words.length ? characterTimes(read.text, timed.words) : null;
      return {
        audio_base64: (await encodeSound(sound.path, format)).toString("base64"),
        alignment: characters && {
          characters: characters.map((c) => c.character),
          character_start_times_seconds: characters.map((c) => c.start_s),
          character_end_times_seconds: characters.map((c) => c.end_s),
        },
        normalized_alignment: null,
      };
    } finally {
      await svc.discardSound(sound.soundId).catch(() => {});
    }
  });

  app.post("/v1/text-to-speech/:voice_id/stream", async (request, reply) => {
    const { format, read } = await prepare(request, reply, STREAM_FORMATS);
    const gone = hangUpSignal(reply);
    // MP3 is encoded from the finished read, so it arrives whole.
    if (format.codec !== "mp3" && read.choice.model.supports.streaming && read.text.length <= STREAM_MAX_CHARS) {
      const stream = await openSpeechStream(svc, gone, read);
      if (stream) {
        return sendStream(request, reply, stream, {
          sse: false,
          wav: false,
          rate: format.rate,
          contentType: CONTENT_TYPES[format.codec],
          encode: ENCODERS[format.codec],
        });
      }
    }
    return sendSound(svc, reply, await queueSpeech(svc, gone, read), format);
  });
}

/* ----------------------------------------------------------- sound effects */

/** The length when `duration_seconds` is left out. ElevenLabs guesses one
 *  from the prompt; this is `/api/generate`'s default. */
const DEFAULT_SOUND_S = 5;

const soundSchema = z.object({
  text: z.string().min(1).max(2000),
  model_id: z.string().max(200).nullish(),
  duration_seconds: z.number().min(0.5).max(30).nullish(),
  loop: z.boolean().nullish(),
  prompt_influence: z.number().min(0).max(1).nullish(),
});

/** The model `model_id` names, else a ready sound effect model: the one in
 *  memory first, and never one that may charge per render. */
async function chooseSoundModel(svc: MirliService, modelId: string | null): Promise<ModelInfo> {
  const models = await svc.listModels();
  const named = modelId ? findModel(models, modelId) : null;
  if (named) {
    if (named.task !== "gen") {
      throw new ElevenLabsHttpError(400, `${named.name} does not make sound effects.`, "unsupported_model", "model_id");
    }
    if (!READY.has(named.status)) {
      throw new ElevenLabsHttpError(404, `${named.name} is not downloaded on this server.`, "model_not_found", "model_id");
    }
    return named;
  }
  const ready = models.filter((m) => m.task === "gen" && m.category === "sfx" && READY.has(m.status) && !m.metered);
  const chosen = ready.find((m) => m.status === "loaded") ?? ready[0];
  if (!chosen) {
    throw new ElevenLabsHttpError(
      404,
      "No sound effect model is installed. Open the Mirli app and download one from the Models page.",
      "model_not_found",
      "model_id",
    );
  }
  return chosen;
}

function registerSoundGeneration(app: FastifyInstance, svc: MirliService): void {
  app.post("/v1/sound-generation", async (request, reply) => {
    const body = soundSchema.parse(request.body ?? {});
    const format = await outputFormat(request, WHOLE_FORMATS);
    const model = await chooseSoundModel(svc, body.model_id ?? null);
    reply.header("X-Soundbox-Model", model.id);
    const job = svc.submitGenerate(
      generateRequestSchema.parse({
        model: model.id,
        prompt: body.text,
        duration_s: body.duration_seconds ?? Math.min(DEFAULT_SOUND_S, model.max_duration_s),
        loop: body.loop ?? false,
        origin: { source: "api", client_name: CLIENT },
      }),
    );
    return sendSound(svc, reply, await finishSound(svc, hangUpSignal(reply), job, "render"), format);
  });
}

/* ---------------------------------------------------------- speech to text */

/** ISO 639-3 for the languages a transcription can report. */
const ISO_639_3: Record<string, string> = {
  zh: "zho", en: "eng", yue: "yue", ar: "ara", de: "deu", fr: "fra", es: "spa", pt: "por", id: "ind", it: "ita",
  ko: "kor", ru: "rus", th: "tha", vi: "vie", ja: "jpn", tr: "tur", hi: "hin", ms: "msa", nl: "nld", sv: "swe",
  da: "dan", fi: "fin", pl: "pol", cs: "ces", fil: "fil", fa: "fas", el: "ell", hu: "hun", mk: "mkd", ro: "ron",
};

/** A `language_code` (ISO 639-1 or 639-3) as the recogniser's own code. */
export function transcriptLanguage(code: string | null | undefined): string | null {
  const wanted = code?.trim().toLowerCase();
  if (!wanted) return null;
  const short = Object.keys(ISO_639_3).find((k) => k === wanted || ISO_639_3[k] === wanted);
  if (!short) {
    throw new ElevenLabsHttpError(
      400,
      `language_code '${code}' is not supported. Codes that work: ${Object.keys(ISO_639_3).join(", ")}.`,
      "invalid_parameters",
      "language_code",
    );
  }
  return short;
}

/** What the model reported ("English", "en"), as ISO 639-3. `und` is ISO's
 *  code for an undetermined language. */
function reportedLanguage(reported: unknown, hint: string | null): string {
  let short = hint;
  try {
    short = asrLanguage(typeof reported === "string" ? reported : null) ?? hint;
  } catch {
    // A name that is not on the list.
  }
  return short ? ISO_639_3[short] ?? short : "und";
}

/** Fields that change what the answer means. Mirli has nothing behind them,
 *  so asking for one is refused. */
const REFUSED_FLAGS = ["diarize", "webhook", "use_multi_channel"];
const REFUSED_FIELDS = ["source_url", "cloud_storage_url", "entity_detection", "entity_redaction", "transcript_edit"];

function refuseUnsupported(fields: Map<string, string>): void {
  // ElevenLabs' Python SDK sends every field it was not given as `null`.
  const asked = (name: string): string => {
    const value = fields.get(name)?.trim() ?? "";
    return value === "null" ? "" : value;
  };
  const refuse = (name: string, why: string): never => {
    throw new ElevenLabsHttpError(400, `${name} is not supported by this server${why}.`, "invalid_parameters", name);
  };
  for (const name of REFUSED_FLAGS) {
    if (["true", "1"].includes(asked(name).toLowerCase())) refuse(name, "");
  }
  for (const name of REFUSED_FIELDS) {
    if (asked(name)) refuse(name, name.endsWith("_url") ? ": send the audio as 'file'" : "");
  }
  const extra = asked("additional_formats");
  if (extra && extra !== "[]") refuse("additional_formats", "");
  const granularity = asked("timestamps_granularity");
  if (granularity && granularity !== "none") {
    refuse("timestamps_granularity", ": transcripts have no timings, so send 'none' or leave it out");
  }
}

function registerSpeechToText(app: FastifyInstance, svc: MirliService): void {
  app.post("/v1/speech-to-text", async (request, reply) => {
    const contentType = String(request.headers["content-type"] ?? "");
    if (!Buffer.isBuffer(request.body) || !contentType.toLowerCase().startsWith("multipart/form-data")) {
      throw new ElevenLabsHttpError(400, "Send the audio as multipart/form-data.", "invalid_content_type");
    }
    const { fields, files } = parseMultipart(request.body, contentType);
    refuseUnsupported(fields);
    const hint = transcriptLanguage(fields.get("language_code"));
    const file = files.get("file");
    if (!file || file.data.length === 0) {
      throw new ElevenLabsHttpError(400, "The form has no 'file' with audio in it.", "missing_required_field", "file");
    }
    let clip: { audio: dsp.Audio; sampleRate: number };
    try {
      clip =
        fields.get("file_format")?.trim() === "pcm_s16le_16"
          ? decodePcm16(file.data, 16_000)
          : await decodeAudio(file.data, "", 16_000);
    } catch {
      throw new ElevenLabsHttpError(
        400,
        "That file could not be read as audio. WAV always works; other formats need ffmpeg on the server's PATH.",
        "invalid_audio",
        "file",
      );
    }
    const { modelId, result } = await transcribeClip(svc, hangUpSignal(reply), clip, fields.get("model_id")?.trim() || null, hint);
    reply.header("X-Soundbox-Model", modelId);
    return {
      language_code: reportedLanguage(result["language"], hint),
      // Required by the schema; the recognisers here report neither.
      language_probability: 0,
      words: [],
      text: String(result["text"] ?? ""),
      audio_duration_secs: Math.round((dsp.frameCount(clip.audio) / clip.sampleRate) * 1000) / 1000,
    };
  });
}

/* ---------------------------------------------------------------- listings */

interface ListedVoice {
  voice_id: string;
  name: string;
  category: "cloned" | "premade";
  labels: Record<string, string>;
  description: string | null;
  created_at_unix: number | null;
  is_owner: boolean;
  [key: string]: unknown;
}

function voiceEntry(
  id: string,
  name: string,
  models: string[],
  attributes: object | null | undefined,
  saved: Voice | null,
): ListedVoice {
  const labels = Object.entries(attributes ?? {}).filter((e): e is [string, string] => typeof e[1] === "string");
  const created = saved ? Date.parse(saved.created_at) : NaN;
  return {
    voice_id: id,
    name,
    samples: null,
    category: saved?.kind === "clone" ? "cloned" : "premade",
    fine_tuning: null,
    labels: Object.fromEntries(labels),
    description: saved?.notes ?? null,
    preview_url: null,
    available_for_tiers: [],
    settings: null,
    sharing: null,
    high_quality_base_model_ids: models,
    is_owner: saved !== null,
    is_legacy: false,
    is_mixed: false,
    created_at_unix: Number.isNaN(created) ? null : Math.floor(created / 1000),
  };
}

/**
 * The voices a request can name with any `model_id`: the saved ones, the ready
 * models' own, and the default voice. Each id appears once. A metered model's
 * own voices are left out because such a model is used only when named.
 */
export async function listVoices(svc: MirliService): Promise<ListedVoice[]> {
  const ready = (await svc.listModels()).filter((m) => m.task === "tts" && READY.has(m.status) && !m.metered);
  const saved = svc.listVoices();
  const out = saved.map((v) => voiceEntry(v.id, v.name, v.model_id ? [v.model_id] : [], v.attributes, v));
  const taken = new Set(saved.flatMap((v) => [v.id, v.name.toLowerCase()]));
  const builtin = new Map<string, ListedVoice>();
  for (const m of ready) {
    for (const id of m.voice_ids) {
      const key = id.toLowerCase();
      if (taken.has(key)) continue;
      const seen = builtin.get(key);
      if (seen) (seen["high_quality_base_model_ids"] as string[]).push(m.id);
      else builtin.set(key, voiceEntry(id, id, [m.id], m.voice_attributes?.[id], null));
    }
  }
  out.push(...builtin.values());
  if (!builtin.has(DEFAULT_VOICE) && ready.some((m) => !m.requires_voice_reference)) {
    out.push(voiceEntry(DEFAULT_VOICE, "Model default", [], null, null));
  }
  return out;
}

const VOICE_TYPES: Record<string, (v: ListedVoice) => boolean> = {
  personal: (v) => v.is_owner,
  "non-default": (v) => v.is_owner,
  "non-community": (v) => v.is_owner,
  saved: (v) => v.is_owner,
  default: (v) => !v.is_owner,
  community: () => false,
  workspace: () => false,
};

/** `GET /v2/voices`' filters, order and page. */
function searchVoices(request: FastifyRequest, all: ListedVoice[]): Record<string, unknown> {
  const one = (name: string) => queryOne(request, name);
  const invalid = (name: string, message: string, code = "invalid_parameters"): never => {
    throw new ElevenLabsHttpError(400, message, code, name);
  };

  const size = Number(one("page_size") ?? 10);
  if (!Number.isInteger(size) || size < 1 || size > 100) {
    invalid("page_size", "page_size must be a whole number from 1 to 100.", "invalid_page_size");
  }
  const token = one("next_page_token");
  if (token !== null && !/^\d{1,9}$/.test(token)) {
    invalid("next_page_token", "next_page_token is not one this server gave out.", "invalid_cursor");
  }
  const sort = one("sort");
  if (sort !== null && sort !== "name" && sort !== "created_at_unix") {
    invalid("sort", "sort must be 'name' or 'created_at_unix'.");
  }
  const direction = one("sort_direction");
  if (direction !== null && direction !== "asc" && direction !== "desc") {
    invalid("sort_direction", "sort_direction must be 'asc' or 'desc'.");
  }

  const tests: ((v: ListedVoice) => boolean)[] = [];
  const type = one("voice_type");
  if (type !== null) {
    if (!Object.hasOwn(VOICE_TYPES, type)) {
      invalid("voice_type", `voice_type must be one of ${Object.keys(VOICE_TYPES).join(", ")}.`);
    }
    tests.push(VOICE_TYPES[type]!);
  }
  const category = one("category");
  if (category !== null) tests.push((v) => v.category === category);
  // Filters on things no voice here has.
  if (one("fine_tuning_state") !== null || one("collection_id") !== null || one("high_quality") === "true") {
    tests.push(() => false);
  }
  for (const label of ["gender", "age", "accent"]) {
    const wanted = one(label)?.toLowerCase();
    if (wanted) tests.push((v) => v.labels[label]?.toLowerCase() === wanted);
  }
  for (const [param, label] of [["language", "language"], ["use_cases", "use_case"]] as const) {
    const wanted = queryAll(request, param).map((x) => x.toLowerCase());
    if (wanted.length) tests.push((v) => wanted.includes(v.labels[label]?.toLowerCase() ?? ""));
  }
  const ids = queryAll(request, "voice_ids");
  if (ids.length) tests.push((v) => ids.includes(v.voice_id));
  const search = one("search")?.toLowerCase();
  if (search) {
    tests.push((v) =>
      [v.name, v.description ?? "", v.category, ...Object.values(v.labels)].some((t) => t.toLowerCase().includes(search)),
    );
  }

  const found = all.filter((v) => tests.every((t) => t(v)));
  if (sort !== null) {
    const sign = direction === "desc" ? -1 : 1;
    found.sort((a, b) =>
      sign * (sort === "name" ? a.name.localeCompare(b.name) : (a.created_at_unix ?? 0) - (b.created_at_unix ?? 0)),
    );
  }
  const start = Number(token ?? 0);
  const end = start + size;
  const more = end < found.length;
  return {
    voices: found.slice(start, end),
    has_more: more,
    total_count: found.length,
    next_page_token: more ? String(end) : null,
  };
}

/** A language code's English name, or the code: a model's own codes are not
 *  all valid tags (`ar-MSA`), and Intl throws on those. */
function languageName(code: string): string {
  try {
    return new Intl.DisplayNames(["en"], { type: "language" }).of(code) ?? code;
  } catch {
    return code;
  }
}

function registerListings(app: FastifyInstance, svc: MirliService): void {
  app.get("/v1/voices", async () => ({ voices: await listVoices(svc) }));

  app.get("/v2/voices", async (request) => searchVoices(request, await listVoices(svc)));

  app.get("/v1/voices/:voice_id", async (request) => {
    const { voice_id } = request.params as { voice_id: string };
    const voice = (await listVoices(svc)).find((v) => v.voice_id === voice_id);
    if (!voice) {
      throw new ElevenLabsHttpError(404, `No voice has the id '${voice_id}'.`, "voice_not_found", "voice_id");
    }
    return voice;
  });

  app.get("/v1/models", async () => {
    return (await svc.listModels())
      .filter((m) => m.task === "tts" && READY.has(m.status))
      .map((m) => ({
        model_id: m.id,
        name: m.name,
        can_be_finetuned: false,
        can_do_text_to_speech: true,
        can_do_voice_conversion: false,
        can_use_style: false,
        can_use_speaker_boost: false,
        serves_pro_voices: false,
        // Mirli has no credits to count.
        token_cost_factor: 0,
        description: m.description,
        requires_alpha_access: false,
        max_characters_request_free_user: MAX_TEXT,
        max_characters_request_subscribed_user: MAX_TEXT,
        maximum_text_length_per_request: MAX_TEXT,
        languages: (languageParam(m)?.choices ?? []).map((c) => ({ language_id: c, name: languageName(c) })),
        model_rates: { character_cost_multiplier: 0 },
        concurrency_group: "standard",
      }));
  });
}

/* ------------------------------------------------------------------ routes */

/** Request ids and ElevenLabs' error shape, for the routes of one scope. */
export function useElevenLabsShapes(scope: FastifyInstance): void {
  scope.addHook("onRequest", async (_request, reply) => {
    requestIdOf(reply);
  });

  scope.setErrorHandler((error, _request, reply) => {
    const { status, body } = elevenLabsErrorResponse(error, requestIdOf(reply));
    if (error instanceof GpuBusy && error.retryAfterS !== null) {
      reply.header("Retry-After", String(error.retryAfterS));
    }
    return reply.code(status).send(body);
  });

  // The server-wide checks (Host, access token, capabilities) answer with a
  // `detail` string; here `detail` is an object.
  scope.addHook("preSerialization", async (request, reply, payload) => {
    if (reply.statusCode < 400 || payload === null || typeof payload !== "object") return payload;
    const detail = (payload as Record<string, unknown>)["detail"];
    if (detail === undefined || (typeof detail === "object" && !Array.isArray(detail))) return payload;
    const id = requestIdOf(reply);
    if (reply.statusCode === 401) {
      const code = request.headers["xi-api-key"] || request.headers.authorization ? "invalid_api_key" : "missing_api_key";
      return elevenLabsError(401, "This Mirli needs its access token. Send it as xi-api-key.", id, code);
    }
    return elevenLabsError(reply.statusCode, detailText(detail), id);
  });
}

export function registerElevenLabs(app: FastifyInstance, svc: MirliService): void {
  void app.register(
    async (scope) => {
      scope.addContentTypeParser("multipart/form-data", { parseAs: "buffer" }, (_req, body, done) => {
        done(null, body);
      });

      useElevenLabsShapes(scope);
      registerSpeech(scope, svc);
      registerSoundGeneration(scope, svc);
      registerSpeechToText(scope, svc);
      registerListings(scope, svc);
    },
    { prefix: ELEVENLABS_PREFIX },
  );
}

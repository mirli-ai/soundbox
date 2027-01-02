/**
 * `GET /elevenlabs/v1/text-to-speech/:voice_id/stream-input`: ElevenLabs'
 * WebSocket for text that arrives in pieces.
 *
 * The messages follow
 * https://elevenlabs.io/docs/api-reference/text-to-speech/v-1-text-to-speech-voice-id-stream-input
 * and what their Python SDK (2.86.0, realtime_tts.py) does with the answers:
 * it reads until the server closes with 1000, and takes any frame with a
 * `message` key as an error. docs/API-ELEVENLABS.md lists the differences.
 *
 * Text is read in whole sentences where ElevenLabs cuts at a character count,
 * because the models here read a sentence better than a piece of one.
 */

import { spawn } from "node:child_process";
import { pipeline } from "node:stream/promises";

import type { FastifyInstance, FastifyRequest } from "fastify";
import type { WebSocket } from "ws";
import { z } from "zod";

import { SentenceBuffer } from "../audio/sentences.js";
import { NothingToRead } from "../errors.js";
import { TagCarry } from "../speech/tags.js";
import { ELEVENLABS_PREFIX } from "../auth.js";
import type { MirliService } from "../service.js";
import { MAX_PENDING_CHARS, SpeechSession, reading } from "../sockets/session.js";
import { READ_NUMBERS, type ReadNumbers } from "../speech/prepare.js";
import { refuseForeignPage, upgradeRequired } from "../sockets/server.js";
import {
  CLIENT,
  ENCODERS,
  ElevenLabsHttpError,
  STREAM_FORMATS,
  chooseSpeech,
  elevenLabsErrorResponse,
  foldSeed,
  languageOption,
  normalizationOf,
  outputFormat,
  queryOne,
  useElevenLabsShapes,
  voiceSettingsSchema,
  type OutputFormat,
} from "./elevenlabs.js";
import { deliveryOptions, readPcm, type SpeechChoice } from "./openai.js";

const DEFAULT_IDLE_S = 20;
const MAX_IDLE_S = 180;
/** ElevenLabs' default: characters to collect before each read. */
const DEFAULT_SCHEDULE = [120, 160, 250, 290];
/** Sentences are read together up to this length. */
const MAX_READ_CHARS = 1_000;
/** Audio bytes in one frame. Python's `websockets` refuses a frame of 1 MiB,
 *  and base64 adds a third. */
const MAX_FRAME_AUDIO = 256 * 1024;

const generationSchema = z.object({
  chunk_length_schedule: z.array(z.number().min(50).max(500)).min(1).max(50).nullish(),
});

const messageSchema = z.object({
  text: z.string(),
  flush: z.boolean().nullish(),
  try_trigger_generation: z.boolean().nullish(),
  voice_settings: voiceSettingsSchema.nullish(),
  // The reference and the guide spell it differently.
  generation_config: generationSchema.nullish(),
  generator_config: generationSchema.nullish(),
});

interface StreamOptions {
  voiceId: string;
  modelId: string | null;
  language: string | null;
  seed: number | null;
  readNumbers: ReadNumbers | null;
  autoMode: boolean;
  idleMs: number;
  format: OutputFormat;
}

function wholeNumber(request: FastifyRequest, name: string, max: number): number | null {
  const raw = queryOne(request, name);
  if (raw === null) return null;
  if (!/^\d{1,10}$/.test(raw) || Number(raw) > max) {
    throw new ElevenLabsHttpError(400, `${name} must be a whole number from 0 to ${max}.`, "invalid_parameters", name);
  }
  return Number(raw);
}

function normalization(request: FastifyRequest): ReadNumbers | null {
  const name = "apply_text_normalization";
  const raw = queryOne(request, name);
  if (raw === null) return null;
  const mode = READ_NUMBERS.find((m) => m === raw);
  if (!mode) throw new ElevenLabsHttpError(400, `${name} must be auto, on or off.`, "invalid_parameters", name);
  return normalizationOf(mode);
}

/** The query, checked before the socket opens. */
async function streamOptions(request: FastifyRequest): Promise<StreamOptions> {
  const model = queryOne(request, "model_id");
  const idle = wholeNumber(request, "inactivity_timeout", 1_000_000) ?? DEFAULT_IDLE_S;
  return {
    voiceId: (request.params as { voice_id: string }).voice_id,
    // What their Python SDK sent for "not given" before September 2026.
    modelId: model === "Ellipsis" ? null : model,
    language: queryOne(request, "language_code"),
    seed: foldSeed(wholeNumber(request, "seed", 4_294_967_295)),
    readNumbers: normalization(request),
    autoMode: queryOne(request, "auto_mode")?.toLowerCase() === "true",
    idleMs: Math.min(Math.max(idle, 1), MAX_IDLE_S) * 1000,
    format: await outputFormat(request, STREAM_FORMATS),
  };
}

/** PCM through one ffmpeg, as MP3 frames with no header or tags, so the reads
 *  of a session join into one file. */
async function* toMp3(pcm: AsyncIterable<Buffer>, format: OutputFormat): AsyncGenerator<Buffer> {
  const input = ["-f", "s16le", "-ar", String(format.rate), "-ac", "1", "-i", "pipe:0"];
  const output = ["-c:a", "libmp3lame", "-b:a", `${format.kbps}k`, "-map_metadata", "-1"];
  const bare = ["-write_xing", "0", "-id3v2_version", "0", "-flush_packets", "1", "-f", "mp3", "pipe:1"];
  const proc = spawn("ffmpeg", ["-loglevel", "error", ...input, ...output, ...bare], {
    windowsHide: true,
    stdio: ["pipe", "pipe", "ignore"],
  });
  const exited = new Promise<number | null>((resolve) => {
    proc.on("error", () => resolve(null));
    proc.on("close", resolve);
  });
  const fed = pipeline(pcm, proc.stdin);
  fed.catch(() => {});
  try {
    for await (const chunk of proc.stdout) yield chunk as Buffer;
    await fed;
    if ((await exited) !== 0) throw new Error("MP3 encode failed");
  } finally {
    proc.kill();
  }
}

class StreamInputSession extends SpeechSession {
  private readonly buffer = new SentenceBuffer();
  private readonly tags = new TagCarry();
  /** Whole sentences not yet sent to be read. */
  private ready: string[] = [];
  private schedule = DEFAULT_SCHEDULE;
  private step = 0;
  private speed = 1;
  /** Characters of the reads that are queued or running. */
  private queued = 0;
  private started = false;
  private choice: SpeechChoice | null = null;
  private finished = false;

  constructor(
    private readonly svc: MirliService,
    socket: WebSocket,
    private readonly options: StreamOptions,
  ) {
    super(socket, options.idleMs);
  }

  protected notJson(): Error {
    return new ElevenLabsHttpError(
      400,
      "Could not parse input message as JSON, ensure to send a valid JSON.",
      "input_message_json_decode_fail",
    );
  }

  protected onIdle(): void {
    this.refuse(
      "input_timeout_exceeded",
      `Have not received a new text input within the timeout of ${this.options.idleMs / 1000} seconds. ` +
        'Send the end of input text (empty string "") when done.',
      1008,
    );
  }

  protected fail(exc: unknown): void {
    const { status, body } = elevenLabsErrorResponse(exc, "");
    this.refuse(body.detail.code, body.detail.message, status >= 500 ? 1011 : 1008);
  }

  /** The error frame their server sends, then a close with the same code. */
  private refuse(error: string, message: string, code: number): void {
    this.send({ message, error, code });
    this.close(code, message);
  }

  protected handle(raw: unknown): void {
    if (this.finished) return;
    const message = messageSchema.parse(raw);
    const schedule = (message.generation_config ?? message.generator_config)?.chunk_length_schedule;
    if (schedule) this.schedule = schedule;
    if (message.voice_settings?.speed != null) this.speed = message.voice_settings.speed;
    // At the first message, as theirs does: a bad voice or model is an error
    // frame the client is ready to read.
    if (!this.started) this.enqueue(() => this.choose());
    this.started = true;

    if (this.queued + this.collected() + message.text.length > MAX_PENDING_CHARS) {
      throw new ElevenLabsHttpError(400, `Over ${MAX_PENDING_CHARS} characters are waiting to be read.`, "text_too_long", "text");
    }
    this.ready.push(...this.buffer.push(message.text));
    if (message.text === "" || message.flush) {
      const rest = this.buffer.flush();
      if (rest) this.ready.push(rest);
      this.say();
    } else if (this.options.autoMode || message.try_trigger_generation || this.collected() >= this.threshold()) {
      this.say();
    }
    if (message.text === "") {
      this.finished = true;
      this.enqueue(async () => {
        const pause = this.tags.end();
        if (pause) await reading.run(this.signal, () => this.read(pause, this.speed));
        this.send({ audio: null, isFinal: true });
        this.close(1000);
      });
    }
  }

  private collected(): number {
    return this.ready.reduce((n, s) => n + s.length, this.buffer.pending);
  }

  private threshold(): number {
    return this.schedule[Math.min(this.step, this.schedule.length - 1)]!;
  }

  private async choose(): Promise<void> {
    this.choice = await chooseSpeech(this.svc, this.options.voiceId, this.options.modelId);
  }

  /** Read the whole sentences collected so far. */
  private say(): void {
    if (!this.ready.length) return;
    this.step++;
    const { speed } = this;
    const reads: string[] = [];
    for (const sentence of this.ready) {
      const last = reads.at(-1);
      if (last !== undefined && last.length + sentence.length < MAX_READ_CHARS) reads[reads.length - 1] = `${last} ${sentence}`;
      else reads.push(sentence);
    }
    this.ready = [];
    for (const sentences of reads) {
      this.queued += sentences.length;
      this.enqueue(async () => {
        const text = this.choice ? this.tags.next(sentences, this.choice.model.family) : sentences;
        if (text === null) {
          this.queued -= sentences.length;
          return;
        }
        await this.drained();
        await reading.run(this.signal, () => this.read(text, speed)).catch((exc: unknown) => {
          // "[laugh]" on its own, and this model cannot: nothing to hear.
          if (!(exc instanceof NothingToRead)) throw exc;
        });
        this.queued -= sentences.length;
      });
    }
  }

  private async read(text: string, speed: number): Promise<void> {
    const { format, language, seed, readNumbers } = this.options;
    const choice = this.choice!;
    const read = {
      choice,
      text,
      requestOptions: { ...deliveryOptions(choice.model, speed, null), ...languageOption(choice.model, language) },
      seed,
      readNumbers,
      keep: false,
      client: CLIENT,
    };
    const pieces = readPcm(this.svc, this.signal, read, format.rate);
    const pcm = (async function* () {
      for await (const piece of pieces) yield piece.pcm;
    })();
    const encode = ENCODERS[format.codec];
    for await (const chunk of format.codec === "mp3" ? toMp3(pcm, format) : pcm) {
      const audio = encode?.(chunk) ?? chunk;
      for (let at = 0; at < audio.length; at += MAX_FRAME_AUDIO) {
        const part = audio.subarray(at, at + MAX_FRAME_AUDIO);
        // No model here reports when each character is spoken.
        this.send({ audio: part.toString("base64"), isFinal: null, normalizedAlignment: null, alignment: null });
      }
    }
  }
}

export function registerElevenLabsSocket(app: FastifyInstance, svc: MirliService): void {
  void app.register(
    async (scope) => {
      useElevenLabsShapes(scope);
      const options = new WeakMap<FastifyRequest, StreamOptions>();
      scope.route({
        method: "GET",
        url: "/v1/text-to-speech/:voice_id/stream-input",
        preValidation: async (request, reply) => {
          const refused = refuseForeignPage(request);
          if (refused) return reply.code(403).send({ detail: refused });
          if (request.ws) options.set(request, await streamOptions(request));
        },
        handler: upgradeRequired,
        wsHandler: (socket, request) => void new StreamInputSession(svc, socket, options.get(request)!),
      });
    },
    { prefix: ELEVENLABS_PREFIX },
  );
}

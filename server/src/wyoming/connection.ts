/**
 * One Wyoming connection.
 *
 * Home Assistant opens one per operation and closes it itself, in these orders
 * (homeassistant/components/wyoming tts.py and stt.py, 2026.12.4):
 *
 *   describe                                       -> info
 *   synthesize                                     -> audio-start, audio-chunk..., audio-stop
 *   synthesize-start, synthesize-chunk...,
 *     synthesize (the whole text again),
 *     synthesize-stop                              -> the same audio, then synthesize-stopped
 *   transcribe, audio-start, audio-chunk...,
 *     audio-stop                                   -> transcript
 *
 * A failure is answered with `error` and then a close: releases before 2026.9
 * ignore the event, and would wait for ever on an open connection.
 */

import type { Socket } from "node:net";

import * as dsp from "../audio/dsp.js";
import { SentenceBuffer } from "../audio/sentences.js";
import { TagCarry } from "../speech/tags.js";
import { splitLongParagraph } from "../audiobook/import/text.js";
import { GpuBusy, NothingToRead, QueueFull } from "../errors.js";
import { getLogger } from "../logging.js";
import { languageOption, voiceFits } from "../routes/elevenlabs.js";
import {
  OpenAiHttpError,
  errorResponse,
  readPcm,
  resolveSpeech,
  transcribeClip,
  type SpeechChoice,
} from "../routes/openai.js";
import type { MirliService } from "../service.js";
import { Turns } from "../turns.js";
import { wyomingInfo } from "./info.js";
import { Bytes, EventReader, ProtocolError, encodeEvent, type WyomingEvent } from "./protocol.js";

const log = getLogger("mirli.wyoming");

const CLIENT = "Wyoming";
const MAX_TEXT_CHARS = 20_000;
/** Longest clip to transcribe. */
const MAX_CLIP_S = 300;
const MAX_CLIP_BYTES = 16 * 1024 * 1024;
/** Clips held by every connection together, waiting or being transcribed. */
export const MAX_HELD_BYTES = 64 * 1024 * 1024;
/** Requests waiting on one connection. Home Assistant sends one. */
const MAX_WAITING = 2;
/** Requests from every connection together that may be in Mirli's queue. It
 *  has ten places, and the app needs some. */
export const MAX_WORKING = 4;
/** Whole text is read in pieces of this length, so the client can keep up. */
const MAX_READ_CHARS = 1_000;
const MAX_PING_CHARS = 1_000;
/** Long, because Home Assistant leaves a gap while a language model thinks. */
export const IDLE_MS = 5 * 60_000;
/** A clip is let go when no audio has come for this long, or when it has been
 *  open for longer than it could last. Every clip held leaves less for others,
 *  so sending anything else does not keep one. */
export const CLIP_GAP_MS = 30_000;
export const CLIP_OPEN_MS = (MAX_CLIP_S + 30) * 1000;
/** A client that has stopped reading what it asked for. */
const STALLED_MS = 60_000;
/** Audio queued for the client before the next sentence is started. */
const MAX_BACKLOG_BYTES = 4 * 1024 * 1024;
/** Past this the client is not reading at all. Above the backlog by more than
 *  one piece of speech comes to. */
const MAX_UNREAD_BYTES = 24 * 1024 * 1024;

/** What every connection shares. */
export class WyomingLoad {
  /** Bytes of clips held. */
  held = 0;
  /** When something was last asked for, other than `describe`. */
  usedAt = 0;
  readonly turns = new Turns(MAX_WORKING);
}

interface VoiceRequest {
  name: string | null;
  language: string | null;
}

/** Text arriving between `synthesize-start` and `synthesize-stop`. */
interface SpeechStream {
  voice: VoiceRequest;
  buffer: SentenceBuffer;
  tags: TagCarry;
  chars: number;
  out: AudioOut;
}

interface Clip {
  language: string | null;
  model: string | null;
  format: { rate: number; width: number; channels: number } | null;
  pcm: Bytes;
  startedAt: number;
  /** When audio last came. */
  heardAt: number;
}

const text = (value: unknown): string | null => (typeof value === "string" && value.trim() ? value.trim() : null);

function voiceOf(data: Record<string, unknown>): VoiceRequest {
  const voice = (data["voice"] ?? {}) as Record<string, unknown>;
  return { name: text(voice["name"]), language: text(voice["language"]) };
}

/** One `audio-start` ... `audio-stop` group. Home Assistant ignores a second
 *  `audio-start`, so everything in an answer has the first one's rate. */
class AudioOut {
  rate: number | null = null;

  constructor(private readonly send: (type: string, data: Record<string, unknown> | null, payload?: Buffer) => void) {}

  private format(rate: number): Record<string, unknown> {
    return { rate, width: 2, channels: 1 };
  }

  write(rate: number, pcm: Buffer): void {
    if (this.rate === null) {
      this.rate = rate;
      this.send("audio-start", this.format(rate));
    }
    this.send("audio-chunk", this.format(this.rate), pcm);
  }

  stop(): void {
    // A client that never saw `audio-start` has nothing to stop, but one with
    // text that holds no words still waits for the group to end.
    if (this.rate === null) this.send("audio-start", this.format(22_050));
    this.send("audio-stop", null);
  }
}

export class WyomingConnection {
  private readonly reader = new EventReader();
  private readonly abort = new AbortController();
  /** Requests run one after another, in the order they came. */
  private work: Promise<void> = Promise.resolve();
  private waiting = 0;
  private stream: SpeechStream | null = null;
  private clip: Clip | null = null;
  private wantedLanguage: { language: string | null; model: string | null } = { language: null, model: null };
  private failed = false;
  private describing = false;
  private readonly timer: NodeJS.Timeout;
  private activeAt = Date.now();
  private sentAt = Date.now();
  private sent = 0;

  constructor(
    private readonly svc: MirliService,
    private readonly socket: Socket,
    private readonly load: WyomingLoad,
    onClose: () => void,
  ) {
    socket.setNoDelay(true);
    socket.on("data", (chunk) => this.receive(chunk as Buffer));
    socket.on("close", () => {
      clearInterval(this.timer);
      // Cancels what is running: nobody is listening any more.
      this.abort.abort();
      // A clip already handed over is released when its work has settled.
      this.dropClip();
      onClose();
    });
    this.timer = setInterval(() => this.checkIdle(), 15_000);
    this.timer.unref();
  }

  destroy(): void {
    this.socket.destroy();
  }

  private checkIdle(): void {
    const now = Date.now();
    if (this.clip && (now - this.clip.heardAt > CLIP_GAP_MS || now - this.clip.startedAt > CLIP_OPEN_MS)) {
      // At once, not when the client has taken the answer.
      this.dropClip();
      this.fail(new OpenAiHttpError(408, "The audio was not finished in time.", "audio_timeout"));
      return;
    }
    const backlog = this.socket.writableLength;
    // Only what the client has taken counts: one that keeps sending and never
    // reads is stalled all the same.
    const sent = this.socket.bytesWritten - backlog;
    if (backlog === 0 || sent !== this.sent) this.sentAt = now;
    this.sent = sent;
    if (this.waiting > 0 || backlog > 0) this.activeAt = now;
    if (now - this.sentAt > STALLED_MS || now - this.activeAt > IDLE_MS) this.destroy();
  }

  private dropClip(): void {
    if (this.clip) this.release(this.clip.pcm.length);
    this.clip = null;
  }

  private release(bytes: number): void {
    this.load.held -= bytes;
  }

  private send(type: string, data: Record<string, unknown> | null = null, payload?: Buffer): void {
    if (!this.socket.writable) return;
    this.socket.write(encodeEvent(type, data, payload));
    if (this.socket.writableLength > MAX_UNREAD_BYTES) this.destroy();
  }

  private fail(exc: unknown): void {
    if (this.failed || this.abort.signal.aborted) return;
    this.failed = true;
    const { status, body } = errorResponse(exc);
    log.warning(`Wyoming request failed: ${body.error.message}`);
    // A model's own failure can quote paths, or a custom endpoint's address and
    // answer. Nobody signed in to see those, so they stay in the log.
    const ours = (exc instanceof OpenAiHttpError && status < 500) || exc instanceof QueueFull || exc instanceof GpuBusy;
    this.send("error", {
      text: ours ? body.error.message : "The model could not finish this. The reason is in Mirli's log.",
      code: ours ? body.error.code ?? "error" : "model_error",
    });
    this.abort.abort();
    // `end` sends what is queued first. The timer covers a peer that never
    // closes its own side.
    this.socket.end();
    const timer = setTimeout(() => this.socket.destroy(), 5_000).unref();
    this.socket.once("close", () => clearTimeout(timer));
  }

  private receive(chunk: Buffer): void {
    if (this.failed) return;
    this.activeAt = Date.now();
    try {
      for (const event of this.reader.push(chunk)) this.handle(event);
    } catch (exc) {
      // Not Wyoming at all: no answer, which an HTTP client could read.
      if (exc instanceof ProtocolError) this.socket.destroy();
      else this.fail(exc);
    }
  }

  private checkWaiting(): void {
    if (this.waiting >= MAX_WAITING) {
      throw new OpenAiHttpError(429, "Too many requests are waiting on this connection.", "queue_full");
    }
  }

  /** `settled` runs whatever happens, once nothing holds on to the request. */
  private run(task: () => Promise<void>, settled?: () => void): void {
    this.waiting++;
    this.load.usedAt = Date.now();
    this.work = this.work
      // Before taking a place, so a client that reads slowly holds neither a
      // place nor the GPU.
      .then(() => this.drained())
      .then(() => this.load.turns.run(this.abort.signal, task))
      .catch((exc: unknown) => this.fail(exc))
      .finally(() => {
        settled?.();
        this.waiting--;
        this.load.usedAt = Date.now();
      });
  }

  private handle(event: WyomingEvent): void {
    const { type, data } = event;
    switch (type) {
      case "describe":
        // Not queued: Home Assistant asks every 30 seconds and waits 5 for
        // the answer, whatever the GPU is doing.
        if (this.describing) return;
        this.describing = true;
        void wyomingInfo(this.svc)
          .then(
            (info) => this.send("info", { ...info }),
            (exc: unknown) => this.fail(exc),
          )
          .finally(() => {
            this.describing = false;
          });
        return;
      case "ping":
        this.send("pong", { text: text(data["text"])?.slice(0, MAX_PING_CHARS) ?? null });
        return;
      case "synthesize":
        // Inside a stream this is the whole text again, for servers that
        // cannot stream.
        if (!this.stream) this.synthesize(data);
        return;
      case "synthesize-start":
        if (this.stream) throw new OpenAiHttpError(400, "synthesize-start came twice.", "invalid_request");
        this.checkWaiting();
        this.stream = {
          voice: voiceOf(data),
          buffer: new SentenceBuffer(),
          tags: new TagCarry(),
          chars: 0,
          out: new AudioOut((...args) => this.send(...args)),
        };
        return;
      case "synthesize-chunk":
        if (this.stream) this.addText(this.stream, typeof data["text"] === "string" ? data["text"] : "");
        return;
      case "synthesize-stop":
        if (this.stream) this.finishStream(this.stream);
        return;
      case "transcribe":
        this.wantedLanguage = { language: text(data["language"]), model: text(data["name"]) };
        return;
      case "audio-start":
        this.dropClip();
        this.clip = { ...this.wantedLanguage, format: null, pcm: new Bytes(), startedAt: Date.now(), heardAt: Date.now() };
        return;
      case "audio-chunk":
        this.addAudio(event);
        return;
      case "audio-stop":
        this.transcribe();
        return;
      default:
        // The protocol asks servers to drop events they do not know.
        return;
    }
  }

  /* ---------------------------------------------------------- text to speech */

  private synthesize(data: Record<string, unknown>): void {
    const wanted = typeof data["text"] === "string" ? data["text"].trim() : "";
    if (wanted.length > MAX_TEXT_CHARS) throw this.tooLong();
    this.checkWaiting();
    const voice = voiceOf(data);
    const out = new AudioOut((...args) => this.send(...args));
    const tags = new TagCarry();
    for (const part of wanted ? splitLongParagraph(wanted, MAX_READ_CHARS) : []) {
      this.run(() => this.speak(part, tags, voice, out));
    }
    this.run(() => this.lastPause(tags, voice, out));
    this.run(async () => out.stop());
  }

  private addText(stream: SpeechStream, chunk: string): void {
    stream.chars += chunk.length;
    if (stream.chars > MAX_TEXT_CHARS) throw this.tooLong();
    this.say(stream, stream.buffer.push(chunk));
  }

  private finishStream(stream: SpeechStream): void {
    const rest = stream.buffer.flush();
    if (rest) this.say(stream, [rest]);
    this.stream = null;
    this.run(() => this.lastPause(stream.tags, stream.voice, stream.out));
    this.run(async () => {
      stream.out.stop();
      this.send("synthesize-stopped");
    });
  }

  /** Not held to `MAX_WAITING`: the text limit bounds these. */
  private say(stream: SpeechStream, sentences: string[]): void {
    for (const sentence of sentences) {
      this.run(() => this.speak(sentence, stream.tags, stream.voice, stream.out));
    }
  }

  private tooLong(): OpenAiHttpError {
    return new OpenAiHttpError(400, `The text is over ${MAX_TEXT_CHARS} characters.`, "text_too_long");
  }

  private async choose(voice: VoiceRequest): Promise<SpeechChoice> {
    const choice = await resolveSpeech(this.svc, null, voice.name);
    // A saved voice can bring its own model. Nobody signed in to use this, so
    // it never spends money.
    if (choice.model.metered) {
      throw new OpenAiHttpError(400, `${choice.model.name} may charge per read, so it is not available here.`, "model_not_found");
    }
    const saved = this.svc.listVoices().find((v) => v.id === choice.voiceId);
    if (!voiceFits(choice.model, saved)) {
      throw new OpenAiHttpError(400, `${choice.voiceName} can't be read on ${choice.model.name}.`, "voice_not_found");
    }
    return choice;
  }

  /** A pause at the very end, which no sentence comes to carry. */
  private async lastPause(tags: TagCarry, voice: VoiceRequest, out: AudioOut): Promise<void> {
    const text = tags.end();
    if (text) await this.read(text, await this.choose(voice), voice, out);
  }

  private async speak(sentence: string, tags: TagCarry, voice: VoiceRequest, out: AudioOut): Promise<void> {
    const choice = await this.choose(voice);
    const text = tags.next(sentence, choice.model.family);
    if (text !== null) await this.read(text, choice, voice, out);
  }

  private async read(text: string, choice: SpeechChoice, voice: VoiceRequest, out: AudioOut): Promise<void> {
    const read = {
      choice,
      text,
      requestOptions: languageOption(choice.model, voice.language),
      keep: false,
      client: CLIENT,
    };
    try {
      for await (const { rate, pcm } of readPcm(this.svc, this.abort.signal, read, out.rate)) out.write(rate, pcm);
    } catch (exc) {
      // "[laugh]" on its own, and this model cannot: nothing to hear.
      if (!(exc instanceof NothingToRead)) throw exc;
    }
  }

  /** Wait until the client has read most of what it was sent. */
  private async drained(): Promise<void> {
    while (this.socket.writableLength > MAX_BACKLOG_BYTES && !this.abort.signal.aborted) {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }

  /* ---------------------------------------------------------- speech to text */

  private addAudio({ data, payload }: WyomingEvent): void {
    const clip = this.clip;
    if (!clip || payload.length === 0) return;
    if (!clip.format) {
      const [rate, width, channels] = [data["rate"], data["width"], data["channels"]].map(Number) as [number, number, number];
      const ok = Number.isInteger(rate) && rate >= 8000 && rate <= 48_000 && width === 2 && (channels === 1 || channels === 2);
      if (!ok) {
        throw new OpenAiHttpError(400, "Audio must be 16-bit PCM, mono or stereo, at 8000 to 48000 Hz.", "invalid_audio");
      }
      clip.format = { rate, width, channels };
    }
    const { rate, channels } = clip.format;
    if (clip.pcm.length + payload.length > Math.min(MAX_CLIP_BYTES, MAX_CLIP_S * rate * channels * 2)) {
      throw new OpenAiHttpError(400, "The audio is too long.", "audio_too_long");
    }
    if (this.load.held + payload.length > MAX_HELD_BYTES) {
      throw new OpenAiHttpError(429, "Too much audio is waiting to be transcribed.", "queue_full");
    }
    this.load.held += payload.length;
    clip.heardAt = Date.now();
    clip.pcm.append(payload);
  }

  private transcribe(): void {
    const clip = this.clip;
    this.clip = null;
    if (!clip) return;
    const bytes = clip.pcm.length;
    if (this.waiting >= MAX_WAITING) this.release(bytes);
    this.checkWaiting();
    this.run(async () => {
      if (!clip.format || clip.pcm.length < 2 * clip.format.channels) {
        this.send("transcript", { text: "" });
        return;
      }
      const { rate, channels } = clip.format;
      const audio = { audio: fromPcm16(clip.pcm.view(), channels), sampleRate: rate };
      const { result } = await transcribeClip(this.svc, this.abort.signal, audio, clip.model, clip.language);
      this.send("transcript", { text: String(result["text"] ?? ""), ...(clip.language ? { language: clip.language } : {}) });
    }, () => {
      // Dropped here, not left to whatever still refers to this connection.
      clip.pcm = new Bytes();
      this.release(bytes);
    });
  }
}

function fromPcm16(pcm: Buffer, channels: number): dsp.Audio {
  const frames = Math.floor(pcm.length / (2 * channels));
  return Array.from({ length: channels }, (_, c) => {
    const out = new Float32Array(frames);
    for (let f = 0; f < frames; f++) out[f] = pcm.readInt16LE((f * channels + c) * 2) / 32768;
    return out;
  });
}

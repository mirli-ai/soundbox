/**
 * `GET /api/speak/socket`: text in as it is written, speech out as it is made.
 *
 * For a program whose text arrives a few words at a time, such as a chat
 * agent: the server cuts it into sentences, reads each as soon as it is
 * complete, and stops at once when told to. docs/STREAMING.md has the messages.
 *
 * Utterances never overlap. A new id finishes the one before it, so binary
 * frames always belong to the latest `start`.
 */

import type { FastifyInstance } from "fastify";
import type { WebSocket } from "ws";
import { z, ZodError } from "zod";

import { SentenceBuffer } from "../audio/sentences.js";
import { TagCarry } from "../speech/tags.js";
import { CancelledJob, GpuBusy, NothingToRead, StreamUnsupported } from "../errors.js";
import { speakStreamRequestSchema } from "../schemas.js";
import type { MirliService } from "../service.js";
import { MAX_PENDING_CHARS, SpeechSession } from "../sockets/session.js";
import { refuseForeignPage, upgradeRequired } from "../sockets/server.js";
import { errorResponse } from "./openai.js";

const IDLE_MS = 5 * 60_000;
/** Utterances finished by the client and not yet read. */
const MAX_WAITING = 32;
/** Configs not yet looked at. */
const MAX_WAITING_CONFIGS = 8;
/** Sentences queued, counting cancelled ones that have not been skipped yet. */
const MAX_TASKS = 10_000;
/** Ids remembered after their utterance ended. */
const MAX_ENDED = 1_000;
/** Between the sentences of one utterance another job can take the GPU. The
 *  listener has heard the start, so the rest waits this long for it. */
const BUSY_WAIT_MS = 30_000;

const idSchema = z.string().min(1).max(200);
const messageSchema = z.discriminatedUnion("type", [
  speakStreamRequestSchema
    .pick({ model: true, voice_id: true, seed: true, steps: true, cfg: true, request_options: true, read_numbers: true })
    .extend({ type: z.literal("config"), format: z.literal("pcm").default("pcm") }),
  z.object({ type: z.literal("text"), id: idSchema, text: z.string(), flush: z.boolean().default(false) }),
  z.object({ type: z.literal("cancel"), id: idSchema }),
]);

type Config = Extract<z.infer<typeof messageSchema>, { type: "config" }>;

/** An error with a code for the client. */
class SocketError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

/** A config message, whose config is null until it has been accepted. */
interface Setup {
  config: Config | null;
}

class Utterance {
  readonly stopper = new AbortController();
  readonly buffer = new SentenceBuffer();
  readonly tags = new TagCarry();
  /** Characters of the sentences that are queued or being read. */
  queued = 0;
  rate: number | null = null;
  channels = 0;
  frames = 0;
  /** When the first sentence was complete. */
  askedAt = 0;
  ttftMs: number | null = null;

  constructor(
    readonly id: string,
    readonly setup: Setup,
  ) {}
}

function errorFrame(exc: unknown): Record<string, unknown> {
  if (exc instanceof SocketError) return { code: exc.code, message: exc.message };
  if (exc instanceof GpuBusy) return { code: "busy", message: exc.message, retry_after_s: exc.retryAfterS };
  if (exc instanceof StreamUnsupported) return { code: "unsupported", message: exc.message };
  const { error } = errorResponse(exc).body;
  return { code: error.code ?? "error", message: error.message };
}

class SpeakSession extends SpeechSession {
  /** From the latest config message. */
  private setup: Setup = { config: null };
  private waitingConfigs = 0;
  /** The utterance still taking text. */
  private current: Utterance | null = null;
  /** Every utterance that has not ended, the current one included. */
  private readonly live = new Map<string, Utterance>();
  private readonly ended = new Map<string, "done" | "dropped">();

  constructor(
    private readonly svc: MirliService,
    socket: WebSocket,
  ) {
    super(socket, IDLE_MS);
  }

  protected notJson(): Error {
    return new SocketError("invalid_request", "Messages are JSON text frames.");
  }

  protected onIdle(): void {
    this.send({ type: "error", code: "idle", message: "Nothing was sent for 5 minutes." });
    this.close(1000, "idle");
  }

  protected fail(exc: unknown): void {
    this.send({ type: "error", ...errorFrame(exc) });
    const theirs = exc instanceof SocketError || exc instanceof ZodError;
    this.close(theirs ? 1008 : 1011, theirs ? "invalid request" : "server error");
  }

  protected handle(raw: unknown): void {
    const message = messageSchema.parse(raw);
    if (this.tasks > MAX_TASKS) throw new SocketError("queue_full", "Too much is waiting to be read.");
    if (message.type === "config") this.addConfig(message);
    else if (message.type === "cancel") this.cancel(message.id);
    else this.addText(message.id, message.text, message.flush);
  }

  private addConfig(config: Config): void {
    if (this.waitingConfigs >= MAX_WAITING_CONFIGS) {
      throw new SocketError("queue_full", `${MAX_WAITING_CONFIGS} config messages are waiting.`);
    }
    // For the utterances after this message, and a refused one leaves them
    // none rather than an older one.
    const setup: Setup = { config: null };
    this.setup = setup;
    this.waitingConfigs++;
    this.enqueue(async () => {
      this.waitingConfigs--;
      await this.configure(config, setup);
    });
  }

  private async configure(config: Config, setup: Setup): Promise<void> {
    const model = (await this.svc.listModels()).find((m) => m.id === config.model);
    let problem: SocketError | null = null;
    if (!model) problem = new SocketError("model_not_found", `No model has the id '${config.model}'.`);
    else if (model.task !== "tts") problem = new SocketError("unsupported", `${model.name} is not a text-to-speech model.`);
    else if (!model.supports.streaming) {
      problem = new SocketError("unsupported", `${model.name} can't stream. Use /api/speak instead.`);
    }
    if (problem) return this.send({ type: "error", ...errorFrame(problem) });
    setup.config = config;
    this.send({ type: "ready", model: config.model, voice_id: config.voice_id ?? null, format: "pcm" });
  }

  private addText(id: string, text: string, flush: boolean): void {
    let utterance = this.live.get(id);
    if (utterance && utterance !== this.current) {
      return this.report(id, new SocketError("id_in_use", "This id is finished. Use a new id for each utterance."));
    }
    if (!utterance) {
      const end = this.ended.get(id);
      // What is still on its way after a cancel or a failure is dropped.
      if (end === "dropped") return;
      if (end) return this.report(id, new SocketError("id_in_use", "This id is finished. Use a new id for each utterance."));
      if (this.current) this.finish(this.current);
      if (this.live.size >= MAX_WAITING) throw new SocketError("queue_full", `${MAX_WAITING} utterances are waiting.`);
      utterance = new Utterance(id, this.setup);
      this.live.set(id, utterance);
      this.current = utterance;
    }
    let pending = text.length;
    for (const u of this.live.values()) pending += u.queued + u.buffer.pending;
    if (pending > MAX_PENDING_CHARS) {
      throw new SocketError("text_too_long", `Over ${MAX_PENDING_CHARS} characters are waiting to be read.`);
    }
    for (const sentence of utterance.buffer.push(text)) this.say(utterance, sentence);
    if (flush) this.finish(utterance);
  }

  private say(utterance: Utterance, sentence: string): void {
    const askedAt = Date.now();
    utterance.queued += sentence.length;
    this.enqueue(async () => {
      if (utterance.stopper.signal.aborted) return;
      try {
        // Here and not above, because a config is only known once it is accepted.
        const config = utterance.setup.config;
        const text = config ? utterance.tags.next(sentence, this.svc.models.get(config.model).describe().family) : sentence;
        if (text !== null) {
          utterance.askedAt ||= askedAt;
          await this.read(utterance, text).catch((exc: unknown) => {
            // "[laugh]" on its own, and this model cannot: nothing to hear.
            if (!(exc instanceof NothingToRead)) throw exc;
          });
        }
        utterance.queued -= sentence.length;
      } catch (exc) {
        if (utterance.stopper.signal.aborted || !this.open) return;
        this.drop(utterance);
        this.report(utterance.id, exc);
      }
    });
  }

  private finish(utterance: Utterance): void {
    if (this.current === utterance) this.current = null;
    const rest = utterance.buffer.flush();
    if (rest) this.say(utterance, rest);
    this.enqueue(() => this.lastPause(utterance));
    this.enqueue(async () => {
      if (utterance.stopper.signal.aborted) return;
      this.end(utterance, "done");
      this.send({
        type: "done",
        id: utterance.id,
        duration_s: utterance.rate ? Math.round((utterance.frames / utterance.rate) * 1000) / 1000 : 0,
        ttft_ms: utterance.ttftMs,
      });
    });
  }

  /** A pause at the very end, which no sentence comes to carry. */
  private async lastPause(utterance: Utterance): Promise<void> {
    if (utterance.stopper.signal.aborted) return;
    try {
      if (utterance.rate === null) {
        const text = utterance.tags.end();
        utterance.askedAt ||= Date.now();
        if (text) await this.read(utterance, text);
        return;
      }
      for (let left = utterance.tags.take(); left > 0; left--) {
        const frames = Math.round(Math.min(1, left) * utterance.rate);
        utterance.frames += frames;
        this.send(Buffer.alloc(frames * utterance.channels * 2));
      }
    } catch (exc) {
      if (utterance.stopper.signal.aborted || !this.open) return;
      this.drop(utterance);
      this.report(utterance.id, exc);
    }
  }

  private cancel(id: string): void {
    const utterance = this.live.get(id);
    if (!utterance) return;
    this.drop(utterance);
    this.send({ type: "cancelled", id });
  }

  /** Stop it, and the model if it is the one being read. */
  private drop(utterance: Utterance): void {
    this.end(utterance, "dropped");
    utterance.stopper.abort();
  }

  private end(utterance: Utterance, how: "done" | "dropped"): void {
    if (this.current === utterance) this.current = null;
    this.live.delete(utterance.id);
    this.ended.set(utterance.id, how);
    if (this.ended.size > MAX_ENDED) this.ended.delete(this.ended.keys().next().value!);
  }

  private report(id: string, exc: unknown): void {
    this.send({ type: "error", id, ...errorFrame(exc) });
  }

  private async read(utterance: Utterance, sentence: string): Promise<void> {
    const { config } = utterance.setup;
    if (!config) throw new SocketError("no_config", "Send a config message first.");
    const signal = AbortSignal.any([this.signal, utterance.stopper.signal]);
    await this.drained(signal);
    const giveUpAt = Date.now() + BUSY_WAIT_MS;
    for (;;) {
      if (signal.aborted) throw new CancelledJob();
      try {
        return await this.stream(utterance, config, sentence, signal);
      } catch (exc) {
        // GpuBusy is thrown before any audio, so nothing is heard twice.
        if (!(exc instanceof GpuBusy) || utterance.rate === null || Date.now() > giveUpAt) throw exc;
        await new Promise((resolve) => setTimeout(resolve, 200));
      }
    }
  }

  private async stream(utterance: Utterance, config: Config, text: string, signal: AbortSignal): Promise<void> {
    const { type: _type, format: _format, ...options } = config;
    const request = speakStreamRequestSchema.parse({ ...options, text, format: "pcm" });
    for await (const event of this.svc.speakStream(request, signal)) {
      if (signal.aborted) throw new CancelledJob();
      if (event.kind === "start") {
        if (utterance.rate === null) {
          utterance.rate = event.sampleRate;
          utterance.channels = event.channels;
          utterance.ttftMs = Date.now() - utterance.askedAt;
          this.send({
            type: "start",
            id: utterance.id,
            sample_rate: event.sampleRate,
            channels: event.channels,
            encoding: "pcm_s16le",
          });
        } else if (utterance.rate !== event.sampleRate || utterance.channels !== event.channels) {
          throw new SocketError("model_error", "The model changed audio format between sentences.");
        }
      } else if (event.kind === "audio") {
        utterance.frames += event.frames;
        this.send(event.pcm);
      }
    }
  }
}

export function registerSpeakSocket(app: FastifyInstance, svc: MirliService): void {
  // In a scope of its own, because the plugin only sees routes added after it
  // has loaded.
  void app.register(async (scope) => {
    scope.route({
      method: "GET",
      url: "/api/speak/socket",
      preValidation: async (request, reply) => {
        const refused = refuseForeignPage(request);
        if (refused) return reply.code(403).send({ detail: refused });
      },
      handler: upgradeRequired,
      wsHandler: (socket) => void new SpeakSession(svc, socket),
    });
  });
}

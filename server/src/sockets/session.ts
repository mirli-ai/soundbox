/**
 * What every speech socket needs: work done in order, a stop that reaches the
 * model, and limits on how long a socket may sit idle or unread.
 */

import type { RawData, WebSocket } from "ws";

import { Turns } from "../turns.js";

/** Every open socket. */
export const sessions = new Set<SpeechSession>();

export const MAX_SESSIONS = 16;
/** Reads from every socket together that may be in Mirli's queue, so they
 *  cannot fill it. */
export const MAX_READING = 4;
export const reading = new Turns(MAX_READING);
/** Text received and not yet read aloud, on one socket. */
export const MAX_PENDING_CHARS = 20_000;
/** Audio queued for the client before the next sentence is started. */
const MAX_BACKLOG_BYTES = 4 * 1024 * 1024;
/** A client that has stopped reading what it asked for. */
const STALLED_MS = 60_000;
/** How long a client turned away has to answer the close. */
const REFUSED_MS = 1_000;
/** Close reasons are limited to 123 bytes. */
const MAX_REASON_BYTES = 120;

export abstract class SpeechSession {
  private readonly stopper = new AbortController();
  private work: Promise<void> = Promise.resolve();
  private running = 0;
  private activeAt = Date.now();
  private sentAt = Date.now();
  private readonly timer: NodeJS.Timeout;

  constructor(
    private readonly socket: WebSocket,
    private readonly idleMs: number,
  ) {
    const full = sessions.size >= MAX_SESSIONS;
    if (!full) sessions.add(this);
    socket.on("message", (data, isBinary) => this.receive(data, isBinary));
    socket.on("close", () => {
      clearInterval(this.timer);
      sessions.delete(this);
      // Stops the model: nobody is listening any more.
      this.stopper.abort();
    });
    // `ws` has sent the close for a broken or oversized message, and can wait
    // 30 seconds for the answer. The model should not.
    socket.on("error", () => this.stopper.abort());
    this.timer = setInterval(() => this.checkIdle(), Math.min(1_000, idleMs / 4));
    this.timer.unref();
    if (full) {
      this.close(1013, "Too many connections are open.");
      setTimeout(() => socket.terminate(), REFUSED_MS).unref();
    }
  }

  /** One message from the client. Throw to fail the session. */
  protected abstract handle(message: unknown): void;
  /** Tell the client what went wrong and close. */
  protected abstract fail(exc: unknown): void;
  protected abstract onIdle(): void;
  /** What to throw for a message that is not a JSON text frame. */
  protected abstract notJson(): Error;

  /** Fires when the socket closes. */
  protected get signal(): AbortSignal {
    return this.stopper.signal;
  }

  /** False once either side has started to close. */
  protected get open(): boolean {
    return !this.stopper.signal.aborted && this.socket.readyState === this.socket.OPEN;
  }

  /** Tasks queued or running. */
  protected get tasks(): number {
    return this.running;
  }

  close(code: number, reason = ""): void {
    // Node turns a character cut in half into U+FFFD, which still fits.
    const short = Buffer.from(reason).subarray(0, MAX_REASON_BYTES).toString();
    this.socket.close(code, short);
    this.stopper.abort();
  }

  /** Run after everything already queued. Skipped once the socket is closing. */
  protected enqueue(task: () => Promise<void>): void {
    this.running++;
    this.work = this.work
      .then(async () => {
        if (this.open) await task();
      })
      .catch((exc: unknown) => {
        if (this.open) this.fail(exc);
      })
      .finally(() => {
        this.running--;
        this.activeAt = Date.now();
      });
  }

  protected send(data: Record<string, unknown> | Buffer): void {
    if (!this.open) return;
    this.socket.send(Buffer.isBuffer(data) ? data : JSON.stringify(data), () => {
      this.sentAt = Date.now();
    });
  }

  /** Wait until the client has read most of what it was sent. Between
   *  sentences, so a slow reader never holds the GPU. */
  protected async drained(signal: AbortSignal = this.signal): Promise<void> {
    while (this.socket.bufferedAmount > MAX_BACKLOG_BYTES && !signal.aborted) {
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
  }

  private receive(data: RawData, isBinary: boolean): void {
    if (!this.open) return;
    this.activeAt = Date.now();
    try {
      let message: unknown;
      try {
        if (isBinary) throw new Error("binary");
        message = JSON.parse(String(data));
      } catch {
        throw this.notJson();
      }
      this.handle(message);
    } catch (exc) {
      this.fail(exc);
    }
  }

  private checkIdle(): void {
    const now = Date.now();
    const unread = this.socket.bufferedAmount > 0;
    if (!unread) this.sentAt = now;
    else if (now - this.sentAt > STALLED_MS) return this.socket.terminate();
    if (this.running > 0 || unread) this.activeAt = now;
    else if (this.open && now - this.activeAt > this.idleMs) this.onIdle();
  }
}

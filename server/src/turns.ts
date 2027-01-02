/**
 * A few places for work that clients on a held-open connection ask for.
 *
 * Mirli's queue has ten places (jobs.ts) and the app needs some, so what
 * arrives over sockets waits here first. A caller that goes away leaves the
 * line at once, and nothing of its request stays in memory.
 */

import { CancelledJob } from "./errors.js";

export class Turns {
  private working = 0;
  private readonly waiting = new Set<() => void>();

  constructor(private readonly places: number) {}

  /** Wait for a place. Throws `CancelledJob` if `signal` fires first.
   *  Returns what gives the place back, which is safe to call twice. */
  async take(signal: AbortSignal): Promise<() => void> {
    if (signal.aborted) throw new CancelledJob();
    if (this.working < this.places) this.working++;
    else {
      await new Promise<void>((resolve, reject) => {
        const leave = () => {
          this.waiting.delete(start);
          reject(new CancelledJob());
        };
        const start = () => {
          this.waiting.delete(start);
          signal.removeEventListener("abort", leave);
          resolve();
        };
        this.waiting.add(start);
        signal.addEventListener("abort", leave, { once: true });
      });
    }
    let held = true;
    return () => {
      if (!held) return;
      held = false;
      // The place passes straight to the next in line.
      const [next] = this.waiting;
      if (next) next();
      else this.working--;
    };
  }

  /** Run `task` when there is a place for it. */
  async run(signal: AbortSignal, task: () => Promise<void>): Promise<void> {
    const release = await this.take(signal);
    try {
      if (signal.aborted) throw new CancelledJob();
      await task();
    } finally {
      release();
    }
  }
}

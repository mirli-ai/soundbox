/**
 * Find similar: which sounds in the library are most like one of them.
 *
 * Every sound is measured once (`features.ts`) and the numbers are kept in the
 * database, so a search only compares them. Measuring runs on a worker thread,
 * one sound at a time with a rest after each, and stops when it has caught up:
 * the server never waits for it.
 */

import { Worker } from "node:worker_threads";

import type { Database } from "../db.js";
import { getLogger } from "../logging.js";
import type { Sound } from "../schemas.js";
import { FEATURE_VERSION, MAX_DISTANCE } from "./features.js";
import type { Measured, MeasureJob } from "./worker.js";

const log = getLogger("mirli.similar");

const SCHEMA = `
CREATE TABLE IF NOT EXISTS sound_features (
    sound_id TEXT PRIMARY KEY REFERENCES sounds(id) ON DELETE CASCADE,
    version  INTEGER NOT NULL,
    -- Float32s, or NULL for a sound with nothing to measure.
    vector   BLOB
);
`;

/** After the server starts, and after a sound is saved. */
const START_MS = 10_000;
const SAVED_MS = 2_000;
/** After an error, such as a full disk. */
const RETRY_MS = 5 * 60_000;

export interface SimilarSound {
  /** 0 is the same sound. */
  distance: number;
  sound: Sound;
}

export interface SimilarResult {
  /** False for silence and files that can't be read. */
  comparable: boolean;
  /** Sounds still to be measured, and so not searched yet. */
  pending: number;
  items: SimilarSound[];
}

interface Job extends MeasureJob {
  id: string;
}

export class SimilarSounds {
  private worker: Worker | null = null;
  private running: Promise<void> | null = null;
  private timer: NodeJS.Timeout | null = null;
  /** Ends the rest between two sounds. */
  private wake: (() => void) | null = null;
  private closed = false;
  started = false;
  /** One sound in the worker at a time. */
  private turn: Promise<unknown> = Promise.resolve();
  /** Not tried again until the server restarts: no file, no memory for it, or
   *  it took the worker down. */
  private readonly skipped = new Set<string>();

  constructor(
    private readonly db: Database,
    private readonly pathOf: (soundId: string) => string | null,
  ) {
    db.sqlite.exec(SCHEMA);
  }

  /** Measure what is in the library, then each sound as it is saved. */
  start(delay = START_MS): void {
    this.started = true;
    this.db.onSoundSaved = () => this.schedule(SAVED_MS);
    this.schedule(delay);
  }

  /** Touches the database no more once called, so that can close at once. */
  async close(): Promise<void> {
    this.closed = true;
    this.db.onSoundSaved = null;
    if (this.timer) clearTimeout(this.timer);
    this.wake?.();
    await this.stopWorker();
    await this.running;
  }

  /** Resolves when every sound has been measured. */
  async settled(): Promise<void> {
    this.run();
    await this.running;
  }

  /** Measures `id` first if it has to. Null if there is no such sound. */
  async find(id: string, { limit = 20, related = false } = {}): Promise<SimilarResult | null> {
    if (this.db.getVisibleSound(id) === null) return null;
    if (this.row(id) === undefined && !this.skipped.has(id)) {
      const job = this.job(id);
      if (job) await this.measure(job);
      if (this.closed) return null;
    }
    if (this.started) this.schedule(0);
    const target = this.row(id)?.vector;
    const pending = this.pending();
    if (!target) return { comparable: false, pending, items: [] };

    const a = floats(target);
    const family = related ? null : this.family(id);
    const near: { id: string; distance: number }[] = [];
    const rows = this.db.sqlite
      .prepare(
        `SELECT f.sound_id AS id, f.vector FROM sound_features f JOIN sounds s ON s.id=f.sound_id
         WHERE f.version=? AND f.vector IS NOT NULL AND ${this.db.visibleSound("s")}`,
      )
      .iterate(FEATURE_VERSION) as Iterable<{ id: string; vector: Buffer }>;
    for (const row of rows) {
      if (row.id === id || family?.has(row.id)) continue;
      const b = floats(row.vector);
      let sum = 0;
      for (let i = 0; i < a.length; i++) sum += (a[i]! - b[i]!) ** 2;
      const distance = Math.sqrt(sum);
      if (distance <= MAX_DISTANCE) near.push({ id: row.id, distance });
    }
    near.sort((x, y) => x.distance - y.distance);
    const items = near.slice(0, limit).map((n) => ({
      distance: Math.round(n.distance * 100) / 100,
      sound: this.db.getSound(n.id)!,
    }));
    return { comparable: true, pending, items };
  }

  /** The sound it was made from, and everything made from that. */
  private family(id: string): Set<string> {
    const rows = this.db.sqlite
      .prepare(
        `WITH RECURSIVE
           up(id) AS (SELECT ? UNION SELECT s.parent_id FROM sounds s JOIN up ON s.id=up.id WHERE s.parent_id IS NOT NULL),
           all_of(id) AS (SELECT id FROM up UNION SELECT s.id FROM sounds s JOIN all_of ON s.parent_id=all_of.id)
         SELECT id FROM all_of`,
      )
      .all(id) as { id: string }[];
    return new Set(rows.map((r) => r.id));
  }

  private row(id: string): { vector: Buffer | null } | undefined {
    return this.db.sqlite
      .prepare("SELECT vector FROM sound_features WHERE sound_id=? AND version=?")
      .get(id, FEATURE_VERSION) as { vector: Buffer | null } | undefined;
  }

  private job(id: string): Job | null {
    const path = this.pathOf(id);
    return path ? { id, path } : null;
  }

  /** Newest first: what was just made is what people look for. */
  private waiting(): string[] {
    const rows = this.db.sqlite
      .prepare(
        `SELECT s.id FROM sounds s LEFT JOIN sound_features f ON f.sound_id=s.id AND f.version=?
         WHERE f.sound_id IS NULL AND ${this.db.visibleSound("s")} ORDER BY s.created_at DESC`,
      )
      .all(FEATURE_VERSION) as { id: string }[];
    return rows.map((r) => r.id).filter((id) => !this.skipped.has(id));
  }

  private pending(): number {
    return this.waiting().length;
  }

  private schedule(delay: number): void {
    if (this.closed || this.running) return;
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => this.run(), delay);
    this.timer.unref();
  }

  private run(): void {
    if (this.closed || this.running) return;
    this.running = this.catchUp()
      // More may have been saved while the worker was being put away.
      .then(() => (!this.closed && this.pending() ? SAVED_MS : null))
      .catch((exc) => {
        if (!this.closed) log.warning(`stopped measuring: ${String(exc)}`);
        return RETRY_MS;
      })
      .then((next) => {
        this.running = null;
        if (this.started && next !== null) this.schedule(next);
      });
  }

  private async catchUp(): Promise<void> {
    // Again after each round, for what was saved during it.
    for (let ids = this.waiting(); ids.length; ids = this.waiting()) {
      for (const id of ids) {
        if (this.closed) return;
        // Measured by a search, or deleted, since the list was made.
        if (this.row(id) !== undefined) continue;
        const job = this.job(id);
        if (!job) {
          this.skipped.add(id);
          continue;
        }
        const began = performance.now();
        await this.measure(job);
        // As long again, so it never takes more than half of one core.
        await this.rest(Math.min(1000, performance.now() - began));
      }
    }
    // Its memory goes with it.
    await this.turn;
    await this.stopWorker();
  }

  private async rest(ms: number): Promise<void> {
    if (this.closed) return;
    let timer: NodeJS.Timeout | undefined;
    await new Promise<void>((resolve) => {
      this.wake = resolve;
      timer = setTimeout(resolve, ms).unref();
    });
    clearTimeout(timer);
    this.wake = null;
  }

  private measure(job: Job): Promise<void> {
    const next = this.turn.then(async () => {
      if (this.closed || this.row(job.id) !== undefined) return;
      const measured = await this.ask(job).catch((exc) => {
        return { failed: String(exc) };
      });
      if (this.closed) return;
      if ("failed" in measured) {
        log.info(`could not measure ${job.id}: ${measured.failed}`);
        this.skipped.add(job.id);
        return;
      }
      const { vector } = measured;
      // Only if it is still there: it may have been deleted meanwhile.
      this.db.sqlite
        .prepare("INSERT OR REPLACE INTO sound_features (sound_id, version, vector) SELECT id, ?, ? FROM sounds WHERE id=?")
        .run(FEATURE_VERSION, vector && Buffer.from(vector.buffer, vector.byteOffset, vector.byteLength), job.id);
    });
    this.turn = next.catch(() => {});
    return next;
  }

  private ask({ path }: Job): Promise<Measured> {
    const worker = (this.worker ??= this.startWorker());
    return new Promise((resolve, reject) => {
      const done = (): void => {
        worker.off("message", onMessage).off("error", onError).off("exit", onExit);
      };
      const onMessage = (measured: Measured): void => {
        done();
        resolve(measured);
      };
      const onError = (exc: Error): void => {
        done();
        reject(exc);
      };
      const onExit = (code: number): void => {
        done();
        reject(new Error(`the worker stopped (exit ${code})`));
      };
      worker.on("message", onMessage).on("error", onError).on("exit", onExit);
      worker.postMessage({ path } satisfies MeasureJob);
    });
  }

  private startWorker(): Worker {
    // Compiled, or this source through tsx (as in audiobook/export-runner.ts).
    const fromSource = import.meta.url.endsWith(".ts");
    const worker = new Worker(new URL(fromSource ? "./worker.ts" : "./worker.js", import.meta.url), {
      execArgv: fromSource ? ["--import", "tsx"] : [],
    });
    worker.unref();
    const gone = (): void => {
      if (this.worker === worker) this.worker = null;
    };
    worker.on("error", gone).on("exit", gone);
    return worker;
  }

  private async stopWorker(): Promise<void> {
    const worker = this.worker;
    this.worker = null;
    await worker?.terminate();
  }
}

/** A copy: a Buffer from SQLite need not start on a multiple of four. */
function floats(blob: Buffer): Float32Array {
  return new Float32Array(blob.buffer.slice(blob.byteOffset, blob.byteOffset + blob.byteLength));
}

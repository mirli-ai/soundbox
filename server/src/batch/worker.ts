/**
 * The audio work of a batch, off the main thread so that the server keeps
 * answering. One worker takes a whole batch, a file at a time (see `index.ts`).
 */

import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";

import * as dsp from "../audio/dsp.js";
import { type AudioQa, recheck } from "../audio/qa.js";
import { repairAudio } from "../audio/repair.js";
import { CancelledJob, ModelError } from "../errors.js";
import { limit, shape, writePrepared } from "../soundExport/encode.js";
import type { PresetSettings } from "../soundExport/presets.js";

export interface Steps {
  repair: boolean;
  trim: boolean;
  loudness_lufs: number | null;
}

export interface BatchWork {
  source: string;
  target: string;
  steps: Steps;
  /** Write it the way this preset says: a WAV, which is still to be encoded
   *  for the other formats. Without one, as the library keeps sounds. */
  preset?: PresetSettings;
  /** The source's quality check, brought up to date after a repair. */
  qa?: AudioQa | null;
}

/** What the steps did. Zero and null for the ones that were off. */
export interface Changes {
  /** Clicks and clipped peaks repaired. */
  repaired: number;
  /** Seconds of silence cut. */
  trimmed_s: number;
  /** Loudness afterwards. Null also for a sound too short to measure, which
   *  has its peak set to -1 dB instead. */
  lufs: number | null;
}

export interface BatchWorked extends Changes {
  /** Null when no step changed anything and there was no preset: no file. */
  written: (dsp.ProcessResult & { sampleRate: number; frames: number }) | null;
  /** Set after a repair. */
  qa: AudioQa | null;
}

const peakOf = (audio: dsp.Audio): number =>
  audio.reduce((peak, ch) => ch.reduce((p, v) => Math.max(p, Math.abs(v)), peak), 0);

/** The loudest channel at each frame. Not their mean: channels that cancel out
 *  are heard all the same. */
const loudestOf = (audio: dsp.Audio): Float32Array =>
  audio[0]!.map((_, i) => audio.reduce((peak, ch) => Math.max(peak, Math.abs(ch[i]!)), 0));

/** Repair first: a click can be the loudest thing in a sound, and hide where
 *  it starts. Loudness last, on what is left, and as the preset has it: a mono
 *  mix is not as loud as its two channels. */
export function applySteps(
  audio: dsp.Audio,
  sampleRate: number,
  steps: Steps,
  preset?: PresetSettings,
): Changes & { audio: dsp.Audio; changed: boolean } {
  let out = audio;
  let changed = false;
  const did: Changes = { repaired: 0, trimmed_s: 0, lufs: null };
  if (steps.repair) {
    const done = repairAudio(out, sampleRate, "repair");
    did.repaired = done.peaks + done.clicks;
    changed = did.repaired > 0;
    out = done.audio;
  }
  if (steps.trim) {
    const trimmed = dsp.trimSilence(out, sampleRate, undefined, loudestOf(out));
    const cut = dsp.frameCount(out) - dsp.frameCount(trimmed);
    did.trimmed_s = Math.round((cut / sampleRate) * 1000) / 1000;
    // Under half a millisecond is not worth a new sound.
    if (did.trimmed_s) {
      out = trimmed;
      changed = true;
    }
  }
  if (preset) out = shape(out, sampleRate, preset);
  const rate = preset?.sample_rate ?? sampleRate;
  if (steps.loudness_lufs !== null) {
    const before = peakOf(out);
    out = dsp.normalizeLoudness(out, rate, steps.loudness_lufs);
    changed ||= before > 0 && Math.abs(20 * Math.log10(peakOf(out) / before)) > 0.05;
  }
  if (preset) out = limit(out, preset);
  // The shortest sound `normalizeLoudness` measures.
  if (steps.loudness_lufs !== null && dsp.frameCount(out) / rate >= 0.5) {
    const lufs = dsp.integratedLoudness(out, rate);
    if (Number.isFinite(lufs)) did.lufs = Math.round(lufs * 10) / 10;
  }
  return { ...did, audio: out, changed };
}

function read(path: string): { audio: dsp.Audio; sampleRate: number } {
  try {
    return dsp.readWav(path);
  } catch (exc) {
    throw new ModelError((exc as NodeJS.ErrnoException).code === "ENOENT" ? "This file is gone." : "This WAV can't be read.");
  }
}

export function work(job: BatchWork): BatchWorked {
  const { audio, sampleRate } = read(job.source);
  if (!audio.length || !dsp.frameCount(audio)) throw new ModelError("There is no audio in this file.");
  const { audio: done, changed, ...changes } = applySteps(audio, sampleRate, job.steps, job.preset);
  const qa = changes.repaired ? recheck(done, job.preset?.sample_rate ?? sampleRate, job.qa) : null;
  if (job.preset) {
    const sizeBytes = writePrepared(job.target, done, job.preset);
    const frames = dsp.frameCount(done);
    return {
      ...changes,
      qa,
      written: {
        sizeBytes,
        frames,
        durationS: frames / job.preset.sample_rate,
        channels: done.length,
        sampleRate: job.preset.sample_rate,
        peaks: [],
      },
    };
  }
  if (!changed) return { ...changes, qa, written: null };
  const ready = dsp.clip(done);
  return {
    ...changes,
    qa,
    written: { ...dsp.writeProcessed(ready, sampleRate, job.target), sampleRate, frames: dsp.frameCount(ready) },
  };
}

type Answer = { ok: true; result: BatchWorked } | { ok: false; error: string };

/** The main thread's end. `run` rejects with `CancelledJob` on `signal`, once
 *  the worker is gone and can write nothing more. */
export class BatchWorker {
  private worker: Worker | null = null;

  constructor(private readonly signal: AbortSignal) {}

  run(job: BatchWork): Promise<BatchWorked> {
    if (this.signal.aborted) return Promise.reject(new CancelledJob());
    const worker = (this.worker ??= this.start());
    return new Promise((resolve, reject) => {
      const done = (): void => {
        worker.off("message", onMessage).off("error", onError).off("exit", onExit);
        this.signal.removeEventListener("abort", onAbort);
      };
      const onMessage = (answer: Answer): void => {
        done();
        if (answer.ok) resolve(answer.result);
        else reject(new ModelError(answer.error));
      };
      const gone = (exc: Error): void => {
        done();
        this.worker = null;
        reject(exc);
      };
      const onError = gone;
      const onExit = (code: number): void => gone(new Error(`The batch worker stopped (exit ${code}).`));
      const onAbort = (): void => {
        done();
        void this.close().then(() => reject(new CancelledJob()), reject);
      };
      worker.on("message", onMessage).on("error", onError).on("exit", onExit);
      this.signal.addEventListener("abort", onAbort, { once: true });
      worker.postMessage(job);
    });
  }

  async close(): Promise<void> {
    const worker = this.worker;
    this.worker = null;
    await worker?.terminate();
  }

  private start(): Worker {
    // Compiled, or this source through tsx (as in audiobook/export-runner.ts).
    const fromSource = import.meta.url.endsWith(".ts");
    return new Worker(new URL(import.meta.url), {
      workerData: { batch: true },
      execArgv: fromSource ? ["--import", "tsx"] : [],
    });
  }
}

if (!isMainThread && parentPort && (workerData as { batch?: boolean } | null)?.batch) {
  const port = parentPort;
  port.on("message", (job: BatchWork) => {
    let answer: Answer;
    try {
      answer = { ok: true, result: work(job) };
    } catch (exc) {
      answer = { ok: false, error: exc instanceof Error ? exc.message : String(exc) };
    }
    port.postMessage(answer);
  });
}

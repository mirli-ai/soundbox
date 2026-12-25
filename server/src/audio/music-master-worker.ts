/**
 * Runs one music master off the main thread, so a long song never holds up
 * the server's requests and playback. Reads the source file, writes the
 * master, and answers with the numbers.
 *
 * The built server runs the compiled `.js`; from source the worker is this
 * file, loaded through tsx (the same arrangement as `audiobook/export-runner.ts`).
 */

import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";

import { type ProcessResult, readWav, writeProcessed } from "./dsp.js";
import { masterMusic } from "./music-master.js";
import { CancelledJob, ModelError } from "../errors.js";
import type { MasterSettings, SoundMastering } from "../schemas.js";

export interface MusicMasterJob {
  source: string;
  target: string;
  settings: MasterSettings;
}

export interface MusicMasterResult extends ProcessResult {
  sampleRate: number;
  mastering: SoundMastering;
}

type Answer = { ok: true; result: MusicMasterResult } | { ok: false; error: string };

export function runMusicMasterJob(job: MusicMasterJob): MusicMasterResult {
  const { audio, sampleRate } = readWav(job.source);
  const master = masterMusic(audio, sampleRate, job.settings);
  return {
    ...writeProcessed(master.audio, sampleRate, job.target),
    sampleRate,
    mastering: master.mastering,
  };
}

/** `signal` stops the worker; the promise rejects with `CancelledJob` once
 *  it has exited, so nothing is written after that. */
export function runMusicMaster(job: MusicMasterJob, signal?: AbortSignal): Promise<MusicMasterResult> {
  if (signal?.aborted) return Promise.reject(new CancelledJob());
  const fromSource = import.meta.url.endsWith(".ts");
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL(import.meta.url), {
      workerData: { musicMaster: job },
      execArgv: fromSource ? ["--import", "tsx"] : [],
    });
    const stop = () => {
      void worker.terminate().then(() => reject(new CancelledJob()), reject);
    };
    signal?.addEventListener("abort", stop, { once: true });
    worker.once("message", (msg: Answer) => {
      if (msg.ok) resolve(msg.result);
      else reject(new ModelError(msg.error));
    });
    worker.once("error", reject);
    worker.once("exit", (code) => {
      signal?.removeEventListener("abort", stop);
      reject(signal?.aborted ? new CancelledJob() : new Error(`The mastering worker stopped (exit ${code}).`));
    });
  });
}

const job = (workerData as { musicMaster?: MusicMasterJob } | null)?.musicMaster;
if (!isMainThread && parentPort && job) {
  let answer: Answer;
  try {
    answer = { ok: true, result: runMusicMasterJob(job) };
  } catch (exc) {
    answer = { ok: false, error: exc instanceof Error ? exc.message : String(exc) };
  }
  parentPort.postMessage(answer);
}

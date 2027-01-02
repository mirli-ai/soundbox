/**
 * Takes hum and echo out of one recording off the main thread. The same
 * arrangement as `music-master-worker.ts`: compiled it is a `.js` worker, from
 * source it loads through tsx.
 */

import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";

import { findHum, type Hum, reduceEcho, removeHum } from "./clean.js";
import { readWav, writeWav } from "./dsp.js";
import { CancelledJob, ModelError } from "../errors.js";

export interface CleanJob {
  source: string;
  target: string;
  hum: boolean;
  echo: boolean;
}

/** The hum that was removed, or null when there was none or nobody asked. */
export interface CleanResult {
  hum: Hum | null;
}

type Message = { progress: number } | { ok: true; result: CleanResult } | { ok: false; error: string };

export function runCleanJob(job: CleanJob, progress?: (fraction: number) => void): CleanResult {
  const { audio, sampleRate } = readWav(job.source);
  const hum = job.hum ? findHum(audio, sampleRate) : null;
  let out = hum ? removeHum(audio, sampleRate, hum) : audio;
  if (job.echo) out = reduceEcho(out, sampleRate, progress);
  writeWav(job.target, out, sampleRate);
  return { hum };
}

/** `signal` stops the worker; the promise rejects with `CancelledJob` once it has exited. */
export function runClean(job: CleanJob, signal?: AbortSignal, progress?: (fraction: number) => void): Promise<CleanResult> {
  if (signal?.aborted) return Promise.reject(new CancelledJob());
  const fromSource = import.meta.url.endsWith(".ts");
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL(import.meta.url), {
      workerData: { clean: job },
      execArgv: fromSource ? ["--import", "tsx"] : [],
    });
    const stop = () => {
      void worker.terminate().then(() => reject(new CancelledJob()), reject);
    };
    signal?.addEventListener("abort", stop, { once: true });
    worker.on("message", (msg: Message) => {
      if ("progress" in msg) {
        if (!signal?.aborted) progress?.(msg.progress);
      } else if (msg.ok) resolve(msg.result);
      else reject(new ModelError(msg.error));
    });
    worker.once("error", reject);
    worker.once("exit", (code) => {
      signal?.removeEventListener("abort", stop);
      reject(signal?.aborted ? new CancelledJob() : new Error(`The clean-up worker stopped (exit ${code}).`));
    });
  });
}

const job = (workerData as { clean?: CleanJob } | null)?.clean;
if (!isMainThread && parentPort && job) {
  let answer: Message;
  try {
    answer = { ok: true, result: runCleanJob(job, (progress) => parentPort!.postMessage({ progress })) };
  } catch (exc) {
    answer = { ok: false, error: exc instanceof Error ? exc.message : String(exc) };
  }
  parentPort.postMessage(answer);
}

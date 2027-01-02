/**
 * The heavy arithmetic of cleaning a recording, off the main thread: hum, echo
 * and the resampling around the noise remover, which takes minutes on a long
 * recording. The same arrangement as `music-master-worker.ts`: compiled it is a
 * `.js` worker, from source it loads through tsx.
 */

import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";

import { ECHO_MIN_S, findHum, hummable, reduceEcho, removeHum } from "./clean.js";
import { clip, frameCount, type ProcessResult, readWav, resampleAudio, writeProcessed, writeWav } from "./dsp.js";
import { CancelledJob, ModelError } from "../errors.js";

/** What RNNoise reads. */
export const NOISE_RATE = 48_000;
/** RNNoise answers two 10 ms frames late. Measured on audio.cpp 0.9.6. */
export const NOISE_DELAY = 960;

/** Hum and echo out of `source`, then either the finished file at `target`,
 *  or one 48 kHz file per channel in `parts` for the noise remover. */
export interface BeforeNoise {
  step: "before";
  source: string;
  hum: boolean;
  echo: boolean;
  target: string;
  /** One path per channel is made by adding its number. Null without noise. */
  parts: string | null;
}

/** The noise remover's answers put back together, as `source` was laid out. */
export interface AfterNoise {
  step: "after";
  /** What it was given and what it answered, channel by channel. */
  parts: { sent: string; got: string }[];
  frames: number;
  sampleRate: number;
  target: string;
}

export type CleanJob = BeforeNoise | AfterNoise;

export interface CleanResult {
  /** The mains frequency that was removed, or null. */
  humHz: number | null;
  /** Long enough to look for hum, and to hear a room in. */
  hummable: boolean;
  echoable: boolean;
  frames: number;
  sampleRate: number;
  parts: string[];
  /** The finished file. Null while the noise is still to come. */
  made: ProcessResult | null;
}

type Message = { progress: number } | { ok: true; result: CleanResult } | { ok: false; error: string };

function before(job: BeforeNoise, progress?: (fraction: number) => void): CleanResult {
  const { audio, sampleRate } = readWav(job.source);
  const frames = frameCount(audio);
  const hum = job.hum ? findHum(audio, sampleRate) : null;
  let out = hum ? removeHum(audio, sampleRate, hum) : audio;
  // Echo is most of the work when it is on; resampling is the rest.
  const echoed = job.echo ? (job.parts === null ? 1 : 0.9) : 0;
  if (job.echo) out = reduceEcho(out, sampleRate, (f) => progress?.(f * echoed));
  const parts: string[] = [];
  if (job.parts !== null) {
    for (const channel of out) {
      const [wide] = resampleAudio([channel], sampleRate, NOISE_RATE);
      const padded = new Float32Array(wide!.length + NOISE_DELAY);
      padded.set(wide!);
      const path = `${job.parts}${parts.length}.wav`;
      writeWav(path, [padded], NOISE_RATE);
      parts.push(path);
      progress?.(echoed + ((1 - echoed) * parts.length) / out.length);
    }
  }
  return {
    humHz: hum && hum.hz,
    hummable: hummable(frames, sampleRate),
    echoable: frames >= ECHO_MIN_S * sampleRate,
    frames,
    sampleRate,
    parts,
    made: job.parts === null ? writeProcessed(clip(out), sampleRate, job.target) : null,
  };
}

/** How late an answer is: `NOISE_DELAY`, unless this audio.cpp already took
 *  that out. Whichever lines up with what was sent, over its loudest stretch. */
function delayOf(sent: Float32Array, got: Float32Array): number {
  const span = Math.min(NOISE_RATE * 2, sent.length);
  let from = 0;
  let loudest = -1;
  for (let at = 0; at + span <= sent.length; at += span) {
    let power = 0;
    for (let i = at; i < at + span; i++) power += sent[i]! ** 2;
    if (power > loudest) [from, loudest] = [at, power];
  }
  const match = (lag: number) => {
    let sum = 0;
    for (let i = from; i < from + span; i++) sum += sent[i]! * (got[i + lag] ?? 0);
    return Math.abs(sum);
  };
  return match(0) > match(NOISE_DELAY) ? 0 : NOISE_DELAY;
}

function after(job: AfterNoise, progress?: (fraction: number) => void): CleanResult {
  const out = job.parts.map(({ sent, got }, c) => {
    const answer = readWav(got).audio[0]!;
    const delay = delayOf(readWav(sent).audio[0]!, answer);
    const [back] = resampleAudio([answer.slice(delay)], NOISE_RATE, job.sampleRate);
    const fitted = new Float32Array(job.frames);
    fitted.set(back!.subarray(0, job.frames));
    progress?.((c + 1) / job.parts.length);
    return fitted;
  });
  return {
    humHz: null,
    hummable: true,
    echoable: true,
    frames: job.frames,
    sampleRate: job.sampleRate,
    parts: [],
    made: writeProcessed(clip(out), job.sampleRate, job.target),
  };
}

export const runCleanJob = (job: CleanJob, progress?: (fraction: number) => void): CleanResult =>
  job.step === "before" ? before(job, progress) : after(job, progress);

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

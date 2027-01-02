/** Measures sounds off the main thread, one at a time (see `index.ts`). */

import { parentPort } from "node:worker_threads";

import { readWavStart } from "../audio/dsp.js";
import { MAX_S, soundVector } from "./features.js";

export interface MeasureJob {
  path: string;
  duration_s: number;
}

/** `missing`: no file there now. A null `vector`: nothing in it to measure. */
export type Measured = { vector: Float32Array | null } | { missing: true };

/** Room for silence before the sound starts. */
const READ_S = MAX_S + 10;

export function measureFile({ path, duration_s }: MeasureJob): Measured {
  try {
    const { audio, sampleRate } = readWavStart(path, READ_S);
    return { vector: soundVector(audio, sampleRate, duration_s > READ_S ? duration_s : undefined) };
  } catch (exc) {
    if ((exc as NodeJS.ErrnoException).code) return { missing: true };
    return { vector: null };
  }
}

parentPort?.on("message", (job: MeasureJob) => parentPort!.postMessage(measureFile(job)));

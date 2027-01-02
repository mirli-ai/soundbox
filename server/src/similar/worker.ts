/** Measures sounds off the main thread, one at a time (see `index.ts`). */

import { parentPort } from "node:worker_threads";

import { readWav, readWavStart } from "../audio/dsp.js";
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
    const more = duration_s > READ_S;
    const vector = soundVector(audio, sampleRate, more ? duration_s : undefined);
    if (vector || !more) return { vector };
    // It starts later than that.
    const whole = readWav(path);
    return { vector: soundVector(whole.audio, whole.sampleRate) };
  } catch (exc) {
    if ((exc as NodeJS.ErrnoException).code) return { missing: true };
    return { vector: null };
  }
}

parentPort?.on("message", (job: MeasureJob) => parentPort!.postMessage(measureFile(job)));

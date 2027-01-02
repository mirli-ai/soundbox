/** Measures sounds off the main thread, one at a time (see `index.ts`). */

import { parentPort } from "node:worker_threads";

import { type Audio, mixToMono, readWavPart } from "../audio/dsp.js";
import { AUDIBLE, MAX_S, TRIM_DB, soundVector } from "./features.js";

export interface MeasureJob {
  path: string;
}

/** `failed`: not stored, so a restart tries again. A null `vector`: nothing in it to measure. */
export type Measured = { vector: Float32Array | null } | { failed: string };

/** Longer files are read this much at a time. */
const PART_S = MAX_S + 10;
const BLOCK_S = 0.01;

export function measureFile({ path }: MeasureJob): Measured {
  try {
    return { vector: measurePath(path) };
  } catch (exc) {
    // No file, or no memory to read it in, says nothing about the sound. A
    // header that points past the end of the file does.
    const { code } = exc as NodeJS.ErrnoException;
    const unreadable = code ? code === "ERR_OUT_OF_RANGE" : !(exc instanceof RangeError);
    return unreadable ? { vector: null } : { failed: String(exc) };
  }
}

function measurePath(path: string): Float32Array | null {
  const first = readWavPart(path, PART_S)!;
  if (first.whole) return soundVector(first.audio, first.sampleRate);

  // Where the sound starts and ends, to a block: a few hours are a few
  // megabytes this way. As in `measure`, channels stand in for a silent mix.
  const rate = first.sampleRate;
  const tracksOf = (audio: Audio): Audio => [mixToMono(audio), ...audio];
  const block = Math.ceil(BLOCK_S * rate);
  const starts: number[] = [];
  const peaks: number[][] = tracksOf(first.audio).map(() => []);
  let at = 0;
  for (let part: typeof first | null = first; part; part = readWavPart(path, PART_S, at)) {
    const frames = part.audio[0]!.length;
    for (let from = 0; from < frames; from += block) starts.push(at + from);
    for (const [t, track] of tracksOf(part.audio).entries()) {
      for (let from = 0; from < frames; from += block) {
        let peak = 0;
        for (let i = from; i < Math.min(from + block, frames); i++) peak = Math.max(peak, Math.abs(track[i]!));
        peaks[t]!.push(peak);
      }
    }
    at += frames;
  }
  const loudest = peaks.map((p) => p.reduce((a, b) => Math.max(a, b), 0));
  const track = loudest.findIndex((p) => p >= AUDIBLE);
  if (track < 0) return null;
  const heard = (p: number): boolean => p > loudest[track]! * 10 ** (TRIM_DB / 20);
  const start = starts[peaks[track]!.findIndex(heard)]!;
  const end = starts[peaks[track]!.findLastIndex(heard) + 1] ?? at;

  const sound = tracksOf(readWavPart(path, MAX_S, start)!.audio)[track]!.subarray(0, end - start);
  return soundVector([sound], rate, end - start > sound.length ? (end - start) / rate : undefined);
}

parentPort?.on("message", (job: MeasureJob) => parentPort!.postMessage(measureFile(job)));

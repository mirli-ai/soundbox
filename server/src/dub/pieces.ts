/** Cutting speech where nobody is speaking, for models that can only take so much of it. */

import * as dsp from "../audio/dsp.js";

export interface Piece {
  start_s: number;
  end_s: number;
}

const QUIET_S = 0.3;

/** The middle of the quietest moment in `audio`, in seconds. */
export function quietest(audio: dsp.Audio, sampleRate: number): number {
  const hop = Math.max(1, Math.round(0.05 * sampleRate));
  const mono = dsp.mixToMono(audio);
  const power: number[] = [];
  for (let at = 0; at + hop <= mono.length; at += hop) {
    let sum = 0;
    for (let i = at; i < at + hop; i++) sum += mono[i]! * mono[i]!;
    power.push(sum);
  }
  const span = Math.round(QUIET_S / 0.05);
  let best = 0;
  let least = Infinity;
  for (let i = 0; i + span <= power.length; i++) {
    const sum = power.slice(i, i + span).reduce((a, b) => a + b, 0);
    if (sum < least) {
      least = sum;
      best = i;
    }
  }
  return ((best + span / 2) * hop) / sampleRate;
}

/** Nothing in it that a model could write down without making it up. */
export const isSilent = (audio: dsp.Audio, sampleRate: number): boolean =>
  dsp.frameCount(audio) < 0.4 * sampleRate || dsp.integratedLoudness(audio, sampleRate) === -Infinity;

/** Shortest and longest piece the aligner is given. With audio.cpp 0.6.1 its
 *  memory grew fast: 6 GB for 20 s, 9 GB for 30 s, 39 GB for 94 s. With 0.9.6,
 *  20 s takes 2 GB and 94 s takes 3.9 GB, but it refuses a clip of 240 s. */
const PIECE_FROM_S = 12;
const PIECE_TO_S = 20;

/** `audio` in pieces short enough to align. */
export function alignable(audio: dsp.Audio, sampleRate: number): Piece[] {
  const duration = dsp.frameCount(audio) / sampleRate;
  const out: Piece[] = [];
  let start_s = 0;
  while (duration - start_s > PIECE_TO_S) {
    const from = start_s + PIECE_FROM_S;
    // The last piece is never a sliver.
    const to = Math.min(start_s + PIECE_TO_S, duration - 3);
    const end_s = from + quietest(audio.map((ch) => ch.subarray(Math.round(from * sampleRate), Math.round(to * sampleRate))), sampleRate);
    out.push({ start_s, end_s });
    start_s = end_s;
  }
  out.push({ start_s, end_s: duration });
  return out;
}

/**
 * Seamless loops: turn a render of rain, wind, room tone or a hum into a file
 * that repeats with no audible seam.
 *
 * The loop is a stretch `[start, end)` of the take. Its last moments are
 * crossfaded into the audio that came just *before* `start`, so the final
 * sample leads into the first one exactly as it did in the recording:
 *
 *     take   ......[pre]|start ............ [tail]|end .....
 *     loop              |start ... (tail fades into pre)|
 *
 * Four things keep that crossfade from being heard:
 *
 * - **Where to cut.** The end is chosen by normalised cross-correlation of the
 *   tail with the pre-roll, so a hum meets itself in phase. Noise correlates
 *   with nothing, and there the levels decide.
 * - **Drift.** A take that slowly gets louder or quieter is levelled with a
 *   straight dB ramp over the whole loop, so the correction is spread out
 *   rather than heard as a step.
 * - **Fade law.** Equal power is right for uncorrelated audio, but two in-phase
 *   copies of a hum would swell by 3 dB in the middle of it. The gains are
 *   divided by the power the two signals really sum to at their correlation.
 * - **A measurement.** The best few cuts are built and measured, and the one
 *   whose level changes least across the seam is kept.
 *
 * Pure DSP on samples in memory: no model, no files.
 */

import { ModelError } from "../errors.js";
import { type Audio, fft, frameCount, integratedLoudness } from "./dsp.js";

/** Below this a sound is a one-shot, and looping it is a stutter. */
export const MIN_LOOP_S = 2;
/** The most the level may change across the seam before the report says so. */
export const SEAM_LEVEL_DB = 1;

/** Most drift the levelling ramp will undo, end to end. */
const MAX_DRIFT_DB = 12;
/** The rate the search runs at; the winners are refined at the full rate. */
const SEARCH_HZ = 8000;
/** How many cuts are built and measured. */
const FINALISTS = 8;
/** Finalists sit at least this far apart, or they are all the same cut. */
const FINALIST_GAP_S = 0.05;

/** Length of the crossfade for a loop of `seconds`. */
function fadeSeconds(seconds: number): number {
  return Math.min(1.5, Math.max(0.2, seconds * 0.1));
}

/**
 * How long to render to get a loop of `seconds`: the crossfade uses up some
 * audio and the search needs room to move, as far as the model's maximum allows.
 */
export function loopRenderSeconds(seconds: number, maxSeconds: number): number {
  const spare = fadeSeconds(seconds) + Math.min(3, seconds * 0.15);
  return Math.max(seconds, Math.min(maxSeconds, Math.round((seconds + spare) * 10) / 10));
}

export interface SeamCheck {
  /** Loudness (LUFS) just after the seam minus just before it. */
  level_change_db: number;
  /** Size of the step across the seam over the largest step anywhere else in
   *  the loop. Above 1 the seam is the sharpest edge in the file: a click. */
  step_ratio: number;
}

/** Measure the join a loop makes with itself when it repeats. */
export function checkSeam(loop: Audio, sampleRate: number): SeamCheck {
  const n = frameCount(loop);
  // BS.1770 measures in 400 ms blocks; half a second each side holds two.
  const span = Math.min(Math.floor(n / 2), Math.round(sampleRate * 0.5));
  const after = integratedLoudness(loop.map((ch) => ch.slice(0, span)), sampleRate);
  const before = integratedLoudness(loop.map((ch) => ch.slice(n - span)), sampleRate);
  let seam = 0;
  let inside = 0;
  for (const ch of loop) {
    seam = Math.max(seam, Math.abs(ch[0]! - ch[n - 1]!));
    for (let i = 1; i < n; i++) inside = Math.max(inside, Math.abs(ch[i]! - ch[i - 1]!));
  }
  const change = after - before;
  return {
    // Both sides under the meter's gate is silence meeting silence.
    level_change_db: Number.isNaN(change) ? 0 : change,
    step_ratio: inside > 0 ? seam / inside : 0,
  };
}

/** What is wrong with a seam, in the words the quality report uses. */
export function seamWarnings(check: SeamCheck): string[] {
  const out: string[] = [];
  if (Math.abs(check.level_change_db) > SEAM_LEVEL_DB) {
    out.push(`loop level jumps ${Math.abs(check.level_change_db).toFixed(1)} dB`);
  }
  if (check.step_ratio > 1) out.push("click at the loop point");
  return out;
}

/** Average groups of `factor` samples. A box is filter enough for a search
 *  that is refined against the full-rate audio afterwards. */
function decimate(ch: Float32Array, factor: number): Float32Array {
  if (factor === 1) return ch;
  const out = new Float32Array(Math.floor(ch.length / factor));
  for (let i = 0; i < out.length; i++) {
    let sum = 0;
    for (let k = 0; k < factor; k++) sum += ch[i * factor + k]!;
    out[i] = sum / factor;
  }
  return out;
}

/** Running sum of squares over every channel: `p[b] - p[a]` is the energy of
 *  `[a, b)`. */
function energyPrefix(audio: Audio): Float64Array {
  const n = frameCount(audio);
  const p = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) {
    let e = 0;
    for (const ch of audio) e += ch[i]! * ch[i]!;
    p[i + 1] = p[i]! + e;
  }
  return p;
}

/** `sum over i of a[aFrom + i] * b[bFrom + i]`, over every channel. */
function dot(a: Audio, aFrom: number, b: Audio, bFrom: number, length: number): number {
  let sum = 0;
  for (let c = 0; c < a.length; c++) {
    const x = a[c]!;
    const y = b[c]!;
    for (let i = 0; i < length; i++) sum += x[aFrom + i]! * y[bFrom + i]!;
  }
  return sum;
}

/** `out[k] = dot(template, audio at from + k)` for `lags` lags, by FFT. */
function correlate(audio: Audio, template: number, length: number, from: number, lags: number): Float64Array {
  const span = length + lags - 1;
  let size = 1;
  while (size < span) size *= 2;
  const out = new Float64Array(lags);
  for (const ch of audio) {
    const aRe = new Float64Array(size);
    const aIm = new Float64Array(size);
    const bRe = new Float64Array(size);
    const bIm = new Float64Array(size);
    for (let i = 0; i < span; i++) aRe[i] = ch[from + i] ?? 0;
    for (let i = 0; i < length; i++) bRe[i] = ch[template + i]!;
    fft(aRe, aIm, false);
    fft(bRe, bIm, false);
    for (let i = 0; i < size; i++) {
      const re = aRe[i]! * bRe[i]! + aIm[i]! * bIm[i]!;
      const im = aIm[i]! * bRe[i]! - aRe[i]! * bIm[i]!;
      aRe[i] = re;
      aIm[i] = im;
    }
    fft(aRe, aIm, true);
    for (let k = 0; k < lags; k++) out[k] += aRe[k]!;
  }
  return out;
}

const powerDb = (energy: number, frames: number): number => 10 * Math.log10(energy / frames + 1e-12);

interface Cut {
  start: number;
  end: number;
  score: number;
}

/** Rank the places the loop could start and end. Frames at the full rate. */
function findCuts(audio: Audio, sampleRate: number, fade: number, target: number): Cut[] {
  const factor = Math.max(1, Math.floor(sampleRate / SEARCH_HZ));
  const small = audio.map((ch) => decimate(ch, factor));
  const n = frameCount(small);
  // Rounded up: a start of `f` must leave a whole crossfade before it at the
  // full rate, or the fade reads from before the file and comes out NaN.
  const f = Math.ceil(fade / factor);
  const want = target / factor;
  const energy = energyPrefix(small);
  const cuts: Cut[] = [];

  // A few starts, so a take that fades in or opens on an event can begin
  // after it. The first is as early as the pre-roll allows.
  const spare = Math.max(0, n - f - want);
  const starts = new Set([0, 0.2, 0.4, 0.6].map((share) => f + Math.floor(spare * share)));
  for (const start of starts) {
    const first = Math.max(start + 2 * f, start + Math.floor(want * 0.85));
    const last = Math.min(n, start + Math.ceil(want * 1.1));
    if (last < first) continue;
    const lags = last - first + 1;
    const corr = correlate(small, start - f, f, first - f, lags);
    const preEnergy = energy[start]! - energy[start - f]!;
    const headDb = powerDb(energy[start + f]! - energy[start]!, f);
    for (let k = 0; k < lags; k++) {
      const end = first + k;
      const tailEnergy = energy[end]! - energy[end - f]!;
      const likeness = corr[k]! / Math.sqrt(preEnergy * tailEnergy + 1e-18);
      const step = Math.abs(powerDb(tailEnergy, f) - headDb);
      const off = Math.abs(end - start - want) / want;
      cuts.push({ start: start * factor, end: end * factor, score: likeness - 0.01 * step - 0.5 * off });
    }
  }

  cuts.sort((a, b) => b.score - a.score);
  const kept: Cut[] = [];
  const gap = FINALIST_GAP_S * sampleRate;
  for (const cut of cuts) {
    if (kept.length >= FINALISTS) break;
    if (kept.every((k) => k.start !== cut.start || Math.abs(k.end - cut.end) >= gap)) kept.push(cut);
  }
  return kept.map((cut) => refine(audio, cut, fade, factor));
}

/** Settle a cut found at the search rate onto the exact sample. */
function refine(audio: Audio, cut: Cut, fade: number, factor: number): Cut {
  if (factor === 1) return cut;
  const n = frameCount(audio);
  let best = cut.end;
  let bestScore = -Infinity;
  for (let end = cut.end - factor; end <= Math.min(n, cut.end + factor); end++) {
    const tail = dot(audio, end - fade, audio, end - fade, fade);
    const score = dot(audio, cut.start - fade, audio, end - fade, fade) / Math.sqrt(tail + 1e-18);
    if (score > bestScore) {
      bestScore = score;
      best = end;
    }
  }
  return { ...cut, end: best };
}

/** Cut the loop out, level its drift, and fade its tail into the pre-roll. */
function build(audio: Audio, cut: Cut, fade: number): Audio {
  const { start, end } = cut;
  const length = end - start;
  const head = dot(audio, start, audio, start, fade);
  const tail = dot(audio, end - fade, audio, end - fade, fade);
  const pre = dot(audio, start - fade, audio, start - fade, fade);
  const drift = Math.max(-MAX_DRIFT_DB, Math.min(MAX_DRIFT_DB, powerDb(tail, fade) - powerDb(head, fade)));
  // Half the drift added at the head and half taken off at the tail, so the
  // middle of the loop stays at the level it had.
  const gainAt = (i: number): number => 10 ** ((drift * (0.5 - i / length)) / 20);
  const alike = Math.max(0, Math.min(1, dot(audio, start - fade, audio, end - fade, fade) / Math.sqrt(pre * tail + 1e-18)));

  return audio.map((ch) => {
    const out = new Float32Array(length);
    for (let i = 0; i < length; i++) out[i] = ch[start + i]! * gainAt(i);
    for (let i = 0; i < fade; i++) {
      const t = ((i + 1) / fade) * (Math.PI / 2);
      const down = Math.cos(t);
      const up = Math.sin(t);
      const level = Math.sqrt(1 + 2 * alike * down * up);
      const at = length - fade + i;
      out[at] = (out[at]! * down + ch[start - fade + i]! * gainAt(0) * up) / level;
    }
    return out;
  });
}

/** The loops worth measuring for a take, best cut first, each built as it is
 *  asked for. */
export function* loopCandidates(audio: Audio, sampleRate: number, seconds: number): Generator<Audio> {
  const n = frameCount(audio);
  // A take that came back shorter than asked loops at what it has, less the
  // pre-roll and a little room for the search.
  const fade = Math.round(Math.min(fadeSeconds(seconds), (n / sampleRate) * 0.1) * sampleRate);
  const target = Math.min(Math.round(seconds * sampleRate), Math.floor((n - fade) * 0.95));
  for (const cut of findCuts(audio, sampleRate, fade, target)) yield build(audio, cut, fade);
}

/**
 * Make a seamless loop of about `seconds` from a take: play the result end to
 * end with itself and the seam cannot be heard. Refused, with the reason, when
 * there is not enough sound to loop.
 */
export function makeLoop(audio: Audio, sampleRate: number, seconds: number): { audio: Audio; seam: SeamCheck } {
  const length = frameCount(audio) / sampleRate;
  if (length < MIN_LOOP_S) {
    throw new ModelError(
      `This take is a one-shot: ${length.toFixed(1)}s of sound, and a loop needs at least ${MIN_LOOP_S}s. ` +
        `Turn Loop off, or describe a continuous sound such as rain or a hum.`,
    );
  }

  let best: { audio: Audio; seam: SeamCheck } | null = null;
  for (const loop of loopCandidates(audio, sampleRate, seconds)) {
    const seam = checkSeam(loop, sampleRate);
    if (seamWarnings(seam).length === 0 && Math.abs(seam.level_change_db) <= SEAM_LEVEL_DB / 2) {
      return { audio: loop, seam };
    }
    if (best === null || Math.abs(seam.level_change_db) < Math.abs(best.seam.level_change_db)) {
      best = { audio: loop, seam };
    }
  }
  return best!;
}

/* ------------------------------------------------------------- playback */

/**
 * A clip longer than its sound, filled by repeating the sound's loop: play
 * from `fromS` to the loop's end, then the loop again and again. What the
 * studio plays with an `AudioBufferSourceNode`'s `loopStart` and `loopEnd`.
 */
export function repeatLoop(
  audio: Audio,
  sampleRate: number,
  loop: { start_s: number; end_s: number },
  fromS: number,
  lengthS: number,
): Audio {
  const n = frameCount(audio);
  const start = Math.min(n - 1, Math.round(loop.start_s * sampleRate));
  const end = Math.max(start + 1, Math.min(n, Math.round(loop.end_s * sampleRate)));
  const from = Math.round(fromS * sampleRate);
  const total = Math.max(0, Math.round(lengthS * sampleRate));
  return audio.map((ch) => {
    const out = new Float32Array(total);
    for (let i = 0, at = from; i < total; i++, at++) {
      if (at >= end) at = start + ((at - end) % (end - start));
      out[i] = ch[at]!;
    }
    return out;
  });
}

/**
 * Repair for the two faults the quality check (./qa.ts) can point at in an
 * otherwise good take: clipped peaks and clicks.
 *
 * De-clip finds the same runs of identical samples `flatTops` counts and draws
 * a cubic Hermite curve over each, starting and ending at the slope the
 * waveform had when it hit the ceiling. A clipped sample was at least as loud
 * as the ceiling, so the curve never goes under it.
 *
 * De-click looks for a sample or a few that the audio around them does not
 * predict, using linear prediction, and refills the gap with the values that
 * same prediction finds most likely (least-squares autoregressive
 * interpolation). A drum hit is unpredictable too, so a candidate has to be:
 *
 * - alone: well above every other surprise nearby, bar two. A voice's glottal
 *   pulses, a buzzing synth and a hiss all fail this.
 * - short: half a millisecond at most. A clock tick is longer than that.
 * - not an onset: the sound after it is no louder than the sound before it.
 *
 * Everything outside a repaired run is left sample for sample as it was, apart
 * from one gain change over the whole sound when the rebuilt peaks need the
 * headroom.
 */

import type { Audio } from "./dsp.js";
import { limitTruePeak } from "./dsp.js";

export interface RepairResult {
  audio: Audio;
  /** Clipped runs rebuilt. */
  peaks: number;
  /** Clicks removed. */
  clicks: number;
}

/** A hair under the -1 dBTP limit, so rounding to 24 bits cannot cross it. */
const CEILING_DB = -1.01;

/* ------------------------------------------------------------- de-clip */

// What counts as clipped: everything `flatTops` in ./qa.ts counts, which is
// this many samples this close together at this share of the peak. It looks at
// the model's own output and ignores anything under a quarter of full scale.
// A saved file has been levelled since, which can leave its clipped peaks
// lower than that, so here the level is only relative.
const FLAT_RUN = 3;
const FLAT_EPS = 1e-6;
const FLAT_REL_LEVEL = 0.5;
const FLAT_QA_LEVEL = 0.25;
/** A sound that never gets louder than this has nothing worth rebuilding. */
const MIN_PEAK = 0.01;
/** One step of a 24-bit file, the least two samples can be told apart by. */
const STEP = 1.3e-7;
/** A longer plateau than this (seconds) is a held level, not a clipped peak. */
const MAX_FLAT_S = 0.012;
/** A rebuilt peak stands at most this many times over the ceiling (+6 dB). */
const MAX_RISE = 2;

/** Rebuild one clipped run, samples `a` to `b` of `x`, in `out`. `top` is the sound's peak. */
function rebuildPeak(x: Float32Array, out: Float32Array, a: number, b: number, top: number): void {
  const sign = x[a]! < 0 ? -1 : 1;
  const level = Math.abs(x[a]!);
  const at = (n: number): number => sign * (x[n] ?? 0);
  const left = at(a - 1);
  const right = at(b + 1);
  const span = b - a + 2; // from the last good sample to the next one
  // The slope over the last sample or, for a long plateau, the last few: on a
  // deep note, one sample to the next is mostly noise.
  const h = Math.max(1, Math.min(32, Math.round(span / 16)));
  const up = Math.max(0, (left - at(a - 1 - h)) / h);
  const down = Math.max(0, (right - at(b + 1 + h)) / h);
  const most = level * (MAX_RISE - 1);
  // Even a barely clipped peak was round: enough of a curve that neighbouring
  // samples differ, whatever the slopes say.
  const least = top * Math.max(1e-4, 1e-6 * span * span);
  for (let n = a; n <= b; n++) {
    const t = (n - a + 1) / span;
    const u = 1 - t;
    const curve =
      left * (1 + 2 * t) * u * u + right * (1 + 2 * u) * t * t + span * (up * t * u * u + down * u * t * t);
    const over = Math.max(curve - level, least * 4 * t * u);
    // Bend towards the limit instead of stopping at it, which would only
    // clip the peak again further up.
    out[n] = sign * (level + (over * most) / (over + most));
  }
}

/** Rebuild flat-topped peaks. No gain change: the result can pass full scale. */
export function rebuildClipped(audio: Audio, sampleRate: number): { audio: Audio; peaks: number } {
  let top = 0;
  for (const ch of audio) for (let n = 0; n < ch.length; n++) top = Math.max(top, Math.abs(ch[n]!));
  if (top < MIN_PEAK) return { audio, peaks: 0 };
  const level = top * FLAT_REL_LEVEL;
  // In a quiet file the top of a deep note moves by less than FLAT_EPS.
  const quietEps = Math.max(STEP, FLAT_EPS * Math.min(1, top * 2));
  const longest = Math.round(MAX_FLAT_S * sampleRate);
  let peaks = 0;
  const out = audio.map((x) => {
    const y = Float32Array.from(x);
    const flat = (n: number): boolean => {
      if (n < 1 || n >= x.length) return false;
      const size = Math.abs(x[n]!);
      return size >= level && Math.abs(x[n]! - x[n - 1]!) <= (size >= FLAT_QA_LEVEL ? FLAT_EPS : quietEps);
    };
    const isRun = (n: number): boolean => flat(n) && flat(n + 1);
    for (let n = 1; n < x.length; n++) {
      if (!flat(n)) continue;
      const a = n - 1;
      while (flat(n + 1)) n++;
      const b = n;
      if (b - a + 1 < FLAT_RUN || b - a + 1 > longest) continue;
      // Straight from one plateau to the opposite one and back is a square
      // wave, which is meant to be flat.
      const before = a > 1 && x[a - 1]! * x[a]! < 0 && flat(a - 1) && flat(a - 2);
      const after = x[b]! * (x[b + 1] ?? 0) < 0 && isRun(b + 2);
      if (before && after) continue;
      rebuildPeak(x, y, a, b, top);
      peaks++;
    }
    return y;
  });
  return { audio: out, peaks };
}

/* ------------------------------------------------------------ de-click */

/** Order of the predictor that finds clicks, and of the one that fills them. */
const FIND_ORDER = 16;
const FILL_ORDER = 32;
/** The predictor is refitted for every block of this many samples. */
const BLOCK = 1024;
/** Surprise is compared in cells this long, against this many either side. */
const CELL_S = 0.004;
const CELLS = 10;
/** A click is this many times more surprising than the third-worst cell near it. */
const STANDOUT = 5;
/** Prediction error under this is not audible as a click. */
const MIN_CLICK = 0.02;
/** Longest click, and how far either side of the worst sample to look for its ends. */
const MAX_CLICK_S = 0.0005;
const REACH_S = 0.001;
/** Louder than before by more than this after it: the start of a sound. */
const ONSET_RATIO = 2;
const ONSET_WINDOW_S = 0.01;
/** Clicks closer together than one cell surface on the next pass. */
const PASSES = 3;

/** Adds the autocorrelation of x[from, to) to `r`. */
function autocorrelate(x: Float32Array | Float64Array, from: number, to: number, r: Float64Array): void {
  for (let k = 0; k < r.length; k++) {
    let sum = 0;
    for (let n = from + k; n < to; n++) sum += x[n]! * x[n - k]!;
    r[k]! += sum;
  }
}

/** Levinson-Durbin: error filter `a` (a[0] = 1), so e[n] = sum of a[k] x[n-k]. */
function levinson(r: Float64Array): Float64Array {
  const order = r.length - 1;
  const a = new Float64Array(order + 1);
  a[0] = 1;
  let err = r[0]! * (1 + 1e-7) + 1e-12;
  for (let i = 1; i <= order; i++) {
    let acc = r[i]!;
    for (let k = 1; k < i; k++) acc += a[k]! * r[i - k]!;
    const reflect = -acc / err;
    for (let k = 1; k <= i >> 1; k++) {
      const lo = a[k]!;
      const hi = a[i - k]!;
      a[k] = lo + reflect * hi;
      if (k !== i - k) a[i - k] = hi + reflect * lo;
    }
    a[i] = reflect;
    err *= 1 - reflect * reflect;
    if (err <= 0) break;
  }
  return a;
}

/** Prediction error at n, from the samples before it (dir -1) or after it (dir 1). */
function errorAt(x: Float32Array, a: Float64Array, n: number, dir: -1 | 1): number {
  let e = 0;
  const past = n + dir * (a.length - 1);
  if (past >= 0 && past < x.length) {
    for (let k = 0, i = n; k < a.length; k++, i += dir) e += a[k]! * x[i]!;
    return e;
  }
  for (let k = 0; k < a.length; k++) e += a[k]! * (x[n + dir * k] ?? 0);
  return e;
}

/** Size of the prediction error through a whole channel. */
function surprise(x: Float32Array): Float32Array {
  const e = new Float32Array(x.length);
  const buf = new Float64Array(BLOCK * 2);
  for (let start = 0; start < x.length; start += BLOCK) {
    const end = Math.min(x.length, start + BLOCK);
    const from = Math.max(0, start - BLOCK / 2);
    const to = Math.min(x.length, from + buf.length);
    const len = to - from;
    for (let n = 0; n < len; n++) buf[n] = x[from + n]!;
    const fit = (): Float64Array => {
      const r = new Float64Array(FIND_ORDER + 1);
      autocorrelate(buf, 0, len, r);
      return levinson(r);
    };
    const run = (a: Float64Array): { peak: number; mean: number } => {
      let peak = 0;
      let sum = 0;
      for (let n = start; n < end; n++) {
        const v = Math.abs(errorAt(x, a, n, -1));
        e[n] = v;
        sum += v;
        if (v > peak) peak = v;
      }
      return { peak, mean: sum / (end - start) };
    };
    const { peak, mean } = run(fit());
    // A loud click skews the predictor and hides itself. Bridge the worst
    // samples in the copy and fit again.
    if (peak > MIN_CLICK && peak > mean * 8) {
      const limit = Math.max(peak / 4, mean * 4);
      for (let n = start; n < end; n++) {
        if (e[n]! <= limit) continue;
        const first = n - from;
        while (n + 1 < end && e[n + 1]! > limit) n++;
        const last = n - from;
        const l = first > 0 ? buf[first - 1]! : 0;
        const r = last + 1 < len ? buf[last + 1]! : 0;
        for (let i = first; i <= last; i++) buf[i] = l + ((r - l) * (i - first + 1)) / (last - first + 2);
      }
      run(fit());
    }
  }
  return e;
}

/** Solve a symmetric positive-definite system in place (Cholesky). Null if it is not one. */
function solve(m: Float64Array[], b: Float64Array): Float64Array | null {
  const n = b.length;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let sum = m[i]![j]!;
      for (let k = 0; k < j; k++) sum -= m[i]![k]! * m[j]![k]!;
      if (i === j) {
        if (!(sum > 0)) return null;
        m[i]![i] = Math.sqrt(sum);
      } else m[i]![j] = sum / m[j]![j]!;
    }
  }
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < i; k++) b[i]! -= m[i]![k]! * b[k]!;
    b[i]! /= m[i]![i]!;
  }
  for (let i = n - 1; i >= 0; i--) {
    for (let k = i + 1; k < n; k++) b[i]! -= m[k]![i]! * b[k]!;
    b[i]! /= m[i]![i]!;
  }
  return b;
}

/** Values for x[from..to] that leave the predictor `a` the least total error. */
function fill(x: Float32Array, a: Float64Array, from: number, to: number): Float64Array | null {
  const size = to - from + 1;
  const order = a.length - 1;
  const lag = new Float64Array(order + 1);
  for (let k = 0; k <= order; k++) for (let i = 0; i + k <= order; i++) lag[k]! += a[i]! * a[i + k]!;
  const m = Array.from({ length: size }, (_, i) =>
    Float64Array.from({ length: size }, (_, j) => (Math.abs(i - j) <= order ? lag[Math.abs(i - j)]! : 0) + (i === j ? 1e-9 : 0)),
  );
  const b = new Float64Array(size);
  for (let i = 0; i < size; i++) {
    const n = from + i;
    for (let k = -order; k <= order; k++) {
      if (n + k >= from && n + k <= to) continue;
      b[i]! -= lag[Math.abs(k)]! * (x[n + k] ?? 0);
    }
  }
  return solve(m, b);
}

/** Repair the click around `pos` in place. False when it is not one after all. */
function mendClick(x: Float32Array, pos: number, sampleRate: number): boolean {
  const reach = Math.max(8, Math.round(REACH_S * sampleRate));
  const longest = Math.max(4, Math.round(MAX_CLICK_S * sampleRate));
  const side = Math.round(ONSET_WINDOW_S * sampleRate);
  const lo = pos - reach;
  const hi = pos + reach;
  const rms = (from: number, to: number): number => {
    let sum = 0;
    for (let n = Math.max(0, from); n < Math.min(x.length, to); n++) sum += x[n]! * x[n]!;
    return Math.sqrt(sum / Math.max(1, to - from));
  };
  if (rms(hi + 1, hi + 1 + side) > rms(lo - side, lo) * ONSET_RATIO + 1e-3) return false;

  // Fit the predictor to the clean audio on both sides.
  const r = new Float64Array(FILL_ORDER + 1);
  const from = Math.max(0, lo - BLOCK);
  const to = Math.min(x.length, hi + 1 + BLOCK);
  autocorrelate(x, from, Math.max(from, lo), r);
  autocorrelate(x, Math.min(hi + 1, to), to, r);
  const a = levinson(r);

  let sum = 0;
  let count = 0;
  for (let n = from + FILL_ORDER; n < lo; n++, count++) sum += Math.abs(errorAt(x, a, n, -1));
  for (let n = hi + 1 + FILL_ORDER; n < to; n++, count++) sum += Math.abs(errorAt(x, a, n, -1));
  const usual = count ? sum / count : 0;
  const limit = Math.max(MIN_CLICK / 4, usual * 4);

  // A damaged sample is a surprise from both directions; its good neighbours
  // are only a surprise from the side the click is on.
  let first = -1;
  let last = -1;
  for (let n = Math.max(0, lo); n <= Math.min(x.length - 1, hi); n++) {
    if (Math.min(Math.abs(errorAt(x, a, n, -1)), Math.abs(errorAt(x, a, n, 1))) <= limit) continue;
    if (first < 0) first = n;
    last = n;
  }
  if (first < 0) {
    // Good on both sides and broken between them: a bad join.
    if (Math.abs(errorAt(x, a, pos, -1)) < Math.max(MIN_CLICK, limit * 2)) return false;
    first = pos - 8;
    last = pos + 7;
  }
  if (last - first + 1 > longest) return false;
  first--;
  last++;
  // With nothing on one side there is no telling what belongs in the gap.
  if (first < FILL_ORDER || last + FILL_ORDER >= x.length) return false;

  const y = fill(x, a, first, last);
  if (!y) return false;
  let around = 0;
  for (let n = Math.max(0, lo - side); n < Math.min(x.length, hi + side); n++) {
    if (n < first || n > last) around = Math.max(around, Math.abs(x[n]!));
  }
  let moved = 0;
  for (let i = 0; i < y.length; i++) {
    if (!(Math.abs(y[i]!) <= around * 1.5 + 1e-3)) return false;
    moved = Math.max(moved, Math.abs(y[i]! - x[first + i]!));
  }
  if (moved < MIN_CLICK) return false;
  for (let i = 0; i < y.length; i++) x[first + i] = y[i]!;
  return true;
}

/** Remove clicks. No gain change. */
export function removeClicks(audio: Audio, sampleRate: number): { audio: Audio; clicks: number } {
  const cell = Math.max(1, Math.round(CELL_S * sampleRate));
  let clicks = 0;
  const out = audio.map((ch) => {
    const x = Float32Array.from(ch);
    for (let pass = 0; pass < PASSES; pass++) {
      const e = surprise(x);
      const cells = Math.ceil(x.length / cell);
      const worst = new Float32Array(cells);
      const where = new Int32Array(cells);
      for (let n = 0; n < e.length; n++) {
        const c = Math.floor(n / cell);
        if (e[n]! > worst[c]!) {
          worst[c] = e[n]!;
          where[c] = n;
        }
      }
      let found = 0;
      for (let c = 0; c < cells; c++) {
        const v = worst[c]!;
        if (v < MIN_CLICK || v < (worst[c - 1] ?? 0) || v < (worst[c + 1] ?? 0)) continue;
        const near: number[] = [];
        for (let o = 2; o <= CELLS; o++) near.push(worst[c - o] ?? 0, worst[c + o] ?? 0);
        near.sort((p, q) => q - p);
        if (v > near[2]! * STANDOUT && mendClick(x, where[c]!, sampleRate)) found++;
      }
      clicks += found;
      if (!found) break;
    }
    return x;
  });
  return { audio: out, clicks };
}

/* ------------------------------------------------------------- together */

export type RepairOp = "repair" | "declip" | "declick";

/**
 * Run one repair and hold the true peak at -1 dBTP. "repair" is both, peaks
 * first: the corners of a clipped peak can pass for a click. A click that was
 * the loudest thing in the sound sets what counts as clipped, so once it is
 * gone the peaks are looked at again. When there is nothing to repair the
 * samples come back as they were.
 */
export function repairAudio(audio: Audio, sampleRate: number, op: RepairOp): RepairResult {
  let out = audio;
  let peaks = 0;
  let clicks = 0;
  const declip = (): void => {
    const done = rebuildClipped(out, sampleRate);
    out = done.audio;
    peaks += done.peaks;
  };
  if (op !== "declick") declip();
  if (op !== "declip") {
    const done = removeClicks(out, sampleRate);
    out = done.audio;
    clicks = done.clicks;
    if (clicks && op === "repair") declip();
  }
  if (!clicks && !peaks) return { audio, peaks, clicks };
  return { audio: limitTruePeak(out, CEILING_DB), peaks, clicks };
}

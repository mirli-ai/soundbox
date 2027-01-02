/**
 * Audio post-processing: trim, normalise, peaks, filters, write.
 *
 * Every model hands back float
 * samples shaped (channels, samples) in [-1, 1]; everything downstream of that
 * is shared, so the models stay thin.
 *
 * The Python original leaned on numpy, soundfile, pyloudnorm, librosa and
 * scipy. None of those exist here, so this module carries from-scratch
 * implementations of the pieces that matter: an ITU-R BS.1770-4 integrated
 * loudness meter, an FFT + phase vocoder, a windowed-sinc resampler and
 * zero-phase Butterworth filtering. Where an algorithm is a port of a specific
 * library routine that is called out at the function, because the numbers are
 * only reproducible if the exact variant is followed.
 */

import { spawn } from "node:child_process";
import { closeSync, fstatSync, mkdirSync, openSync, readFileSync, readSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
// wavefile is CommonJS and has no named ESM export, so the interop default
// import is the only form that resolves at runtime under NodeNext.
import wavefile from "wavefile";

const { WaveFile } = wavefile;

import { ModelError } from "../errors.js";

export const PEAK_BUCKETS = 256;

/** Audio is channels-first: one Float32Array of samples per channel. */
export type Audio = Float32Array[];

/** Anything an model might hand us: 1D, 2D or 3D nested numeric data. */
export type RawAudio =
  | ArrayLike<number>
  | ArrayLike<ArrayLike<number>>
  | ArrayLike<ArrayLike<ArrayLike<number>>>;

const isArrayLike = (v: unknown): v is ArrayLike<unknown> =>
  typeof v === "object" && v !== null && typeof (v as ArrayLike<unknown>).length === "number";

/** Number of samples per channel (0 when there are no channels). */
export function frameCount(audio: Audio): number {
  return audio.length ? audio[0].length : 0;
}

/**
 * Join clips end to end, with `gapS` seconds of silence between them.
 *
 * Written for multi-speaker dialogue, where each turn is synthesised
 * separately and the gap is the beat between speakers. Clips are matched to
 * the widest channel count present (mono up-mixed by duplication) so a mono
 * TTS line and a stereo one can share a timeline; callers are responsible for
 * matching sample rates first, since resampling needs a rate this function
 * has no opinion about.
 */
export function concatAudio(clips: Audio[], sampleRate: number, gapS = 0): Audio {
  const present = clips.filter((c) => c.length > 0);
  if (present.length === 0) return [new Float32Array(0)];

  const channels = Math.max(...present.map((c) => c.length));
  const gapFrames = Math.max(0, Math.round(gapS * sampleRate));
  const total =
    present.reduce((sum, c) => sum + frameCount(c), 0) + gapFrames * (present.length - 1);

  const out: Audio = Array.from({ length: channels }, () => new Float32Array(total));
  let offset = 0;
  for (let i = 0; i < present.length; i++) {
    const clip = present[i];
    const frames = frameCount(clip);
    for (let c = 0; c < channels; c++) {
      // Mono into stereo: reuse channel 0 rather than leaving silence on the
      // right, which would pan a whole speaker's turn hard left.
      out[c].set(clip[Math.min(c, clip.length - 1)].subarray(0, frames), offset);
    }
    offset += frames;
    if (i < present.length - 1) offset += gapFrames;
  }
  return out;
}

/**
 * Mix clips onto one timeline, each at its own start offset.
 *
 * `concatAudio`'s cousin for arranged audio rather than sequential dialogue:
 * where that one lays clips end to end and controls the beat between them,
 * this one puts each clip exactly where the timeline says it goes. Gaps are
 * silence, and clips that overlap sum — which is the whole reason a story has
 * tracks, so two voices can talk over each other on purpose.
 *
 * The sum is clipped rather than normalised: normalising would quietly change
 * the level of a mix the user has already balanced by ear, whereas clipping
 * only touches material that was genuinely too hot. Callers match sample rates
 * first, same as `concatAudio`. `clipOutput: false` leaves the sum alone, for
 * a track bus that still has devices to go through.
 */
export function mixTimeline(
  clips: { audio: Audio; startS: number }[],
  sampleRate: number,
  { clipOutput = true }: { clipOutput?: boolean } = {},
): Audio {
  const present = clips.filter((c) => c.audio.length > 0 && frameCount(c.audio) > 0);
  if (present.length === 0) return [new Float32Array(0)];

  const channels = Math.max(...present.map((c) => c.audio.length));
  const offsets = present.map((c) => Math.max(0, Math.round(c.startS * sampleRate)));
  const total = Math.max(...present.map((c, i) => offsets[i] + frameCount(c.audio)));

  const out: Audio = Array.from({ length: channels }, () => new Float32Array(total));
  for (let i = 0; i < present.length; i++) {
    const clip = present[i].audio;
    const frames = frameCount(clip);
    const offset = offsets[i];
    for (let c = 0; c < channels; c++) {
      // Mono into stereo duplicates channel 0, for the same reason as
      // concatAudio: silence on the right would pan the clip hard left.
      const src = clip[Math.min(c, clip.length - 1)];
      const dst = out[c];
      for (let f = 0; f < frames; f++) dst[offset + f] += src[f];
    }
  }
  // A track's bus is summed unclipped: its devices (a compressor, a limiter)
  // are what is supposed to tame a hot sum, and clipping first would hand
  // them a squared-off wave instead.
  return clipOutput ? clip(out) : out;
}

/** `audio` followed by `seconds` of silence: room for a device's tail. */
export function padEnd(audio: Audio, seconds: number, sampleRate: number): Audio {
  const extra = Math.max(0, Math.round(seconds * sampleRate));
  if (extra === 0) return audio;
  return audio.map((ch) => {
    const out = new Float32Array(ch.length + extra);
    out.set(ch);
    return out;
  });
}

/**
 * Cut trailing near-silence, but never before `keepFrames`.
 *
 * For a mix whose busses were padded for reverb and delay tails: the padding
 * is a worst case, and once the tail has decayed under −80 dBFS the rest is
 * dead air at the end of the file. Everything up to `keepFrames` (where the
 * last clip ends) stays, silent or not, because that silence was arranged.
 */
export function trimTail(audio: Audio, keepFrames: number, thresholdDb = -80): Audio {
  const n = frameCount(audio);
  if (n <= keepFrames) return audio;
  const floor = Math.pow(10, thresholdDb / 20);
  let end = keepFrames;
  for (let i = n - 1; i >= keepFrames; i--) {
    if (audio.some((ch) => Math.abs(ch[i]) > floor)) {
      end = i + 1;
      break;
    }
  }
  return end === n ? audio : audio.map((ch) => ch.slice(0, end));
}

// --------------------------------------------------------------- shaping

/**
 * Normalise any sane array shape to channels-first float32.
 *
 * Mirrors `to_channels_first`, including the transpose heuristic: more rows
 * than columns means the data is samples-first and needs transposing.
 */
export function toChannelsFirst(audio: RawAudio | Audio): Audio {
  const rows = toNested(audio);
  if (rows.length === 0) return [new Float32Array(0)];

  // Heuristic: more columns than rows means it's already channels-first.
  const channels = rows.length;
  const samples = rows[0].length;
  if (channels > samples) {
    const out: Audio = [];
    for (let c = 0; c < samples; c++) {
      const ch = new Float32Array(channels);
      for (let s = 0; s < channels; s++) ch[s] = rows[s][c];
      out.push(ch);
    }
    return out;
  }
  return rows;
}

/** Flatten `audio` to a rectangular list of rows, zeroing non-finite samples. */
function toNested(audio: RawAudio | Audio): Float32Array[] {
  let node: unknown = audio;
  // (batch, channels, samples) — take the first item, same as `a[0]` in Python.
  const depth = nestingDepth(node);
  if (depth === 3) node = (node as ArrayLike<unknown>)[0];
  else if (depth === 1) node = [node]; // 1D -> a single channel
  else if (depth !== 2) throw new Error(`unsupported audio shape (depth ${depth})`);

  const rows = node as ArrayLike<ArrayLike<number>>;
  const out: Float32Array[] = [];
  let nonFinite = false;
  for (let r = 0; r < rows.length; r++) {
    const src = rows[r];
    const dst = new Float32Array(src.length);
    for (let i = 0; i < src.length; i++) {
      const v = src[i];
      // A diverged sampler emits NaN/Inf. Left alone these become undefined
      // values on the way to PCM — in practice full-scale noise. Zero them at
      // the door.
      if (Number.isFinite(v)) dst[i] = v;
      else nonFinite = true;
    }
    out.push(dst);
  }
  if (nonFinite) {
    console.warn("model output contained non-finite samples; replacing with silence");
  }
  if (out.length > 1) {
    // Ragged input would make every downstream loop unsafe; numpy would have
    // rejected it outright, so do the same.
    const n = out[0].length;
    for (const ch of out) {
      if (ch.length !== n) throw new Error("unsupported audio shape (ragged channels)");
    }
  }
  return out;
}

function nestingDepth(node: unknown): number {
  let depth = 0;
  let cur = node;
  while (isArrayLike(cur)) {
    depth += 1;
    if (cur.length === 0) break;
    cur = cur[0];
  }
  return depth;
}

/** Per-sample mean across channels — the mono sum used by trim and peaks. */
function meanChannels(audio: Audio): Float32Array {
  const n = frameCount(audio);
  const out = new Float32Array(n);
  if (!audio.length) return out;
  for (const ch of audio) for (let i = 0; i < n; i++) out[i] += ch[i];
  for (let i = 0; i < n; i++) out[i] /= audio.length;
  return out;
}

/** Fold any channel count down to one, by the mean. */
export function mixToMono(audio: Audio): Float32Array {
  return meanChannels(audio);
}

function maxAbs(audio: Audio): number {
  let peak = 0;
  for (const ch of audio) {
    for (let i = 0; i < ch.length; i++) {
      const v = Math.abs(ch[i]);
      if (v > peak) peak = v;
    }
  }
  return peak;
}

function mapChannels(audio: Audio, fn: (v: number, i: number) => number): Audio {
  return audio.map((ch) => {
    const out = new Float32Array(ch.length);
    for (let i = 0; i < ch.length; i++) out[i] = fn(ch[i], i);
    return out;
  });
}

function sliceChannels(audio: Audio, start: number, end: number): Audio {
  return audio.map((ch) => ch.slice(start, end));
}

// ---------------------------------------------------------------- levels

/**
 * Trim leading/trailing near-silence.
 *
 * Models routinely pad the tail of a short SFX with a second of nothing;
 * trimming is what makes generated clips usable as-is in an NLE.
 *
 * `level` is what is compared with the threshold, a value for each frame.
 */
export function trimSilence(audio: Audio, sampleRate: number, thresholdDb = -50.0, level = meanChannels(audio)): Audio {
  const mono = level;
  if (mono.length === 0) return audio;
  const ampThreshold = Math.pow(10, thresholdDb / 20.0);
  let first = -1;
  let last = -1;
  for (let i = 0; i < mono.length; i++) {
    if (Math.abs(mono[i]) > ampThreshold) {
      if (first < 0) first = i;
      last = i;
    }
  }
  if (first < 0) return audio;
  const pad = Math.trunc(0.01 * sampleRate); // keep 10ms so transients aren't clipped
  const start = Math.max(0, first - pad);
  const end = Math.min(mono.length, last + pad);
  return sliceChannels(audio, start, end);
}

/**
 * Loudness-normalise to `targetLufs`, then guard against clipping.
 *
 * Short SFX are often shorter than the 400ms block ITU-R BS.1770 needs; in
 * that case fall back to peak normalisation instead of returning silence.
 * Any metering failure falls back the same way — never fail a render on
 * metering.
 */
export function normalizeLoudness(audio: Audio, sampleRate: number, targetLufs: number): Audio {
  const duration = frameCount(audio) / sampleRate;
  if (duration < 0.5) return peakNormalize(audio, -1.0);

  let loudness: number;
  try {
    loudness = integratedLoudness(audio, sampleRate);
  } catch (exc) {
    console.warn(`loudness metering failed (${String(exc)}); using peak normalisation`);
    return peakNormalize(audio, -1.0);
  }
  if (!Number.isFinite(loudness)) return peakNormalize(audio, -1.0);

  const gain = Math.pow(10, (targetLufs - loudness) / 20.0);
  let out = mapChannels(audio, (v) => v * gain);
  const peak = maxAbs(out);
  if (peak > 0.9885) {
    // -0.1 dBFS ceiling
    const scale = 0.9885 / peak;
    out = mapChannels(out, (v) => v * scale);
  }
  return out;
}

export function peakNormalize(audio: Audio, targetDbfs = -1.0): Audio {
  const peak = maxAbs(audio);
  if (peak <= 1e-8) return audio;
  const scale = Math.pow(10, targetDbfs / 20.0) / peak;
  return mapChannels(audio, (v) => v * scale);
}

export function clip(audio: Audio): Audio {
  return mapChannels(audio, (v) => (v > 1 ? 1 : v < -1 ? -1 : v));
}

export function reverse(audio: Audio): Audio {
  return audio.map((ch) => {
    const out = new Float32Array(ch.length);
    for (let i = 0, j = ch.length - 1; i < ch.length; i++, j--) out[i] = ch[j];
    return out;
  });
}

export function applyGainDb(audio: Audio, gainDb: number): Audio {
  const g = Math.pow(10, gainDb / 20.0);
  return mapChannels(audio, (v) => v * g);
}

/**
 * Fade a clip in and out, in place of nothing.
 *
 * Equal-power curves (`sin`/`cos`) rather than linear ones, because these are
 * also the halves of a crossfade: two linear ramps summed across an overlap
 * dip by 3 dB in the middle, which is audible as a hole exactly where two
 * clips are supposed to be joining seamlessly. Equal power holds the level
 * flat through the join, and on a fade against silence it sounds no different
 * from a linear one.
 *
 * Both lengths are clamped to what the clip has: a two-second fade on a
 * one-second clip is a mistake worth surviving, not worth failing on.
 */
export function applyFades(
  audio: Audio,
  sampleRate: number,
  fadeInS: number,
  fadeOutS: number,
): Audio {
  const frames = frameCount(audio);
  if (frames === 0) return audio;
  const inFrames = Math.min(frames, Math.max(0, Math.round(fadeInS * sampleRate)));
  const outFrames = Math.min(frames - inFrames, Math.max(0, Math.round(fadeOutS * sampleRate)));
  if (inFrames === 0 && outFrames === 0) return audio;

  return audio.map((channel) => {
    const out = new Float32Array(channel);
    for (let i = 0; i < inFrames; i += 1) {
      out[i] *= Math.sin((Math.PI / 2) * (i / inFrames));
    }
    for (let i = 0; i < outFrames; i += 1) {
      const from = frames - outFrames + i;
      out[from] *= Math.cos((Math.PI / 2) * (i / outFrames));
    }
    return out;
  });
}

/** Manual in/out trim, as opposed to `trimSilence`'s automatic one. */
export function trimRange(
  audio: Audio,
  sampleRate: number,
  startS: number,
  endS: number,
): Audio {
  const n = frameCount(audio);
  const start = Math.max(0, Math.round(startS * sampleRate));
  const end = Math.min(n, Math.round(endS * sampleRate));
  if (end <= start) throw new ModelError("The trim's end must be after its start.");
  return sliceChannels(audio, start, end);
}

// ----------------------------------------------------------- BS.1770-4

/**
 * ITU-R BS.1770-4 integrated loudness in LUFS.
 *
 * Port of `pyloudnorm.Meter.integrated_loudness` (which is what the Python
 * server used). The constants below are pyloudnorm's exact filter designs; the
 * meter is only reproducible if the same two-stage K-weighting is applied with
 * the same coefficient formulas, so they are spelled out rather than derived.
 *
 * Returns -Infinity for material that is entirely below the absolute gate,
 * which the caller treats as "not finite" and falls back to peak normalising.
 */
export function integratedLoudness(audio: Audio, sampleRate: number): number {
  return gatedLoudness(loudnessBlocks(audio, sampleRate));
}

/** The weighted power of each 0.4 s block. A long sound can be read in parts and their blocks joined. */
export function loudnessBlocks(audio: Audio, sampleRate: number): Float64Array {
  const numChannels = audio.length;
  const numSamples = frameCount(audio);
  const T_g = 0.4; // block size, seconds
  if (numSamples / sampleRate < T_g) {
    throw new Error("Audio must have length greater than the block size");
  }

  const filtered = kWeight(audio, sampleRate);

  // Channel weights: L/R/C unweighted, surrounds +1.5 dB. Anything beyond five
  // channels is weighted 1.0, matching pyloudnorm's default table.
  const G = (i: number): number => (i === 3 || i === 4 ? 1.41 : 1.0);

  const overlap = 0.75;
  const step = 1.0 - overlap;
  const T = numSamples / sampleRate;
  const numBlocks = Math.round((T - T_g) / (T_g * step)) + 1;

  const power = new Float64Array(numBlocks);
  for (let i = 0; i < numChannels; i++) {
    const ch = filtered[i];
    for (let j = 0; j < numBlocks; j++) {
      const l = Math.trunc(T_g * (j * step) * sampleRate);
      const u = Math.trunc(T_g * (j * step + 1) * sampleRate);
      let acc = 0;
      for (let k = l; k < u && k < numSamples; k++) acc += ch[k] * ch[k];
      power[j] += G(i) * (acc / (T_g * sampleRate));
    }
  }
  return power;
}

/** The loudness of a sound, from its blocks. */
export function gatedLoudness(power: ArrayLike<number>): number {
  const numBlocks = power.length;
  // Block loudness, then the two-stage gate: an absolute -70 LUFS floor, then a
  // relative gate 10 LU below the mean of the blocks that survived the first.
  const blockLoudness = new Float64Array(numBlocks);
  for (let j = 0; j < numBlocks; j++) blockLoudness[j] = -0.691 + 10.0 * Math.log10(power[j]!);

  const Gamma_a = -70.0;
  let kept: number[] = [];
  for (let j = 0; j < numBlocks; j++) if (blockLoudness[j] > Gamma_a) kept.push(j);
  if (kept.length === 0) return -Infinity;

  const gatedMean = (blocks: number[]): number => blocks.reduce((sum, j) => sum + power[j]!, 0) / blocks.length;

  const Gamma_r = -0.691 + 10.0 * Math.log10(gatedMean(kept)) - 10.0;
  kept = [];
  for (let j = 0; j < numBlocks; j++) {
    if (blockLoudness[j] > Gamma_r && blockLoudness[j] > Gamma_a) kept.push(j);
  }
  if (kept.length === 0) return -Infinity;

  return -0.691 + 10.0 * Math.log10(gatedMean(kept));
}

/** BS.1770's K-weighting, which every loudness reading is taken through. */
export function kWeight(audio: Audio, sampleRate: number): Float64Array[] {
  // Stage 1: high-shelf modelling the acoustic effect of the head.
  // Stage 2: RLB high-pass. Both are biquads applied causally, in order.
  const shelf = highShelfCoeffs(sampleRate, 1681.9744509555319, 1 / Math.SQRT2, 3.99984385397);
  const rlb = rlbHighPassCoeffs(sampleRate, 38.13547087602444, 0.5003270373238773);
  return audio.map((ch) => biquad(rlb, biquad(shelf, Float64Array.from(ch))));
}

/** Raise or lower everything above `hz` by `gainDb`, with a gentle slope. */
export function highShelf(audio: Audio, sampleRate: number, hz: number, gainDb: number): Audio {
  const c = highShelfCoeffs(sampleRate, Math.min(hz, sampleRate * 0.45), 1 / Math.SQRT2, gainDb);
  return audio.map((ch) => Float32Array.from(biquad(c, Float64Array.from(ch))));
}

interface Biquad {
  b0: number;
  b1: number;
  b2: number;
  a1: number;
  a2: number;
}

/** RBJ high-shelf, normalised by a0 — pyloudnorm's "high_shelf" design. */
function highShelfCoeffs(fs: number, fc: number, Q: number, gainDb: number): Biquad {
  const A = Math.pow(10, gainDb / 40.0);
  const w0 = (2 * Math.PI * fc) / fs;
  const cos = Math.cos(w0);
  const alpha = Math.sin(w0) / (2 * Q);
  const sqA = Math.sqrt(A);
  const a0 = A + 1 - (A - 1) * cos + 2 * sqA * alpha;
  return {
    b0: (A * (A + 1 + (A - 1) * cos + 2 * sqA * alpha)) / a0,
    b1: (-2 * A * (A - 1 + (A + 1) * cos)) / a0,
    b2: (A * (A + 1 + (A - 1) * cos - 2 * sqA * alpha)) / a0,
    a1: (2 * (A - 1 - (A + 1) * cos)) / a0,
    a2: (A + 1 - (A - 1) * cos - 2 * sqA * alpha) / a0,
  };
}

/** RBJ high-pass, normalised by a0 — pyloudnorm's "high_pass" (RLB) design. */
function rlbHighPassCoeffs(fs: number, fc: number, Q: number): Biquad {
  const w0 = (2 * Math.PI * fc) / fs;
  const cos = Math.cos(w0);
  const alpha = Math.sin(w0) / (2 * Q);
  const a0 = 1 + alpha;
  return {
    b0: (1 + cos) / 2 / a0,
    b1: -(1 + cos) / a0,
    b2: (1 + cos) / 2 / a0,
    a1: (-2 * cos) / a0,
    a2: (1 - alpha) / a0,
  };
}

/** Causal biquad, transposed direct form II, zero initial state (lfilter). */
function biquad(c: Biquad, x: Float64Array): Float64Array {
  const y = new Float64Array(x.length);
  let s1 = 0;
  let s2 = 0;
  for (let n = 0; n < x.length; n++) {
    const xn = x[n];
    const yn = c.b0 * xn + s1;
    s1 = c.b1 * xn - c.a1 * yn + s2;
    s2 = c.b2 * xn - c.a2 * yn;
    y[n] = yn;
  }
  return y;
}

// ------------------------------------------------------------- true peak

const OVERSAMPLE = 4;
const HALF_TAPS = 8; // taps either side of the interpolated point, per phase

/**
 * Polyphase coefficients for 4x interpolation: phase p (1..3) estimates the
 * value at n + p/4 from x[n-HALF_TAPS+1 .. n+HALF_TAPS]. Kaiser-windowed sinc
 * (beta 8), cut off at the original Nyquist. Phase 0 is the sample itself.
 */
const PHASES: Float64Array[] = (() => {
  const besselI0 = (x: number): number => {
    let sum = 1;
    let term = 1;
    for (let k = 1; k < 30; k++) {
      term *= (x / (2 * k)) ** 2;
      sum += term;
    }
    return sum;
  };
  const beta = 8;
  const span = HALF_TAPS; // window half-width in input samples
  const out: Float64Array[] = [];
  for (let p = 1; p < OVERSAMPLE; p++) {
    const frac = p / OVERSAMPLE;
    const c = new Float64Array(2 * HALF_TAPS);
    let norm = 0;
    for (let k = 0; k < 2 * HALF_TAPS; k++) {
      const t = k - (HALF_TAPS - 1) - frac; // distance from the target point
      const sinc = t === 0 ? 1 : Math.sin(Math.PI * t) / (Math.PI * t);
      const w = Math.abs(t) >= span ? 0 : besselI0(beta * Math.sqrt(1 - (t / span) ** 2)) / besselI0(beta);
      c[k] = sinc * w;
      norm += c[k];
    }
    for (let k = 0; k < c.length; k++) c[k] /= norm; // unity gain at DC
    out.push(c);
  }
  return out;
})();

/**
 * True peak as a linear amplitude: the largest of the samples and of the
 * 4x-interpolated points between them.
 *
 * Only gaps where either neighbouring sample is within 6 dB of the sample
 * peak are interpolated; a point between two samples both under half the
 * peak cannot plausibly exceed the peak, and skipping them keeps a
 * three-minute stereo render to a few milliseconds.
 */
export function truePeak(audio: Audio): number {
  let peak = 0;
  for (const ch of audio) for (let n = 0; n < ch.length; n++) peak = Math.max(peak, Math.abs(ch[n]!));
  if (peak === 0) return 0;
  const near = peak * 0.5;
  let best = peak;
  for (const ch of audio) {
    const len = ch.length;
    for (let n = 0; n + 1 < len; n++) {
      if (Math.abs(ch[n]!) < near && Math.abs(ch[n + 1]!) < near) continue;
      for (const c of PHASES) {
        let acc = 0;
        for (let k = 0; k < c.length; k++) {
          const i = n - (HALF_TAPS - 1) + k;
          if (i >= 0 && i < len) acc += c[k]! * ch[i]!;
        }
        const a = Math.abs(acc);
        if (a > best) best = a;
      }
    }
  }
  return best;
}

/** Peak ceiling for loudness normalisation, in dBTP: the EBU R128 limit. */
export const TRUE_PEAK_CEILING_DB = -1;

/** Turn the audio down, if needed, so its true peak sits at or under `ceilingDb`. */
export function limitTruePeak(audio: Audio, ceilingDb = TRUE_PEAK_CEILING_DB): Audio {
  const tp = truePeak(audio);
  const ceiling = 10 ** (ceilingDb / 20);
  if (tp <= ceiling) return audio;
  const scale = ceiling / tp;
  return audio.map((ch) => ch.map((v) => v * scale));
}

// ----------------------------------------------------------------- peaks

/**
 * Downsample to `buckets` peak values in [0,1] for waveform drawing.
 *
 * Sent with every Sound so the client can draw a waveform without fetching and
 * decoding the audio. The chunking reproduces `numpy.array_split`: with n
 * samples over B buckets the first n % B buckets get one extra sample. Any
 * other split (e.g. uniform floor sizes) shifts the waveform visibly.
 */
export function computePeaks(audio: Audio, buckets = PEAK_BUCKETS): number[] {
  const mean = meanChannels(audio);
  if (mean.length === 0) return new Array<number>(buckets).fill(0);
  const n = Math.max(mean.length, buckets); // pad with zeros when shorter
  const mono = new Float64Array(n);
  for (let i = 0; i < mean.length; i++) mono[i] = Math.abs(mean[i]);

  const base = Math.floor(n / buckets);
  const remainder = n % buckets;
  const peaks = new Float64Array(buckets);
  let offset = 0;
  let top = 0;
  for (let b = 0; b < buckets; b++) {
    const size = base + (b < remainder ? 1 : 0);
    let m = 0;
    for (let i = offset; i < offset + size; i++) if (mono[i] > m) m = mono[i];
    offset += size;
    peaks[b] = m;
    if (m > top) top = m;
  }
  const out: number[] = [];
  for (let b = 0; b < buckets; b++) {
    const v = top > 0 ? peaks[b] / top : peaks[b];
    out.push(Math.round(v * 1e4) / 1e4);
  }
  return out;
}

// -------------------------------------------------------------- file I/O

// wavefile converts through per-sample generic code (parseInt, boxed arrays)
// and takes about 10 s to read and 10 s to write a minute of 48 kHz stereo.
// Below, it still parses the headers, and the samples are converted here with
// the same arithmetic, so the audio and the bytes are the ones it gives.

/** Bytes per sample of the depths read directly, by wavefile's name for them. */
const DIRECT_WIDTHS: Record<string, number> = { "8": 1, "16": 2, "24": 3, "32": 4, "32f": 4, "64": 8 };

/**
 * wavefile's float32 for a value that rounds to a power of two. It takes the
 * exponent from a logarithm, and where that lands one short (2^-29, or a
 * 64-bit value just under 1) the result comes out one step high. Inaudible,
 * and kept so a file still decodes to exactly the samples it always has.
 * 8, 16 and 24-bit samples never hit it.
 */
function wavefilePower(v: number): number {
  const a = Math.abs(v);
  if (a === 0 || a === Infinity) return v;
  if (a < 2 ** -126) return v < 0 ? -0 : 0;
  const exp = Math.floor(Math.log(a) / Math.LN2);
  if ((a / 2 ** exp) * 2 ** 23 < 2 ** 24 - 0.5) return v;
  return Math.sign(v) * 2 ** (exp + 1) * (1 + 2 ** -23);
}

/**
 * Convert the samples of a WAV whose headers wavefile has already parsed.
 * Integers scale as wavefile does it: positive samples over 2^(n-1)-1, the
 * rest over 2^(n-1). Null for anything it should convert itself: compressed
 * and unusual depths, big-endian files, headers it will reject.
 */
function decodeSamples(wav: InstanceType<typeof WaveFile>): Audio | null {
  const { numChannels: channels, sampleRate } = wav.fmt as { numChannels: number; sampleRate: number };
  const width = DIRECT_WIDTHS[wav.bitDepth];
  if (!width || wav.container === "RIFX" || !float32HeaderOk(channels, sampleRate)) return null;
  // What the file holds of the data chunk, still as bytes.
  const { samples: bytes } = wav.data as { samples: Uint8Array };
  const step = width * channels;
  const frames = Math.floor(bytes.length / step);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  return Array.from({ length: channels }, (_, c) => {
    const out = new Float32Array(frames);
    const bits = new Uint32Array(out.buffer);
    const store = (i: number, v: number) => {
      out[i] = v;
      if ((bits[i] & 0x7fffff) === 0) out[i] = wavefilePower(v);
    };
    let p = c * width;
    switch (wav.bitDepth) {
      case "8": // unsigned around 128
        for (let i = 0; i < frames; i++, p += step) {
          const s = bytes[p] - 128;
          out[i] = s > 0 ? s / 127 : s / 128;
        }
        break;
      case "16":
        for (let i = 0; i < frames; i++, p += step) {
          const s = view.getInt16(p, true);
          out[i] = s > 0 ? s / 32767 : s / 32768;
        }
        break;
      case "24":
        for (let i = 0; i < frames; i++, p += step) {
          const s = ((bytes[p] << 8) | (bytes[p + 1] << 16) | (bytes[p + 2] << 24)) >> 8;
          out[i] = s > 0 ? s / 8388607 : s / 8388608;
        }
        break;
      case "32":
        for (let i = 0; i < frames; i++, p += step) {
          const s = view.getInt32(p, true);
          store(i, s > 0 ? s / 2147483647 : s / 2147483648);
        }
        break;
      case "32f":
        for (let i = 0; i < frames; i++, p += step) store(i, view.getFloat32(p, true));
        break;
      default:
        for (let i = 0; i < frames; i++, p += step) store(i, view.getFloat64(p, true));
    }
    return out;
  });
}

/** The limits wavefile puts on a 32-bit float file, the form it converts through. */
const float32HeaderOk = (channels: number, sampleRate: number): boolean =>
  channels >= 1 && channels * 4 <= 0xffff && sampleRate >= 1 && channels * 4 * sampleRate <= 0xffffffff;

/**
 * wavefile only knows 32-bit float by format tag 3. A WAVE_FORMAT_EXTENSIBLE
 * file (tag 0xFFFE) names its encoding in the subformat GUID instead, and
 * wavefile takes it for 32-bit integers, which decodes to noise. ffmpeg writes
 * float this way above 48 kHz or two channels. Little-endian files only:
 * big-endian ones are converted by wavefile, which keeps its own type for them.
 */
function markExtensibleFloat(wav: InstanceType<typeof WaveFile>): void {
  const { audioFormat, subformat } = wav.fmt as { audioFormat: number; subformat: number[] };
  if (audioFormat === 0xfffe && subformat[0] === 3 && wav.bitDepth === "32" && wav.container === "RIFF") {
    wav.bitDepth = "32f";
  }
}

/**
 * Decode WAV bytes to channels-first float32 in [-1, 1].
 *
 * Split out from `readWav` because audio no longer only arrives as a file:
 * audio.cpp's task API answers with the WAV inline, and round-tripping it
 * through a temp file just to read it straight back would be theatre.
 */
export function decodeWav(bytes: Buffer | Uint8Array): { audio: Audio; sampleRate: number } {
  const wav = new WaveFile();
  wav.fromBuffer(bytes instanceof Buffer ? bytes : Buffer.from(bytes));
  markExtensibleFloat(wav);
  const direct = decodeSamples(wav);
  if (direct) return { audio: direct, sampleRate: (wav.fmt as { sampleRate: number }).sampleRate };

  // Ask wavefile for float samples so we get [-1, 1] regardless of the source
  // bit depth, the same guarantee soundfile's dtype="float32" gave us.
  wav.toBitDepth("32f");
  const fmt = wav.fmt as { numChannels: number; sampleRate: number };
  const raw = wav.getSamples(false) as unknown as Float64Array | Float64Array[];
  // getSamples returns a bare array for mono and an array-of-channels above it.
  const channels: Float64Array[] = fmt.numChannels === 1 ? [raw as Float64Array] : (raw as Float64Array[]);
  return {
    audio: channels.map((ch) => Float32Array.from(ch)),
    sampleRate: fmt.sampleRate,
  };
}

/** Read a WAV file back to channels-first float32 in [-1, 1]. */
export function readWav(path: string): { audio: Audio; sampleRate: number } {
  return decodeWav(readFileSync(path));
}

/**
 * `seconds` of a WAV from frame `start`, without reading the rest: an hour of
 * audio is hundreds of megabytes once decoded. `whole` when it is all of the
 * file, which it also is for a header this can't cut up. Null past the end.
 */
export function readWavPart(
  path: string,
  seconds: number,
  start = 0,
): { audio: Audio; sampleRate: number; whole: boolean } | null {
  const fd = openSync(path, "r");
  let bytes: Buffer | null = null;
  try {
    const fileSize = fstatSync(fd).size;
    const head = Buffer.alloc(64 * 1024);
    const got = readSync(fd, head, 0, head.length, 0);
    let sampleRate = 0;
    let blockAlign = 1;
    for (let at = 12; at + 8 <= got && head.toString("latin1", 0, 4) === "RIFF"; ) {
      const id = head.toString("latin1", at, at + 4);
      const size = head.readUInt32LE(at + 4);
      if (id === "fmt " && at + 24 <= got) {
        sampleRate = head.readUInt32LE(at + 12);
        blockAlign = Math.max(1, head.readUInt16LE(at + 20));
      }
      if (id === "data") {
        const from = at + 8 + start * blockAlign;
        // A file cut short, or still being written, can claim more than it has.
        const left = Math.min(size, fileSize - at - 8) - start * blockAlign;
        const want = Math.min(Math.floor(seconds * sampleRate) * blockAlign, left - (left % blockAlign));
        if (start && want <= 0) return null;
        if (want <= 0 || (!start && left <= want)) break;
        bytes = Buffer.alloc(at + 8 + want);
        head.copy(bytes, 0, 0, at + 8);
        readSync(fd, bytes, at + 8, want, from);
        bytes.writeUInt32LE(bytes.length - 8, 4);
        bytes.writeUInt32LE(want, at + 4);
        break;
      }
      at += 8 + size + (size % 2);
    }
  } finally {
    closeSync(fd);
  }
  if (bytes) return { ...decodeWav(bytes), whole: false };
  return start ? null : { ...readWav(path), whole: true };
}

/** dwChannelMask wavefile writes for WAVE_FORMAT_EXTENSIBLE. */
const channelMask = (n: number): number =>
  n === 1 ? 0x4 : n === 2 ? 0x3 : n === 4 ? 0x33 : n === 6 ? 0x3f : n === 8 ? 0x63f : 0;

/**
 * Float sample to a 24-bit integer exactly as wavefile's float-to-int path
 * does it: scale by 2^23-1 above zero and 2^23 below, truncate with
 * parseInt, clamp, and write NaN as 0. parseInt goes through the number's
 * string form, which only differs from Math.trunc outside [1e-6, 1e21)
 * (exponent notation, so 1e-7 becomes 1), and that rare case keeps parseInt
 * to stay byte-identical.
 */
function to24(s: number): number {
  if (s === 0) return 0;
  const v = s > 0 ? s * 8388607 : s * 8388608;
  const a = v < 0 ? -v : v;
  let n = a >= 1e-6 && a < 1e21 ? Math.trunc(v) : parseInt(String(v), 10);
  if (n !== n) return 0;
  if (n > 8388607) n = 8388607;
  else if (n < -8388608) n = -8388608;
  return n;
}

/** The same bytes wavefile writes for 24-bit PCM, built directly. */
function encodeWav24(audio: Audio, sampleRate: number): Buffer {
  const channels = audio.length;
  const frames = audio[0].length;
  const blockAlign = channels * 3;
  const dataSize = frames * blockAlign;
  const extensible = channels > 2;
  const fmtSize = extensible ? 40 : 16;
  const header = 12 + 8 + fmtSize + 8;
  const out = Buffer.alloc(header + dataSize);
  out.write("RIFF", 0, "latin1");
  out.writeUInt32LE(header - 8 + dataSize, 4);
  out.write("WAVE", 8, "latin1");
  out.write("fmt ", 12, "latin1");
  out.writeUInt32LE(fmtSize, 16);
  // wavefile writes the 40-byte extensible fmt above two channels but keeps
  // format tag 1; readers take it as PCM, and the bytes stay what they were.
  out.writeUInt16LE(1, 20);
  out.writeUInt16LE(channels, 22);
  out.writeUInt32LE(sampleRate, 24);
  out.writeUInt32LE(sampleRate * blockAlign, 28);
  out.writeUInt16LE(blockAlign, 32);
  out.writeUInt16LE(24, 34);
  if (extensible) {
    out.writeUInt16LE(22, 36);
    out.writeUInt16LE(24, 38);
    out.writeUInt32LE(channelMask(channels), 40);
    out.writeUInt16LE(1, 44);
    // The rest of the KSDATAFORMAT_SUBTYPE_PCM GUID.
    out.write("000000001000800000aa00389b71", 46, "hex");
  }
  out.write("data", header - 8, "latin1");
  out.writeUInt32LE(dataSize, header - 4);
  let p = header;
  for (let i = 0; i < frames; i++) {
    for (let c = 0; c < channels; c++, p += 3) {
      const n = to24(audio[c][i]);
      out[p] = n & 0xff;
      out[p + 1] = (n >> 8) & 0xff;
      out[p + 2] = (n >> 16) & 0xff;
    }
  }
  return out;
}

/** The original wavefile writer, kept for shapes the direct path skips. */
function encodeWav24Wavefile(audio: Audio, sampleRate: number): Uint8Array {
  const wav = new WaveFile();
  // Build at 32-bit float and convert: wavefile expects integer sample values
  // for integer bit depths, so letting it do the scaling is both simpler and
  // the only path that rounds the same way for every depth.
  const channels = audio.map((ch) => Array.from(ch));
  wav.fromScratch(audio.length, sampleRate, "32f", channels.length === 1 ? channels[0] : channels);
  wav.toBitDepth("24");
  return wav.toBuffer();
}

/** Write 24-bit PCM WAV. Returns the file size in bytes. */
export function writeWav(path: string, audio: Audio, sampleRate: number): number {
  mkdirSync(dirname(path), { recursive: true });
  const direct =
    float32HeaderOk(audio.length, sampleRate) &&
    Number.isInteger(sampleRate) &&
    audio.every((ch) => ch.length === audio[0].length);
  writeFileSync(path, direct ? encodeWav24(audio, sampleRate) : encodeWav24Wavefile(audio, sampleRate));
  return statSync(path).size;
}

export interface ProcessResult {
  sizeBytes: number;
  durationS: number;
  peaks: number[];
  channels: number;
}

export interface ProcessOptions {
  trim?: boolean;
  normalizeLufs?: number | null;
}

/**
 * The post chain without the write: trim, normalise, clip.
 *
 * Split out so a render can be checked (see ./qa.ts) between processing and
 * writing, and re-rendered without a file ever reaching the library.
 *
 * Normalising also holds the true peak to -1 dBTP, the EBU R128 ceiling. A
 * sample-peak ceiling alone let inter-sample peaks through, which clip once
 * the file is encoded to MP3 or resampled by a browser.
 */
export function processAudio(
  audio: RawAudio | Audio,
  sampleRate: number,
  options: ProcessOptions = {},
): Audio {
  const { trim = true, normalizeLufs = -16.0 } = options;
  let a = toChannelsFirst(audio);
  if (trim) a = trimSilence(a, sampleRate);
  if (normalizeLufs !== null && normalizeLufs !== undefined) {
    a = limitTruePeak(normalizeLoudness(a, sampleRate, normalizeLufs));
  }
  return clip(a);
}

/** Write audio that has already been through `processAudio`. */
export function writeProcessed(audio: Audio, sampleRate: number, path: string): ProcessResult {
  const sizeBytes = writeWav(path, audio, sampleRate);
  return {
    sizeBytes,
    durationS: frameCount(audio) / sampleRate,
    peaks: computePeaks(audio),
    channels: audio.length,
  };
}

/** Full post chain. */
export function processAndWrite(
  audio: RawAudio | Audio,
  sampleRate: number,
  path: string,
  options: ProcessOptions = {},
): ProcessResult {
  return writeProcessed(processAudio(audio, sampleRate, options), sampleRate, path);
}

/** How long one MP3 transcode may run before it is killed. Minutes of WAV
 *  encode in seconds; this is for an ffmpeg that has hung, not a slow one. */
export const TRANSCODE_TIMEOUT_MS = 120_000;

/**
 * Best-effort WAV -> MP3 via ffmpeg. Resolves false if ffmpeg is absent,
 * fails, or runs past `timeoutMs` (it is killed then).
 *
 * Asynchronous on purpose: this runs inside a GET handler, and a synchronous
 * spawn there froze every other request — job polling, playback, the MCP
 * endpoint — for as long as ffmpeg took. The output is written beside `dst`
 * under a temporary name and renamed into place, so a transcode that dies
 * half-way never leaves a truncated file at the cache path the route checks
 * first.
 */
export function transcodeMp3(
  src: string,
  dst: string,
  bitrate = "192k",
  timeoutMs = TRANSCODE_TIMEOUT_MS,
): Promise<boolean> {
  mkdirSync(dirname(dst), { recursive: true });
  const tmp = `${dst}.${process.pid}-${Date.now()}.part`;
  return new Promise<boolean>((resolve) => {
    let settled = false;
    const finish = (ok: boolean): void => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (ok) {
        try {
          renameSync(tmp, dst);
          resolve(statSync(dst).isFile());
          return;
        } catch {
          // fall through to cleanup
        }
      }
      rmSync(tmp, { force: true });
      resolve(false);
    };
    let proc: ReturnType<typeof spawn>;
    try {
      proc = spawn(
        "ffmpeg",
        ["-y", "-loglevel", "error", "-i", src, "-b:a", bitrate, "-f", "mp3", tmp],
        { stdio: "ignore", windowsHide: true },
      );
    } catch {
      resolve(false);
      return;
    }
    const timer = setTimeout(() => {
      proc.kill("SIGKILL");
      finish(false);
    }, timeoutMs);
    // ENOENT here is "ffmpeg is not on PATH", which is a normal, non-fatal state.
    proc.on("error", () => finish(false));
    proc.on("close", (code) => finish(code === 0));
  });
}

// ------------------------------------------------------------------ FFT

/**
 * In-place iterative radix-2 Cooley-Tukey FFT. `n` must be a power of two:
 * 2048 for the STFT here, and whatever `rack.ts` picks for a reverb's
 * convolution. The inverse scales by 1/n.
 */
export function fft(re: Float64Array, im: Float64Array, inverse: boolean): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      let t = re[i];
      re[i] = re[j];
      re[j] = t;
      t = im[i];
      im[i] = im[j];
      im[j] = t;
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = ((inverse ? 2 : -2) * Math.PI) / len;
    const wr = Math.cos(ang);
    const wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1;
      let ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const ur = re[i + k];
        const ui = im[i + k];
        const vr = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci;
        const vi = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr;
        re[i + k] = ur + vr;
        im[i + k] = ui + vi;
        re[i + k + len / 2] = ur - vr;
        im[i + k + len / 2] = ui - vi;
        const ncr = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = ncr;
      }
    }
  }
  if (inverse) for (let i = 0; i < n; i++) {
    re[i] /= n;
    im[i] /= n;
  }
}

const N_FFT = 2048;
const HOP = 512;

/** Periodic (sym=False) Hann window, which is what librosa's STFT uses. */
function hann(n: number): Float64Array {
  const w = new Float64Array(n);
  for (let i = 0; i < n; i++) w[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n);
  return w;
}

interface Spectrum {
  re: Float64Array[]; // [frame][bin], bins 0..nFft/2
  im: Float64Array[];
}

/** librosa.stft with center=True and reflect padding. */
function stft(y: Float64Array, nFft = N_FFT, hop = HOP): Spectrum {
  const pad = nFft >> 1;
  const padded = reflectPad(y, pad);
  const nBins = pad + 1;
  const win = hann(nFft);
  const frames = 1 + Math.floor((padded.length - nFft) / hop);
  const re: Float64Array[] = [];
  const im: Float64Array[] = [];
  const bufRe = new Float64Array(nFft);
  const bufIm = new Float64Array(nFft);
  for (let f = 0; f < frames; f++) {
    const off = f * hop;
    for (let i = 0; i < nFft; i++) {
      bufRe[i] = padded[off + i] * win[i];
      bufIm[i] = 0;
    }
    fft(bufRe, bufIm, false);
    re.push(bufRe.slice(0, nBins));
    im.push(bufIm.slice(0, nBins));
  }
  return { re, im };
}

/**
 * librosa.istft with center=True: overlap-add the windowed inverse frames and
 * divide by the summed squared window, then strip the centring pad and force
 * the result to `length` samples.
 */
function istft(spec: Spectrum, length: number, nFft = N_FFT, hop = HOP): Float64Array {
  const frames = spec.re.length;
  const win = hann(nFft);
  const total = nFft + hop * Math.max(frames - 1, 0);
  const acc = new Float64Array(total);
  const env = new Float64Array(total);
  const bufRe = new Float64Array(nFft);
  const bufIm = new Float64Array(nFft);
  for (let f = 0; f < frames; f++) {
    const fr = spec.re[f];
    const fi = spec.im[f];
    // Rebuild the full Hermitian-symmetric spectrum before inverting.
    for (let k = 0; k < fr.length; k++) {
      bufRe[k] = fr[k];
      bufIm[k] = fi[k];
    }
    for (let k = 1; k < nFft - fr.length + 1; k++) {
      bufRe[nFft - k] = fr[k];
      bufIm[nFft - k] = -fi[k];
    }
    fft(bufRe, bufIm, true);
    const off = f * hop;
    for (let i = 0; i < nFft; i++) {
      acc[off + i] += bufRe[i] * win[i];
      env[off + i] += win[i] * win[i];
    }
  }
  const tiny = 1e-10;
  for (let i = 0; i < total; i++) if (env[i] > tiny) acc[i] /= env[i];
  const start = nFft >> 1;
  const out = new Float64Array(length);
  for (let i = 0; i < length; i++) {
    const j = start + i;
    out[i] = j < total ? acc[j] : 0;
  }
  return out;
}

function reflectPad(y: Float64Array, pad: number): Float64Array {
  const n = y.length;
  const out = new Float64Array(n + 2 * pad);
  for (let i = 0; i < n; i++) out[pad + i] = y[i];
  if (n <= 1) return out; // nothing to reflect against; zero padding is all we can do
  for (let i = 0; i < pad; i++) {
    out[pad - 1 - i] = y[Math.min(i + 1, n - 1)];
    out[pad + n + i] = y[Math.max(n - 2 - i, 0)];
  }
  return out;
}

/**
 * Phase vocoder — port of `librosa.phase_vocoder`.
 *
 * Resamples the STFT along time by `rate` while accumulating phase so the
 * output stays coherent. The subtlety is `dphase`: the raw frame-to-frame phase
 * difference is ambiguous modulo 2*pi, so the expected advance for each bin is
 * subtracted first, the remainder wrapped into (-pi, pi], and the expected
 * advance added back. Skipping that wrap is what makes naive implementations
 * sound smeared.
 */
function phaseVocoder(spec: Spectrum, rate: number, hop = HOP): Spectrum {
  const frames = spec.re.length;
  const nBins = frames ? spec.re[0].length : 0;
  const phaseAdvance = new Float64Array(nBins);
  for (let k = 0; k < nBins; k++) phaseAdvance[k] = (Math.PI * hop * k) / (nBins - 1);

  const nSteps = Math.max(0, Math.ceil(frames / rate));
  const outRe: Float64Array[] = [];
  const outIm: Float64Array[] = [];
  const phaseAcc = new Float64Array(nBins);
  for (let k = 0; k < nBins; k++) phaseAcc[k] = Math.atan2(spec.im[0][k], spec.re[0][k]);

  const magAt = (f: number, k: number): number =>
    f < frames ? Math.hypot(spec.re[f][k], spec.im[f][k]) : 0;
  const angAt = (f: number, k: number): number =>
    f < frames ? Math.atan2(spec.im[f][k], spec.re[f][k]) : 0;

  for (let t = 0; t < nSteps; t++) {
    const step = t * rate;
    const f0 = Math.trunc(step);
    const alpha = step - f0;
    const re = new Float64Array(nBins);
    const im = new Float64Array(nBins);
    for (let k = 0; k < nBins; k++) {
      const mag = (1 - alpha) * magAt(f0, k) + alpha * magAt(f0 + 1, k);
      re[k] = mag * Math.cos(phaseAcc[k]);
      im[k] = mag * Math.sin(phaseAcc[k]);
      let dphase = angAt(f0 + 1, k) - angAt(f0, k) - phaseAdvance[k];
      dphase -= 2 * Math.PI * Math.round(dphase / (2 * Math.PI));
      phaseAcc[k] += phaseAdvance[k] + dphase;
    }
    outRe.push(re);
    outIm.push(im);
  }
  return { re: outRe, im: outIm };
}

/** `rate` > 1 shortens the clip (faster); < 1 lengthens it (slower). */
export function timeStretch(audio: Audio, rate: number): Audio {
  if (!(rate > 0)) throw new ModelError("Time-stretch rate must be greater than zero.");
  const stretched = audio.map((ch) => stretchChannel(Float64Array.from(ch), rate));
  const minLen = stretched.reduce((m, c) => Math.min(m, c.length), Infinity);
  return stretched.map((c) => Float32Array.from(c.subarray(0, minLen)));
}

function stretchChannel(y: Float64Array, rate: number): Float64Array {
  if (y.length === 0) return y;
  const spec = stft(y);
  if (spec.re.length === 0) return y;
  const out = phaseVocoder(spec, rate);
  return istft(out, Math.max(1, Math.round(y.length / rate)));
}

/**
 * Port of `librosa.effects.pitch_shift`: stretch in time by 2**(-n/12), then
 * resample by the inverse ratio so the duration comes back and the pitch moves.
 * The sample rate is unused — only the ratio matters — but stays in the
 * signature to match the Python and every other edit op.
 */
export function pitchShift(audio: Audio, _sampleRate: number, semitones: number): Audio {
  if (semitones === 0) return audio.map((ch) => ch.slice());
  const rate = Math.pow(2.0, -semitones / 12.0);
  return audio.map((ch) => {
    const y = Float64Array.from(ch);
    const stretched = stretchChannel(y, rate);
    // Resampling from sr/rate down to sr scales length by `rate`, undoing the
    // stretch; fix_length then guarantees the original sample count exactly.
    const shifted = resample(stretched, rate);
    const out = new Float32Array(ch.length);
    for (let i = 0; i < ch.length && i < shifted.length; i++) out[i] = shifted[i];
    return out;
  });
}

/**
 * Resample every channel from `fromRate` to `toRate`, e.g. before handing
 * audio to a sep model that requires a fixed input rate (htdemucs wants
 * 44100 Hz and rejects anything else with "sample rate mismatch"). A no-op
 * when the rates already match.
 */
export function resampleAudio(audio: Audio, fromRate: number, toRate: number): Audio {
  if (fromRate === toRate) return audio;
  // Whole rates repeat the same few filters (160 of them from 44.1 to 48 kHz),
  // so each is worked out once instead of for every sample. Odd rates from a
  // broken header would need too much memory for that.
  let [a, b] = [fromRate, toRate];
  while (b) [a, b] = [b, a % b];
  const [down, up] = [fromRate / a, toRate / a];
  const taps = up * 2 * RESAMPLE_ZEROS * Math.max(1, fromRate / toRate);
  if (Number.isInteger(down) && Number.isInteger(up) && taps <= 1_000_000) {
    const filters = Array.from({ length: up }, (_, phase) => sincFilter(phase / up, toRate / fromRate));
    // Rounded as `resample` and master.ts's `resampleFast` do, so the lengths agree.
    return audio.map((ch) => resampleBy(ch, filters, down, up, Math.ceil(ch.length * (toRate / fromRate))));
  }
  return audio.map((ch) => Float32Array.from(resample(Float64Array.from(ch), toRate / fromRate)));
}

interface SincFilter {
  /** The first input sample it takes, from the one at or before its place. */
  from: number;
  taps: Float64Array;
}

/** The filter `resample` uses `at` of the way between two input samples. */
function sincFilter(at: number, ratio: number): SincFilter {
  const cutoff = Math.min(1, ratio);
  const halfWidth = RESAMPLE_ZEROS / cutoff;
  const from = Math.ceil(at - halfWidth);
  const taps = Float64Array.from({ length: Math.floor(at + halfWidth) - from + 1 }, (_, i) => {
    const d = at - (from + i);
    const r = d / halfWidth;
    if (r <= -1 || r >= 1) return 0;
    return cutoff * sinc(cutoff * d) * (besselI0(RESAMPLE_BETA * Math.sqrt(1 - r * r)) / besselI0(RESAMPLE_BETA));
  });
  const norm = taps.reduce((sum, v) => sum + v, 0);
  return { from, taps: taps.map((v) => v / norm) };
}

function resampleBy(x: Float32Array, filters: SincFilter[], down: number, up: number, length: number): Float32Array {
  const out = new Float32Array(length);
  for (let i = 0; i < out.length; i++) {
    const at = i * down;
    const { from, taps } = filters[at % up]!;
    const first = Math.floor(at / up) + from;
    let sum = 0;
    for (let k = Math.max(0, -first), end = Math.min(taps.length, x.length - first); k < end; k++) sum += taps[k]! * x[first + k]!;
    out[i] = sum;
  }
  return out;
}

const RESAMPLE_ZEROS = 16;
const RESAMPLE_BETA = 8.6;

/**
 * Band-limited resampler: windowed-sinc interpolation with a Kaiser window.
 * `ratio` is targetRate / origRate. When downsampling the sinc cutoff drops to
 * `ratio` so the anti-alias filter comes for free.
 *
 * librosa defaults to soxr_hq; this is a shorter (16 zero-crossing) kernel,
 * which is a quality trade, not a behavioural one.
 */
function resample(x: Float64Array, ratio: number): Float64Array {
  if (Math.abs(ratio - 1) < 1e-12 || x.length === 0) return x.slice();
  const nOut = Math.ceil(x.length * ratio);
  const cutoff = Math.min(1.0, ratio);
  const halfWidth = RESAMPLE_ZEROS / cutoff;
  const beta = RESAMPLE_BETA;
  const i0beta = besselI0(beta);
  const out = new Float64Array(nOut);
  for (let i = 0; i < nOut; i++) {
    const t = i / ratio; // position in input samples
    const lo = Math.ceil(t - halfWidth);
    const hi = Math.floor(t + halfWidth);
    let acc = 0;
    let norm = 0;
    for (let j = lo; j <= hi; j++) {
      const d = t - j;
      const r = d / halfWidth;
      if (r <= -1 || r >= 1) continue;
      const w = besselI0(beta * Math.sqrt(1 - r * r)) / i0beta;
      const h = cutoff * sinc(cutoff * d) * w;
      norm += h;
      if (j >= 0 && j < x.length) acc += h * x[j];
    }
    out[i] = norm !== 0 ? acc / norm : 0;
  }
  return out;
}

function sinc(x: number): number {
  if (x === 0) return 1;
  const p = Math.PI * x;
  return Math.sin(p) / p;
}

/** Modified Bessel function of the first kind, order 0 (series form). */
function besselI0(x: number): number {
  let sum = 1;
  let term = 1;
  for (let k = 1; k < 60; k++) {
    const t = x / (2 * k);
    term *= t * t;
    sum += term;
    if (term < 1e-16 * sum) break;
  }
  return sum;
}

// --------------------------------------------------------------- filters

/**
 * Zero-phase 2nd-order Butterworth filtering — the equivalent of
 * `scipy.signal.sosfiltfilt(butter(2, cutoff, btype, fs=..., output="sos"))`.
 *
 * A 2nd-order Butterworth is a single biquad with Q = 1/sqrt(2), and the
 * bilinear-transform coefficients below match scipy's exactly. Filtering
 * forward then backward doubles the order and cancels the phase response;
 * scipy's odd extension at both edges is reproduced so transients at the start
 * of a clip don't get a filter-startup thump.
 */
function filterAudio(
  audio: Audio,
  sampleRate: number,
  cutoffHz: number,
  btype: "highpass" | "lowpass",
): Audio {
  const nyquist = sampleRate / 2.0;
  const cutoff = Math.min(Math.max(cutoffHz, 1.0), nyquist - 1.0);
  const w0 = (2 * Math.PI * cutoff) / sampleRate;
  const cos = Math.cos(w0);
  const alpha = Math.sin(w0) / Math.SQRT2; // sin(w0) / (2*Q), Q = 1/sqrt(2)
  const a0 = 1 + alpha;
  const c: Biquad =
    btype === "lowpass"
      ? {
          b0: ((1 - cos) / 2) / a0,
          b1: (1 - cos) / a0,
          b2: ((1 - cos) / 2) / a0,
          a1: (-2 * cos) / a0,
          a2: (1 - alpha) / a0,
        }
      : {
          b0: ((1 + cos) / 2) / a0,
          b1: -(1 + cos) / a0,
          b2: ((1 + cos) / 2) / a0,
          a1: (-2 * cos) / a0,
          a2: (1 - alpha) / a0,
        };
  return audio.map((ch) => Float32Array.from(filtfilt(c, Float64Array.from(ch))));
}

function filtfilt(c: Biquad, x: Float64Array): Float64Array {
  const n = x.length;
  if (n < 2) return x.slice();
  // scipy's padlen for a single second-order section with no trailing zero
  // coefficients: 3 * (2 * n_sections + 1).
  const pad = Math.min(9, n - 1);
  const ext = oddExtend(x, pad);
  const fwd = biquadWithInitial(c, ext);
  const back = biquadWithInitial(c, reverseArray(fwd));
  const un = reverseArray(back);
  return un.subarray(pad, pad + n).slice();
}

function oddExtend(x: Float64Array, pad: number): Float64Array {
  const n = x.length;
  const out = new Float64Array(n + 2 * pad);
  for (let i = 0; i < n; i++) out[pad + i] = x[i];
  for (let i = 0; i < pad; i++) {
    out[i] = 2 * x[0] - x[pad - i];
    out[pad + n + i] = 2 * x[n - 1] - x[n - 2 - i];
  }
  return out;
}

function reverseArray(x: Float64Array): Float64Array {
  const out = new Float64Array(x.length);
  for (let i = 0, j = x.length - 1; i < x.length; i++, j--) out[i] = x[j];
  return out;
}

/**
 * Biquad seeded with the step-response steady state scaled by x[0], the
 * equivalent of scipy's `lfilter_zi * x[0]`. Without it every pass would start
 * from silence and filtfilt would ring at both edges.
 */
function biquadWithInitial(c: Biquad, x: Float64Array): Float64Array {
  const gain = (c.b0 + c.b1 + c.b2) / (1 + c.a1 + c.a2);
  let s2 = (c.b2 - c.a2 * gain) * x[0];
  let s1 = (c.b1 - c.a1 * gain) * x[0] + s2;
  const y = new Float64Array(x.length);
  for (let n = 0; n < x.length; n++) {
    const xn = x[n];
    const yn = c.b0 * xn + s1;
    s1 = c.b1 * xn - c.a1 * yn + s2;
    s2 = c.b2 * xn - c.a2 * yn;
    y[n] = yn;
  }
  return y;
}

export function highpass(audio: Audio, sampleRate: number, cutoffHz: number): Audio {
  return filterAudio(audio, sampleRate, cutoffHz, "highpass");
}

export function lowpass(audio: Audio, sampleRate: number, cutoffHz: number): Audio {
  return filterAudio(audio, sampleRate, cutoffHz, "lowpass");
}

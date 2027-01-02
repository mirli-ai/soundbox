/**
 * Mains hum and room echo in a speech recording, with signal processing only.
 * Noise is the third part and needs a model: see `noise-remover.ts`.
 *
 * Hum: a steady line at 50 or 60 Hz and its harmonics, far narrower than
 * anything a voice makes. The lines are looked for first, so a recording
 * without hum comes back sample for sample, and each one found is notched.
 *
 * Echo: weighted prediction error (WPE). In each frequency band the late
 * reverberation is predicted from earlier frames and subtracted; a short
 * delay protects the voice itself. T. Nakatani et al., "Speech dereverberation
 * based on variance-normalized delayed linear prediction", IEEE TASLP 18(7),
 * 2010, https://doi.org/10.1109/TASL.2010.2052251
 */

import { type Audio, fft, frameCount, mixToMono } from "./dsp.js";

/* ------------------------------------------------------------------ hum */

/** About 2.7 s at 48 kHz: lines 0.4 Hz wide, next to a voice's moving pitch. */
const HUM_WINDOW_S = 2.7;
const HUM_HARMONICS = 12;
/** How far a line stands over its neighbours before it counts. */
const HUM_LINE_DB = 14;
/** Enough for the other harmonics once one is sure: a voice can half hide
 *  them, and a notch this narrow in the wrong place is not heard. */
const HUM_FAINT_DB = 7;
/** Mains frequency is held within about half a hertz. */
const MAINS_DRIFT_HZ = 0.6;
const NOTCH_WIDTH_HZ = 2;

export interface Hum {
  /** The mains frequency as measured, near 50 or 60. */
  hz: number;
  /** Which multiples of it are there. */
  harmonics: number[];
}

function pow2(n: number): number {
  return 2 ** Math.round(Math.log2(n));
}

const median = (values: number[]): number => {
  const s = [...values].sort((a, b) => a - b);
  return s.length ? s[s.length >> 1]! : 0;
};

/** The shortest recording hum can be told from a voice in, in seconds. */
export const hummable = (frames: number, sampleRate: number): boolean => frames >= pow2(HUM_WINDOW_S * sampleRate);

/** The mains hum in a recording, or null. Too short a recording (see
 *  `hummable`) is null as well. */
export function findHum(audio: Audio, sampleRate: number): Hum | null {
  const mono = mixToMono(audio);
  const size = pow2(HUM_WINDOW_S * sampleRate);
  if (mono.length < size) return null;
  const binHz = sampleRate / size;
  const top = Math.ceil(((60 + MAINS_DRIFT_HZ) * HUM_HARMONICS + 10) / binHz);
  // The median over time, so a held note or a passing sound is not a line.
  const spectra: Float64Array[] = [];
  const hop = Math.max(size >> 1, Math.floor((mono.length - size) / 40));
  for (let at = 0; at + size <= mono.length; at += hop) {
    const re = new Float64Array(size);
    const im = new Float64Array(size);
    for (let i = 0; i < size; i++) re[i] = mono[at + i]! * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / size));
    fft(re, im, false);
    const mag = new Float64Array(Math.min(top, size >> 1));
    for (let k = 0; k < mag.length; k++) mag[k] = Math.hypot(re[k]!, im[k]!);
    spectra.push(mag);
  }
  const level = Float64Array.from(spectra[0]!, (_, k) => median(spectra.map((s) => s[k]!)));

  /** The lines at multiples of `hz`: how far each stands out, and where its
   *  top really is, from a parabola through the bins around it. */
  const lines = (hz: number) => {
    const found: { h: number; over: number; at: number }[] = [];
    for (let h = 1; h <= HUM_HARMONICS; h++) {
      const bin = Math.round((hz * h) / binHz);
      if (bin + 2 >= level.length) break;
      let k = bin;
      for (const n of [bin - 1, bin + 1]) if (level[n]! > level[k]!) k = n;
      const around = median(Array.from(level.slice(Math.floor((hz * h - 8) / binHz), Math.ceil((hz * h + 8) / binHz))));
      const over = 20 * Math.log10((level[k]! + 1e-9) / (around + 1e-9));
      if (over <= HUM_FAINT_DB) continue;
      const [a, b, c] = [level[k - 1]!, level[k]!, level[k + 1]!].map((v) => Math.log(v + 1e-9)) as [number, number, number];
      const bend = a - 2 * b + c;
      const shift = bend < 0 ? Math.max(-0.5, Math.min(0.5, (a - c) / (2 * bend))) : 0;
      found.push({ h, over, at: (k + shift) * binHz });
    }
    return found;
  };
  // One line high up is as likely a held note: 659 Hz is an E, and the eleventh
  // of 59.9. Hum has one of its first three, or a second line, however faint:
  // some of it is only the fifth and seventh.
  const sure = (found: ReturnType<typeof lines>) => {
    const strong = found.filter((l) => l.over > HUM_LINE_DB);
    return (strong.length && found.length > 1) || strong.some((l) => l.h <= 3) ? strong : [];
  };

  let best = { hz: 0, score: 0 };
  for (const mains of [50, 60]) {
    for (let step = -12; step <= 12; step++) {
      const hz = mains + (step / 12) * MAINS_DRIFT_HZ;
      const score = sure(lines(hz)).reduce((sum, l) => sum + l.over, 0);
      if (score > best.score) best = { hz, score };
    }
  }
  if (!best.score) return null;
  // Neighbouring steps see the same bins, so the step is only a start: the
  // lines themselves say where the mains is. High ones say it most exactly.
  let hz = best.hz;
  for (let round = 0; round < 2; round++) {
    const at = sure(lines(hz));
    if (!at.length) break;
    hz = at.reduce((sum, l) => sum + l.h * l.at, 0) / at.reduce((sum, l) => sum + l.h ** 2, 0);
  }
  const harmonics = lines(hz).map((l) => l.h);
  return harmonics.length ? { hz, harmonics } : null;
}

/** One notch over `x` in place, forwards and then backwards so the voice keeps
 *  its phase. In place: half an hour of sound is too much to copy per line. */
function notch(x: Float32Array, sampleRate: number, hz: number): void {
  const w = (2 * Math.PI * hz) / sampleRate;
  const gain = 1 / (1 + Math.tan((Math.PI * NOTCH_WIDTH_HZ) / sampleRate));
  const b1 = -2 * gain * Math.cos(w);
  const a2 = 2 * gain - 1;
  for (const back of [false, true]) {
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let n = 0; n < x.length; n++) {
      const i = back ? x.length - 1 - n : n;
      const v = x[i]!;
      const y = gain * v + b1 * x1 + gain * x2 - b1 * y1 - a2 * y2;
      x2 = x1; x1 = v; y2 = y1; y1 = y;
      x[i] = y;
    }
  }
}

/** Needs a recording `findHum` found hum in, so at least two seconds long. */
export function removeHum(audio: Audio, sampleRate: number, hum: Hum): Audio {
  // A notch takes a second to settle. Whole periods of the hum put before the
  // start and after the end let it settle there, with the hum running on. Of
  // the counts near a second, the one closest to a whole number of samples.
  const period = sampleRate / hum.hz;
  let pad = 0;
  let off = 1;
  for (let n = Math.ceil(hum.hz); n <= Math.ceil(hum.hz * 1.5); n++) {
    const miss = Math.abs(n * period - Math.round(n * period));
    if (miss < off) [pad, off] = [Math.round(n * period), miss];
  }
  return audio.map((ch) => {
    const x = new Float32Array(ch.length + 2 * pad);
    x.set(ch.subarray(0, pad));
    x.set(ch, pad);
    x.set(ch.subarray(ch.length - pad), pad + ch.length);
    for (const h of hum.harmonics) if (hum.hz * h < sampleRate / 2 - NOTCH_WIDTH_HZ) notch(x, sampleRate, hum.hz * h);
    return x.slice(pad, pad + ch.length);
  });
}

/* ----------------------------------------------------------------- echo */

/** How many earlier frames the echo is predicted from, and the gap that
 *  keeps the voice itself out of the prediction. Frames are about 11 ms. */
const WPE_TAPS = 16;
const WPE_DELAY = 3;
const WPE_ROUNDS = 3;
/** A room is taken to stay the same this long; then it is measured again. */
const WPE_BLOCK_S = 16;
const WPE_OVERLAP_S = 1;
/** Under this there are too few frames to tell a room from a voice. */
export const ECHO_MIN_S = 1;

/** Solve `a·g = b` in place for a Hermitian positive definite `a` (n×n, row by
 *  row, real and imaginary parts apart), by Cholesky. The answer is in `b`. */
function solve(aRe: Float64Array, aIm: Float64Array, bRe: Float64Array, bIm: Float64Array, n: number): void {
  for (let j = 0; j < n; j++) {
    let d = aRe[j * n + j]!;
    for (let k = 0; k < j; k++) d -= aRe[j * n + k]! ** 2 + aIm[j * n + k]! ** 2;
    const l = Math.sqrt(Math.max(d, 1e-30));
    aRe[j * n + j] = l;
    for (let i = j + 1; i < n; i++) {
      let re = aRe[i * n + j]!;
      let im = aIm[i * n + j]!;
      for (let k = 0; k < j; k++) {
        const pr = aRe[i * n + k]!, pi = aIm[i * n + k]!, qr = aRe[j * n + k]!, qi = aIm[j * n + k]!;
        re -= pr * qr + pi * qi;
        im -= pi * qr - pr * qi;
      }
      aRe[i * n + j] = re / l;
      aIm[i * n + j] = im / l;
    }
  }
  for (let i = 0; i < n; i++) {
    let re = bRe[i]!, im = bIm[i]!;
    for (let k = 0; k < i; k++) {
      const lr = aRe[i * n + k]!, li = aIm[i * n + k]!;
      re -= lr * bRe[k]! - li * bIm[k]!;
      im -= lr * bIm[k]! + li * bRe[k]!;
    }
    bRe[i] = re / aRe[i * n + i]!;
    bIm[i] = im / aRe[i * n + i]!;
  }
  for (let i = n - 1; i >= 0; i--) {
    let re = bRe[i]!, im = bIm[i]!;
    for (let k = i + 1; k < n; k++) {
      const lr = aRe[k * n + i]!, li = aIm[k * n + i]!;
      re -= lr * bRe[k]! + li * bIm[k]!;
      im -= lr * bIm[k]! - li * bRe[k]!;
    }
    bRe[i] = re / aRe[i * n + i]!;
    bIm[i] = im / aRe[i * n + i]!;
  }
}

/** Take the late echo out of one band, in place. `re`/`im` are its frames. */
function dereverbBand(re: Float64Array, im: Float64Array): void {
  const frames = re.length;
  const K = WPE_TAPS;
  let mean = 0;
  for (let t = 0; t < frames; t++) mean += re[t]! ** 2 + im[t]! ** 2;
  mean /= frames;
  if (mean < 1e-10) return;
  const outRe = re.slice();
  const outIm = im.slice();
  const aRe = new Float64Array(K * K);
  const aIm = new Float64Array(K * K);
  const bRe = new Float64Array(K);
  const bIm = new Float64Array(K);
  for (let round = 0; round < WPE_ROUNDS; round++) {
    aRe.fill(0); aIm.fill(0); bRe.fill(0); bIm.fill(0);
    for (let t = WPE_DELAY; t < frames; t++) {
      let power = 0;
      for (let d = -1; d <= 1; d++) {
        const k = Math.min(frames - 1, t + d);
        power += outRe[k]! ** 2 + outIm[k]! ** 2;
      }
      const w = 1 / Math.max(power / 3, 1e-5 * mean);
      const taps = Math.min(K, t - WPE_DELAY + 1);
      for (let i = 0; i < taps; i++) {
        // conj(past_i) · past_j and conj(past_i) · now, weighted.
        const pr = re[t - WPE_DELAY - i]! * w;
        const pi = -im[t - WPE_DELAY - i]! * w;
        for (let j = 0; j <= i; j++) {
          const qr = re[t - WPE_DELAY - j]!, qi = im[t - WPE_DELAY - j]!;
          aRe[i * K + j]! += pr * qr - pi * qi;
          aIm[i * K + j]! += pr * qi + pi * qr;
        }
        bRe[i]! += pr * re[t]! - pi * im[t]!;
        bIm[i]! += pr * im[t]! + pi * re[t]!;
      }
    }
    let trace = 0;
    for (let i = 0; i < K; i++) trace += aRe[i * K + i]!;
    for (let i = 0; i < K; i++) aRe[i * K + i]! += (1e-6 * trace) / K + 1e-12;
    solve(aRe, aIm, bRe, bIm, K);
    for (let t = 0; t < frames; t++) {
      let sr = re[t]!, si = im[t]!;
      const taps = Math.min(K, t - WPE_DELAY + 1);
      for (let i = 0; i < taps; i++) {
        const pr = re[t - WPE_DELAY - i]!, pi = im[t - WPE_DELAY - i]!;
        sr -= pr * bRe[i]! - pi * bIm[i]!;
        si -= pr * bIm[i]! + pi * bRe[i]!;
      }
      outRe[t] = sr;
      outIm[t] = si;
    }
  }
  re.set(outRe);
  im.set(outIm);
}

function dereverbBlock(x: Float32Array, sampleRate: number): Float32Array {
  const size = pow2(0.04 * sampleRate);
  const hop = size >> 2;
  const bins = (size >> 1) + 1;
  // Padded by a window at each end, so every sample is under four of them.
  const frames = Math.ceil((x.length + size) / hop) + 1;
  const win = Float64Array.from({ length: size }, (_, i) => Math.sqrt(0.5 - 0.5 * Math.cos((2 * Math.PI * i) / size)));
  const specRe = Array.from({ length: bins }, () => new Float64Array(frames));
  const specIm = Array.from({ length: bins }, () => new Float64Array(frames));
  const re = new Float64Array(size);
  const im = new Float64Array(size);
  for (let t = 0; t < frames; t++) {
    const at = t * hop - size;
    for (let i = 0; i < size; i++) re[i] = (x[at + i] ?? 0) * win[i]!;
    im.fill(0);
    fft(re, im, false);
    for (let k = 0; k < bins; k++) {
      specRe[k]![t] = re[k]!;
      specIm[k]![t] = im[k]!;
    }
  }
  for (let k = 0; k < bins; k++) dereverbBand(specRe[k]!, specIm[k]!);
  const out = new Float32Array(x.length);
  for (let t = 0; t < frames; t++) {
    for (let k = 0; k < bins; k++) {
      re[k] = specRe[k]![t]!;
      im[k] = specIm[k]![t]!;
      if (k > 0 && k < size >> 1) {
        re[size - k] = re[k]!;
        im[size - k] = -im[k]!;
      }
    }
    fft(re, im, true);
    const at = t * hop - size;
    // Four overlapping Hann windows add up to two.
    for (let i = Math.max(0, -at); i < size && at + i < out.length; i++) out[at + i]! += (re[i]! * win[i]!) / 2;
  }
  return out;
}

/** Turn down the echo of the room behind a voice. Length and level stay. A
 *  recording under `ECHO_MIN_S` comes back as it is. */
export function reduceEcho(audio: Audio, sampleRate: number, progress?: (fraction: number) => void): Audio {
  const n = frameCount(audio);
  if (n < ECHO_MIN_S * sampleRate) return audio;
  const block = Math.round(WPE_BLOCK_S * sampleRate);
  const overlap = Math.round(WPE_OVERLAP_S * sampleRate);
  const step = block - overlap;
  const blocks = Math.max(1, Math.ceil((n - overlap) / step));
  return audio.map((ch, c) => {
    const out = new Float32Array(n);
    for (let b = 0; b < blocks; b++) {
      const at = b * step;
      const end = b === blocks - 1 ? n : Math.min(n, at + block);
      const done = dereverbBlock(ch.subarray(at, end), sampleRate);
      for (let i = 0; i < done.length; i++) {
        const fadeIn = b > 0 && i < overlap ? i / overlap : 1;
        const fadeOut = b < blocks - 1 && i >= step ? 1 - (i - step) / overlap : 1;
        out[at + i]! += done[i]! * fadeIn * fadeOut;
      }
      progress?.((c + (b + 1) / blocks) / audio.length);
    }
    return out;
  });
}

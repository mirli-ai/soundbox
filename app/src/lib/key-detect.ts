/**
 * The key of a track, worked out in the browser from its audio.
 *
 * Sounds carry no key (lib/api.ts `Sound`), so the booth listens for it when
 * you pick a track to sing along with: a pitch-class profile (chroma) of the
 * whole mix, matched against the Krumhansl-Kessler major and minor key
 * profiles, the standard template method (Krumhansl 1990, "Cognitive
 * Foundations of Musical Pitch"; the matching is Temperley's
 * Krumhansl-Schmuckler algorithm). It is right on most pop and wrong now and
 * then between a key and its relative minor or fifth, so the result carries
 * a confidence and the runner-up.
 */

import { getText } from "@/i18n/app";
import { singingText } from "@/i18n/en/app/singing";
import { fmt } from "@/i18n/format";
import { KEY_NAMES as NOTE_NAMES } from "@/lib/pitch";

export type Mode = "major" | "minor";
export interface SongKey {
  /** Pitch class of the tonic, 0 = C. */
  tonic: number;
  mode: Mode;
  /** Pearson correlation with the winning profile, -1..1. */
  score: number;
  /** How far ahead of the next-best key, 0..1-ish; under ~0.05 is a coin toss. */
  margin: number;
  name: string;
}

// Krumhansl-Kessler probe-tone profiles, C major and C minor.
const MAJOR = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const MINOR = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];

/** Semitones above the tonic that belong to the scale. Natural minor. */
export const SCALE_STEPS: Record<Mode, number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
};

export function inScale(midi: number, key: Pick<SongKey, "tonic" | "mode">): boolean {
  return SCALE_STEPS[key.mode].includes((((midi - key.tonic) % 12) + 12) % 12);
}

/** In English, as the music models take it. */
export function keyName(tonic: number, mode: Mode): string {
  return `${NOTE_NAMES[tonic]} ${mode}`;
}

/** `keyName` to show, in the app's language. */
export function keyLabel(tonic: number, mode: Mode): string {
  return fmt(getText(singingText).keys.named[mode], { note: NOTE_NAMES[tonic]! });
}

const cache = new Map<string, Promise<SongKey | null>>();

/** The key of the audio at `url`, or null if it could not be read. Cached per URL. */
export function detectKey(url: string): Promise<SongKey | null> {
  let hit = cache.get(url);
  if (!hit) {
    hit = run(url).catch(() => null);
    cache.set(url, hit);
  }
  return hit;
}

async function run(url: string): Promise<SongKey | null> {
  const res = await fetch(url);
  if (!res.ok) return null;
  const buf = await res.arrayBuffer();
  const ctx = new OfflineAudioContext(1, 1, 44100);
  const audio = await ctx.decodeAudioData(buf);
  return keyFromSamples(mixdown(audio), audio.sampleRate);
}

function mixdown(audio: AudioBuffer): Float32Array {
  const n = audio.length;
  const out = new Float32Array(n);
  for (let c = 0; c < audio.numberOfChannels; c++) {
    const ch = audio.getChannelData(c);
    for (let i = 0; i < n; i++) out[i]! += ch[i]! / audio.numberOfChannels;
  }
  return out;
}

/** Chroma of up to four minutes, matched against all 24 keys. Exported for tests. */
export function keyFromSamples(x: Float32Array, sr: number): SongKey | null {
  const N = 8192;
  const hop = N;
  const limit = Math.min(x.length, sr * 240);
  const chroma = new Float64Array(12);
  const re = new Float64Array(N);
  const im = new Float64Array(N);
  const win = new Float64Array(N);
  const mag = new Float64Array(N / 2);
  for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (N - 1));
  // Which semitone (MIDI number) each FFT bin's fundamental falls in, C2 to C6.
  // Bins are averaged per semitone before they count: a high semitone spans
  // many more bins than a low one, and summing them would hand the top of
  // the range (A, A#, B) a head start from noise alone.
  const semi = new Int16Array(N / 2).fill(-1);
  const per = new Float64Array(128);
  for (let k = 1; k < N / 2; k++) {
    const f = (k * sr) / N;
    if (f < 65 || f > 1050) continue;
    semi[k] = Math.round(69 + 12 * Math.log2(f / 440));
    per[semi[k]!]! += 1;
  }
  const acc = new Float64Array(128);
  let frames = 0;
  for (let start = 0; start + N <= limit; start += hop) {
    let energy = 0;
    for (let i = 0; i < N; i++) {
      const s = x[start + i]! * win[i]!;
      re[i] = s;
      im[i] = 0;
      energy += s * s;
    }
    if (energy < 1e-4) continue; // silence teaches nothing
    fft(re, im);
    for (let k = 1; k < N / 2; k++) mag[k] = Math.hypot(re[k]!, im[k]!);
    // Harmonic summation: a note's salience is its own bin plus its
    // overtones (2f, 3f, 4f, 5f, decaying). Counting raw bins instead credits
    // every note's third harmonic to the fifth above it, which pulls the
    // answer a fifth sharp.
    acc.fill(0);
    for (let k = 1; k < N / 2; k++) {
      const m = semi[k]!;
      if (m < 0) continue;
      let sal = 0;
      for (let h = 1, w = 1; h <= 5 && h * k < N / 2; h++, w *= 0.8) sal += w * mag[h * k]!;
      acc[m]! += sal;
    }
    for (let m = 0; m < 128; m++) if (per[m]) chroma[m % 12]! += Math.log1p(acc[m]! / per[m]!);
    frames++;
  }
  if (frames < 8) return null;

  const scores: { tonic: number; mode: Mode; r: number }[] = [];
  for (const mode of ["major", "minor"] as const) {
    const prof = mode === "major" ? MAJOR : MINOR;
    for (let tonic = 0; tonic < 12; tonic++) {
      const rotated = Array.from({ length: 12 }, (_, i) => prof[(i - tonic + 12) % 12]!);
      scores.push({ tonic, mode, r: pearson(Array.from(chroma), rotated) });
    }
  }
  scores.sort((a, b) => b.r - a.r);
  const best = scores[0]!;
  return {
    tonic: best.tonic,
    mode: best.mode,
    score: best.r,
    margin: best.r - scores[1]!.r,
    name: keyName(best.tonic, best.mode),
  };
}

function pearson(a: number[], b: number[]): number {
  const n = a.length;
  const ma = a.reduce((s, v) => s + v, 0) / n;
  const mb = b.reduce((s, v) => s + v, 0) / n;
  let num = 0;
  let da = 0;
  let db = 0;
  for (let i = 0; i < n; i++) {
    num += (a[i]! - ma) * (b[i]! - mb);
    da += (a[i]! - ma) ** 2;
    db += (b[i]! - mb) ** 2;
  }
  return da && db ? num / Math.sqrt(da * db) : 0;
}

/** In-place radix-2 FFT. */
function fft(re: Float64Array, im: Float64Array) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j]!, re[i]!];
      [im[i], im[j]] = [im[j]!, im[i]!];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const wr = Math.cos(ang);
    const wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1;
      let ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const a = i + k;
        const b = a + len / 2;
        const tr = re[b]! * cr - im[b]! * ci;
        const ti = re[b]! * ci + im[b]! * cr;
        re[b] = re[a]! - tr;
        im[b] = im[a]! - ti;
        re[a] = re[a]! + tr;
        im[a] = im[a]! + ti;
        const ncr = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = ncr;
      }
    }
  }
}

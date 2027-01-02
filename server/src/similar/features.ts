/**
 * What a sound is like, as numbers to compare: its timbre, how it starts and
 * dies away, how long it is, and whether it has a pitch or a pulse.
 *
 * The descriptors are the kind Freesound's "similar sounds" began with: 13 mel
 * cepstrum coefficients, spectral shape and envelope shape, each summarised
 * over the sound (https://essentia.upf.edu/freesound_extractor.html). They need
 * no model and no download. Level is left out on purpose: a quieter copy of a
 * sound is the same sound.
 *
 * Raise FEATURE_VERSION when a number here changes meaning; every sound is then
 * measured again.
 */

import { type Audio, fft, mixToMono } from "../audio/dsp.js";

export const FEATURE_VERSION = 1;

/** Further apart than this is not alike. Of any two of the reference sounds
 *  below, 7% are closer. */
export const MAX_DISTANCE = 5;

/** The rest of a long sound says little that its start has not. */
export const MAX_S = 30;
/** Quieter than this under the peak, at either end, is not part of the sound. */
export const TRIM_DB = -50;
const FRAME_S = 0.04;
const BANDS = 40;
const CEPSTRA = 13;
/** Bands stop here, so that a 22 kHz file compares with a 48 kHz one. */
const TOP_HZ = 10_000;
/** Quieter than this under the loudest band counts as nothing. */
const FLOOR_DB = 80;

const mel = (hz: number): number => 2595 * Math.log10(1 + hz / 700);
const hz = (m: number): number => 700 * (10 ** (m / 2595) - 1);

/** How much each group of numbers counts, per number in it. Ours: no source
 *  gives weights. On the reference sounds these do slightly better than equal
 *  ones: 10% of a sound's five nearest are of its own category, by chance 1.6%. */
const GROUPS: [name: string, size: number, weight: number][] = [
  ["timbre", CEPSTRA - 1, 1],
  ["timbre variation", CEPSTRA - 1, 0.5],
  ["spectrum", 6, 1],
  ["envelope", 6, 1],
  ["length", 1, 1.5],
  ["pulse", 1, 1],
];

const WEIGHTS: number[] = GROUPS.flatMap(([, size, weight]) => Array<number>(size).fill(weight));

/**
 * The mean and spread of each number over the 571 effects in the site's sound
 * library (site/public/sfx, 2027-01-02), which put them all on one scale. Fixed,
 * so that two sounds are as far apart in any library.
 */
const MEAN = [
  32.996, 0.788, 4.771, 0.191, 1.626, 1.099, 1.599, 0.73, 0.807, 0.664,
  0.452, -0.118, 15.552, 10.185, 6.89, 5.758, 5.156, 4.774, 4.404, 4.259,
  4.113, 3.989, 3.793, 3.689, 11.633, 3.115, 5.309, 1.502, -12.62, 3.187,
  -1.381, -2.247, 0.417, 16.419, 2.241, 2.004, 1.836, 0.205,
];
const SPREAD = [
  43.279, 21.001, 12.482, 9.326, 7.187, 6.525, 5.727, 5.327, 4.576, 4.022,
  3.996, 3.684, 8.428, 5.622, 3.456, 2.718, 2.328, 2.19, 2.069, 1.829,
  1.852, 1.766, 1.689, 1.658, 9.126, 2.397, 2.797, 0.872, 8.925, 1.847,
  3.013, 2.468, 0.123, 6.204, 1.824, 0.503, 1.467, 0.235,
];

/** A sound as a point: the distance between two is how unlike they are. Null
 *  for silence. */
export function soundVector(audio: Audio, sampleRate: number, totalS?: number): Float32Array | null {
  const values = measure(audio, sampleRate, totalS);
  if (!values) return null;
  return Float32Array.from(values, (v, i) => {
    const z = (v - MEAN[i]!) / SPREAD[i]!;
    // So that one odd number can't outweigh all the rest.
    return Math.max(-3, Math.min(3, z)) * Math.sqrt(WEIGHTS[i]!);
  });
}

/** The peak under which there is nothing to measure. */
export const AUDIBLE = 1e-4;
const peakOf = (ch: Float32Array): number => ch.reduce((peak, v) => Math.max(peak, Math.abs(v)), 0);

/**
 * The numbers as measured, or null for silence, which is like nothing.
 * `totalS` is the sound's length when `audio` is only its beginning.
 */
export function measure(audio: Audio, sampleRate: number, totalS?: number): number[] | null {
  // Channels that cancel out leave an empty mix of an audible sound.
  const whole = [mixToMono(audio), ...audio].find((ch) => peakOf(ch) >= AUDIBLE);
  if (!whole) return null;
  const peak = peakOf(whole);
  // Against its own peak, so a quiet copy is cut where a loud one is.
  const heard = (v: number): boolean => Math.abs(v) > peak * 10 ** (TRIM_DB / 20);
  const first = whole.findIndex(heard);
  const length = whole.findLastIndex(heard) + 1 - first;
  const fullLength = totalS ?? length / sampleRate;
  const mono = whole.subarray(first, first + Math.min(length, Math.round(MAX_S * sampleRate)));

  const size = 2 ** Math.round(Math.log2(FRAME_S * sampleRate));
  const hop = size >> 2;
  const bands = melBands(size, sampleRate);
  // Frames are centred on the sound, from its first sample: a window is silent
  // at its edges, and would lose a click that starts the file.
  const frames = Math.ceil(mono.length / hop);
  const window = Float64Array.from({ length: size }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / size));

  const power = new Float64Array(frames);
  const logMel: Float64Array[] = [];
  const shape: { centroid: number; spread: number; flatness: number }[] = [];
  const re = new Float64Array(size);
  const im = new Float64Array(size);
  let loudest = 0;
  for (let f = 0; f < frames; f++) {
    for (let i = 0; i < size; i++) {
      re[i] = (mono[f * hop + i - size / 2] ?? 0) * window[i]!;
      im[i] = 0;
    }
    fft(re, im, false);
    const energy = new Float64Array(BANDS);
    for (let b = 0; b < BANDS; b++) {
      const { first, gains } = bands[b]!;
      let sum = 0;
      for (let k = 0; k < gains.length; k++) {
        const bin = first + k;
        sum += gains[k]! * (re[bin]! * re[bin]! + im[bin]! * im[bin]!);
      }
      energy[b] = sum;
      power[f]! += sum;
      loudest = Math.max(loudest, sum);
    }
    logMel.push(energy);
  }
  if (loudest < 1e-10) return null;

  const floor = loudest * 10 ** (-FLOOR_DB / 10);
  const cepstra: Float64Array[] = [];
  for (let f = 0; f < frames; f++) {
    const energy = logMel[f]!;
    const db = energy.map((e) => 10 * Math.log10(Math.max(e, floor)));
    cepstra.push(dct(db));
    shape.push(spectralShape(energy, floor));
  }

  // Loud frames say what the sound is; its tail and its gaps say less.
  const weights = Float64Array.from(power, (p) => Math.sqrt(p));
  const stats = (get: (f: number) => number): [mean: number, deviation: number] => {
    let total = 0;
    let mean = 0;
    for (let f = 0; f < frames; f++) {
      total += weights[f]!;
      mean += weights[f]! * get(f);
    }
    mean /= total;
    let variance = 0;
    for (let f = 0; f < frames; f++) variance += weights[f]! * (get(f) - mean) ** 2;
    return [mean, Math.sqrt(variance / total)];
  };

  const means: number[] = [];
  const deviations: number[] = [];
  // From 1: the first coefficient is the level.
  for (let c = 1; c < CEPSTRA; c++) {
    const [mean, deviation] = stats((f) => cepstra[f]![c]!);
    means.push(mean);
    deviations.push(deviation);
  }
  const centroid = stats((f) => shape[f]!.centroid);
  const spread = stats((f) => shape[f]!.spread);
  const flatness = stats((f) => shape[f]!.flatness);
  const { envelope, pulse } = envelopeShape(mono, sampleRate);
  return [...means, ...deviations, ...centroid, ...spread, ...flatness, ...envelope, Math.log2(Math.max(0.02, fullLength)), pulse];
}

interface Band {
  first: number;
  gains: number[];
}

/** Triangles evenly spaced in mels from 40 Hz. */
function melBands(size: number, sampleRate: number): Band[] {
  const low = mel(40);
  const step = (mel(TOP_HZ) - low) / (BANDS + 1);
  const bin = sampleRate / size;
  return Array.from({ length: BANDS }, (_, b) => {
    const [from, centre, to] = [0, 1, 2].map((k) => hz(low + (b + k) * step)) as [number, number, number];
    // At least the bin nearest the centre: low bands are narrower than one.
    const first = Math.min(Math.ceil(from / bin), Math.round(centre / bin));
    const last = Math.min(Math.max(Math.floor(to / bin), Math.round(centre / bin)), size / 2);
    const gains: number[] = [];
    for (let k = first; k <= last; k++) {
      const f = k * bin;
      gains.push(Math.max(f < centre ? (f - from) / (centre - from) : (to - f) / (to - centre), k === Math.round(centre / bin) ? 0.5 : 0));
    }
    return { first, gains };
  });
}

const COSINES = Array.from({ length: CEPSTRA }, (_, c) =>
  Float64Array.from({ length: BANDS }, (_, b) => Math.cos((Math.PI * c * (b + 0.5)) / BANDS) * Math.sqrt(2 / BANDS)),
);

function dct(db: Float64Array): Float64Array {
  return Float64Array.from(COSINES, (row) => {
    let sum = 0;
    for (let b = 0; b < BANDS; b++) sum += row[b]! * db[b]!;
    return sum;
  });
}

/** In bands, which are mels, so a step is about as big to the ear anywhere. */
function spectralShape(energy: Float64Array, floor: number): { centroid: number; spread: number; flatness: number } {
  let total = 0;
  let at = 0;
  let logs = 0;
  for (let b = 0; b < BANDS; b++) {
    const e = energy[b]! + floor;
    total += e;
    at += b * e;
    logs += Math.log(e);
  }
  const centroid = at / total;
  let variance = 0;
  for (let b = 0; b < BANDS; b++) variance += (b - centroid) ** 2 * (energy[b]! + floor);
  return {
    centroid,
    spread: Math.sqrt(variance / total),
    // 0 dB for noise, far below for a tone.
    flatness: 10 * Math.log10(Math.exp(logs / BANDS) / (total / BANDS)),
  };
}

/** How the level moves: the attack, where the energy sits, how peaky it is, how
 *  many times it starts again; and how steady its beat is. */
function envelopeShape(mono: Float32Array, sampleRate: number): { envelope: number[]; pulse: number } {
  const step = Math.max(1, Math.round(sampleRate / 200)); // 5 ms
  const level: number[] = [];
  for (let i = 0; i < mono.length; i += step) {
    let sum = 0;
    const end = Math.min(mono.length, i + step);
    for (let k = i; k < end; k++) sum += mono[k]! * mono[k]!;
    level.push(Math.sqrt(sum / (end - i)));
  }
  const n = level.length;
  let peak = 0;
  let total = 0;
  let at = 0;
  level.forEach((v, i) => {
    if (v > level[peak]!) peak = i;
    total += v;
    at += i * v;
  });
  const top = level[peak]! || 1e-9;
  const begin = level.findIndex((v) => v >= 0.1 * top);
  // Not the loudest step itself: rounding decides which that is in a steady tone.
  const up = level.findIndex((v) => v >= 0.9 * top);
  const attack = Math.max(1, up - begin) * 0.005;
  let decay = n - 1 - up;
  for (let i = up; i < n; i++) {
    if (level[i]! < 0.1 * top) {
      decay = i - up;
      break;
    }
  }
  const mean = total / n;
  let changes = 0;
  let starts = 0;
  let quiet = true;
  level.forEach((v, i) => {
    if (i) changes += Math.abs(v - level[i - 1]!);
    // A new start: up past 40% of the peak after falling under 15%.
    if (quiet && v > 0.4 * top) {
      starts++;
      quiet = false;
    } else if (v < 0.15 * top) quiet = true;
  });
  return {
    envelope: [
      Math.log2(attack),
      Math.log2(Math.max(1, decay) * 0.005),
      at / total / n,
      20 * Math.log10(top / mean),
      Math.log2(Math.max(1, starts)),
      Math.log2(1 + (changes / n / mean) * 10),
    ],
    pulse: beat(level, mean),
  };
}

/** How alike the envelope is to itself a beat later, 0 to 1. */
function beat(level: number[], mean: number): number {
  const n = Math.min(level.length, 2000);
  let zero = 0;
  for (let i = 0; i < n; i++) zero += (level[i]! - mean) ** 2;
  if (zero === 0) return 0;
  let best = 0;
  let fell = false;
  for (let lag = 10; lag < n / 2; lag++) {
    let sum = 0;
    for (let i = lag; i < n; i++) sum += (level[i]! - mean) * (level[i - lag]! - mean);
    const r = (sum / zero) * (n / (n - lag));
    // Only after it has first fallen: next to itself everything is alike.
    if (r < 0.1) fell = true;
    else if (fell) best = Math.max(best, r);
  }
  return Math.min(1, best);
}

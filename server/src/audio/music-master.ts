/**
 * Mastering for songs and studio mixes: a character and a loudness level.
 *
 * Built from the DSP the rest of the server already uses. The compressor is
 * the studio rack's (`rack.ts`), the limiter is the one audiobook mastering
 * uses (`master.ts`), and loudness is the
 * BS.1770-4 meter in `dsp.ts`.
 *
 *   rumble filter > tone > compressor > stereo width > gain + limiter
 *
 * The audio stays in time with the original, sample for sample and at the
 * same length, so the two can be switched mid-playback.
 *
 * Levels. AES TD1008 (2021) puts track-normalised music at -16 LUFS and the
 * loudest track of an album at -14, both with true peak at or under -1 dBTP:
 * those are `low` and `medium`. `high` (-11) is our own choice of a level
 * that is clearly louder while leaving some of the peaks.
 *
 * The tone, compression and width figures are ours too, tuned to be heard in
 * a before-and-after without changing the balance of the mix.
 */

import { type Audio, frameCount, highShelf, highpass, kWeight } from "./dsp.js";
import { limitTruePeak } from "./master.js";
import { FLOOR_DB, fromDb, integratedLufs } from "./meter.js";
import { renderChain } from "./rack.js";
import { ModelError } from "../errors.js";
import {
  MASTER_CHARACTERS,
  MASTER_LOUDNESS,
  type MasterCharacter,
  type MasterLoudness,
  type MasterSettings,
  type SoundMastering,
} from "../schemas.js";

interface Character {
  label: string;
  /** Low shelf: corner in Hz and gain in dB. */
  low: [hz: number, db: number];
  /** High shelf: corner in Hz and gain in dB. */
  high: [hz: number, db: number];
  compressor: { threshold: number; ratio: number; attack: number; release: number };
  /** Gain on the side signal above `WIDTH_FROM_HZ`. 1 leaves the image alone. */
  width: number;
}

const CHARACTERS: Record<MasterCharacter, Character> = {
  warm: {
    label: "Warm",
    low: [180, 2.5],
    high: [5000, -2.5],
    compressor: { threshold: -26, ratio: 2.5, attack: 0.03, release: 0.25 },
    width: 1.05,
  },
  balanced: {
    label: "Balanced",
    low: [90, 0.5],
    high: [10000, 0.5],
    compressor: { threshold: -24, ratio: 2, attack: 0.03, release: 0.2 },
    width: 1.1,
  },
  bright: {
    label: "Bright",
    low: [180, -1],
    high: [5000, 2.5],
    compressor: { threshold: -24, ratio: 2, attack: 0.02, release: 0.15 },
    width: 1.2,
  },
};

const LOUDNESS: Record<MasterLoudness, { label: string; lufs: number }> = {
  low: { label: "Low", lufs: -16 },
  medium: { label: "Medium", lufs: -14 },
  high: { label: "High", lufs: -11 },
};

/** The promise: no master goes over this. */
export const MASTER_CEILING_DBTP = -1;
/** Where the finished file's true peak has to sit. The gap covers what even
 *  a fine meter misses between its points, and the rounding to 24 bits. */
const PEAK_DBTP = -1.2;
/** Level the tone and compressor stages see, so a quiet and a hot mix are
 *  compressed alike. */
const WORKING_LUFS = -18;
const RUMBLE_HZ = 25;
/** Below this the sides are left as mixed: widened bass weakens in mono. */
const WIDTH_FROM_HZ = 200;
/** How close the level loop tries to land, in LU. */
const TOLERANCE_LU = 0.1;

/** The presets as the API lists them. */
export function masterPresets() {
  return {
    characters: MASTER_CHARACTERS.map((id) => ({ id, label: CHARACTERS[id].label })),
    loudness: MASTER_LOUDNESS.map((id) => ({
      id,
      label: LOUDNESS[id].label,
      target_lufs: LOUDNESS[id].lufs,
    })),
    ceiling_dbtp: MASTER_CEILING_DBTP,
  };
}

const gain = (audio: Audio, db: number): Audio => {
  const g = fromDb(db);
  return audio.map((ch) => ch.map((v) => v * g));
};

/** Low shelf, up to a constant gain: a high shelf turned the other way. The
 *  constant does not matter here because the level stage sets the level. */
const lowShelf = (audio: Audio, rate: number, hz: number, db: number): Audio =>
  highShelf(audio, rate, hz, -db);

/** Widen a stereo signal by lifting its sides above the bass. The mono sum
 *  is untouched. */
function widen(audio: Audio, rate: number, width: number): Audio {
  if (audio.length !== 2 || width === 1) return audio;
  const [l, r] = audio;
  const outL = new Float32Array(l.length);
  const outR = new Float32Array(r.length);
  const a = 1 - Math.exp((-2 * Math.PI * WIDTH_FROM_HZ) / rate);
  let bass = 0;
  for (let i = 0; i < l.length; i++) {
    const side = (l[i] - r[i]) / 2;
    bass += a * (side - bass);
    const extra = (width - 1) * (side - bass);
    outL[i] = l[i] + extra;
    outR[i] = r[i] - extra;
  }
  return [outL, outR];
}

/**
 * Loudness range in LU, per EBU Tech 3342 (https://tech.ebu.ch/docs/tech/tech3342.pdf):
 * short-term loudness over 3 s windows at 10 Hz, gated at -70 LUFS and then
 * 20 LU under the mean of what is left, from the 10th to the 95th percentile.
 * Null when the audio is shorter than one window or below the gate.
 */
export function loudnessRange(audio: Audio, sampleRate: number): number | null {
  const frames = frameCount(audio);
  const window = Math.round(3 * sampleRate);
  const hop = Math.round(0.1 * sampleRate);
  if (frames < window) return null;
  // Energy per hop, summed over channels; a window is 30 of them.
  const hops = new Float64Array(Math.floor(frames / hop));
  for (const ch of kWeight(audio, sampleRate)) {
    for (let h = 0; h < hops.length; h++) {
      let sum = 0;
      for (let i = h * hop; i < (h + 1) * hop; i++) sum += ch[i] * ch[i];
      hops[h] += sum;
    }
  }
  const levels: number[] = [];
  for (let h = 0; h + 30 <= hops.length; h++) {
    let sum = 0;
    for (let k = 0; k < 30; k++) sum += hops[h + k];
    const lufs = -0.691 + 10 * Math.log10(sum / (30 * hop));
    if (lufs >= -70) levels.push(lufs);
  }
  if (levels.length === 0) return null;
  const mean = 10 * Math.log10(levels.reduce((s, l) => s + 10 ** (l / 10), 0) / levels.length);
  const kept = levels.filter((l) => l >= mean - 20).sort((a, b) => a - b);
  const at = (p: number) => kept[Math.round((kept.length - 1) * p)];
  return at(0.95) - at(0.1);
}

/** Points between two samples, and samples either side, for `finePeakDb`. */
const FINE_STEPS = 8;
const FINE_HALF = 24;
const FINE_KERNELS = Array.from({ length: FINE_STEPS - 1 }, (_, p) => {
  const c = Float64Array.from({ length: 2 * FINE_HALF }, (_, k) => {
    const x = (p + 1) / FINE_STEPS - (k - FINE_HALF + 1);
    return (Math.sin(Math.PI * x) / (Math.PI * x)) * Math.cos((Math.PI * x) / (2 * FINE_HALF)) ** 2;
  });
  const sum = c.reduce((s, v) => s + v, 0);
  return c.map((v) => v / sum);
});

/**
 * True peak in dBTP at 8x with a long interpolator.
 *
 * The limiter's 4x, 12-tap meter reads up to half a dB low on dense, bright
 * material pushed hard, which is what a loud master is. It is fine to steer
 * by, not to promise a ceiling with.
 */
export function finePeakDb(audio: Audio): number {
  let peak = 0;
  for (const ch of audio) for (const v of ch) peak = Math.max(peak, Math.abs(v));
  // A point between two samples both 6 dB down does not beat the peak.
  const near = peak / 2;
  for (const ch of audio) {
    for (let i = 0; i + 1 < ch.length; i++) {
      if (Math.abs(ch[i]) < near && Math.abs(ch[i + 1]) < near) continue;
      const from = Math.max(0, FINE_HALF - 1 - i);
      const to = Math.min(2 * FINE_HALF, ch.length - i + FINE_HALF - 1);
      for (const c of FINE_KERNELS) {
        let acc = 0;
        for (let k = from; k < to; k++) acc += c[k] * ch[i + k - FINE_HALF + 1];
        const v = Math.abs(acc);
        if (v > peak) peak = v;
      }
    }
  }
  return peak > 0 ? 20 * Math.log10(peak) : FLOOR_DB;
}

const round1 = (v: number) => Math.round(v * 10) / 10;

/**
 * Master one mix. Throws when there is nothing to measure: silence, or a clip
 * shorter than the 0.4 s a loudness reading needs.
 */
export function masterMusic(
  input: Audio,
  sampleRate: number,
  { character, loudness }: MasterSettings,
): { audio: Audio; mastering: SoundMastering } {
  const source = integratedLufs(input, sampleRate);
  if (source <= FLOOR_DB) {
    throw new ModelError("This sound is silent or too short to master.");
  }
  const c = CHARACTERS[character];
  const target = LOUDNESS[loudness].lufs;

  let a = gain(input, WORKING_LUFS - source);
  a = highpass(a, sampleRate, RUMBLE_HZ);
  a = lowShelf(a, sampleRate, ...c.low);
  a = highShelf(a, sampleRate, ...c.high);
  a = renderChain(a, sampleRate, [
    { id: "glue", kind: "compressor", bypassed: false, params: c.compressor },
  ]);
  a = widen(a, sampleRate, c.width);

  // Limiting takes some loudness back off, so push and measure until it lands,
  // lowering the limiter's aim by whatever the fine meter finds over it. Very
  // peaky material stops short instead of being driven flat.
  const first = target - integratedLufs(a, sampleRate);
  let push = first;
  let aim = PEAK_DBTP;
  let out = a;
  let lufs = target;
  let peak = PEAK_DBTP;
  for (let pass = 0; pass < 6; pass++) {
    out = limitTruePeak(gain(a, push), sampleRate, aim);
    lufs = integratedLufs(out, sampleRate);
    peak = finePeakDb(out);
    const miss = target - lufs;
    const over = Math.max(0, peak - PEAK_DBTP);
    if (over === 0 && (Math.abs(miss) <= TOLERANCE_LU || push >= first + 12)) break;
    aim -= over;
    push = Math.min(push + miss, first + 12);
  }
  // Whatever the last pass left, the ceiling is the one promise kept.
  if (peak > PEAK_DBTP) {
    const trim = PEAK_DBTP - peak;
    out = gain(out, trim);
    lufs += trim;
    peak += trim;
  }

  const lra = loudnessRange(out, sampleRate);
  return {
    audio: out,
    mastering: {
      character,
      loudness,
      target_lufs: target,
      lufs: round1(lufs),
      true_peak_db: round1(peak),
      loudness_range: lra === null ? null : round1(lra),
      source_lufs: round1(source),
    },
  };
}

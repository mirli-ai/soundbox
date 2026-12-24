/**
 * De-clip and de-click against a known clean signal: the repair has to land
 * nearer the original than the damage did, and has to leave sound that only
 * looks like damage (a drum, a door, a square wave) alone.
 */

import { describe, expect, it } from "vitest";

import { type Audio, truePeak } from "../src/audio/dsp.js";
import { analyseAudio } from "../src/audio/qa.js";
import { removeClicks, repairAudio } from "../src/audio/repair.js";

const SR = 44100;

function prng(seed: number): () => number {
  let s = seed;
  return () => {
    s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
}

const make = (seconds: number, f: (t: number, n: number) => number): Float32Array =>
  Float32Array.from({ length: Math.round(seconds * SR) }, (_, n) => f(n / SR, n));

const peakTo = (x: Float32Array, peak: number): Float32Array => {
  const top = x.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  return x.map((v) => (v * peak) / top);
};

const sine = (hz: number, t: number): number => Math.sin(2 * Math.PI * hz * t);

/** Pitched pulses through three resonances: the shape of a sung vowel. */
function vowel(seconds: number): Float32Array {
  const rnd = prng(7);
  let y = make(seconds, (t, n) => (n % Math.round(SR / (120 + 6 * sine(5, t))) === 0 ? 1 : 0) + (rnd() - 0.5) * 0.01);
  for (const [hz, width] of [[700, 90], [1200, 110], [2600, 160]] as const) {
    const r = Math.exp((-Math.PI * width) / SR);
    const c = 2 * r * Math.cos((2 * Math.PI * hz) / SR);
    let y1 = 0;
    let y2 = 0;
    y = y.map((v) => {
      const out = v + c * y1 - r * r * y2;
      y2 = y1;
      y1 = out;
      return out;
    });
  }
  return peakTo(y, 0.9);
}

/** Noise that rolls off above a few kilohertz, as a drum skin or a door does. */
function softNoise(seed: number): () => number {
  const rnd = prng(seed);
  let a = 0;
  let b = 0;
  return () => {
    a += 0.35 * (rnd() * 2 - 1 - a);
    b += 0.35 * (a - b);
    return b * 2.5;
  };
}

/** Kick, snare and hat over two bars, each with a sharp attack. */
function drums(): Float32Array {
  const noise = softNoise(3);
  return peakTo(
    make(2, (t) => {
      const beat = t % 0.5;
      const off = (t + 0.25) % 0.5;
      const hat = t % 0.125;
      return (
        Math.exp(-beat * 18) * Math.cos(2 * Math.PI * (55 * beat + 6 * (1 - Math.exp(-beat * 40)))) +
        0.6 * Math.exp(-off * 30) * noise() +
        0.25 * Math.exp(-hat * 120) * noise()
      );
    }),
    0.9,
  );
}

/** Silence, then a slam: a hard broadband attack and a low, ringing body. */
function slam(): Float32Array {
  const noise = softNoise(11);
  return peakTo(
    make(1, (t) => {
      const s = t - 0.3;
      const room = noise() * 0.001;
      if (s < 0) return room;
      return room + Math.exp(-s * 90) * noise() + 0.8 * Math.exp(-s * 9) * Math.cos(2 * Math.PI * 85 * s);
    }),
    0.95,
  );
}

const chord = (): Float32Array =>
  peakTo(
    make(1.5, (t) => sine(220, t) + 0.6 * sine(277.2, t) + 0.5 * sine(329.6, t) + 0.2 * sine(1318, t)),
    0.9,
  );

const CLEAN: Record<string, () => Float32Array> = { vowel: () => vowel(1.5), drums, slam, chord };

/** Signal to error in dB, after matching levels: a repair may turn the sound down. */
function closeness(clean: Float32Array, x: Float32Array): number {
  let xy = 0;
  let xx = 0;
  let cc = 0;
  for (let n = 0; n < clean.length; n++) {
    xy += clean[n]! * x[n]!;
    xx += x[n]! * x[n]!;
    cc += clean[n]! * clean[n]!;
  }
  const gain = xy / xx;
  let err = 1e-12;
  for (let n = 0; n < clean.length; n++) err += (clean[n]! - gain * x[n]!) ** 2;
  return 10 * Math.log10(cc / err);
}

const clipAt = (x: Float32Array, level: number): Float32Array => x.map((v) => Math.max(-level, Math.min(level, v)));
const db = (v: number): number => 20 * Math.log10(v);

/** One-to-three-sample spikes, well apart. */
function addClicks(x: Float32Array, count: number, size: number): { audio: Float32Array; at: number[] } {
  const rnd = prng(5);
  const audio = Float32Array.from(x);
  const at: number[] = [];
  const step = Math.floor(x.length / (count + 1));
  for (let k = 1; k <= count; k++) {
    const n = k * step + Math.floor(rnd() * 500);
    const sign = audio[n]! > 0 ? -1 : 1;
    for (let j = 0; j <= k % 3; j++) audio[n + j]! += sign * size * (j % 2 ? -0.5 : 1);
    at.push(n);
  }
  return { audio, at };
}

/** Least improvement expected, in dB. Noise on top of a hit hides its shape. */
const GAIN: Record<string, number> = { vowel: 1.5, chord: 1.5, slam: 1, drums: 0.4 };

describe("declip", () => {
  for (const [name, make] of Object.entries(CLEAN)) {
    for (const level of [0.7, 0.5]) {
      it(`brings ${name} clipped at ${level} closer to the original and passes the check`, () => {
        const clean = make();
        // Clipped, then turned up to full scale, as a hot render arrives.
        const damaged = clipAt(clean, level).map((v) => v / level);
        const before = analyseAudio([damaged], SR);
        expect(before.flat_tops).toBeGreaterThan(0);

        const { audio, peaks } = repairAudio([damaged], SR, "declip");
        const after = analyseAudio(audio, SR);
        expect(peaks).toBeGreaterThan(0);
        expect(after.flat_tops).toBe(0);
        expect(after.overs).toBe(0);
        expect(db(truePeak(audio))).toBeLessThanOrEqual(-1);
        expect(closeness(clean, audio[0]!)).toBeGreaterThan(closeness(clean, damaged) + GAIN[name]!);
      });
    }
  }

  it("clears samples over full scale along with the flat tops", () => {
    const hot = clipAt(chord(), 0.6).map((v) => v * 2);
    expect(analyseAudio([hot], SR).overs).toBeGreaterThan(0);
    const { audio } = repairAudio([hot], SR, "declip");
    expect(analyseAudio(audio, SR)).toMatchObject({ overs: 0, flat_tops: 0 });
    expect(db(truePeak(audio))).toBeLessThanOrEqual(-1);
  });

  it("moves only the clipped samples, bar one gain change", () => {
    const damaged = clipAt(vowel(0.5), 0.5);
    const { audio } = repairAudio([damaged], SR, "declip");
    const n = damaged.findIndex((v) => Math.abs(v) > 0.1);
    const gain = audio[0]![n]! / damaged[n]!;
    for (let i = 0; i < damaged.length; i++) {
      if (Math.abs(damaged[i]!) < 0.499) expect(Math.abs(audio[0]![i]! - gain * damaged[i]!)).toBeLessThan(1e-5);
    }
  });

  it("repairs each channel on its own", () => {
    const quiet = make(1.5, (t) => 0.2 * sine(300, t));
    const { audio } = repairAudio([clipAt(chord(), 0.5), quiet], SR, "declip");
    expect(closeness(quiet, audio[1]!)).toBeGreaterThan(80);
  });

  it("leaves a square wave square", () => {
    const square = make(1, (t) => (sine(220, t) >= 0 ? 0.5 : -0.5));
    const result = repairAudio([square], SR, "repair");
    // The first and last half cycles have only one edge to judge by.
    expect(result.peaks).toBeLessThanOrEqual(2);
    expect(closeness(square, result.audio[0]!)).toBeGreaterThan(20);
  });
});

describe("declick", () => {
  for (const name of ["vowel", "chord", "drums"]) {
    it(`takes planted clicks out of ${name}`, () => {
      const clean = CLEAN[name]!().map((v) => v * 0.6);
      const { audio: damaged } = addClicks(clean, 6, 0.9);
      const { audio, clicks } = repairAudio([damaged], SR, "declick");
      expect(clicks).toBeGreaterThanOrEqual(4);
      expect(closeness(clean, audio[0]!)).toBeGreaterThan(closeness(clean, damaged) + 6);
      expect(db(truePeak(audio))).toBeLessThanOrEqual(-1);
    });
  }

  it("brings the check's click count to zero", () => {
    const { audio: damaged } = addClicks(chord().map((v) => v * 0.6), 6, 1.4);
    expect(analyseAudio([damaged], SR).clicks).toBeGreaterThan(4);
    const { audio } = repairAudio([damaged], SR, "repair");
    expect(analyseAudio(audio, SR)).toMatchObject({ clicks: 0, overs: 0, flat_tops: 0 });
  });

  it("smooths a bad join", () => {
    const joined = make(1, (t) => 0.5 * Math.sin(2 * Math.PI * 200 * t + (t < 0.5 ? 0 : Math.PI / 2)));
    const jump = (x: Float32Array): number => {
      let top = 0;
      for (let n = 1; n < x.length; n++) top = Math.max(top, Math.abs(x[n]! - x[n - 1]!));
      return top;
    };
    const { audio, clicks } = removeClicks([joined], SR);
    expect(clicks).toBeGreaterThan(0);
    expect(jump(audio[0]!)).toBeLessThan(jump(joined) / 3);
  });
});

describe("sound that is not damaged", () => {
  for (const [name, make] of Object.entries(CLEAN)) {
    it(`leaves ${name} exactly as it was`, () => {
      const clean = make();
      const { audio, peaks, clicks } = repairAudio([clean], SR, "repair");
      expect({ peaks, clicks }).toEqual({ peaks: 0, clicks: 0 });
      expect(audio[0]).toBe(clean);
    });
  }

  it("copes with silence and with next to nothing", () => {
    for (const n of [0, 1, 2, 50, 5000]) {
      expect(repairAudio([new Float32Array(n)], SR, "repair")).toMatchObject({ peaks: 0, clicks: 0 });
      const flat: Audio = [new Float32Array(n).fill(0.9)];
      for (const v of repairAudio(flat, SR, "repair").audio[0]!) expect(Number.isFinite(v)).toBe(true);
    }
  });
});

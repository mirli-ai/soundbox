/**
 * Seamless loops, measured the way they are heard: each one is played three
 * times end to end, and the seams are checked for clicks and level.
 */

import { describe, expect, it } from "vitest";

import { type Audio, frameCount, integratedLoudness } from "../src/audio/dsp.js";
import { checkSeam, loopRenderSeconds, makeLoop, repeatLoop, seamWarnings, loopCandidates } from "../src/audio/loop.js";
import { analyseAudio } from "../src/audio/qa.js";

const SR = 44100;

/** Repeatable noise in -1..1. */
function noise(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 31 - 1;
  };
}

/** Rain: a filtered hiss with drops of random size landing in it. */
function rain(seconds: number, seed = 1, channels = 1): Audio {
  return Array.from({ length: channels }, (_, c) => {
    const next = noise(seed + c * 77);
    const out = new Float32Array(seconds * SR);
    let low = 0;
    let drop = 0;
    for (let i = 0; i < out.length; i++) {
      low += 0.35 * (next() - low);
      if (next() > 0.9992) drop = 0.2 + 0.2 * Math.abs(next());
      drop *= 0.995;
      out[i] = 0.12 * low + drop * next() * 0.5;
    }
    return out;
  });
}

/** Mains hum: 50 Hz and harmonics, at a frequency no loop length divides. */
function hum(seconds: number, base = 50.37): Audio {
  return [
    Float32Array.from({ length: seconds * SR }, (_, i) => {
      const t = (2 * Math.PI * base * i) / SR;
      return 0.2 * Math.sin(t) + 0.1 * Math.sin(2 * t + 1) + 0.05 * Math.sin(3 * t + 2);
    }),
  ];
}

/** The same audio getting `db` louder (or quieter) from start to end. */
function drifting(audio: Audio, db: number): Audio {
  const n = frameCount(audio);
  return audio.map((ch) => ch.map((v, i) => v * 10 ** ((db * (i / n - 0.5)) / 20)));
}

const thrice = (audio: Audio): Audio =>
  audio.map((ch) => {
    const out = new Float32Array(ch.length * 3);
    for (let k = 0; k < 3; k++) out.set(ch, k * ch.length);
    return out;
  });

/** Loudness either side of each seam of the tripled file, and the largest
 *  sample step at a seam against the largest anywhere in one pass. */
function measure(loop: Audio) {
  const n = frameCount(loop);
  const played = thrice(loop);
  const half = SR / 2;
  const jumps = [n, 2 * n].map(
    (at) =>
      integratedLoudness(played.map((ch) => ch.slice(at, at + half)), SR) -
      integratedLoudness(played.map((ch) => ch.slice(at - half, at)), SR),
  );
  let seam = 0;
  let inside = 0;
  for (const ch of played) {
    for (let i = 1; i < 3 * n; i++) {
      const step = Math.abs(ch[i]! - ch[i - 1]!);
      if (i % n === 0) seam = Math.max(seam, step);
      else inside = Math.max(inside, step);
    }
  }
  return { jumps, seam, inside, clicks: analyseAudio(played, SR).clicks };
}

const takes: [string, () => Audio][] = [
  ["rain", () => rain(11)],
  ["stereo rain", () => rain(11, 5, 2)],
  ["a hum", () => hum(11)],
  ["rain that gets 6 dB louder", () => drifting(rain(11, 3), 6)],
  ["rain that gets 6 dB quieter", () => drifting(rain(11, 4), -6)],
  ["a hum that gets 6 dB louder", () => drifting(hum(11), 6)],
];

describe("makeLoop, played three times end to end", () => {
  it.each(takes)("%s: no click, and the level holds across the seam", (_name, take) => {
    const { audio, seam } = makeLoop(take(), SR, 8);
    const m = measure(audio);
    expect(m.clicks).toBe(0);
    expect(m.seam).toBeLessThanOrEqual(m.inside);
    for (const jump of m.jumps) expect(Math.abs(jump)).toBeLessThanOrEqual(1);
    expect(seamWarnings(seam)).toEqual([]);
    expect(frameCount(audio) / SR).toBeGreaterThan(8 * 0.8);
    expect(frameCount(audio) / SR).toBeLessThan(8 * 1.15);
  });

  it("the measurement catches the same takes cut without the crossfade", () => {
    const louder = drifting(rain(8, 3), 6);
    expect(Math.abs(measure(louder).jumps[0]!)).toBeGreaterThan(1);
    // A hum cut mid-cycle steps further than the hum itself ever does.
    const cut = hum(8).map((ch) => ch.slice(0, Math.round(SR * 7.995)));
    const m = measure(cut);
    expect(m.seam).toBeGreaterThan(m.inside);
    expect(seamWarnings(checkSeam(cut, SR))).toContain("click at the loop point");
  });

  it("holds a hum's level through the crossfade, not only either side of it", () => {
    const { audio } = makeLoop(hum(11), SR, 8);
    const played = thrice(audio)[0]!;
    const window = Math.round(SR * 0.1);
    const levels: number[] = [];
    for (let at = 0; at + window <= played.length; at += window) {
      let sum = 0;
      for (let i = at; i < at + window; i++) sum += played[i]! ** 2;
      levels.push(10 * Math.log10(sum / window));
    }
    expect(Math.max(...levels) - Math.min(...levels)).toBeLessThan(1);
  });

  it("refuses a one-shot, with the reason", () => {
    expect(() => makeLoop(rain(1), SR, 8)).toThrow(/one-shot: 1\.0s.*at least 2s/);
  });

  it("loops a take that is only just long enough", () => {
    const { audio } = makeLoop(hum(2), SR, 2);
    const m = measure(audio);
    expect(m.seam).toBeLessThanOrEqual(m.inside);
    for (const jump of m.jumps) expect(Math.abs(jump)).toBeLessThanOrEqual(1);
  });
});

describe("loopRenderSeconds", () => {
  it("asks for spare audio, up to what the model can make", () => {
    expect(loopRenderSeconds(8, 30)).toBeGreaterThan(8.8);
    expect(loopRenderSeconds(8, 8.5)).toBe(8.5);
    expect(loopRenderSeconds(8, 8)).toBe(8);
  });
});

describe("repeatLoop", () => {
  const ramp: Audio = [Float32Array.from({ length: 10 }, (_, i) => i)];
  it("plays in to the loop, then round it", () => {
    const out = repeatLoop(ramp, 1, { start_s: 4, end_s: 8 }, 2, 12);
    expect([...out[0]!]).toEqual([2, 3, 4, 5, 6, 7, 4, 5, 6, 7, 4, 5]);
  });
  it("starts inside the loop when the clip is trimmed past its end", () => {
    expect([...repeatLoop(ramp, 1, { start_s: 4, end_s: 8 }, 9, 4)[0]!]).toEqual([5, 6, 7, 4]);
  });
});

describe("loop candidates", () => {
  // 44.1 kHz is searched at a fifth of the rate, and a 2.3 s request has a
  // crossfade of 10143 samples, which five does not divide.
  it("are all finite when the crossfade does not divide by the search step", () => {
    let s = 9;
    const take = Float32Array.from({ length: Math.round(2.9 * 44100) }, () => {
      s = (s * 16807) % 2147483647;
      return (s / 2147483647 - 0.5) * 0.3;
    });
    const candidates = [...loopCandidates([take], 44100, 2.3)];
    expect(candidates.length).toBeGreaterThan(0);
    for (const loop of candidates) expect(loop[0]!.every(Number.isFinite)).toBe(true);
  });
});

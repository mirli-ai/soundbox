/**
 * Cuts from frame differences, and tempos that land on markers. Both modules
 * are the app's own and pure.
 */

import { describe, expect, it } from "vitest";

import { findTempos, fitTempo, withTempo } from "../../app/src/lib/marker-tempo.js";
import { ChangeMeter, difference, findCuts, toHsv } from "../../app/src/lib/scene-cuts.js";

const FPS = 25;
const PIXELS = 16;

/** One flat frame per brightness, read as the scan reads them. */
function changesOf(levels: number[]) {
  const meter = new ChangeMeter();
  levels.forEach((level, i) => {
    const rgba = new Uint8ClampedArray(PIXELS * 4).fill(255);
    for (let p = 0; p < PIXELS; p++) rgba.fill(level, p * 4, p * 4 + 3);
    meter.add(i / FPS, toHsv(rgba));
  });
  return meter.changes;
}
const shot = (level: number, frames = 20): number[] => Array.from({ length: frames }, () => level);

describe("findCuts", () => {
  it("puts a cut on the first frame of the new shot", () => {
    expect(findCuts(changesOf([...shot(20), ...shot(200), ...shot(60)]))).toEqual([20 / FPS, 40 / FPS]);
  });

  it("does not take a flash for a cut", () => {
    expect(findCuts(changesOf([...shot(20), 255, ...shot(20)]))).toEqual([]);
    expect(findCuts(changesOf([...shot(20), 255, 255, 255, ...shot(20)]))).toEqual([]);
  });

  it("does not take a slow change for a cut", () => {
    expect(findCuts(changesOf([...shot(0), ...Array.from({ length: 24 }, (_, i) => i * 10), ...shot(240)]), 50)).toEqual([]);
  });

  it("finds smaller changes at a higher sensitivity", () => {
    const changes = changesOf([...shot(100), ...shot(125)]);
    expect(findCuts(changes, 50)).toEqual([]);
    expect(findCuts(changes, 100)).toEqual([20 / FPS]);
  });

  it("finds a cut two frames from the end", () => {
    expect(findCuts(changesOf([...shot(20), 200, 200]))).toEqual([20 / FPS]);
  });

  it("measures hue around the circle", () => {
    const red = (r: number, g: number, b: number) => toHsv(new Uint8ClampedArray([r, g, b, 255]));
    expect(difference(red(255, 4, 0), red(255, 0, 4))).toBeLessThan(2);
  });
});

describe("findTempos", () => {
  it("finds the tempo the moments were made from", () => {
    const beat = 60 / 97;
    const [best] = findTempos([4, 9, 13, 30].map((n) => 2 + n * beat), { start_s: 2 });
    expect(best!.bpm).toBe(97);
    expect(best!.worst_s).toBeLessThan(1e-9);
  });

  it("counts from where the music starts, and only what comes after", () => {
    expect(findTempos([1, 2], { start_s: 2 })).toEqual([]);
    expect(findTempos([1, 2, 4], { start_s: 2 })[0]!.misses).toHaveLength(1);
  });

  it("can hold out for the first beat of a bar", () => {
    const [best] = findTempos([8, 16], { start_s: 0, beats: 4 });
    expect(best!.worst_s).toBeLessThan(1e-9);
    expect((8 / (60 / best!.bpm)) % 4).toBeCloseTo(0);
  });

  it("stays in range and says which way each beat misses", () => {
    const fits = findTempos([3.1, 7.7, 11.9], { start_s: 0, from: 80, to: 100 });
    expect(fits.length).toBeGreaterThan(0);
    for (const f of fits) expect(f.bpm >= 80 && f.bpm <= 100).toBe(true);
    expect(fits.map((f) => f.mean_s)).toEqual(fits.map((f) => f.mean_s).sort((a, b) => a - b));
    // At 60 BPM the beat at 2 s comes before 2.1 s, and the one at 3 s after 2.9 s.
    const { misses } = fitTempo(60, 0, [2.1, 2.9]);
    expect(misses[0]).toBeCloseTo(-0.1);
    expect(misses[1]).toBeCloseTo(0.1);
  });
});

describe("withTempo", () => {
  it("adds a tempo, or replaces the one already there", () => {
    expect(withTempo("", 96)).toBe("96 BPM");
    expect(withTempo("warm strings,", 96)).toBe("warm strings, 96 BPM");
    expect(withTempo("warm strings, 120bpm, piano", 96)).toBe("warm strings, 96 BPM, piano");
  });
});

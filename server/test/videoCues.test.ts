/**
 * Cuts from frame differences, and tempos that land on markers. Both modules
 * are the app's own and pure.
 */

import { describe, expect, it } from "vitest";

import { findTempos, fitTempo, withTempo } from "../../app/src/lib/marker-tempo.js";
import { ChangeMeter, difference, findCuts, nextCutNumber, toHsv } from "../../app/src/lib/scene-cuts.js";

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

  it("finds the cut behind a flash, on the new shot's first frame", () => {
    for (const [a, b] of [[40, 130], [130, 40], [40, 90], [200, 20], [20, 160], [10, 180], [30, 220], [0, 230]] as const) {
      for (const flash of [1, 2, 3, 4]) {
        const levels = [...shot(a), ...shot(255, flash), ...shot(b)];
        expect([a, b, flash, findCuts(changesOf(levels))]).toEqual([a, b, flash, [(20 + flash) / FPS]]);
      }
    }
    // To black rather than white, and a flash just after the cut.
    expect(findCuts(changesOf([...shot(200), 0, 0, ...shot(100)]))).toEqual([22 / FPS]);
    expect(findCuts(changesOf([...shot(40), 130, 130, 255, ...shot(130)]))).toEqual([20 / FPS]);
  });

  it("does not take a flash that fades for a cut", () => {
    for (const fade of [[255, 190, 130, 80], [255, 190, 140, 105, 85, 70, 60], [255, 210, 172, 141, 115, 95, 80, 65, 55], [255, 200, 160, 130, 107, 90, 75, 62, 52]]) {
      expect(findCuts(changesOf([...shot(40), ...fade, ...shot(40)]))).toEqual([]);
    }
    // From any shot, at any sensitivity, as long as most of it is gone after
    // four frames: light that stays longer reads as a shot of its own.
    for (const from of [10, 40, 100, 160]) {
      for (const keep of [0.2, 0.35, 0.5, 0.65, 0.8]) {
        const fade = Array.from({ length: 40 }, (_, i) => Math.round(from + (255 - from) * keep ** i));
        for (const sensitivity of [25, 50, 75]) {
          expect([from, keep, sensitivity, findCuts(changesOf([...shot(from), ...fade]), sensitivity)]).toEqual([from, keep, sensitivity, []]);
        }
      }
    }
    // A flash, and then a shot that gets darker itself.
    expect(findCuts(changesOf([...shot(0), 255, 255, 160, 148, 136, 124, 112, 100, ...shot(100)]))).toEqual([22 / FPS]);
    // The fade ends in another shot.
    expect(findCuts(changesOf([...shot(40), 255, 190, ...shot(130)]))).toEqual([22 / FPS]);
  });

  it("does not take a double flash, a strobe or a whip of the camera for a cut", () => {
    expect(findCuts(changesOf([...shot(40), 255, 40, 255, ...shot(40)]))).toEqual([]);
    expect(findCuts(changesOf([...shot(40), ...Array.from({ length: 9 }, (_, i) => (i % 2 ? 40 : 255)), ...shot(40)]))).toEqual([]);
    expect(findCuts(changesOf([...shot(40), 80, 120, 160, ...shot(200)]))).toEqual([]);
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

  it("carries on numbering", () => {
    expect(nextCutNumber([])).toBe(1);
    expect(nextCutNumber(["Cut 2", "Cut 11", "Cut away", "Marker 40"])).toBe(12);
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

  it("does not favour fast tempos", () => {
    // Moments with no tempo in them: any bias is the ranking's own.
    let seed = 7;
    const random = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
    let fast = 0;
    for (let n = 0; n < 200; n++) {
      const moments = Array.from({ length: 6 }, () => 1 + random() * 60);
      if (findTempos(moments, { start_s: 0, from: 60, to: 180 })[0]!.bpm >= 120) fast++;
    }
    expect(fast).toBeGreaterThan(70);
    expect(fast).toBeLessThan(130);
  });

  it("stays in range and says which way each beat misses", () => {
    const fits = findTempos([3.1, 7.7, 11.9], { start_s: 0, from: 80, to: 100 });
    expect(fits.length).toBeGreaterThan(0);
    for (const f of fits) expect(f.bpm >= 80 && f.bpm <= 100).toBe(true);
    expect(fits.map((f) => f.off)).toEqual(fits.map((f) => f.off).sort((a, b) => a - b));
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
    expect(withTempo("house, 90-100 BPM", 128)).toBe("house, 128 BPM");
    expect(withTempo("house, 90 to 100bpm, 8 bars", 128)).toBe("house, 128 BPM, 8 bars");
    expect(withTempo("BPM 120, piano", 96)).toBe("96 BPM, piano");
    expect(withTempo("piano, bpm: 120.", 96)).toBe("piano, 96 BPM.");
    expect(withTempo("piano, 96 BPM", 96)).toBe("piano, 96 BPM");
  });
});

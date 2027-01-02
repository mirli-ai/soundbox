/**
 * The studio's picture, as far as it can be checked without a browser: which
 * stills the filmstrip asks for, and how the preview is kept with the sound.
 */

import { describe, expect, it, vi } from "vitest";

import { lruSet, lruTouch, stillTimes } from "@/lib/filmstrip";
import { correction, heardAt } from "@/lib/story-clock";

describe("filmstrip", () => {
  const strip = { tile: 80, pxPerSecond: 40, durationS: 24 };

  it("covers what is on screen and nothing else", () => {
    const tiles = stillTimes({ ...strip, from: 200, to: 500 });
    expect(tiles[0]!.left).toBe(160);
    expect(tiles.at(-1)!.left).toBe(480);
  });

  it("stops where the video does", () => {
    const tiles = stillTimes({ ...strip, from: 0, to: 5000 });
    expect(tiles).toHaveLength(12);
    expect(Math.max(...tiles.map((t) => t.at_s))).toBeLessThan(24);
  });

  it("shows a time inside each tile, in order", () => {
    for (const pxPerSecond of [8, 23, 40, 131, 400]) {
      const tiles = stillTimes({ ...strip, pxPerSecond, from: 0, to: 2000 });
      for (const t of tiles) {
        expect(t.at_s * pxPerSecond).toBeGreaterThanOrEqual(t.left - 1);
        expect(t.at_s * pxPerSecond).toBeLessThanOrEqual(t.left + 81);
      }
    }
  });

  it("keeps the newest and hands back what it drops", () => {
    const dropped: string[] = [];
    const map = new Map<number, string>();
    for (const k of [1, 2, 3]) lruSet(map, k, `v${k}`, 2, (v) => dropped.push(v));
    lruSet(map, 3, "again", 2, (v) => dropped.push(v));
    expect([...map]).toEqual([[2, "v2"], [3, "again"]]);
    expect(dropped).toEqual(["v1", "v3"]);
  });

  it("drops what is not on screen first", () => {
    const map = new Map([[1, "a"], [2, "b"]]);
    lruTouch(map, [1, 9]);
    lruSet(map, 3, "c", 2, () => {});
    expect([...map.keys()]).toEqual([1, 3]);
  });
});

describe("keeping the picture with the sound", () => {
  it("leaves it alone in step, nudges a small drift, jumps a large one", () => {
    expect(correction(0.01)).toEqual({ seek: false, rate: 1 });
    expect(correction(0.04)).toEqual({ seek: false, rate: 0.88 });
    expect(correction(-0.04)).toEqual({ seek: false, rate: 1.12 });
    expect(correction(0.14)).toEqual({ seek: false, rate: 0.75 });
    expect(correction(-0.3)).toEqual({ seek: true });
  });

  it("reads what the speakers are playing, not what was scheduled", () => {
    vi.spyOn(performance, "now").mockReturnValue(1100);
    const ctx = {
      currentTime: 5.3,
      outputLatency: 0.15,
      getOutputTimestamp: () => ({ contextTime: 5, performanceTime: 1000 }),
    } as unknown as AudioContext;
    expect(heardAt({ ctx, from: 10, base: 2 })).toBeCloseTo(13.1);
    // Before anything has come out, both are zero.
    const fresh = { ...ctx, getOutputTimestamp: () => ({ contextTime: 0, performanceTime: 0 }) } as unknown as AudioContext;
    expect(heardAt({ ctx: fresh, from: 10, base: 2 })).toBeCloseTo(13.15);
    vi.restoreAllMocks();
  });
});

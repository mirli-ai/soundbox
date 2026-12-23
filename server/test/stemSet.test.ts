/**
 * Which of a track's stems play together on its page (`app/src/lib/stems.ts`).
 * The wrong answer is audible: a track split twice would play doubled.
 */

import { describe, expect, it } from "vitest";

import { currentStems, stemGains } from "../../app/src/lib/stems.js";

type Stem = Parameters<typeof currentStems>[0][number];

/** Stems of one split, a second apart, starting `at` seconds in. */
const split = (at: number, names: string[], model = "htdemucs"): Stem[] =>
  names.map(
    (name, i) =>
      ({
        id: `${at}-${name}`,
        name: `Song (${name})`,
        model,
        created_at: new Date((at + i) * 1000).toISOString(),
      }) as Stem,
  );

const ids = (...splits: Stem[][]): string[] => currentStems(splits.flat()).map((s) => s.id);

const FULL = ["drums", "bass", "other", "vocals"];

describe("currentStems", () => {
  it("lays one split out voice first", () => {
    expect(ids(split(0, FULL))).toEqual(["0-vocals", "0-drums", "0-bass", "0-other"]);
  });

  it("keeps the newer of two full splits", () => {
    expect(ids(split(0, FULL), split(100, FULL))).toEqual(["100-vocals", "100-drums", "100-bass", "100-other"]);
  });

  it("puts two partial splits together", () => {
    expect(ids(split(0, ["vocals"]), split(100, ["drums"]))).toEqual(["0-vocals", "100-drums"]);
  });

  it("never plays a rest beside the stems it is made of", () => {
    expect(ids(split(0, FULL), split(100, ["vocals", "rest"]))).toEqual(["100-vocals", "100-rest"]);
    expect(ids(split(0, ["vocals", "rest"]), split(100, FULL))).toEqual([
      "100-vocals",
      "100-drums",
      "100-bass",
      "100-other",
    ]);
  });

  it("does not mix two separators", () => {
    expect(ids(split(0, FULL), split(100, ["center", "sides"], "mirli-stereo"))).toEqual(["100-center", "100-sides"]);
  });
});

describe("stemGains", () => {
  it("lets solo win over mute, and turns dB into gain", () => {
    const level = (sound_id: string, gain_db: number, muted = false, soloed = false) => ({
      sound_id,
      gain_db,
      muted,
      soloed,
    });
    expect([...stemGains([level("a", 0), level("b", -20), level("c", 0, true)]).values()]).toEqual([1, 0.1, 0]);
    expect([...stemGains([level("a", 0), level("b", 0, true, true)]).values()]).toEqual([0, 1]);
  });
});

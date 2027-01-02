/**
 * Which of a track's stems play together on its page (`app/src/lib/stems.ts`).
 * The wrong answer is audible: a track split twice would play doubled.
 */

import { describe, expect, it } from "vitest";

import { currentStems, isStemOf, stemGains } from "../../app/src/lib/stems.js";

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

describe("isStemOf", () => {
  const separators = new Set(["htdemucs"]);
  it("takes what a split wrote, and not what was made from a stem later", () => {
    const stem = { model: "htdemucs", split_id: "a" };
    expect(isStemOf(stem, "stable-audio-3", separators)).toBe(true);
    expect(isStemOf({ model: "htdemucs" }, "stable-audio-3", separators)).toBe(true);
    expect(isStemOf({ ...stem, mastering: {} }, "stable-audio-3", separators)).toBe(false);
    // A cleaned or trimmed stem keeps its model.
    expect(isStemOf({ model: "htdemucs", split_id: null }, "htdemucs", separators)).toBe(false);
    // A stem split again.
    expect(isStemOf({ ...stem, split_id: "b" }, "htdemucs", separators)).toBe(true);
  });
});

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

  it("keeps one split together however long each stem took to write", () => {
    const slow = (id: string | null, gap: number): Stem[] =>
      ["vocals", "rest"].map((name, i) => ({
        id: name,
        name: `Song (${name})`,
        model: "htdemucs",
        created_at: new Date(i * gap).toISOString(),
        split_id: id,
      }) as Stem);
    expect(ids(slow("a", 600_000))).toEqual(["vocals", "rest"]);
    expect(ids(slow(null, 75_000))).toEqual(["vocals", "rest"]);
  });

  it("does not let a later split of only the vocal replace vocals and rest", () => {
    const whole = split(0, ["vocals", "rest"]);
    const part = split(100, ["vocals"]);
    expect(ids(whole, part)).toEqual(["0-vocals", "0-rest"]);
    const stamped = (stems: Stem[], split_id: string) => stems.map((s) => ({ ...s, split_id }));
    expect(ids(stamped(whole, "a"), stamped(part, "b:part"))).toEqual(["0-vocals", "0-rest"]);
    // Nor another separator's.
    const other = split(200, ["vocals"], "roformer");
    expect(ids(stamped(whole, "a"), stamped(other, "c:part"))).toEqual(["0-vocals", "0-rest"]);
  });

  it("does not double a stem that was renamed before a re-split", () => {
    for (const first of ["a", null]) {
      const before = split(0, FULL).map((s) => ({ ...s, split_id: first }));
      before[3] = { ...before[3], name: "Lead vocal" };
      const after = split(1000, FULL).map((s) => ({ ...s, split_id: "b" }));
      expect(ids(before, after)).toEqual(["1000-vocals", "1000-drums", "1000-bass", "1000-other"]);
    }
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

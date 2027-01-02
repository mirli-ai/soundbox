import { describe, expect, it } from "vitest";

import { nextTake } from "@/lib/variation-player";

const play = (mode: "shuffle" | "random" | "sequence", count: number, n: number): number[] => {
  const out: number[] = [];
  for (let i = 0; i < n; i++) out.push(nextTake(mode, count, out.at(-1) ?? -1));
  return out;
};

describe("nextTake", () => {
  it("goes in order and round again", () => {
    expect(play("sequence", 3, 5)).toEqual([0, 1, 2, 0, 1]);
  });

  it("shuffles through every take without playing one twice in a row", () => {
    const got = play("shuffle", 4, 400);
    expect(new Set(got)).toEqual(new Set([0, 1, 2, 3]));
    expect(got.some((v, i) => v === got[i - 1])).toBe(false);
  });

  it("keeps in range when takes were removed since, and with one take", () => {
    expect(nextTake("shuffle", 2, 7)).toBeLessThan(2);
    expect(play("shuffle", 1, 3)).toEqual([0, 0, 0]);
  });
});

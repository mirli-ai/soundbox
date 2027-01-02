/** Which lane new audio lands on. The module is the app's own and pure. */

import { describe, expect, it } from "vitest";

import { lanesFor, nextFreeTrack, openLane } from "../../app/src/lib/lanes.js";

const clips = [{ track_index: 0, start_s: 0, duration_s: 4 }];
const muted = (...lanes: number[]) => lanes.map((track_index) => ({ track_index, muted: true }));

describe("openLane", () => {
  it("keeps the lane that was asked for when the sound fits", () => {
    expect(openLane(clips, [], 0, 4, 2)).toBe(0);
    expect(openLane(clips, [{ track_index: 2 }], 2, 0, 2)).toBe(2);
  });

  it("takes a new lane when something is already there", () => {
    expect(openLane(clips, [], 0, 3, 2)).toBe(1);
  });

  it("never picks a muted track", () => {
    expect(openLane(clips, muted(0), 0, 4, 2)).toBe(1);
    expect(openLane(clips, muted(0, 1), 0, 4, 2)).toBe(2);
    expect(nextFreeTrack(clips, muted(1, 2))).toBe(3);
  });

  it("stays within the lanes the server takes", () => {
    const full = (...but: number[]) =>
      Array.from({ length: 17 }, (_, track_index) => ({ track_index, start_s: 0, duration_s: 4 })).filter((c) => !but.includes(c.track_index));
    expect(nextFreeTrack(full(16), muted(16))).toBe(16);
    expect(nextFreeTrack(full(3, 16), muted(16))).toBe(3);
    expect(nextFreeTrack(full())).toBe(16);
    expect(openLane(full(5), [], 17, 0, 1)).toBe(5);
    expect(lanesFor(full(), []).at(-1)).toBe(16);
  });
});

import assert from "node:assert/strict";
import { catalog } from "./library.js";
import { existsSync, readdirSync } from "node:fs";
import test from "node:test";
import { airing, playlists } from "./schedule.js";

const buffers = Object.fromEntries(
  playlists.flat().map(([id]) => [id, { duration: 12 }]),
);

test("every broadcast has a packaged clip", () => {
  for (const id of Object.keys(buffers)) {
    assert.ok(
      existsSync(
        new URL("../public/beach/media/" + id + ".mp3", import.meta.url),
      ),
      id,
    );
  }
});

test("Surf Club opens the music station and the spot follows complete programs", () => {
  assert.equal(playlists[1][0][0], "music");
  for (const station of [1, 2]) {
    const tracks = playlists[station].map(([id]) => id);
    assert.equal(tracks.at(-1), "spot");
    assert.equal(tracks.filter((id) => id === "spot").length, 1);
    const spans = airing(station, buffers, 0).spans;
    const beforeBreak = spans.slice(0, -1).reduce((a, b) => a + b, 0);
    const spot = airing(station, buffers, beforeBreak + 3);
    assert.equal(tracks[spot.index], "spot");
    assert.ok(Math.abs(spot.offset - 3) < 0.001);
    const back = airing(station, buffers, beforeBreak + spans.at(-1) + 2);
    assert.equal(back.index, 0);
    assert.ok(Math.abs(back.offset - 2) < 0.001);
  }
});

test("elapsed time carries over across calls even while tuned away", () => {
  const result = airing(2, buffers, 27.68);
  assert.equal(playlists[2][result.index][1], "Lou");
  assert.ok(Math.abs(result.offset - 3) < 0.001);
});

test("the library lists every packaged sound and tuner noise exactly once", () => {
  const clips = readdirSync(new URL("../public/beach/media/", import.meta.url))
    .filter((name) => name.endsWith(".mp3"))
    .map((name) => name.slice(0, -4));
  assert.deepEqual(catalog.map(([id]) => id).sort(), [...clips, "hiss"].sort());
});

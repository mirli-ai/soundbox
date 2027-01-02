import { describe, expect, it } from "vitest";

import { Database, type SoundSort } from "../src/db.js";
import type { Sound } from "../src/schemas.js";

function sound(id: string, name: string, duration_s: number, created_at: string): Sound {
  return {
    id,
    created_at,
    model: "sfx",
    prompt: "a door",
    duration_s,
    sample_rate: 44100,
    channels: 1,
    file: `/files/${id}.wav`,
    peaks: [],
    favorite: false,
    tags: [],
    name,
    size_bytes: 1,
    source: "app",
  };
}

describe("listSounds sort", () => {
  const db = new Database(":memory:");
  db.insertSound(sound("a", "banjo", 4, "2026-01-01T00:00:00Z"), "a.wav");
  db.insertSound(sound("b", "accordion", 9, "2026-01-03T00:00:00Z"), "b.wav");
  db.insertSound(sound("c", "Cello", 1, "2026-01-02T00:00:00Z"), "c.wav");
  const ids = (sort?: SoundSort) => db.listSounds({ sort })[0].map((s) => s.id);

  it("defaults to newest first", () => {
    expect(ids()).toEqual(["b", "c", "a"]);
  });

  it("sorts by date, length and name", () => {
    expect(ids("oldest")).toEqual(["a", "c", "b"]);
    expect(ids("longest")).toEqual(["b", "a", "c"]);
    expect(ids("shortest")).toEqual(["c", "a", "b"]);
    // Case-insensitive: a plain byte sort would put "Cello" first.
    expect(ids("name")).toEqual(["b", "a", "c"]);
  });
});

describe("listSounds sort ties", () => {
  // Three sounds with one length and one name (but for its case), so every
  // order below is decided by the tie-break alone.
  const db = new Database(":memory:");
  db.insertSound(sound("old", "Kick", 2, "2026-01-01T00:00:00Z"), "old.wav");
  db.insertSound(sound("new", "kick", 2, "2026-01-03T00:00:00Z"), "new.wav");
  db.insertSound(sound("mid", "KICK", 2, "2026-01-02T00:00:00Z"), "mid.wav");
  const ids = (sort: SoundSort) => db.listSounds({ sort })[0].map((s) => s.id);

  it("falls back to newest first when lengths or names match", () => {
    expect(ids("longest")).toEqual(["new", "mid", "old"]);
    expect(ids("shortest")).toEqual(["new", "mid", "old"]);
    expect(ids("name")).toEqual(["new", "mid", "old"]);
  });

  it("keeps that order across a page boundary", () => {
    const page = (offset: number) =>
      db.listSounds({ sort: "longest", limit: 2, offset })[0].map((s) => s.id);
    expect([...page(0), ...page(2)]).toEqual(["new", "mid", "old"]);
  });
});

it("keeps sounds saved in the same instant in one order, page after page", () => {
  const db = new Database(":memory:");
  // Ids in no order, as real ones are, so only the order they came in can decide.
  const ids = Array.from({ length: 25 }, (_, i) => `${(i * 7) % 25}-${i}`);
  for (const id of ids) db.insertSound(sound(id, "Kick", 2, "2026-01-01T00:00:00Z"), `${id}.wav`);
  for (const sort of ["newest", "oldest", "longest", "shortest", "name"] as const) {
    const paged = [0, 10, 20].flatMap((offset) => db.listSounds({ sort, limit: 10, offset })[0].map((s) => s.id));
    expect(paged, sort).toEqual(sort === "oldest" ? ids : [...ids].reverse());
  }
});

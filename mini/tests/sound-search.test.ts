import { expect, it } from "vitest";
import built from "../../app/src/content/sfx/library-search.json";
import sounds from "../../app/src/content/sfx/library-sounds.json";
import { buildLibrarySearch, searchLibrary, type LibrarySearchIndex } from "../../app/src/content/sfx/library-search";
import type { LibrarySound } from "../../app/src/content/sfx/library";
import { matchCollections, matchesWords, queryWords, sameWord, startsWords, withoutLabel } from "../../app/src/lib/match-words";

const SOUNDS = sounds as unknown as Record<string, LibrarySound[]>;
const INDEX = built as unknown as LibrarySearchIndex;

it("matches every word in any order", () => {
  expect(matchesWords("Wooden door, hard slam", queryWords("slam DOOR"))).toBe(true);
  expect(matchesWords("Wooden door, hard knock", queryWords("door slam"))).toBe(false);
  expect(matchesWords("Sci-fi laser", queryWords("sci fi"))).toBe(true);
  expect(matchesWords("anything", queryWords("  “” "))).toBe(true);
  expect(startsWords("Train passing", ["rain"])).toBe(false);
  expect(matchesWords("Cafe chatter", queryWords("Café"))).toBe(true);
});

it("keeps the search index in step with the sound list", () => {
  expect(INDEX).toEqual(buildLibrarySearch(SOUNDS));
});

it("finds sounds by title, prompt and group, closest titles first", () => {
  const slams = searchLibrary(INDEX, queryWords("door slam"));
  expect(slams.length).toBeGreaterThan(3);
  expect(slams[0].title).toMatch(/door slam/i);
  const rain = searchLibrary(INDEX, queryWords("rain"));
  expect(rain[0].title).toMatch(/\brain/i);
  expect(searchLibrary(INDEX, queryWords("zzqx"))).toEqual([]);
  expect(searchLibrary(INDEX, [])).toEqual([]);
});

it("does not match the category a sound is filed under", () => {
  const index: LibrarySearchIndex = {
    "oneshot/guns": [["Pistol", "metal click", "pistol-v1", 1]],
    "oneshot/doors": [["Gun shot behind a door", "", "gun-shot-v1", 1]],
  };
  expect(searchLibrary(index, queryWords("shot")).map((h) => h.id)).toEqual(["gun-shot-v1"]);
  expect(searchLibrary(index, queryWords("guns")).map((h) => h.id)).toEqual(["pistol-v1", "gun-shot-v1"]);
});

it("keeps a whole section when its name is typed from the start", () => {
  const left = (query: string, label: string) => withoutLabel(queryWords(query), label);
  expect(left("shot", "One-shots")).toEqual(["shot"]);
  expect(left("one-shots", "One-shots")).toEqual([]);
  expect(left("one shot", "One-shots")).toEqual([]);
  expect(left("texture metal", "Textures")).toEqual(["metal"]);
  expect(left("ambience rain", "Ambience")).toEqual(["rain"]);
  expect(left("ambience rain", "Textures")).toEqual(["ambience", "rain"]);
  expect(left("amb", "Ambience")).toEqual([]);
  expect(left("metal textur", "Textures")).toEqual(["metal"]);
  expect(left("one sh", "One-shots")).toEqual([]);
  expect(left("sho", "One-shots")).toEqual(["sho"]);
});

it("points each result at the sound's own file and group", () => {
  const all = Object.values(SOUNDS).flat();
  const first = new Map(all.map((s) => [s.takes[0].key, s]));
  // Every title has a letter in one of these, so this is the whole library.
  const hits = new Map(["a", "e", "i", "o", "u", "y"].flatMap((v) => searchLibrary(INDEX, [v])).map((h) => [h.key, h]));
  expect(hits.size).toBe(all.length);
  for (const [key, h] of hits) {
    expect(first.get(key)?.title).toBe(h.title);
    expect(first.get(key)?.group).toBe(h.group);
  }
});

it("lists a collection only when the search is about it", () => {
  const rows = [
    { slug: "door", texts: ["door", "door sliding glass door"] },
    { slug: "wind", texts: ["wind", "wind gust slams a door"] },
    { slug: "rain", texts: ["rain", "rain full thunderstorm heavy"] },
    { slug: "train", texts: ["train", "train doors closing"] },
    { slug: "footsteps", texts: ["footsteps", "footsteps boots on gravel"] },
    { slug: "notification", texts: ["notification", "notification app doorbell"] },
    { slug: "cartoon", texts: ["cartoon", "cartoon sad trombone"] },
  ];
  const find = (query: string, anySample = false) => matchCollections(rows, queryWords(query), anySample).map((r) => r.slug);
  expect(find("door slam")).toEqual([]);
  expect(find("door")).toEqual(["door"]);
  expect(find("heavy rain")).toEqual(["rain"]);
  expect(find("rain")).toEqual(["rain"]);
  expect(find("steps")).toEqual(["footsteps"]);
  expect(find("step")).toEqual(["footsteps"]);
  // A plural finds the one word, and only as a whole word.
  expect(find("doors")).toEqual(["door"]);
  expect(find("rains")).toEqual(["rain"]);
  expect(find("carts")).toEqual([]);
  expect(find("cat")).toEqual([]);
  // Only a collection has it, so a sample is enough.
  expect(find("sad trombone")).toEqual([]);
  expect(find("sad trombone", true)).toEqual(["cartoon"]);
});

it("marks sounds that only have the search inside another word", () => {
  const loose = (query: string) => searchLibrary(INDEX, queryWords(query)).map((h) => h.loose ?? false);
  const chest = loose("chest");
  expect(chest.length).toBeGreaterThan(0);
  expect(chest.every(Boolean)).toBe(true);
  expect(loose("door slam")[0]).toBe(false);
});

it("puts what a sound is before words that happen to be in it", () => {
  const first = (query: string, n = 20) => searchLibrary(INDEX, queryWords(query)).slice(0, n);
  expect(first("doors").every((h) => h.sub === "doors" || /^(\w+ ){0,2}doors?\b/i.test(h.title))).toBe(true);
  expect(first("step").every((h) => h.sub === "footsteps")).toBe(true);
  expect(first("rain").every((h) => h.sub === "rain" || /^(\w+ ){0,2}rain\b/i.test(h.title))).toBe(true);
  expect(first("cat", 3).every((h) => /^cat\b/i.test(h.title))).toBe(true);
  expect(first("art", 3).some((h) => h.sub === "farts")).toBe(false);
  expect(first("oat", 3).some((h) => h.sub === "boats")).toBe(false);
  // A word in the variant counts for less: this one is about rain, not wind.
  expect(first("heavy rain")[0].sub).toBe("rain");
});

it("finds a word by its plural, and the other way round", () => {
  const finds = (query: string, word: RegExp) => {
    const hits = searchLibrary(INDEX, queryWords(query));
    expect(hits.length, query).toBeGreaterThan(0);
    expect(hits[0].title, query).toMatch(word);
  };
  finds("boxes", /\bbox\b/i);
  finds("knives", /\bknife\b/i);
  finds("leaf", /\bleaves\b/i);
  const first = (query: string) => searchLibrary(INDEX, queryWords(query)).slice(0, 10);
  expect(first("footsteps").map((h) => h.sub)).toEqual(Array(10).fill("footsteps"));
  expect(first("doors").filter((h) => !/\bdoors?\b/i.test(h.title))).toEqual([]);
  expect(searchLibrary(INDEX, ["news"]).filter((h) => /\bnew\b/i.test(h.title))).toEqual([]);
  expect(matchesWords("Cartoon boing", ["cars"])).toBe(false);
  expect(matchesWords("Cafe chatter", ["caves"])).toBe(false);
  expect(sameWord("echo", "echoes")).toBe(true);
  expect(sameWord("tomatoes", "tomato")).toBe(true);
  expect(matchesWords("Glas", ["glass"])).toBe(false);
  expect(matchesWords("Fly past", ["flies"])).toBe(true);
});

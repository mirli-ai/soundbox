/**
 * Search across every sound in the library (`/sfx` and `/sfx/library`).
 *
 * `library-search.json` is the sound list cut down to what a result row needs:
 * about 70 KB compressed against megabytes for the whole list. It is written
 * by `scripts/sync-sfx-library.ts` beside the other snapshots, and a browser
 * only asks for it once someone uses the search box, so it must stay behind
 * the `import()` in `loadLibrarySearch`.
 */

import { matchesWords, queryWords, startsWords } from "../../lib/match-words.ts";
import type { LibrarySound } from "./library.ts";

/** Title, the prompt's and tags' words that the title does not have, the first
 *  take's id, and its length in seconds. */
export type LibrarySearchRow = [title: string, words: string, id: string, durationS: number];

/** Rows by `<category>/<subcategory>`. */
export type LibrarySearchIndex = Record<string, LibrarySearchRow[]>;

export interface LibraryHit {
  id: string;
  title: string;
  /** Set for a one-shot, whose takes share it. */
  group?: string;
  category: string;
  sub: string;
  /** Bucket key of the MP3. */
  key: string;
  durationS: number;
  /** Found only inside other words, as "chest" is in "Orchestra hit". */
  loose?: true;
}

/** In nearly every prompt, so they say nothing about the sound. */
const BOILERPLATE = /single sound effect|isolated|no music/g;

function words(text: string): string[] {
  return text.toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);
}

export function buildLibrarySearch(sounds: Record<string, LibrarySound[]>): LibrarySearchIndex {
  return Object.fromEntries(
    Object.entries(sounds).map(([list, items]) => [
      list,
      items.map((s): LibrarySearchRow => {
        const inTitle = new Set(words(s.title));
        const extra = new Set(
          words(`${s.prompt.toLowerCase().replace(BOILERPLATE, " ")} ${(s.tags ?? []).join(" ")}`).filter((w) => !inTitle.has(w)),
        );
        return [s.title, [...extra].join(" "), s.takes[0].id, s.takes[0].duration_s];
      }),
    ]),
  );
}

/** The file's text, one list per line. */
export function searchText(index: LibrarySearchIndex): string {
  return `{\n${Object.entries(index)
    .map(([list, rows]) => `${JSON.stringify(list)}: ${JSON.stringify(rows)}`)
    .join(",\n")}\n}\n`;
}

function hit(list: string, [title, , id, durationS]: LibrarySearchRow): LibraryHit {
  const [category, sub] = list.split("/");
  const group = id.replace(/-v\d+$/, "");
  return { id, title, ...(group !== id ? { group } : {}), category, sub, key: `sfx/${list}/${id}.mp3`, durationS };
}

/** How many words of a title say what the sound is: "Wooden door slam". */
const LEAD = 3;
const LOOSEST = 6;

/** One word or its plural: "door" and "doors". */
function sameWord(a: string, b: string): boolean {
  return a === b || a === `${b}s` || b === `${a}s` || a === `${b}es` || b === `${a}es`;
}

/**
 * How near one word of a search is to what a sound is, 0 the nearest. What
 * follows a title's first comma tells takes apart ("heavy rain, busy"), so a
 * word there counts for less than one before it.
 */
function distance(word: string, subject: string[], variant: string[], group: string[], rest: string[]): number {
  const same = (own: string) => sameWord(own, word);
  if (group.some(same) || subject.slice(0, LEAD).some(same)) return 0;
  if (subject.some(same)) return 1;
  if (variant.some(same)) return 2;
  // "step" is Footsteps before it is a steppe, but "art" is not Farts.
  const ends = (own: string, end: string) => own.endsWith(end) && own.length - end.length >= 3;
  if (group.some((own) => ends(own, word) || ends(own, `${word}s`))) return 3;
  const starts = (own: string) => own.startsWith(word);
  if (subject.some(starts) || variant.some(starts) || group.some(starts)) return 4;
  return rest.some(starts) ? 5 : LOOSEST;
}

/** Every sound with all the words in its title, prompt, tags or group name,
 *  the closest first: a sound is as close as its farthest word. */
export function searchLibrary(index: LibrarySearchIndex, query: string[]): LibraryHit[] {
  if (!query.length) return [];
  const ranked: LibraryHit[][] = Array.from({ length: LOOSEST + 1 }, () => []);
  for (const [list, rows] of Object.entries(index)) {
    // Not the category: "shot" would find every sound filed under "oneshot".
    const group = list.split("/")[1];
    const groupWords = queryWords(group);
    for (const row of rows) {
      const text = `${row[0]} ${row[1]} ${group}`;
      if (!matchesWords(text, query)) continue;
      const comma = row[0].indexOf(",");
      const subject = queryWords(comma < 0 ? row[0] : row[0].slice(0, comma));
      const variant = comma < 0 ? [] : queryWords(row[0].slice(comma));
      const rest = queryWords(row[1]);
      const rank = Math.max(...query.map((word) => distance(word, subject, variant, groupWords, rest)));
      ranked[rank].push(startsWords(text, query) ? hit(list, row) : { ...hit(list, row), loose: true });
    }
  }
  return ranked.flat();
}

let index: Promise<LibrarySearchIndex> | null = null;

/** The index, asked for once. A failed load is tried again next time. */
export function loadLibrarySearch(): Promise<LibrarySearchIndex> {
  index ??= import("./library-search.json").then(
    (m) => m.default as unknown as LibrarySearchIndex,
    (e: unknown) => {
      index = null;
      throw e;
    },
  );
  return index;
}

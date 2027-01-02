/**
 * Search across every sound in the library (`/sfx` and `/sfx/library`).
 *
 * `library-search.json` is the sound list cut down to what a result row needs:
 * about 70 KB compressed against megabytes for the whole list. It is written
 * by `scripts/sync-sfx-library.ts` beside the other snapshots, and a browser
 * only asks for it once someone uses the search box, so it must stay behind
 * the `import()` in `loadLibrarySearch`.
 */

import { matchesWords, startsWords } from "../../lib/match-words.ts";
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

/** Every sound with all the words in its title, prompt, tags or group name,
 *  the closest titles first. */
export function searchLibrary(index: LibrarySearchIndex, query: string[]): LibraryHit[] {
  if (!query.length) return [];
  const ranked: LibraryHit[][] = [[], [], []];
  for (const [list, rows] of Object.entries(index)) {
    // Not the category: "shot" would find every sound filed under "oneshot".
    const group = list.split("/")[1];
    for (const row of rows) {
      const text = `${row[0]} ${row[1]} ${group}`;
      if (!matchesWords(text, query)) continue;
      const rank = startsWords(row[0], query) ? 0 : startsWords(text, query) ? 1 : 2;
      ranked[rank].push(rank === 2 ? { ...hit(list, row), loose: true } : hit(list, row));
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

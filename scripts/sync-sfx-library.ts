#!/usr/bin/env -S npx tsx
// Snapshots the sound library from R2 into app/src/content/sfx:
//   library-index.json   the index; one page per subcategory, with its counts
//   library-sounds.json  every sound, takes grouped, for the per-sound pages.
//                        Build-only: read by the prerender, never bundled
//                        into a page (see library-sounds.ts).
//   library-search.json  the same sounds cut down to what search needs; a
//                        page loads it when someone searches.
// The list pages still load their items from R2 in the browser.
//
//   npx tsx scripts/sync-sfx-library.ts           write the snapshot
//   npx tsx scripts/sync-sfx-library.ts --check   fail if it is out of date
//
// SFX_LIBRARY_BASE overrides the bucket URL.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { buildLibrarySearch, searchText } from "../app/src/content/sfx/library-search.ts";
import type { LibrarySound } from "../app/src/content/sfx/library.ts";

const BASE = (process.env.SFX_LIBRARY_BASE ?? "https://pub-c25f2feeedf3486ab1ae45c401af47fe.r2.dev").replace(/\/+$/, "");
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "app/src/content/sfx/library-index.json");
const soundsOut = join(root, "app/src/content/sfx/library-sounds.json");
const searchOut = join(root, "app/src/content/sfx/library-search.json");

interface Sub {
  name: string;
  slug: string;
  count: number;
  list: string;
}
interface Category {
  category: string;
  count: number;
  subcategories: Sub[];
}
interface Index {
  updated: string | null;
  count: number;
  base: string;
  categories: Category[];
}

function fail(message: string): never {
  console.error(`sync-sfx-library: ${message}`);
  process.exit(1);
}

const res = await fetch(`${BASE}/sfx/index.json`);
if (!res.ok) fail(`${BASE}/sfx/index.json answered ${res.status}`);
const raw = (await res.json()) as Partial<Index>;
if (!Array.isArray(raw.categories)) fail("index.json has no categories array");

// Only the fields the site reads, in a fixed order, so a re-sync with no new
// sounds is no diff beyond `updated` and the counts.
const index: Index = {
  updated: raw.updated ?? null,
  count: raw.count ?? 0,
  base: raw.base || BASE,
  categories: raw.categories.map((c) => {
    if (!c.category || !Array.isArray(c.subcategories)) fail(`bad category entry: ${JSON.stringify(c).slice(0, 120)}`);
    return {
      category: c.category,
      count: c.count,
      subcategories: c.subcategories.map((s) => {
        if (!s.slug || !s.list) fail(`bad subcategory in ${c.category}: ${JSON.stringify(s).slice(0, 120)}`);
        return { name: s.name, slug: s.slug, count: s.count, list: s.list };
      }),
    };
  }),
};

// Every sound, for the per-sound pages: one entry per one-shot group (its
// takes inside) or per loop. Only the fields a page shows.
interface Item {
  id: string;
  title: string;
  prompt: string;
  tags?: string[];
  duration_s: number;
  loop?: boolean;
  key: string;
  bytes: number;
  lufs?: number;
  peak_db?: number;
  group?: string;
}
const sounds: Record<string, LibrarySound[]> = {};
for (const c of index.categories) {
  for (const s of c.subcategories) {
    const r = await fetch(`${BASE}/${s.list}`);
    if (!r.ok) fail(`${BASE}/${s.list} answered ${r.status}`);
    const items = ((await r.json()) as { items?: Item[] }).items ?? [];
    const groups = new Map<string, Item[]>();
    for (const it of items) {
      const g = it.group ?? it.id;
      groups.set(g, [...(groups.get(g) ?? []), it]);
    }
    sounds[`${c.category}/${s.slug}`] = [...groups.entries()].map(([group, takes]) => {
      takes.sort((a, b) => a.id.localeCompare(b.id));
      const first = takes[0];
      return {
        // Only one-shot takes carry a group; a loop is its own sound.
        ...(first.group ? { group } : {}),
        title: first.title,
        prompt: first.prompt,
        ...(first.tags?.length ? { tags: first.tags } : {}),
        ...(first.loop ? { loop: true } : {}),
        takes: takes.map((t) => ({
          id: t.id,
          key: t.key,
          bytes: t.bytes,
          duration_s: t.duration_s,
          ...(t.lufs != null ? { lufs: t.lufs } : {}),
          ...(t.peak_db != null ? { peak_db: t.peak_db } : {}),
        })),
      };
    });
  }
}

// One sound per line: small diffs when a sync only adds sounds.
const soundsText = `{\n${Object.entries(sounds)
  .map(([k, list]) => `${JSON.stringify(k)}: [\n${list.map((x) => JSON.stringify(x)).join(",\n")}\n]`)
  .join(",\n")}\n}\n`;

const search = searchText(buildLibrarySearch(sounds));

const want = `${JSON.stringify(index, null, 2)}\n`;
const read = (p: string) => {
  try {
    return readFileSync(p, "utf8");
  } catch {
    return "";
  }
};

if (process.argv.includes("--check")) {
  if (read(out) !== want || read(soundsOut) !== soundsText || read(searchOut) !== search)
    fail(`the library snapshot is out of date: run npx tsx scripts/sync-sfx-library.ts`);
  process.exit(0);
}
writeFileSync(out, want);
writeFileSync(soundsOut, soundsText);
writeFileSync(searchOut, search);
const subs = index.categories.reduce((n, c) => n + c.subcategories.length, 0);
const pages = Object.values(sounds).reduce((n, l) => n + l.length, 0);
console.log(`wrote ${out}: ${index.count} files, ${index.categories.length} categories, ${subs} subcategories`);
console.log(`wrote ${soundsOut}: ${pages} sounds`);

/**
 * The sound library on R2 (`/sfx/library`): tens of thousands of generated
 * sounds, far too many to bundle, so the site carries only the index.
 *
 * `library-index.json` is a snapshot of `<base>/sfx/index.json`, written by
 * `scripts/sync-sfx-library.ts`. It decides which pages are prerendered and
 * what their headings and counts say. The items of one subcategory are fetched
 * from R2 in the browser when its page opens, so the lists can grow without a
 * site build; only new subcategories need a fresh snapshot.
 */

import { useEffect, useState } from "react";

import snapshot from "./library-index.json";

/** The public R2 bucket, used when the snapshot carries no `base`. */
export const LIBRARY_BASE = "https://pub-c25f2feeedf3486ab1ae45c401af47fe.r2.dev";

export interface LibrarySubcategory {
  name: string;
  slug: string;
  count: number;
  /** Bucket key of the item list, e.g. `sfx/lists/ambience/rain.json`. */
  list: string;
}

export interface LibraryCategory {
  category: string;
  count: number;
  subcategories: LibrarySubcategory[];
}

export interface LibraryIndex {
  updated: string | null;
  count: number;
  base: string;
  categories: LibraryCategory[];
}

export interface LibraryItem {
  id: string;
  category: string;
  subcategory: string;
  title: string;
  prompt: string;
  tags?: string[];
  duration_s: number;
  loop?: boolean;
  /** Bucket key of the MP3. */
  key: string;
  bytes: number;
  lufs?: number;
  peak_db?: number;
  /** Takes of one one-shot sound share a group. */
  group?: string;
}

interface LibraryList {
  category: string;
  subcategory: string;
  updated: string;
  items: LibraryItem[];
}

export const LIBRARY = snapshot as LibraryIndex;

const base = (LIBRARY.base || LIBRARY_BASE).replace(/\/+$/, "");

/** Display names for the bucket's category ids, in page order. */
const CATEGORY_LABELS: Record<string, string> = {
  ambience: "Ambience",
  texture: "Textures",
  oneshot: "One-shots",
};
const CATEGORY_ORDER = Object.keys(CATEGORY_LABELS);

export function libraryCategoryLabel(category: string): string {
  return CATEGORY_LABELS[category] ?? category.charAt(0).toUpperCase() + category.slice(1);
}

/** `rain` -> `Rain`, `sci-fi weapons` -> `Sci-fi weapons`. */
export function librarySubName(sub: LibrarySubcategory): string {
  return sub.name.charAt(0).toUpperCase() + sub.name.slice(1);
}

/** Groups whose name isn't its search term with the plural `s` taken off. */
const SEARCH_NAMES: Record<string, string> = {
  fireworks: "fireworks",
  sports: "sports",
  religious: "religious",
  swooshes: "swoosh",
  scifi: "sci-fi",
  hitech: "high-tech",
  misc: "everyday",
  "restaurant-bar": "restaurant and bar",
};

/**
 * The page title of one group, in the words people search with: "door sound
 * effects", not "doors one-shots". The three categories read differently, so
 * rain the one-shot, rain the texture and a rainy ambience don't share a title.
 */
export function libraryListTitle(category: string, sub: LibrarySubcategory): string {
  const name = SEARCH_NAMES[sub.slug] ?? sub.name.replace(/([^s])s$/, "$1");
  const kind =
    category === "ambience" ? "ambience loops" : category === "texture" ? "background loops" : "sound effects";
  return `Free ${name} ${kind}: ${sub.count.toLocaleString("en-US")} MP3 downloads | Mirli`;
}

/** Categories in page order, each with its subcategories sorted by name. */
export const LIBRARY_CATEGORIES: LibraryCategory[] = [...LIBRARY.categories].sort((a, b) => {
  const ia = CATEGORY_ORDER.indexOf(a.category);
  const ib = CATEGORY_ORDER.indexOf(b.category);
  return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.category.localeCompare(b.category);
});

/** The panel bar's trail on every library page. */
/** A library page's cover: `/sfx/covers/lib-<category>[-<slug>].webp`, made by
 *  scripts/gen-flux-covers.py from scripts/gen-sfx-library-covers.tsv, then
 *  compressed by scripts/compress-sfx-covers.py (which also writes the
 *  -tile / -thumb crops and the /sfx/og/ share card beside it). */
export function libraryCover(category: string, slug?: string): string {
  return `/sfx/covers/lib-${category}${slug ? `-${slug}` : ""}.webp`;
}

export const LICENCE_NAME = "Mirli Sound Licence";
export const LICENCE_VERSION = "Version 1 · 2 December 2026";
export const LICENCE_PATH = "/sfx/library/licence";

export const LIBRARY_TRAIL = [
  { label: "Sound effects", to: "/sfx" },
  { label: "Library", to: "/sfx/library" },
];

/** "120 sounds" for loops, "405 takes" for one-shots, which come in takes. */
export function libraryCount(category: string, n: number): string {
  const noun = category === "oneshot" ? "take" : "sound";
  return `${n.toLocaleString("en-US")} ${noun}${n === 1 ? "" : "s"}`;
}

export function libraryPath(category: string, slug?: string): string {
  return slug ? `/sfx/library/${category}/${slug}` : "/sfx/library";
}

/** Every subcategory page, for `getStaticPaths`. */
export function libraryStaticPaths(): string[] {
  return LIBRARY_CATEGORIES.flatMap((c) =>
    c.subcategories.map((s) => libraryPath(c.category, s.slug).replace(/^\//, "")),
  );
}

export function getLibrarySub(
  category: string | undefined,
  slug: string | undefined,
): { category: LibraryCategory; sub: LibrarySubcategory } | undefined {
  const c = LIBRARY_CATEGORIES.find((x) => x.category === category);
  const sub = c?.subcategories.find((s) => s.slug === slug);
  return c && sub ? { category: c, sub } : undefined;
}

/** A sound's title: a one-shot take's title without its take number. */
export function librarySoundTitle(item: Pick<LibraryItem, "title" | "group">): string {
  return item.group ? item.title.replace(/\s+\d+$/, "") : item.title;
}

/**
 * A sound's page slug: its title in words, then the number of its id, which
 * keeps two sounds with the same title apart and the slug stable when titles
 * are reworded. `os-guns-001` "Shotgun blast, medium, outdoors" ->
 * `shotgun-blast-medium-outdoors-001`.
 */
export function librarySoundSlug(item: Pick<LibraryItem, "id" | "title" | "group">): string {
  const id = item.group ?? item.id;
  const n = id.match(/(\d+)$/)?.[1] ?? id;
  let words = librarySoundTitle(item)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  if (words.length > 64) words = words.slice(0, 64).replace(/-[^-]*$/, "");
  return words ? `${words}-${n}` : n;
}

/** `/sfx/library/<category>/<sub>/<sound>`. */
export function librarySoundPath(category: string, subSlug: string, item: Pick<LibraryItem, "id" | "title" | "group">): string {
  return `${libraryPath(category, subSlug)}/${librarySoundSlug(item)}`;
}

/** One file of a sound. */
export interface LibraryTake {
  id: string;
  key: string;
  bytes: number;
  duration_s: number;
  lufs?: number;
  peak_db?: number;
}

/** One sound, with a page of its own: a loop, or a one-shot and its takes.
 *  The shape of `library-sounds.json` (scripts/sync-sfx-library.ts). */
export interface LibrarySound {
  group?: string;
  title: string;
  prompt: string;
  tags?: string[];
  loop?: boolean;
  takes: LibraryTake[];
}

/** The id, title and group a sound's slug is made from. */
export function librarySoundKey(s: LibrarySound): Pick<LibraryItem, "id" | "title" | "group"> {
  return { id: s.group ?? s.takes[0]?.id ?? "", title: s.title, group: s.group };
}

/** A subcategory list's items as sounds, takes grouped, in list order. */
export function librarySounds(items: LibraryItem[]): LibrarySound[] {
  const groups = new Map<string, LibraryItem[]>();
  for (const it of items) {
    const g = it.group ?? it.id;
    groups.set(g, [...(groups.get(g) ?? []), it]);
  }
  return [...groups.values()].map((takes) => {
    takes.sort((a, b) => a.id.localeCompare(b.id));
    const first = takes[0];
    return {
      ...(first.group ? { group: first.group } : {}),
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

/** What one sound's page shows: the sound and the next few in its list. */
export interface LibrarySoundPageData {
  category: string;
  sub: string;
  sound: LibrarySound;
  more: LibrarySound[];
}

/** Sounds listed under "More" on a sound page. */
const MORE = 8;

export function librarySoundPageData(
  category: string,
  sub: string,
  slug: string,
  sounds: LibrarySound[],
): LibrarySoundPageData | null {
  const i = sounds.findIndex((s) => librarySoundSlug(librarySoundKey(s)) === slug);
  if (i < 0) return null;
  // The ones after it, wrapping round, so every page links on to the next
  // and a crawler that lands on any one can walk the whole list.
  const more: LibrarySound[] = [];
  for (let k = 1; k <= Math.min(MORE, sounds.length - 1); k++) more.push(sounds[(i + k) % sounds.length]);
  return { category, sub, sound: sounds[i], more };
}

export function libraryFileUrl(key: string): string {
  return `${base}/${key.replace(/^\/+/, "")}`;
}

/** The MP3's file name, for the `download` attribute. */
export function libraryFileName(item: LibraryItem): string {
  return item.key.split("/").pop() ?? `${item.id}.mp3`;
}

const lists = new Map<string, Promise<LibraryItem[]>>();

function fetchList(sub: LibrarySubcategory): Promise<LibraryItem[]> {
  let p = lists.get(sub.list);
  if (!p) {
    p = fetch(libraryFileUrl(sub.list))
      .then((r) => {
        if (!r.ok) throw new Error(`${r.status} ${sub.list}`);
        return r.json() as Promise<LibraryList>;
      })
      .then((list) => list.items ?? []);
    // A failed fetch is not cached, so coming back to the page tries again.
    p.catch(() => lists.delete(sub.list));
    lists.set(sub.list, p);
  }
  return p;
}

export type LibraryListState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; items: LibraryItem[] };

/** One subcategory's items, loaded from R2 after the page mounts. The caller
 *  keys its component by subcategory, so a new one starts from "loading". */
export function useLibraryList(sub: LibrarySubcategory | undefined): LibraryListState {
  const [state, setState] = useState<LibraryListState>({ status: "loading" });
  useEffect(() => {
    if (!sub) return;
    let live = true;
    fetchList(sub).then(
      (items) => live && setState({ status: "ready", items }),
      () => live && setState({ status: "error" }),
    );
    return () => {
      live = false;
    };
  }, [sub]);
  return state;
}

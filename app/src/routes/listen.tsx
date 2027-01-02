/**
 * The listening shelf: every book you can play, arranged the way a reading
 * app arranges a catalogue. Continue listening first, then what you finished,
 * then a shelf per genre and per series, each a row that pages sideways.
 * Search and filters (genre, tag, language, length) switch to a single grid
 * of matches.
 */

import { useMemo, useState } from "react";
import { HeadphonesIcon, SearchIcon, XIcon } from "@/lib/icons";
import { Link } from "react-router-dom";

import { count, useText } from "@/i18n/app";
import { listenText } from "@/i18n/en/app/listen";
import { fmt } from "@/i18n/format";
import { CoverRow } from "@/components/cover-row";
import { FilterChip } from "@/components/filter-chip";
import { languageName } from "@/lib/format";
import { BookTile } from "@/components/listen/book-tile";
import { ListenTabs } from "@/components/listen/listen-tabs";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import type { ShelfBook } from "@/lib/listen-types";
import { useShelf } from "@/lib/listen-queries";

const ANY = "__any";

const LENGTHS = [
  { id: "short", test: (s: number) => s < 3600 },
  { id: "medium", test: (s: number) => s >= 3600 && s < 5 * 3600 },
  { id: "long", test: (s: number) => s >= 5 * 3600 && s < 10 * 3600 },
  { id: "epic", test: (s: number) => s >= 10 * 3600 },
] as const;

function Shelf({ title, books, action }: { title: string; books: ShelfBook[]; action?: React.ReactNode }) {
  if (books.length === 0) return null;
  return (
    <CoverRow title={title} action={action}>
      {books.map((b) => (
        <BookTile key={b.id} book={b} className="w-36 shrink-0 snap-start sm:w-40" />
      ))}
    </CoverRow>
  );
}

export function ListenPage() {
  const t = useText(listenText);
  const shelf = useShelf();
  const [search, setSearch] = useState("");
  const [genre, setGenre] = useState(ANY);
  const [language, setLanguage] = useState(ANY);
  const [length, setLength] = useState(ANY);
  const [tag, setTag] = useState(ANY);

  const all = useMemo(() => shelf.data ?? [], [shelf.data]);
  const facets = useMemo(() => {
    const genres = new Map<string, number>();
    const tagCounts = new Map<string, number>();
    const languages = new Set<string>();
    for (const b of all) {
      b.genres.forEach((g) => genres.set(g, (genres.get(g) ?? 0) + 1));
      b.tags.forEach((t) => tagCounts.set(t, (tagCounts.get(t) ?? 0) + 1));
      languages.add(b.language);
    }
    return {
      genres: [...genres.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])),
      tags: [...tagCounts.keys()].sort(),
      languages: [...languages].sort(),
    };
  }, [all]);

  const filtering = search.trim() !== "" || genre !== ANY || language !== ANY || length !== ANY || tag !== ANY;
  const matches = useMemo(() => {
    const q = search.trim().toLowerCase();
    const lengthTest = LENGTHS.find((l) => l.id === length)?.test;
    const scored = all
      .filter((b) => genre === ANY || b.genres.includes(genre))
      .filter((b) => language === ANY || b.language === language)
      .filter((b) => !lengthTest || lengthTest(b.duration_s))
      .filter((b) => tag === ANY || b.tags.includes(tag))
      .map((b) => {
        if (!q) return { b, score: 1 };
        // Title matches first, then author/series/narrator, then the rest.
        const score = b.title.toLowerCase().includes(q)
          ? 3
          : [b.author, b.series, b.narrator].some((s) => s?.toLowerCase().includes(q))
            ? 2
            : [b.subtitle, b.description, ...b.genres, ...b.tags].some((s) => s?.toLowerCase().includes(q))
              ? 1
              : 0;
        return { b, score };
      })
      .filter((x) => x.score > 0);
    return scored.sort((x, y) => y.score - x.score || x.b.title.localeCompare(y.b.title)).map((x) => x.b);
  }, [all, search, genre, language, length, tag]);

  const continuing = useMemo(
    () =>
      all
        .filter((b) => b.progress && !b.progress.finished_at && b.playable_chapters > 0)
        .sort((a, b) => b.progress!.updated_at.localeCompare(a.progress!.updated_at)),
    [all],
  );
  const finished = useMemo(
    () =>
      all
        .filter((b) => b.progress?.finished_at)
        .sort((a, b) => b.progress!.finished_at!.localeCompare(a.progress!.finished_at!)),
    [all],
  );
  const series = useMemo(() => {
    const by = new Map<string, ShelfBook[]>();
    for (const b of all) if (b.series) by.set(b.series, [...(by.get(b.series) ?? []), b]);
    return [...by.entries()]
      .map(([name, books]) => [name, books.sort((a, b) => (a.series_index ?? 0) - (b.series_index ?? 0))] as const)
      .sort((a, b) => a[0].localeCompare(b[0]));
  }, [all]);

  const clear = () => {
    setSearch("");
    setGenre(ANY);
    setLanguage(ANY);
    setLength(ANY);
    setTag(ANY);
  };

  return (
    <div className="space-y-6">
      <ListenTabs />
      <div className="flex flex-wrap items-center gap-3">
        <h1 data-tour="ln-header" className="font-heading mr-auto text-2xl font-semibold tracking-tight">{t.shelf.title}</h1>
        <div className="relative w-full sm:w-64">
          <SearchIcon className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
          <Input
            className="pl-8"
            value={search}
            placeholder={t.shelf.searchPlaceholder}
            aria-label={t.shelf.searchLabel}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {all.length > 0 && (
        <div data-tour="ln-filters" className="flex flex-wrap items-center gap-2" role="group" aria-label={t.filters.label}>
          <FilterChip
            label={t.filters.genre}
            value={genre}
            onChange={setGenre}
            options={[{ value: ANY, label: t.filters.allGenres }, ...facets.genres.map(([g, n]) => ({ value: g, label: `${g} (${n})` }))]}
          />
          {facets.tags.length > 0 && (
            <FilterChip
              label={t.filters.tag}
              value={tag}
              onChange={setTag}
              width="min-w-32"
              options={[{ value: ANY, label: t.filters.anyTag }, ...facets.tags.map((tag) => ({ value: tag, label: tag }))]}
            />
          )}
          {facets.languages.length > 1 && (
            <FilterChip
              label={t.filters.language}
              value={language}
              onChange={setLanguage}
              width="min-w-36"
              options={[{ value: ANY, label: t.filters.allLanguages }, ...facets.languages.map((l) => ({ value: l, label: languageName(l) }))]}
            />
          )}
          <FilterChip
            label={t.filters.length}
            value={length}
            onChange={setLength}
            width="min-w-36"
            options={[{ value: ANY, label: t.filters.anyLength }, ...LENGTHS.map((l) => ({ value: l.id as string, label: t.shelf.lengths[l.id] }))]}
          />
          {filtering && (
            <Button variant="ghost" size="sm" onClick={clear}>
              <XIcon /> {t.filters.clear}
            </Button>
          )}
        </div>
      )}

      {shelf.isLoading ? (
        <div className="flex gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="aspect-square w-40 rounded-md" />
          ))}
        </div>
      ) : shelf.isError ? (
        <EmptyState tone="error" title={t.shelf.loadFailed}>
          {shelf.error.message}
        </EmptyState>
      ) : all.length === 0 ? (
        <EmptyState
          icon={HeadphonesIcon}
          title={t.shelf.empty}
          action={
            <Button asChild>
              <Link to="/audiobooks">{t.shelf.openAudiobooks}</Link>
            </Button>
          }
        >
          {t.shelf.emptyHint}
        </EmptyState>
      ) : filtering ? (
        matches.length === 0 ? (
          <EmptyState title={t.filters.noMatches}>{t.shelf.noMatches}</EmptyState>
        ) : (
          <section className="space-y-3">
            <h2 className="text-muted-foreground text-sm">
              {count(t.shelf.books, matches.length)}
            </h2>
            <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
              {matches.map((b) => (
                <BookTile key={b.id} book={b} />
              ))}
            </div>
          </section>
        )
      ) : (
        <div className="space-y-8" data-tour="ln-shelves">
          <Shelf title={t.shelf.continuing} books={continuing} />
          <Shelf title={t.shelf.finished} books={finished} />
          {/* Every book, newest first, so one with no genre, series or progress still shows. */}
          <Shelf title={t.shelf.all} books={[...all].sort((a, b) => b.updated_at.localeCompare(a.updated_at))} />
          {facets.genres.map(([g]) => (
            <Shelf
              key={g}
              title={g}
              books={all.filter((b) => b.genres.includes(g))}
              action={
                <Button variant="ghost" size="xs" onClick={() => setGenre(g)}>
                  {t.shelf.seeAll}
                </Button>
              }
            />
          ))}
          {series.map(([name, books]) => (
            <Shelf key={name} title={fmt(t.shelf.series, { name })} books={books} />
          ))}
        </div>
      )}
    </div>
  );
}

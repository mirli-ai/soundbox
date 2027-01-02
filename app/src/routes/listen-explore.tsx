/**
 * Listen → Explore: find your next listen among your own books and the
 * bundled public-domain classics. Laid out after ElevenReader's Explore page
 * (https://elevenreader.io/explore): a featured carousel, collections, rows
 * with "View all", and a row of filter chips. The pure parts live in
 * `lib/listen-explore.ts`.
 *
 * `?view=<row or collection:id>` shows one row or collection in full, so
 * "View all" is a link and the back button returns to Explore.
 */

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeftIcon, CompassIcon, SearchIcon, XIcon } from "@/lib/icons";
import { Link, useSearchParams } from "react-router-dom";

import { count, useText } from "@/i18n/app";
import { listenText } from "@/i18n/en/app/listen";
import { importApi } from "@/components/audiobook/import/api";
import { CoverRow } from "@/components/cover-row";
import { EmptyState } from "@/components/empty-state";
import { FilterChip } from "@/components/filter-chip";
import { languageName } from "@/lib/format";
import { ExploreCard } from "@/components/listen/explore-card";
import { useAddClassic } from "@/components/listen/use-add-classic";
import { ExploreCarousel } from "@/components/listen/explore-carousel";
import { ListenTabs } from "@/components/listen/listen-tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ANY,
  applyFilters,
  collections as deriveCollections,
  facets as deriveFacets,
  featured,
  isFiltering,
  LENGTHS,
  mergeExplore,
  NO_FILTERS,
  resolveView,
  rows as deriveRows,
  SORTS,
  type ExploreFilters,
  type ExploreItem,
  type Narration,
  type SortKey,
} from "@/lib/listen-explore";
import { useShelf } from "@/lib/listen-queries";
import { useDock } from "@/lib/dock";

type Adder = ReturnType<typeof useAddClassic>;

function Grid({ items, onPick, adder }: { items: ExploreItem[]; onPick: (it: ExploreItem) => void; adder: Adder }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
      {items.map((it) => (
        <ExploreCard key={it.key} item={it} onPickClassic={onPick} onAddClassic={adder.add} addState={adder.stateOf(it)} />
      ))}
    </div>
  );
}

export function ListenExplorePage() {
  const t = useText(listenText);
  const shelf = useShelf();
  const library = useQuery({ queryKey: ["audiobooks", "classics"], queryFn: () => importApi.listClassics(), staleTime: Infinity });
  const [params, setParams] = useSearchParams();
  const view = params.get("view");
  const [f, setF] = useState<ExploreFilters>(NO_FILTERS);
  const openDock = useDock((s) => s.open);
  /** A classic's details open in the docked panel, beside Explore. */
  const setPicked = (it: ExploreItem) => it.work && openDock({ kind: "classic", id: it.work.id });
  const adder = useAddClassic();
  const set = <K extends keyof ExploreFilters>(k: K, v: ExploreFilters[K]) => setF((cur) => ({ ...cur, [k]: v }));

  const items = useMemo(() => mergeExplore(shelf.data ?? [], library.data?.works ?? [], t.explore), [shelf.data, library.data, t]);
  const facets = useMemo(() => deriveFacets(items), [items]);
  const top = useMemo(() => featured(items), [items]);
  const cols = useMemo(() => deriveCollections(items, t.explore), [items, t]);
  const rows = useMemo(() => deriveRows(items, t.explore), [items, t]);
  const viewing = useMemo(() => (view ? resolveView(view, items, t.explore) : null), [view, items, t]);
  const filtering = isFiltering(f);
  const results = useMemo(() => applyFilters(viewing?.items ?? items, f), [viewing, items, f]);

  const loading = shelf.isLoading || library.isLoading;
  const failed = shelf.isError && library.isError;

  return (
    <div className="space-y-6">
      <ListenTabs />
      <div className="flex flex-wrap items-center gap-3">
        <h1 data-tour="ex-header" className="font-heading mr-auto text-2xl font-semibold tracking-tight">{t.explore.title}</h1>
        <div className="relative w-full sm:w-64">
          <SearchIcon className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
          <Input
            className="pl-8"
            value={f.search}
            placeholder={t.explore.searchPlaceholder}
            aria-label={t.explore.searchLabel}
            onChange={(e) => set("search", e.target.value)}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t.filters.label}>
        {facets.tags.length > 0 && (
          <FilterChip label={t.filters.tags} value={f.tag} onChange={(v) => set("tag", v)} width="min-w-32" options={[{ value: ANY, label: t.filters.anyTag }, ...facets.tags.map((tag) => ({ value: tag, label: tag }))]} />
        )}
        <FilterChip
          label={t.filters.genre}
          value={f.genre}
          onChange={(v) => set("genre", v)}
          options={[{ value: ANY, label: t.filters.allGenres }, ...facets.genres.map(([g, n]) => ({ value: g, label: `${g} (${n})` }))]}
        />
        <FilterChip<Narration>
          label={t.filters.narratedBy}
          value={f.narration}
          onChange={(v) => set("narration", v)}
          options={[
            { value: ANY, label: t.filters.anyNarration },
            { value: "voiced", label: t.filters.voiced },
            { value: "unvoiced", label: t.notVoiced },
          ]}
        />
        {facets.languages.length > 1 && (
          <FilterChip
            label={t.filters.language}
            value={f.language}
            onChange={(v) => set("language", v)}
            width="min-w-36"
            options={[{ value: ANY, label: t.filters.allLanguages }, ...facets.languages.map((l) => ({ value: l, label: languageName(l) }))]}
          />
        )}
        <FilterChip
          label={t.filters.length}
          value={f.length}
          onChange={(v) => set("length", v)}
          width="min-w-36"
          options={[{ value: ANY, label: t.filters.anyLength }, ...LENGTHS.map((l) => ({ value: l.id as string, label: l.label }))]}
        />
        <FilterChip<SortKey> label={t.filters.sortBy} value={f.sort} onChange={(v) => set("sort", v)} options={SORTS.map((s) => ({ value: s.id, label: s.label }))} />
        {filtering && (
          <Button variant="ghost" size="sm" onClick={() => setF(NO_FILTERS)}>
            <XIcon /> {t.filters.clear}
          </Button>
        )}
      </div>

      {loading ? (
        <div className="space-y-6">
          <Skeleton className="mx-auto h-64 w-52 rounded-md" />
          <div className="flex gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="aspect-square w-40 rounded-md" />
            ))}
          </div>
        </div>
      ) : failed ? (
        <EmptyState tone="error" title={t.explore.loadFailed}>
          {shelf.error?.message}
        </EmptyState>
      ) : items.length === 0 ? (
        <EmptyState icon={CompassIcon} title={t.explore.empty}>
          {t.explore.emptyHint}
        </EmptyState>
      ) : view ? (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => setParams({})}>
              <ArrowLeftIcon /> {t.explore.title}
            </Button>
            <h2 className="font-heading text-lg font-semibold">{viewing?.title ?? t.notFound}</h2>
            <span className="text-muted-foreground text-sm">{results.length}</span>
          </div>
          {!viewing ? (
            <EmptyState title={t.explore.gone}>{t.explore.goneHint}</EmptyState>
          ) : results.length === 0 ? (
            <EmptyState title={t.filters.noMatches}>{t.explore.noMatchesHere}</EmptyState>
          ) : (
            <Grid items={results} onPick={setPicked} adder={adder} />
          )}
        </section>
      ) : filtering ? (
        <section className="space-y-3">
          <h2 className="text-muted-foreground text-sm">
            {count(t.explore.matches, results.length)}
          </h2>
          {results.length === 0 ? <EmptyState title={t.filters.noMatches}>{t.explore.noMatches}</EmptyState> : <Grid items={results} onPick={setPicked} adder={adder} />}
        </section>
      ) : (
        <div className="space-y-10">
          <section className="space-y-2" data-tour="ex-top">
            <h2 className="font-heading text-lg font-semibold tracking-tight">{t.explore.topPicks}</h2>
            <ExploreCarousel items={top} onPickClassic={setPicked} adder={adder} />
          </section>

          {cols.length > 0 && (
            <section className="space-y-3" data-tour="ex-collections">
              <div>
                <h2 className="font-heading text-lg font-semibold tracking-tight">{t.explore.collections}</h2>
                <p className="text-muted-foreground text-xs">{t.explore.collectionsHint}</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {cols.map((c) => (
                  <Link
                    key={c.id}
                    to={`?view=${encodeURIComponent(`collection:${c.id}`)}`}
                    className="hover:bg-muted/50 rounded-lg border p-4 transition-colors"
                  >
                    <p className="font-heading font-semibold">{c.title}</p>
                    <p className="text-muted-foreground text-sm">{c.blurb}</p>
                    <p className="text-muted-foreground mt-2 text-xs">{count(t.explore.toListenTo, items.filter(c.test).length)}</p>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {rows.map((r) => (
            <CoverRow
              key={r.id}
              title={r.title}
              subtitle={r.subtitle}
              action={
                <Button variant="ghost" size="xs" asChild>
                  <Link to={`?view=${encodeURIComponent(r.id)}`}>{t.explore.viewAll}</Link>
                </Button>
              }
            >
              {r.items.slice(0, 12).map((it) => (
                <ExploreCard
                  key={it.key}
                  item={it}
                  onPickClassic={setPicked}
                  onAddClassic={adder.add}
                  addState={adder.stateOf(it)}
                  className="w-36 shrink-0 snap-start sm:w-40"
                />
              ))}
            </CoverRow>
          ))}
        </div>
      )}
    </div>
  );
}

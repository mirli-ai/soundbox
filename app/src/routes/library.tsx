/** Library — everything Mirli has generated, searchable and filterable.
 *
 *  Rendered twice under two different nav items (SFX and Text to Speech — see
 *  routes/sfx-library.tsx and speech-library.tsx; Music has a studio of its
 *  own, routes/music-studio.tsx, which carries its own shelf of takes)
 *  rather than once as a flat catch-all: each `category` keeps its own sounds
 *  out of the others' lists entirely, not just out of the model dropdown, so
 *  a music generation never shows up while browsing SFX. */

import { LibrarySource } from "@/components/library-source";
import { count, useText } from "@/i18n/app";
import { libraryText } from "@/i18n/en/app/library";
import { sharedText } from "@/i18n/en/app/shared";
import { fmt, rich } from "@/i18n/format";
import { useContext, useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { BotIcon, CheckIcon, DownloadIcon, LayersIcon, SearchIcon, StarIcon } from "@/lib/icons";

import { BrowserModelUnavailable } from "@/components/create-panel";
import { useCan } from "@/lib/queries";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { FilterButton, FilterChip, FilterMenu, SortMenu, TogglePill } from "@/components/filter-pills";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";

import { LongList, type RowPlace } from "@/components/long-list";
import { GenerateComposer } from "@/components/generate-composer";
import { FailureCard } from "@/components/failure-card";
import { PendingSoundRow } from "@/components/pending-sound-row";
import { PLAYER_DOCK_HEIGHT_PX } from "@/components/player-dock";
import { AddToSetDialog } from "@/components/add-to-set-dialog";
import { SoundCard } from "@/components/sound-card";
import { SoundExportDialog } from "@/components/sound-export-dialog";
import {
  CollectionHeader,
  LibraryKindChips,
  type KindFilter,
} from "@/components/library-shelves";
import { useGenerateSession } from "@/hooks/use-generate-session";
import { focusPrompt } from "@/lib/focus-prompt";
import type { BatchState } from "@/routes/batch";
import { prefillFromSound, usePrefillStore } from "@/lib/generate-store";
import { usePlayerStore } from "@/lib/player-store";
import { useHiddenStore } from "@/lib/undo";
import { useSizeClass } from "@/hooks/use-size-class";
import { MAX_SET_SOUNDS, MAX_SOUNDS, useModels, useProjects, useSoundList, useTags } from "@/lib/queries";
import { clampDuration, preferredModel } from "@/lib/session-store";
import { api, errorMessage, type Model, type Sound, type SoundQuery, type SoundSort } from "@/lib/api";

const ALL = "__all__";

const SORTS: SoundSort[] = ["newest", "oldest", "longest", "shortest", "name"];

/** Matches `Model.category` — "voice" covers both the "tts" and "vc" models
 *  behind the Voice studio, which is why the nav label for it reads "Text to
 *  Speech" rather than "Voice". */
export type LibraryCategory = "sfx" | "music" | "voice";

const SEARCH_PAUSE_MS = 200;

/** How a list was left, by history entry: Back opens it the same way. */
type Place = {
  filters: { kind: KindFilter; q: string; tag: string; modelId: string; favoritesOnly: boolean; agentsOnly: boolean };
  query: SoundQuery;
  pages: number;
  row: RowPlace | undefined;
};
const places = new Map<string, Place>();

export function LibraryPage({ category }: { category?: LibraryCategory }) {
  const t = useText(libraryText).page;
  const sets = useText(libraryText).sets;
  const shared = useText(sharedText);
  const can = useCan();
  const browser = can.browser_only;
  const Source = useContext(LibrarySource);
  const navigate = useNavigate();
  const setPrefill = usePrefillStore((s) => s.setPrefill);
  // The "now playing" dock pins to the same viewport-bottom spot the
  // category composer does — see the matching hook in routes/generate.tsx.
  const nowPlaying = usePlayerStore((s) => s.sound !== null);
  const sizeClass = useSizeClass();
  const isDesktop = sizeClass === "expanded";
  const compact = sizeClass === "compact";
  const [searchParams, setSearchParams] = useSearchParams();
  const projectId = searchParams.get("project");
  // With the page, as every address that was typed has the same key.
  const { key, pathname } = useLocation();
  const entry = `${key} ${pathname}`;
  const [place] = useState(() => places.get(entry));
  // The combined Library filters by kind in place; a kind page is one kind.
  const [kindFilter, setKindFilter] = useState<KindFilter>(() => {
    if (place) return place.filters.kind;
    const k = searchParams.get("kind");
    return k === "music" || k === "sfx" || k === "voice" ? k : "all";
  });
  const listCategory: LibraryCategory | undefined =
    category ?? (kindFilter === "all" ? undefined : kindFilter);

  const [q, setQ] = useState(place?.filters.q ?? "");
  // What the list is searched for: the box's text, once typing pauses.
  const [sought, setSought] = useState(q.trim());
  useEffect(() => {
    const timer = setTimeout(() => setSought(q.trim()), q.trim() ? SEARCH_PAUSE_MS : 0);
    return () => clearTimeout(timer);
  }, [q]);
  const [tag, setTag] = useState<string>(() => place?.filters.tag ?? searchParams.get("tag") ?? ALL);
  const [modelId, setModelId] = useState<string>(place?.filters.modelId ?? ALL);
  const [favoritesOnly, setFavoritesOnly] = useState(place?.filters.favoritesOnly ?? false);
  const [agentsOnly, setAgentsOnly] = useState(place?.filters.agentsOnly ?? false);
  const [exporting, setExporting] = useState<Sound[] | null>(null);
  /** The ticked sounds while selecting, or null. Kept whole rather than as ids,
   *  so a sound stays ticked when a search or filter takes it off the list. */
  const [selected, setSelected] = useState<Map<string, Sound> | null>(null);
  const [addingToSet, setAddingToSet] = useState(false);
  // A sound deleted while it is ticked leaves the selection for good.
  const deleting = useHiddenStore((s) => s.ids);
  useEffect(() => {
    setSelected((was) => {
      const gone = was && [...was.keys()].filter((id) => deleting[`sound:${id}`]);
      return gone?.length ? new Map([...was!].filter(([id]) => !gone.includes(id))) : was;
    });
  }, [deleting]);
  const toggle = (sound: Sound) =>
    setSelected((was) => {
      const next = new Map(was);
      if (!next.delete(sound.id)) next.set(sound.id, sound);
      return next;
    });
  // In the URL so it survives opening a sound and coming back.
  const sortParam = searchParams.get("sort");
  const sort: SoundSort = SORTS.some((value) => value === sortParam) ? (sortParam as SoundSort) : "newest";
  const setSort = (next: SoundSort) => {
    const params = new URLSearchParams(searchParams);
    if (next === "newest") params.delete("sort");
    else params.set("sort", next);
    setSearchParams(params, { replace: true });
  };

  const { data: models } = useModels();
  const { data: tags } = useTags();
  const { data: projects } = useProjects();
  const project = projectId ? projects?.find((p) => p.id === projectId) : undefined;

  // The model dropdown only offers models in this category — there's no
  // sense letting an SFX page filter down to a music model, since it would
  // always come back empty.
  const categoryModels = useMemo(
    () => (listCategory ? (models ?? []).filter((m) => m.category === listCategory || (listCategory === "music" && m.browser_bytes && m.task === "sep")) : models ?? []),
    [models, listCategory],
  );
  const categoryModelIds = useMemo(
    () => categoryModels.map((m) => m.id),
    [categoryModels],
  );

  const modelNames = useMemo(
    () => new Map((models ?? []).map((e) => [e.id, e.name])),
    [models],
  );

  const query: SoundQuery = useMemo(
    () => ({
      q: sought || undefined,
      tag: tag === ALL ? undefined : tag,
      // `SoundQuery` has no category field of its own (a sound only carries
      // its model id), so a category page asks the server to match any model
      // in the category instead of filtering the page client-side — doing it
      // client-side silently dropped a category's sounds once they fell past
      // the first page of the *unfiltered* list.
      model: modelId === ALL ? undefined : modelId,
      models: modelId === ALL && listCategory ? categoryModelIds : undefined,
      favorite: favoritesOnly || undefined,
      project_id: projectId ?? undefined,
      source: agentsOnly ? "mcp" : undefined,
      sort: sort === "newest" ? undefined : sort,
    }),
    [sought, tag, modelId, favoritesOnly, agentsOnly, projectId, listCategory, categoryModelIds, sort],
  );

  // While `models` (the catalogue) hasn't loaded yet, `categoryModelIds` is
  // empty — querying with an empty `models` list would ask the server for
  // nothing instead of everything, flashing an empty state before the real
  // one loads. Wait for the catalogue on a category page.
  const modelsReady = !listCategory || Boolean(models);
  const { data, isLoading, isError, error, hasMore, loadingMore, moreFailed, loadMore, pages, onNear } = useSoundList(query, modelsReady, place);

  const listKey = JSON.stringify(query);
  // With the list it is in: a place in another list means nothing in this one.
  const row = useRef(place && { list: JSON.stringify(place.query), row: place.row });
  const leave = useEffectEvent(() => {
    places.set(entry, { filters: { kind: kindFilter, q, tag, modelId, favoritesOnly, agentsOnly }, query, pages, row: row.current?.list === listKey ? row.current.row : undefined });
  });
  useEffect(() => () => leave(), []);
  // Only for the list as it was left: a search made since starts at its top.
  const [back, setBack] = useState(place?.row && { list: JSON.stringify(place.query), row: place.row });
  const listed = Boolean(data?.items.length);
  useEffect(() => {
    if (listed) setBack(undefined);
  }, [listed]);

  const items = data?.items ?? [];
  const total = data?.total ?? items.length;
  /** The list as an export or a batch takes it: whole, up to their limit. */
  const [gathering, setGathering] = useState(false);
  const gather = async (then: (sounds: Sound[]) => void) => {
    setGathering(true);
    try {
      const page = await api.listSounds({ ...query, limit: MAX_SOUNDS, offset: 0 });
      then(page.items.filter((s) => !deleting[`sound:${s.id}`]));
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setGathering(false);
    }
  };
  // Previous / next in the bottom player walk the list on screen.
  const setQueue = usePlayerStore((s) => s.setQueue);
  useEffect(() => {
    if (data?.items && (!Source || projectId)) setQueue(data.items);
  }, [data?.items, setQueue, Source, projectId]);

  // The composer that lets a category page create directly from the list
  // view, instead of a trip to Generate — shares the same session Generate
  // and Console already share, so anything made here shows up wherever a
  // session is rendered next, exactly the way Console's did.
  const {
    models: sessionModels,
    modelsLoading: sessionModelsLoading,
    model: sessionModel,
    settings,
    patch,
    running,
    job,
    turns,
    jobs,
    cancelTurn,
    retryTurn,
    dismissTurn,
    blocker,
    submit,
    cancelCurrent,
    estimateS,
    estimateNote,
    projects: sessionProjects,
    projectId: sessionProjectId,
    changeProject,
    voices,
    voiceId,
    setVoiceId,
    llmEnabled,
    enhance,
    enhancing,
    enhanceError,
    enhanceVariations,
    applyVariation,
    canUndoEnhance,
    undoEnhance,
    writeLyrics,
    writingLyrics,
    lyricsError,
    startEdit,
  } = useGenerateSession({ kind: category });

  // The renders still in flight, as rows at the top of the list they are
  // about to join — the same pattern the Music studio uses, for the same
  // reason: the sound you just asked for is the one you are watching, and a
  // list that shows nothing until it lands reads as a page that ignored you.
  //
  // Filtered by the *turn's own* model rather than by the composer's current
  // one. The session is shared with Generate, the Console and the other
  // category pages, so a music render can perfectly well be in flight while
  // you are on the SFX page — and it belongs in the music list, not this one.
  const modelCategories = useMemo(
    () => new Map((models ?? []).map((m) => [m.id, m.category])),
    [models],
  );
  const pending = useMemo(
    () =>
      category
        ? turns.filter(
            (t) =>
              t.status === "pending" &&
              modelCategories.get(t.request.model) === category,
          )
        : [],
    [turns, modelCategories, category],
  );
  // A turn that failed used to vanish from this page with its pending row
  // — the only trace was a status pill elsewhere. It stays here as a card
  // until it is retried or dismissed.
  const failed = useMemo(
    () =>
      category
        ? turns.filter(
            (t) =>
              t.status === "error" &&
              modelCategories.get(t.request.model) === category,
          )
        : [],
    [turns, modelCategories, category],
  );

  // Scoped to this category alone — passing the full model list would let a
  // Music page's picker offer an SFX model, which is the exact mixing this
  // split was meant to end.
  const composerModels = useMemo(
    () => (category ? (sessionModels ?? []).filter((m) => m.category === category) : sessionModels),
    [sessionModels, category],
  );

  // If the shared session's current model belongs to a different category
  // (carried over from Generate, or from visiting another category page),
  // jump it to one in this category the moment there's one to jump to —
  // otherwise the composer would show a model the picker itself can't offer.
  useEffect(() => {
    if (!category || !composerModels?.length) return;
    if (sessionModel && sessionModel.category === category) return;
    const preferred = preferredModel(composerModels)!;
    patch({
      modelId: preferred.id,
      duration: clampDuration(preferred.defaults.duration_s, preferred),
      steps: preferred.defaults.steps ?? null,
      cfg: preferred.defaults.cfg ?? null,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only re-run when the category or its model list changes, not on every settings patch
  }, [category, composerModels, sessionModel]);

  const filtered =
    q || tag !== ALL || modelId !== ALL || favoritesOnly || agentsOnly || Boolean(projectId);

  const filterCount = [tag !== ALL, modelId !== ALL, favoritesOnly, agentsOnly, projectId].filter(Boolean).length;

  const clear = () => {
    setQ("");
    setTag(ALL);
    setModelId(ALL);
    setFavoritesOnly(false);
    setAgentsOnly(false);
    if (projectId) {
      const params = new URLSearchParams(searchParams);
      params.delete("project");
      setSearchParams(params, { replace: true });
    }
  };

  const title = project ? project.name : category ? t.titles[category] : t.title;

  const filters = (
    <>
      <FilterMenu
        label={t.tag}
        value={tag === ALL ? null : tag}
        anyLabel={t.anyTag}
        options={(tags ?? []).map((t) => ({ value: t.tag, label: t.tag, hint: String(t.count) }))}
        onChange={(v) => setTag(v ?? ALL)}
      />
      <FilterMenu
        label={t.model}
        value={modelId === ALL ? null : modelId}
        valueLabel={categoryModels.find((m: Model) => m.id === modelId)?.name}
        anyLabel={t.anyModel}
        options={categoryModels.map((m: Model) => ({ value: m.id, label: m.name }))}
        onChange={(v) => setModelId(v ?? ALL)}
      />
      <TogglePill
        pressed={favoritesOnly}
        onToggle={() => setFavoritesOnly((f) => !f)}
        icon={<StarIcon className={favoritesOnly ? "fill-current" : ""} />}
        label={t.favourites}
      />
      {!browser && <TogglePill
        pressed={agentsOnly}
        onToggle={() => setAgentsOnly((a) => !a)}
        icon={<BotIcon />}
        label={t.byAgents}
      />}
      {project && (
        <FilterChip
          label={fmt(t.projectFilter, { name: project.name })}
          onClear={() => {
            const params = new URLSearchParams(searchParams);
            params.delete("project");
            setSearchParams(params, { replace: true });
          }}
        />
      )}
      {filtered && (
        <Button variant="ghost" size="sm" onClick={clear} aria-label={t.clearFilters} className="h-9">
          {t.clear}
        </Button>
      )}
    </>
  );

  const created = (
    <>
      {Source && !projectId && data && (
        <p className="text-muted-foreground text-sm">{count(t.savedInBrowser, total)}</p>
      )}
      {/* ------------------------------------------------------------ filters */}
      {/* One row: search, then each filter as a small pill. A dropdown pill
          names its choice once one is made ("Tag · door"); a toggle pill is
          filled when on. A phone has room for one button, which opens them. */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-40 flex-1 medium:min-w-56">
          <SearchIcon
            className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
            aria-hidden="true"
          />
          <Label htmlFor="library-search" className="sr-only">
            {shared.search}
          </Label>
          <Input
            id="library-search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="h-10 pl-9 text-base md:text-base"
          />
        </div>
        {compact ? (
          <Popover>
            <PopoverTrigger asChild>
              <FilterButton label={t.filters} count={filterCount} countLabel={count(t.filtersOn, filterCount)} />
            </PopoverTrigger>
            <PopoverContent side="bottom" align="end" className="flex w-64 flex-col items-start gap-2">
              {filters}
            </PopoverContent>
          </Popover>
        ) : (
          filters
        )}
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {!browser && items.length > 0 && (
            <>
              <Button variant="outline" size="sm" className="h-9" data-tour="lib-select" aria-pressed={selected !== null} onClick={() => setSelected(selected ? null : new Map())}>
                <CheckIcon />
                {t.select}
              </Button>
              <Button variant="outline" size="sm" className="h-9" disabled={gathering} onClick={() => void gather(setExporting)}>
                <DownloadIcon />
                {total > MAX_SOUNDS ? fmt(t.exportFirst, { n: MAX_SOUNDS }) : t.export}
              </Button>
            </>
          )}
          {!browser && !selected && can.filesystem && (
            <Button variant="outline" size="sm" className="h-9" data-tour="lib-batch" asChild>
              <Link to="/library/batch">{t.batch}</Link>
            </Button>
          )}
          {exporting && <SoundExportDialog sounds={exporting} onClose={() => setExporting(null)} />}
          {addingToSet && selected && (
            <AddToSetDialog sounds={[...selected.values()]} onClose={() => setAddingToSet(false)} onDone={() => setSelected(null)} />
          )}
          <SortMenu compact={compact} value={sort} options={SORTS.map((value) => ({ value, label: t.sort[value] }))} onChange={setSort} />
        </div>
      </div>

      {selected && (
        <div className="bg-card border-border sticky top-0 z-10 flex flex-wrap items-center gap-2 rounded-lg border px-3 py-2">
          <span role="status" className="mr-auto text-sm">
            {count(t.selected, selected.size)}
            {selected.size > MAX_SET_SOUNDS && (
              <span className="text-muted-foreground">
                {" · "}
                {selected.size > MAX_SOUNDS ? fmt(t.exportLimit, { n: MAX_SOUNDS }) : fmt(t.setLimit, { n: MAX_SET_SOUNDS })}
              </span>
            )}
          </span>
          <Button variant="ghost" size="sm" disabled={gathering} onClick={() => void gather((all) => setSelected((was) => was && new Map([...was, ...all.map((s) => [s.id, s] as const)])))}>
            {total > MAX_SOUNDS ? fmt(t.selectFirst, { n: MAX_SOUNDS }) : t.selectAll}
          </Button>
          <Button variant="outline" size="sm" disabled={!selected.size || selected.size > MAX_SET_SOUNDS} onClick={() => setAddingToSet(true)}>
            <LayersIcon />
            {sets.addToSet}
          </Button>
          <Button variant="outline" size="sm" disabled={!selected.size || selected.size > MAX_SOUNDS} onClick={() => setExporting([...selected.values()])}>
            <DownloadIcon />
            {t.export}
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={!selected.size || selected.size > MAX_SOUNDS}
            onClick={() => navigate("/library/batch", { state: { sound_ids: [...selected.keys()] } satisfies BatchState })}
          >
            {t.batch}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setSelected(null)}>
            {t.doneSelecting}
          </Button>
        </div>
      )}

      {/* -------------------------------------------------------------- list */}
      {isLoading || !modelsReady ? (
        <div className="grid gap-3">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      ) : isError ? (
        <EmptyState tone="error" title={t.loadFailed}>
          {error instanceof Error ? error.message : shared.unknownError}
        </EmptyState>
      ) : !items.length && !pending.length && !failed.length ? (
        <EmptyState
          action={
            filtered || browser ? undefined : category ? (
              <Button variant="outline" size="sm" onClick={focusPrompt}>
                {t.emptyStart[category]}
              </Button>
            ) : (
              <Button asChild variant="outline" size="sm">
                <Link to={listCategory ? `/library/${listCategory === "voice" ? "speech" : listCategory}` : "/create"}>{t.create}</Link>
              </Button>
            )
          }
        >
          {filtered ? (
            <p className="text-sm">
              {rich(t.noMatches, {
                clear: (c) => (
                  <button
                    type="button"
                    onClick={clear}
                    className="text-foreground underline underline-offset-4"
                  >
                    {c}
                  </button>
                ),
              })}
            </p>
          ) : (
            <>
              <p className="text-foreground text-sm font-medium">{t.empty}</p>
              {(browser || category) && (
                <p className="max-w-xs text-sm">{browser ? t.emptyBrowser : t.emptyExample[category!]}</p>
              )}
            </>
          )}
        </EmptyState>
      ) : (
        <div className="grid grid-cols-1 gap-2">
          {failed.map((turn) => (
            <FailureCard
              key={turn.id}
              failure={turn.failure}
              error={turn.error}
              context={`${turn.request.prompt.trim() || t.newSound} · ${modelNames.get(turn.request.model) ?? turn.request.model}`}
              onRetry={turn.request.edit ? undefined : () => retryTurn(turn)}
              onDismiss={() => dismissTurn(turn.id)}
            />
          ))}
          {pending.map((turn) => (
            <PendingSoundRow
              key={turn.id}
              label={turn.request.prompt.trim() || t.newSound}
              sublabel={modelNames.get(turn.request.model) ?? turn.request.model}
              job={turn.jobId ? (jobs[turn.jobId] ?? null) : null}
              onCancel={() => cancelTurn(turn)}
            />
          ))}
          {items.length > 0 && (
            <ul data-tour="lib-sounds" aria-label={t.list} className="@container -mx-2 grid gap-px">
          <LongList
            key={listKey}
            items={items}
            rowHeight={73}
            onEnd={hasMore && !loadingMore && !moreFailed ? loadMore : undefined}
            start={back?.list === listKey ? back.row : undefined}
            onPlace={(now) => void (row.current = { list: listKey, row: now })}
            onNear={onNear}
          >
          {(sound, i) => (
            <SoundCard
              key={sound.id}
              track
              // Extend / Cover are music-only. The Music page has the composer
              // the edit lands in; elsewhere (the combined Library) the edit is
              // set up in the shared session and the Music page opens with it.
              onEdit={
                modelCategories.get(sound.model) !== "music"
                  ? undefined
                  : category === "music"
                    ? startEdit
                    : (kind, s) => {
                        startEdit(kind, s);
                        // The Music page reads the same ?sort=, so the list
                        // you were looking at keeps its order.
                        navigate({
                          pathname: "/library/music",
                          search: sort === "newest" ? "" : `?sort=${sort}`,
                        });
                      }
              }
              sound={sound}
              selection={selected ? { selected: selected.has(sound.id), onToggle: () => toggle(sound) } : undefined}
              modelName={modelNames.get(sound.model)}
              className={i < 9 ? "animate-in fade-in-0 slide-in-from-bottom-1 duration-300 fill-mode-both" : undefined}
              style={i < 9 ? { animationDelay: `${i * 30}ms` } : undefined}
              onReuse={browser && modelCategories.get(sound.model) === "utility" ? undefined : (s) => {
                setPrefill(prefillFromSound(s));
                const kind = modelCategories.get(s.model);
                navigate(browser ? "/library/" + (kind === "voice" ? "speech" : kind) : "/chat");
              }}
            />
          )}
          </LongList>
            </ul>
          )}
          {loadingMore && <Skeleton className="h-16 w-full" />}
          {moreFailed && (
            <Button variant="outline" size="sm" className="justify-self-center" onClick={loadMore}>
              {shared.tryAgain}
            </Button>
          )}
        </div>
      )}

    </>
  );

  return (
    /*
     * At least a viewport tall, as a flex column, so the composer below is
     * pinned to the bottom of the screen rather than to the bottom of the
     * results.
     *
     * `sticky bottom-0` alone could not do that. Sticky only holds an element
     * against the scrollport while it *would otherwise* have scrolled past —
     * and the composer is the last child, so on a short page (one result, an
     * empty search, a category you have not used yet) its natural position is
     * already on screen and it simply sits there, floating in the middle with
     * dead space under it. Giving the column a viewport-height floor puts that
     * natural position at the bottom of the screen, and the sticky behaviour
     * still does its job once the list is long enough to scroll.
     *
     * The subtraction is the shell's header (h-12) plus `main`'s own py-6.
     */
    <div className="flex min-h-[calc(100svh-6rem)] flex-col gap-5">
      {project ? (
        <CollectionHeader project={project} sounds={items} whole={!hasMore && !loadingMore && !moreFailed} />
      ) : (
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="max-w-2xl" data-tour="lib-header">
            <h1 className="font-heading text-3xl font-semibold tracking-tight">{title}</h1>
            {!Source && data && (
              <p className="text-muted-foreground mt-1 text-base">{count(t.total, total)}</p>
            )}
          </div>
        </div>
      )}

      {/* Kinds as tabs, the way a music app's library splits Songs from the
          rest; the filter row below narrows within the tab. */}
      {!category && !project && (
        <LibraryKindChips
          value={kindFilter}
          onChange={(k) => {
            setKindFilter(k);
            setModelId(ALL);
          }}
        />
      )}

      {Source && !projectId ? (
        <Source category={listCategory} sounds={data?.items} total={data?.total} running={running}>{created}</Source>
      ) : created}

      {/* ---------------------------------------------------------- composer */}
      {/* Only on a category page — the unfiltered library (a project's view
          across every category) has no one category to default the model
          picker to, so it stays a browse-only page. See the sticky/clip
          comment on this same composer in routes/generate.tsx; it applies
          unchanged here. */}
      {category && (
        <div
          // `mt-auto` is what actually pushes it down in the column above:
          // whichever branch rendered the results (a grid, an empty state, a
          // skeleton) does not have to remember to grow.
          // `-mb-6 pb-6` is the vertical twin of the `-mx-3 px-3` bleed
          // beside it: `main` has 24px of bottom padding, and without pulling
          // through it the composer would rest 24px above the window edge on a
          // short page while sitting flush against it on a long one.
          className="from-background via-background sticky z-20 mt-auto expanded:hidden -mx-3 -mb-6 overflow-x-clip [overflow-clip-margin:12px] bg-gradient-to-t via-75% to-transparent px-3 pt-6 pb-6 transition-[bottom]"
          // Desktop scrolls inside the panel, which already ends above the
          // player; only the narrow, window-scrolled layout needs the offset.
          // On a phone it also clears the tab bar, which sits under the player.
          style={{
            bottom: isDesktop
              ? 0
              : `calc(${nowPlaying ? PLAYER_DOCK_HEIGHT_PX : 0}px + var(--tabbar-h, 0px))`,
          }}
        >
          {/* Capped and centred: a prompt box the full width of the list is
              a long line to read and a long way to the Generate button. */}
          <div className="mx-auto w-full max-w-3xl">
          {browser && !sessionModelsLoading && !composerModels?.length ? <BrowserModelUnavailable /> : <GenerateComposer
            kind={category}
            settings={settings}
            onChange={patch}
            models={composerModels}
            modelsLoading={sessionModelsLoading}
            model={sessionModel}
            running={running}
            job={job}
            blocker={blocker}
            onSubmit={submit}
            onCancel={cancelCurrent}
            estimateS={estimateS}
            estimateNote={estimateNote}
            projects={sessionProjects}
            projectId={sessionProjectId}
            onChangeProject={changeProject}
            voices={voices}
            voiceId={voiceId}
            onChangeVoice={setVoiceId}
            enhance={{
              enabled: llmEnabled,
              pending: enhancing,
              error: enhanceError,
              variations: enhanceVariations,
              canUndo: canUndoEnhance,
              run: enhance,
              apply: applyVariation,
              undo: undoEnhance,
            }}
            lyricsAssist={{
              enabled: llmEnabled,
              pending: writingLyrics,
              error: lyricsError,
              write: writeLyrics,
            }}
          />}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * `/music/library`: every piece of music on the site in one list, filterable
 * by kind and by model.
 *
 * Filters live in the query string (`?kind=song&model=audiocpp-ace-step`) so a
 * filtered view can be linked, but only the unfiltered page is prerendered:
 * the genre pages are the cuts meant for search.
 */

import { useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { SeoHead, breadcrumbJsonLd } from "@/components/seo-head";
import { useSiteAudio } from "@/components/site/site-tracks";
import { cn } from "@/lib/utils";
import { matchesWords, queryWords } from "@/lib/match-words";
import {
  AlbumStack,
  MUSIC_KIND_LABELS,
  MusicFrame,
  MusicItemList,
  publishedFamilies,
  useMusicItems,
} from "./shared";
import type { MusicKind } from "./shared";

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "focus-visible:ring-ring/50 rounded-full px-3 py-1.5 text-sm outline-none transition-colors focus-visible:ring-3",
        active
          ? "bg-foreground text-background"
          : "text-muted-foreground hover:text-foreground ring-border ring-1 ring-inset hover:bg-(--nav-glass-hover)",
      )}
    >
      {children}
    </button>
  );
}

export function MusicLibraryPage() {
  const items = useMusicItems();
  const [params, setParams] = useSearchParams();
  const kind = params.get("kind") as MusicKind | null;
  const model = params.get("model");
  const query = params.get("q") ?? "";
  const words = queryWords(query);

  const kinds = (Object.keys(MUSIC_KIND_LABELS) as MusicKind[]).filter((k) => items.some((i) => i.kind === k));
  const models = [...new Map(items.map((i) => [i.modelId, i.modelLabel])).entries()];
  const shown = items.filter((i) => (!kind || i.kind === kind) && (!model || i.modelId === model)
    && matchesWords(`${i.title} ${i.genre} ${i.prompt}`, words));
  const player = useSiteAudio(shown);
  useEffect(() => {
    if (!player.current && (player.playing || player.duration)) player.close();
  }, [player.current, player.playing, player.duration, player.close]);

  const set = (key: "kind" | "model" | "q", value: string | null) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true, preventScrollReset: true });
  };

  return (
    <MusicFrame player={player} items={items}>
      <SeoHead
        title={`AI music library: ${items.length} tracks with prompts | Mirli`}
        description={`Every track made with Mirli in one list: songs, instrumentals, style samples and game music from ${models.length} open models, each with the exact prompt behind it.`}
        path="/music/library"
        jsonLd={[
          breadcrumbJsonLd([
            { name: "Music", path: "/music" },
            { name: "Library", path: "/music/library" },
          ]),
        ]}
      />

      <header className="record-catalog">
        <div className="w-full min-w-0">
        <p className="label-caps text-muted-foreground">
          {items.length} tracks · {models.length} models
        </p>
        <h1 className="mt-3 text-4xl leading-none sm:text-5xl">Music library</h1>
        <input type="search" value={query} onChange={e => set("q", e.target.value)}
          className="bg-background/80 mt-6 w-full max-w-xl rounded-xl border px-4 py-3 text-base"
          placeholder="Search tracks, genres and prompts" aria-label="Search tracks, genres and prompts" />
        <nav className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm" aria-label="Genres">
          {publishedFamilies().map(f => (
            <Link key={f.slug} to={`/music/genre/${f.slug}`} className="underline-offset-4 hover:underline">
              {f.name}
            </Link>
          ))}
        </nav>
        </div>
        <AlbumStack items={items} />
      </header>

      <div className="mt-8 grid gap-3">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by kind">
          <Chip active={!kind} onClick={() => set("kind", null)}>
            Everything
          </Chip>
          {kinds.map((k) => (
            <Chip key={k} active={kind === k} onClick={() => set("kind", kind === k ? null : k)}>
              {MUSIC_KIND_LABELS[k]}
            </Chip>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by model">
          <Chip active={!model} onClick={() => set("model", null)}>
            Any model
          </Chip>
          {models.map(([id, label]) => (
            <Chip key={id} active={model === id} onClick={() => set("model", model === id ? null : id)}>
              {label}
            </Chip>
          ))}
        </div>
        <p className="readout text-muted-foreground" aria-live="polite">
          {shown.length === items.length ? `${items.length} tracks` : `${shown.length} of ${items.length} tracks`}
        </p>
      </div>

      <div className="mt-4">
        {shown.length ? (
          <MusicItemList items={shown} />
        ) : (
          <p className="text-muted-foreground border-border/60 border-t py-10 text-sm">
            No matching tracks.{" "}
            <button type="button" className="text-foreground underline underline-offset-4" onClick={() => setParams({})}>
              Clear filters
            </button>
            .
          </p>
        )}
      </div>
    </MusicFrame>
  );
}

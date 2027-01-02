/**
 * Sounds from the whole library that match a search, as track rows. Used by
 * `/sfx` and `/sfx/library` under their collection search.
 */

import { useDeferredValue, useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  SiteDock,
  SiteTrackList,
  SiteTrackRow,
  useSiteAudio,
  type SiteTrack,
} from "@/components/site/site-tracks";
import {
  getLibrarySub,
  libraryCategoryLabel,
  libraryCover,
  libraryFileUrl,
  librarySoundPath,
  librarySoundTitle,
  librarySubName,
} from "@/content/sfx/library";
import { loadLibrarySearch, searchLibrary, type LibraryHit, type LibrarySearchIndex } from "@/content/sfx/library-search";
import { coverThumb } from "@/content/sfx/types";
import { useMessages } from "@/i18n/context";
import { fmt } from "@/i18n/format";
import { assetUrl } from "@/lib/asset-url";
import { formatDuration } from "@/lib/format";
import { DownloadIcon } from "@/lib/icons";
import { queryWords } from "@/lib/match-words";

/** Rows per page. */
const PAGE = 20;

export interface LibrarySearch {
  hits: LibraryHit[];
  /** The index is on its way. */
  loading: boolean;
  /** The index did not load, so no hits says nothing. Typing tries again. */
  failed: boolean;
  /** Fetch the index ahead of the first letter, when the box gets focus. */
  warm: () => void;
}

export function useLibrarySearch(query: string): LibrarySearch {
  const [index, setIndex] = useState<LibrarySearchIndex | null>(null);
  const [failed, setFailed] = useState(false);
  const deferred = useDeferredValue(query);
  const wanted = query.trim() !== "";
  useEffect(() => {
    if (!wanted || index) return;
    let live = true;
    loadLibrarySearch().then(
      (i) => {
        if (!live) return;
        setIndex(i);
        setFailed(false);
      },
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, [wanted, index, query]);
  const hits = useMemo(() => (index ? searchLibrary(index, queryWords(deferred)) : []), [index, deferred]);
  return { hits, loading: wanted && !index && !failed, failed: wanted && !index && failed, warm: () => void loadLibrarySearch().catch(() => {}) };
}

function Cover({ hit }: { hit: LibraryHit }) {
  return (
    <img
      src={assetUrl(coverThumb(libraryCover(hit.category, hit.sub)))}
      alt=""
      width={96}
      height={96}
      className="size-full object-cover"
      loading="lazy"
      decoding="async"
    />
  );
}

function groupName(hit: LibraryHit): string {
  const found = getLibrarySub(hit.category, hit.sub);
  return found ? librarySubName(found.sub) : hit.sub;
}

/** The matching sounds under a heading. The count is read out as it changes, so
 *  its element stays; the list starts again with each new search. */
export function LibraryResults({ query, hits, title }: { query: string; hits: LibraryHit[]; title: string }) {
  const count = hits.length.toLocaleString("en-US");
  return (
    <>
      <p className="sr-only" aria-live="polite">{hits.length ? `${title}: ${count}` : ""}</p>
      {hits.length > 0 && (
        <section className="mt-8" aria-labelledby="library-results">
          <div className="mb-2 flex items-baseline justify-between gap-4">
            <h2 id="library-results" className="label-caps text-muted-foreground">{title}</h2>
            <span className="readout text-muted-foreground" aria-hidden="true">{count}</span>
          </div>
          <ResultList key={queryWords(query).join(" ")} hits={hits} />
        </section>
      )}
    </>
  );
}

/** Its page and its player belong to one search. */
function ResultList({ hits }: { hits: LibraryHit[] }) {
  const t = useMessages().tracks.samples;
  const [pages, setPages] = useState(1);
  const visible = useMemo(() => hits.slice(0, pages * PAGE), [hits, pages]);
  const queue = useMemo<SiteTrack[]>(
    () =>
      visible.map((h) => ({
        id: h.id,
        title: librarySoundTitle(h),
        sub: `${libraryCategoryLabel(h.category)} · ${groupName(h)}`,
        url: libraryFileUrl(h.key),
        tile: <Cover hit={h} />,
        href: librarySoundPath(h.category, h.sub, h),
        durationS: h.durationS,
      })),
    [visible],
  );
  const audio = useSiteAudio(queue);

  return (
    <>
      {audio.element}
      <SiteDock audio={audio} />
      <SiteTrackList>
        {visible.map((h) => {
          const name = librarySoundTitle(h);
          return (
            <SiteTrackRow
              key={h.id}
              tile={<Cover hit={h} />}
              title={name}
              href={librarySoundPath(h.category, h.sub, h)}
              log={groupName(h)}
              model={libraryCategoryLabel(h.category)}
              length={formatDuration(h.durationS)}
              isCurrent={audio.current?.id === h.id}
              playing={audio.playing}
              onPlay={() => audio.toggle(h.id)}
              actions={
                <Button variant="ghost" size="icon-sm" asChild>
                  <a href={libraryFileUrl(h.key)} download={`${h.id}.mp3`} aria-label={fmt(t.download, { title: name })}>
                    <DownloadIcon />
                  </a>
                </Button>
              }
            />
          );
        })}
      </SiteTrackList>
      {hits.length > visible.length && (
        <div className="mt-6 flex justify-center">
          <Button variant="outline" onClick={() => setPages((p) => p + 1)}>
            {fmt(t.showMore, { count: Math.min(PAGE, hits.length - visible.length) })}
          </Button>
        </div>
      )}
    </>
  );
}

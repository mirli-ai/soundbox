import { TryPrompt } from "@/components/site/try-prompt";
/**
 * `/sfx/library/:category/:slug`: one subcategory of the sound library as the
 * /sfx collection page's track rows, each with play, the prompt, copy and an
 * MP3 download.
 *
 * The header, counts and rail come from the index snapshot, so they are in the
 * prerendered HTML. The items load from R2 once the page is in the browser:
 * a list can run to hundreds of sounds and keeps growing without a site build.
 * Rows show a page at a time.
 *
 * One-shots come as several takes of one sound, sharing a `group`; a group is
 * one row with a take switch under its prompt, as a /sfx sample switches
 * between models.
 */

import { useMemo, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { ArrowRightIcon, AudioLinesIcon, DownloadIcon, LayoutGridIcon, LibraryIcon, SearchIcon } from "@/lib/icons";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CopyButton } from "@/components/docs-primitives";
import { MarketingLink } from "@/components/marketing-link";
import { SeoHead, breadcrumbJsonLd } from "@/components/seo-head";
import { TakeChips } from "@/components/sfx/sample-list";
import { SitePanel } from "@/components/site/site-frame";
import {
  SiteCollectionHeader,
  SiteDock,
  SitePlayButton,
  SiteRail,
  SiteRailLayout,
  SiteTrackList,
  SiteTrackRow,
  useSiteAudio,
  type SiteAudio,
  type SiteRailGroup,
  type SiteTrack,
} from "@/components/site/site-tracks";
import { assetUrl } from "@/lib/asset-url";
import { COVER_SIZE, coverCard, coverThumb } from "@/content/sfx/types";
import { formatBytes, formatDuration } from "@/lib/format";
import { creatorHref } from "@/lib/marketing-links";
import {
  LIBRARY_TRAIL,
  LICENCE_NAME,
  getLibrarySub,
  libraryCategoryLabel,
  libraryCount,
  libraryCover,
  libraryFileName,
  libraryFileUrl,
  libraryPath,
  librarySoundPath,
  librarySoundTitle,
  librarySubName,
  useLibraryList,
  type LibraryCategory,
  type LibraryItem,
  type LibrarySubcategory,
} from "@/content/sfx/library";

/** Rows per page. */
const PAGE = 40;

/** One row: a sound, or the takes of one one-shot. */
interface LibraryRowData {
  key: string;
  takes: LibraryItem[];
}

function groupRows(items: LibraryItem[]): LibraryRowData[] {
  const rows = new Map<string, LibraryRowData>();
  for (const item of items) {
    const key = item.group ?? item.id;
    const row = rows.get(key);
    if (row) row.takes.push(item);
    else rows.set(key, { key, takes: [item] });
  }
  return [...rows.values()];
}

function haystack(item: LibraryItem): string {
  return `${item.title} ${item.prompt} ${(item.tags ?? []).join(" ")}`.toLowerCase();
}

/** The subcategory cover at row size: every row in a list shares it, as on
 *  Epidemic's category pages. */
function CoverThumb({ cover }: { cover: string }) {
  return (
    <img
      src={assetUrl(coverThumb(cover))}
      alt=""
      width={96}
      height={96}
      className="size-full object-cover"
      loading="lazy"
      decoding="async"
    />
  );
}

function LibraryRow({
  row,
  audio,
  cover,
  category,
  subSlug,
}: {
  row: LibraryRowData;
  audio: SiteAudio;
  cover: string;
  category: string;
  subSlug: string;
}) {
  const [picked, setPicked] = useState<string | null>(null);
  // Whatever the dock plays wins, so next/previous moves the switch with it.
  const playing = row.takes.find((t) => t.id === audio.current?.id);
  const take = playing ?? row.takes.find((t) => t.id === picked) ?? row.takes[0];
  const log = ["MP3", formatBytes(take.bytes), take.loop ? "loop" : null].filter(Boolean).join(" · ");

  const select = (id: string) => {
    setPicked(id);
    if (playing && audio.playing) audio.toggle(id);
  };

  return (
    <SiteTrackRow
      id={row.key}
      tile={<CoverThumb cover={cover} />}
      title={librarySoundTitle(take)}
      href={librarySoundPath(category, subSlug, take)}
      log={log}
      detail={
        <>
          <p className="text-muted-foreground/80 line-clamp-2 font-mono text-[11px] leading-relaxed" title={take.prompt}>
            {take.prompt}
          </p>
          {row.takes.length > 1 && (
            <TakeChips
              label={`Takes of ${take.title}`}
              options={row.takes.map((t, i) => ({ key: t.id, label: `Take ${i + 1}` }))}
              selected={take.id}
              onSelect={select}
            />
          )}
        </>
      }
      // The subcategory is every row's first tag, and the page heading already says it.
      model={(take.tags ?? []).filter((t) => t !== take.subcategory).slice(0, 3).join(", ")}
      length={formatDuration(take.duration_s)}
      isCurrent={Boolean(playing)}
      playing={audio.playing}
      onPlay={() => audio.toggle(take.id)}
      actions={
        <>
          <><TryPrompt kind="sfx" prompt={take.prompt} /><CopyButton value={take.prompt} label="Copy prompt" className="shrink-0" /></>
          <Button variant="ghost" size="icon-sm" asChild>
            <a href={libraryFileUrl(take.key)} download={libraryFileName(take)} aria-label={`Download ${take.title}`}>
              <DownloadIcon />
            </a>
          </Button>
        </>
      }
    />
  );
}

function railGroups(category: LibraryCategory, current: LibrarySubcategory): SiteRailGroup[] {
  return [
    {
      heading: "Library",
      links: [
        { href: "/sfx/library/", label: "All groups", icon: LibraryIcon },
        { href: "/sfx/", label: "All sound effects", icon: LayoutGridIcon },
      ],
    },
    {
      heading: libraryCategoryLabel(category.category),
      links: category.subcategories
        .filter((s) => s.slug !== current.slug)
        .map((s) => ({ href: `${libraryPath(category.category, s.slug)}/`, label: librarySubName(s), icon: AudioLinesIcon })),
    },
  ];
}

function LibraryListBody({ category, sub }: { category: LibraryCategory; sub: LibrarySubcategory }) {
  const list = useLibraryList(sub);
  const [query, setQuery] = useState("");
  const [pages, setPages] = useState(1);
  const needle = query.trim().toLowerCase();
  const name = librarySubName(sub);
  const label = libraryCategoryLabel(category.category);
  const cover = libraryCover(category.category, sub.slug);

  const rows = useMemo(() => {
    const items = list.status === "ready" ? list.items : [];
    const all = groupRows(items);
    return needle ? all.filter((r) => r.takes.some((t) => haystack(t).includes(needle))) : all;
  }, [list, needle]);
  const groupCount = useMemo(() => (list.status === "ready" ? groupRows(list.items).length : 0), [list]);
  const visible = rows.slice(0, pages * PAGE);

  const queue = useMemo<SiteTrack[]>(
    () =>
      rows.flatMap((r) =>
        r.takes.map((t) => ({
          id: t.id,
          title: t.title,
          sub: `${label} · ${name}`,
          url: libraryFileUrl(t.key),
          tile: <CoverThumb cover={cover} />,
          durationS: t.duration_s,
        })),
      ),
    [rows, label, name, cover],
  );
  const audio = useSiteAudio(queue);
  const first = queue[0];

  return (
    <>
      {audio.element}
      <SiteDock audio={audio} />
      <SeoHead
        title={`${name} ${label.toLowerCase()} sound effects: ${libraryCount(category.category, sub.count)} to download | Mirli`}
        description={`${libraryCount(category.category, sub.count)} of ${name.toLowerCase()} ${label.toLowerCase()} made with Mirli. Play each one with the prompt that made it and download the MP3.`}
        path={libraryPath(category.category, sub.slug)}
        image={coverCard(cover)}
        imageAlt={`Cover art for Mirli's ${name.toLowerCase()} ${label.toLowerCase()} sounds`}
        jsonLd={[
          breadcrumbJsonLd([
            ...LIBRARY_TRAIL.map((c) => ({ name: c.label, path: c.to })),
            { name, path: libraryPath(category.category, sub.slug) },
          ]),
        ]}
      />

      <SiteCollectionHeader
        tile={
          <img
            src={assetUrl(cover)}
            alt=""
            width={COVER_SIZE.width}
            height={COVER_SIZE.height}
            fetchPriority="high"
            decoding="async"
            className="size-full object-cover"
          />
        }
        kicker={label}
        title={name}
        log={`${libraryCount(category.category, sub.count)} · MP3 · ${LICENCE_NAME}`}
      >
        <SitePlayButton
          size="icon-lg"
          playing={Boolean(first && audio.current && audio.playing)}
          onClick={() => first && audio.toggle(audio.current?.id ?? first.id)}
          label={name}
        />
        <Button size="sm" asChild>
          <MarketingLink href={creatorHref("sfx", rows[0]?.takes[0]?.prompt)}>Generate your own</MarketingLink>
        </Button>
      </SiteCollectionHeader>

      <div className="relative mb-4">
        <SearchIcon
          className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
          aria-hidden="true"
        />
        <Input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPages(1);
          }}
          placeholder={`Filter ${name.toLowerCase()}`}
          aria-label={`Filter ${name}`}
          className="pl-9"
        />
      </div>

      {list.status === "loading" && <p className="readout text-muted-foreground py-6">Loading…</p>}
      {list.status === "error" && <p className="readout text-muted-foreground py-6">List unavailable</p>}
      {list.status === "ready" && (
        <p className="readout text-muted-foreground mb-2" aria-live="polite">
          {needle ? `${rows.length} of ${groupCount} sounds` : `${rows.length} sounds`}
          {rows.length > visible.length ? ` · showing ${visible.length}` : ""}
        </p>
      )}
      {list.status === "ready" && rows.length === 0 && (
        <p className="text-muted-foreground py-6 text-sm">No matches</p>
      )}

      <SiteTrackList>
        {visible.map((row) => (
          <LibraryRow
            key={row.key}
            row={row}
            audio={audio}
            cover={cover}
            category={category.category}
            subSlug={sub.slug}
          />
        ))}
      </SiteTrackList>

      {rows.length > visible.length && (
        <div className="mt-6 flex justify-center">
          <Button variant="outline" onClick={() => setPages((p) => p + 1)}>
            Show {Math.min(PAGE, rows.length - visible.length)} more
          </Button>
        </div>
      )}

      <footer className="text-muted-foreground mt-14 flex flex-wrap items-center gap-x-4 gap-y-2 py-8 text-sm">
        <Link to="/sfx/library" className="hover:text-foreground inline-flex items-center gap-1">
          Sound library
          <ArrowRightIcon className="size-3.5" aria-hidden="true" />
        </Link>
        <Link to="/sfx" className="hover:text-foreground">
          Sound effect collections
        </Link>
      </footer>
    </>
  );
}

export function SfxLibraryListPage() {
  const { category: categoryId, slug } = useParams();
  const found = getLibrarySub(categoryId, slug);
  if (!found) return <Navigate to="/sfx/library" replace />;
  const { category, sub } = found;

  return (
    <div className="text-foreground">
      <SiteRailLayout>
        <SiteRail groups={railGroups(category, sub)} />
        <SitePanel>
          <main className="min-w-0 px-4 pb-28 md:pb-12 lg:px-8">
            <div className="mx-auto w-full max-w-5xl">
              {/* Keyed so moving to a sibling starts at page one with an empty filter. */}
              <LibraryListBody key={`${category.category}/${sub.slug}`} category={category} sub={sub} />
            </div>
          </main>
        </SitePanel>
      </SiteRailLayout>
    </div>
  );
}

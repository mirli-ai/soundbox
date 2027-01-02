/**
 * A book's page on the listening side: cover, credits, blurb, a details
 * block, the table of contents, Listen/Resume and Preview, bookmarks, more in
 * the series, and publishing (store checklist and exports).
 */

import { useMemo, useState } from "react";
import { BookmarkIcon, ChevronRightIcon, HeadphonesIcon, MoreHorizontalIcon, PencilIcon, PlayIcon } from "@/lib/icons";
import { Link, useParams } from "react-router-dom";

import { appIntl, count, useText } from "@/i18n/app";
import { listenText } from "@/i18n/en/app/listen";
import { fmt } from "@/i18n/format";
import { BookTile } from "@/components/listen/book-tile";
import { BookmarkList } from "@/components/listen/bookmark-list";
import { ListenCover } from "@/components/listen/listen-cover";
import { PublishPanel } from "@/components/listen/publish-panel";
import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { clock, formatLength } from "@/lib/listen-api";
import { useListenPlayer } from "@/lib/listen-player-store";
import { useListenManifest, useMarkFinished, useShelf } from "@/lib/listen-queries";
import type { ListenManifest } from "@/lib/listen-types";
import { cn } from "@/lib/utils";

const TOC_COLLAPSED = 8;

function languageName(code: string): string {
  try {
    return new Intl.DisplayNames(appIntl(), { type: "language" }).of(code) ?? code;
  } catch {
    return code;
  }
}

function formatDate(date: string | null): string | null {
  if (!date) return null;
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return date;
  return d.toLocaleDateString(appIntl(), { year: "numeric", month: "long", day: "numeric" });
}

/** "Narrated by X" plus the cast's voices, the detail page's credit line. */
function narratedBy(m: ListenManifest, unnamed: string): { narrator: string; voices: string[] } {
  const narrator = m.book.narrator ?? m.cast[0]?.voice_name ?? unnamed;
  const voices = [...new Set(m.cast.slice(1).map((c) => c.voice_name).filter((v): v is string => Boolean(v)))];
  return { narrator, voices };
}

export function ListenBookPage() {
  const text = useText(listenText);
  const t = text.book;
  const { id = "" } = useParams();
  const manifest = useListenManifest(id);
  const shelf = useShelf();
  const finish = useMarkFinished(id);
  const open = useListenPlayer((s) => s.open);
  const current = useListenPlayer((s) => (s.manifest?.book.id === id ? s : null));
  const [showAll, setShowAll] = useState(false);

  const m = manifest.data;
  const seriesBooks = useMemo(
    () =>
      m?.book.series
        ? (shelf.data ?? [])
            .filter((b) => b.series === m.book.series)
            .sort((a, b) => (a.series_index ?? 0) - (b.series_index ?? 0))
        : [],
    [m, shelf.data],
  );
  const byAuthor = useMemo(
    () =>
      m?.book.author
        ? (shelf.data ?? []).filter((b) => b.author === m.book.author && b.id !== m.book.id && b.series !== m.book.series)
        : [],
    [m, shelf.data],
  );

  if (manifest.isLoading) {
    return (
      <div className="flex gap-6">
        <Skeleton className="aspect-square w-56 rounded-md" />
        <div className="flex-1 space-y-3">
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-4 w-1/3" />
        </div>
      </div>
    );
  }
  if (manifest.isError || !m) {
    return (
      <EmptyState tone="error" title={t.openFailed}>
        {manifest.error?.message ?? text.notFound}
      </EmptyState>
    );
  }

  const playable = m.chapters.some((c) => c.audio_url);
  const progress = m.progress;
  const resumeAt = progress && !progress.finished_at ? progress.book_position_s : 0;
  const started = resumeAt > 1;
  const remaining = Math.max(0, m.duration_s - resumeAt);
  const { narrator, voices } = narratedBy(m, t.narrator);
  const chapters = showAll ? m.chapters : m.chapters.slice(0, TOC_COLLAPSED);
  const playingChapter = current?.manifest?.chapters[current.chapterIndex]?.id ?? null;

  const listen = () => open(m, { autoplay: true, expand: true });
  const preview = () => m.sample && open(m, { preview: m.sample, autoplay: true });
  const playChapter = (chapterId: string) => open(m, { chapterId, position: 0, autoplay: true });

  const details: [string, React.ReactNode][] = [
    [t.detail.length, playable ? formatLength(m.duration_s) : text.notVoiced],
    [t.detail.narratedBy, voices.length ? fmt(t.narratorWith, { narrator, voices: voices.join(", ") }) : narrator],
    [t.detail.genre, m.book.genres.join(", ") || null],
    [t.detail.language, languageName(m.book.language)],
    [t.detail.published, formatDate(m.book.publication_date)],
    [t.detail.publisher, m.book.publisher],
    [t.detail.format, t.formatValue],
    [t.detail.series, m.book.series && m.book.series_index != null ? fmt(t.inSeries, { series: m.book.series, number: m.book.series_index }) : m.book.series],
    ["ISBN", m.book.isbn],
  ];

  return (
    <div className="space-y-10">
      <nav aria-label={t.breadcrumb} className="text-muted-foreground flex items-center gap-1 text-sm">
        <Link to="/listen" className="hover:text-foreground">
          {text.tabs.listen}
        </Link>
        {m.book.genres[0] && (
          <>
            <ChevronRightIcon className="size-3.5" />
            <span>{m.book.genres[0]}</span>
          </>
        )}
      </nav>

      <div className="flex flex-col gap-6 sm:flex-row">
        <ListenCover book={{ ...m.book }} size="lg" className="w-48 sm:w-56" />
        <div className="min-w-0 flex-1 space-y-3">
          <div>
            <h1 className="font-heading text-3xl font-semibold tracking-tight text-balance">{m.book.title}</h1>
            {m.book.subtitle && <p className="text-muted-foreground mt-1 text-lg">{m.book.subtitle}</p>}
            {m.book.author && <p className="mt-2 text-sm">{fmt(t.by, { author: m.book.author })}</p>}
            <p className="text-muted-foreground text-sm">
              {voices.length > 0 ? count(t.narratedByMore, voices.length, { narrator }) : fmt(t.narratedBy, { narrator })}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button data-tour="lb-listen" size="lg" onClick={listen} disabled={!playable}>
              <PlayIcon className="fill-current" />
              {started ? fmt(t.resume, { length: formatLength(remaining) }) : t.listen}
            </Button>
            {m.sample && (
              <Button data-tour="lb-preview" size="lg" variant="outline" onClick={preview}>
                <HeadphonesIcon />
                {t.preview}
              </Button>
            )}
            <Button size="lg" variant="ghost" asChild>
              <Link to={`/audiobooks/${m.book.id}`}>
                <PencilIcon />
                {t.edit}
              </Link>
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="icon-lg" variant="ghost" aria-label={t.more}>
                  <MoreHorizontalIcon />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                {progress?.finished_at ? (
                  <DropdownMenuItem onSelect={() => finish.mutate(false)}>{t.markNotStarted}</DropdownMenuItem>
                ) : (
                  <DropdownMenuItem onSelect={() => finish.mutate(true)}>{t.markFinished}</DropdownMenuItem>
                )}
                {progress && !progress.finished_at && (
                  <DropdownMenuItem onSelect={() => finish.mutate(false)}>{t.resetProgress}</DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          {progress && !progress.finished_at && m.duration_s > 0 && (
            <div className="max-w-sm space-y-1">
              <div className="bg-muted h-1.5 overflow-hidden rounded-full">
                <div className="bg-primary h-full" style={{ width: `${Math.min(100, (resumeAt / m.duration_s) * 100)}%` }} />
              </div>
              <p className="text-muted-foreground text-xs tabular-nums">
                {fmt(t.position, { position: clock(resumeAt), total: clock(m.duration_s) })}
              </p>
            </div>
          )}
          {!playable && (
            <p className="text-muted-foreground text-sm">
              {t.noAudio}
            </p>
          )}
        </div>
      </div>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-10">
          {m.book.description && (
            <section className="space-y-3">
              <h2 className="font-heading text-lg font-semibold">{t.about}</h2>
              <p className="text-sm leading-relaxed whitespace-pre-line">{m.book.description}</p>
              {m.book.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {m.book.tags.map((tag) => (
                    <Badge key={tag} variant="secondary">
                      {tag}
                    </Badge>
                  ))}
                </div>
              )}
            </section>
          )}

          <section className="space-y-3" data-tour="lb-toc">
            <h2 className="font-heading text-lg font-semibold">{t.contents}</h2>
            <ol className="divide-border border-border divide-y rounded-md border">
              {chapters.map((c, i) => (
                <li key={c.id}>
                  <button
                    type="button"
                    disabled={!c.audio_url}
                    onClick={() => playChapter(c.id)}
                    className={cn(
                      "hover:bg-accent flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm disabled:cursor-default disabled:opacity-60 disabled:hover:bg-transparent",
                      playingChapter === c.id && "bg-accent",
                    )}
                  >
                    <span className="text-muted-foreground w-6 text-right tabular-nums">{i + 1}</span>
                    <span className="min-w-0 flex-1 truncate">{c.title}</span>
                    {progress?.chapter_id === c.id && !progress.finished_at && (
                      <BookmarkIcon className="text-primary size-3.5" aria-label={t.youAreHere} />
                    )}
                    <span className="text-muted-foreground tabular-nums">{c.audio_url ? clock(c.duration_s) : "—"}</span>
                  </button>
                </li>
              ))}
            </ol>
            {m.chapters.length > TOC_COLLAPSED && (
              <Button variant="ghost" size="sm" onClick={() => setShowAll((v) => !v)}>
                {showAll ? t.showFewer : count(t.showAll, m.chapters.length)}
              </Button>
            )}
          </section>

          {m.bookmarks.length > 0 && (
            <section className="space-y-3" data-tour="lb-bookmarks">
              <h2 className="font-heading text-lg font-semibold">{t.bookmarks}</h2>
              <BookmarkList
                manifest={m}
                onJump={(b) => open(m, { chapterId: b.chapter_id, position: b.position_s, autoplay: true })}
              />
            </section>
          )}

          {seriesBooks.length > 1 && (
            <section className="space-y-3">
              <h2 className="font-heading text-lg font-semibold">{fmt(t.moreInSeries, { series: m.book.series ?? "" })}</h2>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-5">
                {seriesBooks.map((b) => (
                  <div key={b.id} className={cn(b.id === m.book.id && "opacity-60")}>
                    <p className="text-muted-foreground mb-1 text-xs">{fmt(t.number, { number: b.series_index ?? "?" })}</p>
                    <BookTile book={b} />
                  </div>
                ))}
              </div>
            </section>
          )}

          {byAuthor.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-heading text-lg font-semibold">{fmt(t.moreFromAuthor, { author: m.book.author ?? "" })}</h2>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-5">
                {byAuthor.map((b) => (
                  <BookTile key={b.id} book={b} />
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="space-y-8">
          <section className="space-y-3">
            <h2 className="font-heading text-lg font-semibold">{t.details}</h2>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
              {details
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div key={k} className="contents">
                    <dt className="text-muted-foreground">{k}</dt>
                    <dd className="min-w-0 break-words">{v}</dd>
                  </div>
                ))}
            </dl>
          </section>
          {m.cast.length > 1 && (
            <section className="space-y-3">
              <h2 className="font-heading text-lg font-semibold">{t.cast}</h2>
              <ul className="space-y-1.5 text-sm">
                {m.cast.map((c) => (
                  <li key={c.character_id ?? "narrator"} className="flex justify-between gap-3">
                    <span>{c.role}</span>
                    <span className="text-muted-foreground truncate">{c.voice_name ?? t.defaultVoice}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <PublishPanel bookId={m.book.id} />
        </aside>
      </div>
    </div>
  );
}

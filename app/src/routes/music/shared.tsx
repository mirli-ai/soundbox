import { TryPrompt } from "@/components/site/try-prompt";
/**
 * What `/music`, `/music/library` and `/music/genre/:slug` share: every piece
 * of music the site can play as one list, the player that plays it, the rail
 * that moves between the three pages, and the row each piece is listed on.
 *
 * Three sources feed the list, and each keeps its own content file:
 * - the catalogue songs and instrumentals (content/music/tracks.ts),
 * - the style samples, short signature tracks held to one style prompt each
 *   (content/music/artists.ts),
 * - the game music that lives on the /sfx pages (content/sfx/game-music.ts).
 * Between them they come from four models, which is the point the library's
 * model filter makes.
 */

import { createContext, useContext } from "react";
import "./record.css";
import type { ReactNode } from "react";
import {
  BookOpenIcon,
  Disc3Icon,
  Gamepad2Icon,
  LayersIcon,
  LibraryIcon,
  MicVocalIcon,
  MusicIcon,
  PauseIcon,
  PlayIcon,
  SlidersHorizontalIcon,
} from "@/lib/icons";

import { SitePanel } from "@/components/site/site-frame";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/docs-primitives";
import { MarketingLink } from "@/components/marketing-link";
import { MusicCover } from "@/components/music-cover";
import {
  SiteDock,
  SiteRail,
  SiteRailCard,
  SiteRailLayout,
  SiteTrackList,
  SiteTrackRow,
  WaveTile,
} from "@/components/site/site-tracks";
import type { SiteAudio, SiteRailGroup, SiteTrack } from "@/components/site/site-tracks";
import { gameMusic } from "@/content/sfx/game-music";
import type { GameMusicEntry } from "@/content/sfx/game-music";
import { modelName, sampleFact } from "@/components/sfx/sample-list";
import { sampleAudioUrl } from "@/lib/sfx-sample";
import { MUSIC_TRACKS } from "@/content/music/tracks";
import { MUSIC_ARTISTS } from "@/content/music/artists";
import { MUSIC_MODEL_NAMES } from "@/content/music/types";
import type { MusicModelId } from "@/content/music/types";
import { MIN_FAMILY_TRACKS, MUSIC_FAMILIES, familySize } from "@/content/music/families";
import type { MusicFamily } from "@/content/music/families";
import { artistAudioUrl, trackAudioUrl, useArtistManifest, useMusicManifest } from "@/lib/music-track";
import { formatDuration } from "@/lib/format";
import { creatorHref } from "@/lib/marketing-links";
import { cn } from "@/lib/utils";
import { useMessages } from "@/i18n/context";
import { fmt } from "@/i18n/format";
import type { Messages } from "@/i18n/en";

/** Where the music prompting advice lives now that the hub is short. */
export const MUSIC_PROMPTING_HREF = "/docs/generating-prompts#describe-a-music-style";

/* ----------------------------------------------------------------- items */

export type MusicKind = "song" | "instrumental" | "game" | "sample";

export const MUSIC_KIND_LABELS: Record<MusicKind, string> = {
  song: "Songs",
  instrumental: "Instrumentals",
  game: "Game music",
  sample: "Style samples",
};

/** One playable piece, whatever list it came from. */
export interface MusicItem extends SiteTrack {
  peaks?: number[];
  lyrics?: string;
  /** `track:<slug>`, `sample:<slug>` or `game:<category>/<sample>`. */
  key: string;
  kind: MusicKind;
  prompt: string;
  /** Catalogue id of the model that rendered it. */
  modelId: string;
  modelLabel: string;
  /** Genre or category, for the row's log line. */
  genre: string;
}

function gameKey({ category, sample }: GameMusicEntry): string {
  return `game:${category.slug}/${sample.slug}`;
}

function musicModelLabel(id: string | undefined): string {
  return MUSIC_MODEL_NAMES[id as MusicModelId] ?? modelName(id);
}

/** Every piece of music on the site, catalogue first. */
export function useMusicItems(): MusicItem[] {
  const { manifest } = useMusicManifest();
  const { manifest: artistManifest, failed: artistsFailed } = useArtistManifest();

  const tracks: MusicItem[] = MUSIC_TRACKS.map((track) => ({
    key: `track:${track.slug}`,
    id: `music-${track.slug}`,
    lyrics: track.lyrics,
    kind: track.lyrics ? "song" : "instrumental",
    title: track.title,
    genre: track.scene ?? track.genre,
    sub: `${track.scene ?? track.genre} · ${MUSIC_MODEL_NAMES[track.model]}`,
    tile: <MusicCover track={track} className="bg-muted size-full object-cover" fallbackTextClassName="text-base" />,
    url: trackAudioUrl(track.slug),
    href: `/music/${track.slug}`,
    prompt: track.prompt,
    modelId: track.model,
    modelLabel: MUSIC_MODEL_NAMES[track.model],
    durationS: manifest?.[track.slug]?.durationS,
    peaks: manifest?.[track.slug]?.peaks,
  }));

  const samples: MusicItem[] = artistsFailed
    ? []
    : MUSIC_ARTISTS.map((artist) => ({
        key: `sample:${artist.slug}`,
        id: `artist-${artist.slug}`,
        kind: "sample",
        title: artist.name,
        genre: artist.genre,
        sub: `${artist.genre} · ${MUSIC_MODEL_NAMES[artist.model]}`,
        // A cover means a full-length track. The samples' old covers predate
        // the dusk set, so short clips get the plain tile.
        tile: <WaveTile />,
        url: artistAudioUrl(artist.slug),
        prompt: artist.sound,
        modelId: artist.model,
        modelLabel: MUSIC_MODEL_NAMES[artist.model],
        durationS: artistManifest?.[artist.slug]?.durationS,
      }));

  const games: MusicItem[] = gameMusic().map((entry) => ({
    key: gameKey(entry),
    id: `game-${entry.category.slug}-${entry.sample.slug}`,
    kind: "game",
    title: entry.sample.title,
    genre: entry.category.name,
    sub: `${entry.category.name} · ${musicModelLabel(entry.sample.model)}`,
    tile: <WaveTile />,
    url: sampleAudioUrl(entry.category.slug, entry.sample.slug),
    href: `/sfx/${entry.category.slug}/${entry.sample.slug}`,
    prompt: entry.sample.prompt,
    modelId: entry.sample.model ?? "unknown",
    modelLabel: musicModelLabel(entry.sample.model),
    durationS: sampleFact(entry.category.slug, entry.sample.slug)?.[0] ?? entry.sample.durationS,
  }));

  return [...tracks, ...samples, ...games];
}

/** A family's members, in the family's order. */
export function familyItems(family: MusicFamily, items: MusicItem[]): MusicItem[] {
  const byKey = new Map(items.map((item) => [item.key, item]));
  return family.members.flatMap((key) =>
    key === "game:*" ? items.filter((i) => i.kind === "game") : byKey.get(key) ?? [],
  );
}

/** Families with enough members for a page of their own. */
export function publishedFamilies(): MusicFamily[] {
  const gameCount = gameMusic().length;
  return MUSIC_FAMILIES.filter((f) => familySize(f, gameCount) >= MIN_FAMILY_TRACKS);
}

/* ---------------------------------------------------------------- player */

const PlayerContext = createContext<SiteAudio | null>(null);

export const MusicPlayerProvider = PlayerContext.Provider;

export function usePlayer(): SiteAudio {
  const player = useContext(PlayerContext);
  if (!player) throw new Error("usePlayer outside a music page");
  return player;
}

/** The round play button. */
export function PlayButton({
  id,
  title,
  className,
  size = "md",
}: {
  id: string;
  title: string;
  className?: string;
  size?: "sm" | "md" | "lg";
}) {
  const { current, playing, toggle } = usePlayer();
  const t = useMessages().music.player;
  const active = current?.id === id && playing;
  const Icon = active ? PauseIcon : PlayIcon;
  return (
    <button
      type="button"
      onClick={() => toggle(id)}
      aria-label={fmt(active ? t.pause : t.play, { title })}
      className={cn(
        "bg-foreground text-background focus-visible:ring-ring/50 inline-flex shrink-0 items-center justify-center rounded-full outline-none transition-transform hover:scale-105 focus-visible:ring-3 active:scale-95",
        size === "sm" && "size-8",
        size === "md" && "size-11",
        size === "lg" && "size-14",
        className,
      )}
    >
      <Icon className={cn("fill-current", size === "lg" ? "size-6" : "size-4", !active && "ml-0.5")} aria-hidden="true" />
    </button>
  );
}

/* ------------------------------------------------------------ primitives */

export function Section({
  id,
  title,
  more,
  className,
  children,
}: {
  id: string;
  title: string;
  more?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className={cn("pt-10 sm:pt-12", className)}>
      <div className="flex items-baseline justify-between gap-4">
        <h2 id={id} className="font-display text-2xl leading-none font-extrabold text-balance uppercase sm:text-3xl">
          {title}
        </h2>
        {more}
      </div>
      <div className="mt-6">{children}</div>
    </section>
  );
}

/** One piece on a track list, whichever list it came from. */
export function MusicItemRow({ item }: { item: MusicItem }) {
  const { current, playing, toggle } = usePlayer();
  return (
    <SiteTrackRow
      id={item.key.replace(/[:/]/g, "-")}
      tile={item.tile}
      title={item.title}
      href={item.href}
      log={`${item.genre} · ${item.kind === "song" ? "sung" : item.kind === "sample" ? "style sample" : item.kind === "game" ? "game music" : "instrumental"}`}
      detail={
        <p className="text-muted-foreground/80 line-clamp-2 font-mono text-xs leading-relaxed" title={item.prompt}>
          {item.prompt}
        </p>
      }
      model={item.modelLabel}
      length={item.durationS ? formatDuration(item.durationS) : ""}
      isCurrent={current?.id === item.id}
      playing={playing}
      onPlay={() => toggle(item.id)}
      actions={<><TryPrompt kind="music" prompt={item.prompt} lyrics={item.lyrics} /><CopyButton value={item.prompt} label="Copy prompt" className="shrink-0" /></>}
    />
  );
}

export function MusicItemList({ items }: { items: MusicItem[] }) {
  return (
    <SiteTrackList>
      {items.map((item) => (
        <MusicItemRow key={item.key} item={item} />
      ))}
    </SiteTrackList>
  );
}

export function AlbumStack({ items }: { items: MusicItem[] }) {
  const covers = items.filter(item => item.key.startsWith("track:")).slice(0, 3);
  if (!covers.length) return null;
  return (
    <div className="record-stack" aria-hidden="true">
      {covers.map(item => <span key={item.id}>{item.tile}</span>)}
    </div>
  );
}

/* ----------------------------------------------------------------- frame */

function railGroups(m: Messages): SiteRailGroup[] {
  const t = m.music.rail;
  return [
    {
      heading: t.music,
      links: [
        { href: "/music", label: t.links.overview, icon: Disc3Icon },
        { href: "/music/library", label: t.links.library, icon: LibraryIcon },
        { href: MUSIC_PROMPTING_HREF, label: t.links.craft, icon: BookOpenIcon },
        { href: "/music/mastering", label: m.features.mastering.link, icon: SlidersHorizontalIcon },
        { href: "/music/stems", label: m.features.stems.link, icon: LayersIcon },
      ],
    },
    {
      heading: t.genres,
      links: publishedFamilies().map((f) => ({
        href: `/music/genre/${f.slug}`,
        label: f.name,
        icon: f.slug === "game-music" ? Gamepad2Icon : f.slug === "pop" ? MicVocalIcon : MusicIcon,
      })),
    },
  ];
}

/** The prompt of whatever is playing, beside the dock's timeline. */
function DockPrompt({ items }: { items: MusicItem[] }) {
  const { current } = usePlayer();
  const t = useMessages().music.player;
  const prompt = items.find((q) => q.id === current?.id)?.prompt;
  if (!prompt) return null;
  return (
    <>
      <p className="text-muted-foreground line-clamp-2 min-w-0 text-right font-mono text-[11px] leading-snug" title={prompt}>
        {prompt}
      </p>
      <CopyButton value={prompt} label={t.copyCurrent} className="shrink-0" />
    </>
  );
}

/**
 * Rail, panel and dock around a music page. The caller owns the player (it
 * decides the queue and what is cued first) and passes it in.
 */
export function MusicFrame({
  player,
  items,
  overview = false,
  children,
}: {
  player: SiteAudio;
  items: MusicItem[];
  overview?: boolean;
  children: ReactNode;
}) {
  const m = useMessages();
  const t = m.music.rail;
  const panel = (
    <SitePanel>
      <main className="record-page min-w-0 px-4 pb-28 md:pb-24 lg:px-8">{children}</main>
    </SitePanel>
  );
  return (
    <MusicPlayerProvider value={player}>
      <div className="text-foreground">
        {player.element}
        {overview ? panel : <SiteRailLayout>
          <SiteRail
            groups={railGroups(m)}
            cta={
              <SiteRailCard
                title={t.cta.title}
                body={t.cta.body}
                action={
                  <Button size="sm" className="w-full" asChild>
                    <MarketingLink href={creatorHref("music")}>{t.cta.action}</MarketingLink>
                  </Button>
                }
              />
            }
          />
          {panel}
        </SiteRailLayout>}
        <SiteDock audio={player} trailing={<DockPrompt items={items} />} />
      </div>
    </MusicPlayerProvider>
  );
}

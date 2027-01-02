import { TryPrompt } from "@/components/site/try-prompt";
/**
 * What the `/voices` pages share: the clip manifest, the player that plays the
 * clips, the rail that moves between the pages, and the rows and cards each
 * clip and starter voice is shown on.
 *
 * Laid out like `routes/music/shared.tsx`. All three pages sit in `VoicesFrame`:
 * the hub (`/voices`), the Kokoro list (`/voices/languages`) and the API
 * (`/voices/api`).
 *
 * Like `/music` and `/sfx` these render outside the app shell and must work
 * with no backend: no query hooks, only static files from `site/public/voices/`.
 */

import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRightIcon,
  AudioLinesIcon,
  BookOpenIcon,
  BotIcon,
  Gamepad2Icon,
  MessagesSquareIcon,
  MicVocalIcon,
  PauseIcon,
  PlayIcon,
  PlugIcon,
  SparklesIcon,
  UsersRoundIcon,
} from "@/lib/icons";

import { SitePanel } from "@/components/site/site-frame";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/docs-primitives";
import { MarketingLink } from "@/components/marketing-link";
import {
  SiteDock,
  SiteRail,
  SiteRailCard,
  SiteRailLayout,
  SiteTrackList,
  SiteTrackRow,
} from "@/components/site/site-tracks";
import type { SiteAudio, SiteRailGroup, SiteRailLink, SiteTrack } from "@/components/site/site-tracks";
import {
  VOICE_MODEL_NAMES,
  clipAgents,
  clipModels,
  clipScript,
} from "@/content/voices/clips";
import type { ClipSection, VoiceAgent, VoiceClip } from "@/content/voices/clips";
import { SQUIRCLE_BOX } from "@/lib/squircle";
import { stockPortrait } from "@/lib/stock-voices";
import { assetUrl } from "@/lib/asset-url";
import { formatDuration } from "@/lib/format";
import { GENERATOR_HREF } from "@/lib/marketing-links";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------- sections */

export type UseSection = Exclude<ClipSection, "intro" | "languages">;

/** The uses, in the order the hub lists them. Each is a section of `/voices`. */
export const VOICE_SECTIONS: { slug: UseSection; name: string; icon: SiteRailLink["icon"] }[] = [
  { slug: "narration", name: "Narration", icon: BookOpenIcon },
  { slug: "assistants", name: "Assistants", icon: BotIcon },
  { slug: "characters", name: "Characters", icon: Gamepad2Icon },
  { slug: "conversations", name: "Conversations", icon: MessagesSquareIcon },
];

/* ---------------------------------------------------------------- audio */

export interface ClipMeta {
  durationS: number;
}

/** `site/public/voices/manifest.json`, written by `scripts/gen-voice-clips.ts`. */
export function useVoiceManifest(): Record<string, ClipMeta> | null {
  const [manifest, setManifest] = useState<Record<string, ClipMeta> | null>(null);
  useEffect(() => {
    let live = true;
    fetch(assetUrl("/voices/manifest.json"))
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((m: Record<string, ClipMeta>) => live && setManifest(m))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  return manifest;
}

export const clipId = (slug: string) => `voice-${slug}`;
export const clipAudioUrl = (slug: string) => assetUrl(`/voices/${slug}.mp3`);
export const helloSlug = (agent: VoiceAgent) => `${agent.slug}-hello`;
const portraitUrl = (agent: VoiceAgent, thumb = false) =>
  assetUrl(`/voices/cast/${thumb ? agent.portrait.replace(".webp", "-thumb.webp") : agent.portrait}`);

/** Where a clip lives: a section of the hub, or the Kokoro list. */
export function clipHref(clip: VoiceClip): string {
  if (clip.section === "intro") return "/voices/#cast";
  if (clip.section === "languages") return `/voices/languages/#${clip.lines[0].voice?.voice ?? ""}`;
  return `/voices/#clip-${clip.slug}`;
}

export function clipLog(clip: VoiceClip): string {
  const agents = clipAgents(clip);
  if (clip.language) return clip.language.name;
  if (clip.lines.length === 1 && agents[0]) return `${agents[0].name} · ${agents[0].role}`;
  // A dialogue: the parts as the script names them ("Caller", "Juno").
  return [...new Set(clip.lines.map((l) => l.speaker ?? ""))].filter(Boolean).join(", ");
}

export const clipModelNames = (clip: VoiceClip) => clipModels(clip).map((m) => VOICE_MODEL_NAMES[m]).join(" + ");

export const voiceLabel = (agent: VoiceAgent) =>
  agent.kind === "clone" ? "Cloned voice" : agent.voice === "default" ? "Built-in voice" : agent.voice;

export type Playable = SiteTrack & { script: string; voiceId?: string; artwork?: string };

function presetId(clip: VoiceClip) {
  const speaker = clip.lines[0]?.voice ?? clipAgents(clip)[0];
  return clip.lines.length === 1 && speaker?.model === "audiocpp-kokoro" ? speaker.voice : undefined;
}

/** The clips as the dock plays them, in the order given. */
export function clipQueue(clips: VoiceClip[], manifest: Record<string, ClipMeta> | null): Playable[] {
  return clips.map((clip) => {
    const agents = clipAgents(clip);
    return {
      id: clipId(clip.slug),
      title: clip.section === "intro" && agents[0] ? agents[0].name : clip.title,
      sub: `${clipLog(clip)} · ${clipModelNames(clip)}`,
      tile: <ClipTile clip={clip} />,
      url: clipAudioUrl(clip.slug),
      href: clipHref(clip),
      durationS: manifest?.[clip.slug]?.durationS,
      script: clipScript(clip),
      voiceId: presetId(clip),
      artwork: agents[0] ? portraitUrl(agents[0], true) : undefined,
    };
  });
}

/* ---------------------------------------------------------------- player */

const PlayerContext = createContext<SiteAudio | null>(null);

export const VoicesPlayerProvider = PlayerContext.Provider;

export function usePlayer(): SiteAudio {
  const player = useContext(PlayerContext);
  if (!player) throw new Error("usePlayer outside a voices page");
  return player;
}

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
  const active = current?.id === id && playing;
  const Icon = active ? PauseIcon : PlayIcon;
  return (
    <button
      type="button"
      onClick={() => toggle(id)}
      aria-label={`${active ? "Pause" : "Play"} ${title}`}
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
  lede,
  more,
  className,
  children,
}: {
  id: string;
  title: string;
  lede?: string;
  more?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className={cn("pt-16", className)}>
      <div className="flex items-baseline justify-between gap-4">
        <h2 id={id} className="scroll-mt-6 font-display text-2xl leading-none font-extrabold text-balance uppercase sm:text-3xl">
          {title}
        </h2>
        {more}
      </div>
      {lede && <p className="text-muted-foreground mt-3 max-w-2xl text-base leading-relaxed">{lede}</p>}
      <div className="mt-6">{children}</div>
    </section>
  );
}

export function MoreLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link
      to={to}
      className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-sm whitespace-nowrap underline-offset-4 hover:underline"
    >
      {children}
      <ArrowRightIcon className="size-3.5" aria-hidden="true" />
    </Link>
  );
}

/** A grid of links to other pages, as the music genre page ends. */
export function LinkGrid({ links }: { links: { to: string; label: string }[] }) {
  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {links.map((link) => (
        <li key={link.to}>
          <Link
            to={link.to}
            className="bg-card hover:bg-accent group flex items-center justify-between gap-2 rounded-md px-4 py-3 text-sm transition-colors"
          >
            <span className="underline-offset-4 group-hover:underline">{link.label}</span>
            <ArrowRightIcon className="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function Portrait({ agent, thumb, eager }: { agent: VoiceAgent; thumb?: boolean; eager?: boolean }) {
  return (
    <img
      src={portraitUrl(agent, thumb)}
      alt={thumb ? "" : agent.alt}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : undefined}
      decoding="async"
      className="bg-muted size-full object-cover"
    />
  );
}

/** A language's short code, as a row tile. */
export function LanguageTile({ code, voice }: { code: string; voice?: string }) {
  const art = stockPortrait(voice);
  if (art) return <img src={art} alt="" loading="lazy" className="size-full object-cover" />;
  return (
    <span aria-hidden="true" className="bg-muted text-muted-foreground flex size-full items-center justify-center font-mono text-sm">
      {code}
    </span>
  );
}

/** A clip's tile: the portrait of whoever speaks first, or the language's
 *  short code for a clip read by a voice outside the cast. */
export function ClipTile({ clip }: { clip: VoiceClip }) {
  const agent = clipAgents(clip)[0];
  return agent ? <Portrait agent={agent} thumb /> : <LanguageTile voice={clip.lines[0].voice?.voice} code={clip.language?.code ?? ""} />;
}

/* ----------------------------------------------------------------- cast */

export function AgentCard({ agent }: { agent: VoiceAgent }) {
  const { current } = usePlayer();
  const id = clipId(helloSlug(agent));
  const isCurrent = current?.id === id;
  return (
    <li className="group/card min-w-0">
      <div className="relative">
        <div className={cn("bg-muted aspect-square overflow-hidden", SQUIRCLE_BOX.cover)}>
          <Portrait agent={agent} />
        </div>
        <PlayButton
          id={id}
          title={`${agent.name} saying hello`}
          className={cn(
            "absolute right-4 bottom-4 transition-[opacity,transform] duration-200 group-hover/card:translate-y-0 group-hover/card:opacity-100 focus-visible:translate-y-0 focus-visible:opacity-100 [@media(hover:none)]:translate-y-0 [@media(hover:none)]:opacity-100",
            isCurrent ? "opacity-100" : "translate-y-1.5 opacity-0",
          )}
        />
      </div>
      <p className="mt-3 truncate px-1 text-sm font-semibold">{agent.name}</p>
      <p className="readout text-muted-foreground mt-0.5 truncate px-1">{agent.role}</p>
      <p className="text-muted-foreground/80 mt-2 truncate px-1 font-mono text-[11px]">
        {voiceLabel(agent)} · {VOICE_MODEL_NAMES[agent.model]}
      </p>
    </li>
  );
}

export function AgentGrid({ agents }: { agents: VoiceAgent[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 xl:grid-cols-4">
      {agents.map((agent) => (
        <AgentCard key={agent.slug} agent={agent} />
      ))}
    </ul>
  );
}

/* ----------------------------------------------------------------- rows */

export function ClipRow({ clip, meta }: { clip: VoiceClip; meta?: ClipMeta }) {
  const { current, playing, toggle } = usePlayer();
  const id = clipId(clip.slug);
  const script = clipScript(clip);
  return (
    <SiteTrackRow
      id={`clip-${clip.slug}`}
      tile={<ClipTile clip={clip} />}
      title={clip.title}
      log={clipLog(clip)}
      detail={
        clip.lines.length > 1 ? (
          <div className="text-muted-foreground/80 mt-1 space-y-0.5 text-[13px] leading-snug">
            {clip.lines.map((line, i) => (
              <p key={i} className="line-clamp-1">
                <span className="text-foreground/80 font-medium">{line.speaker}:</span> {line.text}
              </p>
            ))}
          </div>
        ) : (
          <p className="text-muted-foreground/80 mt-0.5 line-clamp-2 text-[13px] leading-snug" title={script}>
            {script}
          </p>
        )
      }
      model={clipModelNames(clip)}
      length={meta ? formatDuration(meta.durationS) : ""}
      isCurrent={current?.id === id}
      playing={playing}
      onPlay={() => toggle(id)}
      actions={<>{clip.lines.length === 1 && <TryPrompt kind="voice" prompt={script} voice={presetId(clip)} />}<CopyButton value={script} label="Copy the script" className="shrink-0" /></>}
    />
  );
}

export function ClipList({ clips, manifest }: { clips: VoiceClip[]; manifest: Record<string, ClipMeta> | null }) {
  return (
    <SiteTrackList>
      {clips.map((clip) => (
        <ClipRow key={clip.slug} clip={clip} meta={manifest?.[clip.slug]} />
      ))}
    </SiteTrackList>
  );
}

/** The words of whatever is playing, beside the dock's timeline. */
export function DockScript({ queue }: { queue: Playable[] }) {
  const { current } = usePlayer();
  const script = queue.find((q) => q.id === current?.id)?.script;
  if (!script) return null;
  return (
    <>
      <p className="text-muted-foreground line-clamp-2 min-w-0 text-right text-[12px] leading-snug" title={script}>
        {script}
      </p>
      <CopyButton value={script} label="Copy the script" className="shrink-0" />
    </>
  );
}

/* ----------------------------------------------------------------- frame */

const RAIL: SiteRailGroup[] = [
  {
    heading: "Voices",
    links: [
      { href: "/voices/", label: "Overview", icon: MicVocalIcon },
      { href: "/voices/languages/", label: "Languages", icon: AudioLinesIcon },
      { href: "/voices/design/", label: "Describe a voice", icon: SparklesIcon },
      { href: "/voices/api/", label: "API", icon: PlugIcon },
    ],
  },
  {
    heading: "Listen",
    links: [
      { href: "/voices/#cast", label: "Starter voices", icon: UsersRoundIcon },
      ...VOICE_SECTIONS.map((s) => ({ href: `/voices/#${s.slug}`, label: s.name, icon: s.icon })),
    ],
  },
];

/**
 * Rail, panel and dock around a voices page. The caller owns the player (it
 * decides the queue and what is cued first) and passes it in.
 */
export function VoicesFrame({
  player,
  queue,
  children,
}: {
  player: SiteAudio;
  queue: Playable[];
  children: ReactNode;
}) {
  return (
    <VoicesPlayerProvider value={player}>
      <div className="text-foreground">
        {player.element}
        <SiteRailLayout>
          <SiteRail
            groups={RAIL}
            cta={
              <SiteRailCard
                title="Make your own"
                body="Windows, macOS and Linux"
                action={
                  <Button size="sm" className="w-full" asChild>
                    <MarketingLink href={GENERATOR_HREF}>Download Mirli</MarketingLink>
                  </Button>
                }
              />
            }
          />
          <SitePanel>
            <main className="min-w-0 px-4 pt-4 pb-28 md:pb-12 lg:px-8">{children}</main>
          </SitePanel>
        </SiteRailLayout>
        <SiteDock audio={player} trailing={<DockScript queue={queue} />} />
      </div>
    </VoicesPlayerProvider>
  );
}

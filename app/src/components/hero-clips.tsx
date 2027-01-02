import { TryPrompt } from "@/components/site/try-prompt";
/**
 * The cards around a hero headline (the homepage and /video): real renders,
 * each one a still of a shot the sound would fit
 * (`content/example-stills.ts`) and a button the size of the card.
 *
 * Pressing a card plays it in the site's docked player, the same `SiteDock`
 * and `useSiteAudio` the /music and /sfx pages use: one `<audio>` for the
 * page, the dock along the bottom with the still, title, scrubber and the
 * prompt. Closing the dock stops the sound.
 *
 * On a wide window the cards are scattered at three sizes around the copy,
 * with the corner ones running off the edge of the section. Below that they
 * are a grid under the buttons (two across on a phone, three on a tablet).
 */

import { useMemo } from "react";

import { CopyButton } from "@/components/docs-primitives";
import { SiteDock, useSiteAudio, type SiteTrack } from "@/components/site/site-tracks";
import { EXAMPLE_STILLS } from "@/content/example-stills";
import { EXAMPLES, type Example, type ExampleId } from "@/content/examples";
import { assetUrl } from "@/lib/asset-url";
import { MODEL_NAMES } from "@/lib/example-player";
import { useMessages } from "@/i18n/context";
import type { Messages } from "@/i18n/en";
import { fmt } from "@/i18n/format";
import { PauseIcon, PlayIcon } from "@/lib/icons";
import { cn } from "@/lib/utils";

/**
 * The scatter starts at `xl` (1280px): narrower than that and the cards would sit on
 * the headline, so they line up in a grid instead. The breakpoint is written
 * out in every class below because Tailwind only finds whole class names.
 *
 * One slot per card, in the order the ids are passed: the slot's corner and
 * width inside the hero. The second and
 * fifth are the large cards.
 */
const SLOTS = [
  "xl:top-[6%] xl:right-[calc(50%+21.5rem)] xl:w-[16.5%]",
  "xl:top-8 xl:right-[2%] xl:w-[calc(48%-21.5rem)]",
  "xl:top-[40%] xl:left-[3%] xl:w-[17%]",
  "xl:top-[42%] xl:right-[3%] xl:w-[19%]",
  "xl:bottom-[4%] xl:left-[2%] xl:w-[calc(48%-21.5rem)]",
  "xl:bottom-[6%] xl:left-[calc(50%+21.5rem)] xl:w-[16%]",
];

/** The squircle cut for a card this size (see `lib/squircle.ts`). */
const SQUIRCLE =
  "rounded-2xl supports-[corner-shape:squircle]:[corner-shape:squircle] supports-[corner-shape:squircle]:rounded-[3rem]";

/** A card's title in the page's language, or the catalogue's English one. */
function titleFor(id: ExampleId, m: Messages["common"]): string {
  const titles: Partial<Record<string, string>> = m.examples;
  return titles[id] ?? EXAMPLES[id].title;
}

function trackFor(id: ExampleId, m: Messages["common"]): SiteTrack {
  const example: Example = EXAMPLES[id];
  const still = EXAMPLE_STILLS[id];
  return {
    id,
    title: titleFor(id, m),
    sub: `${m.clips.kinds[example.kind]} · ${MODEL_NAMES[example.model] ?? example.model}`,
    url: assetUrl(example.file),
    href: example.page,
    tile: still ? <img src={assetUrl(still.src)} alt="" className="size-full object-cover" /> : null,
  };
}

/** What was typed to make the playing card, beside the dock's close button. */
function DockPrompt({ id }: { id: string | undefined }) {
  const copyLabel = useMessages().common.clips.copyPrompt;
  const example: Example | undefined = id ? EXAMPLES[id as ExampleId] : undefined;
  const words = example?.prompt ?? example?.text;
  if (!example || !words) return null;
  return (
    <>
      <p
        className="text-muted-foreground line-clamp-2 min-w-0 text-right font-mono text-[11px] leading-snug"
        title={words}
      >
        {words}
      </p>
      <><TryPrompt kind={example.kind} prompt={words} lyrics={example.lyrics} /><CopyButton value={words} label={copyLabel} className="shrink-0" /></>
    </>
  );
}

export function HeroClips({
  ids,
  label,
  showKind = true,
  className,
}: {
  ids: readonly ExampleId[];
  /** The list's accessible name. */
  label?: string;
  /** Show "SFX", "Music" or "Voice" on each card. Off where every card is
   *  the same kind. */
  showKind?: boolean;
  className?: string;
}) {
  const m = useMessages().common;
  const shown = ids.slice(0, SLOTS.length);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the ids are a constant per page
  const queue = useMemo(() => shown.map((id) => trackFor(id, m)), [ids.join(), m]);
  const alts: Partial<Record<string, string>> = m.stills.alt;
  const tags: Partial<Record<string, string>> = m.stills.tag;
  const player = useSiteAudio(queue);

  return (
    <>
      <ul
        aria-label={label ?? m.clips.list}
        className={cn(
          "grid grid-cols-2 gap-3 px-4 pb-10 sm:grid-cols-3",
          // Above the headline's box (which is z-10 and taller than its text),
          // but see-through to the pointer except on the cards themselves.
          "xl:pointer-events-none xl:absolute xl:inset-0 xl:z-20 xl:block xl:p-0",
          className,
        )}
      >
        {shown.map((id, i) => {
          const example: Example = EXAMPLES[id];
          const still = EXAMPLE_STILLS[id];
          const title = titleFor(id, m);
          const playing = player.playing && player.current?.id === id;
          const Icon = playing ? PauseIcon : PlayIcon;
          return (
            <li key={id} className={cn("pointer-events-auto relative min-w-0 hover:z-10 xl:absolute", SLOTS[i])}>
              <button
                type="button"
                onClick={() => player.toggle(id)}
                // The label carries the state, so no aria-pressed: both
                // together are read out as "Pause, pressed".
                aria-label={fmt(playing ? m.clips.pause : m.clips.play, { title })}
                title={example.prompt ?? example.text}
                className={cn(
                  "group border-border hover:border-border-strong focus-visible:ring-ring bg-dusk relative block aspect-video w-full cursor-pointer overflow-hidden border text-left transition-[border-color,scale,box-shadow] duration-300 ease-out focus-visible:ring-2 focus-visible:outline-none motion-safe:hover:scale-[1.04] motion-safe:hover:shadow-2xl",
                  SQUIRCLE,
                )}
              >
                {still ? (
                  <img
                    src={assetUrl(still.src)}
                    alt={alts[id] ?? still.alt}
                    width={640}
                    height={360}
                    className={cn(
                      "absolute inset-0 size-full object-cover transition-[opacity,scale] duration-[1600ms] ease-out motion-safe:group-hover:scale-110",
                      playing ? "opacity-100" : "opacity-85 group-hover:opacity-100",
                    )}
                  />
                ) : null}
                {/* A scrim so the white text reads on any frame. */}
                <span
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/40"
                />
                {showKind ? (
                  <span className="label-caps absolute top-2.5 left-3 text-white/80">
                    {(still?.tag ? (tags[id] ?? still.tag) : null) ?? m.clips.cardKinds[example.kind]}
                  </span>
                ) : null}
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute top-1/2 left-1/2 flex size-9 -translate-1/2 items-center justify-center rounded-full transition-colors",
                    playing ? "bg-white text-black" : "bg-black/55 text-white group-hover:bg-black/70",
                  )}
                >
                  <Icon className={cn("size-4", !playing && "translate-x-px")} />
                </span>
                <span className="absolute inset-x-3 bottom-2.5 truncate text-sm font-semibold text-white">
                  {title}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {player.element}
      <SiteDock audio={player} trailing={<DockPrompt id={player.current?.id} />} />
    </>
  );
}

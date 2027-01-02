/**
 * `/sfx` — the hub every category page links back to.
 *
 * This started as a skeleton whose only job was proving that every category is
 * reachable from one crawlable page. At a couple of dozen collections a flat
 * list of links did that fine. It does not any more: the taxonomy now covers
 * the material, vehicle and trailer-design families as well as the original
 * game and film ones, and a wall of several dozen links is a page you scroll
 * past rather than a page you use.
 *
 * So the hub now has to do two jobs that pull in opposite directions. For a
 * crawler it must render every collection as a real link in the markup, with
 * no interaction required. For a person it must let them find one collection
 * out of many in a couple of seconds. The filter below resolves that by being
 * client-side and additive: the full list is in the HTML, and typing only
 * hides rows that are already there.
 */

import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Gamepad2Icon,
  GaugeIcon,
  LibraryIcon,
  PlayIcon,
  SlidersHorizontalIcon,
  SparklesIcon,
  SunIcon,
  UserIcon,
  WrenchIcon,
} from "@/lib/icons";

import { Button } from "@/components/ui/button";
import { LibraryResults, useLibrarySearch } from "@/components/sfx/library-results";
import { SitePanel } from "@/components/site/site-frame";
import { CollectionSearch, Stage, StageImage } from "./stage";
import { sampleAudioUrl } from "@/lib/sfx-sample";
import { MarketingLink } from "@/components/marketing-link";
import { SeoHead } from "@/components/seo-head";
import { creatorHref } from "@/lib/marketing-links";
import { matchesWords, queryWords, startsWords } from "@/lib/match-words";
import { useUrlText } from "@/lib/url-query";
import {
  GROUP_ORDER,
  SFX_CATEGORIES,
  groupOf,
  type SfxGroup,
} from "@/content/sfx/categories";
import { coverTile, isPublished, type SfxCategory } from "@/content/sfx/types";
import { assetUrl } from "@/lib/asset-url";
import {
  SitePlayButton,
  useSiteAudio,
  SiteShelf,
  SiteShelfTile,
  type SiteRailGroup,
} from "@/components/site/site-tracks";
import { DuskTile } from "@/components/site/dusk-tile";
import { useMessages, usePlural } from "@/i18n/context";
import { fmt, rich } from "@/i18n/format";
import type { Messages } from "@/i18n/en";

type SfxMessages = Messages["sfx"];

/** The message key for each hub group heading. */
const GROUP_KEYS: Record<SfxGroup, keyof SfxMessages["groups"]> = {
  Games: "games",
  "Film & video": "film",
  "World & nature": "world",
  "Foley & materials": "foley",
  "Vehicles & transport": "vehicles",
  "Human & voice": "human",
  "Interface & motion": "interface",
};

/** A collection's name in the page's language, or the catalogue's English one. */
function categoryName(t: SfxMessages, category: SfxCategory): string {
  const names: Partial<Record<string, { name: string }>> = t.categories;
  return names[category.slug]?.name ?? category.name;
}

/**
 * What a row is matched against when someone types.
 *
 * Deliberately wider than the visible title: people search for the sound, not
 * for our name for the family that contains it. Someone after a door slam
 * should find the door collection by typing "slam", which means the sample
 * titles and prompts have to be searchable even though they are not rendered
 * here. The strings are already in the bundle, so the index costs nothing
 * beyond the concatenation.
 *
 * One text per sample, each with the collection's names: "door slam" has to
 * find both words on one sound, not "door" on one and "slam" on another.
 */
function haystacks(category: SfxCategory, names: string[]): string[] {
  const head = [category.name, category.slug, category.targetQuery, groupOf(category.slug), ...names].join(" ").toLowerCase();
  const samples = category.content?.samples ?? [];
  return [head, ...samples.map((s) => `${head} ${s.title} ${s.prompt}`.toLowerCase())];
}

function sampleCount(category: SfxCategory): number {
  return category.content?.samples.length ?? 0;
}

/** A collection family as an anchor: `Film & video` -> `group-film-video`. */
function groupId(group: SfxGroup): string {
  return `group-${group.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
}

const GROUP_ICONS: Record<SfxGroup, SiteRailGroup["links"][number]["icon"]> = {
  Games: Gamepad2Icon,
  "Film & video": PlayIcon,
  "World & nature": SunIcon,
  "Foley & materials": WrenchIcon,
  "Vehicles & transport": GaugeIcon,
  "Human & voice": UserIcon,
  "Interface & motion": SlidersHorizontalIcon,
};

/** The sound-effect half of the prompting guide. */
const SFX_PROMPTING_HREF = "/docs/generating-prompts#describe-a-sound-effect";

// Counted, not written down, so the title cannot drift from the catalogue.
const PUBLISHED = SFX_CATEGORIES.filter(isPublished);
const TOTAL_SAMPLES = PUBLISHED.reduce((n, c) => n + sampleCount(c), 0);
const FEATURE = PUBLISHED.find((category) => category.slug === "thunder") ?? PUBLISHED[0];
// A single preview doesn't need the model catalogue or every clip's file facts.
const PREVIEW = FEATURE?.content.samples.slice(0, 1).map((sample) => ({
  id: sample.slug,
  title: sample.title,
  sub: FEATURE.name,
  url: sampleAudioUrl(FEATURE.slug, sample.slug),
  tile: null,
  durationS: sample.durationS,
})) ?? [];

function FeaturedSound() {
  const t = useMessages().sfx;
  const audio = useSiteAudio(PREVIEW);
  const track = PREVIEW[0];
  if (!FEATURE || !track) return null;
  const name = categoryName(t, FEATURE);
  return (
    <>
      {audio.element}
      <div className="sfx-preview">
        <SitePlayButton playing={audio.playing} onClick={() => audio.toggle(track.id)} label={name} size="icon-lg" />
        <Link to={`/sfx/${FEATURE.slug}`} className="hover:underline">{name}</Link>
      </div>
    </>
  );
}

function CategoryTile({ category }: { category: SfxCategory }) {
  const t = useMessages().sfx;
  const plural = usePlural();
  const count = sampleCount(category);
  return (
    <SiteShelfTile
      name={categoryName(t, category)}
      sub={plural(t.sampleCount, count)}
      to={`/sfx/${category.slug}`}
      art={
        category.coverImage ? (
          <img
            src={assetUrl(coverTile(category.coverImage))}
            alt=""
            width={416}
            height={416}
            className="size-full object-cover"
            loading="lazy"
            decoding="async"
          />
        ) : (
          <DuskTile name={category.name} className="size-full" />
        )
      }
    />
  );
}


export function SfxHubPage() {
  const m = useMessages();
  const t = m.sfx;
  const plural = usePlural();
  const [query, setQuery] = useUrlText();

  // Indexed once. The taxonomy is a module constant, so there is nothing here
  // that can change between renders — recomputing the haystack on every
  // keystroke would be pure waste.
  // The translated name and group join the English haystack, so a reader
  // can search in the page's language too.
  const indexed = useMemo(
    () =>
      SFX_CATEGORIES.filter(isPublished).map((category) => ({
        category,
        texts: haystacks(category, [categoryName(t, category), t.groups[GROUP_KEYS[groupOf(category.slug)]]]),
      })),
    [t],
  );

  // Unwritten categories are listed but never linked, exactly as before: a link
  // to an empty template is the thin page this whole approach exists to avoid.
  // The taxonomy happens to be fully written right now, so this renders
  // nothing — it stays because the next backlog entry should not silently
  // vanish from the hub.
  const planned = useMemo(() => SFX_CATEGORIES.filter((c) => !isPublished(c)), []);

  const totalSamples = useMemo(
    () => indexed.reduce((n, { category }) => n + sampleCount(category), 0),
    [indexed],
  );

  const needle = query.trim();
  const sounds = useLibrarySearch(query);
  const matches = useMemo(
    () => {
      const words = queryWords(needle);
      if (!words.length) return indexed;
      // A sample has to start its words the same way, or "door" finds every
      // sound recorded outdoors. Part of a collection's own name is enough:
      // "steps" finds Footsteps. Looser only when that finds nothing.
      const close = indexed.filter(({ texts: [head, ...samples] }) =>
        matchesWords(head, words) || samples.some((text) => startsWords(text, words)));
      return close.length ? close : indexed.filter((row) => row.texts.some((text) => matchesWords(text, words)));
    },
    [indexed, needle],
  );

  const byGroup = useMemo(() => {
    const map = new Map<SfxGroup, SfxCategory[]>();
    for (const { category } of matches) {
      const group = groupOf(category.slug);
      map.set(group, [...(map.get(group) ?? []), category]);
    }
    return map;
  }, [matches]);

  return (
    <div className="text-foreground">
      <SeoHead
        title={fmt(t.seo.title, { samples: TOTAL_SAMPLES })}
        description={fmt(t.seo.description, {
          samples: TOTAL_SAMPLES,
          collections: PUBLISHED.length,
        })}
        path="/sfx"
      />


      <SitePanel>
      <main className="sfx-page">
        <Stage
          tile={<StageImage src={FEATURE?.coverImage ?? "/art/sfx.webp"} />}
          kicker={fmt(t.hero.eyebrow, { samples: TOTAL_SAMPLES })}
          title={t.hero.title}
          feature={<FeaturedSound />}
        >
          <Button size="lg" asChild>
            <MarketingLink href={creatorHref("sfx")}><SparklesIcon />{t.hero.generate}</MarketingLink>
          </Button>
          <Button size="lg" variant="ghost" asChild>
            <Link to="/sfx/library"><LibraryIcon />{t.rail.soundLibrary}</Link>
          </Button>
          <a className="px-2 text-sm underline underline-offset-4" href="#collections">{t.hero.browse}</a>
        </Stage>
        <div id="collections" className="sfx-discovery">
          <CollectionSearch query={query} onChange={setQuery} onFocus={sounds.warm} placeholder={t.search.placeholder} label={t.search.label} clear={t.search.clear} />
          <p className="readout text-muted-foreground break-all" aria-live="polite">
            {needle
              ? fmt(t.search.matches, {
                  matches: matches.length,
                  total: indexed.length,
                  query: query.trim(),
                })
              : fmt(t.search.summary, { collections: indexed.length, samples: totalSamples })}
          </p>
        </div>
        <nav className="sfx-jumps mt-4" aria-label={t.rail.browse}>
          {GROUP_ORDER.filter((group) => byGroup.has(group)).map((group) => {
            const Icon = GROUP_ICONS[group];
            return (
              <Button key={group} variant="outline" asChild>
                <a href={`#${groupId(group)}`}><Icon />{t.groups[GROUP_KEYS[group]]}</a>
              </Button>
            );
          })}
        </nav>

        {matches.length === 0 && !sounds.loading && !sounds.failed && sounds.hits.length === 0 && (
          <p className="border-border/60 text-muted-foreground border-t py-12 text-sm">
            {rich(t.search.none, {
              generate: (text) => (
                <MarketingLink href={creatorHref("sfx")} className="text-foreground underline">
                  {text}
                </MarketingLink>
              ),
            })}
          </p>
        )}

        {GROUP_ORDER.map((group) => {
          const items = byGroup.get(group) ?? [];
          if (items.length === 0) return null;
          return (
            <div key={group} className="sfx-shelf">
              <SiteShelf
                id={groupId(group)}
                title={t.groups[GROUP_KEYS[group]]}
                more={
                  <span className="readout text-muted-foreground">
                    {plural(t.collectionCount, items.length)}
                  </span>
                }
              >
                {items.map((c) => (
                  <CategoryTile key={c.slug} category={c} />
                ))}
                {!needle &&
                  planned
                    .filter((c) => groupOf(c.slug) === group)
                    .map((c) => (
                      <li key={c.slug} className="text-muted-foreground/60 flex items-center px-2 text-sm">
                        {categoryName(t, c)}
                        <span className="ml-1.5 text-xs">{t.planned}</span>
                      </li>
                    ))}
              </SiteShelf>
            </div>
          );
        })}

        <LibraryResults query={query} hits={sounds.hits} title={t.rail.soundLibrary} />

        <section className="border-border/60 mt-10 flex flex-wrap items-center justify-between gap-4 border-t pt-8">
          <p className="text-base">
            {t.prompting.tip}{" "}
            <Link to={SFX_PROMPTING_HREF} className="text-muted-foreground hover:text-foreground underline underline-offset-4">
              {t.prompting.title}
            </Link>
            <span aria-hidden="true" className="text-muted-foreground mx-2">·</span>
            <Link to="/sfx/loops" className="text-muted-foreground hover:text-foreground underline underline-offset-4">
              {m.features.loops.link}
            </Link>
          </p>
          <Button asChild>
            <Link to="/download">{t.download}</Link>
          </Button>
        </section>
      </main>
      </SitePanel>
    </div>
  );
}

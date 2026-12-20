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

import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Gamepad2Icon,
  GaugeIcon,
  LibraryIcon,
  PlayIcon,
  SlidersHorizontalIcon,
  SparklesIcon,
  SearchIcon,
  SunIcon,
  UserIcon,
  WrenchIcon,
  XIcon,
} from "@/lib/icons";

import { Button } from "@/components/ui/button";
import { SitePanel } from "@/components/site/site-frame";
import { Input } from "@/components/ui/input";
import { MarketingLink } from "@/components/marketing-link";
import { SeoHead } from "@/components/seo-head";
import { creatorHref } from "@/lib/marketing-links";
import {
  GROUP_ORDER,
  SFX_CATEGORIES,
  groupOf,
  type SfxGroup,
} from "@/content/sfx/categories";
import { coverTile, isPublished, type SfxCategory } from "@/content/sfx/types";
import { assetUrl } from "@/lib/asset-url";
import {
  SiteRail,
  SiteRailCard,
  SiteRailLayout,
  SiteShelf,
  SiteShelfTile,
  type SiteRailGroup,
} from "@/components/site/site-tracks";
import { DuskTile } from "@/components/site/dusk-tile";
import { SiteArt } from "@/components/site-art";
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
 * here. It is a few hundred kilobytes of strings already in the bundle, so the
 * index costs nothing beyond the concatenation.
 */
function haystack(category: SfxCategory): string {
  const samples = category.content?.samples ?? [];
  return [
    category.name,
    category.slug,
    category.targetQuery,
    groupOf(category.slug),
    ...samples.map((s) => s.title),
    ...samples.map((s) => s.prompt),
  ]
    .join(" ")
    .toLowerCase();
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

/**
 * The rail beside the hub, in the /music page's shape: one jump link per
 * collection family, then the prompting guide. It turns the long run of
 * shelves into something you can skip around in. The anchors stay English,
 * so a link to `#group-film-video` works in every language.
 */
function railGroups(t: SfxMessages): SiteRailGroup[] {
  return [
    {
      heading: t.rail.browse,
      links: GROUP_ORDER.map((group) => ({
        href: `#${groupId(group)}`,
        label: t.groups[GROUP_KEYS[group]],
        icon: GROUP_ICONS[group],
      })),
    },
    {
      heading: t.rail.library,
      links: [{ href: "/sfx/library/", label: t.rail.soundLibrary, icon: LibraryIcon }],
    },
    {
      heading: t.rail.learn,
      links: [
        { href: SFX_PROMPTING_HREF, label: t.rail.howToPrompt, icon: SparklesIcon },
      ],
    },
  ];
}

// Counted, not written down, so the title cannot drift from the catalogue.
const PUBLISHED = SFX_CATEGORIES.filter(isPublished);
const TOTAL_SAMPLES = PUBLISHED.reduce((n, c) => n + sampleCount(c), 0);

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
  const t = useMessages().sfx;
  const plural = usePlural();
  const [query, setQuery] = useState("");
  const rail = useMemo(() => railGroups(t), [t]);

  // Indexed once. The taxonomy is a module constant, so there is nothing here
  // that can change between renders — recomputing the haystack on every
  // keystroke would be pure waste.
  // The translated name and group join the English haystack, so a reader
  // can search in the page's language too.
  const indexed = useMemo(
    () =>
      SFX_CATEGORIES.filter(isPublished).map((category) => ({
        category,
        text: [
          haystack(category),
          categoryName(t, category).toLowerCase(),
          t.groups[GROUP_KEYS[groupOf(category.slug)]].toLowerCase(),
        ].join(" "),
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

  const needle = query.trim().toLowerCase();
  const matches = useMemo(
    () => (needle ? indexed.filter((row) => row.text.includes(needle)) : indexed),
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


      <SiteRailLayout>
      <SiteRail
        groups={rail}
        cta={
          <SiteRailCard
            title={t.rail.cta.title}
            body={t.rail.cta.body}
            action={
              <Button size="sm" className="w-full" asChild>
                <MarketingLink href={creatorHref("sfx")}>{t.rail.cta.action}</MarketingLink>
              </Button>
            }
          />
        }
      />
      <SitePanel>
      <main className="min-w-0 px-4 pb-28 md:pb-12 lg:px-8">
        <header className="pt-8 pb-10 lg:pt-14">
          <div className="grid items-center gap-10 md:grid-cols-[minmax(0,1fr)_18rem] lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-14">
            <div className="min-w-0">
              <span className="label-caps text-muted-foreground">
                {fmt(t.hero.eyebrow, { samples: TOTAL_SAMPLES })}
              </span>
              <h1 className="mt-3 max-w-xl text-4xl leading-none text-balance sm:text-5xl">
                {t.hero.title}
              </h1>
              <p className="text-muted-foreground mt-5 max-w-xl text-base leading-relaxed sm:text-lg">
                {t.hero.lede}
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Button size="lg" asChild>
                  <MarketingLink href={creatorHref("sfx")}>{t.hero.generate}</MarketingLink>
                </Button>
                <Button size="lg" variant="ghost" asChild>
                  <a href="#collections">{t.hero.browse}</a>
                </Button>
                <Button size="lg" variant="ghost" asChild>
                  <Link to="/sfx/library">{t.rail.soundLibrary}</Link>
                </Button>
              </div>
            </div>
            <SiteArt slot="sfx" shape="side" className="max-md:hidden" />
          </div>

          <div id="collections" className="relative mt-12 scroll-mt-20 md:scroll-mt-4">
            <SearchIcon
              className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.search.placeholder}
              aria-label={t.search.label}
              className="pr-9 pl-9"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label={t.search.clear}
                className="text-muted-foreground hover:text-foreground absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-1"
              >
                <XIcon className="size-4" />
              </button>
            )}
          </div>

          <p className="readout text-muted-foreground mt-3" aria-live="polite">
            {needle
              ? fmt(t.search.matches, {
                  matches: matches.length,
                  total: indexed.length,
                  query: query.trim(),
                })
              : fmt(t.search.summary, { collections: indexed.length, samples: totalSamples })}
          </p>
        </header>

        {matches.length === 0 && (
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
            <div key={group} className="scroll-mt-20 py-6 md:scroll-mt-0">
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

        <section className="border-border/60 mt-10 flex flex-wrap items-center justify-between gap-4 border-t pt-8">
          <p className="text-base">
            {t.prompting.tip}{" "}
            <Link to={SFX_PROMPTING_HREF} className="text-muted-foreground hover:text-foreground underline underline-offset-4">
              {t.prompting.title}
            </Link>
          </p>
          <Button asChild>
            <Link to="/download">{t.download}</Link>
          </Button>
        </section>
      </main>
      </SitePanel>
      </SiteRailLayout>
    </div>
  );
}

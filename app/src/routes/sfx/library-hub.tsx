/**
 * `/sfx/library`: every category and subcategory of the sound library on R2,
 * with counts. The /sfx hub's shape (rail, search, one shelf per family), so
 * the two read as one site; the families here are the library's categories.
 *
 * Everything on the page comes from the index snapshot
 * (`content/sfx/library-index.json`), so all of it is in the prerendered
 * HTML. The search only hides rows that are already there.
 */

import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { LayersIcon, LayoutGridIcon, ScrollTextIcon, SearchIcon, SunIcon, XIcon, ZapIcon } from "@/lib/icons";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MarketingLink } from "@/components/marketing-link";
import { SeoHead, breadcrumbJsonLd } from "@/components/seo-head";
import { SitePanel } from "@/components/site/site-frame";
import {
  SiteRail,
  SiteRailCard,
  SiteRailLayout,
  SiteShelf,
  SiteShelfTile,
  type SiteRailGroup,
} from "@/components/site/site-tracks";
import { assetUrl } from "@/lib/asset-url";
import { coverCard, coverTile } from "@/content/sfx/types";
import { creatorHref } from "@/lib/marketing-links";
import {
  LIBRARY,
  LIBRARY_CATEGORIES,
  LIBRARY_TRAIL,
  LICENCE_NAME,
  LICENCE_PATH,
  libraryCategoryLabel,
  libraryCover,
  libraryCount,
  libraryPath,
  librarySubName,
  type LibraryCategory,
} from "@/content/sfx/library";

const CATEGORY_ICONS: Record<string, SiteRailGroup["links"][number]["icon"]> = {
  ambience: SunIcon,
  texture: LayersIcon,
  oneshot: ZapIcon,
};

function categoryId(category: string): string {
  return `library-${category}`;
}

const RAIL: SiteRailGroup[] = [
  {
    heading: "Browse",
    links: LIBRARY_CATEGORIES.map((c) => ({
      href: `#${categoryId(c.category)}`,
      label: libraryCategoryLabel(c.category),
      icon: CATEGORY_ICONS[c.category] ?? LayersIcon,
    })),
  },
  {
    heading: "Collections",
    links: [
      { href: "/sfx/", label: "All sound effects", icon: LayoutGridIcon },
      { href: `${LICENCE_PATH}/`, label: "Licence", icon: ScrollTextIcon },
    ],
  },
];

const SUB_TOTAL = LIBRARY_CATEGORIES.reduce((n, c) => n + c.subcategories.length, 0);

export function SfxLibraryHubPage() {
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();

  const shown = useMemo<LibraryCategory[]>(
    () =>
      LIBRARY_CATEGORIES.map((c) => {
        const label = libraryCategoryLabel(c.category).toLowerCase();
        return {
          ...c,
          subcategories: needle
            ? c.subcategories.filter((s) => `${s.name} ${s.slug} ${label}`.toLowerCase().includes(needle))
            : c.subcategories,
        };
      }).filter((c) => c.subcategories.length > 0),
    [needle],
  );
  const matched = shown.reduce((n, c) => n + c.subcategories.length, 0);
  const total = LIBRARY.count.toLocaleString("en-US");

  return (
    <div className="text-foreground">
      <SeoHead
        title={`Free sound effects library: ${total} sounds to download | Mirli`}
        description={`${total} sound effects made with Mirli, in ${SUB_TOTAL} groups: ambience loops, texture loops and one-shots. Play any of them in the browser and download the MP3.`}
        path="/sfx/library"
        image={coverCard(libraryCover("ambience"))}
        imageAlt="Cover art for the Mirli sound library"
        jsonLd={[breadcrumbJsonLd(LIBRARY_TRAIL.map((c) => ({ name: c.label, path: c.to })))]}
      />

      <SiteRailLayout>
        <SiteRail
          groups={RAIL}
          cta={
            <SiteRailCard
              title="Make your own"
              body="Every prompt here is yours to copy, edit and generate again."
              action={
                <Button size="sm" className="w-full" asChild>
                  <MarketingLink href={creatorHref("sfx")}>Open the generator</MarketingLink>
                </Button>
              }
            />
          }
        />
        <SitePanel>
          <main className="min-w-0 px-4 pb-28 md:pb-12 lg:px-8">
            <header className="pt-8 pb-10 lg:pt-14">
              <span className="label-caps text-muted-foreground">
                {total} sounds · {SUB_TOTAL} groups · MP3
              </span>
              <h1 className="mt-3 max-w-xl text-4xl leading-none text-balance sm:text-5xl">Sound library</h1>
              <p className="readout text-muted-foreground mt-4">
                <Link className="underline underline-offset-4" to={LICENCE_PATH}>
                  {LICENCE_NAME}
                </Link>{" "}
                · free for commercial use · no credit needed
              </p>

              <div className="relative mt-10">
                <SearchIcon
                  className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
                  aria-hidden="true"
                />
                <Input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search the library, e.g. “rain”, “market”, “whoosh”"
                  aria-label="Search the sound library"
                  className="pr-9 pl-9"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    aria-label="Clear search"
                    className="text-muted-foreground hover:text-foreground absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-1"
                  >
                    <XIcon className="size-4" />
                  </button>
                )}
              </div>
              <p className="readout text-muted-foreground mt-3" aria-live="polite">
                {needle ? `${matched} of ${SUB_TOTAL} groups` : `${SUB_TOTAL} groups, ${total} sounds`}
              </p>
            </header>

            {LIBRARY_CATEGORIES.length === 0 && (
              <p className="border-border/60 text-muted-foreground border-t py-12 text-sm">Library coming soon</p>
            )}
            {LIBRARY_CATEGORIES.length > 0 && shown.length === 0 && (
              <p className="border-border/60 text-muted-foreground border-t py-12 text-sm">
                No matches.{" "}
                <MarketingLink href={creatorHref("sfx")} className="text-foreground underline">
                  Generate it
                </MarketingLink>
              </p>
            )}

            {shown.map((c) => (
              <div key={c.category} className="scroll-mt-20 py-6 md:scroll-mt-0">
                <SiteShelf
                  id={categoryId(c.category)}
                  title={libraryCategoryLabel(c.category)}
                  more={
                    <span className="readout text-muted-foreground">
                      {c.subcategories.length} groups · {libraryCount(c.category, c.count)}
                    </span>
                  }
                >
                  {c.subcategories.map((s) => (
                    <SiteShelfTile
                      key={s.slug}
                      name={librarySubName(s)}
                      sub={libraryCount(c.category, s.count)}
                      to={libraryPath(c.category, s.slug)}
                      art={
                        <img
                          src={assetUrl(coverTile(libraryCover(c.category, s.slug)))}
                          alt=""
                          width={416}
                          height={416}
                          className="size-full object-cover"
                          loading="lazy"
                          decoding="async"
                        />
                      }
                    />
                  ))}
                </SiteShelf>
              </div>
            ))}

            <section className="border-border/60 mt-10 flex flex-wrap items-center justify-between gap-4 border-t pt-8">
              <Link to="/sfx" className="text-muted-foreground hover:text-foreground text-base underline underline-offset-4">
                Sound effect collections
              </Link>
              <Button asChild>
                <Link to="/download">Download Mirli</Link>
              </Button>
            </section>
          </main>
        </SitePanel>
      </SiteRailLayout>
    </div>
  );
}

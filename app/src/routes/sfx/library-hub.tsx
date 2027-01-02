/**
 * `/sfx/library`: every category and subcategory of the sound library on R2,
 * with counts. The /sfx hub's shape (search, one shelf per family), so
 * the two read as one site; the families here are the library's categories.
 *
 * The groups come from the index snapshot (`content/sfx/library-index.json`),
 * so all of them are in the prerendered HTML and the search only hides them.
 * The sounds that match are listed above, from an index the browser fetches
 * once someone uses the search (`content/sfx/library-search.ts`).
 */

import { useMemo } from "react";
import { Link } from "react-router-dom";
import { LayersIcon, LayoutGridIcon, SparklesIcon, SunIcon, ZapIcon } from "@/lib/icons";

import { Button } from "@/components/ui/button";
import { CollectionSearch, Stage, StageImage } from "./stage";
import { MarketingLink } from "@/components/marketing-link";
import { SeoHead, breadcrumbJsonLd } from "@/components/seo-head";
import { LibraryResults, useLibrarySearch } from "@/components/sfx/library-results";
import { SitePanel } from "@/components/site/site-frame";
import {
  SiteShelf,
  SiteShelfTile,
  type SiteRailGroup,
} from "@/components/site/site-tracks";
import { assetUrl } from "@/lib/asset-url";
import { coverCard, coverTile } from "@/content/sfx/types";
import { creatorHref } from "@/lib/marketing-links";
import { matchesWords, queryWords, withoutLabel } from "@/lib/match-words";
import { useUrlText } from "@/lib/url-query";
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

const SUB_TOTAL = LIBRARY_CATEGORIES.reduce((n, c) => n + c.subcategories.length, 0);

export function SfxLibraryHubPage() {
  const [query, setQuery] = useUrlText();
  const needle = query.trim();
  const sounds = useLibrarySearch(query);

  const shown = useMemo<LibraryCategory[]>(
    () => {
      const words = queryWords(needle);
      return LIBRARY_CATEGORIES.map((c) => {
        const rest = withoutLabel(words, libraryCategoryLabel(c.category));
        return {
          ...c,
          subcategories: c.subcategories.filter((s) => matchesWords(`${s.name} ${s.slug}`, rest)),
        };
      }).filter((c) => c.subcategories.length > 0);
    },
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

        <SitePanel>
          <main className="sfx-page">
            <Stage
              tile={<StageImage src={libraryCover("ambience")} />}
              kicker={`${total} sounds · ${SUB_TOTAL} groups · MP3`}
              title="Sound library"
              log={<><Link className="underline underline-offset-4" to={LICENCE_PATH}>{LICENCE_NAME}</Link> · free for commercial use · no credit needed</>}
            >
              <Button size="lg" asChild>
                <MarketingLink href={creatorHref("sfx")}><SparklesIcon />Open the generator</MarketingLink>
              </Button>
              <Button size="lg" variant="ghost" asChild>
                <Link to="/sfx"><LayoutGridIcon />All sound effects</Link>
              </Button>
            </Stage>
            <div className="sfx-discovery">
              <CollectionSearch query={query} onChange={setQuery} onFocus={sounds.warm} placeholder="Search the library, e.g. “rain”, “market”, “whoosh”"
                label="Search the sound library" clear="Clear search" />
              <nav className="sfx-jumps" aria-label="Browse">
                {shown.map(({ category }) => {
                  const Icon = CATEGORY_ICONS[category] ?? LayersIcon;
                  return (
                    <Button variant="outline" key={category} asChild>
                      <a href={`#${categoryId(category)}`}><Icon />{libraryCategoryLabel(category)}</a>
                    </Button>
                  );
                })}
              </nav>
            </div>
            <p className="readout text-muted-foreground mt-3" aria-live="polite">
              {needle && `${matched} of ${SUB_TOTAL} groups${sounds.loading ? " · loading sounds" : sounds.failed ? " · sounds unavailable" : ""}`}
            </p>

            {LIBRARY_CATEGORIES.length === 0 && (
              <p className="border-border/60 text-muted-foreground border-t py-12 text-sm">Library coming soon</p>
            )}
            {LIBRARY_CATEGORIES.length > 0 && shown.length === 0 && !sounds.loading && !sounds.failed && sounds.hits.length === 0 && (
              <p className="border-border/60 text-muted-foreground border-t py-12 text-sm">
                No matches.{" "}
                <MarketingLink href={creatorHref("sfx")} className="text-foreground underline">
                  Generate it
                </MarketingLink>
              </p>
            )}

            <LibraryResults query={query} hits={sounds.hits} title="Sounds" />

            {shown.map((c) => (
              <div key={c.category} className="sfx-shelf">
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
    </div>
  );
}

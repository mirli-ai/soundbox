import { AdPreview, useAdPreview } from "@/components/site/ad-preview";
import { sampleKind } from "@/content/sfx/game-music";
import { TryPrompt } from "@/components/site/try-prompt";
/**
 * `/sfx/:slug` — the programmatic landing-page template.
 *
 * One component renders every category; everything that differs between pages
 * lives in `@/content/sfx/categories.ts`. That split is the point: a new page
 * is a content commit, and the template can be improved for all of them at
 * once.
 *
 * It renders outside the app shell (see App.tsx) for the same reason /welcome
 * does, but carries the public /music page's own rail (`SiteRail`): jump
 * links, sibling collections and the "make your own" card, so the two
 * catalogue pages read as one site.
 *
 * Section order is chosen for the reader, not the crawler: the samples are the
 * first thing on the page because "let me hear one" is the actual reason
 * somebody searched. Everything argumentative comes after they have heard it.
 */

import { useMemo } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import {
  ArrowRightIcon,
  AudioLinesIcon,
  BookOpenIcon,
  CircleHelpIcon,
  LayoutGridIcon,
  SparklesIcon,
} from "@/lib/icons";

import { Button } from "@/components/ui/button";
import { SitePanel } from "@/components/site/site-frame";
import { CopyButton } from "@/components/docs-primitives";
import { SampleList, modelName, sampleFact, sampleQueue, samplesModels } from "@/components/sfx/sample-list";
import {
  SiteDock,
  SitePlayButton,
  SiteRail,
  SiteRailCard,
  SiteRailLayout,
  SiteShelf,
  SiteShelfTile,
  useSiteAudio,
} from "@/components/site/site-tracks";
import type { SiteRailGroup } from "@/components/site/site-tracks";
import { DuskTile } from "@/components/site/dusk-tile";
import { formatDuration } from "@/lib/format";
import { MarketingLink } from "@/components/marketing-link";
import { SeoHead, breadcrumbJsonLd, faqJsonLd } from "@/components/seo-head";
import { getCategory } from "@/content/sfx/categories";
import { coverCard, coverTile, isPublished } from "@/content/sfx/types";
import { Stage, StageImage } from "./stage";
import type { PublishedCategory } from "@/content/sfx/types";
import { creatorHref, REPO_URL, WELCOME_HREF } from "@/lib/marketing-links";
import { cn } from "@/lib/utils";
import { assetUrl } from "@/lib/asset-url";


/* ------------------------------------------------------------ primitives */

function Section({
  id,
  title,
  lede,
  children,
  className,
}: {
  id: string;
  title: string;
  lede?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section aria-labelledby={id} className={cn("scroll-mt-20 pt-14 md:scroll-mt-0", className)}>
      <h2
        id={id}
        className="font-display text-2xl leading-none font-extrabold text-balance uppercase sm:text-3xl"
      >
        {title}
      </h2>
      {lede && <p className="text-muted-foreground mt-3 max-w-2xl text-base leading-relaxed">{lede}</p>}
      <div className="mt-6">{children}</div>
    </section>
  );
}

/* ---------------------------------------------------------------- page */

function CategoryBody({ category, banner }: { category: PublishedCategory; banner: boolean }) {
  const { content } = category;
  const related = content.related
    .map((slug) => getCategory(slug))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  const queue = useMemo(() => sampleQueue(category.slug, content.samples), [category.slug, content.samples]);
  const audio = useSiteAudio(queue);
  const first = queue[0];
  // Main takes only: a comparison take is the same sound again, not more of the collection.
  const totalS = content.samples.reduce((n, s) => n + (sampleFact(category.slug, s.slug)?.[0] ?? 0), 0);
  const models = samplesModels(content.samples).map(modelName);

  return (
    <>
      {audio.element}
      <SiteDock audio={audio} />
      <SeoHead
        title={category.metaTitle}
        description={category.metaDescription}
        path={`/sfx/${category.slug}`}
        {...(category.coverImage
          ? {
              image: coverCard(category.coverImage),
              imageAlt: `Cover art for Mirli's ${category.name.toLowerCase()} sound effects`,
            }
          : {})}
        jsonLd={[
          faqJsonLd(content.faqs),
          breadcrumbJsonLd([
            { name: "Sound effects", path: "/sfx" },
            { name: category.name, path: `/sfx/${category.slug}` },
          ]),
        ]}
      />

      <Stage
        tile={
          category.coverImage ? (
            <StageImage src={category.coverImage} />
          ) : (
            <DuskTile name={category.name} className="size-full" />
          )
        }
        kicker="Sound effect collection"
        title={category.h1}
        log={[
          `${content.samples.length} sample${content.samples.length === 1 ? "" : "s"}`,
          totalS > 0 ? `${formatDuration(totalS)} in all` : null,
          models.join(", "),
        ]
          .filter(Boolean)
          .join(" · ")}
      >
        <SitePlayButton
          size="icon-lg"
          playing={Boolean(audio.current && audio.playing)}
          onClick={() => first && audio.toggle(audio.current?.id ?? first.id)}
          label={category.name}
        />
        <Button size="sm" asChild>
          <MarketingLink href={creatorHref(sampleKind(category.slug, category.content.samples[0]?.slug), category.content.samples[0]?.prompt)}>Generate your own</MarketingLink>
        </Button>
        <Button variant="outline" size="sm" asChild>
          <a href={REPO_URL} target="_blank" rel="noreferrer noopener">
            View on GitHub
          </a>
        </Button>
      </Stage>

      <Section id="samples" title={`${content.samples.length} samples`} className="pt-2">
        <SampleList categorySlug={category.slug} samples={content.samples} audio={audio} />
      </Section>

      <Section
        id="recipes"
        title="Prompts that work"
        lede="These models respond to physical description. Name the material, the action and the space."
      >
        <ul className="grid gap-4 sm:grid-cols-2">
          {content.recipes.map((r) => (
            <li key={r.label} className="bg-card border-border rounded-2xl border p-5">
              <h3 className="text-base font-semibold tracking-tight">{r.label}</h3>
              <div className="mt-2 flex items-start justify-between gap-2">
                <p className="text-muted-foreground min-w-0 font-mono text-xs leading-relaxed">
                  {r.prompt}
                </p>
                <><TryPrompt kind={sampleKind(category.slug)} prompt={r.prompt} /><CopyButton value={r.prompt} label="Copy prompt" className="-mt-1 -mr-1 shrink-0" /></>
              </div>
              <p className="text-muted-foreground mt-2 text-sm leading-relaxed">{r.why}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="craft" title={`Making ${category.name.toLowerCase()} sounds that fit`} lede={category.intro}>
        <div className="max-w-2xl space-y-7">
          {content.craft.map((c) => (
            <div key={c.heading}>
              <h3 className="text-base font-semibold tracking-tight">{c.heading}</h3>
              <p className="text-muted-foreground mt-2 leading-relaxed">{c.body}</p>
            </div>
          ))}
        </div>
      </Section>

      {banner && <AdPreview variant="banner" />}
      <Section id="faq" title="Frequently asked questions">
        <dl className="max-w-2xl space-y-6">
          {content.faqs.map((f) => (
            <div key={f.question}>
              <dt className="text-base font-semibold tracking-tight">{f.question}</dt>
              <dd className="text-muted-foreground mt-2 leading-relaxed">{f.answer}</dd>
            </div>
          ))}
        </dl>
      </Section>

      {related.length > 0 && (
        <div className="sfx-shelf">
          <SiteShelf id="related" title="Related collections">
            {related.map((c) => (
              <SiteShelfTile
                key={c.slug}
                name={c.name}
                to={`/sfx/${c.slug}`}
                sub={`${c.content?.samples.length ?? 0} samples`}
                art={c.coverImage
                  ? <img src={assetUrl(coverTile(c.coverImage))} alt="" loading="lazy" className="size-full object-cover" />
                  : <DuskTile name={c.name} className="size-full" />}
              />
            ))}
          </SiteShelf>
        </div>
      )}

      <footer className="text-muted-foreground mt-14 flex flex-wrap items-center gap-x-4 gap-y-2 py-8 text-sm">
        <Link to="/sfx" className="hover:text-foreground inline-flex items-center gap-1">
          All sound effect collections
          <ArrowRightIcon className="size-3.5" aria-hidden="true" />
        </Link>
        <a
          href={REPO_URL}
          target="_blank"
          rel="noreferrer noopener"
          className="hover:text-foreground"
        >
          GitHub
        </a>
        <MarketingLink href={WELCOME_HREF} className="hover:text-foreground">
          What Mirli is
        </MarketingLink>
      </footer>
    </>
  );
}

/**
 * The rail beside a collection, in the music page's shape: jump links to this
 * page's sections, then sibling collections, then the "make your own" card.
 */
function railGroups(category: PublishedCategory): SiteRailGroup[] {
  const related = category.content.related
    .map((slug) => getCategory(slug))
    .filter((c): c is NonNullable<typeof c> => Boolean(c && isPublished(c)));
  return [
    {
      heading: "On this page",
      links: [
        { href: "#samples", label: `${category.content.samples.length} samples`, icon: AudioLinesIcon },
        { href: "#recipes", label: "Prompts that work", icon: SparklesIcon },
        { href: "#craft", label: "Making them fit", icon: BookOpenIcon },
        { href: "#faq", label: "Questions", icon: CircleHelpIcon },
      ],
    },
    {
      heading: "Collections",
      links: [
        { href: "/sfx/", label: "All sound effects", icon: LayoutGridIcon },
        ...related.slice(0, 6).map((c) => ({ href: `/sfx/${c.slug}/`, label: c.name, icon: AudioLinesIcon })),
      ],
    },
  ];
}

export function SfxCategoryPage() {
  const placement = useAdPreview();
  const { slug } = useParams();
  const category = getCategory(slug);

  // An unwritten category must not render an empty template. Sending it to the
  // hub is both the right user outcome and the right crawler signal: there is
  // no thin page to index because there is no page.
  if (!category || !isPublished(category)) {
    return <Navigate to="/sfx" replace />;
  }

  return (
    <div className="text-foreground">
      <SiteRailLayout>
        <SiteRail
          groups={railGroups(category)}
          cta={placement === "rail" ? <AdPreview variant="rail" /> :
            <SiteRailCard
              title="Make your own"
              body="Every prompt here is yours to copy, edit and generate again."
              action={
                <Button size="sm" className="w-full" asChild>
                  <MarketingLink href={creatorHref(sampleKind(category.slug, category.content.samples[0]?.slug), category.content.samples[0]?.prompt)}>Open the generator</MarketingLink>
                </Button>
              }
            />
          }
        />
        <SitePanel>
        <main className="sfx-page sfx-detail">
          <CategoryBody category={category} banner={placement === "preview"} />
        </main>
        </SitePanel>
      </SiteRailLayout>
    </div>
  );
}

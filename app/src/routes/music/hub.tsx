/**
 * `/music`: the music landing page.
 *
 * Short on purpose: a hero, one shelf, the genre families, three lines on how
 * it works, four questions and one closing action. Everything else has its
 * own page: the full list is `/music/library`, each genre family is
 * `/music/genre/:slug`, each catalogue track is `/music/:slug`, and the
 * prompting advice is the docs guide at MUSIC_PROMPTING_HREF.
 *
 * It renders outside the app shell and must keep working with no backend
 * behind it; the static site build has none.
 */

import { Link } from "react-router-dom";
import { ArrowRightIcon, MusicIcon, SparklesIcon } from "@/lib/icons";

import { Button } from "@/components/ui/button";
import { MarketingLink } from "@/components/marketing-link";
import { SeoHead, breadcrumbJsonLd, faqJsonLd } from "@/components/seo-head";
import { SQUIRCLE_BOX } from "@/lib/squircle";
import { SiteShelf, SiteShelfTile, useSiteAudio } from "@/components/site/site-tracks";
import { FEATURED_SLUG, MUSIC_TRACKS } from "@/content/music/tracks";
import { getModelByCatalogId } from "@/content/models/models";
import { creatorHref } from "@/lib/marketing-links";
import { cn } from "@/lib/utils";
import { useLocale, useMessages, usePlural } from "@/i18n/context";
import { fmt } from "@/i18n/format";
import { intlLocale } from "@/i18n/locales";
import {
  MUSIC_PROMPTING_HREF,
  MusicFrame,
  PlayButton,
  Section,
  familyItems,
  publishedFamilies,
  useMusicItems,
  usePlayer,
} from "./shared";
import type { MusicItem } from "./shared";
import { RecordControls, RecordStage } from "./record";

/** The shelf: eight full-length tracks across genres. */
const SHELF_KEYS = [
  "track:glow-in-the-dark",
  "track:tailgate-prayer",
  "track:hasta-que-salga-el-sol",
  "track:no-ceiling",
  "track:starfire",
  "track:midnight-drift",
  "track:steady-wine",
  "track:rain-on-glass",
];

/** The three steps under "How it works", in order; the text is `music.how.steps`. */
const STEPS = ["describe", "lyrics", "render"] as const;

/** The questions, in order; the text is `music.faq.items`. */
const FAQS = ["free", "commercial", "vocals", "hardware"] as const;

function ShelfTile({ item }: { item: MusicItem }) {
  const { current } = usePlayer();
  return (
    <SiteShelfTile
      name={item.title}
      sub={item.genre}
      to={item.href ?? `/music/library#${item.key.replace(/[:/]/g, "-")}`}
      art={item.tile}
      overlay={
        <PlayButton
          id={item.id}
          title={item.title}
          size="sm"
          className={cn(
            "transition-opacity group-hover/tile:opacity-100 focus-visible:opacity-100",
            current?.id === item.id ? "opacity-100" : "opacity-85",
          )}
        />
      }
    />
  );
}

function MoreLink({ to, children }: { to: string; children: React.ReactNode }) {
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

export function MusicHubPage() {
  const t = useMessages().music;
  const plural = usePlural();
  const listFormat = new Intl.ListFormat(intlLocale(useLocale()), { type: "conjunction" });
  const items = useMusicItems();
  const byKey = new Map(items.map((i) => [i.key, i]));
  const shelf = SHELF_KEYS.flatMap((key) => byKey.get(key) ?? []);
  const families = publishedFamilies();
  const player = useSiteAudio(items.filter(item => item.key.startsWith("track:")), `music-${FEATURED_SLUG}`);
  const featured = MUSIC_TRACKS.find(track => `music-${track.slug}` === player.current?.id)
    ?? MUSIC_TRACKS.find(track => track.slug === FEATURED_SLUG);
  const current = byKey.get(`track:${featured?.slug}`);

  // Every model the library credits, each linked to its page where it has one.
  const models = [...new Map(items.map((i) => [i.modelId, i.modelLabel])).entries()];
  // "Made with A, B and C.": the language joins the names, the page links them.
  const [madeWithBefore, madeWithAfter = ""] = t.listen.madeWith.split("{models}");
  let modelIndex = 0;
  const modelList = listFormat.formatToParts(models.map(([, label]) => label)).map((part, i) => {
    if (part.type === "literal") return <span key={i}>{part.value}</span>;
    const [id, label] = models[modelIndex++];
    const page = getModelByCatalogId(id);
    return page ? (
      <Link key={i} to={`/models/${page.slug}`} className="text-foreground underline underline-offset-4">
        {label}
      </Link>
    ) : (
      <span key={i} className="text-foreground">
        {label}
      </span>
    );
  });

  const faqs = FAQS.map((id) => ({ id, ...t.faq.items[id] }));

  return (
    <MusicFrame player={player} items={items} overview>
      <SeoHead
        title={t.seo.title}
        description={fmt(t.seo.description, { count: MUSIC_TRACKS.length })}
        path="/music"
        jsonLd={[faqJsonLd(faqs), breadcrumbJsonLd([{ name: t.seo.breadcrumb, path: "/music" }])]}
      />

      {featured && (
        <RecordStage track={featured} spinning={player.playing && current?.id === `music-${featured.slug}`}>
          <h1 className="label-caps">{t.hero.title}</h1>
          <h2 className="record-title" aria-live="polite">
            <Link to={`/music/${featured.slug}`}>{featured.title}</Link>
          </h2>
          <p>{featured.scene ?? featured.genre} · {current?.modelLabel}</p>
          {current && player.current ? (
            <RecordControls audio={player} peaks={current.peaks}>
              <PlayButton id={current.id} title={current.title} />
            </RecordControls>
          ) : <PlayButton id={`music-${featured.slug}`} title={featured.title} />}
          <div className="flex flex-wrap items-center gap-4">
            <Button size="lg" asChild>
              <MarketingLink href={creatorHref("music")}>{t.hero.generate}</MarketingLink>
            </Button>
            <Link className="inline-flex items-center gap-2 text-sm font-medium hover:underline" to="/music/library">
              {t.hero.browse} <ArrowRightIcon className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </RecordStage>
      )}

      <nav className="record-nav" aria-label={t.rail.music}>
        <Link to="/music/library">{t.rail.links.library}</Link>
        <a href="#genres">{t.rail.genres}</a>
        <a href="#how">{t.how.title}</a>
        <Link to={MUSIC_PROMPTING_HREF}>{t.rail.links.craft}</Link>
        <a href="#faq">{t.faq.title}</a>
      </nav>
      <div className="pt-8">
        <SiteShelf id="listen" title={t.listen.title}
          more={<MoreLink to="/music/library">{plural(t.listen.all, items.length)}</MoreLink>}>
          {shelf.map((item) => (
            <ShelfTile key={item.key} item={item} />
          ))}
        </SiteShelf>
        <p className="text-muted-foreground mt-5 max-w-2xl text-sm leading-relaxed">
          {madeWithBefore}
          {modelList}
          {madeWithAfter}
        </p>
      </div>

      <Section id="genres" title={t.genres.title}>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {families.map((family) => {
            const members = familyItems(family, items);
            const genres = [...new Set(members.map((m) => m.genre))];
            return (
              <li key={family.slug} className="min-w-0">
                <Link to={`/music/genre/${family.slug}`} className="group bg-muted/40 hover:bg-muted flex min-w-0 items-center gap-4 rounded-2xl p-4 transition-colors">
                  <span className="flex shrink-0 -space-x-3">
                    {members.slice(0, 3).map((m) => (
                      <span
                        key={m.key}
                        className={cn("bg-muted ring-background block size-11 overflow-hidden ring-2", SQUIRCLE_BOX.row)}
                      >
                        {m.tile}
                      </span>
                    ))}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-base font-semibold underline-offset-4 group-hover:underline">
                      {family.name}
                    </span>
                    <span className="text-muted-foreground block truncate text-sm">{genres.join(", ")}</span>
                  </span>
                  <span className="readout text-muted-foreground shrink-0 tabular-nums">{members.length}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </Section>

      <Section id="how" title={t.how.title} more={<MoreLink to={MUSIC_PROMPTING_HREF}>{t.how.more}</MoreLink>}>
        <ol className="grid gap-6 sm:grid-cols-3">
          {STEPS.map((id, i) => (
            <li key={id} className="border-border/60 border-t pt-4">
              <p className="label-caps text-muted-foreground">0{i + 1}</p>
              <p className="mt-2 text-base font-semibold">{t.how.steps[id].label}</p>
              <p className="text-muted-foreground mt-1 text-sm leading-relaxed">{t.how.steps[id].body}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section id="faq" title={t.faq.title}>
        <dl className="divide-border/60 max-w-2xl divide-y">
          {faqs.map((faq) => (
            <div key={faq.id} className="py-4 first:pt-0">
              <dt className="text-base font-semibold tracking-tight">{faq.question}</dt>
              <dd className="text-muted-foreground mt-1.5 text-base leading-relaxed">{faq.answer}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <section className="border-border/60 mt-16 flex flex-wrap items-center justify-between gap-4 border-t pt-8">
        <p className="flex items-center gap-3 text-base">
          <MusicIcon className="text-muted-foreground size-5" aria-hidden="true" />
          {t.closing.body}
        </p>
        <Button asChild>
          <Link to="/download">
            <SparklesIcon aria-hidden="true" />
            {t.closing.download}
          </Link>
        </Button>
      </section>
    </MusicFrame>
  );
}

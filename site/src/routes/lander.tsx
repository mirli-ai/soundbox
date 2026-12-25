/**
 * One search landing page, rendered from `landers/content.ts`.
 *
 * The shape follows what a visitor arriving from a search needs, in order: a
 * single promise and a download button above the fold, something to hear at
 * once, a short numbered list of what it does (each with a real sound where
 * there is one), an honest comparison where the page is about an alternative,
 * the questions people actually ask, and the installers again at the bottom.
 * A page may also answer the licence question under its hero, show a film or a
 * command to copy, and list pages to listen to (the /games pages do).
 * Pages link to each other and are in the sitemap, but not in the top nav.
 *
 * The page with the read-along scene is the site's `/audiobooks`: under the
 * scene it shows the steps as screenshots (`AudiobookFlow`) instead of the
 * numbered list, and its questions fold open. The folded answers are still in
 * the HTML and in the FAQ structured data.
 */

import { Link } from "react-router-dom";

import { DownloadButton, PlatformPicker } from "@/components/download-cta";

import { VoiceComparison, VoiceHero } from "../landers/voice-comparison";
import { ReadAlong } from "../components/read-along";
import { AudiobookFlow } from "./audiobooks";
import { CopyBlock } from "@/components/docs-primitives";
import { SamplePlay } from "@/components/sample-play";
import { SiteVideo } from "@/components/site-video";
import { Button } from "@/components/ui/button";
import {
  faqJsonLd,
  breadcrumbJsonLd,
  SeoHead,
  softwareAppJsonLd,
} from "@/components/seo-head";
import { MarketingLink } from "@/components/marketing-link";
import { COMPARISON, COMPARISON_HEAD } from "@/content/comparison";
import { assetUrl } from "@/lib/asset-url";
import { REPO_URL } from "@/lib/marketing-links";
import {
  getLander,
  LANDERS,
  landerTrail,
  type Lander,
  type LanderTable,
  type ListenLink,
  type Section,
} from "../landers/content";

function Block({
  id,
  label,
  title,
  children,
}: {
  id?: string;
  label: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id ?? label}-h`}
      className="border-border/60 scroll-mt-16 border-t px-4 py-16 sm:py-20"
    >
      <div className="mx-auto w-full max-w-5xl">
        <p className="label-caps text-muted-foreground">{label}</p>
        <h2 id={`${id ?? label}-h`} className="mt-2 text-3xl sm:text-4xl">
          {title}
        </h2>
        <div className="mt-8">{children}</div>
      </div>
    </section>
  );
}

function SourceLink({ className }: { className?: string }) {
  return (
    <p className={className}>
      <a
        href={REPO_URL}
        target="_blank"
        rel="noreferrer noopener"
        className="text-muted-foreground hover:text-foreground underline underline-offset-4"
      >
        Read the source
      </a>
    </p>
  );
}

/** Pages to listen to, each with how much is on it. */
function ListenGrid({ links }: { links: ListenLink[] }) {
  return (
    <ul className="border-border grid border-t border-l sm:grid-cols-2 lg:grid-cols-4">
      {links.map((l) => (
        <li key={l.to} className="border-border border-r border-b">
          <Link
            to={l.to}
            className="hover:bg-accent focus-visible:ring-ring flex h-full flex-col gap-1 p-5 transition-colors focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset"
          >
            <span className="font-semibold tracking-tight">{l.label}</span>
            <span className="readout text-muted-foreground text-xs">{l.count}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** The pages to listen to, in one or two groups. */
function Listen({ listen }: { listen: NonNullable<Lander["listen"]> }) {
  return (
    <Block id="listen" label="Listen" title={listen.title}>
      <ListenGrid links={listen.links} />
      {listen.more ? (
        <>
          <h3 className="mt-10 mb-4 text-base font-semibold tracking-tight">{listen.more.title}</h3>
          <ListenGrid links={listen.more.links} />
        </>
      ) : null}
    </Block>
  );
}

/** Row names down the side, two columns to compare. */
function CompareTable({ head, rows }: Pick<LanderTable, "head" | "rows">) {
  return (
    <div className="border-border overflow-x-auto rounded-md border">
      <table className="w-full text-left text-sm sm:min-w-[32rem]">
        <thead>
          <tr className="border-border border-b">
            <th scope="col" className="p-3" />
            <th scope="col" className="label-caps text-muted-foreground p-3 font-normal">
              {head[0]}
            </th>
            <th scope="col" className="label-caps p-3 font-normal">
              {head[1]}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([row, left, right]) => (
            <tr key={row} className="border-border border-b last:border-b-0">
              <th scope="row" className="text-muted-foreground p-3 font-normal">
                {row}
              </th>
              <td className="text-muted-foreground p-3">{left}</td>
              <td className="p-3">{right}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Named points, or numbered steps. */
function Points({ section }: { section: Section }) {
  const List = section.ordered ? "ol" : "ul";
  return (
    <Block id={section.id} label={section.label} title={section.title}>
      {section.intro ? <p className="mb-5 max-w-3xl leading-relaxed">{section.intro}</p> : null}
      <List className={`max-w-3xl space-y-3 leading-relaxed ${section.ordered ? "list-decimal pl-6" : ""}`}>
        {section.items.map((item) => (
          <li key={item.name ?? item.body}>
            {item.name ? <strong className="font-semibold">{item.name} </strong> : null}
            <span className="text-muted-foreground">{item.body}</span>
          </li>
        ))}
      </List>
      {section.after ? (
        <p className="text-muted-foreground mt-5 max-w-3xl text-sm leading-relaxed">{section.after}</p>
      ) : null}
    </Block>
  );
}

/** The hero's buttons: the download, and the page's own second button. */
function HeroButtons({ lander }: { lander: Lander }) {
  const { button } = lander;
  if (!button) return <DownloadButton pickerHref="#download" className="mt-8" />;
  if (button.lead) {
    return (
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button size="lg" asChild>
          <MarketingLink href={button.to}>{button.label}</MarketingLink>
        </Button>
        <Button size="lg" variant="outline" asChild>
          {button.second ? (
            <MarketingLink href={button.second.to}>{button.second.label}</MarketingLink>
          ) : (
            <a href="#download">Download Mirli</a>
          )}
        </Button>
      </div>
    );
  }
  return (
    <div className="mt-8 flex flex-wrap items-start justify-center gap-3">
      <DownloadButton pickerHref="#download" />
      <Button size="lg" variant="outline" asChild>
        <Link to={button.to}>{button.label}</Link>
      </Button>
    </div>
  );
}

/** The default hero: centred text, the download button and one sample. */
function TextHero({ lander }: { lander: Lander }) {
  return (
    <section data-track="hero" aria-labelledby="lander-h1" className="px-4">
      <div className="mx-auto w-full max-w-3xl py-16 text-center sm:py-24">
        <p className="label-caps text-muted-foreground">{lander.eyebrow}</p>
        <h1 id="lander-h1" className="mt-4 text-4xl text-balance sm:text-6xl">
          {lander.headline}
        </h1>
        <p className="text-muted-foreground mx-auto mt-5 max-w-xl text-base leading-relaxed text-pretty sm:text-lg">
          {lander.lede}
        </p>

        <HeroButtons lander={lander} />
        <SourceLink className="mt-3 text-xs" />

        <div className="border-border mx-auto mt-10 max-w-md rounded-md border p-3 text-left">
          <p className="label-caps text-muted-foreground mb-2">
            Hear one first
          </p>
          {lander.hero && <SamplePlay id={lander.hero} compact={lander.heroCompact} />}
        </div>
      </div>
    </section>
  );
}

/**
 * The wide hero, after the audiobook pages people already know (ElevenLabs'
 * /audiobooks, Google Play's auto-narrated audiobooks): a two-line headline
 * with the buttons under it and a short lede beside it, then something to
 * hear across the full width. On a phone it stacks.
 */
function WideHero({ lander }: { lander: Lander }) {
  return (
    <section data-track="hero" aria-labelledby="lander-h1" className="px-4">
      <div className="mx-auto w-full max-w-6xl pt-14 pb-16 sm:pt-20 sm:pb-20">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-end lg:gap-16">
          <div>
            <p className="label-caps text-muted-foreground flex items-center gap-2">
              <span
                aria-hidden="true"
                className="bg-signal size-2 rounded-full"
              />
              {lander.eyebrow}
            </p>
            <h1
              id="lander-h1"
              className="mt-4 text-4xl leading-[0.95] text-balance sm:text-5xl lg:text-6xl"
            >
              {lander.headline}
            </h1>
          </div>
          <p className="text-muted-foreground text-base leading-relaxed text-pretty lg:pb-1">
            {lander.lede}
          </p>
        </div>

        <div className="mt-8 flex flex-wrap items-start gap-3">
          <DownloadButton pickerHref="#download" className="items-start" />
        </div>

        {lander.readAlong ? (
          <ReadAlong id="scene" className="mt-12" />
        ) : (
          <div className="border-border mt-12 max-w-md rounded-md border p-3">
            <p className="label-caps text-muted-foreground mb-2">
              Hear one first
            </p>
            {lander.hero && <SamplePlay id={lander.hero} />}
          </div>
        )}
      </div>
    </section>
  );
}

function LanderPage({ lander }: { lander: Lander }) {
  const quiet = Boolean(lander.readAlong);
  const related = lander.related
    .map((path) => getLander(path))
    .filter((l): l is Lander => Boolean(l));

  // The pages under /games name their parent; the rest have none to name.
  const trail = landerTrail(lander);
  const crumbs =
    trail.length > 1
      ? trail.map((c) => ({ name: c.label, path: c.to }))
      : [{ name: lander.eyebrow.split(" · ")[1] ?? lander.eyebrow, path: `/${lander.path}` }];

  return (
    <main id="main" data-lander={lander.path}>
      <SeoHead
        title={lander.seoTitle}
        description={lander.seoDescription}
        path={`/${lander.path}`}
        image={lander.image}
        imageAlt={lander.imageAlt}
        jsonLd={[
          ...(lander.readAlong ? [softwareAppJsonLd()] : []),
          faqJsonLd(
            lander.faq.map((f) => ({ question: f.question, answer: f.answer })),
          ),
          breadcrumbJsonLd([
            { name: "Mirli", path: "/" },
            ...crumbs,
          ]),
        ]}
      />

      {/* ------------------------------------------------------------ hero */}
      {lander.slug === "elevenlabs" ? (
        <>
          <VoiceHero lander={lander} />
          <Block id="alternatives" label="Quick comparison" title="Which one fits your project?">
            <VoiceComparison />
          </Block>
        </>
      ) : lander.heroWide ? (
        <WideHero lander={lander} />
      ) : (
        <TextHero lander={lander} />
      )}

      {/* ------------------------------------------------------------ film */}
      {lander.film ? (
        <Block id="film" label="Film" title={lander.film.title}>
          <SiteVideo
            src={lander.film.src}
            poster={lander.film.poster}
            label={lander.film.label}
            caption={lander.film.caption}
          />
        </Block>
      ) : null}

      {/* --------------------------------------------------------- command */}
      {lander.command ? (
        <Block id="connect" label="Set up" title={lander.command.title}>
          <div className="max-w-3xl space-y-4">
            <p className="leading-relaxed">{lander.command.intro}</p>
            <CopyBlock code={lander.command.code} label={lander.command.label} />
            <p className="leading-relaxed">{lander.command.after}</p>
            <p className="text-sm">
              <Link to={lander.command.link.to} className="underline underline-offset-4">
                {lander.command.link.label}
              </Link>
            </p>
          </div>
        </Block>
      ) : null}

      {/* ----------------------------------------------------------- table */}
      {lander.table ? (
        <Block id={lander.table.id} label={lander.table.label} title={lander.table.title}>
          <CompareTable head={lander.table.head} rows={lander.table.rows} />
          {lander.table.note ? (
            <p className="text-muted-foreground mt-3 text-xs leading-relaxed">{lander.table.note}</p>
          ) : null}
        </Block>
      ) : null}

      {/* --------------------------------------------------------- licence */}
      {lander.licence ? (
        <Block id="licence" label="Licence" title={lander.licence.title}>
          <p className="max-w-3xl leading-relaxed">{lander.licence.body}</p>
          <p className="mt-4 text-sm">
            <Link to={lander.licence.link.to} className="underline underline-offset-4">
              {lander.licence.link.label}
            </Link>
          </p>
        </Block>
      ) : null}

      {/* ---------------------------------------------------------- listen */}
      {lander.listen && !lander.listen.last ? (
        <Listen listen={lander.listen} />
      ) : null}

      {/* -------------------------------------------------------- sections */}
      {lander.sections?.map((s) => <Points key={s.id} section={s} />)}

      {/* ---------------------------------------------------------- tricks */}
      {lander.readAlong ? (
        <AudiobookFlow title={lander.tricksTitle} />
      ) : (
        <Block id="what" label={lander.tricksLabel ?? "What it does"} title={lander.tricksTitle}>
          <ol className="border-border grid border-t border-l sm:grid-cols-2 lg:grid-cols-3">
            {lander.tricks.map((trick, i) => (
              <li key={trick.title} className="border-border flex flex-col gap-3 border-r border-b p-5">
                <span className="readout text-muted-foreground text-xs" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="text-base font-semibold tracking-tight">{trick.title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  {trick.body}
                  {trick.link ? (
                    <>
                      {" "}
                      <Link
                        to={trick.link.to}
                        className="text-foreground underline underline-offset-4"
                      >
                        {trick.link.label}
                      </Link>
                      .
                    </>
                  ) : null}
                </p>
                {trick.sample ? <SamplePlay id={trick.sample} className="mt-auto pt-2" /> : null}
              </li>
            ))}
          </ol>

          {lander.shot ? (
            <figure className="border-border mt-10 overflow-hidden rounded-md border">
              <img
                src={assetUrl(lander.shot.src)}
                alt={lander.shot.alt}
                loading="lazy"
                className="block h-auto w-full"
              />
            </figure>
          ) : null}
        </Block>
      )}

      {lander.listen?.last ? <Listen listen={lander.listen} /> : null}

      {/* --------------------------------------------------------- compare */}
      {lander.compare ? (
        <Block id="compare" label="Is it for you?" title={lander.compare}>
          <CompareTable head={COMPARISON_HEAD} rows={COMPARISON} />
          <p className="text-muted-foreground mt-3 text-xs leading-relaxed">
            Hosted services differ from one another and change their terms; this
            describes them in general, not any one product&apos;s current plan.
          </p>
        </Block>
      ) : null}

      {/* ------------------------------------------------------------- faq */}
      <Block id="questions" label="Questions" title="What people ask first">
        {quiet ? (
          <div className="border-border max-w-3xl border-t">
            {lander.faq.map((f) => (
              <details
                key={f.question}
                data-question={f.question}
                className="border-border group border-b"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-semibold tracking-tight [&::-webkit-details-marker]:hidden">
                  {f.question}
                  <span
                    aria-hidden="true"
                    className="text-muted-foreground transition-transform group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="text-muted-foreground pb-5 text-sm leading-relaxed">
                  {f.answer}
                </p>
              </details>
            ))}
          </div>
        ) : (
          <dl className="max-w-3xl space-y-7">
            {lander.faq.map((f) => (
              <div key={f.question}>
                <dt className="font-semibold tracking-tight">{f.question}</dt>
                <dd className="text-muted-foreground mt-1.5 text-sm leading-relaxed">
                  {f.answer}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </Block>

      {/* -------------------------------------------------------- download */}
      <Block id="download" label="Download" title="Free, and on your machine">
        <PlatformPicker />
        <div data-track="related" className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-sm">
          {related.map((l) => (
            <Link
              key={l.path}
              to={`/${l.path}`}
              className="text-muted-foreground hover:text-foreground underline underline-offset-4"
            >
              {l.headline}
            </Link>
          ))}
          <Link
            to="/models"
            className="text-muted-foreground hover:text-foreground underline underline-offset-4"
          >
            Every model and its licence
          </Link>
        </div>
      </Block>
    </main>
  );
}

const cache = new Map<string, () => React.JSX.Element>();

/** A stable route component for one lander, so the router never remounts it. */
export function landerComponent(path: string): () => React.JSX.Element {
  let c = cache.get(path);
  if (!c) {
    const lander = getLander(path);
    if (!lander) throw new Error(`No lander at ${path}`);
    c = () => <LanderPage lander={lander} />;
    cache.set(path, c);
  }
  return c;
}

export const LANDER_PATHS = LANDERS.map((l) => l.path);

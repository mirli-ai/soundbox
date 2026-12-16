/**
 * Welcome — the public site's front door, prerendered at `/`.
 *
 * This used to be an app route living beside the shell. It is now part of
 * `site/` only (see `site/src/routes.tsx`), and the app has no marketing
 * routes at all. That move is what removed the live pieces: there is no
 * backend behind this page and no `QueryClientProvider` above it, so nothing
 * here may call a query hook. The hero plays pre-rendered files instead of
 * offering a prompt box with nothing behind it — see `Hero`.
 *
 * Two rules shaped everything else.
 *
 * 1. **Nothing here can fail.** Every sound is a pre-rendered file and every
 *    section is static. The one network call, the GitHub star count, is left
 *    out when it fails rather than shown as a dash.
 *
 * 2. **Show, then hand off.** The page says what Mirli makes and lets you hear
 *    it. The detail (models and their licences, the MCP tools, the studio,
 *    the generation pipeline) lives on /models, /mcp, /studio and the docs,
 *    each linked from the section that touches it. Caveats are stated once,
 *    where they are decided: licences on /models, signing at Download, the
 *    rest in the FAQ.
 */

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AudioLinesIcon,
  ArrowUpRightIcon,
  BookOpenIcon,
  CloudIcon,
  ExternalLinkIcon,
  StarIcon,
  TerminalIcon,
} from "@/lib/icons";

import { SeoHead, faqJsonLd, softwareAppJsonLd } from "@/components/seo-head";
import { Button } from "@/components/ui/button";
import { ProductShots } from "@/components/product-shots";
import { DownloadButton, PlatformPicker } from "@/components/download-cta";
import { HeroClips } from "@/components/hero-clips";
import { type ExampleId } from "@/content/examples";
import { assetUrl } from "@/lib/asset-url";
import { cloudWaitlistHref, MODELS_HUB_HREF, REPO_URL, repoFile } from "@/lib/marketing-links";
import { cn } from "@/lib/utils";
import { SiteArt, type ArtSlot } from "@/components/site-art";
import { useLocale, useMessages } from "@/i18n/context";
import { intlLocale } from "@/i18n/locales";
import { rich } from "@/i18n/format";
import { LanguageLinks } from "@/i18n/language-links";

/* ------------------------------------------------------------------- data */

/**
 * What the hero lets you hear: three sound effects, two pieces of music (one
 * sung) and a voice, so six cards cover everything the app makes. Each is a
 * real render from `content/examples.ts`. The order is the order of the slots
 * in `components/hero-clips.tsx`: the second and fifth are the large cards.
 */
const HERO_SAMPLES: ExampleId[] = [
  "chip-impact",
  "song-own-machine",
  "chip-ambience",
  "inst-lofi",
  "voice-narrator-carol",
  "door-heavy-vault",
];

/* ------------------------------------------------------------ primitives */

function Section({
  id,
  className,
  children,
  labelledBy,
}: {
  id?: string;
  className?: string;
  labelledBy: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      className={cn("border-border/60 border-t px-4 py-16 sm:py-20", className)}
    >
      <div className="mx-auto w-full max-w-5xl">{children}</div>
    </section>
  );
}

function SectionHead({
  id,
  eyebrow,
  title,
  art,
  children,
}: {
  id: string;
  eyebrow: string;
  title: string;
  /** A small picture set against the right edge, level with the heading. */
  art?: ArtSlot;
  children?: React.ReactNode;
}) {
  if (art) {
    return (
      <div className="flex items-end justify-between gap-8">
        <SectionHead id={id} eyebrow={eyebrow} title={title}>
          {children}
        </SectionHead>
        <SiteArt slot={art} shape="tile" className="max-md:hidden" />
      </div>
    );
  }
  return (
    <div className="max-w-2xl">
      <p className="label-caps text-primary">
        {eyebrow}
      </p>
      <h2
        id={id}
        className="font-heading mt-2 text-2xl font-semibold tracking-tight text-balance sm:text-3xl"
      >
        {title}
      </h2>
      {children && (
        <p className="text-muted-foreground mt-3 leading-relaxed">{children}</p>
      )}
    </div>
  );
}

/**
 * Fenced snippet.
 *
 * `min-w-0` and `overflow-x-auto` are both load-bearing at 375px, and they are
 * not the same fix. The scroller stops the <pre> from being drawn wider than
 * its box; `min-w-0` stops the box — a grid item, whose automatic minimum size
 * is otherwise min-content — from *demanding* the width of the longest curl
 * line and dragging the whole column past the viewport with it.
 */
function Code({ children, label }: { children: string; label: string }) {
  return (
    <div className="bg-muted/50 ring-border min-w-0 overflow-hidden rounded-xl ring-1 ring-inset">
      <div className="text-muted-foreground border-border/60 flex items-center gap-2 border-b px-3 py-1.5 text-xs font-medium">
        <TerminalIcon className="size-3.5 shrink-0" aria-hidden="true" />
        {label}
      </div>
      <pre className="overflow-x-auto px-3 py-3 text-xs leading-relaxed">
        <code className="font-mono">{children}</code>
      </pre>
    </div>
  );
}

/* ------------------------------------------------------------------ hero */

/** GitHub's public repo endpoint, from the same `REPO_URL` every link uses. */
const REPO_API = REPO_URL.replace("https://github.com/", "https://api.github.com/repos/");

/** The star count for the secondary button. Fetched after load and left out
 *  if the request fails or is rate limited: the button never shows a dash. */
function useStars(): number | null {
  const [stars, setStars] = useState<number | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch(REPO_API, { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { stargazers_count?: number } | null) => {
        if (typeof d?.stargazers_count === "number") setStars(d.stargazers_count);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);
  return stars;
}

/**
 * Say what it is, then let it be heard.
 *
 * The audio sites that do this well (Stable Audio, Suno, ElevenLabs) put real
 * output with a play button in the first screen. Here the output is the
 * first screen: one headline, one sentence and two buttons in the middle,
 * and six renders around them as cards, each playable without installing
 * anything (`HeroClips`). The layout is the one on claude.com/programs/startups,
 * with sounds where that page has films: cards at three sizes scattered
 * either side of the copy, the corner ones cut off by the section's edge.
 */
function Hero() {
  const stars = useStars();
  const m = useMessages().home.hero;
  const numbers = intlLocale(useLocale());

  return (
    <>
      <section
        aria-labelledby="hero-heading"
        className="relative overflow-x-clip"
      >
        {/* Decorative only: a soft wash behind the headline, drawn from the
            accent token. Hidden from assistive tech. */}
        <div
          aria-hidden="true"
          className="bg-primary/12 pointer-events-none absolute -top-48 left-1/2 size-[34rem] -translate-x-1/2 rounded-full blur-3xl"
        />

        {/* Capped at 1440px so the cards, which are sized as a share of this
            box, stop growing on a very wide window and stay clear of the copy. */}
        <div className="relative mx-auto w-full max-w-[90rem] xl:h-[780px]">
          <div className="relative z-10 mx-auto max-w-[41rem] px-4 pt-16 pb-10 text-center xl:px-0 xl:pt-44 xl:pb-0">
            <p className="label-caps text-muted-foreground inline-flex items-center gap-2">
              <span aria-hidden="true" className="bg-signal size-1.5 rounded-full" />
              {m.eyebrow}
            </p>

            <h1
              id="hero-heading"
              className="font-heading mt-4 text-5xl leading-[0.98] font-semibold tracking-tight text-balance xl:text-7xl"
            >
              {m.title}
            </h1>

            <p className="text-muted-foreground mx-auto mt-5 max-w-xl text-base leading-relaxed text-pretty sm:text-lg">
              {m.lede}
            </p>

            <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row sm:items-start">
              <DownloadButton pickerHref="#install" />
              <Button size="lg" variant="outline" asChild>
                <a href={REPO_URL} target="_blank" rel="noreferrer noopener">
                  <StarIcon aria-hidden="true" />
                  {m.star}
                  {stars !== null ? (
                    <span className="text-muted-foreground tabular-nums">
                      {stars.toLocaleString(numbers)}
                    </span>
                  ) : null}
                </a>
              </Button>
            </div>
            <p className="text-muted-foreground mt-4 text-sm">
              {rich(m.noGpu, {
                cloud: (text) => (
                  <a
                    href={cloudWaitlistHref("home-hero")}
                    className="text-foreground underline underline-offset-4"
                  >
                    {text}
                  </a>
                ),
              })}
            </p>
          </div>

          <HeroClips ids={HERO_SAMPLES} />
        </div>
      </section>

    </>
  );
}

/* ------------------------------------------------------------ what it makes */

/**
 * A quiet beat between agents and the studio: one plain line and a row of
 * chips. The hero already plays one of each kind of sound, so this only says
 * what Mirli makes and hands off: the first four chips are links to the
 * pages that cover each in full, the rest are plain facts. It used to be three
 * picture cards, which made the top of the page compete with itself.
 */
const MAKES: { key: "sfx" | "music" | "voices" | "audiobooks" | "gpu" | "offline" | "openSource"; href?: string }[] = [
  { key: "sfx", href: "/sfx" },
  { key: "music", href: "/music" },
  { key: "voices", href: "/voices" },
  { key: "audiobooks", href: "/audiobooks" },
  { key: "gpu" },
  { key: "offline" },
  { key: "openSource" },
];

const CHIP = "inline-flex h-8 items-center rounded-full border px-3.5 text-sm";

function WhatItMakes() {
  const t = useMessages().home.makes;
  return (
    <section
      id="what"
      aria-labelledby="what-heading"
      className="border-border/60 border-t px-4 py-24 sm:py-32"
    >
      <div className="mx-auto w-full max-w-3xl text-center">
        {/* The site sets every h2 as a display title (site/src/site.css), and
            this beat is meant to be quiet, so the heading is for screen
            readers and the visible line is plain text. */}
        <h2 id="what-heading" className="sr-only">
          {t.title}
        </h2>
        <p className="text-muted-foreground text-lg leading-relaxed text-balance sm:text-xl">
          {t.line}
        </p>
        <ul className="mt-8 flex flex-wrap justify-center gap-2">
          {MAKES.map((m) => (
            <li key={m.key}>
              {m.href ? (
                <Link
                  to={m.href}
                  className={cn(
                    CHIP,
                    "border-border-strong text-foreground hover:bg-accent focus-visible:ring-ring/50 outline-none transition-colors focus-visible:ring-3",
                  )}
                >
                  {t.chips[m.key]}
                </Link>
              ) : (
                <span className={cn(CHIP, "border-border/60 text-muted-foreground")}>
                  {t.chips[m.key]}
                </span>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ studio */

/** The running app, captured rather than drawn. Everything else about the
 *  studio lives on /studio. */
function Studio() {
  const t = useMessages().home.studio;
  return (
    <Section id="screens" labelledBy="screens-heading">
      <SectionHead id="screens-heading" eyebrow={t.eyebrow} title={t.title}>
        {t.body}
      </SectionHead>
      <div className="mt-8">
        <ProductShots />
      </div>
      <div className="mt-6">
        <Button variant="outline" asChild>
          <Link to="/studio">{t.cta}</Link>
        </Button>
      </div>
    </Section>
  );
}

/* -------------------------------------------------------------- audiobooks */

/**
 * The audiobook editor, captured rather than drawn, and what it does in one
 * list. Everything else about it lives on /audiobooks.
 */
const BOOK_POINTS = [
  "Import EPUB, PDF, Word, text or a web page, or start from one of 42 bundled public-domain classics.",
  "Give the narrator and each character a voice, and fix names with a pronunciation dictionary.",
  "Lay music and ambience under a chapter, ducked under the narration.",
  "Check each chapter against ACX's published numbers, then export MP3, M4B, FLAC or WAV.",
  "Listen with the text highlighted as it is read, or ask the editor's assistant to make changes you accept or undo.",
];

function Audiobooks() {
  return (
    <Section id="audiobooks" labelledBy="audiobooks-heading">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:items-center lg:gap-10">
        <div>
          <SectionHead id="audiobooks-heading" eyebrow="New · Audiobooks" title="Turn a manuscript into an audiobook" />
          <ul className="text-muted-foreground mt-5 list-disc space-y-2 pl-5 text-sm leading-relaxed">
            {BOOK_POINTS.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
          <div className="mt-6">
            <Button variant="outline" asChild>
              <Link to="/audiobooks">See audiobooks</Link>
            </Button>
          </div>
        </div>
        <img
          src={assetUrl("/product/app-audiobook-cast.webp")}
          alt="The Mirli audiobook editor: a chapter list, the chapter's paragraphs each tagged with who reads it and whether it is voiced, the cast with a voice for the narrator and each character, and the chapter's timeline."
          width={1440}
          height={900}
          loading="lazy"
          decoding="async"
          className="ring-border/70 aspect-[16/10] w-full min-w-0 rounded-xl object-cover object-top shadow-lg ring-1"
        />
      </div>
    </Section>
  );
}

/* ------------------------------------------------------------------ agents */

const MCP_ADD = "claude mcp add --transport http mirli http://127.0.0.1:17494/mcp";

/**
 * One section for the agent story, where there used to be three (a card, the
 * Agents-page mock with OpenTelemetry and skills, and the API/curl block).
 * The detail is on /mcp and in the API reference.
 */
function ForAgents() {
  const t = useMessages().home.agents;
  return (
    <Section id="agents" labelledBy="agents-heading" className="bg-muted/20">
      <div className="grid items-center gap-10 md:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0">
          <SectionHead id="agents-heading" eyebrow={t.eyebrow} title={t.title}>
            {t.body}
          </SectionHead>
          <div className="mt-6 max-w-3xl">
            <Code label="Claude Code">{MCP_ADD}</Code>
          </div>
          <p className="text-muted-foreground mt-6 max-w-2xl leading-relaxed">
            {rich(t.skills, {
              watch: (text) => (
                <Link to="/blog/bring-your-games-to-life" className="text-foreground underline underline-offset-4">
                  {text}
                </Link>
              ),
            })}
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Button variant="outline" asChild>
              <Link to="/mcp">{t.connect}</Link>
            </Button>
            <Button variant="ghost" asChild>
              <Link to="/docs/reference">{t.reference}</Link>
            </Button>
          </div>
        </div>
        <div className="max-md:hidden">
          <SiteArt slot="agents" shape="side" />
        </div>
      </div>
    </Section>
  );
}

/* ----------------------------------------------------------------- compare */

/** The rows the home page shows, in order. "Account" is in the hero and
 *  "Agents" has its own section, so they are left out; the landing pages keep
 *  the full table (content/comparison.ts). */
const HOME_ROWS = ["runsOn", "cost", "models", "rights", "offline", "source"] as const;

function Compare() {
  const t = useMessages().home.compare;
  return (
    <Section id="compare" labelledBy="compare-heading">
      <SectionHead id="compare-heading" eyebrow={t.eyebrow} title={t.title} art="compare">
        {t.body}
      </SectionHead>
      <div className="border-border mt-8 overflow-x-auto rounded-md border">
        <table className="w-full min-w-[32rem] text-left text-sm">
          <thead>
            <tr className="border-border border-b">
              <th scope="col" className="p-3" />
              <th scope="col" className="label-caps text-muted-foreground p-3 font-normal">
                {t.hosted}
              </th>
              <th scope="col" className="label-caps p-3 font-normal">
                Mirli
              </th>
            </tr>
          </thead>
          <tbody>
            {HOME_ROWS.map((key) => t.rows[key]).map(([row, hosted, ours]) => (
              <tr key={row} className="border-border border-b last:border-b-0">
                <th scope="row" className="text-muted-foreground p-3 font-normal">
                  {row}
                </th>
                <td className="text-muted-foreground p-3">{hosted}</td>
                <td className="p-3">{ours}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mt-3 max-w-2xl text-xs leading-relaxed">
        {t.note}
      </p>
    </Section>
  );
}

/* --------------------------------------------------------------- questions */

/** The questions the home page answers, from content/faq.ts, in order. */
const HOME_FAQ = ["free", "gpu", "offline", "commercial", "mac", "models", "renamed"] as const;

function useHomeFaq() {
  const items = useMessages().home.faq.items;
  return HOME_FAQ.map((key) => items[key]);
}

function Questions() {
  const t = useMessages().home.faq;
  const faq = useHomeFaq();
  return (
    <Section id="questions" labelledBy="questions-heading">
      <SectionHead id="questions-heading" eyebrow={t.eyebrow} title={t.title} art="questions" />
      <dl className="mt-8 grid max-w-5xl gap-x-12 gap-y-7 md:grid-cols-2">
        {faq.map((f) => (
          <div key={f.question}>
            <dt className="font-semibold tracking-tight">{f.question}</dt>
            <dd className="text-muted-foreground mt-1.5 text-sm leading-relaxed">{f.answer}</dd>
          </div>
        ))}
      </dl>
      <p className="text-muted-foreground mt-8 text-sm">
        {rich(t.more, {
          docs: (text) => (
            <Link to="/docs" className="text-foreground underline underline-offset-4">
              {text}
            </Link>
          ),
          models: (text) => (
            <Link to={MODELS_HUB_HREF} className="text-foreground underline underline-offset-4">
              {text}
            </Link>
          ),
        })}
      </p>
    </Section>
  );
}

/* ---------------------------------------------------------------- download */

const AGENT_INSTALL_URL = repoFile("docs/INSTALL-AGENT.md");

function Download() {
  const t = useMessages().home.download;
  return (
    <Section id="install" className="scroll-mt-16" labelledBy="install-heading">
      <SectionHead id="install-heading" eyebrow={t.eyebrow} title={t.title} art="download">
        {t.body}
      </SectionHead>

      <PlatformPicker className="mt-8" />

      <div className="mt-8 max-w-3xl">
        <Code label={t.agentLabel}>{`${t.agentPrompt}\n${AGENT_INSTALL_URL}`}</Code>
      </div>
      <div className="mt-6 flex flex-wrap gap-2">
        <Button asChild>
          <a href={REPO_URL} target="_blank" rel="noreferrer noopener">
            <BookOpenIcon aria-hidden="true" />
            {t.readme}
          </a>
        </Button>
        <Button variant="outline" asChild>
          <Link to="/docs/install">{t.guide}</Link>
        </Button>
      </div>
    </Section>
  );
}

/* ------------------------------------------------------------------- cloud */

/**
 * For the visitor the rest of the page leaves out: no GPU, or not one big
 * enough. Mirli Cloud is the hosted version and is not open yet, so this hands
 * off to its waitlist. It sits after Download because the free app comes first.
 */
function Cloud() {
  const t = useMessages().home.cloud;
  return (
    <Section id="cloud" labelledBy="cloud-heading" className="bg-muted/20">
      <SiteArt slot="cloud" shape="band" />
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <SectionHead id="cloud-heading" eyebrow={t.eyebrow} title={t.title}>
          {t.body}
        </SectionHead>
        <Button size="lg" asChild className="shrink-0 self-start md:self-auto">
          <a href={cloudWaitlistHref("home")}>
            <CloudIcon aria-hidden="true" />
            {t.cta}
            <ArrowUpRightIcon aria-hidden="true" />
          </a>
        </Button>
      </div>
    </Section>
  );
}

/* ---------------------------------------------------------------- footer */

function Footer() {
  const t = useMessages().home.footer;
  return (
    <footer className="border-border/60 border-t px-4 py-12">
      <div className="mx-auto grid w-full max-w-5xl gap-8 sm:grid-cols-[1.5fr_1fr]">
        <div>
          <div className="flex items-center gap-2">
            <span className="bg-primary text-primary-foreground flex size-7 items-center justify-center rounded-lg">
              <AudioLinesIcon className="size-4" aria-hidden="true" />
            </span>
            <span className="font-heading font-semibold tracking-tight">Mirli</span>
          </div>
          <p className="text-muted-foreground mt-4 max-w-md text-sm leading-relaxed">
            <strong className="text-foreground font-medium">{t.licenceLead}</strong>{" "}
            {t.licence}
          </p>
        </div>

        <nav aria-label={t.label}>
          <h2 className="text-sm font-semibold tracking-tight">{t.elsewhere}</h2>
          <ul className="text-muted-foreground mt-3 space-y-2 text-sm">
            <li>
              <a
                href={REPO_URL}
                target="_blank"
                rel="noreferrer noopener"
                className="hover:text-foreground focus-visible:ring-ring inline-flex items-center gap-1.5 rounded focus-visible:ring-2 focus-visible:outline-none"
              >
                GitHub
                <ExternalLinkIcon className="size-3" aria-hidden="true" />
              </a>
            </li>
            <li>
              <a
                href={cloudWaitlistHref("home-footer")}
                className="hover:text-foreground focus-visible:ring-ring rounded focus-visible:ring-2 focus-visible:outline-none"
              >
                {t.waitlist}
              </a>
            </li>
            <li>
              <Link
                to={MODELS_HUB_HREF}
                className="hover:text-foreground focus-visible:ring-ring rounded focus-visible:ring-2 focus-visible:outline-none"
              >
                {t.models}
              </Link>
            </li>
            <li>
              <Link
                to="/docs/reference"
                className="hover:text-foreground focus-visible:ring-ring rounded focus-visible:ring-2 focus-visible:outline-none"
              >
                {t.api}
              </Link>
            </li>
            <li>
              <Link
                to="/press"
                className="hover:text-foreground focus-visible:ring-ring rounded focus-visible:ring-2 focus-visible:outline-none"
              >
                {t.press}
              </Link>
            </li>
            <li>
              <a
                href="mailto:investors@mirli.app"
                className="hover:text-foreground focus-visible:ring-ring rounded focus-visible:ring-2 focus-visible:outline-none"
              >
                {t.investors}
              </a>
            </li>
            <li>
              <Link
                to="/docs/privacy"
                className="hover:text-foreground focus-visible:ring-ring rounded focus-visible:ring-2 focus-visible:outline-none"
              >
                {t.privacy}
              </Link>
            </li>
            <li>
              <Link
                to="/docs/install"
                className="hover:text-foreground focus-visible:ring-ring rounded focus-visible:ring-2 focus-visible:outline-none"
              >
                {t.install}
              </Link>
            </li>
          </ul>
          <h2 className="mt-6 text-sm font-semibold tracking-tight">{t.guides}</h2>
          <ul className="text-muted-foreground mt-3 space-y-2 text-sm">
            <li>
              <Link
                to="/alternatives/elevenlabs"
                className="hover:text-foreground focus-visible:ring-ring rounded focus-visible:ring-2 focus-visible:outline-none"
              >
                {t.elevenlabs}
              </Link>
            </li>
            <li>
              <Link
                to="/alternatives/suno"
                className="hover:text-foreground focus-visible:ring-ring rounded focus-visible:ring-2 focus-visible:outline-none"
              >
                {t.suno}
              </Link>
            </li>
            <li>
              <Link
                to="/make/sound-effects"
                className="hover:text-foreground focus-visible:ring-ring rounded focus-visible:ring-2 focus-visible:outline-none"
              >
                {t.sfx}
              </Link>
            </li>
            <li>
              <Link
                to="/games"
                className="hover:text-foreground focus-visible:ring-ring rounded focus-visible:ring-2 focus-visible:outline-none"
              >
                {t.games}
              </Link>
            </li>
            <li>
              <Link
                to="/make/game-audio"
                className="hover:text-foreground focus-visible:ring-ring rounded focus-visible:ring-2 focus-visible:outline-none"
              >
                {t.gameAudio}
              </Link>
            </li>
            <li>
              <Link
                to="/make/voiceovers"
                className="hover:text-foreground focus-visible:ring-ring rounded focus-visible:ring-2 focus-visible:outline-none"
              >
                {t.voiceovers}
              </Link>
            </li>
          </ul>
          <h2 className="mt-6 text-sm font-semibold tracking-tight">{t.languages}</h2>
          <LanguageLinks className="text-muted-foreground mt-3 flex flex-wrap gap-x-3 gap-y-2 text-sm" />
        </nav>
      </div>
    </footer>
  );
}

/* ------------------------------------------------------------------ page */

export function WelcomePage() {
  const m = useMessages();
  const faq = useHomeFaq();
  return (
    <div className="text-foreground overflow-x-clip">
      {/* A new name says nothing on its own, so the title carries what it
          is as well as what it is called. */}
      <SeoHead
        title={m.home.seo.title}
        description={m.home.seo.description}
        path="/"
        jsonLd={[
          softwareAppJsonLd(),
          faqJsonLd(faq.map((f) => ({ question: f.question, answer: f.answer }))),
        ]}
      />
      <a
        href="#main"
        className="bg-card ring-ring sr-only rounded-lg px-3 py-2 text-sm font-medium focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:ring-2"
      >
        {m.common.skipToContent}
      </a>
      <main id="main">
        <Hero />

        <WhatItMakes />
        <ForAgents />
        <Studio />
        <Audiobooks />
        <Compare />
        <Questions />
        <Download />
        <Cloud />
      </main>
      <Footer />
    </div>
  );
}

/**
 * The shape of a feature page: what it does, something to play, how to do it
 * in Mirli, a few questions. One column, as `/stem-splitter` is.
 *
 * The words are in `app/src/i18n/<language>/features.ts`.
 */

import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import { DownloadButton } from "@/components/download-cta";
import { SeoHead, breadcrumbJsonLd, faqJsonLd } from "@/components/seo-head";
import { SitePanel } from "@/components/site/site-frame";
import { SitePlayButton, SiteScrubber, clock, type SiteAudio } from "@/components/site/site-tracks";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useMessages } from "@/i18n/context";
import { formatDuration } from "@/lib/format";
import { cn } from "@/lib/utils";

import { drawsOwnPanel } from "../components/app-frame";
import type { Layers } from "./use-layers";

/**
 * Features on `main` that no release has yet. Take a page out of this list
 * when the release with its feature is published, and its "next version" label
 * goes with it.
 */
const UNRELEASED = new Set(["/voices/design", "/sfx/loops", "/music/mastering", "/music/stems", "/games/export"]);

interface FeatureCopy {
  seo: { title: string; description: string };
  title: string;
  lede: string;
  steps: { title: string; items: string[] };
  questions: { question: string; answer: string }[];
}

export function FeaturePage({
  path,
  copy,
  docs,
  links,
  children,
}: {
  path: string;
  copy: FeatureCopy;
  /** The guide in the docs. */
  docs: string;
  /** Other pages worth opening from here. */
  links: { to: string; label: string }[];
  /** The demo. */
  children: ReactNode;
}) {
  const t = useMessages().features.shared;
  const unreleased = UNRELEASED.has(path);
  const page = (
    <main id="main" className="mx-auto max-w-3xl px-5 py-14 md:py-20">
      <SeoHead
        title={copy.seo.title}
        // Search results and llms.txt show this without the label on the page,
        // so it says so too. The answers wait for the release.
        description={unreleased ? `${t.next}: ${copy.seo.description}` : copy.seo.description}
        path={path}
        jsonLd={[breadcrumbJsonLd([{ name: copy.title, path }]), ...(unreleased ? [] : [faqJsonLd(copy.questions)])]}
      />
      {unreleased ? (
        <Badge variant="outline" className="mb-4">
          {t.next}
        </Badge>
      ) : null}
      <h1 className="font-display text-5xl leading-none text-balance uppercase [word-break:auto-phrase] sm:text-7xl">{copy.title}</h1>
      <p className="text-muted-foreground mt-5 text-lg text-pretty">{copy.lede}</p>

      <div className="mt-10">{children}</div>

      <section aria-labelledby="steps" className="mt-14">
        <h2 id="steps" className="text-xl font-semibold">
          {copy.steps.title}
        </h2>
        <ol className="text-muted-foreground mt-3 list-outside list-decimal space-y-2 ps-5">
          {copy.steps.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ol>
        <div className="mt-6 flex flex-wrap items-start gap-3">
          <DownloadButton pickerHref="/download" className="items-start" />
          <Button size="lg" variant="ghost" asChild>
            <Link to={docs}>{t.guide}</Link>
          </Button>
        </div>
        {unreleased ? <p className="text-muted-foreground mt-3 text-sm">{t.notYet}</p> : null}
      </section>

      <section aria-labelledby="questions" className="mt-14">
        <h2 id="questions" className="text-xl font-semibold">
          {t.questions}
        </h2>
        <dl className="mt-3 divide-y border-y">
          {copy.questions.map((q) => (
            <div key={q.question} className="py-5">
              <dt className="font-semibold">{q.question}</dt>
              <dd className="text-muted-foreground mt-2">{q.answer}</dd>
            </div>
          ))}
        </dl>
      </section>

      <nav aria-label={t.more} className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-sm">
        {links.map((l) => (
          <Link key={l.to} to={l.to} className="underline underline-offset-4">
            {l.label}
          </Link>
        ))}
      </nav>
    </main>
  );
  return drawsOwnPanel(path) ? <SitePanel>{page}</SitePanel> : page;
}

/** Play, the clock and the timeline for a set of layers. */
export function LayerTransport({ audio, label, className }: { audio: Layers; label: string; className?: string }) {
  const t = useMessages().features.shared;
  return (
    <div className={className}>
      <div className="flex items-center gap-3">
        <SitePlayButton size="icon-lg" playing={audio.playing} onClick={() => audio.toggle(label)} label={label} />
        {/* Time runs left to right in every language, as the timeline draws it. */}
        <div dir="ltr" className="flex min-w-0 flex-1 items-center gap-3">
          <span className="readout text-muted-foreground w-9 text-end tabular-nums">{clock(audio.time)}</span>
          <SiteScrubber audio={audio} className="min-w-0 flex-1" />
          <span className="readout text-muted-foreground w-9 tabular-nums">
            {audio.duration ? clock(audio.duration) : "–:––"}
          </span>
        </div>
      </div>
      <p className="text-muted-foreground mt-2 min-h-5 text-sm" role="status">
        {audio.failed ? t.failed : audio.loading ? t.loading : ""}
      </p>
    </div>
  );
}

export interface ClipRow {
  id: string;
  title: string;
  /** The title's language, where it is not the page's. */
  titleLang?: string;
  detail: string;
  durationS: number;
}

/**
 * Clips to play, each with its words in full. The playing one shows its
 * timeline. The words are English on every page, so `bdi` keeps their
 * punctuation in place on the Arabic one.
 */
export function ClipRows({ audio, rows }: { audio: SiteAudio; rows: ClipRow[] }) {
  return (
    <ul className="mt-3 divide-y border-y">
      {rows.map((row) => {
        const current = audio.current?.id === row.id;
        return (
          <li key={row.id} className="flex items-start gap-4 py-4">
            <SitePlayButton playing={current && audio.playing} onClick={() => audio.toggle(row.id)} label={row.title} />
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-pretty">
                <bdi lang={row.titleLang}>{row.title}</bdi>
              </p>
              <p className="text-muted-foreground mt-0.5 text-sm">
                <bdi lang="en">{row.detail}</bdi>
              </p>
              {current ? <SiteScrubber audio={audio} className="mt-1" /> : null}
            </div>
            <span className="readout text-muted-foreground pt-1 tabular-nums">{formatDuration(row.durationS)}</span>
          </li>
        );
      })}
    </ul>
  );
}

/** One choice out of a few, as a row of buttons. */
export function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
  className,
}: {
  label: string;
  options: { id: T; label: string }[];
  value: T;
  onChange: (id: T) => void;
  className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={cn("flex flex-wrap gap-2", className)}>
      {options.map((o) => (
        <Button
          key={o.id}
          variant={o.id === value ? "default" : "outline"}
          aria-pressed={o.id === value}
          onClick={() => onChange(o.id)}
        >
          {o.label}
        </Button>
      ))}
    </div>
  );
}

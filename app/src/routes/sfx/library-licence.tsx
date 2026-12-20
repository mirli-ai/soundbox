/**
 * `/sfx/library/licence`: the Mirli Sound Licence, the terms every file in the
 * sound library is offered under.
 *
 * Modelled on the Pixabay Content License (free, commercial, no credit) minus
 * its political-use and "immoral use" clauses, plus two of our own: no
 * Content ID claims, and no training generative audio models. The second one
 * is there because Stability AI's Community License forbids using Stable
 * Audio outputs to build or improve generative models, and every sound here
 * was made with Stable Audio 3. Not reviewed by counsel yet.
 */

import { Link } from "react-router-dom";

import { SeoHead, breadcrumbJsonLd } from "@/components/seo-head";
import { SitePanel } from "@/components/site/site-frame";
import { LIBRARY_TRAIL, LICENCE_NAME, LICENCE_PATH, LICENCE_VERSION } from "@/content/sfx/library";

const TRAIL = [...LIBRARY_TRAIL, { label: "Licence", to: LICENCE_PATH }];

const CAN = [
  "Use any sound for free, in commercial and personal work.",
  "Put it in videos, games, apps, films, podcasts, streams, ads and music.",
  "Cut it, loop it, layer it and process it however you like.",
  "Make money from what you make with it, YouTube included.",
  "Leave out the credit. A mention of Mirli is welcome, never required.",
];

const CANT = [
  "Sell or give away the sounds on their own, as they are or barely changed. No sound packs, sample libraries or uploads to other stock sites.",
  "Register a sound, or a work that is mostly the sound, with Content ID or any other fingerprinting service, or claim it as your own.",
  "Use the sounds to train or improve an AI model that generates audio.",
  "Use them to break the law or to deceive people.",
];

const PROMISE = [
  "We never register library sounds with Content ID, so a claim will never come from us.",
  "The licence doesn't expire. Work you made under it stays licensed even if these terms change later.",
];

function Section({ title, items }: { title: string; items: string[] }) {
  return (
    <section className="mt-10">
      <h2 className="label-caps text-muted-foreground">{title}</h2>
      <ul className="mt-4 space-y-3">
        {items.map((item) => (
          <li key={item} className="border-border border-l-2 pl-4 leading-relaxed">
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function SfxLibraryLicencePage() {
  return (
    <div className="text-foreground">
      <SeoHead
        title={`${LICENCE_NAME} | Mirli`}
        description="Free for commercial use, no credit needed, never claimed with Content ID. The terms for every sound in the Mirli sound library."
        path={LICENCE_PATH}
        jsonLd={[breadcrumbJsonLd(TRAIL.map((c) => ({ name: c.label, path: c.to })))]}
      />
      <SitePanel>
        <main className="mx-auto max-w-2xl px-4 pb-28 md:pb-12 lg:px-8">
          <header className="pt-8 pb-2 lg:pt-14">
            <span className="label-caps text-muted-foreground">{LICENCE_VERSION}</span>
            <h1 className="mt-3 text-4xl leading-none text-balance sm:text-5xl">{LICENCE_NAME}</h1>
            <p className="text-muted-foreground mt-4 text-lg">
              Free for commercial use. No credit needed. Never claimed.
            </p>
          </header>

          <Section title="You can" items={CAN} />
          <Section title="You can't" items={CANT} />
          <Section title="Our side" items={PROMISE} />

          <section className="mt-10">
            <h2 className="label-caps text-muted-foreground">How the sounds were made</h2>
            <p className="mt-4 leading-relaxed">
              Every sound in the library was generated on our own machines with Stable Audio 3 Small SFX. No one
              else's recordings went in. Each sound's page shows the prompt that made it.
            </p>
            <p className="readout text-muted-foreground mt-3">Powered by Stability AI</p>
          </section>

          <section className="mt-10">
            <h2 className="label-caps text-muted-foreground">Fine print</h2>
            <p className="mt-4 leading-relaxed">
              The sounds come as they are, with no warranty. Copyright in AI-generated audio differs from country to
              country; this licence grants whatever rights we hold in each sound. Questions go to{" "}
              <a className="underline underline-offset-4" href="mailto:anthony@mirli.app">
                anthony@mirli.app
              </a>
              .
            </p>
          </section>

          <p className="mt-12">
            <Link className="underline underline-offset-4" to="/sfx/library">
              Back to the library
            </Link>
          </p>
        </main>
      </SitePanel>
    </div>
  );
}

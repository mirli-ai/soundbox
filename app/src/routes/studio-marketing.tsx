/**
 * Studio — the page that sells the timeline, prerendered at `/studio`.
 *
 * These four sections all used to sit on the landing page, one after another.
 * That was four consecutive sticky scroll-stages between the hero and the
 * first word about models, which made the front door a studio tour with a
 * generator bolted to the top of it. The generator is what someone arrives
 * for; the studio is what they stay for, and those are two different pitches
 * that were fighting for the same screens.
 *
 * So the studio pitch moved here whole. Nothing was rewritten in the move —
 * `RevealEditRoutes`, `RevealStudio`, `RevealAgenticChat` and
 * `RevealWorkspace` are the same components rendered from a different
 * parent, deliberately, so the two pages cannot drift apart. What is new is
 * only the frame around them: a close that says where to go next. There is no
 * hero — the page opens on the workspace, because the banner a hero would have
 * carried is the same timeline the first section is built from.
 *
 * The same two rules as `welcome.tsx` apply and are worth restating because
 * this file is easy to reach for when adding "just one live bit":
 *
 * 1. **Nothing here may call a query hook.** This page is prerendered by
 *    vite-react-ssg with no backend behind it and no `QueryClientProvider`
 *    above it. `useModels()` here would throw at render, not degrade.
 * 2. **It must not oversell.** Every claim below is checkable against the
 *    component that follows it or against the server source those components
 *    were transcribed from — the intent split in `server/src/llm/studio.ts`,
 *    the panel shortcuts in `routes/story.tsx`, the audio-to-audio routes in
 *    `docs/AUDIOCPP.md`. If a sentence here cannot be traced to one of those,
 *    it does not belong.
 */

import { Link } from "react-router-dom";

import { SeoHead, softwareAppJsonLd } from "@/components/seo-head";
import { Button } from "@/components/ui/button";
import { RevealEditRoutes } from "@/components/reveal-edit-routes";
import { RevealStudio } from "@/components/reveal-studio";
import { RevealAgenticChat } from "@/components/reveal-agentic-chat";
import { RevealWorkspace } from "@/components/reveal-workspace";
import { GENERATOR_HREF, MODELS_HUB_HREF } from "@/lib/marketing-links";
import { useMessages } from "@/i18n/context";

/* ----------------------------------------------------------------- close */

/**
 * The end of the page, and the only place on it that asks for anything.
 *
 * A CTA rather than a copy of the landing page's footer: the site-wide footer
 * links live in the layout's header and on `/`, and duplicating the licence
 * paragraph here would mean two copies to keep true.
 */
function Close() {
  const t = useMessages().studio.close;
  return (
    <section
      aria-labelledby="studio-close-heading"
      className="border-border/60 bg-muted/20 border-t px-4 py-16 sm:py-20"
    >
      <div className="mx-auto w-full max-w-5xl">
        <div className="max-w-2xl">
          <h2
            id="studio-close-heading"
            className="font-heading text-2xl font-semibold tracking-tight text-balance sm:text-3xl"
          >
            {t.title}
          </h2>
          <p className="text-muted-foreground mt-3 leading-relaxed">
            {t.body}
          </p>
        </div>

        <div className="mt-8 flex flex-wrap gap-2">
          <Button asChild>
            <Link to={GENERATOR_HREF}>
              {t.install}
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to={MODELS_HUB_HREF}>{t.models}</Link>
          </Button>
          <Button variant="ghost" asChild>
            <Link to="/docs">{t.docs}</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ page */

export function StudioMarketingPage() {
  const m = useMessages();
  const t = m.studio;
  return (
    <div className="text-foreground overflow-x-clip">
      <SeoHead
        title={t.seo.title}
        description={t.seo.description}
        path="/studio"
        image="/product/app-studio.jpg"
        imageAlt={t.seo.imageAlt}
        jsonLd={[softwareAppJsonLd()]}
      />
      <a
        href="#main"
        className="bg-card ring-ring sr-only rounded-lg px-3 py-2 text-sm font-medium focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:ring-2"
      >
        {m.common.skipToContent}
      </a>
      <main id="main">
        {/* The page opens straight into the workspace — the hero that used to
            sit here restated the timeline banner the section below is already
            made of, so it was two of the same picture stacked.

            The heading stays, screen-reader-only: a document still needs one
            h1, and the sections beneath it are all h2s. Dropping it entirely
            would leave the page with no top-level heading at all, which is a
            worse trade than an invisible one. */}
        <h1 id="studio-hero-heading" className="sr-only">
          {t.heading}
        </h1>

        {/* The workspace goes first because it is the only section a reader
            can put their hands on: the dividers drag and the clips open their
            real menu. Establishing "this is a room you rearrange" before any
            of the capability sections means the rest land as things you do
            *in* that room rather than as a feature list — and a page whose
            first move is interactive sets a different expectation for the
            four that follow than another block of prose would. */}
        <RevealWorkspace />

        {/* Then the capabilities, in the order the studio is actually met: do
            something to one clip, build an arrangement out of several, then
            hand the arrangement to the chat box. Editing first because it is
            the smallest unit — a reader who has not yet accepted that a clip
            can be extended has no reason to care that four of them can be
            stacked. */}
        <RevealEditRoutes />
        <RevealStudio />
        <RevealAgenticChat />

        <Close />
      </main>
    </div>
  );
}

/**
 * `/models` — every model Mirli can run, in one list.
 *
 * This page used to advertise "five open-weight sound effect models" from a
 * Python backend that no longer exists. The real catalog spans
 * sound effects, music, voice and separation, all driven by one native
 * binary. See the docstring in `content/models/models.ts` for the rebuild.
 *
 * Constraints worth knowing before editing:
 *
 * - **No backend, no QueryClientProvider.** This page is prerendered by
 *   vite-react-ssg into static HTML. A react-query hook (`useModels`,
 *   `useHealth`) does not degrade here, it throws at render. Everything on
 *   the page comes from the static content module.
 * - **No render-time clocks or randomness**, for the same reason: whatever
 *   the prerender produced has to match what hydration produces.
 * - Counts in the copy come from `MODEL_STATS`, derived from the array. A
 *   hand-written count would be stale by the next catalog commit.
 */

import { Button } from "@/components/ui/button";
import { MarketingLink } from "@/components/marketing-link";
import { SeoHead } from "@/components/seo-head";
import { ModelsEngineNote, ModelsLicenceNote } from "@/components/models-disclaimer";
import { ModelCategorySection } from "@/components/models-list";
import { GENERATOR_HREF, WELCOME_HREF } from "@/lib/marketing-links";
import { MODEL_CATEGORY_ORDER, MODEL_STATS, MODELS } from "@/content/models/models";
import { useMessages } from "@/i18n/context";
import { fmt } from "@/i18n/format";

function Stat({ value, label }: { value: number; label: string }) {
  return (
    // A dl group is dt then dd, so the label comes first in the markup and
    // column-reverse keeps the number on top.
    <div className="bg-card/80 ring-border/60 flex flex-col-reverse justify-end rounded-xl px-4 py-3 ring-1">
      <dt className="text-muted-foreground mt-0.5 text-xs leading-snug">{label}</dt>
      <dd className="font-heading text-2xl font-semibold tracking-tight">{value}</dd>
    </div>
  );
}

export function ModelsHubPage() {
  const t = useMessages().models;
  return (
    <div className="text-foreground">
      <SeoHead
        title={t.seo.title}
        description={fmt(t.seo.description, { total: MODEL_STATS.total })}
        path="/models"
      />

      <div className="mx-auto w-full max-w-3xl px-4">
        <header className="py-12">
          <h1 className="font-heading text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
            {t.title}
          </h1>
          <p className="text-muted-foreground mt-4 max-w-2xl leading-relaxed">
            {fmt(t.lede, { total: MODEL_STATS.total })}
          </p>

          <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat value={MODEL_STATS.total} label={t.stats.total} />
            <Stat value={MODEL_STATS.listed} label={t.stats.listed} />
            <Stat value={MODEL_STATS.nonCommercial} label={t.stats.nonCommercial} />
            <Stat value={MODEL_STATS.unconfirmedLicence} label={t.stats.unconfirmed} />
          </dl>

          <div className="mt-6 flex flex-wrap gap-2">
            <Button asChild>
              <MarketingLink href={GENERATOR_HREF}>{t.install}</MarketingLink>
            </Button>
            <Button variant="outline" asChild>
              <MarketingLink href={WELCOME_HREF}>{t.whatIs}</MarketingLink>
            </Button>
          </div>
        </header>

        <div className="space-y-4">
          <ModelsEngineNote />
          <ModelsLicenceNote />
        </div>

        {/* One section per category, in a fixed order. The utility section is
            last on purpose: separators are not generators, and someone
            scanning for "what can I make" should not hit them first. */}
        <div className="pb-16">
          {MODEL_CATEGORY_ORDER.map((category) => (
            <ModelCategorySection
              key={category}
              category={category}
              models={MODELS.filter((model) => model.category === category)}
            />
          ))}
        </div>

        <footer className="border-border/60 text-muted-foreground border-t py-8 text-sm leading-relaxed">
          <p>
            {fmt(t.footer, {
              categories: MODEL_CATEGORY_ORDER.map((c) => t.categories[c].label).join(" · "),
            })}
          </p>
        </footer>
      </div>
    </div>
  );
}

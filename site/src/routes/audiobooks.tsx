/**
 * The flow on the site's `/audiobooks` page: one screenshot per step, picked
 * from a row of tabs. The page itself is the audiobooks lander
 * (`landers/content.ts`, `routes/lander.tsx`); this sits under its
 * read-along.
 *
 * Not to be confused with the app's own `/audiobooks` route
 * (`app/src/routes/audiobooks.tsx`), which is the shelf inside the running
 * app.
 *
 * The page sells one thing, so it stays short: no paragraph under a step, no
 * tour of every feature. How each part works is in `docs/AUDIOBOOKS.md`, and a
 * topic people search for on its own gets its own lander.
 *
 * The screenshots are real captures of the app on its mock backend, taken by
 * `scripts/capture-media.mjs` (the `app-audiobook-*` rows). To change one,
 * change the script, not the image.
 */

import { Link } from "react-router-dom";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { assetUrl } from "@/lib/asset-url";
import { cn } from "@/lib/utils";

const STEPS: { id: string; label: string; src: string; alt: string; focus?: string }[] = [
  {
    id: "import",
    label: "Import",
    src: "/product/app-audiobook-import.webp",
    alt: "Importing Pride and Prejudice: the sections Mirli found in the file, each marked as a chapter or as front or back matter, with a switch to include it.",
    focus: "object-center",
  },
  {
    id: "cast",
    label: "Cast",
    src: "/product/app-audiobook-cast.webp",
    alt: "The audiobook editor: paragraphs tagged with who reads each one (Narrator, Tomas, Mara), and the Cast tab with a voice for the narrator and each character.",
  },
  {
    id: "pronounce",
    label: "Names",
    src: "/product/app-audiobook-pronounce.webp",
    alt: "The Pronounce tab, with a rule that reads Marlow as MAR-low.",
  },
  {
    id: "sound",
    label: "Sound",
    src: "/product/app-audiobook-beds.webp",
    alt: "Suggested sound for a chapter: calm sea waves at night, a door slam and footsteps on wooden stairs, each with buttons to edit, accept or reject.",
  },
  {
    id: "export",
    label: "Export",
    src: "/product/app-audiobook-acx.webp",
    alt: "The export dialog's ACX check: a table of chapters with RMS, peak, noise floor, room tone, length and a pass or fail result.",
    focus: "object-center",
  },
];

export function AudiobookFlow({ title }: { title: string }) {
  return (
    <section
      id="flow"
      aria-labelledby="flow-h"
      className="border-border/60 scroll-mt-16 border-t px-4 py-16 sm:py-20"
    >
      <div className="mx-auto w-full max-w-5xl">
        <h2 id="flow-h" className="text-3xl sm:text-4xl">
          {title}
        </h2>
        <Tabs defaultValue={STEPS[0].id} className="mt-8 gap-4">
          <TabsList variant="line" aria-label="Steps" className="mb-1.5">
            {STEPS.map((step) => (
              <TabsTrigger key={step.id} value={step.id} className="sm:px-3">
                {step.label}
              </TabsTrigger>
            ))}
          </TabsList>
          {STEPS.map((step) => (
            // Mounted but hidden, so every screenshot is in the prerendered page.
            <TabsContent key={step.id} value={step.id} forceMount className="data-[state=inactive]:hidden">
              <img
                src={assetUrl(step.src)}
                alt={step.alt}
                width={1440}
                height={900}
                loading="lazy"
                decoding="async"
                // A phone gets a square crop on the part that matters: the
                // whole window is unreadable at that width.
                className={cn(
                  "border-border aspect-square w-full rounded-md border object-cover sm:aspect-[16/10]",
                  step.focus ?? "object-right",
                )}
              />
            </TabsContent>
          ))}
        </Tabs>
        <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <Link
            to="/docs/audiobooks"
            className="text-muted-foreground hover:text-foreground underline underline-offset-4"
          >
            Audiobooks guide
          </Link>
          <Link
            to="/docs/mcp-audiobooks"
            className="text-muted-foreground hover:text-foreground underline underline-offset-4"
          >
            Make one with your agent
          </Link>
        </div>
      </div>
    </section>
  );
}

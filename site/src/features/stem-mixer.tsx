/**
 * `/music/stems`: a song split in two, with the mixer a split track has in
 * Mirli: volume, mute and solo for each stem. Renders in
 * `public/features/stems/`, recorded in `public/features/renders.json`.
 */

import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { useMessages } from "@/i18n/context";
import { fmt } from "@/i18n/format";
import { assetUrl } from "@/lib/asset-url";

import { FeaturePage, LayerTransport } from "./page";
import { useLayers, type Layer } from "./use-layers";

const STEMS = ["vocals", "instrumental"] as const;
type Stem = (typeof STEMS)[number];

const LAYERS: Layer[] = STEMS.map((id) => ({ id, url: assetUrl(`/features/stems/${id}.mp3`), durationS: 41 }));

interface Level {
  /** Percent of the level the stem had in the song. */
  volume: number;
  muted: boolean;
  soloed: boolean;
}

const AS_SPLIT: Record<Stem, Level> = {
  vocals: { volume: 100, muted: false, soloed: false },
  instrumental: { volume: 100, muted: false, soloed: false },
};

export function StemMixerPage() {
  const t = useMessages().features.stems;
  const [levels, setLevels] = useState(AS_SPLIT);
  const set = (stem: Stem, change: Partial<Level>) =>
    setLevels((all) => ({ ...all, [stem]: { ...all[stem], ...change } }));

  const gains = useMemo(() => {
    const solo = STEMS.some((s) => levels[s].soloed);
    return Object.fromEntries(
      STEMS.map((s) => {
        const { volume, muted, soloed } = levels[s];
        return [s, muted || (solo && !soloed) ? 0 : volume / 100];
      }),
    );
  }, [levels]);
  const audio = useLayers(t.demo.song, LAYERS, gains, "vocals");

  return (
    <FeaturePage
      path="/music/stems"
      copy={t}
      docs="/docs/library-editing#mix-the-stems"
      links={[
        { to: "/stem-splitter", label: t.links.splitter },
        { to: "/music/mastering", label: t.links.mastering },
      ]}
    >
      <div className="border-border rounded-md border p-4">
        <LayerTransport audio={audio} label={t.demo.song} />
        <ul className="divide-y">
          {STEMS.map((stem) => {
            const name = t.demo[stem];
            const { volume, muted, soloed } = levels[stem];
            return (
              <li key={stem} className="flex flex-wrap items-center gap-x-4 gap-y-3 py-3 last:pb-0">
                <span className="w-28 font-semibold">{name}</span>
                <Slider
                  aria-label={fmt(t.demo.volume, { stem: name })}
                  className="order-last min-w-0 basis-full sm:order-none sm:flex-1 sm:basis-0"
                  value={[volume]}
                  max={100}
                  onValueChange={([v]) => set(stem, { volume: v })}
                />
                <span className="ms-auto flex gap-2 sm:ms-0">
                  <Button
                    size="sm"
                    variant={muted ? "default" : "outline"}
                    aria-label={`${t.demo.mute}, ${name}`}
                    aria-pressed={muted}
                    onClick={() => set(stem, { muted: !muted })}
                  >
                    {t.demo.mute}
                  </Button>
                  <Button
                    size="sm"
                    variant={soloed ? "default" : "outline"}
                    aria-label={`${t.demo.solo}, ${name}`}
                    aria-pressed={soloed}
                    onClick={() => set(stem, { soloed: !soloed })}
                  >
                    {t.demo.solo}
                  </Button>
                </span>
              </li>
            );
          })}
        </ul>
      </div>
      <p className="text-muted-foreground mt-3 text-sm">{t.note}</p>
    </FeaturePage>
  );
}

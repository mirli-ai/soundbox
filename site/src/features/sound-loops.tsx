/**
 * `/sfx/loops`: the same prompt with the Loop setting on and off, both set to
 * repeat, so the join can be heard. Renders in `public/features/loops/`,
 * recorded in `public/features/renders.json`.
 */

import { useMemo, useState } from "react";

import { useMessages } from "@/i18n/context";
import { assetUrl } from "@/lib/asset-url";

import { Choice, FeaturePage, LayerTransport } from "./page";
import { useLayers, type Layer } from "./use-layers";

type SoundId = "campfire" | "engine" | "rain" | "cave";
type Mode = "loop" | "plain";

/** Prompts as typed, and how long each file's repeating part is, in seconds. */
const SOUNDS: Record<SoundId, { prompt: string } & Record<Mode, number>> = {
  campfire: {
    prompt: "campfire crackling up close at night, soft pops and low flame",
    loop: 7.82156462585034,
    plain: 7.016326530612245,
  },
  engine: {
    prompt: "large ship engine room, deep steady diesel hum with a slow mechanical pulse",
    loop: 6.500113378684807,
    plain: 6.291451247165533,
  },
  rain: {
    prompt: "steady rain on a tin roof, close, dense small drops, no thunder",
    loop: 6.987596371882086,
    plain: 7.241337868480725,
  },
  cave: {
    prompt: "inside a deep cave, water dripping into a pool, long echo, low air rumble",
    loop: 9.327800453514739,
    plain: 8.72936507936508,
  },
};
const SOUND_IDS = Object.keys(SOUNDS) as SoundId[];
/** What each file carries of the neighbouring repeat, on both sides. */
const LEAD_S = 0.1;

export function SoundLoopsPage() {
  const t = useMessages().features.loops;
  const [sound, setSound] = useState<SoundId>("campfire");
  const [mode, setMode] = useState<Mode>("loop");

  const layers = useMemo<Layer[]>(
    () =>
      (["loop", "plain"] as const).map((m) => ({
        id: m,
        url: assetUrl(`/features/loops/${sound}-${m}.mp3`),
        loop: { start: LEAD_S, end: LEAD_S + SOUNDS[sound][m] },
      })),
    [sound],
  );
  const gains = useMemo(() => ({ loop: mode === "loop" ? 1 : 0, plain: mode === "plain" ? 1 : 0 }), [mode]);
  const audio = useLayers(t.sounds[sound], layers, gains, mode);

  return (
    <FeaturePage
      path="/sfx/loops"
      copy={t}
      docs="/docs/generating-sfx"
      links={[
        { to: "/sfx", label: t.links.sfx },
        { to: "/sfx/library", label: t.links.library },
      ]}
    >
      <Choice
        label={t.demo.sound}
        options={SOUND_IDS.map((id) => ({ id, label: t.sounds[id] }))}
        value={sound}
        onChange={setSound}
      />
      <div className="border-border mt-4 rounded-md border p-4">
        <p className="text-muted-foreground text-sm"><bdi lang="en">&ldquo;{SOUNDS[sound].prompt}&rdquo;</bdi></p>
        <LayerTransport audio={audio} label={t.sounds[sound]} className="mt-4" />
        <Choice
          label={t.demo.setting}
          options={[
            { id: "loop", label: t.demo.on },
            { id: "plain", label: t.demo.off },
          ]}
          value={mode}
          onChange={setMode}
        />
      </div>
      <p className="text-muted-foreground mt-3 text-sm">{t.note}</p>
    </FeaturePage>
  );
}

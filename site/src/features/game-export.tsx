/**
 * `/games/export`: the same four sounds exported with each built-in preset, to
 * play and to download. The zips are Mirli's own exports, `manifest.json` and
 * all, and the formats below are the presets in `docs/EXPORT-PRESETS.md`.
 */

import { useState } from "react";

import { useSiteAudio } from "@/components/site/site-tracks";
import { Button } from "@/components/ui/button";
import { useMessages } from "@/i18n/context";
import { fmt } from "@/i18n/format";
import { assetUrl } from "@/lib/asset-url";

import { Choice, ClipRows, FeaturePage } from "./page";

type PresetId = "godot" | "unity" | "unreal" | "web" | "mobile";

const PRESETS: Record<PresetId, { name?: string; ext: "wav" | "mp3"; rate: string; mono?: boolean; naming: Naming }> = {
  godot: { name: "Godot", ext: "wav", rate: "44.1 kHz, 16-bit", mono: true, naming: "snake" },
  unity: { name: "Unity", ext: "wav", rate: "48 kHz, 16-bit", naming: "pascal" },
  unreal: { name: "Unreal", ext: "wav", rate: "48 kHz, 16-bit", naming: "pascal" },
  web: { ext: "mp3", rate: "44.1 kHz", naming: "kebab" },
  mobile: { ext: "mp3", rate: "44.1 kHz", naming: "snake" },
};
const PRESET_IDS = Object.keys(PRESETS) as PresetId[];

type Naming = "snake" | "pascal" | "kebab";

const named: Record<Naming, (words: string[]) => string> = {
  snake: (w) => w.join("_"),
  kebab: (w) => w.join("-"),
  pascal: (w) => w.map((x) => x[0].toUpperCase() + x.slice(1)).join(""),
};

/** The prompts are as typed. */
const SOUNDS = [
  {
    words: ["door", "creak"],
    prompt: "old wooden tavern door creaking open slowly, rusty hinge, small stone room",
    durationS: 2.15,
  },
  { words: ["coin"], prompt: "single gold coin picked up, bright metallic ring, short, dry", durationS: 1.5 },
  {
    words: ["gravel", "steps"],
    prompt: "slow footsteps walking on loose gravel, close, outdoors, dry",
    durationS: 3.91,
  },
  {
    words: ["chest", "open"],
    prompt: "heavy wooden treasure chest lid opening, iron latch clack then creak",
    durationS: 2.5,
  },
];

export function GameExportPage() {
  const t = useMessages().features.gameExport;
  const [id, setId] = useState<PresetId>("godot");
  const preset = PRESETS[id];
  const label = (p: PresetId) => PRESETS[p].name ?? (p === "web" ? t.demo.web : t.demo.mobile);

  const rows = SOUNDS.map((s) => ({
    id: named.kebab(s.words),
    title: `${named[preset.naming](s.words)}.${preset.ext}`,
    detail: s.prompt,
    durationS: s.durationS,
  }));
  const audio = useSiteAudio(
    rows.map((r) => ({
      id: r.id,
      title: r.title,
      sub: "",
      url: assetUrl(`/features/game-export/${r.id}.mp3`),
      tile: null,
      durationS: r.durationS,
    })),
    undefined,
    { advance: false },
  );

  return (
    <FeaturePage
      path="/games/export"
      copy={t}
      docs="/docs/export-presets"
      links={[
        { to: "/sfx/loops", label: t.links.loops },
        { to: "/games", label: t.links.games },
      ]}
    >
      {audio.element}
      <Choice
        label={t.demo.preset}
        options={PRESET_IDS.map((p) => ({ id: p, label: label(p) }))}
        value={id}
        onChange={setId}
      />
      <p className="text-muted-foreground mt-4" aria-live="polite">
        {[
          preset.ext.toUpperCase(),
          preset.rate,
          preset.mono ? t.demo.mono : t.demo.stereo,
          ...(preset.ext === "wav" ? [] : [t.demo.ffmpeg]),
        ].join(" · ")}
      </p>
      <ClipRows audio={audio} rows={rows} />
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button variant="outline" asChild>
          <a href={assetUrl(`/features/game-export/mirli-sounds-${id}.zip`)} download>
            {fmt(t.demo.download, { preset: label(id) })}
          </a>
        </Button>
        <a
          href="https://stability.ai/community-license-agreement"
          className="text-muted-foreground hover:text-foreground text-sm underline underline-offset-4"
          target="_blank"
          rel="noreferrer"
        >
          Stability AI Community License
        </a>
      </div>
      <p className="text-muted-foreground mt-3 text-sm">{t.note}</p>
    </FeaturePage>
  );
}

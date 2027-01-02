/**
 * `/voices/design`: a voice from a written description, with the descriptions
 * and what came back. Renders in `public/features/voice-design/`, recorded in
 * `public/features/renders.json`.
 */

import { useSiteAudio } from "@/components/site/site-tracks";
import { useMessages } from "@/i18n/context";
import { fmt } from "@/i18n/format";
import { assetUrl } from "@/lib/asset-url";

import { ClipRows, FeaturePage, type ClipRow } from "./page";

/** What was typed, and the line the voice reads. */
const VOICES: ClipRow[] = ([
  {
    id: "keeper",
    title: "An old lighthouse keeper, low and gravelly, unhurried",
    detail: "Storm's coming in from the west. You'd best tie that boat up twice, and then come inside.",
    durationS: 6.24,
  },
  {
    id: "goblin",
    title: "A small goblin, squeaky, nasal and sly",
    detail: "Shiny coin, yes? Give it here, and maybe I remember where the key is.",
    durationS: 5.44,
  },
  {
    id: "reporter",
    title: "A young woman, bright and quick, like a sports reporter on the sideline",
    detail: "Two minutes left, one goal in it, and nobody in this stadium is sitting down!",
    durationS: 4.16,
  },
  {
    id: "grandmother",
    title: "An elderly woman, soft and kind, reading to a child at bedtime",
    detail: "And the little fox curled up under the hill, and do you know what she dreamed about?",
    durationS: 5.28,
  },
  {
    id: "computer",
    title: "A spaceship's computer, a calm woman with a flat, precise delivery",
    detail: "Cabin pressure is stable. Outer door will open in ten seconds. Please hold the rail.",
    durationS: 6.83,
  },
] satisfies ClipRow[]).map((row) => ({ ...row, titleLang: "en" }));

const HOST = {
  description: "A warm middle-aged man hosting a late night radio show, close to the microphone",
  line: "It's just gone midnight. If you're still up, pull in a chair. I've got a good one for you.",
  takes: [4.25, 4.64, 6.09],
};

export function VoiceDesignPage() {
  const t = useMessages().features.voiceDesign;
  const takes: ClipRow[] = HOST.takes.map((durationS, i) => ({
    id: `host-${i + 1}`,
    title: fmt(t.take, { n: i + 1 }),
    detail: HOST.line,
    durationS,
  }));
  const audio = useSiteAudio(
    [...VOICES, ...takes].map((row) => ({
      id: row.id,
      title: row.title,
      sub: "VoxCPM2",
      url: assetUrl(`/features/voice-design/${row.id}.mp3`),
      tile: null,
      durationS: row.durationS,
    })),
    undefined,
    { advance: false },
  );

  return (
    <FeaturePage
      path="/voices/design"
      copy={t}
      docs="/docs/voice-lab-describe"
      links={[
        { to: "/voices", label: t.links.voices },
        { to: "/models/voxcpm2", label: "VoxCPM2" },
      ]}
    >
      {audio.element}
      <h2 className="text-xl font-semibold">{t.demo}</h2>
      <ClipRows audio={audio} rows={VOICES} />
      <h2 className="mt-10 text-xl font-semibold">{t.takes}</h2>
      <p className="text-muted-foreground mt-2">
        <bdi lang="en">{HOST.description}</bdi>
      </p>
      <ClipRows audio={audio} rows={takes} />
      <p className="text-muted-foreground mt-4 text-sm">{t.note}</p>
    </FeaturePage>
  );
}

import { Link } from "react-router-dom";

import { DownloadButton } from "@/components/download-cta";
import { ScenePlayer } from "./scene-player";
import type { Lander } from "./content";

export function VoiceHero({ lander }: { lander: Lander }) {
  return (
    <section aria-labelledby="lander-h1" data-track="hero" className="px-4">
      <div className="mx-auto grid max-w-5xl items-center gap-6 py-8 lg:gap-10 lg:grid-cols-[1.2fr_1fr] lg:py-20">
        <div>
          <p className="label-caps text-muted-foreground">Audio guide · By Mirli</p>
          <h1 id="lander-h1" className="mt-4 text-4xl text-balance sm:text-5xl xl:text-6xl">
            {lander.headline}
          </h1>
          <p className="text-muted-foreground mt-5 max-w-xl leading-relaxed text-pretty sm:text-lg">
            {lander.lede}
          </p>
          <div className="mt-7 flex flex-wrap items-start gap-x-6 gap-y-4">
            <DownloadButton pickerHref="#download" className="items-start" />
            <a href="#alternatives" className="py-2 text-sm font-medium underline underline-offset-4">
              Compare all six ↓
            </a>
          </div>
        </div>
        <ScenePlayer />
      </div>
    </section>
  );
}

const choices = [
  {
    name: "Mirli", kind: "Desktop app", href: "/voices",
    uses: [
      "Voice cloning and design",
      "Podcasts and audiobooks",
      "Game dialogue and voiceovers",
      "Songs and instrumental scores",
      "Sound effects and ambience",
      "Multitrack editing and mixing",
    ],
    note: "Run Kokoro, Chatterbox and Qwen3-TTS in one app. Clone a voice, retake a line, generate a song with lyrics or split a track into stems. Mix the result locally without paying per minute.",
  },
  {
    name: "TTS-WebUI", kind: "Web interface", href: "https://github.com/rsxdalv/TTS-WebUI",
    uses: ["Comparing speech engines", "Auditioning voices", "Testing model settings"],
    note: "Switch between extensions such as Kokoro and Piper in a local browser interface. Each extension has its own setup and controls.",
  },
  {
    name: "Kokoro", kind: "Model", href: "https://huggingface.co/hexgrad/Kokoro-82M",
    uses: ["Short voiceovers", "Reading articles aloud", "Draft narration"],
    note: "Start with an included voice and a short paragraph. At 82 million parameters, Kokoro is a compact choice if you don’t need a clone.",
  },
  {
    name: "Chatterbox", kind: "Model family", href: "https://github.com/resemble-ai/chatterbox",
    uses: ["Voice cloning", "Expressive dialogue", "Retakes in the same voice"],
    note: "Give it a clean reference clip you have permission to use. Try Turbo for dialogue with cues like [chuckle].",
  },
  {
    name: "Qwen3-TTS", kind: "Model family", href: "https://github.com/QwenLM/Qwen3-TTS",
    uses: ["Character voice design", "Voice cloning", "Multilingual narration"],
    note: "Describe the pitch, pace and attitude you want in words. Pick the VoiceDesign variant for this, since the Base model takes a reference recording.",
  },
  {
    name: "Piper", kind: "Speech engine", href: "https://github.com/OHF-Voice/piper1-gpl",
    uses: ["Spoken alerts", "Batch narration", "Command-line automation"],
    note: "Send text to the command line to make spoken alerts or batch narration. Download a voice separately and check its model card.",
  },
];

export function VoiceComparison() {
  return (
    <>
      <p className="text-muted-foreground mb-6 max-w-2xl leading-relaxed">
        We built Mirli for the whole production. If you only need speech, three of the
        options below also run inside Mirli. Try Kokoro for a first read, Chatterbox for
        cloning or Qwen3-TTS for a voice you design from scratch.
      </p>
      <div className="border-border bg-card divide-border divide-y overflow-hidden rounded-xl border">
        <div className="label-caps text-muted-foreground hidden gap-6 px-5 py-3 md:grid md:grid-cols-[1fr_1.4fr_2.5fr]">
          <span>Tool</span><span>Best for</span><span>What to know</span>
        </div>
        {choices.map(({ name, kind, href, uses, note }) => (
          <div key={name} data-featured={name === "Mirli"} className="grid gap-2 p-5 md:grid-cols-[1fr_1.4fr_2.5fr] md:gap-6 data-[featured=true]:bg-signal/10">
            <div>
              {href.startsWith("/") ? (
                <Link to={href} className="font-semibold underline underline-offset-4">{name}</Link>
              ) : (
                <a href={href} className="font-semibold underline underline-offset-4">{name} ↗</a>
              )}
              <p className="text-muted-foreground mt-1 text-xs">{kind}</p>
            </div>
            <ul aria-label={`Best uses for ${name}`} className="marker:text-muted-foreground list-disc pl-4 text-sm leading-relaxed">
              {uses.map((use) => <li key={use}>{use}</li>)}
            </ul>
            <p className="text-muted-foreground text-sm leading-relaxed">{note}</p>
          </div>
        ))}
      </div>
      <p className="text-muted-foreground mt-5 max-w-3xl text-sm leading-relaxed">
        For paid work, check the <Link to="/models" className="underline underline-offset-4">model licence</Link> and
        voice permissions separately. For a quick test, try one line with a name, a date and a pause.
        Listen for the pronunciation and how the speaker handles the silence.
      </p>
    </>
  );
}

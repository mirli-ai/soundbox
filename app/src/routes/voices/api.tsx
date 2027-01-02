/**
 * `/voices/api`: the OpenAI-compatible speech API, with a working request and
 * the clip it made. The full reference is `docs/API-OPENAI.md`.
 */

import { Link } from "react-router-dom";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CopyBlock } from "@/components/docs-primitives";
import { MarketingLink } from "@/components/marketing-link";
import { SeoHead, breadcrumbJsonLd } from "@/components/seo-head";
import { useSiteAudio } from "@/components/site/site-tracks";
import { VOICE_CLIPS } from "@/content/voices/clips";
import { GENERATOR_HREF } from "@/lib/marketing-links";
import { ClipList, LinkGrid, Section, VoicesFrame, clipQueue, useVoiceManifest } from "./shared";

const API_CLIPS = VOICE_CLIPS.filter((c) => c.slug === "juno-hello");

const OPENAI_SNIPPET = `from openai import OpenAI

client = OpenAI(base_url="http://127.0.0.1:17494/v1", api_key="mirli")

with client.audio.speech.with_streaming_response.create(
    model="audiocpp-kokoro",
    voice="af_heart",
    input="Hi, I'm Juno. I found your order.",
    response_format="wav",
) as response:
    response.stream_to_file("juno.wav")`;

/** From `docs/API-ELEVENLABS.md`. */
const ELEVENLABS_SNIPPET = `import { createWriteStream } from "node:fs";
import { Readable } from "node:stream";
import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";

const client = new ElevenLabsClient({
  baseUrl: "http://127.0.0.1:17494/elevenlabs",
  apiKey: "mirli",
});

const audio = await client.textToSpeech.convert("default", {
  text: "Hello from Mirli.",
  modelId: "eleven_multilingual_v2",
  outputFormat: "wav_44100",
});
Readable.fromWeb(audio).pipe(createWriteStream("hello.wav"));`;

const ROUTES = [
  { route: "POST /v1/audio/speech", does: "Text to speech, as WAV, MP3 or PCM" },
  { route: "POST /v1/audio/transcriptions", does: "Speech to text" },
  { route: "GET /v1/audio/voices", does: "Saved voices and the installed models' own" },
];

export function VoicesApiPage() {
  const manifest = useVoiceManifest();
  const queue = clipQueue(API_CLIPS, manifest);
  const player = useSiteAudio(queue);

  return (
    <VoicesFrame player={player} queue={queue}>
      <SeoHead
        title="OpenAI-compatible TTS server, local and free | Mirli"
        description="Run Kokoro, Chatterbox and other open text to speech models behind OpenAI's /v1/audio/speech route, on your own machine. Change the base URL and keep your code."
        path="/voices/api"
        jsonLd={[
          breadcrumbJsonLd([
            { name: "Voices", path: "/voices" },
            { name: "API", path: "/voices/api" },
          ]),
        ]}
      />

      <header className="pt-8 lg:pt-14">
        <h1 className="text-4xl leading-none text-balance sm:text-5xl">OpenAI-compatible TTS server</h1>
        <p className="text-muted-foreground mt-4 max-w-2xl text-base leading-relaxed sm:text-lg">
          Change the base URL in any app that uses OpenAI&rsquo;s speech API. Pick any speech model you have installed
          and any voice you have saved.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Button asChild>
            <MarketingLink href={GENERATOR_HREF}>Download Mirli</MarketingLink>
          </Button>
          <Button variant="ghost" asChild>
            <Link to="/docs/api-openai">API reference</Link>
          </Button>
        </div>
      </header>

      <Section id="openai" title="Python">
        <CopyBlock code={OPENAI_SNIPPET} language="python" label="Copy the Python example" />
        <div className="mt-6">
          <ClipList clips={API_CLIPS} manifest={manifest} />
        </div>
      </Section>

      <Section id="routes" title="Routes">
        <dl className="divide-border/60 max-w-2xl divide-y">
          {ROUTES.map(({ route, does }) => (
            <div key={route} className="py-3 first:pt-0">
              <dt className="font-mono text-sm break-all">{route}</dt>
              <dd className="text-muted-foreground mt-1 text-base">{does}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section id="elevenlabs" title="Apps written for ElevenLabs">
        {/* Not in 0.11.1. Drop the badge when the release with it is out. */}
        <Badge variant="outline">Coming in the next version</Badge>
        <p className="text-muted-foreground mt-3 mb-6 max-w-2xl text-base leading-relaxed">
          Change the base URL here too. It covers speech, whole or streamed, sound effects, transcription, voices and
          models. Voice IDs are Mirli&rsquo;s own, so swap those as well.
        </p>
        <CopyBlock code={ELEVENLABS_SNIPPET} language="js" label="Copy the JavaScript example" />
        <Button variant="ghost" className="mt-4" asChild>
          <Link to="/docs/api-elevenlabs">ElevenLabs-compatible endpoints</Link>
        </Button>
      </Section>

      <Section id="more" title="More">
        <LinkGrid
          links={[
            { to: "/voices/languages", label: "Kokoro voice IDs" },
            { to: "/mcp", label: "MCP server for coding agents" },
          ]}
        />
      </Section>
    </VoicesFrame>
  );
}

/**
 * `/voices/languages`: every Kokoro voice that works in Mirli, by language,
 * each reading its language's one sentence, then the other models that speak
 * more languages.
 */

import { Link } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/docs-primitives";
import { MarketingLink } from "@/components/marketing-link";
import { SeoHead, breadcrumbJsonLd } from "@/components/seo-head";
import { SiteTrackList, SiteTrackRow, useSiteAudio } from "@/components/site/site-tracks";
import { KOKORO_CLIPS, KOKORO_LANGUAGES, kokoroClipSlug, kokoroGender } from "@/content/voices/kokoro";
import type { KokoroLanguage } from "@/content/voices/kokoro";
import { formatDuration } from "@/lib/format";
import { TryPrompt } from "@/components/site/try-prompt";
import { GENERATOR_HREF } from "@/lib/marketing-links";
import {
  LanguageTile,
  LinkGrid,
  Section,
  VoicesFrame,
  clipId,
  clipQueue,
  usePlayer,
  useVoiceManifest,
} from "./shared";
import type { ClipMeta } from "./shared";

const VOICES_MD = "https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md";
const ESPEAK = "https://github.com/espeak-ng/espeak-ng/releases";
const COUNT = KOKORO_CLIPS.length;

/** Languages, voices and licences as `audiocpp_models_catalog.json` has them. */
const OTHER_MODELS: { name: string; href?: string; languages: string; voices: string; licence: string }[] = [
  {
    name: "CosyVoice 3",
    languages: "Cantonese, English, French, German, Italian, Japanese, Korean, Mandarin, Russian, Spanish",
    voices: "Cloned from a clip",
    licence: "Apache 2.0",
  },
  {
    name: "MagpieTTS",
    languages:
      "Arabic, English, French, German, Hindi, Italian, Korean, Mandarin, Portuguese, Spanish, Vietnamese",
    voices: "5 built in",
    licence: "NVIDIA Open Model License",
  },
  {
    name: "KugelAudio 0 Open",
    languages: "23 European languages",
    voices: "4 built in",
    licence: "MIT, output watermarked",
  },
  {
    name: "Pocket TTS",
    href: "/models/pocket-tts",
    languages: "English, German, Italian, Portuguese, Spanish (one download each)",
    voices: "26 built in",
    licence: "CC BY 4.0, plus each voice's own terms",
  },
  {
    name: "Irodori TTS",
    href: "/models/irodori-tts-v4-small",
    languages: "Japanese",
    voices: "Its own voice, or cloned from a clip",
    licence: "MIT",
  },
];

function LanguageSection({
  language,
  manifest,
}: {
  language: KokoroLanguage;
  manifest: Record<string, ClipMeta> | null;
}) {
  const { current, playing, toggle } = usePlayer();
  return (
    <Section id={language.slug} title={language.name}>
      <p lang={language.tag} className="text-muted-foreground max-w-2xl text-base leading-relaxed">
        {language.sample}
      </p>
      <SiteTrackList className="mt-4">
        {language.voices.map(({ id, grade }) => {
          const slug = kokoroClipSlug(id);
          const meta = manifest?.[slug];
          return (
            <SiteTrackRow
              key={id}
              id={id}
              tile={<LanguageTile voice={id} code={language.code} />}
              title={id}
              log={[kokoroGender(id), grade && `Grade ${grade}`].filter(Boolean).join(" · ")}
              model=""
              length={meta ? formatDuration(meta.durationS) : ""}
              isCurrent={current?.id === clipId(slug)}
              playing={playing}
              onPlay={() => toggle(clipId(slug))}
              actions={<>
                {language.tag.startsWith("en-") && <TryPrompt kind="voice" prompt={language.sample} voice={id} />}
                <CopyButton value={id} label={`Copy ${id}`} className="shrink-0" />
              </>}
            />
          );
        })}
      </SiteTrackList>
    </Section>
  );
}

export function VoicesLanguagesPage() {
  const manifest = useVoiceManifest();
  const queue = clipQueue(KOKORO_CLIPS, manifest);
  const player = useSiteAudio(queue);

  return (
    <VoicesFrame player={player} queue={queue}>
      <SeoHead
        title={`Kokoro TTS voices list: ${COUNT} samples by language | Mirli`}
        description={`Hear ${COUNT} Kokoro text to speech voices in English, Spanish, French, Italian, Portuguese, Mandarin and Hindi, with each voice's ID and grade. Apache 2.0.`}
        path="/voices/languages"
        jsonLd={[
          breadcrumbJsonLd([
            { name: "Voices", path: "/voices" },
            { name: "Languages", path: "/voices/languages" },
          ]),
        ]}
      />

      <header className="pt-8 lg:pt-14">
        <p className="label-caps text-muted-foreground">{COUNT} voices · 7 languages · Apache 2.0</p>
        <h1 className="mt-3 text-4xl leading-none text-balance sm:text-5xl">Kokoro TTS voices by language</h1>
        <p className="text-muted-foreground mt-4 max-w-2xl text-base leading-relaxed">
          Grades are{" "}
          <a href={VOICES_MD} className="text-foreground underline underline-offset-4" target="_blank" rel="noreferrer">
            Kokoro&rsquo;s own
          </a>
          , for the quality and amount of each voice&rsquo;s training audio. Spanish and Portuguese have none.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Button asChild>
            <MarketingLink href={GENERATOR_HREF}>Download Mirli</MarketingLink>
          </Button>
        </div>
        <ul className="mt-6 flex flex-wrap gap-x-4 gap-y-2 text-sm">
          {KOKORO_LANGUAGES.map((l) => (
            <li key={l.slug}>
              <a href={`#${l.slug}`} className="text-muted-foreground hover:text-foreground underline-offset-4 hover:underline">
                {l.name} <span className="readout tabular-nums">{l.voices.length}</span>
              </a>
            </li>
          ))}
        </ul>
      </header>

      {KOKORO_LANGUAGES.map((language) => (
        <LanguageSection key={language.slug} language={language} manifest={manifest} />
      ))}

      <Section id="setup" title="Running Kokoro in Mirli">
        <ul className="text-muted-foreground max-w-2xl list-disc space-y-2 pl-5 text-base leading-relaxed">
          <li>
            Install{" "}
            <a href={ESPEAK} className="text-foreground underline underline-offset-4" target="_blank" rel="noreferrer">
              eSpeak NG
            </a>{" "}
            first. Kokoro needs it.
          </li>
          <li>Kokoro&rsquo;s five Japanese voices don&rsquo;t work in Mirli yet.</li>
          <li>Kokoro can&rsquo;t clone a voice.</li>
        </ul>
      </Section>

      <Section id="other-models" title="More languages">
        <dl className="divide-border/60 max-w-2xl divide-y">
          {OTHER_MODELS.map((m) => (
            <div key={m.name} className="py-4 first:pt-0">
              <dt className="text-base font-semibold tracking-tight">
                {m.href ? (
                  <Link to={m.href} className="underline-offset-4 hover:underline">
                    {m.name}
                  </Link>
                ) : (
                  m.name
                )}
              </dt>
              <dd className="text-muted-foreground mt-1 text-base leading-relaxed">{m.languages}</dd>
              <dd className="readout text-muted-foreground mt-1">
                {m.voices} · {m.licence}
              </dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section id="more" title="More">
        <LinkGrid
          links={[
            { to: "/voices/api", label: "Use a voice ID from the API" },
            { to: "/models", label: "Every model and its licence" },
          ]}
        />
      </Section>
    </VoicesFrame>
  );
}

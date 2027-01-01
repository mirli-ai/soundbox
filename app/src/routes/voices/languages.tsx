/**
 * `/voices/languages`: every Kokoro voice that works in Mirli, by language,
 * each reading its language's one sentence, then the other models that speak
 * more languages.
 *
 * The search and filters live in the query string (`?q=heart&gender=female`),
 * so a filtered list can be linked. Only the full list is prerendered.
 */

import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { VoiceFilterMenus } from "@/components/voice-filters";
import { CopyButton } from "@/components/docs-primitives";
import { MarketingLink } from "@/components/marketing-link";
import { SeoHead, breadcrumbJsonLd } from "@/components/seo-head";
import { SiteTrackList, SiteTrackRow, useSiteAudio } from "@/components/site/site-tracks";
import { KOKORO_CLIPS, KOKORO_LANGUAGES, kokoroClipSlug, kokoroGender } from "@/content/voices/kokoro";
import type { KokoroLanguage } from "@/content/voices/kokoro";
import { KOKORO_FILTER_KEYS, searchKokoro } from "@/content/voices/kokoro-search";
import { useMessages } from "@/i18n/context";
import { fmt } from "@/i18n/format";
import { SearchIcon } from "@/lib/icons";
import type { AttributeFilter } from "@/lib/voice-attributes";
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

type VoiceQuery = { q?: string } & AttributeFilter;
const QUERY_KEYS = ["q", ...KOKORO_FILTER_KEYS] as const;

/**
 * The search box and filters. They follow the query string and are copied back
 * to it a moment after the last change: the router is too slow to hold
 * the box's text itself, and drops letters typed quickly.
 */
function useVoiceQuery() {
  const [params, setParams] = useSearchParams();
  const [values, setValues] = useState<VoiceQuery>({});
  // The prerendered page has the full list, so the first render has to as well.
  const [ready, setReady] = useState(false);
  // The query string as this page last read or wrote it.
  const synced = useRef<string | null>(null);
  useEffect(() => {
    if (params.toString() === synced.current) return;
    synced.current = params.toString();
    const start: VoiceQuery = {};
    for (const key of QUERY_KEYS) {
      const value = params.get(key);
      if (value) start[key] = key === "q" ? value : value.toLowerCase();
    }
    setValues(start);
    setReady(true);
  }, [params]);

  useEffect(() => {
    if (!ready) return;
    const next = new URLSearchParams(params);
    for (const key of QUERY_KEYS) {
      if (values[key]) next.set(key, values[key]);
      else next.delete(key);
    }
    if (next.toString() === params.toString()) return;
    const timer = setTimeout(() => {
      synced.current = next.toString();
      setParams(next, { replace: true, preventScrollReset: true });
    }, 200);
    return () => clearTimeout(timer);
  }, [ready, values, params, setParams]);

  const { q: query = "", ...filter } = values;
  return {
    query,
    filter,
    change: (next: VoiceQuery) => setValues((v) => ({ ...v, ...next })),
    clear: () => setValues({}),
  };
}

export function VoicesLanguagesPage() {
  const t = useMessages().tracks.voices;
  const manifest = useVoiceManifest();
  const { query, filter, change, clear } = useVoiceQuery();
  const { found, ids } = searchKokoro(query, filter);
  const languages = KOKORO_LANGUAGES.map((l) => ({ ...l, voices: l.voices.filter((v) => ids.has(v.id)) })).filter(
    (l) => l.voices.length > 0,
  );

  // Previous and next walk the rows on the page. A voice that is playing stays
  // in the queue when a filter hides its row, so typing doesn't stop it.
  const [heldId, setHeldId] = useState<string>();
  const queue = clipQueue(
    KOKORO_CLIPS.filter((c) => ids.has(c.title) || clipId(c.slug) === heldId),
    manifest,
  );
  const player = useSiteAudio(queue);
  const currentId = player.current?.id;
  useEffect(() => setHeldId(currentId), [currentId]);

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
      </header>

      <div role="search" className="mt-10">
        <div className="relative max-w-2xl">
          <SearchIcon
            className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={query}
            onChange={(e) => change({ q: e.target.value })}
            placeholder={t.search}
            aria-label={t.search}
            className="h-11 pl-9"
          />
        </div>
        <div role="group" aria-label={t.filters} className="mt-3 flex flex-wrap items-center gap-2">
          <VoiceFilterMenus voices={found} filter={filter} onChange={change} />
        </div>
        <p className="readout text-muted-foreground mt-3" aria-live="polite">
          {fmt(t.count, { shown: ids.size, total: COUNT })}
        </p>
      </div>

      <ul className="mt-6 flex flex-wrap gap-x-4 gap-y-2 text-sm">
        {languages.map((l) => (
          <li key={l.slug}>
            <a href={`#${l.slug}`} className="text-muted-foreground hover:text-foreground underline-offset-4 hover:underline">
              {l.name} <span className="readout tabular-nums">{l.voices.length}</span>
            </a>
          </li>
        ))}
      </ul>

      {languages.length === 0 && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 pt-10">
          <p className="text-muted-foreground">{t.none}</p>
          <Button variant="outline" onClick={clear}>
            {t.clear}
          </Button>
        </div>
      )}

      {languages.map((language) => (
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

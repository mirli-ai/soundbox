/**
 * `/voices`: the voice landing page. A hero, the starter voices, every example
 * clip by use, and three questions.
 *
 * The uses and the cast had pages of their own until December 2026; those URLs
 * redirect to the sections here (`vercel.json`), so keep the section ids.
 */

import { useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { MarketingLink } from "@/components/marketing-link";
import { SeoHead, breadcrumbJsonLd, faqJsonLd } from "@/components/seo-head";
import { useSiteAudio } from "@/components/site/site-tracks";
import { VOICE_AGENTS, VOICE_CLIPS, agentBySlug, clipsIn } from "@/content/voices/clips";
import { KOKORO_CLIPS } from "@/content/voices/kokoro";
import { SQUIRCLE_BOX } from "@/lib/squircle";
import { creatorHref, MODELS_HUB_HREF } from "@/lib/marketing-links";
import { cn } from "@/lib/utils";
import {
  AgentGrid,
  ClipList,
  LinkGrid,
  MoreLink,
  PlayButton,
  Portrait,
  Section,
  VOICE_SECTIONS,
  VoicesFrame,
  clipId,
  clipQueue,
  helloSlug,
  useVoiceManifest,
} from "./shared";

const FEATURED_AGENT = "juno";

/** Anchors whose section now has a page of its own. */
const LEGACY_ANCHORS: Record<string, string> = {
  languages: "/voices/languages",
  openai: "/voices/api",
  mcp: "/mcp",
};

const FAQS = [
  {
    question: "Can I use the audio commercially?",
    answer:
      "That depends on the model. Kokoro is Apache 2.0, and Chatterbox and Chatterbox Turbo are MIT, so all three allow it. Some other voice models don't, or set conditions. Each model's page has its terms.",
  },
  {
    question: "How do I clone a voice?",
    answer:
      "Upload a short recording, or pick a sound from your library, and choose a model that clones, such as Chatterbox. Only clone a voice you have permission to use.",
  },
  {
    question: "Which languages can it speak?",
    answer:
      "Kokoro's built-in voices cover English, Spanish, French, Italian, Brazilian Portuguese, Mandarin and Hindi. Other models add German, Japanese, Korean, Arabic and more.",
  },
];

/* ------------------------------------------------------------------ page */

export function VoicesPage() {
  const { hash } = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    const target = LEGACY_ANCHORS[hash.slice(1)];
    if (target) navigate(target, { replace: true });
  }, [hash, navigate]);

  const manifest = useVoiceManifest();
  const featured = agentBySlug(FEATURED_AGENT)!;
  // Every clip on the site, so the dock plays on from the hellos into the uses.
  const queue = clipQueue(VOICE_CLIPS, manifest);
  const player = useSiteAudio(queue, clipId(helloSlug(featured)));

  return (
    <VoicesFrame player={player} queue={queue}>
      <SeoHead
        title="Free AI voice generator: text to speech and voice cloning | Mirli"
        description="A free, open-source AI voice generator for Windows, macOS and Linux. Read scripts aloud, clone a voice from a short clip and voice scenes with several speakers."
        path="/voices"
        jsonLd={[faqJsonLd(FAQS), breadcrumbJsonLd([{ name: "Voices", path: "/voices" }])]}
      />

      <section className="grid items-center gap-10 pt-8 md:grid-cols-[minmax(0,1fr)_18rem] lg:gap-16 lg:pt-14 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0">
          <h1 className="max-w-xl text-4xl leading-none text-balance sm:text-5xl">Free AI voice generator</h1>
          <p className="text-muted-foreground mt-5 max-w-xl text-base leading-relaxed sm:text-lg">
            Read a script aloud, clone a voice from a short clip, or give each line its own speaker. Open source, with
            no account.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Button size="lg" asChild>
              <MarketingLink href={creatorHref("voice")}>Generate speech</MarketingLink>
            </Button>
            <Button size="lg" variant="ghost" asChild>
              <Link to="/voices/languages">Hear {KOKORO_CLIPS.length} Kokoro voices</Link>
            </Button>
          </div>
        </div>
        <div className="grid max-w-sm gap-3 md:max-w-none">
          <div className="relative">
            <div className={cn("bg-muted aspect-square overflow-hidden", SQUIRCLE_BOX.hero)}>
              <Portrait agent={featured} eager />
            </div>
            <PlayButton
              id={clipId(helloSlug(featured))}
              title={`${featured.name} saying hello`}
              size="lg"
              className="absolute right-6 bottom-6"
            />
          </div>
          <p className="px-2 text-sm font-semibold">
            {featured.name}, {featured.role.toLowerCase()}
          </p>
        </div>
      </section>

      <Section id="cast" title="Starter voices" more={<MoreLink to="/voices/languages">Kokoro voices</MoreLink>}>
        <AgentGrid agents={VOICE_AGENTS} />
      </Section>

      {VOICE_SECTIONS.map((section) => (
        <Section key={section.slug} id={section.slug} title={section.name}>
          <ClipList clips={clipsIn(section.slug)} manifest={manifest} />
        </Section>
      ))}

      <Section id="faq" title="Questions">
        <dl className="divide-border/60 max-w-2xl divide-y">
          {FAQS.map((faq) => (
            <div key={faq.question} className="py-4 first:pt-0">
              <dt className="text-base font-semibold tracking-tight">{faq.question}</dt>
              <dd className="text-muted-foreground mt-1.5 text-base leading-relaxed">{faq.answer}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section id="more" title="More">
        <LinkGrid
          links={[
            { to: "/voices/languages", label: `${KOKORO_CLIPS.length} Kokoro voices in 7 languages` },
            { to: "/voices/design", label: "Describe a voice" },
            { to: "/voices/api", label: "OpenAI-compatible API" },
            { to: "/audiobooks", label: "Audiobooks" },
            { to: "/make/voiceovers", label: "Voiceovers" },
            { to: `${MODELS_HUB_HREF}/voxcpm2`, label: "VoxCPM2" },
            { to: `${MODELS_HUB_HREF}/chatterbox`, label: "Chatterbox" },
            { to: MODELS_HUB_HREF, label: "Models and licences" },
          ]}
        />
      </Section>
    </VoicesFrame>
  );
}

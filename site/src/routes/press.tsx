/**
 * `/press` — the press kit.
 *
 * One link to hand a YouTuber, a journalist or a newsletter writer: what
 * Mirli is in words they can quote, what it does for voices and for music,
 * an angle for each kind of reader, the facts they would otherwise have to
 * dig out of the README, and every film, screenshot and mark with a direct
 * download. It argues for nothing; the other pages do that.
 *
 * Every number here is sourced, because a number in someone else's article is
 * one we cannot correct:
 *
 *   - model counts: `server/src/models/audiocpp_models_catalog.json`
 *     (`models` is the verified, on-by-default list; `catalog_extra` the
 *     opt-in rest);
 *   - the MCP tool count: `@/content/mcp/tools.ts`, the list `/mcp` renders;
 *   - the sound library's counts: `app/src/content/sfx/library-index.json`
 *     (`count`) and the keys of `library-sounds.json`;
 *   - timings: `docs/new-models-2026-10.md` and `docs/STREAMING.md`, measured
 *     on an RTX 5080 with audio.cpp 0.9.2;
 *   - colours and type: `app/src/index.css` (the `.dark` palette is the one the
 *     films are cut on).
 *
 * The films are `mirli-*.mp4` in `site/public/media/`, each under 10 MB so it
 * fits an X upload, with a poster in `site/public/press/`.
 *
 * Site-only, so no `AppTopNav` — the site's own `SiteHeader` wraps it.
 */

import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { DownloadIcon, ExternalLinkIcon } from "@/lib/icons";

import { Button } from "@/components/ui/button";
import { SeoHead } from "@/components/seo-head";
import { CopyButton } from "@/components/docs-primitives";
import { assetUrl } from "@/lib/asset-url";
import { REPO_URL } from "@/lib/marketing-links";
import { MCP_TOOLS } from "@/content/mcp/tools";
import { useMessages } from "@/i18n/context";
import { fmt, rich } from "@/i18n/format";
import type { Messages } from "@/i18n/en";

/**
 * The address press enquiries go to, and the one for investors. If
 * CONTACT_EMAIL is ever set back to a `{placeholder}`, the contact section
 * points at GitHub instead of printing a `mailto:` to nowhere.
 */
const CONTACT_EMAIL = "anthony@mirli.app";
const INVESTOR_EMAIL = "investors@mirli.app";
const HAS_CONTACT_EMAIL = !CONTACT_EMAIL.startsWith("{");

/* Counted from audiocpp_models_catalog.json: 4 under `models`, 63 under
   `catalog_extra`. Not imported, because the file is 119 KB and would ship in
   this page's bundle to print three integers. */
const VERIFIED_MODELS = 4;
const OPT_IN_MODELS = 63;
const TOTAL_MODELS = VERIFIED_MODELS + OPT_IN_MODELS;

/* The free sound library: `count` in library-index.json, and the number of
   groups (the keys of library-sounds.json). Not imported, for the same reason. */
const LIBRARY_SOUNDS = "11,134";
const LIBRARY_GROUPS = 135;

const RELEASES_URL = `${REPO_URL}/releases/latest`;

/* ------------------------------------------------------------------ words */

/* The words themselves are in app/src/i18n/en/press.ts; these lists hold the
   facts and the order, keyed to the messages by id. */

/** The fact sheet's rows, in order. */
const FACTS = [
  "price",
  "licence",
  "makes",
  "models",
  "voices",
  "runsOn",
  "runtime",
  "install",
  "agents",
  "data",
  "formerly",
  "founder",
] as const;

/** The "Who it's for" cards, in order. */
const AUDIENCES = ["games", "video", "audiobooks", "musicians", "developers"] as const;

const AUDIOCPP_URL = "https://github.com/0xShug0/audio.cpp";

/* Measured, not quoted: docs/new-models-2026-10.md, RTX 5080 16 GB, CUDA,
   audio.cpp 0.9.2. "Warm" is with the model already in VRAM. The speech row
   is time to first audio from docs/STREAMING.md. */
const TIMINGS: { id: TimingId; model: string }[] = [
  { id: "sfx", model: "Stable Audio 3.0 SFX" },
  { id: "instrumental", model: "Stable Audio 3.0 Small Music" },
  { id: "song", model: "ACE-Step 1.5 Turbo" },
  { id: "orchestral", model: "MiniMax Music 3" },
  { id: "speech", model: "VoxCPM2" },
];

type PressMessages = Messages["press"];
type TimingId = keyof PressMessages["timings"]["rows"];
type FilmId = keyof PressMessages["films"]["items"];
type StillId = keyof PressMessages["stills"]["items"];
type MarkId = keyof PressMessages["brand"]["marks"];
type ColourId = keyof PressMessages["brand"]["colourUses"];
type LinkId = keyof PressMessages["links"]["items"];

/* ------------------------------------------------------------------ films */

interface Film {
  id: FilmId;
  src: string;
  poster: string;
  /** The finished file: seconds from ffprobe, and its size. */
  file: { seconds: number; bytes: number };
  vertical?: boolean;
}

/* Made from a build of main with HyperFrames, so every screen in them says
   Mirli. To add one: put `mirli-<name>.mp4` in site/public/media and
   `poster-<name>.jpg` in site/public/press, then add its entry here. */
const FILMS: Film[] = [
  {
    id: "tour",
    src: "/media/mirli-tour.mp4",
    poster: "/press/poster-tour.jpg",
    file: { seconds: 41, bytes: 7474879 },
  },
  {
    id: "voices",
    src: "/media/mirli-voices.mp4",
    poster: "/press/poster-voices.jpg",
    file: { seconds: 48, bytes: 4221173 },
  },
  {
    id: "music",
    src: "/media/mirli-music.mp4",
    poster: "/press/poster-music.jpg",
    file: { seconds: 57, bytes: 8307813 },
  },
  {
    id: "claude",
    src: "/media/mirli-claude.mp4",
    poster: "/press/poster-claude.jpg",
    file: { seconds: 59, bytes: 3570547 },
  },
  {
    id: "audiobooks",
    src: "/media/mirli-audiobooks.mp4",
    poster: "/press/poster-audiobooks.jpg",
    file: { seconds: 55, bytes: 2650775 },
  },
  {
    id: "voicesVertical",
    src: "/media/mirli-voices-vertical.mp4",
    poster: "/press/poster-voices-vertical.jpg",
    file: { seconds: 18, bytes: 1298813 },
    vertical: true,
  },
  {
    id: "musicVertical",
    src: "/media/mirli-music-vertical.mp4",
    poster: "/press/poster-music-vertical.jpg",
    file: { seconds: 18, bytes: 1048307 },
    vertical: true,
  },
];

/* ------------------------------------------------------------------ stills */

interface Still {
  id: StillId;
  src: string;
  /** Pixel size, printed beside the download. */
  size: string;
}

const SCREENSHOTS: Still[] = [
  { id: "dashboard", src: "/product/app-dashboard.webp", size: "2400 × 1500" },
  { id: "dashboardLight", src: "/product/app-dashboard-light.webp", size: "2400 × 1500" },
  { id: "voiceLab", src: "/product/app-voice-lab.webp", size: "2400 × 1500" },
  { id: "voiceClone", src: "/product/app-voice-clone.webp", size: "2400 × 1500" },
  { id: "studio", src: "/product/app-studio.webp", size: "2400 × 1500" },
  { id: "music", src: "/product/app-music.webp", size: "2400 × 1500" },
  { id: "sfx", src: "/product/app-sfx.webp", size: "2400 × 1500" },
  { id: "audiobookCast", src: "/product/app-audiobook-cast.webp", size: "2880 × 1800" },
  { id: "audiobookAcx", src: "/product/app-audiobook-acx.webp", size: "2880 × 1800" },
  { id: "listenPlayer", src: "/product/app-listen-player.webp", size: "2880 × 1800" },
  { id: "agents", src: "/product/app-agents.webp", size: "2400 × 1500" },
  { id: "models", src: "/product/app-models.webp", size: "2400 × 1500" },
];

const GIFS: Still[] = [
  { id: "threeModels", src: "/product/same-prompt-three-models.gif", size: "640 × 360" },
];

const MARKS: { id: MarkId; svg: string; png: string; tile: string }[] = [
  {
    id: "dusk",
    svg: "/press/mirli-mark.svg",
    png: "/press/mirli-mark.png",
    tile: "bg-[#f1ece0]",
  },
  {
    id: "paper",
    svg: "/press/mirli-mark-light.svg",
    png: "/press/mirli-mark-light.png",
    tile: "bg-[#181817]",
  },
];

/** The brand's colour tokens. The names are the tokens' own and stay English. */
const COLOURS: { id: ColourId; name: string; hex: string; light?: boolean }[] = [
  { id: "dusk", name: "Dusk", hex: "#181817" },
  { id: "paper", name: "Paper", hex: "#F1ECE0", light: true },
  { id: "ink", name: "Ink", hex: "#14130F" },
  { id: "chalk", name: "Chalk", hex: "#A9A797" },
  { id: "beak", name: "Beak", hex: "#F2A40C", light: true },
];

const LINKS: { id: LinkId; href: string; internal?: boolean }[] = [
  { id: "download", href: "/download", internal: true },
  { id: "source", href: REPO_URL },
  { id: "release", href: RELEASES_URL },
  { id: "docs", href: "/docs", internal: true },
  { id: "voices", href: "/voices", internal: true },
  { id: "music", href: "/music", internal: true },
  { id: "sfx", href: "/sfx", internal: true },
  { id: "sfxLibrary", href: "/sfx/library", internal: true },
  { id: "studio", href: "/studio", internal: true },
  { id: "audiobooks", href: "/audiobooks", internal: true },
  { id: "models", href: "/models", internal: true },
  { id: "mcp", href: "/mcp", internal: true },
];

/* ------------------------------------------------------------------ parts */

function formatLength(seconds: number): string {
  const s = Math.round(seconds);
  return `0:${String(s).padStart(2, "0")}`;
}

function formatSize(bytes: number): string {
  return `${(bytes / 1_000_000).toFixed(1)} MB`;
}

function fileName(src: string): string {
  return src.slice(src.lastIndexOf("/") + 1);
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="mt-16 scroll-mt-20 border-t pt-12">
      <h2 className="font-heading text-2xl font-semibold tracking-tight">{title}</h2>
      {children}
    </section>
  );
}

function Quotable({
  label,
  copyLabel,
  text,
}: {
  label: string;
  copyLabel: string;
  text: string;
}) {
  const t = useMessages().press.describe;
  return (
    <figure className="border-border/70 bg-card/40 rounded-xl border p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <figcaption className="label-caps text-muted-foreground">
          {label}
        </figcaption>
        <CopyButton value={text} label={copyLabel}>
          {t.copy}
        </CopyButton>
      </div>
      <blockquote className="mt-3 leading-relaxed text-pretty">{text}</blockquote>
    </figure>
  );
}

function DownloadLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={assetUrl(href)}
      download={fileName(href)}
      className="text-primary focus-visible:ring-ring/50 inline-flex items-center gap-1.5 rounded text-sm font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-3"
    >
      <DownloadIcon className="size-3.5" aria-hidden="true" />
      {children}
    </a>
  );
}

function FilmCard({ film }: { film: Film }) {
  const t = useMessages().press.films;
  const words = t.items[film.id];
  const shape = film.vertical ? "aspect-[9/16]" : "aspect-video";
  const frame = `${film.vertical ? "9:16" : "16:9"} · ${film.vertical ? "1080 × 1920" : "1920 × 1080"}`;
  return (
    <li className="border-border/60 flex min-w-0 flex-col overflow-hidden rounded-xl border">
      {/* Click to play, never autoplay: every one of these is about what it
         sounds like, and a muted loop shows the wrong half. `preload="none"`
         keeps the page at the weight of its posters. */}
      <video
        controls
        preload="none"
        playsInline
        poster={assetUrl(film.poster)}
        className={`${shape} w-full bg-dusk object-contain`}
        aria-label={words.title}
      >
        <source src={assetUrl(film.src)} type="video/mp4" />
      </video>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-heading text-sm font-semibold tracking-tight">{words.title}</h3>
        <p className="text-muted-foreground mt-1 font-mono text-xs">
          {`${formatLength(film.file.seconds)} · ${frame} · ${formatSize(film.file.bytes)}`}
        </p>
        <p className="text-muted-foreground mt-2 flex-1 text-sm leading-relaxed">
          {words.goodFor}
        </p>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
          <DownloadLink href={film.src}>MP4</DownloadLink>
          <DownloadLink href={film.poster}>{t.poster}</DownloadLink>
        </div>
      </div>
    </li>
  );
}

/** The film and screenshots a section or an audience card points to. */
function Assets({ film, shots }: { film: string; shots: string }) {
  const link =
    "text-primary focus-visible:ring-ring/50 rounded underline-offset-4 outline-none hover:underline focus-visible:ring-3";
  return (
    <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm font-medium">
      <a href="#films" className={link}>
        {film}
      </a>
      <a href="#screenshots" className={link}>
        {shots}
      </a>
    </p>
  );
}

/** Voice and Music: a lead, a list a writer can lift, and what to use. */
function Feature({
  id,
  words,
}: {
  id: string;
  words: { title: string; lead: string; points: string[]; film: string; shots: string };
}) {
  return (
    <Section id={id} title={words.title}>
      <p className="text-muted-foreground mt-3 max-w-2xl leading-relaxed text-pretty">{words.lead}</p>
      <ul className="text-muted-foreground mt-5 max-w-2xl list-disc space-y-2 pl-5 text-sm leading-relaxed">
        {words.points.map((point) => (
          <li key={point}>
            {rich(point, {
              b: (text) => <strong className="text-foreground font-semibold">{text}</strong>,
            })}
          </li>
        ))}
      </ul>
      <Assets film={words.film} shots={words.shots} />
    </Section>
  );
}

/** Sound effects, the studio and agents: a heading and one paragraph. */
function Brief({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <Section id={id} title={title}>
      <p className="text-muted-foreground mt-3 max-w-2xl leading-relaxed text-pretty">{children}</p>
    </Section>
  );
}

function StillCard({ still }: { still: Still }) {
  const words = useMessages().press.stills.items[still.id];
  return (
    <li className="border-border/60 min-w-0 overflow-hidden rounded-xl border">
      <a href={assetUrl(still.src)} target="_blank" rel="noreferrer noopener" className="block">
        <img
          src={assetUrl(still.src)}
          alt={words.alt}
          loading="lazy"
          className="bg-muted/40 aspect-video w-full object-cover object-top"
        />
      </a>
      <div className="p-3">
        <p className="text-sm leading-relaxed">{words.caption}</p>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="text-muted-foreground font-mono text-xs">{still.size}</span>
          <DownloadLink href={still.src}>{fileName(still.src).split(".").pop()?.toUpperCase()}</DownloadLink>
        </div>
      </div>
    </li>
  );
}

/* ------------------------------------------------------------------- page */

export function PressPage() {
  const t = useMessages().press;
  const landscape = FILMS.filter((f) => !f.vertical);
  const vertical = FILMS.filter((f) => f.vertical);
  const tools = MCP_TOOLS.length;
  return (
    <div className="text-foreground overflow-x-clip">
      <SeoHead
        title={t.seo.title}
        description={t.seo.description}
        path="/press"
        imageAlt={t.seo.imageAlt}
      />

      <div className="mx-auto w-full max-w-4xl px-4">
        {/* ------------------------------------------------------------ hero */}
        <header className="py-12">
          <p className="label-caps text-primary">
            {t.hero.eyebrow}
          </p>
          <h1 className="font-heading mt-3 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
            {t.hero.title}
          </h1>
          <p className="text-muted-foreground mt-4 max-w-2xl leading-relaxed text-pretty sm:text-lg">
            {t.hero.lede}
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Button asChild>
              <a href="#films">{t.hero.films}</a>
            </Button>
            <Button variant="outline" asChild>
              <a href="#facts">{t.hero.facts}</a>
            </Button>
            <Button variant="outline" asChild>
              <a href="#contact">{t.hero.contact}</a>
            </Button>
          </div>
        </header>

        {/* ----------------------------------------------------------- words */}
        <section id="describe" className="scroll-mt-20 border-t pt-12">
          <h2 className="font-heading text-2xl font-semibold tracking-tight">{t.describe.title}</h2>
          <p className="text-muted-foreground mt-3 max-w-2xl leading-relaxed">
            {t.describe.body}
          </p>
          <div className="mt-6 space-y-4">
            <Quotable
              label={t.describe.line.label}
              copyLabel={t.describe.line.copyLabel}
              text={t.describe.line.text}
            />
            <Quotable
              label={t.describe.short.label}
              copyLabel={t.describe.short.copyLabel}
              text={t.describe.short.text}
            />
            <Quotable
              label={t.describe.paragraph.label}
              copyLabel={t.describe.paragraph.copyLabel}
              text={fmt(t.describe.paragraph.text, { tools })}
            />
            <Quotable
              label={t.describe.about.label}
              copyLabel={t.describe.about.copyLabel}
              text={t.describe.about.text}
            />
          </div>
        </section>

        {/* ----------------------------------------------------------- films */}
        <Section id="films" title={t.films.title}>
          <p className="text-muted-foreground mt-3 max-w-2xl leading-relaxed">
            {t.films.body}
          </p>
          <ul className="mt-6 grid gap-5 sm:grid-cols-2">
            {landscape.map((film) => (
              <FilmCard key={film.id} film={film} />
            ))}
          </ul>

          <h3 className="font-heading mt-10 text-lg font-semibold tracking-tight">{t.films.vertical}</h3>
          <ul className="mt-4 grid max-w-xl grid-cols-2 gap-5">
            {vertical.map((film) => (
              <FilmCard key={film.id} film={film} />
            ))}
          </ul>
        </Section>

        {/* -------------------------------------------------------- features */}
        <Feature id="voice" words={t.voice} />
        <Feature id="music" words={t.music} />
        <Brief id="sfx" title={t.sfx.title}>
          {fmt(t.sfx.body, { sounds: LIBRARY_SOUNDS, groups: LIBRARY_GROUPS })}
        </Brief>
        <Brief id="studio" title={t.studio.title}>
          {t.studio.body}
        </Brief>
        <Brief id="agents" title={t.agents.title}>
          {fmt(t.agents.body, { tools })}
        </Brief>

        {/* ------------------------------------------------------- audiences */}
        <Section id="audiences" title={t.audiences.title}>
          <p className="text-muted-foreground mt-3 max-w-2xl leading-relaxed">
            {t.audiences.body}
          </p>
          <ul className="mt-6 grid gap-5 sm:grid-cols-2">
            {AUDIENCES.map((id) => {
              const card = t.audiences.items[id];
              return (
                <li key={id} className="border-border/60 flex min-w-0 flex-col rounded-xl border p-4 sm:p-5">
                  <h3 className="font-heading text-base font-semibold tracking-tight">{card.title}</h3>
                  <p className="text-muted-foreground mt-2 flex-1 text-sm leading-relaxed">
                    {fmt(card.body, { total: TOTAL_MODELS, tools })}
                  </p>
                  <Assets film={card.film} shots={card.shots} />
                </li>
              );
            })}
          </ul>
          <p className="text-muted-foreground mt-6 max-w-2xl text-sm leading-relaxed">
            {t.audiences.caution}
          </p>
        </Section>

        {/* ----------------------------------------------------------- facts */}
        <Section id="facts" title={t.facts.title}>
          <dl className="mt-6 divide-y rounded-xl border">
            {FACTS.map((id) => (
              <div key={id} className="grid gap-1 px-4 py-3 sm:grid-cols-[9rem_1fr] sm:gap-4">
                <dt className="text-sm font-semibold">{t.facts.items[id].term}</dt>
                <dd className="text-muted-foreground text-sm leading-relaxed">
                  {rich(
                    t.facts.items[id].detail,
                    {
                      link: (text) => (
                        <a href={AUDIOCPP_URL} target="_blank" rel="noreferrer noopener" className="text-primary underline underline-offset-4">{text}</a>
                      ),
                    },
                    {
                      total: TOTAL_MODELS,
                      verified: VERIFIED_MODELS,
                      optIn: OPT_IN_MODELS,
                      tools,
                    },
                  )}
                </dd>
              </div>
            ))}
          </dl>

          <h3 className="font-heading mt-10 text-lg font-semibold tracking-tight">
            {t.timings.title}
          </h3>
          <p className="text-muted-foreground mt-2 max-w-2xl text-sm leading-relaxed">
            {t.timings.body}
          </p>
          <div className="mt-4 overflow-x-auto rounded-xl border">
            <table className="w-full min-w-[32rem] text-sm">
              <thead className="text-muted-foreground text-left text-xs">
                <tr className="border-b">
                  <th className="px-4 py-2 font-medium">{t.timings.request}</th>
                  <th className="px-4 py-2 font-medium">{t.timings.model}</th>
                  <th className="px-4 py-2 font-medium">{t.timings.time}</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {TIMINGS.map((row) => (
                  <tr key={row.id}>
                    <td className="px-4 py-2">{t.timings.rows[row.id].what}</td>
                    <td className="text-muted-foreground px-4 py-2">{row.model}</td>
                    <td className="px-4 py-2 font-mono text-xs">{t.timings.rows[row.id].time}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>

        {/* ---------------------------------------------------------- stills */}
        <Section id="screenshots" title={t.stills.title}>
          <p className="text-muted-foreground mt-3 max-w-2xl leading-relaxed">
            {t.stills.body}
          </p>
          <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {SCREENSHOTS.map((still) => (
              <StillCard key={still.src} still={still} />
            ))}
          </ul>
          <h3 className="font-heading mt-10 text-lg font-semibold tracking-tight">{t.stills.gifs}</h3>
          <ul className="mt-4 grid gap-5 sm:grid-cols-2">
            {GIFS.map((still) => (
              <StillCard key={still.src} still={still} />
            ))}
          </ul>
        </Section>

        {/* ----------------------------------------------------------- brand */}
        <Section id="brand" title={t.brand.title}>
          <p className="text-muted-foreground mt-3 max-w-2xl leading-relaxed">
            {t.brand.body}
          </p>
          <ul className="mt-6 grid gap-5 sm:grid-cols-2">
            {MARKS.map((mark) => (
              <li key={mark.svg} className="border-border/60 overflow-hidden rounded-xl border">
                <div className={`flex items-center justify-center py-8 ${mark.tile}`}>
                  <img
                    src={assetUrl(mark.svg)}
                    alt={t.brand.marks[mark.id].alt}
                    width={96}
                    height={96}
                  />
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 p-3">
                  <span className="text-sm">{t.brand.marks[mark.id].label}</span>
                  <DownloadLink href={mark.svg}>SVG</DownloadLink>
                  <DownloadLink href={mark.png}>{t.brand.png}</DownloadLink>
                </div>
              </li>
            ))}
          </ul>

          <h3 className="font-heading mt-10 text-lg font-semibold tracking-tight">{t.brand.colours}</h3>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {COLOURS.map((colour) => (
              <li key={colour.hex} className="flex items-center gap-3">
                <span
                  className="border-border size-10 shrink-0 rounded-lg border"
                  style={{ background: colour.hex }}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-sm font-medium">
                    {colour.name} <span className="text-muted-foreground font-mono text-xs">{colour.hex}</span>
                  </p>
                  <p className="text-muted-foreground text-xs leading-relaxed">
                    {t.brand.colourUses[colour.id]}
                  </p>
                </div>
              </li>
            ))}
          </ul>

          <h3 className="font-heading mt-10 text-lg font-semibold tracking-tight">{t.brand.type}</h3>
          <p className="text-muted-foreground mt-2 max-w-2xl text-sm leading-relaxed">
            {rich(t.brand.typeBody, {
              display: (text) => (
                <span className="text-foreground font-display text-base font-extrabold">{text}</span>
              ),
              inter: (text) => <span className="text-foreground font-medium">{text}</span>,
              courier: (text) => (
                <span className="text-foreground font-(family-name:--font-log)">{text}</span>
              ),
            })}
          </p>
        </Section>

        {/* ----------------------------------------------------------- links */}
        <Section id="links" title={t.links.title}>
          <ul className="mt-6 grid gap-2 sm:grid-cols-2">
            {LINKS.map((link) => (
              <li key={link.href}>
                {link.internal ? (
                  <Link
                    to={link.href}
                    className="text-primary text-sm underline-offset-4 hover:underline"
                  >
                    {t.links.items[link.id]}
                  </Link>
                ) : (
                  <a
                    href={link.href}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="text-primary inline-flex items-center gap-1.5 text-sm underline-offset-4 hover:underline"
                  >
                    {t.links.items[link.id]}
                    <ExternalLinkIcon className="size-3" aria-hidden="true" />
                  </a>
                )}
              </li>
            ))}
          </ul>
        </Section>

        {/* --------------------------------------------------------- contact */}
        <Section id="contact" title={t.contact.title}>
          <div className="pb-20">
            <p className="text-muted-foreground mt-3 max-w-2xl leading-relaxed">
              {HAS_CONTACT_EMAIL
                ? rich(
                    t.contact.email,
                    {
                      mail: (text) => (
                        <a
                          href={`mailto:${CONTACT_EMAIL}`}
                          className="text-primary underline underline-offset-4"
                        >
                          {text}
                        </a>
                      ),
                      invest: (text) => (
                        <a
                          href={`mailto:${INVESTOR_EMAIL}`}
                          className="text-primary underline underline-offset-4"
                        >
                          {text}
                        </a>
                      ),
                    },
                    { email: CONTACT_EMAIL, investorEmail: INVESTOR_EMAIL },
                  )
                : rich(t.contact.issue, {
                    issue: (text) => (
                      <a
                        href={`${REPO_URL}/issues`}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="text-primary underline underline-offset-4"
                      >
                        {text}
                      </a>
                    ),
                  })}
            </p>
          </div>
        </Section>
      </div>
    </div>
  );
}

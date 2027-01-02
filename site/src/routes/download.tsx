/**
 * `/download` — the installers, the Mirli film and the repo's numbers, on the site.
 *
 * The page is built around the mark's own idea: a line of sound that turns
 * into the M. In the hero a calm wave runs in from the left edge of the
 * screen, becomes the pen line of the M, and leaves the other side as a live
 * waveform that swells under the pointer. Everything else stays out of its
 * way: one colour of ink, the display face for the big lines, mono caps for
 * labels, hairline grids and square-cut corners.
 *
 * The installer filenames carry the version (`Mirli_0.11.1_x64-setup.exe`),
 * so a link to one file would go stale on every release. The page therefore
 * renders with links to `releases/latest` (which GitHub redirects to the newest
 * release) and, once mounted, asks the GitHub API for that release and for the
 * repository, then swaps in the direct asset links, version and sizes and fills
 * in the star, fork and download counts. If either request fails or is rate
 * limited, the fallback links still work and the numbers show a dash.
 *
 * The installer list, the release lookup and the guess at the visitor's OS
 * live in `@/lib/installers`, shared with the home page. Every moving part (the wave, the pen, the headline's entrance,
 * the tilt, the counters, the ticker) is decoration and stops under reduced
 * motion, where the wave is drawn once and holds still.
 */

import { ArrowDownIcon, ArrowUpRightIcon, CloudIcon, SparklesIcon, StarIcon } from "@/lib/icons";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
} from "react";

import { SiteVideo } from "@/components/site-video";
import { SeoHead } from "@/components/seo-head";
import { TimelineBanner } from "@/components/timeline-banner";
import { MARK_WEIGHT, M_HEIGHT, M_PATH, M_WIDTH } from "@/lib/brand-geometry";
import {
  github,
  isInstaller,
  LATEST_RELEASE_URL as LATEST_URL,
  megabytes,
  PLATFORMS,
  useInstallers,
  type Release,
  type ReleaseAsset,
} from "@/lib/installers";
import { creatorHref, webAppHref, cloudWaitlistHref, REPO_URL } from "@/lib/marketing-links";
import { cn } from "@/lib/utils";
import { useLocale, useMessages } from "@/i18n/context";
import { fmt, rich } from "@/i18n/format";
import { intlLocale } from "@/i18n/locales";

interface Repo {
  stargazers_count: number;
  forks_count: number;
}

/** Public starter prompts for the browser generators. */
const PROMPTS = [
  ["sfx", "heavy wooden door slamming in a stone corridor"],
  ["music", "lo-fi hip hop, dusty vinyl, 82 bpm"],
  ["sfx", "rain on a tin roof, distant thunder"],
  ["voice", "The last train left just before sunrise."],
  ["music", "synthwave chorus, big gated drums"],
  ["sfx", "boots on wet gravel at night"],
] as const;

/** What is in the installer, in order; the words are `download.proof.inside`. */
const INSIDE = ["app", "engine", "mcp"] as const;

const STYLES = `
@keyframes dl-draw { from { stroke-dashoffset: 1 } to { stroke-dashoffset: 0 } }
@keyframes dl-rise { from { opacity: 0; transform: translateY(.35em); filter: blur(10px) } to { opacity: 1; transform: none; filter: blur(0) } }
@keyframes dl-flatten { from { transform: perspective(1600px) rotateX(18deg) scale(.93) } to { transform: none } }
@keyframes dl-shine { from { opacity: 1; transform: translateX(-160%) skewX(-20deg) } to { opacity: 1; transform: translateX(520%) skewX(-20deg) } }
.dl-shine { opacity: 0 }
@media (prefers-reduced-motion: no-preference) {
  .dl-pen { animation: dl-draw 1.9s cubic-bezier(.65,0,.35,1) .5s both }
  .dl-rise { animation: dl-rise .9s cubic-bezier(.16,1,.3,1) var(--d, 0s) both }
  .dl-cta:hover .dl-shine { animation: dl-shine .8s ease-out }
  @supports (animation-timeline: view()) {
    .dl-tilt { animation: dl-flatten linear both; animation-timeline: view(); animation-range: entry 0% cover 38% }
  }
}
`;

/** Counts up to `target` once it arrives. Jumps straight there under reduced motion. */
function useCountUp(target: number | undefined): number | undefined {
  const [shown, setShown] = useState<number | undefined>(undefined);
  useEffect(() => {
    if (target === undefined) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(target);
      return;
    }
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 1200);
      setShown(Math.round(target * (1 - Math.pow(1 - t, 3))));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return shown;
}

/* ------------------------------------------------------------------ wave */

/**
 * The hero's drawing space. It is far wider than any screen and the SVG is set
 * to `slice`, so the M keeps its size against the band's height and the wave
 * simply runs off both edges however wide the window is.
 */
const VB_W = 4800;
const VB_H = 320;
const M_SCALE = 1.75;
const M_X = (VB_W - M_WIDTH * M_SCALE) / 2;
const M_Y = (VB_H - M_HEIGHT * M_SCALE) / 2;
const LINE = MARK_WEIGHT.large * 0.8 * M_SCALE;
/** Where the M's pen line starts (`M_PATH` opens at 0, 107.5): the wave in ends here. */
const TAIL = { x: M_X, y: M_Y + 107.5 * M_SCALE };
/** Where the sound comes back out, level with the middle of the M. */
const OUT = { x: M_X + (M_WIDTH + 10) * M_SCALE, y: M_Y + 62 * M_SCALE };

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const easeOut = (v: number) => 1 - Math.pow(1 - clamp01(v), 3);

/**
 * Sound in, mark, sound out. The two waves are redrawn every frame from the
 * clock; the M between them is the brand path, drawn on by CSS.
 */
function HeroWave({ className }: { className?: string }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const inRef = useRef<SVGPathElement>(null);
  const outRef = useRef<SVGPathElement>(null);

  useEffect(() => {
    const svg = svgRef.current;
    const lineIn = inRef.current;
    const lineOut = outRef.current;
    if (!svg || !lineIn || !lineOut) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = performance.now();
    let pointerX = VB_W / 2;
    let near = 0;
    let wanted = 0;
    let frame = 0;

    const draw = (now: number) => {
      const rect = svg.getBoundingClientRect();
      if (rect.height > 0 && rect.bottom > 0 && rect.top < window.innerHeight) {
        const t = still ? 0 : (now - start) / 1000;
        const half = (rect.width / 2) * (VB_H / rect.height) + 24;
        const left = VB_W / 2 - half;
        const right = VB_W / 2 + half;
        near += (wanted - near) * 0.07;
        // The line swells where the pointer is.
        const lift = (x: number) =>
          1 + 1.5 * near * Math.exp(-Math.pow((x - pointerX) / 240, 2));

        // In: a slow, calm wave that settles onto the M's opening stroke.
        const inEnd = left + (TAIL.x - left) * (still ? 1 : easeOut(t / 0.7));
        let d = "";
        for (let x = left; ; x += 8) {
          const px = Math.min(x, inEnd);
          const gap = TAIL.x - px;
          const env = Math.pow(Math.min(1, gap / 320), 1.6);
          const y =
            TAIL.y +
            0.3 * gap * Math.exp(-gap / 70) +
            17 * env * lift(px) * Math.sin(px * 0.021 - t * 2.2);
          d += `${d ? "L" : "M"}${px.toFixed(1)} ${y.toFixed(1)}`;
          if (px >= inEnd) break;
        }
        lineIn.setAttribute("d", d);

        // Out: the same line as a busy, speaking waveform.
        const grown = still ? 1 : easeOut((t - 2.3) / 0.9);
        d = "";
        if (grown > 0) {
          const outEnd = OUT.x + (right - OUT.x) * grown;
          for (let x = OUT.x; ; x += 5) {
            const px = Math.min(x, outEnd);
            const gap = px - OUT.x;
            const env = Math.min(1, gap / 130);
            const burst = 0.62 + 0.38 * Math.sin(px * 0.0045 - t * 1.1);
            const s =
              Math.sin(px * 0.05 - t * 5) * 0.6 +
              Math.sin(px * 0.093 - t * 7.3) * 0.3 +
              Math.sin(px * 0.021 - t * 2.4) * 0.35;
            const y =
              OUT.y + 46 * env * env * (3 - 2 * env) * burst * lift(px) * s;
            d += `${d ? "L" : "M"}${px.toFixed(1)} ${y.toFixed(1)}`;
            if (px >= outEnd) break;
          }
        }
        lineOut.setAttribute("d", d);
      }
      if (!still) frame = requestAnimationFrame(draw);
    };

    const onMove = (e: PointerEvent) => {
      const rect = svg.getBoundingClientRect();
      if (rect.height === 0) return;
      pointerX =
        VB_W / 2 +
        (e.clientX - (rect.left + rect.width / 2)) * (VB_H / rect.height);
      // Only while the pointer is somewhere around the band.
      wanted =
        e.clientY > rect.top - 160 && e.clientY < rect.bottom + 160 ? 1 : 0;
    };
    const onResize = () => still && draw(performance.now());

    draw(start);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${VB_W} ${VB_H}`}
      preserveAspectRatio="xMidYMid slice"
      className={className}
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth={LINE}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <defs>
        <linearGradient
          id="dl-out"
          gradientUnits="userSpaceOnUse"
          x1={OUT.x}
          x2={OUT.x + 110}
        >
          <stop offset="0" stopColor="currentColor" stopOpacity="0" />
          <stop offset="1" stopColor="currentColor" stopOpacity="1" />
        </linearGradient>
      </defs>
      <path ref={inRef} />
      <g transform={`translate(${M_X} ${M_Y}) scale(${M_SCALE})`}>
        <path
          className="dl-pen"
          d={M_PATH}
          pathLength={1}
          strokeDasharray="1"
          strokeWidth={LINE / M_SCALE}
        />
      </g>
      <path ref={outRef} stroke="url(#dl-out)" />
    </svg>
  );
}

/* ----------------------------------------------------------------- pieces */

/** A panel that carries a soft light under the pointer. */
function Lit({
  className,
  children,
  as: Tag = "div",
}: {
  className?: string;
  children: React.ReactNode;
  as?: "div" | "li";
}) {
  const onMove = (e: MouseEvent<HTMLElement>) => {
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--x", `${e.clientX - r.left}px`);
    el.style.setProperty("--y", `${e.clientY - r.top}px`);
  };
  return (
    <Tag
      onMouseMove={onMove}
      className={cn("group/lit relative overflow-hidden", className)}
      style={{ "--x": "50%", "--y": "0px" } as CSSProperties}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover/lit:opacity-100"
        style={{
          background:
            "radial-gradient(380px circle at var(--x) var(--y), color-mix(in oklch, currentColor 11%, transparent), transparent 65%)",
        }}
      />
      <div className="relative flex h-full flex-col">{children}</div>
    </Tag>
  );
}

/**
 * Installer downloads on a release. GitHub's count also includes update checks
 * and signature files, which would roughly triple the number.
 */
function installCount(assets: ReleaseAsset[]): number {
  return assets
    .filter((a) => isInstaller(a.name))
    .reduce((sum, a) => sum + a.download_count, 0);
}

/** A meter readout: a mono caps label over a big display-face number. */
function Stat({
  value,
  label,
  note,
}: {
  value: number | undefined;
  label: string;
  note?: string;
}) {
  const shown = useCountUp(value);
  const tag = intlLocale(useLocale());
  return (
    <Lit className="bg-background flex-1 p-6">
      <span className="label-caps text-muted-foreground">{label}</span>
      <span className="font-display mt-auto pt-4 text-6xl leading-[0.85] font-extrabold tabular-nums lg:text-7xl">
        {shown === undefined ? "–" : shown.toLocaleString(tag)}
      </span>
      {note ? (
        <span className="readout text-muted-foreground mt-3">{note}</span>
      ) : null}
    </Lit>
  );
}

/** A square-cut link button. `solid` is the one signal on a row. */
function ButtonLink({
  href,
  solid,
  external,
  className,
  children,
}: {
  href: string;
  solid?: boolean;
  external?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      {...(external ? { target: "_blank", rel: "noreferrer noopener" } : {})}
      className={cn(
        "dl-cta focus-visible:ring-ring/50 relative inline-flex h-11 items-center justify-center gap-2 overflow-hidden rounded-sm px-5 text-sm font-medium whitespace-nowrap outline-none transition-[background-color,box-shadow,transform] focus-visible:ring-3 active:scale-[0.98]",
        solid
          ? "bg-foreground text-background"
          : "border-border-strong hover:bg-foreground/[0.07] border",
        className,
      )}
    >
      {solid ? (
        <span
          aria-hidden="true"
          className="dl-shine bg-background/45 pointer-events-none absolute inset-y-0 left-0 w-1/4 blur-md"
        />
      ) : null}
      <span className="relative inline-flex items-center gap-2">
        {children}
      </span>
    </a>
  );
}

/** A section's opening: a numbered mono label, the title, and a line beside it. */
function SectionHead({
  index,
  label,
  id,
  title,
  children,
}: {
  index: string;
  label: string;
  id: string;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
      <div>
        <p className="label-caps text-muted-foreground">
          {index} <span aria-hidden="true">/</span> {label}
        </p>
        <h2
          id={id}
          className="mt-3 text-5xl leading-[0.9] uppercase sm:text-7xl"
        >
          {title}
        </h2>
      </div>
      {children ? (
        <p className="text-muted-foreground max-w-sm leading-relaxed">
          {children}
        </p>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------- page */

export function DownloadPage() {
  const { release, mine, primary, primaryAsset, assetFor } = useInstallers();
  const m = useMessages();
  const t = m.download;
  const tag = intlLocale(useLocale());
  // The headline, one array of words per line, so each word can rise on its own.
  const headline = t.hero.headline.map((line) => line.split(" "));
  const [repo, setRepo] = useState<Repo | null>(null);
  const [releases, setReleases] = useState<Release[] | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    void github<Repo>("", controller.signal).then((d) => d && setRepo(d));
    void github<Release[]>("/releases?per_page=100", controller.signal).then(
      (d) => d && setReleases(d),
    );
    return () => controller.abort();
  }, []);

  // Every version counts toward the headline, so a release published an hour
  // ago doesn't read as nobody using the app.
  const downloads = releases?.reduce(
    (sum, r) => sum + installCount(r.assets),
    0,
  );
  const thisRelease = release ? installCount(release.assets) : 0;
  // Your system first, so on a phone the top card is the one you want.
  const ordered = [...PLATFORMS].sort(
    (a, b) => Number(b.id === mine) - Number(a.id === mine),
  );

  // What the first launch asks for, under the button and again by the cards.
  const bold = { b: (text: string) => <strong className="text-foreground font-medium">{text}</strong> };
  const windowsNote = rich(t.installers.windows, bold);
  const macNote = rich(t.installers.mac, bold);
  const myNote = mine === "windows" ? windowsNote : mine ? macNote : null;

  return (
    <div className="text-foreground relative overflow-x-clip">
      <SeoHead
        title={t.seo.title}
        description={t.seo.description}
        path="/download"
      />
      <style>{STYLES}</style>

      {/* ------------------------------------------------------------ hero */}
      <section data-track="download-hero" aria-labelledby="download-heading" className="relative">
        {/* One light from above, and a ruled floor fading into the dark. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[56rem]"
        >
          <div className="absolute inset-0 bg-[radial-gradient(70rem_34rem_at_50%_-6rem,color-mix(in_oklch,var(--foreground)_13%,transparent),transparent_70%)]" />
          <div className="absolute inset-0 [mask-image:radial-gradient(ellipse_60%_55%_at_50%_30%,black,transparent)] bg-[linear-gradient(to_right,color-mix(in_oklch,var(--foreground)_5%,transparent)_1px,transparent_1px),linear-gradient(to_bottom,color-mix(in_oklch,var(--foreground)_5%,transparent)_1px,transparent_1px)] bg-[size:72px_72px]" />
        </div>

        <div className="relative flex flex-col items-center pt-8 text-center">
          <a
            href={release?.html_url ?? LATEST_URL}
            className="label-caps text-muted-foreground hover:text-foreground dl-rise mx-4 inline-flex flex-wrap items-center justify-center gap-x-3 gap-y-1 transition-colors"
          >
            <span className="bg-foreground text-background rounded-sm px-1.5">
              {release?.tag_name ?? t.hero.latest}
            </span>
            {t.hero.free}
            <span aria-hidden="true">/</span>
            {m.common.downloadCta.allPlatforms}
            <ArrowUpRightIcon className="size-3" aria-hidden="true" />
          </a>

          {/* The mark and headline shrink with the window's height too, so the
              button is on the first screen of a laptop. */}
          <HeroWave className="mt-4 h-[clamp(8rem,min(22vw,26svh),17.5rem)] w-full [mask-image:linear-gradient(to_right,transparent,black_14%,black_86%,transparent)]" />

          <h1
            id="download-heading"
            className="mt-3 px-4 text-[clamp(2.3rem,min(7.9vw,10svh),6.5rem)] leading-[0.84] text-balance uppercase"
          >
            {headline.map((line, l) => (
              <span key={l} className="block">
                {line.map((word, w) => (
                  <span key={w}>
                    <span
                      className="dl-rise inline-block"
                      style={
                        {
                          "--d": `${0.15 + (l * 4 + w) * 0.07}s`,
                        } as CSSProperties
                      }
                    >
                      {word}
                    </span>
                    {w < line.length - 1 ? " " : null}
                  </span>
                ))}
              </span>
            ))}
          </h1>
          <p
            className="text-muted-foreground dl-rise mt-4 max-w-xl px-4 text-lg leading-relaxed text-pretty sm:text-xl"
            style={{ "--d": "0.8s" } as CSSProperties}
          >
            {t.hero.lede}
          </p>

          <div
            className="dl-rise mt-6 flex w-full flex-col items-center justify-center gap-3 px-4 sm:w-auto sm:flex-row"
            style={{ "--d": "0.95s" } as CSSProperties}
          >
            <ButtonLink
              href={primaryAsset?.browser_download_url ?? "#installers"}
              solid
              className="h-14 w-full px-9 text-base shadow-[0_0_70px_-14px_var(--foreground)] hover:shadow-[0_0_90px_-10px_var(--foreground)] sm:w-auto"
            >
              <ArrowDownIcon className="size-4.5" aria-hidden="true" />
              {primary
                ? fmt(m.common.downloadCta.downloadFor, { os: m.common.platforms[primary.id].short })
                : t.hero.downloadMirli}
            </ButtonLink>
            <ButtonLink href={webAppHref("/create")} className="h-14 w-full px-7 text-base sm:w-auto">
              <SparklesIcon className="size-4" aria-hidden="true" />
              {m.home.hero.tryWeb}
            </ButtonLink>
          </div>
          <p
            className="readout text-muted-foreground dl-rise mt-4 px-4"
            style={{ "--d": "1.05s" } as CSSProperties}
          >
            {primaryAsset
              ? `${megabytes(primaryAsset.size)} MB · ${primaryAsset.name} · `
              : `${t.hero.oneInstaller} · `}
            <a
              href="#installers"
              className="hover:text-foreground underline underline-offset-4"
            >
              {t.hero.everyPlatform}
            </a>
            {" · "}
            <a
              href={cloudWaitlistHref("download-hero")}
              className="hover:text-foreground underline underline-offset-4"
            >
              {t.hero.cloud}
            </a>
          </p>
          {myNote ? (
            <p className="text-muted-foreground mt-3 max-w-xl px-4 text-sm text-pretty">{myNote}</p>
          ) : null}
        </div>

        {/* The studio, tilted back and flattening as it scrolls into view. */}
        <div className="relative mx-auto mt-16 w-full max-w-5xl px-4 sm:mt-24">
          <div
            aria-hidden="true"
            className="bg-foreground/15 absolute inset-x-[12%] top-[12%] bottom-[-6%] blur-[110px]"
          />
          <div className="dl-tilt border-border-strong/60 bg-background relative origin-top border p-1.5 shadow-2xl sm:p-2">
            <TimelineBanner className="text-left" />
          </div>
        </div>
      </section>

      {/* ----------------------------------------------------------- ticker */}
      <div className="border-border mt-20 flex flex-wrap justify-center gap-2 border-y px-4 py-5 sm:mt-28">
        {PROMPTS.map(([kind, prompt]) => (
          <a key={prompt} href={creatorHref(kind, prompt)}
            className="border-border text-muted-foreground hover:text-foreground hover:bg-muted rounded-full border px-3 py-1.5 text-sm">
            <SparklesIcon className="me-2 inline size-3.5" />{prompt}
          </a>
        ))}
      </div>

      {/* ------------------------------------------------------- installers */}
      <section
        id="installers"
        aria-labelledby="installers-heading"
        className="scroll-mt-20 px-4 pt-24 sm:pt-32"
      >
        <div className="mx-auto w-full max-w-5xl">
          <SectionHead
            index="01"
            label={t.installers.label}
            id="installers-heading"
            title={t.installers.title}
          >
            {t.installers.body}
          </SectionHead>

          <ul className="bg-border border-border mt-10 grid gap-px border md:grid-cols-3">
            {ordered.map((platform) => {
              const asset = assetFor(platform);
              const isMine = platform.id === mine;
              const names = m.common.platforms[platform.id];
              return (
                <Lit
                  as="li"
                  key={platform.id}
                  className={cn(
                    "min-h-72 p-6 sm:p-7",
                    isMine ? "bg-foreground text-background" : "bg-background",
                  )}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span
                      className={cn(
                        "label-caps",
                        !isMine && "text-muted-foreground",
                      )}
                    >
                      {names.detail}
                    </span>
                    {isMine ? (
                      <span className="label-caps bg-background text-foreground rounded-sm px-1.5">
                        {t.installers.yours}
                      </span>
                    ) : null}
                  </div>
                  <h3 className="font-display mt-5 text-6xl leading-[0.85] font-extrabold">
                    {names.label}
                  </h3>
                  <div className="mt-auto pt-10">
                    <p
                      className={cn(
                        "readout truncate",
                        !isMine && "text-muted-foreground",
                      )}
                    >
                      {asset
                        ? `${megabytes(asset.size)} MB · ${asset.name}`
                        : t.installers.latestRelease}
                    </p>
                    <a
                      href={asset?.browser_download_url ?? LATEST_URL}
                      className={cn(
                        "focus-visible:ring-ring/50 mt-3 inline-flex h-12 w-full items-center justify-between rounded-sm px-4 text-sm font-medium outline-none transition-colors focus-visible:ring-3",
                        isMine
                          ? "bg-background text-foreground hover:bg-background/85"
                          : "border-border-strong hover:bg-foreground hover:text-background border",
                      )}
                    >
                      {m.common.downloadCta.download}
                      <ArrowDownIcon className="size-4" aria-hidden="true" />
                    </a>
                  </div>
                </Lit>
              );
            })}
          </ul>

          <p className="text-muted-foreground mt-6 text-sm">{windowsNote}</p>
          <p className="text-muted-foreground mt-2 text-sm">{macNote}</p>
          <p className="text-muted-foreground mt-2 text-sm">
            {rich(t.installers.linux, {
              latest: (text) => (
                <a
                  className="text-foreground underline underline-offset-4"
                  href={LATEST_URL}
                >
                  {text}
                </a>
              ),
              releases: (text) => (
                <a
                  className="text-foreground underline underline-offset-4"
                  href={`${REPO_URL}/releases`}
                >
                  {text}
                </a>
              ),
            })}
          </p>

          {/* No GPU, or too small a one: the hosted version, while it takes a waitlist. */}
          <Lit className="border-border mt-10 border p-6 sm:p-7">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="max-w-xl">
                <p className="label-caps text-muted-foreground flex items-center gap-2">
                  <CloudIcon className="size-3.5" aria-hidden="true" />
                  Mirli Cloud <span aria-hidden="true">/</span> {t.cloud.soon}
                </p>
                <h3 className="font-display mt-3 text-4xl leading-[0.9] font-extrabold uppercase sm:text-5xl">
                  {t.cloud.title}
                </h3>
                <p className="text-muted-foreground mt-3 leading-relaxed">
                  {t.cloud.body}
                </p>
              </div>
              <ButtonLink
                href={cloudWaitlistHref("download")}
                solid
                className="h-12 w-full shrink-0 px-7 text-base sm:w-auto"
              >
                {t.cloud.cta}
                <ArrowUpRightIcon className="size-4" aria-hidden="true" />
              </ButtonLink>
            </div>
          </Lit>
        </div>
      </section>

      {/* ------------------------------------------------- film and numbers */}
      <section aria-labelledby="proof-heading" className="px-4 pt-24 sm:pt-32">
        <div className="mx-auto w-full max-w-5xl">
          <SectionHead
            index="02"
            label={t.proof.label}
            id="proof-heading"
            title={t.proof.title}
          >
            {t.proof.body}
          </SectionHead>

          <div className="bg-border border-border mt-10 grid gap-px border lg:grid-cols-3">
            <div className="bg-background p-2 lg:col-span-2">
              <SiteVideo
                src="/media/soundbox-vibe.mp4"
                poster="/media/posters/vibe.jpg"
                label={t.proof.video}
                className="[&>div]:rounded-none [&>div]:border-0"
              />
            </div>
            <div className="bg-border flex flex-col gap-px sm:flex-row lg:flex-col">
              <Stat value={repo?.stargazers_count} label={t.proof.stars} />
              <Stat
                value={downloads}
                label={t.proof.downloads}
                note={
                  release && thisRelease > 0
                    ? fmt(t.proof.latestDownloads, {
                        count: thisRelease.toLocaleString(tag),
                        version: release.tag_name,
                      })
                    : undefined
                }
              />
              <Stat value={repo?.forks_count} label={t.proof.forks} />
            </div>
            {INSIDE.map((id, i) => (
              <Lit key={id} className="bg-background p-6 sm:p-7">
                <span className="readout text-muted-foreground">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <p className="mt-8 text-lg leading-snug">
                  {rich(t.proof.inside[id], {
                    title: (text) => <span className="font-semibold">{text}</span>,
                    rest: (text) => <span className="text-muted-foreground">{text}</span>,
                  })}
                </p>
              </Lit>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ outro */}
      <section
        aria-labelledby="github-heading"
        className="relative px-4 pt-28 pb-28 sm:pt-40 sm:pb-36"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[32rem] bg-[radial-gradient(60rem_26rem_at_50%_110%,color-mix(in_oklch,var(--foreground)_14%,transparent),transparent_70%)]"
        />
        <div className="relative mx-auto flex max-w-5xl flex-col items-center text-center">
          <h2
            id="github-heading"
            className="text-[clamp(3.5rem,13vw,10.5rem)] leading-[0.84] text-balance uppercase"
          >
            {t.outro.title}
          </h2>
          <p className="text-muted-foreground mt-7 max-w-md text-lg leading-relaxed">
            {t.outro.body}
          </p>
          <div className="mt-9 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
            <ButtonLink
              href={REPO_URL}
              external
              solid
              className="h-14 px-9 text-base"
            >
              <StarIcon className="size-4" aria-hidden="true" />
              {t.star}
            </ButtonLink>
            <ButtonLink
              href={`${REPO_URL}/issues`}
              external
              className="h-14 px-7 text-base"
            >
              {t.outro.issues}
              <ArrowUpRightIcon className="size-4" aria-hidden="true" />
            </ButtonLink>
          </div>
        </div>
      </section>
    </div>
  );
}

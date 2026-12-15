/**
 * `/sfx/library/:category/:slug/:sound`: one library sound's own page.
 *
 * The sample page (`sample.tsx`) for the R2 library: a search for one exact
 * sound lands where it plays at once, with its prompt, its facts, a download
 * and the next sounds in its list. Epidemic and Pixabay give every sound a
 * page the same way.
 *
 * The prerender fills the page from the build's snapshot through `loader`, so
 * the HTML a crawler reads has the sound in it. Where the loader has nothing
 * (the dev server, or a sound newer than the snapshot), the page finds the
 * sound in its subcategory's list from R2 instead.
 */

import { useMemo, useState } from "react";
import { Link, Navigate, useLoaderData, useParams } from "react-router-dom";
import { DownloadIcon } from "@/lib/icons";

import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/docs-primitives";
import { MarketingLink } from "@/components/marketing-link";
import { SeoHead, breadcrumbJsonLd } from "@/components/seo-head";
import { TakeChips } from "@/components/sfx/sample-list";
import { SitePanel } from "@/components/site/site-frame";
import {
  SiteFactLog,
  SiteInlinePlayer,
  SitePlayButton,
  SiteTrackList,
  SiteTrackRow,
  useSiteAudio,
  type SiteTrack,
} from "@/components/site/site-tracks";
import { Stage } from "./stage";
import { getModelByCatalogId } from "@/content/models/models";
import { COVER_SIZE, coverCard, coverThumb } from "@/content/sfx/types";
import { assetUrl, pageUrl } from "@/lib/asset-url";
import { formatBytes, formatDuration } from "@/lib/format";
import { GENERATOR_HREF } from "@/lib/marketing-links";
import {
  LIBRARY_TRAIL,
  LICENCE_NAME,
  LICENCE_PATH,
  getLibrarySub,
  libraryCategoryLabel,
  libraryCover,
  libraryFileUrl,
  libraryPath,
  librarySoundKey,
  librarySoundPageData,
  librarySoundPath,
  librarySoundTitle,
  librarySounds,
  librarySubName,
  useLibraryList,
  type LibraryCategory,
  type LibrarySound,
  type LibrarySoundPageData,
  type LibrarySubcategory,
} from "@/content/sfx/library";

/** Every library sound was made with this model (render.py). */
const MODEL_ID = "audiocpp-stable-audio-3-sfx";

/** Runs at build time only; the browser gets the result from the prerender. */
// Typed by hand rather than as LoaderFunctionArgs: the site and the app each
// resolve their own react-router types, and the two don't unify.
export async function librarySoundLoader({
  params,
}: {
  params: Record<string, string | undefined>;
}): Promise<LibrarySoundPageData | null> {
  if (!import.meta.env.SSR) return null;
  const { librarySoundPage } = await import("@/content/sfx/library-sounds");
  return librarySoundPage(params.category ?? "", params.slug ?? "", params.sound ?? "");
}

/** The prompt cut at a word boundary, for a meta description. */
function excerpt(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[\s,;:]+$/, "")}…`;
}

function seconds(s: number): string {
  return s < 10 ? `${s.toFixed(1)} s` : formatDuration(s);
}

function Cover({ src, size }: { src: string; size: "thumb" | "full" }) {
  return size === "thumb" ? (
    <img src={assetUrl(coverThumb(src))} alt="" width={96} height={96} loading="lazy" decoding="async" className="size-full object-cover" />
  ) : (
    <img
      src={assetUrl(src)}
      alt=""
      width={COVER_SIZE.width}
      height={COVER_SIZE.height}
      fetchPriority="high"
      decoding="async"
      className="size-full object-cover"
    />
  );
}

function audioJsonLd(path: string, title: string, sound: LibrarySound, take: LibrarySound["takes"][number]): object {
  const page = pageUrl(path);
  return {
    "@context": "https://schema.org",
    "@type": "AudioObject",
    name: `${title} sound effect`,
    description: sound.prompt,
    encodingFormat: "audio/mpeg",
    contentUrl: libraryFileUrl(take.key),
    duration: `PT${take.duration_s.toFixed(2)}S`,
    contentSize: formatBytes(take.bytes),
    isAccessibleForFree: true,
    ...(page ? { url: page, license: pageUrl(LICENCE_PATH) } : {}),
    ...(sound.tags?.length ? { keywords: sound.tags.join(", ") } : {}),
  };
}

function SoundBody({
  category,
  sub,
  data,
}: {
  category: LibraryCategory;
  sub: LibrarySubcategory;
  data: LibrarySoundPageData;
}) {
  const { sound, more } = data;
  const title = librarySoundTitle(librarySoundKey(sound));
  const name = librarySubName(sub);
  const label = libraryCategoryLabel(category.category);
  const cover = libraryCover(category.category, sub.slug);
  const path = librarySoundPath(category.category, sub.slug, librarySoundKey(sound));
  const model = getModelByCatalogId(MODEL_ID);

  const [picked, setPicked] = useState(sound.takes[0].id);

  // This sound's takes, then the first take of each sound under "More".
  const queue = useMemo<SiteTrack[]>(
    () => [
      ...sound.takes.map((t, i) => ({
        id: t.id,
        title: sound.takes.length > 1 ? `${title} · take ${i + 1}` : title,
        sub: `${label} · ${name}`,
        url: libraryFileUrl(t.key),
        tile: <Cover src={cover} size="thumb" />,
        durationS: t.duration_s,
      })),
      ...more.map((s) => ({
        id: s.takes[0].id,
        title: librarySoundTitle(librarySoundKey(s)),
        sub: `${label} · ${name}`,
        url: libraryFileUrl(s.takes[0].key),
        tile: <Cover src={cover} size="thumb" />,
        href: librarySoundPath(category.category, sub.slug, librarySoundKey(s)),
        durationS: s.takes[0].duration_s,
      })),
    ],
    [sound, more, title, label, name, cover, category.category, sub.slug],
  );
  const audio = useSiteAudio(queue, sound.takes[0].id);
  // Whatever the player has on wins, so next/previous moves the switch with it.
  const take = sound.takes.find((t) => t.id === audio.current?.id) ?? sound.takes.find((t) => t.id === picked) ?? sound.takes[0];
  const isPlaying = audio.current?.id === take.id && audio.playing;
  const select = (id: string) => {
    setPicked(id);
    if (audio.playing && sound.takes.some((t) => t.id === audio.current?.id)) audio.toggle(id);
  };
  const tags = (sound.tags ?? []).filter((t) => t !== sub.name);
  const linkClass = "text-foreground underline underline-offset-4 hover:no-underline";

  return (
    <>
      <SeoHead
        title={`${title} sound effect, free download | Mirli`}
        description={`Free ${name.toLowerCase()} sound effect: "${excerpt(sound.prompt, 100)}". ${seconds(take.duration_s)} MP3${sound.loop ? ", seamless loop" : ""}${sound.takes.length > 1 ? `, ${sound.takes.length} takes` : ""}. Free for commercial use, no credit needed.`}
        path={path}
        // One page per sound is thousands of near-identical pages on a young
        // domain, so they stay out of the index (and the sitemap) for now and
        // the category pages carry the search terms. Links are still followed.
        noindex
        image={coverCard(cover)}
        imageAlt={`Cover art for Mirli's ${name.toLowerCase()} sounds`}
        jsonLd={[
          audioJsonLd(path, title, sound, take),
          breadcrumbJsonLd([
            ...LIBRARY_TRAIL.map((c) => ({ name: c.label, path: c.to })),
            { name, path: libraryPath(category.category, sub.slug) },
            { name: title, path },
          ]),
        ]}
      />

      <Stage
        tile={<Cover src={cover} size="full" />}
        kicker={`${label} · ${name}`}
        title={title}
        log={[seconds(take.duration_s), `MP3 ${formatBytes(take.bytes)}`, sound.loop ? "Loop" : null, LICENCE_NAME]
          .filter(Boolean)
          .join(" · ")}
      >
        <SitePlayButton playing={isPlaying} onClick={() => audio.toggle(take.id)} label={title} size="icon-lg" />
        <Button variant="outline" size="sm" asChild>
          <a href={libraryFileUrl(take.key)} download>
            <DownloadIcon />
            Download MP3
          </a>
        </Button>
        <Button size="sm" asChild>
          <MarketingLink href={GENERATOR_HREF}>Generate a variation</MarketingLink>
        </Button>
      </Stage>

      {sound.takes.length > 1 && (
        <div className="mb-4">
          <TakeChips
            label={`Takes of ${title}`}
            options={sound.takes.map((t, i) => ({ key: t.id, label: `Take ${i + 1}` }))}
            selected={take.id}
            onSelect={select}
          />
        </div>
      )}

      <SiteInlinePlayer audio={audio} id={take.id} label={title} />

      <div className="mt-8">
        <SiteFactLog
          facts={[
            { label: "Length", value: seconds(take.duration_s) },
            { label: "File", value: `MP3, 128 kbps, ${formatBytes(take.bytes)}` },
            ...(sound.loop ? [{ label: "Loop", value: "Seamless" }] : []),
            ...(take.lufs != null ? [{ label: "Loudness", value: `${take.lufs.toFixed(1)} LUFS` }] : []),
            ...(take.peak_db != null ? [{ label: "Peak", value: `${take.peak_db.toFixed(1)} dBFS` }] : []),
            ...(sound.takes.length > 1 ? [{ label: "Takes", value: String(sound.takes.length) }] : []),
            ...(tags.length ? [{ label: "Tags", value: tags.join(", ") }] : []),
            {
              label: "Model",
              value: model ? (
                <Link to={`/models/${model.slug}`} className={linkClass}>
                  {model.name}
                </Link>
              ) : (
                "Stable Audio 3 Small SFX"
              ),
            },
            {
              label: "Licence",
              value: (
                <Link to={LICENCE_PATH} className={linkClass}>
                  {LICENCE_NAME}
                </Link>
              ),
            },
            {
              label: "Collection",
              value: (
                <Link to={libraryPath(category.category, sub.slug)} className={linkClass}>
                  {name}
                </Link>
              ),
            },
          ]}
        />
      </div>

      <section aria-labelledby="prompt" className="pt-14">
        <h2 id="prompt" className="font-display text-2xl leading-none font-extrabold uppercase">
          The prompt
        </h2>
        <div className="bg-muted/50 ring-border mt-4 min-w-0 overflow-hidden rounded-xl ring-1 ring-inset">
          <div className="flex items-start justify-between gap-2 px-4 py-4">
            <p className="min-w-0 font-mono text-sm leading-relaxed">{sound.prompt}</p>
            <CopyButton value={sound.prompt} label="Copy prompt" className="shrink-0" />
          </div>
        </div>
      </section>

      {more.length > 0 && (
        <section aria-labelledby="more" className="pt-14">
          <h2 id="more" className="font-display text-2xl leading-none font-extrabold uppercase">
            More {name.toLowerCase()}
          </h2>
          <SiteTrackList className="mt-4">
            {more.map((s) => {
              const t = s.takes[0];
              const key = librarySoundKey(s);
              return (
                <SiteTrackRow
                  key={t.id}
                  id={t.id}
                  tile={<Cover src={cover} size="thumb" />}
                  title={librarySoundTitle(key)}
                  href={librarySoundPath(category.category, sub.slug, key)}
                  log={["MP3", formatBytes(t.bytes), s.loop ? "loop" : null, s.takes.length > 1 ? `${s.takes.length} takes` : null]
                    .filter(Boolean)
                    .join(" · ")}
                  model={(s.tags ?? []).filter((x) => x !== sub.name).slice(0, 3).join(", ")}
                  length={formatDuration(t.duration_s)}
                  isCurrent={audio.current?.id === t.id}
                  playing={audio.playing}
                  onPlay={() => audio.toggle(t.id)}
                />
              );
            })}
          </SiteTrackList>
          <Link
            to={libraryPath(category.category, sub.slug)}
            className="text-muted-foreground hover:text-foreground mt-4 inline-block text-sm underline-offset-4 hover:underline"
          >
            All {name.toLowerCase()} sounds
          </Link>
        </section>
      )}
      {audio.element}
    </>
  );
}

/** No snapshot data for this page: find the sound in the list from R2. */
function SoundFromList({ category, sub, slug }: { category: LibraryCategory; sub: LibrarySubcategory; slug: string }) {
  const list = useLibraryList(sub);
  const data = useMemo(
    () => (list.status === "ready" ? librarySoundPageData(category.category, sub.slug, slug, librarySounds(list.items)) : null),
    [list, category.category, sub.slug, slug],
  );
  if (list.status === "loading") return <p className="readout text-muted-foreground py-12">Loading…</p>;
  if (!data) return <Navigate to={libraryPath(category.category, sub.slug)} replace />;
  return <SoundBody category={category} sub={sub} data={data} />;
}

export function SfxLibrarySoundPage() {
  const { category: categoryId, slug, sound: soundSlug } = useParams();
  const loaded = useLoaderData() as LibrarySoundPageData | null | undefined;
  const found = getLibrarySub(categoryId, slug);
  if (!found || !soundSlug) return <Navigate to="/sfx/library" replace />;
  const { category, sub } = found;
  const data = loaded && loaded.category === category.category && loaded.sub === sub.slug ? loaded : null;
  const title = data ? librarySoundTitle(librarySoundKey(data.sound)) : librarySubName(sub);

  return (
    <SitePanel
      trail={[
        ...LIBRARY_TRAIL,
        { label: librarySubName(sub), to: libraryPath(category.category, sub.slug) },
        ...(data ? [{ label: title, to: librarySoundPath(category.category, sub.slug, librarySoundKey(data.sound)) }] : []),
      ]}
    >
      <main className="sfx-page sfx-detail">
        {data ? (
          <SoundBody key={`${category.category}/${sub.slug}/${soundSlug}`} category={category} sub={sub} data={data} />
        ) : (
          <SoundFromList key={`${category.category}/${sub.slug}/${soundSlug}`} category={category} sub={sub} slug={soundSlug} />
        )}
      </main>
    </SitePanel>
  );
}

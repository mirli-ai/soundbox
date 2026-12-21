import { AdPreview, useAdPreview } from "@/components/site/ad-preview";
import { count, rememberExample } from "./telemetry";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SiteTrackList, SiteTrackRow, type SiteTrack } from "@/components/site/site-tracks";
import { sampleQueue } from "@/components/sfx/sample-list";
import { SFX_CATEGORIES } from "@/content/sfx/categories";
import { gameMusic } from "@/content/sfx/game-music";
import { Combobox } from "@/components/ui/combobox";
import {
  LIBRARY, LIBRARY_CATEGORIES, LICENCE_PATH, libraryCategoryLabel, libraryCover,
  libraryFileUrl, librarySubName, useLibraryList, type LibrarySubcategory,
} from "@/content/sfx/library";
import { coverThumb, isPublished } from "@/content/sfx/types";
import { KOKORO_CLIPS } from "@/content/voices/kokoro";
import { stockPortrait } from "@/lib/stock-voices";
import { VOICE_CLIPS } from "@/content/voices/clips";
import { clipQueue, clipModelNames, useVoiceManifest } from "@/routes/voices/shared";
import { useMusicItems } from "@/routes/music/shared";
import type { LibraryCategory } from "@/routes/library";
import { useModels } from "@/lib/queries";
import { useSessionStore } from "@/lib/session-store";
import { usePrefillStore } from "@/lib/generate-store";
import { usePlayerStore, type PlayerSound } from "@/lib/player-store";
import { preferredModel } from "@/lib/session-store";
import { formatDuration } from "@/lib/format";
import { ScissorsIcon, SparklesIcon } from "@/lib/icons";

interface Example extends SiteTrack {
  category: LibraryCategory;
  prompt: string;
  lyrics?: string;
  modelLabel: string;
  genre: string;
  voiceId?: string;
  artwork?: string;
}

const speechClips = [...VOICE_CLIPS, ...KOKORO_CLIPS];
const musicSamples = new Set(gameMusic().map(entry => entry.sample));
const effects: Example[] = SFX_CATEGORIES.filter(isPublished).flatMap(c =>
  c.content.samples.filter(sample => !musicSamples.has(sample) && sample.source !== "placeholder")
    .flatMap(sample => sampleQueue(c.slug, [sample]).map(track => ({
      ...track, category: "sfx" as const, genre: c.name, prompt: sample.prompt, modelLabel: track.sub,
    }))),
);

const shelves = LIBRARY_CATEGORIES.flatMap(({ category, subcategories }) =>
  subcategories.map(sub => ({
    value: sub.list, label: librarySubName(sub), group: libraryCategoryLabel(category),
    hint: String(sub.count), category, sub,
  })),
);
const options = [{ value: "featured", label: "Featured effects", hint: String(effects.length) }, ...shelves];

function LibraryShelf({ sub, category }: { sub: LibrarySubcategory; category: string }) {
  const state = useLibraryList(sub);
  if (state.status === "loading") return <p role="status">Loading sounds…</p>;
  if (state.status === "error") return <p role="alert">Could not load this collection. Try another or <a
    href="https://mirli.app/sfx/library/" className="underline" target="_blank" rel="noreferrer">open the library</a>.</p>;
  const cover = coverThumb(libraryCover(category, sub.slug));
  return <Examples items={state.items.map(item => ({
    id: "mirli-library-" + item.id, category: "sfx", title: item.title, prompt: item.prompt,
    genre: librarySubName(sub), modelLabel: "Mirli Library", sub: libraryCategoryLabel(category),
    durationS: item.duration_s, url: libraryFileUrl(item.key),
    tile: <img src={cover} alt="" loading="lazy" className="size-full object-cover" />,
  }))} />;
}

function EffectLibrary() {
  const [selection, setSelection] = useState("featured");
  const shelf = shelves.find(s => s.value === selection);
  return <div className="grid min-w-0 gap-3">
    <div className="flex flex-wrap items-center gap-3">
      <Combobox aria-label="Browse sound effects" options={options} value={selection} onChange={setSelection}
        searchPlaceholder="Find a collection" className="w-full sm:w-64" />
      <span className="text-muted-foreground text-xs">{LIBRARY.count.toLocaleString("en-US")} effects in {shelves.length} collections</span>
      <a href={"https://mirli.app" + LICENCE_PATH + "/"} target="_blank" rel="noreferrer" className="text-muted-foreground text-xs underline">Sound licence</a>
    </div>
    {shelf ? <LibraryShelf key={selection} sub={shelf.sub} category={shelf.category} /> : <Examples items={effects} featured />}
  </div>;
}

export default function Catalogue({ category }: { category?: LibraryCategory }) {
  return category === "sfx" ? <EffectLibrary /> : <CatalogueExamples category={category} />;
}

function CatalogueExamples({ category }: { category?: LibraryCategory }) {
  const music = useMusicItems();
  const voices = clipQueue(speechClips, useVoiceManifest());
  const all: Example[] = [
    ...music.map(item => ({ ...item, category: "music" as const })),
    ...effects,
    ...voices.map((item, i) => ({
      ...item, category: "voice" as const, genre: speechClips[i].language?.name ?? speechClips[i].section,
      voiceId: item.voiceId, artwork: item.artwork,
      prompt: item.script, modelLabel: clipModelNames(speechClips[i]),
    })),
  ];
  return <Examples items={category ? all.filter(item => item.category === category) : all} />;
}

function Examples({ items, featured = false }: { items: Example[]; featured?: boolean }) {
  const previewAds = useAdPreview();
  const [search, setSearch] = useState("");
  const [limit, setLimit] = useState(24);
  const query = search.trim().toLowerCase();
  const matches = items.filter(item => [item.title, item.genre, item.prompt, item.modelLabel]
    .some(value => value.toLowerCase().includes(query)));
  const { data: models } = useModels();
  const id = useSessionStore(s => s.settings.modelId);
  const model = models?.find(m => m.id === id);
  const navigate = useNavigate();
  const target = (item: Example) => {
    // A preset synth cannot recreate arbitrary field recordings from library prompts.
    if (item.category === "sfx") return models?.find(m => m.id === "webgpu-stable-audio-open-small");
    if (item.voiceId) return models?.find(m => m.voice_ids.includes(item.voiceId!));
    return model?.category === item.category ? model :
      preferredModel((models ?? []).filter(m => m.category === item.category));
  };

  function reuse(item: Example) {
    const selected = target(item);
    if (!selected) return;
    count("example_reuse", item.category);
    rememberExample(item.prompt);
    usePrefillStore.getState().setPrefill({
      voice_id: item.voiceId ?? null, model: selected.id, prompt: item.prompt, lyrics: item.lyrics ?? "",
      duration_s: selected.defaults.duration_s, steps: selected.defaults.steps ?? null,
      seed: null, tags: [], cfg: null, negative_prompt: "", track_name: "",
    });
    navigate("/library/" + (item.category === "voice" ? "speech" : item.category));
    requestAnimationFrame(() => document.querySelectorAll<HTMLTextAreaElement>("textarea#prompt")
      .forEach(el => { if (el.getClientRects().length) el.focus(); }));
  }

  return <div className="grid min-w-0 gap-3">
    <div className="flex items-center gap-3">
      <Input type="search" aria-label="Search Mirli sounds" placeholder="Search titles, prompts and models"
        value={search} onChange={e => { setSearch(e.target.value); setLimit(24); }} />
      <span className="text-muted-foreground shrink-0 text-xs">{matches.length} sounds</span>
    </div>
    <PreviewList key={query} items={matches.slice(0, limit)} showPreview={!!previewAds && !query && featured}
      reuse={reuse} available={item => !!target(item)} />
    {!matches.length && <p className="text-muted-foreground py-8 text-center">No matching Mirli sounds.</p>}
    {matches.length > limit && <Button variant="outline" className="justify-self-center" onClick={() => setLimit(limit + 24)}>Show more</Button>}
  </div>;
}

function PreviewList({ items, reuse, available, showPreview }: {
  showPreview: boolean;
  items: Example[];
  reuse: (item: Example) => void;
  available: (item: Example) => boolean;
}) {
  const current = usePlayerStore(s => s.sound?.id);
  const playing = usePlayerStore(s => s.playingId);
  useEffect(() => {
    const queue = items.map((item): PlayerSound => ({
      artwork: item.artwork ?? stockPortrait(item.voiceId), voice_id: item.voiceId,
      preview: true, id: item.id, name: item.title, model: item.modelLabel, file: item.url,
      prompt: item.prompt, lyrics: item.lyrics, duration_s: item.durationS ?? 0, created_at: "",
      source: "app", sample_rate: 0, channels: 0, peaks: [], favorite: false, tags: [], size_bytes: 0,
    }));
    usePlayerStore.getState().setQueue(queue);
  }, [items]);
  // Keep a single playback queue even when the preview separates collections.
  const split = showPreview
    ? items.findIndex(item => item.genre !== items[0].genre) : -1;
  const list = (rows: Example[]) => (
    <SiteTrackList>
      {rows.map(item => <SiteTrackRow key={item.id} title={item.title} tile={item.tile} log={item.genre}
        detail={<p className="text-muted-foreground line-clamp-2 text-xs" title={item.prompt}>{item.prompt}</p>}
        model={item.modelLabel} length={item.durationS ? formatDuration(item.durationS) : ""}
        isCurrent={current === item.id} playing={playing === item.id} onPlay={() => {
          const player = usePlayerStore.getState();
          const sound = player.queue.find(s => s.id === item.id);
          if (!sound) return;
          if (current !== item.id) player.setSound(sound);
          else if (playing === item.id) player.stop(item.id);
          else player.playAt(sound, player.position >= sound.duration_s ? 0 : player.position);
        }}
        actions={<>
          {item.category === "music" && <Button size="sm" variant="ghost" asChild>
            <Link to={"/stem-splitter?track=" + encodeURIComponent(item.id)} aria-label={"Split stems for " + item.title} title="Split stems">
              <ScissorsIcon /><span className="hidden lg:inline">Split stems</span>
            </Link>
          </Button>}
          <Button size="sm" variant="outline" onClick={() => reuse(item)} disabled={!available(item)}
          title={available(item) ? "Use prompt" : "No compatible browser model"} aria-label={"Use prompt for " + item.title}>
          <SparklesIcon /><span className="hidden sm:inline">Use prompt</span>
        </Button></>}
      />)}
    </SiteTrackList>
  );
  if (split < 1) return list(items);
  return <div className="preview-catalogue">
    <div className="preview-results">
      {list(items.slice(0, split))}
      <AdPreview />
      {list(items.slice(split))}
    </div>
  </div>;
}

import { count, rememberExample } from "./telemetry";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SiteTrackList, SiteTrackRow, type SiteTrack } from "@/components/site/site-tracks";
import { sampleQueue } from "@/components/sfx/sample-list";
import { SFX_CATEGORIES } from "@/content/sfx/categories";
import { gameMusic } from "@/content/sfx/game-music";
import { isPublished } from "@/content/sfx/types";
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
import { SparklesIcon } from "@/lib/icons";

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

export default function Catalogue({ category }: { category?: LibraryCategory }) {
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

function Examples({ items }: { items: Example[] }) {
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
    <PreviewList key={query} items={matches.slice(0, limit)} reuse={reuse} available={item => !!target(item)} />
    {!matches.length && <p className="text-muted-foreground py-8 text-center">No matching Mirli sounds.</p>}
    {matches.length > limit && <Button variant="outline" className="justify-self-center" onClick={() => setLimit(limit + 24)}>Show more</Button>}
  </div>;
}

function PreviewList({ items, reuse, available }: {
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
  return <>
    <SiteTrackList>
      {items.map(item => <SiteTrackRow key={item.id} title={item.title} tile={item.tile} log={item.genre}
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
        actions={<Button size="sm" variant="outline" onClick={() => reuse(item)} disabled={!available(item)}
          title={available(item) ? "Use prompt" : "No compatible browser model"} aria-label={"Use prompt for " + item.title}>
          <SparklesIcon /><span className="hidden sm:inline">Use prompt</span>
        </Button>}
      />)}
    </SiteTrackList>
  </>;
}

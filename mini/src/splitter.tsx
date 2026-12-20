import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useMusicItems } from "@/routes/music/shared";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SoundCard } from "@/components/sound-card";
import { ScissorsIcon } from "@/lib/icons";
import { usePlayerStore } from "@/lib/player-store";
import { splitFile, type Sound } from "./api";

export default function Splitter() {
  const [params] = useSearchParams();
  const id = params.get("track");
  return id ? <CatalogueSplitter key={id} id={id} /> : <SplitForm />;
}

function CatalogueSplitter({ id }: { id: string }) {
  const track = useMusicItems().find(item => item.id === id);
  if (!track) return <p role="alert">Track unavailable. <Link className="underline" to="/stem-splitter">Choose a file</Link></p>;
  return <SplitForm track={track} />;
}

function SplitForm({ track }: { track?: { title: string; url: string } }) {
  const [rights, setRights] = useState(false);
  const [file, setFile] = useState<File>();
  const [progress, setProgress] = useState<number>();
  const [error, setError] = useState("");
  const [results, setResults] = useState<Sound[]>([]);
  const controller = useRef<AbortController | null>(null);
  const client = useQueryClient();
  const busy = progress !== undefined;
  useEffect(() => () => controller.current?.abort(), []);

  async function split() {
    if ((!file && !track) || !rights || controller.current) return;
    const abort = new AbortController();
    controller.current = abort;
    setError("");
    setProgress(0);
    try {
      let source = file;
      if (track) {
        const response = await fetch(track.url, { signal: abort.signal });
        if (!response.ok) throw new Error("Could not load this track.");
        const blob = await response.blob();
        if (blob.size > 150000000) throw new Error("Choose a track under 150 MB.");
        source = new File([blob], track.title + ".mp3", { type: blob.type });
      }
      if (!source) return;
      const stems = await splitFile(source, abort.signal, setProgress);
      usePlayerStore.getState().setQueue(stems);
      setResults(stems);
      void client.invalidateQueries({ queryKey: ["sounds"] });
    } catch (e) {
      if (!abort.signal.aborted) setError(e instanceof Error ? e.message : "Could not read this track. Try a stereo WAV file.");
    } finally {
      controller.current = null;
      setProgress(undefined);
    }
  }

  return <div className="mx-auto grid w-full max-w-3xl gap-6 pt-6">
    <div>
      <h1 className="font-display text-4xl uppercase">Stereo stem splitter</h1>
      <p className="text-muted-foreground mt-2">Separate the center of a mix from the sides. Vocals, bass and drums can share the center. This tool works locally without a model.</p>
    </div>
    <form className="bg-muted/30 grid gap-4 rounded-xl border p-5" onSubmit={e => { e.preventDefault(); void split(); }}>
      {track ? <div className="flex flex-wrap items-center justify-between gap-2">
        <strong>{track.title}</strong>
        {!busy && <Link to="/stem-splitter" className="text-sm underline">Choose another file</Link>}
      </div> : <>
      <label htmlFor="track" className="text-sm font-medium">Stereo audio · up to 10 minutes and 150 MB</label>
      <Input type="file" accept="audio/*" id="track" disabled={busy} onChange={e => {
        const next = e.target.files?.[0];
        const tooLarge = next && next.size > 150000000;
        setError(tooLarge ? "Choose a file under 150 MB." : "");
        setRights(false);
        setFile(tooLarge ? undefined : next);
        setResults([]);
      }} />
      </>}
      <label className="flex items-start gap-3 text-sm">
        <input className="mt-0.5 size-4 shrink-0" type="checkbox" checked={rights} disabled={(!file && !track) || busy}
          onChange={e => setRights(e.target.checked)} />
        <span>I have permission to process this recording and use the resulting stems.</span>
      </label>
      <p className="text-muted-foreground text-xs">Mirli claims no ownership of your audio. Splitting a recording grants no new rights.</p>
      {busy && <progress aria-label="Splitting audio" className="w-full" value={progress} max={1} />}
      {error && <p role="alert" className="text-destructive text-sm">{error}</p>}
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={(!file && !track) || !rights || busy}><ScissorsIcon />{busy ? "Splitting…" : "Split track"}</Button>
        {busy && <Button type="button" variant="ghost" onClick={() => controller.current?.abort()}>Cancel</Button>}
      </div>
    </form>
    {results.length > 0 && <section>
      <h2 className="mb-3 text-lg font-medium">Your stems</h2>
      {results.map(sound => <SoundCard key={sound.id} sound={sound} track modelName="Stereo split" />)}
      <p className="text-muted-foreground mt-4 text-sm">Find both stems in Library → Created. Use each row’s menu to save a WAV.</p>
    </section>}
  </div>;
}

import { AdPreview, useAdPreview } from "@/components/site/ad-preview";
import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useMusicItems } from "@/routes/music/shared";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { SoundCard } from "@/components/sound-card";
import { AudioWaveformIcon, FileAudioIcon, ScissorsIcon, XIcon } from "@/lib/icons";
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

function StemDiagram({ sides = false }: { sides?: boolean }) {
  return <svg viewBox="0 0 100 28" className="text-foreground/70 h-7 w-24" aria-hidden="true">
    {Array.from({ length: 33 }, (_, i) => {
      const distance = (i - 16) / 16;
      const envelope = sides ? Math.sin(distance * Math.PI) ** 2 : (1 - distance ** 2) ** 4;
      const height = 2 + envelope * (10 + 14 * Math.abs(Math.sin(i * 2.7)));
      return <rect key={i} x={i * 3} y={14 - height / 2} width="2" height={height} rx="1" fill="currentColor" />;
    })}
  </svg>;
}

function SplitForm({ track }: { track?: { title: string; url: string } }) {
  const preview = useAdPreview();
  const [rights, setRights] = useState(false);
  const [file, setFile] = useState<File>();
  const [progress, setProgress] = useState<number>();
  const [error, setError] = useState("");
  const [results, setResults] = useState<Sound[]>([]);
  const controller = useRef<AbortController | null>(null);
  const client = useQueryClient();
  const busy = progress !== undefined;
  const [dragging, setDragging] = useState(false);
  function choose(next?: File) {
    if (busy) return;
    const tooLarge = next && next.size > 150000000;
    setError(tooLarge ? "Choose a file under 150 MB." : "");
    setRights(false);
    setFile(tooLarge ? undefined : next);
    setResults([]);
  }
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

  return <>
  <div className="mx-auto grid w-full max-w-2xl gap-4 pt-2 pb-7 sm:gap-6 sm:pt-5 sm:pb-10 [@media(min-height:900px)]:pt-12">
    <header className="text-center">
      <h1 className="font-display text-4xl uppercase sm:text-5xl">Stereo stem splitter</h1>
      <p className="text-muted-foreground mx-auto mt-2 text-sm">Split a stereo mix into two tracks in your browser. Your file stays on this device.</p>
    </header>
    <form className="grid gap-5" onSubmit={e => { e.preventDefault(); void split(); }}>
      {track || file ? <div className="bg-sidebar flex min-w-0 items-center gap-3 rounded-xl border p-4">
        <FileAudioIcon className="size-6 shrink-0" />
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-medium">{track?.title ?? file?.name}</div>
          <div className="text-muted-foreground text-xs">{file ? (file.size / 1e6).toFixed(2) + " MB" : "Mirli catalogue"}</div>
        </div>
        {!busy && (track ? <Link to="/stem-splitter" className="text-sm underline">Change</Link> :
          <Button type="button" variant="ghost" size="icon" aria-label="Remove file" onClick={() => choose()}><XIcon /></Button>)}
      </div> : <label
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false); }}
        onDrop={e => { e.preventDefault(); setDragging(false); choose(e.dataTransfer.files[0]); }}
        className={`border-foreground/25 hover:bg-muted focus-within:ring-ring flex cursor-pointer flex-col items-center gap-2 rounded-2xl border border-dashed px-4 py-5 text-center transition-colors focus-within:ring-2 sm:py-7 [@media(min-height:900px)]:py-9 ${dragging ? "bg-accent" : "bg-sidebar/60"}`}>
        <input type="file" accept="audio/*" id="track" className="sr-only" aria-label="Choose stereo audio" onChange={e => {
          choose(e.target.files?.[0]);
          e.target.value = "";
        }} />
        <AudioWaveformIcon className="mb-1 size-9" />
        <span className="text-lg font-medium">{dragging ? "Release to add track" : "Drop a stereo track here"}</span>
        <span className="text-muted-foreground text-xs">Up to 10 minutes · 150 MB max</span>
        <span className="bg-primary text-primary-foreground mt-3 rounded-full px-5 py-2 text-sm font-medium">Choose file</span>
      </label>}
      {!results.length && <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border p-4">
          <div className="flex items-center justify-between font-medium">Center <StemDiagram /></div>
          <p className="text-muted-foreground mt-1 text-sm">Shared sounds, often vocals, bass and kick drums.</p>
        </div>
        <div className="rounded-xl border p-4">
          <div className="flex items-center justify-between font-medium">Sides <StemDiagram sides /></div>
          <p className="text-muted-foreground mt-1 text-sm">Differences between left and right, often reverb and wide instruments.</p>
        </div>
      </div>}
      {error && <p role="alert" className="text-destructive text-sm">{error}</p>}
      {(file || track) && !results.length && <>
      <label className="flex items-start gap-3 text-sm">
        <input className="mt-0.5 size-4 shrink-0" type="checkbox" checked={rights} disabled={(!file && !track) || busy}
          onChange={e => setRights(e.target.checked)} />
        <span>I have permission to process this recording and use the resulting stems.</span>
      </label>
      <p className="text-muted-foreground text-xs">Mirli claims no ownership of your audio. Splitting a recording grants no new rights.</p>
      {busy && <progress aria-label="Splitting audio" className="w-full" value={progress} max={1} />}
      <div className="flex items-center gap-3">
        <Button className="flex-1" size="lg" type="submit" disabled={!rights || busy}><ScissorsIcon />{busy ? "Splitting…" : "Split track"}</Button>
        {busy && <Button type="button" variant="ghost" onClick={() => controller.current?.abort()}>Cancel</Button>}
      </div>
      </>}
    </form>
    {results.length > 0 && <section>
      <h2 className="mb-3 text-lg font-medium">Your stems</h2>
      {results.map(sound => <SoundCard key={sound.id} sound={sound} track modelName="Stereo split" />)}
      <p className="text-muted-foreground mt-4 text-sm">Find both stems in Library → Created. Use each row’s menu to save a WAV.</p>
    </section>}
  </div>
  {preview && !file && !track && <div className="mt-auto w-full shrink-0 bottom-0 [@media(min-width:840px)_and_(min-height:800px)]:sticky">
    <AdPreview />
  </div>}
  </>;
}

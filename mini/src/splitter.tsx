import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SoundCard } from "@/components/sound-card";
import { ScissorsIcon } from "@/lib/icons";
import { usePlayerStore } from "@/lib/player-store";
import { splitFile, type Sound } from "./api";

export default function Splitter() {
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
    if (!file || !rights || controller.current) return;
    const abort = new AbortController();
    controller.current = abort;
    setError("");
    setProgress(0);
    try {
      const stems = await splitFile(file, abort.signal, setProgress);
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
      <label htmlFor="track" className="text-sm font-medium">Stereo audio · up to 10 minutes and 150 MB</label>
      <Input type="file" accept="audio/*" id="track" disabled={busy} onChange={e => {
        const next = e.target.files?.[0];
        const tooLarge = next && next.size > 150000000;
        setError(tooLarge ? "Choose a file under 150 MB." : "");
        setRights(false);
        setFile(tooLarge ? undefined : next);
        setResults([]);
      }} />
      <label className="flex items-start gap-3 text-sm">
        <input className="mt-0.5 size-4 shrink-0" type="checkbox" checked={rights} disabled={!file || busy}
          onChange={e => setRights(e.target.checked)} />
        <span>I have permission to process this recording and use the resulting stems.</span>
      </label>
      <p className="text-muted-foreground text-xs">Mirli claims no ownership of your audio. Splitting a recording grants no new rights.</p>
      {busy && <progress aria-label="Splitting audio" className="w-full" value={progress} max={1} />}
      {error && <p role="alert" className="text-destructive text-sm">{error}</p>}
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={!file || !rights || busy}><ScissorsIcon />{busy ? "Splitting…" : "Split track"}</Button>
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

import { useEffect, useRef, useState } from "react";
import { PauseIcon, PlayIcon } from "@/lib/icons";
import { assetUrl } from "@/lib/asset-url";
import { usePlayerStore } from "@/lib/player-store";
import { track } from "../lib/analytics";

const layers = [
  { id: "mix", label: "Full mix", credit: "Three voices, a string score and a submerged wreck" },
  { id: "voices", label: "Voices", credit: "Kokoro · Heart, George and Fenrir" },
  { id: "music", label: "Music", credit: "Stable Audio 3 Small Music · Bowed strings in D minor" },
  { id: "sfx", label: "SFX", credit: "Stable Audio 3 Small SFX · Steel hull and underwater ambience" },
];
const source = (id: string) => assetUrl(`/six-knocks/${id}.mp3`);
const owner = "six-knocks";
const duration = 60;
const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

export function ScenePlayer() {
  const audio = useRef<HTMLAudioElement>(null);
  const [layer, setLayer] = useState(layers[0]);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = audio.current!;
    const unsubscribe = usePlayerStore.subscribe(({ playingId }) => {
      if (playingId !== owner) el.pause();
    });
    return () => {
      unsubscribe();
      el.pause();
      usePlayerStore.getState().stop(owner);
    };
  }, []);

  function play(next: typeof layer) {
    const el = audio.current!;
    if (next !== layer) {
      // All four exports share a timeline. Keep the playhead when soloing a part.
      const position = el.ended ? 0 : el.currentTime;
      el.src = source(next.id);
      el.currentTime = position;
      setTime(position);
      setLayer(next);
      track("scene_layer_select", { placement: "hero", layer: next.id });
    }
    setFailed(false);
    usePlayerStore.getState().play(owner);
    void el.play().catch((error) => {
      if (error.name !== "AbortError") setFailed(true);
    });
  }

  return (
    <figure className="bg-card border-border min-w-0 overflow-hidden rounded-xl border">
      <div style={{ minHeight: "12rem" }} className="bg-dusk relative isolate flex flex-col justify-between p-5 text-white">
        <img src={assetUrl("/sfx/covers/lib-ambience-underwater.webp")} alt=""
          className="absolute inset-0 -z-20 size-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/90 to-black/30" />
        <svg viewBox="0 0 200 200" aria-hidden="true" className="absolute top-0 right-0 -z-10 h-full opacity-75">
          <g stroke="currentColor" opacity=".28" strokeWidth=".6" fill="none">
            {[16, 32, 48, 64, 80].map(r => <circle key={r} cx="100" cy="100" r={r} />)}
            <path d="M10 100H190 M100 10V190 M43 43L157 157 M43 157L157 43" />
          </g>
          <path d="M100 100L147 35A80 80 0 0 1 180 100Z" fill="var(--signal)" fillOpacity=".2" />
          <path d="M100 100L147 35" className="stroke-signal" />
          <circle cx="125" cy="65" r="4" className="fill-signal" />
        </svg>
        <span className="font-mono text-xs">MIRLI ORIGINAL / 01</span>
        <div>
          <h2 className="text-4xl sm:text-5xl">Six Knocks</h2>
          <p className="mt-1 text-sm">A deep-sea thriller in 60 seconds</p>
        </div>
      </div>
      <figcaption className="p-4 sm:p-5">
        {/* Source changes are imperative so a React render cannot restart an in-flight seek. */}
        <audio ref={audio} preload="none" src={source(layers[0].id)}
          onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
          onTimeUpdate={e => setTime(e.currentTarget.currentTime)}
          onEnded={() => usePlayerStore.getState().stop(owner)} />
        <div className="flex items-center gap-3">
          <button type="button" data-sample={`six-knocks-${layer.id}`} aria-pressed={playing}
            aria-label={`${playing ? "Pause" : "Play"} Six Knocks, ${layer.label}`}
            className="bg-signal text-black grid size-11 shrink-0 cursor-pointer place-items-center rounded-full"
            onClick={() => playing ? audio.current?.pause() : play(layer)}>
            {playing ? <PauseIcon className="size-5" /> : <PlayIcon className="size-5 fill-current" />}
          </button>
          <input aria-label="Scene position" type="range" min="0" max={duration} step="0.05"
            value={time} className="min-w-0 flex-1 cursor-pointer" style={{ accentColor: "var(--signal)" }}
            onChange={e => {
              audio.current!.currentTime = e.target.valueAsNumber;
              setTime(e.target.valueAsNumber);
            }} />
          <span className="font-mono text-xs">{clock(time)} / {clock(duration)}</span>
        </div>
        <div role="group" aria-label="Listen to a layer" className="bg-muted mt-4 grid grid-cols-4 rounded-lg p-1">
          {layers.map(item => (
            <button type="button" key={item.id} aria-pressed={layer === item}
              className={`cursor-pointer rounded-md py-2 text-xs font-medium ${layer === item ? "bg-foreground text-background" : ""}`}
              onClick={() => play(item)}>{item.label}</button>
          ))}
        </div>
        <p className="text-muted-foreground mt-3 text-xs" aria-live="polite">
          {failed ? "Couldn’t play this track. Try again." : layer.credit}
        </p>
        <details className="mt-3 text-xs leading-relaxed">
          <summary className="cursor-pointer">Read the scene</summary>
          <p>Diver — Control, I’m at the wreck. Tell me if you can hear this.</p>
          <p><em>Three knocks on steel.</em></p>
          <p>Captain — Loud and clear. Six knocks.</p>
          <p>Diver — Wait. Six? I knocked three times.</p>
          <p><em>Three deeper knocks answer. A sonar ping.</em></p>
          <p>Diver — Control? How long has she been down here?</p>
          <p>Captain — Eighty-six years.</p>
          <p><em>The radio crackles.</em></p>
          <p>Unknown voice — Eighty-seven.</p>
          <p>Diver — Who’s on this channel?</p>
          <p>Captain — Just you and me. Hang on. I’m picking up a second signal.</p>
          <p>Diver — Where’s it coming from?</p>
          <p>Captain — Inside the wreck.</p>
          <p>Diver — Patch it through.</p>
          <p><em>Static. The strings rise.</em></p>
          <p>Captain — It’s a distress call. That’s your call sign.</p>
          <p>Diver — When was it sent?</p>
          <p>Captain — Tomorrow.</p>
          <p>Radio — Control, I’m at the wreck. Tell me if you can hear this.</p>
          <p><em>Three knocks. The transmission cuts out.</em></p>
        </details>
      </figcaption>
    </figure>
  );
}

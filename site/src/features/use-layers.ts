/**
 * Several files playing in step, each with its own volume: the versions of a
 * master, the stems of a song, a loop beside a plain take.
 *
 * Web Audio rather than `<audio>` elements, because two elements drift apart
 * and leave a gap when they repeat. Nothing is fetched until the first press.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type { SiteAudio } from "@/components/site/site-tracks";

export interface Layer {
  id: string;
  url: string;
  /** Known length before the file loads, if any. */
  durationS?: number;
  /**
   * The stretch that repeats, in seconds into the file. The file carries a
   * little of the neighbouring period on both sides, so an encoder's padding
   * never lands on the join.
   */
  loop?: { start: number; end: number };
}

/** iOS silences Web Audio with the ring switch unless the page says it plays
 *  media, as an `<audio>` element does. Safari only. */
function playAsMedia() {
  const session = (navigator as { audioSession?: { type: string } }).audioSession;
  if (session) session.type = "playback";
}

/** Long enough to hide the switch, short enough to feel instant. */
const FADE_S = 0.02;

/** The layers now sounding, so a second set on the page pauses the first. */
let sounding: (() => void) | null = null;

export interface Layers extends SiteAudio {
  loading: boolean;
  failed: boolean;
}

/**
 * `gains` holds each layer's volume, 0 to 1, and can change while it plays.
 * `time` follows the layer named `clock`.
 */
export function useLayers(title: string, layers: Layer[], gains: Record<string, number>, clock: string): Layers {
  const ctx = useRef<AudioContext | null>(null);
  const loaded = useRef(new Map<string, AudioBuffer>());
  const live = useRef(new Map<string, { source: AudioBufferSourceNode; gain: GainNode }>());
  const startedAt = useRef(0);
  const offset = useRef(0);
  const dragging = useRef(false);
  const run = useRef(0);
  /** Asked to play, whether or not the files have arrived. */
  const wanted = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const now = useRef({ layers, gains, clock });
  now.current = { layers, gains, clock };

  const halt = useCallback(() => {
    for (const { source } of live.current.values()) {
      source.onended = null;
      source.stop();
    }
    live.current.clear();
  }, []);

  /** Seconds since the start, before a loop wraps it. */
  const elapsed = useCallback(() => {
    const c = ctx.current;
    return live.current.size && c ? Math.max(0, c.currentTime - startedAt.current) : offset.current;
  }, []);

  const position = useCallback((seconds: number) => {
    const layer = now.current.layers.find((l) => l.id === now.current.clock);
    return layer?.loop ? seconds % (layer.loop.end - layer.loop.start) : seconds;
  }, []);

  const pause = useCallback(() => {
    run.current++;
    wanted.current = false;
    offset.current = elapsed();
    halt();
    setPlaying(false);
    setLoading(false);
    if (sounding === pause) sounding = null;
  }, [elapsed, halt]);

  const start = useCallback(
    (from: number) => {
      const c = ctx.current;
      if (!c) return;
      halt();
      const at = c.currentTime + 0.03;
      for (const layer of now.current.layers) {
        const buffer = loaded.current.get(layer.url);
        if (!buffer) continue;
        const source = new AudioBufferSourceNode(c, { buffer });
        const gain = new GainNode(c, { gain: now.current.gains[layer.id] ?? 0 });
        source.connect(gain).connect(c.destination);
        let into = Math.min(from, buffer.duration);
        if (layer.loop) {
          source.loop = true;
          source.loopStart = layer.loop.start;
          source.loopEnd = layer.loop.end;
          into = layer.loop.start + (from % (layer.loop.end - layer.loop.start));
        } else if (layer.id === now.current.clock) {
          source.onended = () => {
            halt();
            wanted.current = false;
            offset.current = 0;
            setTime(0);
            setPlaying(false);
          };
        }
        source.start(at, into);
        live.current.set(layer.id, { source, gain });
      }
      startedAt.current = at - from;
      offset.current = from;
    },
    [halt],
  );

  const play = useCallback(async () => {
    if (sounding !== pause) sounding?.();
    sounding = pause;
    const mine = ++run.current;
    wanted.current = true;
    setFailed(false);
    try {
      const c = (ctx.current ??= new AudioContext());
      playAsMedia();
      void c.resume();
      const missing = now.current.layers.filter((l) => !loaded.current.has(l.url));
      if (missing.length) setLoading(true);
      await Promise.all(
        missing.map(async (l) => {
          const res = await fetch(l.url);
          if (!res.ok) throw new Error(String(res.status));
          loaded.current.set(l.url, await c.decodeAudioData(await res.arrayBuffer()));
        }),
      );
      if (mine !== run.current) return;
      setLoading(false);
      start(offset.current);
      setPlaying(true);
    } catch {
      if (mine !== run.current) return;
      wanted.current = false;
      setLoading(false);
      setFailed(true);
    }
  }, [pause, start]);

  // Volume changes land on what is playing.
  useEffect(() => {
    const c = ctx.current;
    if (!c) return;
    for (const [id, { gain }] of live.current) gain.gain.setTargetAtTime(gains[id] ?? 0, c.currentTime, FADE_S);
  }, [gains]);

  // The length of the layer on show, once it is known.
  useEffect(() => {
    const layer = now.current.layers.find((l) => l.id === clock);
    if (!layer) return;
    setDuration(layer.loop ? layer.loop.end - layer.loop.start : (loaded.current.get(layer.url)?.duration ?? layer.durationS ?? 0));
  }, [clock, layers, playing]);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    const tick = () => {
      if (!dragging.current) setTime(position(elapsed()));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, elapsed, position]);

  // Another set of files: stop, and start from the top when asked again.
  const key = layers.map((l) => l.url).join("|");
  const shown = useRef(key);
  useEffect(() => {
    if (shown.current === key) return;
    shown.current = key;
    const again = wanted.current;
    pause();
    setFailed(false);
    offset.current = 0;
    setTime(0);
    if (again) void play();
  }, [key, pause, play]);

  useEffect(
    () => () => {
      run.current++;
      halt();
      if (sounding === pause) sounding = null;
      void ctx.current?.close();
      ctx.current = null;
      loaded.current.clear();
    },
    [halt, pause],
  );

  const current = useMemo(() => ({ id: title, title, sub: "", url: "", tile: null }), [title]);

  return {
    current,
    playing: playing || loading,
    loading,
    failed,
    time,
    duration,
    dragging,
    toggle: () => (playing || loading ? pause() : void play()),
    step: () => {},
    close: pause,
    seekTo: (seconds) => {
      const to = Math.max(0, Math.min(duration ? duration - 0.05 : 0, seconds));
      offset.current = to;
      setTime(to);
      if (live.current.size) start(to);
    },
    element: null,
  };
}

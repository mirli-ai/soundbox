/**
 * Sample-exact repeat for the bottom player.
 *
 * An `<audio loop>` element seeks back to zero when it ends, which leaves a
 * short gap, and it can only repeat the whole file. While a looped sound is on
 * Repeat, this plays the decoded file through Web Audio with the stored loop
 * points instead. The element stays in charge of play and pause, muted, so the
 * rest of the player does not change; the position comes from here.
 */

import { useEffect, useRef, type RefObject } from "react";

import type { Sound } from "@/lib/api";
import { loopPosition } from "@/lib/loops";

export interface GaplessLoop {
  /** Seconds into the sound, or null while the element is what you hear. */
  position: () => number | null;
  seek: (t: number) => void;
}

export function useGaplessLoop(
  audioRef: RefObject<HTMLAudioElement | null>,
  sound: Sound | null,
  repeat: boolean,
  sinkId: string,
): RefObject<GaplessLoop | null> {
  const ref = useRef<GaplessLoop | null>(null);
  const start = sound?.loop_points?.start_s;
  const end = sound?.loop_points?.end_s;
  const file = sound?.file;
  const rate = sound?.sample_rate;

  useEffect(() => {
    const el = audioRef.current;
    if (!el || !repeat || !file || start === undefined || end === undefined) return;
    const loop = { start_s: start, end_s: end };
    let closed = false;
    let buffer: AudioBuffer | null = null;
    let source: AudioBufferSourceNode | null = null;
    let from = 0;
    let startedAt = 0;
    // At the file's own rate, so nothing is resampled and the loop is exact.
    const ctx = new AudioContext({ sampleRate: rate });

    const position = () =>
      source ? loopPosition(from + Math.max(0, ctx.currentTime - startedAt), loop) : null;
    const stop = () => {
      source?.stop();
      source?.disconnect();
      source = null;
    };
    const play = (at: number) => {
      if (!buffer || ctx.state !== "running") return;
      stop();
      from = loopPosition(at, loop);
      source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.loopStart = start;
      source.loopEnd = end;
      source.connect(ctx.destination);
      startedAt = ctx.currentTime;
      source.start(startedAt, from);
      el.muted = true;
    };
    const onPlay = () => void ctx.resume().then(() => { if (!closed && !el.paused) play(el.currentTime); });
    const onPause = () => {
      const at = position();
      stop();
      if (at !== null) el.currentTime = at;
    };

    ref.current = {
      position,
      seek: (t) => {
        if (source) play(t);
      },
    };
    el.addEventListener("play", onPlay);
    el.addEventListener("pause", onPause);
    void (async () => {
      const sink = ctx as AudioContext & { setSinkId?: (id: string) => Promise<void> };
      if (sinkId) await sink.setSinkId?.(sinkId).catch(() => {});
      const bytes = await (await fetch(file)).arrayBuffer();
      buffer = await ctx.decodeAudioData(bytes);
      if (!closed && !el.paused) onPlay();
    })().catch(() => {
      // The element goes on repeating the whole file.
    });

    return () => {
      closed = true;
      el.removeEventListener("play", onPlay);
      el.removeEventListener("pause", onPause);
      onPause();
      el.muted = false;
      ref.current = null;
      void ctx.close();
    };
  }, [audioRef, file, rate, start, end, repeat, sinkId]);

  return ref;
}

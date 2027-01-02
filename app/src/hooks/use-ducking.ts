/**
 * The level curve of every track that is lowered under speech, worked out from
 * the speech clips' own audio as the export does it.
 */

import { useEffect, useMemo, useRef, useState } from "react";

import type { Sound, StorySegment, StoryTrack } from "@/lib/api";
import { blockPower, carriesSpeech, duckEnvelope, speechPower } from "@/lib/duck";
import { bufferKey } from "@/lib/loops";

const NONE: ReadonlyMap<number, Float32Array> = new Map();

export function useDucking(
  segments: StorySegment[],
  tracks: StoryTrack[],
  gainOf: (tracks: StoryTrack[], lane: number) => number,
  durationS: number,
): { curves: ReadonlyMap<number, Float32Array>; ready: () => Promise<void> } {
  /** Loudness per sound. A sound's audio never changes, so this only grows. */
  const powers = useRef(new Map<string, Float32Array>());
  const loading = useRef(new Map<string, Promise<void>>());
  const [loaded, setLoaded] = useState(0);

  const speech = useMemo(() => {
    if (!tracks.some((t) => t.duck)) return [];
    const byLane = new Map(tracks.map((t) => [t.track_index, t]));
    const clips = new Map<number, StorySegment[]>();
    for (const s of segments) {
      const own = clips.get(s.track_index);
      if (own) own.push(s);
      else clips.set(s.track_index, [s]);
    }
    const lanes = new Set(
      [...clips]
        .filter(([lane, own]) => !byLane.get(lane)?.duck && carriesSpeech(byLane.get(lane) ?? null, own))
        .map(([lane]) => lane),
    );
    return segments.filter((s) => lanes.has(s.track_index) && !s.muted && s.sound?.file);
  }, [segments, tracks]);

  const load = (sound: Sound): Promise<void> => {
    const key = bufferKey(sound);
    const before = loading.current.get(key);
    if (before) return before;
    const job = (async () => {
      const response = await fetch(sound.file);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      // At its own rate: only loudness is read, and playback decodes for itself.
      const ctx = new OfflineAudioContext(1, 1, sound.sample_rate);
      powers.current.set(key, blockPower(await ctx.decodeAudioData(await response.arrayBuffer())));
      setLoaded((n) => n + 1);
    })().catch(() => {
      // Playback says which clip can't be read. Tried again next time.
      loading.current.delete(key);
    });
    loading.current.set(key, job);
    return job;
  };
  const loadAll = async (): Promise<void> => {
    await Promise.all(speech.map((s) => load(s.sound!)));
  };
  const ready = useRef(loadAll);
  ready.current = loadAll;
  useEffect(() => void ready.current(), [speech]);

  const curves = useMemo(() => {
    const lowered = tracks.filter((t) => t.duck);
    if (lowered.length === 0) return NONE;
    const power = speechPower(
      speech,
      (clip) => powers.current.get(bufferKey(clip.sound!)),
      (lane) => gainOf(tracks, lane),
      durationS,
    );
    return new Map(lowered.map((t) => [t.track_index, duckEnvelope(power, t.duck!)]));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `loaded` stands for `powers`
  }, [speech, tracks, gainOf, durationS, loaded]);

  return { curves, ready: () => ready.current() };
}

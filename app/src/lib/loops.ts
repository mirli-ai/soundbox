/** Loops, as the app sees them: who can make one, and what playing one round
 *  and round means for a position and a waveform. */

import type { LoopPoints, Model, Sound } from "@/lib/api";
import type { ComposerSettings } from "@/lib/session-store";
import { formatDuration } from "@/lib/format";

/** The server's `MIN_LOOP_S`: anything shorter is a one-shot. */
export const MIN_LOOP_S = 2;
/** The shortest stretch the server lets you mark by hand. */
export const MIN_MARKED_LOOP_S = 0.05;

/** Loop is for sound effects made on the server, from a prompt alone. */
export function canLoop(settings: ComposerSettings, model: Model | undefined): boolean {
  return model?.category === "sfx" && !model.browser_bytes && !settings.edit && !settings.stems;
}

export function formatLoop(loop: LoopPoints | null | undefined): string | null {
  if (!loop) return null;
  return `${formatDuration(loop.start_s)} – ${formatDuration(loop.end_s)}`;
}

/** Where in the sound playback is after `t` seconds of it, going round. */
export function loopPosition(t: number, loop: LoopPoints): number {
  return t < loop.end_s ? t : loop.start_s + ((t - loop.end_s) % (loop.end_s - loop.start_s));
}

const repeated = new WeakMap<Sound, Map<string, number[]>>();

/** A clip's peaks: the sound's own, or those of its loop repeated, when the
 *  clip is longer than what is left of the sound. */
export function clipPeaks(clip: { duration_s?: number | null; trim_start_s: number }, sound: Sound): number[] {
  const loop = sound.loop_points;
  const length = clip.duration_s ?? 0;
  if (!loop || length <= sound.duration_s - clip.trim_start_s + 0.001) return sound.peaks;
  // Kept, because the canvas redraws whenever it is handed a new array.
  const key = `${clip.trim_start_s}:${length}`;
  const cache = repeated.get(sound) ?? new Map<string, number[]>();
  repeated.set(sound, cache);
  const known = cache.get(key);
  if (known) return known;
  const perSecond = sound.peaks.length / sound.duration_s;
  const out = Array.from({ length: Math.ceil(length * perSecond) }, (_, i) => {
    const at = loopPosition(clip.trim_start_s + i / perSecond, loop);
    return sound.peaks[Math.min(sound.peaks.length - 1, Math.floor(at * perSecond))]!;
  });
  if (cache.size > 40) cache.clear(); // an edge drag asks for one per pixel
  cache.set(key, out);
  return out;
}

/**
 * What decodes a sound for the studio. `decodeAudioData` resamples to its
 * context's rate and treats the file's edges as silence, which puts a click at
 * the seam of a loop. A looped sound is decoded at its own rate instead, and
 * the source node resamples as it plays, straight across the seam.
 */
export function loopSafeDecoder(ctx: AudioContext, sound: Sound): BaseAudioContext {
  return sound.loop_points ? new OfflineAudioContext(1, 1, sound.sample_rate) : ctx;
}

/** A sound's decoded buffer depends on whether it was a loop at the time. */
export function bufferKey(sound: Sound): string {
  return sound.loop_points ? `${sound.id}:loop` : sound.id;
}

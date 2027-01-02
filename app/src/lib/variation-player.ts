/**
 * Plays a variation set the way a game would: one take per trigger, chosen by
 * the set's mode, each shifted by a random pitch and level.
 */

import type { VariationPlayback } from "@/lib/variation-sets";

/** The index to play next. `last` is the one before, or -1. */
export function nextTake(
  mode: VariationPlayback["mode"],
  count: number,
  last: number,
  rand: () => number = Math.random,
): number {
  if (count <= 1) return 0;
  if (mode === "sequence") return (last + 1) % count;
  if (mode === "random" || last < 0 || last >= count) return Math.floor(rand() * count);
  // Any but the last one: pick among the others and step over it.
  const pick = Math.floor(rand() * (count - 1));
  return pick >= last ? pick + 1 : pick;
}

/** -range to +range. */
export const jitter = (range: number, rand: () => number = Math.random): number => (rand() * 2 - 1) * range;

let context: AudioContext | null = null;

export async function playTake(url: string, playback: VariationPlayback): Promise<void> {
  context ??= new AudioContext();
  const ctx = context;
  await ctx.resume();
  const res = await fetch(url);
  if (!res.ok) throw new Error(res.statusText);
  const source = ctx.createBufferSource();
  source.buffer = await ctx.decodeAudioData(await res.arrayBuffer());
  source.playbackRate.value = 2 ** (jitter(playback.pitch_semitones) / 12);
  const gain = ctx.createGain();
  // As wide as plus or minus the amount, but never louder than the file, which
  // is near full level. The Unity script does the same.
  gain.gain.value = 10 ** ((jitter(playback.volume_db) - playback.volume_db) / 20);
  source.connect(gain).connect(ctx.destination);
  source.start();
}

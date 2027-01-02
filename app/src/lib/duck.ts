/**
 * Lowering a track under speech, for the studio's playback and the curve it
 * draws on the lane.
 *
 * Mirrors `duckingEnvelope` in `server/src/audio/duck.ts`, which the export
 * runs, and `carriesSpeech` in `server/src/duck-lanes.ts`. Change them
 * together; `server/test/duckLanes.test.ts` compares the two.
 */

import type { StorySegment, StoryTrack, TrackDuck } from "@/lib/api";
import { computeFades } from "@/lib/fades";

/** One envelope point per block, in seconds. */
export const DUCK_BLOCK_S = 0.01;

/** The speaker of the clip a video's own sound is on. */
const ORIGINAL_SOUND = "Original sound";

export const DEFAULT_TRACK_DUCK: TrackDuck = { depth_db: 12, hold_ms: 400, threshold_db: -45 };
const ATTACK_MS = 250;
const RELEASE_MS = 600;
const LOOKAHEAD_MS = 250;

/** Whether other tracks are lowered under this one: as set, or because its
 *  clips are written lines, readings, recordings or a video's own sound. */
export function carriesSpeech(track: StoryTrack | null, clips: StorySegment[]): boolean {
  return track?.speech ?? clips.some((c) => Boolean(c.text.trim()) || Boolean(c.sound?.voice_id) || c.sound?.model === "recording" || c.speaker === ORIGINAL_SOUND);
}

/** The power of each block of a sound, from its louder channel. */
export function blockPower(buffer: AudioBuffer): Float32Array {
  // Each edge is rounded on its own: at 22,050 Hz a block is 220.5 samples, and
  // counting it as 221 would put a long sound's end half a second early.
  const edge = (b: number): number => Math.round(b * buffer.sampleRate * DUCK_BLOCK_S);
  const out = new Float32Array(Math.ceil(buffer.length / (buffer.sampleRate * DUCK_BLOCK_S)));
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const channel = buffer.getChannelData(c);
    for (let b = 0; b < out.length; b++) {
      const from = edge(b);
      const to = Math.min(channel.length, edge(b + 1));
      let sum = 0;
      for (let i = from; i < to; i++) sum += channel[i]! * channel[i]!;
      if (to > from) out[b] = Math.max(out[b]!, sum / (to - from));
    }
  }
  return out;
}

/** The power of a story's speech per block. `gainOf` is each lane's fader. */
export function speechPower(
  clips: StorySegment[],
  powerOf: (clip: StorySegment) => Float32Array | undefined,
  gainOf: (lane: number) => number,
  durationS: number,
): Float32Array {
  const out = new Float32Array(Math.ceil(durationS / DUCK_BLOCK_S) + 1);
  const fades = computeFades(clips, (c) => c.duration_s ?? 0);
  for (const clip of clips) {
    const power = powerOf(clip);
    const gain = gainOf(clip.track_index) * 10 ** (clip.gain_db / 20);
    if (!power || gain === 0) continue;
    const start = Math.round(clip.start_s / DUCK_BLOCK_S);
    const trim = Math.round((clip.trim_start_s ?? 0) / DUCK_BLOCK_S);
    const length = Math.min(
      clip.duration_s == null ? Infinity : Math.round(clip.duration_s / DUCK_BLOCK_S),
      clip.sound?.loop_points ? Infinity : power.length - trim,
      out.length - start,
    );
    const fade = fades.get(clip.id);
    for (let b = 0; b < length; b++) {
      const at = b * DUCK_BLOCK_S;
      const left = (length - b) * DUCK_BLOCK_S;
      let level = gain;
      if (fade && at < fade.in) level *= Math.sin((at / fade.in) * (Math.PI / 2));
      if (fade && left < fade.out) level *= Math.sin((left / fade.out) * (Math.PI / 2));
      // Two lines at once add up in power, near enough.
      out[start + b]! += power[(trim + b) % power.length]! * level * level;
    }
  }
  return out;
}

/** The lowered track's gain in dB at the start of each block: 0 down to
 *  `-depth_db`. */
export function duckEnvelope(power: Float32Array, duck: TrackDuck): Float32Array {
  const n = power.length;
  const env = new Float32Array(n);
  if (duck.depth_db === 0) return env;
  const threshold = (10 ** (duck.threshold_db / 20)) ** 2;
  const hold = Math.round(duck.hold_ms / 1000 / DUCK_BLOCK_S);
  const look = Math.round(LOOKAHEAD_MS / 1000 / DUCK_BLOCK_S);
  const low = new Uint8Array(n);
  let last = -1;
  for (let b = 0; b < n; b++) {
    if (power[b]! <= threshold) continue;
    low[b] = 1;
    if (last >= 0 && b - last - 1 <= hold) low.fill(1, last + 1, b);
    last = b;
  }
  for (let b = n - 1, left = 0; b >= 0; b--) {
    if (low[b]) left = look + 1;
    if (left > 0) {
      low[b] = 1;
      left--;
    }
  }
  const down = (duck.depth_db * DUCK_BLOCK_S * 1000) / ATTACK_MS;
  const up = (duck.depth_db * DUCK_BLOCK_S * 1000) / RELEASE_MS;
  let g = 0;
  for (let b = 0; b < n; b++) {
    env[b] = g;
    g = low[b] ? Math.max(-duck.depth_db, g - down) : Math.min(0, g + up);
  }
  return env;
}

/** The points where an envelope bends, for drawing it. */
export function bends(env: Float32Array): { at_s: number; gain_db: number }[] {
  const out: { at_s: number; gain_db: number }[] = [];
  for (let b = 0; b < env.length; b++) {
    const before = env[b]! - (env[b - 1] ?? env[b]!);
    const after = (env[b + 1] ?? env[b]!) - env[b]!;
    if (b === 0 || b === env.length - 1 || Math.abs(before - after) > 1e-3) {
      out.push({ at_s: b * DUCK_BLOCK_S, gain_db: env[b]! });
    }
  }
  return out;
}

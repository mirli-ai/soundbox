/**
 * Lowering a story's tracks under its speech, as set per track in the studio.
 *
 * A track with `duck` set is turned down wherever a speech track is heard. The
 * app's `lib/duck.ts` does the same for playback and mirrors `carriesSpeech`.
 */

import { applyGainDb, type Audio } from "./audio/dsp.js";
import { applyDucking } from "./audio/duck.js";
import { sumLanes } from "./audiobook/export-mix.js";
import type { StorySegment, StoryTrack } from "./schemas.js";

/** The speaker of the clip a video's own sound is on. */
export const ORIGINAL_SOUND = "Original sound";

/** Whether other tracks are lowered under this one: as set, or because its
 *  clips are written lines, readings, recordings or a video's own sound. */
export function carriesSpeech(track: StoryTrack | undefined, clips: StorySegment[]): boolean {
  return track?.speech ?? clips.some((c) => Boolean(c.text.trim()) || Boolean(c.sound?.voice_id) || c.sound?.model === "recording" || c.speaker === ORIGINAL_SOUND);
}

/**
 * `lanes` are finished: devices run and faders applied. `dry` are the same
 * lanes as their clips play, and `segments` all of the story's: the speech is
 * measured before its track's devices, as the app does, so a reverb's tail
 * doesn't hold the music down. A track that is itself lowered is never what
 * another is lowered under. `skip` are lanes something else has lowered
 * already.
 */
export function duckLanes(
  lanes: Map<number, Audio>,
  dry: Map<number, Audio>,
  gainOf: (lane: number) => number,
  tracks: StoryTrack[],
  segments: StorySegment[],
  sampleRate: number,
  skip: (lane: number) => boolean = () => false,
): Map<number, Audio> {
  const byLane = new Map(tracks.map((t) => [t.track_index, t]));
  const lowered = [...lanes.keys()].filter((lane) => byLane.get(lane)?.duck && !skip(lane));
  if (lowered.length === 0) return lanes;
  const speech = new Map(
    [...dry]
      .filter(
        ([lane]) =>
          !byLane.get(lane)?.duck &&
          !skip(lane) &&
          carriesSpeech(byLane.get(lane), segments.filter((s) => s.track_index === lane)),
      )
      .map(([lane, audio]) => [lane, applyGainDb(audio, gainOf(lane))]),
  );
  if (speech.size === 0) return lanes;
  const key = sumLanes(speech);
  const out = new Map(lanes);
  for (const lane of lowered) {
    out.set(lane, applyDucking(lanes.get(lane)!, key, { ...byLane.get(lane)!.duck!, sampleRate }));
  }
  return out;
}

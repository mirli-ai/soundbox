/**
 * Cut or pad a render to an exact length, for a sound that fills a marked
 * stretch of a video.
 *
 * It starts on the sound rather than on the silence a model may put first, so
 * the hit lands where the stretch starts. What is too long is faded out, and
 * what is too short ends in silence.
 *
 * Pure DSP on samples in memory: no model, no files.
 */

import { type Audio, applyFades, frameCount, trimSilence } from "./dsp.js";

/** Long enough not to click where the sound is cut. */
const FADE_S = 0.05;

/** Exactly `seconds` of `audio`, from its first sound. */
export function exactLength(audio: Audio, sampleRate: number, seconds: number): Audio {
  const want = Math.round(seconds * sampleRate);
  const sound = trimSilence(audio, sampleRate);
  if (frameCount(sound) > want) {
    return applyFades(sound.map((ch) => ch.slice(0, want)), sampleRate, 0, Math.min(FADE_S, seconds / 4));
  }
  return sound.map((ch) => {
    const out = new Float32Array(want);
    out.set(ch);
    return out;
  });
}

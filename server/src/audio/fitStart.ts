/**
 * Fit a render to an exact length from its first sound (`fit: "start"`), for a
 * sound effect that fills a marked stretch of a video: the hit has to land
 * where the stretch starts.
 *
 * The numbers come from 64 renders of Stable Audio 3 Small SFX (a door slam, a
 * latch, glass, rain, an engine; 1 to 30 s). One-shots opened with up to 3 s
 * of noise, one with 5 s, typically 40 to 75 dB under the sound. Rain and engines mostly
 * started at once but went quiet up to a second before the end, whatever
 * length was asked for.
 *
 * Pure DSP on samples in memory: no model, no files.
 */

import { type Audio, applyFades, frameCount } from "./dsp.js";

/** Extra to render: a second for the quiet end, half a second for the lead. */
const SPARE_S = 1.5;
/** How far under the loudest moment still counts as the sound. Measured
 *  against the render, because models differ in level and in noise. At -36,
 *  four of 20 door slams started 1.1 to 3.4 s early, on faint noise. */
const START_DB = -30;
/** The level is read in blocks of this length... */
const BLOCK_S = 0.01;
/** ...and has to hold for this many, so a stray click is not the start. A 12 ms
 *  tick can touch three. */
const HOLD_BLOCKS = 4;
/** Kept before the start, so the attack is whole. */
const PRE_S = 0.005;
/** Long enough not to click where the sound is cut. */
const FADE_S = 0.05;

/** How long to render to have `seconds` left after the cut. */
export function fitRenderSeconds(seconds: number, maxSeconds: number): number {
  return Math.max(seconds, Math.min(maxSeconds, seconds + SPARE_S));
}

/** The frame the sound starts on: the first that holds, or for a sound made
 *  only of short ticks and drips, the first of them. */
export function soundStart(audio: Audio, sampleRate: number): number {
  const hop = Math.max(1, Math.round(BLOCK_S * sampleRate));
  const levels: number[] = [];
  for (let from = 0; from < frameCount(audio); from += hop) {
    let loudest = 0;
    for (const ch of audio) {
      const block = ch.subarray(from, from + hop);
      loudest = Math.max(loudest, Math.sqrt(block.reduce((sum, v) => sum + v * v, 0) / block.length));
    }
    levels.push(loudest);
  }
  const peak = levels.reduce((a, b) => Math.max(a, b), 0);
  if (peak === 0) return 0;
  const floor = peak * 10 ** (START_DB / 20);
  let held = 0;
  let block = levels.findIndex((level) => level >= floor);
  for (let i = 0; i < levels.length; i++) {
    held = levels[i]! >= floor ? held + 1 : 0;
    if (held === HOLD_BLOCKS) {
      block = i - HOLD_BLOCKS + 1;
      break;
    }
  }
  return Math.max(0, block * hop - Math.round(PRE_S * sampleRate));
}

export interface Fitted {
  /** Exactly the length asked for. */
  audio: Audio;
  /** The part of it the model made, without the silence added after it. */
  sound: Audio;
}

/** Exactly `seconds` of `audio`, from its first sound. The end of the sound is
 *  faded whether it was cut there or ran out. */
export function fitStart(audio: Audio, sampleRate: number, seconds: number): Fitted {
  const want = Math.round(seconds * sampleRate);
  const start = soundStart(audio, sampleRate);
  const kept = audio.map((ch) => ch.slice(start, start + want));
  const sound = applyFades(kept, sampleRate, 0, Math.min(FADE_S, frameCount(kept) / sampleRate / 4));
  return {
    sound,
    audio: sound.map((ch) => {
      const out = new Float32Array(want);
      out.set(ch);
      return out;
    }),
  };
}

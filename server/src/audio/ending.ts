/**
 * Fit a render to an exact length with its ending at the end.
 *
 * A music model writes an ending, but not where it was asked to. Measured on
 * ACE-Step 1.5 turbo and Stable Audio 3 small, 8 to 45 second requests: the
 * music stopped anywhere from the last moment to 6.6 s early. Cutting a take
 * to length therefore leaves a gap, or loses the ending.
 *
 * So the take is rendered longer than asked, its real end is found, and the
 * surplus comes off the *front*. A prompt that names a tempo loses whole beats,
 * so the first beat stays on the start.
 *
 * Pure DSP on samples in memory: no model, no files.
 */

import { type Audio, frameCount } from "./dsp.js";

const BLOCK_S = 0.05;
/** The music has ended once it is this far under its usual level. ACE-Step
 *  leaves noise about 40 dB down after its ending, which is not the ending. */
const ENDED_DB = 28;
/** Kept past that point, faded, for the last of the decay. */
const TAIL_S = 0.3;

/** How long to render to get `seconds` with an ending, as far as `maxSeconds`
 *  allows. */
export function endingRenderSeconds(seconds: number, maxSeconds: number): number {
  const spare = Math.min(7, Math.max(2, seconds * 0.25));
  return Math.max(seconds, Math.min(maxSeconds, Math.round((seconds + spare) * 10) / 10));
}

/** The tempo a prompt names, or null. */
export function promptTempo(prompt: string): number | null {
  const bpm = Number(/(\d{2,3}(?:\.\d+)?)\s*bpm\b/i.exec(prompt)?.[1]);
  return bpm >= 40 && bpm <= 240 ? bpm : null;
}

/** Exactly `seconds` of `audio`, ending where the music does. */
export function fitEnding(audio: Audio, sampleRate: number, seconds: number, bpm: number | null = null): Audio {
  const want = Math.round(seconds * sampleRate);
  const block = Math.round(BLOCK_S * sampleRate);
  const levels: number[] = [];
  for (let at = 0; at < frameCount(audio); at += block) {
    let power = 0;
    for (const channel of audio) {
      const part = channel.subarray(at, at + block);
      let sum = 0;
      for (const v of part) sum += v * v;
      power = Math.max(power, sum / part.length);
    }
    levels.push(10 * Math.log10(power + 1e-12));
  }
  const body = [...levels].sort((a, b) => a - b)[Math.floor(levels.length / 2)] ?? -120;
  const last = levels.findLastIndex((db) => db > Math.max(-60, body - ENDED_DB));
  // Less of it in a very short fit, which would otherwise be mostly decay.
  const tail = Math.min(TAIL_S, seconds / 4);
  const end = Math.min(frameCount(audio), (last + 1) * block + Math.round(tail * sampleRate));

  let cut = Math.max(0, end - want);
  if (cut > 0 && bpm) {
    const beat = (60 / bpm) * sampleRate;
    const onBeat = Math.round(Math.ceil(cut / beat - 1e-6) * beat);
    // Shorter than a beat or two, the cut beat would take the sound with it.
    if (end - onBeat >= want / 2) cut = onBeat;
  }
  const stop = Math.min(want, end - cut);
  // Still playing at the last moment of the take: it never got to an ending.
  const unfinished = last >= levels.length - 2;
  const fadeOut = Math.min(stop, Math.round((unfinished ? Math.max(tail, Math.min(1.5, seconds * 0.1)) : tail) * sampleRate));
  const fadeIn = cut > 0 ? Math.min(stop, Math.round(0.01 * sampleRate)) : 0;
  return audio.map((channel) => {
    const out = new Float32Array(want);
    out.set(channel.subarray(cut, cut + stop));
    for (let i = 0; i < fadeIn; i++) out[i]! *= i / fadeIn;
    for (let i = 0; i < fadeOut; i++) out[stop - 1 - i]! *= Math.sin((i / fadeOut) * (Math.PI / 2));
    return out;
  });
}

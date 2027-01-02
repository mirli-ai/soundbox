/**
 * Fit a render to an exact length with its ending at the end.
 *
 * A music model writes an ending, but not where it was asked to. Measured on
 * ACE-Step 1.5 turbo and Stable Audio 3 small, 8 to 45 second requests: the
 * music stopped anywhere from the last moment to 6.6 s early. Cutting a take
 * to length therefore leaves a gap, or loses the ending.
 *
 * So the take is rendered longer than asked, its real end is found, and the
 * surplus comes off the *front*. When the prompt names a tempo it loses whole
 * beats, as long as the ending still lands within a fraction of a second.
 *
 * Pure DSP on samples in memory: no model, no files.
 */

import { type Audio, frameCount } from "./dsp.js";

const BLOCK_S = 0.05;
/** The music has ended once it is this far under its usual level. ACE-Step
 *  leaves noise about 40 dB down after its ending, which is not the ending. */
const ENDED_DB = 28;
/** The same for the shortest fits: half a second of a dying chord is hardly
 *  heard, so they end on the chord. */
const SHORT_ENDED_DB = 12;
/** Kept past that point, faded, for the last of the decay. */
const TAIL_S = 0.3;
/** Quiet for this long and then not: that's something new. */
const NEW_START_S = 0.8;
/** Rendered on top of what was asked: the earliest stop measured, and a bit.
 *  It was as early in short takes as in long ones. */
const SPARE_S = 7;
/** A front this much louder than what stays is the sound itself, such as one
 *  hit over a noise floor. */
const FRONT_DB = 20;

/** What is further than this under the take's loud parts is not its music. */
const NOISE_DB = 30;

/** How long to render to get `seconds` with an ending, as far as `maxSeconds`
 *  allows. */
export function endingRenderSeconds(seconds: number, maxSeconds: number): number {
  return Math.max(seconds, Math.min(maxSeconds, Math.round((seconds + SPARE_S) * 10) / 10));
}

const NUMBER = String.raw`\d{2,3}(?:\.\d+)?`;
/** "120 BPM", "120-bpm", "BPM: 120", as in app/src/lib/marker-tempo.ts. */
const TEMPO = new RegExp(String.raw`(${NUMBER})[\s-]*bpm\b|\bbpm\s*[:=]?\s*(${NUMBER})(?![\d.]*\d)`, "i");

/** The tempo a prompt names, or null. */
export function promptTempo(prompt: string): number | null {
  const named = TEMPO.exec(prompt);
  const bpm = Number(named?.[1] ?? named?.[2]);
  return bpm >= 40 && bpm <= 240 ? bpm : null;
}

/** How loud each block is, in dB: the louder channel. */
function blockLevels(audio: Audio, block: number): number[] {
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
  return levels;
}
/** The value `part` of the way up, from 0 to 1. */
const rank = (of: number[], part: number): number => [...of].sort((a, b) => a - b)[Math.floor(of.length * part)] ?? -120;
/** How loud the music usually is. In a short take most can be what follows it. */
const usualLevel = (levels: number[]): number => {
  const loud = rank(levels, 0.95);
  return rank(levels.filter((db) => db > loud - NOISE_DB), 0.5);
};

/** Exactly `seconds` of `audio`, ending where the music does. */
export function fitEnding(audio: Audio, sampleRate: number, seconds: number, bpm: number | null = null): Audio {
  const want = Math.round(seconds * sampleRate);
  const block = Math.round(BLOCK_S * sampleRate);
  const levels = blockLevels(audio, block);
  const body = usualLevel(levels);
  const ended = SHORT_ENDED_DB + (ENDED_DB - SHORT_ENDED_DB) * Math.min(1, seconds / 3);
  const heard = (db: number): boolean => db > Math.max(-60, body - ended);
  let last = levels.findLastIndex(heard);
  // After its ending a model may start on something new. That isn't wanted, as
  // long as what came before is long enough.
  for (let at = last, gap = 0; at >= Math.max(1, want / block); at--) {
    if (heard(levels[at]!)) {
      if (gap * BLOCK_S >= NEW_START_S) last = at;
      gap = 0;
    } else {
      gap++;
    }
  }
  // Less of it in a very short fit, which would otherwise be mostly decay.
  const tail = Math.min(TAIL_S, seconds / 4);
  const end = Math.min(frameCount(audio), (last + 1) * block + Math.round(tail * sampleRate));

  let cut = Math.max(0, end - want);
  if (cut > 0 && bpm) {
    const beat = (60 / bpm) * sampleRate;
    const later = Math.round(Math.ceil(cut / beat - 1e-6) * beat);
    const earlier = Math.round(Math.floor(cut / beat) * beat);
    // A little silence at the end, or a little of the decay gone. Any more, as
    // at a slow tempo, and the ending matters more than the beat.
    if (later - cut <= tail * sampleRate) cut = later;
    else if (cut - earlier <= (tail * sampleRate * 2) / 3) cut = earlier;
  }
  if (cut > 0) {
    const db = (from: number, to: number): number => {
      const part = levels.slice(Math.floor(from / block), Math.max(Math.floor(from / block) + 1, Math.round(to / block)));
      return 10 * Math.log10(part.reduce((sum, v) => sum + 10 ** (v / 10), 0) / Math.max(1, part.length) + 1e-12);
    };
    if (db(0, cut) - db(cut, Math.min(end, cut + want)) > FRONT_DB) cut = 0;
  }
  const stop = Math.min(want, end - cut);
  // Still playing at the last moment of the take: it never got to an ending.
  const unfinished = last >= levels.length - 2;
  const decay = tail - Math.max(0, end - cut - want) / sampleRate;
  const fadeS = unfinished || decay <= 0 ? Math.max(tail, Math.min(1.5, seconds * 0.1)) : decay;
  const fadeOut = Math.min(stop, Math.round(fadeS * sampleRate));
  const fadeIn = cut > 0 ? Math.min(stop, Math.round(0.01 * sampleRate)) : 0;
  return audio.map((channel) => {
    const out = new Float32Array(want);
    out.set(channel.subarray(cut, cut + stop));
    for (let i = 0; i < fadeIn; i++) out[i]! *= i / fadeIn;
    for (let i = 0; i < fadeOut; i++) out[stop - 1 - i]! *= Math.sin((i / fadeOut) * (Math.PI / 2));
    return out;
  });
}

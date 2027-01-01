/**
 * Video dubbing, the pure parts: cutting a timed transcript into lines,
 * picking the stretch of speech to clone, fitting each take into its slot and
 * mixing the result. No files, no models; tested in test/dub.test.ts.
 */

import * as dsp from "../audio/dsp.js";

export interface TimedWord {
  word: string;
  start_s: number;
  end_s: number;
}

export interface SourceLine {
  text: string;
  start_s: number;
  end_s: number;
}

/** A pause this long inside a sentence starts a new line. */
const PAUSE_S = 0.6;
/** A sentence longer than this is split at a comma when it has one. */
const LONG_LINE_S = 9;
/** Words that end in a full stop without ending a sentence. */
const ABBREVIATIONS = new Set(["mr.", "mrs.", "ms.", "dr.", "st.", "vs.", "etc.", "e.g.", "i.e.", "no.", "jr.", "sr."]);

const letters = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}]/gu, "");

/**
 * Give every written word of `text` a time. The aligner drops punctuation and
 * may split a written word ("forty-two") in two, so its words are matched to
 * the text by their letters, not by position in the list.
 */
export function timeText(text: string, timed: readonly TimedWord[]): TimedWord[] {
  const out: TimedWord[] = [];
  let at = 0;
  for (const token of text.split(/\s+/).filter(Boolean)) {
    const want = letters(token);
    const previous = out[out.length - 1];
    if (!want) {
      // A dash on its own belongs to the word before it.
      if (previous) previous.word += ` ${token}`;
      continue;
    }
    if (at >= timed.length) {
      const end = previous?.end_s ?? 0;
      out.push({ word: token, start_s: end, end_s: end });
      continue;
    }
    const first = timed[at]!;
    let got = letters(first.word);
    let last = first;
    at += 1;
    while (got.length < want.length && at < timed.length && want.startsWith(got + letters(timed[at]!.word))) {
      last = timed[at]!;
      got += letters(last.word);
      at += 1;
    }
    out.push({ word: token, start_s: first.start_s, end_s: Math.max(first.start_s, last.end_s) });
  }
  return out;
}

/** Cut timed words into lines: at sentence ends, long pauses, and a comma in a long sentence. */
export function splitLines(words: readonly TimedWord[]): SourceLine[] {
  const groups: TimedWord[][] = [];
  let current: TimedWord[] = [];
  words.forEach((w, i) => {
    current.push(w);
    const next = words[i + 1];
    const ends = /[.!?…]["'”’)]*$/.test(w.word) && !ABBREVIATIONS.has(w.word.toLowerCase());
    if (!next || ends || next.start_s - w.end_s >= PAUSE_S) {
      groups.push(current);
      current = [];
    }
  });
  return groups.flatMap(splitLong).map((g) => ({
    text: g.map((w) => w.word).join(" "),
    start_s: g[0]!.start_s,
    end_s: g[g.length - 1]!.end_s,
  }));
}

function splitLong(group: TimedWord[]): TimedWord[][] {
  const start = group[0]!.start_s;
  const end = group[group.length - 1]!.end_s;
  if (end - start <= LONG_LINE_S) return [group];
  const middle = (start + end) / 2;
  let best = -1;
  group.forEach((w, i) => {
    if (i === group.length - 1 || !/[,;:]$/.test(w.word)) return;
    if (best < 0 || Math.abs(w.end_s - middle) < Math.abs(group[best]!.end_s - middle)) best = i;
  });
  if (best < 0) return [group];
  return [...splitLong(group.slice(0, best + 1)), ...splitLong(group.slice(best + 1))];
}

/** Longest clip worth cloning from, seconds. */
const REFERENCE_MAX_S = 12;

/** The stretch of consecutive lines with the most speech in it, up to 12 s. */
export function referenceSpan(lines: readonly SourceLine[]): { start_s: number; end_s: number } | null {
  let best: { start_s: number; end_s: number; speech: number } | null = null;
  for (let i = 0; i < lines.length; i++) {
    let speech = 0;
    for (let j = i; j < lines.length; j++) {
      const span = lines[j]!.end_s - lines[i]!.start_s;
      speech += lines[j]!.end_s - lines[j]!.start_s;
      if (span > REFERENCE_MAX_S && j > i) break;
      if (!best || speech > best.speech) {
        best = {
          start_s: lines[i]!.start_s,
          end_s: Math.min(lines[j]!.end_s, lines[i]!.start_s + REFERENCE_MAX_S),
          speech,
        };
      }
    }
  }
  return best && best.end_s > best.start_s ? { start_s: best.start_s, end_s: best.end_s } : null;
}

/** The most a take is sped up to fit its slot. Chosen by us; not yet set by ear. */
export const MAX_SPEED = 1.2;
/** Silence kept between one line and the next. */
const BREATH_S = 0.08;

export interface Placement {
  id: string;
  start_s: number;
  end_s: number;
  /** 1 is as spoken. */
  speed: number;
  /** Does not fit: it runs into the next line's place, or past the end. */
  long: boolean;
}

/**
 * Where each take goes. A take starts where the original line did, and is
 * sped up by at most MAX_SPEED to end before the next one. If that is not
 * enough, the next line waits for it, so two lines never talk over each other,
 * and the line is marked.
 */
export function placeTakes(
  lines: readonly { id: string; start_s: number; take_s: number | null }[],
  durationS: number,
): Placement[] {
  const out: Placement[] = [];
  let free = 0;
  lines.forEach((line, i) => {
    if (line.take_s === null || line.take_s <= 0) return;
    const start = Math.max(line.start_s, free);
    const next = lines[i + 1];
    const slot = (next ? Math.max(next.start_s - BREATH_S, start) : durationS) - start;
    const needed = slot > 0 ? line.take_s / slot : Infinity;
    const speed = Math.min(MAX_SPEED, Math.max(1, needed));
    const end = Math.min(durationS, start + line.take_s / speed);
    out.push({ id: line.id, start_s: start, end_s: Math.max(start, end), speed, long: needed > MAX_SPEED + 1e-6 });
    free = end + BREATH_S;
  });
  return out;
}

/** `seconds` of audio from `start`, padded or cut to exactly that length. */
export function slice(audio: dsp.Audio, sampleRate: number, startS: number, seconds: number): dsp.Audio {
  const from = Math.round(startS * sampleRate);
  const n = Math.max(0, Math.round(seconds * sampleRate));
  return audio.map((ch) => {
    const out = new Float32Array(n);
    out.set(ch.subarray(from, from + n));
    return out;
  });
}

const FADE_S = 0.008;

/** The background with every take laid over it, exactly as long as the background. */
export function mixDub(
  background: dsp.Audio,
  sampleRate: number,
  takes: readonly { audio: dsp.Audio; sampleRate: number; at: Placement }[],
): dsp.Audio {
  const frames = dsp.frameCount(background);
  const clips = takes.map(({ audio, sampleRate: rate, at }) => {
    const sped = at.speed > 1.001 ? dsp.timeStretch(audio, at.speed) : audio;
    const same = rate === sampleRate ? sped : dsp.resampleAudio(sped, rate, sampleRate);
    const room = Math.max(0, Math.round((at.end_s - at.start_s) * sampleRate));
    const cut = same.map((ch) => ch.slice(0, room));
    const fade = Math.min(Math.round(FADE_S * sampleRate), Math.floor((cut[0]?.length ?? 0) / 2));
    for (const ch of cut) {
      for (let i = 0; i < fade; i++) {
        ch[i]! *= i / fade;
        ch[ch.length - 1 - i]! *= i / fade;
      }
    }
    return { audio: cut, startS: at.start_s };
  });
  const mixed = dsp.mixTimeline([{ audio: background, startS: 0 }, ...clips], sampleRate, { clipOutput: false });
  return dsp.limitTruePeak(mixed.map((ch) => ch.slice(0, frames)));
}

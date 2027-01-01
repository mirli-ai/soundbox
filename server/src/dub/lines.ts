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

/** Costs of leaving a word unmatched, and of pairing two that are spelled differently. */
const SKIP = 0.9;
const MISMATCH = 1;
/** Most words on one side that can make up one on the other. */
const JOIN_MAX = 4;
/** Longest a word the aligner left out is taken to last, seconds. */
const MISSING_WORD_S = 0.5;

/**
 * Give every written word of `text` a time. The aligner drops punctuation, may
 * split a written word ("forty-two") in two or join two, and can leave one
 * out, so the two lists are matched as a whole by their letters. A word with
 * no match is put in the gap between its neighbours, and moves no other word.
 */
export function timeText(text: string, timed: readonly TimedWord[]): TimedWord[] {
  const tokens: { word: string; want: string }[] = [];
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const want = letters(word);
    const previous = tokens[tokens.length - 1];
    if (want) tokens.push({ word, want });
    // A dash on its own belongs to the word before it.
    else if (previous) previous.word += ` ${word}`;
  }
  const heard = timed.map((t) => letters(t.word));
  const n = tokens.length;
  const m = timed.length;

  // cost[i][j]: the cheapest way to pair the words from i on with the times from j on.
  const cost = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));
  const step: [number, number][][] = Array.from({ length: n + 1 }, () => []);
  for (let i = n; i >= 0; i--) {
    for (let j = m; j >= 0; j--) {
      if (i === n && j === m) continue;
      let best = Infinity;
      const take = (di: number, dj: number, price: number) => {
        const total = price + cost[i + di]![j + dj]!;
        if (total < best - 1e-9) {
          best = total;
          step[i]![j] = [di, dj];
        }
      };
      if (i < n && j < m) {
        take(1, 1, tokens[i]!.want === heard[j] ? 0 : MISMATCH);
        let joined = heard[j]!;
        for (let k = 2; k <= JOIN_MAX && j + k <= m && joined.length < tokens[i]!.want.length; k++) {
          joined += heard[j + k - 1]!;
          if (joined === tokens[i]!.want) take(1, k, 0);
        }
        joined = tokens[i]!.want;
        for (let k = 2; k <= JOIN_MAX && i + k <= n && joined.length < heard[j]!.length; k++) {
          joined += tokens[i + k - 1]!.want;
          if (joined === heard[j]) take(k, 1, 0);
        }
      }
      if (i < n) take(1, 0, SKIP);
      if (j < m) take(0, 1, SKIP);
      cost[i]![j] = best;
    }
  }

  const spans: ({ start_s: number; end_s: number } | null)[] = [];
  for (let i = 0, j = 0; i < n || j < m; ) {
    const [di, dj] = step[i]![j]!;
    if (di && !dj) spans.push(null);
    else if (di) {
      const start = timed[j]!.start_s;
      const end = Math.max(start, timed[j + dj - 1]!.end_s);
      // Words the aligner joined share its time by their length.
      const total = tokens.slice(i, i + di).reduce((sum, t) => sum + t.want.length, 0);
      let at = start;
      for (let k = i; k < i + di; k++) {
        const to = k === i + di - 1 ? end : at + ((end - start) * tokens[k]!.want.length) / total;
        spans.push({ start_s: at, end_s: to });
        at = to;
      }
    }
    i += di;
    j += dj;
  }

  for (let i = 0; i < n; i++) {
    if (spans[i]) continue;
    let to = i;
    while (to < n && !spans[to]) to++;
    const before = spans[i - 1]?.end_s;
    const after = spans[to]?.start_s;
    const from = before ?? after ?? 0;
    const gap = Math.max(0, (after ?? from) - from);
    const each = Math.min(MISSING_WORD_S, gap / (to - i));
    // The first words of a sentence belong by what follows them, not before the pause.
    const late = i > 0 && after !== undefined && endsSentence(tokens[i - 1]!.word);
    let at = late ? after - each * (to - i) : from;
    for (; i < to; i++) {
      spans[i] = { start_s: at, end_s: at + each };
      at += each;
    }
  }
  return tokens.map((t, i) => ({ word: t.word, ...spans[i]! }));
}

const endsSentence = (word: string) => /[.!?…]["'”’)]*$/.test(word) && !ABBREVIATIONS.has(word.toLowerCase());

/** Cut timed words into lines: at sentence ends, long pauses, and a comma in a long sentence. */
export function splitLines(words: readonly TimedWord[]): SourceLine[] {
  const groups: TimedWord[][] = [];
  let current: TimedWord[] = [];
  words.forEach((w, i) => {
    current.push(w);
    const next = words[i + 1];
    if (!next || endsSentence(w.word) || next.start_s - w.end_s >= PAUSE_S) {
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
    const start = Math.min(durationS, Math.max(line.start_s, free));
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
/** Half a decibel under the -1 dBTP target: encoding to AAC raises peaks a little. */
const MIX_PEAK_DB = dsp.TRUE_PEAK_CEILING_DB - 0.5;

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
  return dsp.limitTruePeak(mixed.map((ch) => ch.slice(0, frames)), MIX_PEAK_DB);
}

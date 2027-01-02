/**
 * Video dubbing, the pure parts: cutting a timed transcript into lines,
 * picking the stretch of speech to clone, fitting each take into its slot and
 * mixing the result. No files, no models; tested in test/dub.test.ts and
 * test/dubText.test.ts.
 */

import * as dsp from "../audio/dsp.js";
import { language } from "./languages.js";
import { CLOSERS, endsSentence } from "./text.js";

export interface TimedWord {
  word: string;
  start_s: number;
  end_s: number;
  /** What the transcript has between this word and the next: a space, or nothing. */
  after?: string;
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
/** Where a long sentence can be split. */
const COMMA = new RegExp(`[,;:，、；：،؛][${CLOSERS}\\s]*$`, "u");

/**
 * A word as it is matched: no case, punctuation or accents. Other marks stay,
 * since they are the vowels of Hindi and the like. The aligner leaves 々 out.
 */
const letters = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f\u20e3\ufe00-\ufe0f々]/g, "")
    .normalize("NFC")
    .replace(/[^\p{L}\p{N}\p{M}]/gu, "");

/** Costs of leaving a word unmatched, and of pairing two that are spelled differently. */
const SKIP = 0.9;
const MISMATCH = 1;
/** Most words on one side that can make up one on the other. */
const JOIN_MAX = 4;
/** Longest a word the aligner left out is taken to last, seconds. */
const MISSING_WORD_S = 0.5;
/** The same for one character of Chinese or Japanese. */
const MISSING_CHARACTER_S = 0.25;

/** A Chinese or Japanese character. */
const CHARACTER = "(?=[\\p{L}\\p{N}])[\\p{scx=Hani}\\p{scx=Hira}\\p{scx=Kana}\\p{scx=Hang}]";
const OTHER = `(?:(?!${CHARACTER})[\\p{L}\\p{N}\\p{M}])+`;
/** Unspaced text in pieces: a character, a whole foreign word or number ("Node.js", "3.5"), or a mark. */
const UNSPACED_PIECE = new RegExp(
  `${CHARACTER}\\p{M}*|${OTHER}(?:(?:[.'’&@_/+-]|(?<=\\p{N})[,:．](?=\\p{N}))${OTHER})*|\\S`,
  "gu",
);
/** Punctuation that belongs to the word after it. */
const OPENING = /^[\p{Ps}\p{Pi}\p{Sc}¿¡]/u;

interface Token {
  /** Where it is in the text, with its punctuation. */
  from: number;
  to: number;
  want: string;
}

/** The written words of `text`, or its characters when it has no spaces. */
function tokenise(text: string, unspaced: boolean): Token[] {
  const tokens: Token[] = [];
  /** Where punctuation waiting for its word begins. */
  let opened: number | null = null;
  for (const { 0: piece, index } of text.matchAll(unspaced ? UNSPACED_PIECE : /\S+/g)) {
    const to = index + piece.length;
    const want = letters(piece);
    const previous = tokens.at(-1);
    if (want) {
      tokens.push({ from: opened ?? index, to, want });
      opened = null;
    } else if (previous && opened === null && !OPENING.test(piece)) previous.to = to;
    else opened ??= index;
  }
  if (opened !== null && tokens.length) tokens.at(-1)!.to = text.length;
  return tokens;
}

/** `span` shared out by length. */
function share(span: { start_s: number; end_s: number }, parts: readonly string[]) {
  const total = parts.reduce((sum, p) => sum + p.length, 0);
  let at = span.start_s;
  return parts.map((p, i) => {
    const start_s = at;
    at = i === parts.length - 1 ? span.end_s : at + ((span.end_s - span.start_s) * p.length) / total;
    return { start_s, end_s: at };
  });
}

/**
 * Give every written word of `text` a time. The aligner drops punctuation, may
 * split a written word ("forty-two") in two or join two, and can leave one
 * out, so the two lists are matched as a whole by their letters. A word with
 * no match is put in the gap between its neighbours, and moves no other word.
 * Chinese and Japanese are matched by character: the aligner times a run of
 * kana as one, and its characters share that time.
 */
export function timeText(text: string, timed: readonly TimedWord[], code = "en"): TimedWord[] {
  const unspaced = Boolean(language(code)?.unspaced);
  const clean = text.replace(/[ \t\r\n]+/g, " ").trim();
  const tokens = tokenise(clean, unspaced);
  const wordAt = (i: number) => clean.slice(tokens[i]!.from, tokens[i]!.to);
  const times = unspaced
    ? timed.flatMap((t) => {
        const parts = tokenise(t.word, true).map((p) => p.want);
        return share(t, parts).map((span, i) => ({ ...span, heard: parts[i]! }));
      })
    : timed.map((t) => ({ start_s: t.start_s, end_s: t.end_s, heard: letters(t.word) }));
  const heard = times.map((t) => t.heard);
  const n = tokens.length;
  const m = times.length;

  // cost[i, j]: the cheapest way to pair the words from i on with the times from j on.
  // step[i, j]: how many of each it takes first, as words * 8 + times.
  const row = m + 1;
  const cost = new Float64Array((n + 1) * row);
  const step = new Uint8Array((n + 1) * row);
  for (let i = n; i >= 0; i--) {
    for (let j = m; j >= 0; j--) {
      if (i === n && j === m) continue;
      let best = Infinity;
      const take = (di: number, dj: number, price: number) => {
        const total = price + cost[(i + di) * row + j + dj]!;
        if (total < best - 1e-9) {
          best = total;
          step[i * row + j] = di * 8 + dj;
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
      cost[i * row + j] = best;
    }
  }

  const spans: ({ start_s: number; end_s: number } | null)[] = [];
  for (let i = 0, j = 0; i < n || j < m; ) {
    const di = step[i * row + j]! >> 3;
    const dj = step[i * row + j]! & 7;
    if (di && !dj) spans.push(null);
    else if (di) {
      const start_s = times[j]!.start_s;
      const end_s = Math.max(start_s, times[j + dj - 1]!.end_s);
      // Words the aligner joined share its time by their length.
      spans.push(...share({ start_s, end_s }, tokens.slice(i, i + di).map((t) => t.want)));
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
    const each = Math.min(unspaced ? MISSING_CHARACTER_S : MISSING_WORD_S, gap / (to - i));
    // The first words of a sentence belong by what follows them, not before the pause.
    const late = i > 0 && after !== undefined && endsSentence(wordAt(i - 1), code);
    let at = late ? after - each * (to - i) : from;
    for (; i < to; i++) {
      spans[i] = { start_s: at, end_s: at + each };
      at += each;
    }
  }
  return tokens.map((t, i) => ({ word: wordAt(i), ...spans[i]!, after: clean.slice(t.to, tokens[i + 1]?.from) }));
}

/** Cut timed words into lines: at sentence ends, long pauses, and a comma in a long sentence. */
export function splitLines(words: readonly TimedWord[], code = "en"): SourceLine[] {
  const space = language(code)?.unspaced ? "" : " ";
  const groups: TimedWord[][] = [];
  let current: TimedWord[] = [];
  words.forEach((w, i) => {
    current.push(w);
    const next = words[i + 1];
    if (!next || endsSentence(w.word, code) || next.start_s - w.end_s >= PAUSE_S) {
      groups.push(current);
      current = [];
    }
  });
  return groups.flatMap(splitLong).map((g) => ({
    text: g.map((w, i) => w.word + (i < g.length - 1 ? (w.after ?? space) : "")).join(""),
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
    if (i === group.length - 1 || !COMMA.test(w.word)) return;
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
export const MIX_PEAK_DB = dsp.TRUE_PEAK_CEILING_DB - 0.5;

/** A take as it is heard in the dub: at its speed, no longer than its place, and faded at both ends. */
export function fitTake(audio: dsp.Audio, from: number, at: Placement, sampleRate: number): dsp.Audio {
  const sped = at.speed > 1.001 ? dsp.timeStretch(audio, at.speed) : audio;
  const same = from === sampleRate ? sped : dsp.resampleAudio(sped, from, sampleRate);
  const cut = same.map((ch) => ch.slice(0, Math.max(0, Math.round((at.end_s - at.start_s) * sampleRate))));
  const fade = Math.min(Math.round(FADE_S * sampleRate), Math.floor(dsp.frameCount(cut) / 2));
  for (const ch of cut) {
    for (let i = 0; i < fade; i++) {
      ch[i]! *= i / fade;
      ch[ch.length - 1 - i]! *= i / fade;
    }
  }
  return cut;
}

/** Add what falls inside `into`, which starts at `intoFrame` of the whole, of a clip that starts at `clipFrame`. */
export function addClip(into: dsp.Audio, intoFrame: number, clip: dsp.Audio, clipFrame: number): void {
  const offset = clipFrame - intoFrame;
  const end = Math.min(dsp.frameCount(into), offset + dsp.frameCount(clip));
  into.forEach((ch, c) => {
    const from = clip[Math.min(c, clip.length - 1)]!;
    for (let i = Math.max(0, offset); i < end; i++) ch[i]! += from[i - offset]!;
  });
}

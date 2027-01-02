/**
 * When each word of a read is said.
 *
 * The aligner has to be given what the voice said, "five dollars", and a
 * caller wants what was written, "$5". So the two are matched up: words that
 * are the same take their own times, and a run that differs shares the time of
 * what was said in its place.
 */

import { maskTags, parseTags, stripTags } from "./tags.js";

/** A word of the text as written, punctuation included, and when it is said. */
export interface WordTime {
  word: string;
  start_s: number;
  end_s: number;
}

/** One stretch of a read that came from one run of the model. */
export interface SpokenPartTime {
  /** What the model was given. */
  text: string;
  start_s: number;
  end_s: number;
}

/** The model card says "up to 5 minutes", but audio.cpp 0.9.5 refuses 119 s
 *  ("token count exceeds max_source_positions"), and takes 115. */
export const ALIGN_MAX_S = 115;

/** https://huggingface.co/Qwen/Qwen3-ForcedAligner-0.6B, "Supported Languages". */
const ALIGN_LANGUAGES: Record<string, string> = {
  zh: "Chinese", en: "English", yue: "Cantonese", fr: "French", de: "German", it: "Italian",
  ja: "Japanese", ko: "Korean", pt: "Portuguese", ru: "Russian", es: "Spanish",
};

/** The three-letter codes ElevenLabs takes too. */
const ISO_639_3: Record<string, string> = {
  zho: "zh", cmn: "zh", eng: "en", fra: "fr", deu: "de", ita: "it", jpn: "ja", kor: "ko", por: "pt", rus: "ru", spa: "es",
};

/** The aligner's name for a language written as "en", "eng", "en-GB", "English" or "zh_CN", or null. */
export function alignLanguage(language: string | null | undefined): string | null {
  const key = language?.trim().toLowerCase() ?? "";
  const byName = Object.values(ALIGN_LANGUAGES).find((n) => n.toLowerCase() === key);
  if (byName) return byName;
  const first = key.split(/[-_]/)[0]!;
  const code = ISO_639_3[first] ?? first;
  return Object.hasOwn(ALIGN_LANGUAGES, code) ? ALIGN_LANGUAGES[code]! : null;
}

/** Written without spaces: each character is its own word, as the aligner has it. */
const UNSPACED = "\\p{Script=Han}\\p{Script=Hiragana}\\p{Script=Katakana}ー";
const WORD = new RegExp(`[${UNSPACED}][^\\s\\p{L}\\p{N}]*|[^\\s${UNSPACED}]+`, "gu");
const LEADING = /^[^\p{L}\p{N}\s]+$/u;

const bare = (word: string): string => word.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}\p{M}]/gu, "");

/** Words of a text, each with the punctuation around it. */
export function writtenWords(text: string): string[] {
  const out: string[] = [];
  let before = "";
  const plain = stripTags(text);
  for (const { 0: token, index } of plain.matchAll(WORD)) {
    // An opening quote before a character that stands alone goes with it. A
    // mark with spaces round it, such as a dash, goes with the word before.
    if (LEADING.test(token) && !/[&%+=@#$€£¥°]/.test(token)) {
      if (out.length) out[out.length - 1] += ` ${token}`;
      else before += /\s/.test(plain[index + token.length] ?? "") ? `${token} ` : token;
      continue;
    }
    out.push(before + token);
    before = "";
  }
  return out;
}

interface Unit {
  key: string;
  start_s: number;
  end_s: number;
}

/** A run of kana comes back as one unit, so it is cut into its characters. */
function units(said: WordTime[]): Unit[] {
  const unspaced = new RegExp(`[${UNSPACED}]`, "u");
  return said.flatMap((w) => {
    const key = bare(w.word);
    if (!key) return [];
    const chars = unspaced.test(key) ? [...key] : [key];
    const each = (w.end_s - w.start_s) / chars.length;
    return chars.map((c, i) => ({ key: c, start_s: w.start_s + each * i, end_s: w.start_s + each * (i + 1) }));
  });
}

/** Above this many cells there is no match: two minutes of speech is far below. */
const MAX_CELLS = 25_000_000;

/** Pairs of places where the two lists agree, in order, or null for lists too
 *  long to compare. */
function matches(a: string[], b: string[]): [number, number][] | null {
  const out: [number, number][] = [];
  let lo = 0;
  let aEnd = a.length;
  let bEnd = b.length;
  while (lo < aEnd && lo < bEnd && a[lo] === b[lo]) out.push([lo, lo++]);
  const tail: [number, number][] = [];
  while (aEnd > lo && bEnd > lo && a[aEnd - 1] === b[bEnd - 1]) tail.push([--aEnd, --bEnd]);
  const n = aEnd - lo;
  const m = bEnd - lo;
  if (n * m > MAX_CELLS) return null;
  if (n && m) {
    const width = m + 1;
    const best = new Uint16Array((n + 1) * width);
    for (let i = n - 1; i >= 0; i--) {
      for (let j = m - 1; j >= 0; j--) {
        best[i * width + j] = a[lo + i] === b[lo + j]
          ? best[(i + 1) * width + j + 1]! + 1
          : Math.max(best[(i + 1) * width + j]!, best[i * width + j + 1]!);
      }
    }
    for (let i = 0, j = 0; i < n && j < m; ) {
      if (a[lo + i] === b[lo + j]) out.push([lo + i++, lo + j++]);
      else if (best[(i + 1) * width + j]! >= best[i * width + j + 1]!) i++;
      else j++;
    }
  }
  return [...out, ...tail.reverse()];
}

const round = (s: number): number => Math.round(s * 1000) / 1000;

/** The words of a text, a list for each stretch between pauses. */
function stretches(text: string): string[][] {
  const out: string[][] = [];
  let stretch = "";
  for (const piece of [...parseTags(text), null]) {
    if (piece?.kind === "text") stretch += piece.text;
    else if (piece?.kind === "tag") stretch += " ";
    else {
      const words = writtenWords(stretch);
      if (words.length) out.push(words);
      stretch = "";
    }
  }
  return out;
}

/**
 * Put the times of what was said on the words as they were written. `said`
 * has a list for each part of the read. Each is matched to its own stretch of
 * the text, so a word is never given a time across a pause. Null when they
 * can't be matched.
 */
export function timeWritten(text: string, said: WordTime[][]): WordTime[] | null {
  const written = stretches(text);
  if (written.length !== said.length) return timeStretch(written.flat(), said.flat());
  const out: WordTime[] = [];
  for (const [i, words] of written.entries()) {
    const timed = timeStretch(words, said[i]!);
    if (!timed) return null;
    out.push(...timed);
  }
  return out;
}

function timeStretch(words: string[], said: WordTime[]): WordTime[] | null {
  const heard = units(said);
  if (!words.length || !heard.length) return null;
  const pairs = matches(words.map(bare), heard.map((u) => u.key));
  if (!pairs) return null;
  const out: WordTime[] = [];
  let at = heard[0]!.start_s;
  /** When something was said before the first word it could belong to. */
  let early: number | null = null;
  const put = (word: string, start: number, end: number) => {
    const start_s = Math.max(at, early ?? start);
    early = null;
    at = Math.max(start_s, end);
    out.push({ word, start_s: round(start_s), end_s: round(at) });
  };
  /** Written words with no match, in the time of whatever was said there. */
  const share = (from: number, to: number, first: number, last: number) => {
    if (from === to) {
      // "$5 million" is "five million dollars": the word before takes the rest.
      if (first === last) return;
      const before = out.at(-1);
      if (!before) early = heard[first]!.start_s;
      else before.end_s = round((at = Math.max(at, heard[last - 1]!.end_s)));
      return;
    }
    const start = first < last ? heard[first]!.start_s : at;
    const end = first < last ? heard[last - 1]!.end_s : at;
    const sizes = words.slice(from, to).map((w) => bare(w).length || 1);
    const total = sizes.reduce((s, n) => s + n, 0);
    let t = start;
    sizes.forEach((size, i) => {
      const next = t + ((end - start) * size) / total;
      put(words[from + i]!, t, next);
      t = next;
    });
  };
  let w = 0;
  let h = 0;
  for (const [i, j] of pairs) {
    share(w, i, h, j);
    put(words[i]!, heard[j]!.start_s, heard[j]!.end_s);
    w = i + 1;
    h = j + 1;
  }
  share(w, words.length, h, heard.length);
  return out;
}

/** When each character of a text is said, tags and spaces included. */
export function characterTimes(text: string, words: WordTime[]): { character: string; start_s: number; end_s: number }[] {
  const masked = maskTags(text);
  const times = new Array<[number, number] | undefined>(text.length);
  let at = 0;
  for (const w of words) {
    // A dash or an emoji beside the word is in the time between two words.
    const letters = w.word.replace(/^(?:[^\p{L}\p{N}\s]+\s)+(?=.*[\p{L}\p{N}])/u, "").split(" ")[0]!;
    const each = (w.end_s - w.start_s) / (letters.length || 1);
    for (let k = 0; k < letters.length; k++) {
      const found = masked.indexOf(letters[k]!, at);
      if (found < 0) break;
      times[found] = [w.start_s + each * k, w.start_s + each * (k + 1)];
      at = found + 1;
    }
  }
  // What is between two words takes the time between them.
  let before = 0;
  for (let i = 0; i < times.length; i++) {
    if (times[i]) {
      before = times[i]![1];
      continue;
    }
    let to = i;
    while (to < times.length && !times[to]) to++;
    const after = to < times.length ? times[to]![0] : before;
    const each = Math.max(0, after - before) / (to - i);
    for (let k = i; k < to; k++) times[k] = [before + each * (k - i), before + each * (k - i + 1)];
    i = to - 1;
  }
  const out: { character: string; start_s: number; end_s: number }[] = [];
  let i = 0;
  for (const character of text) {
    out.push({ character, start_s: round(times[i]![0]), end_s: round(times[i + character.length - 1]![1]) });
    i += character.length;
  }
  return out;
}

/**
 * Time a read. Each part is aligned on its own: given the whole of it, the
 * aligner puts words in the pauses between. Null when a part is too long or
 * could not be aligned.
 */
export async function timeWords(
  text: string,
  parts: SpokenPartTime[],
  align: (part: SpokenPartTime, text: string) => Promise<WordTime[] | null>,
): Promise<WordTime[] | null> {
  const said: WordTime[][] = [];
  for (const part of parts) {
    const words = stripTags(part.text).trim();
    if (!/[\p{L}\p{N}]/u.test(words)) continue;
    const length = part.end_s - part.start_s;
    if (length > ALIGN_MAX_S) return null;
    const timed = await align(part, words);
    if (!timed?.length) return null;
    said.push(timed.map((w) => ({
      word: w.word,
      start_s: part.start_s + Math.min(length, Math.max(0, w.start_s)),
      end_s: part.start_s + Math.min(length, Math.max(0, w.end_s)),
    })));
  }
  return timeWritten(text, said);
}

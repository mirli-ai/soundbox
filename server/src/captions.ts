/**
 * Writing SRT and VTT captions: breaking text into readable cues, wrapping
 * them to two lines, and the two file formats. Audiobook exports
 * (`audiobook/timings.ts`) and studio stories (`story-captions.ts`) share it.
 * Dubs name their language, and get its own line length and line breaks.
 */

import { language } from "./dub/languages.js";
import { endsSentence } from "./dub/text.js";

export interface Cue {
  start_s: number;
  end_s: number;
  text: string;
}

export const CAPTION_FORMATS = ["srt", "vtt"] as const;
export type CaptionFormat = (typeof CAPTION_FORMATS)[number];

/** Longest caption line, the usual broadcast limit of about 42 characters. */
const LINE = 42;
/** Longest cue: two lines. */
export const CUE_CHARS = LINE * 2;

export const roundMs = (v: number): number => Math.round(v * 1000) / 1000;

/* --------------------------------------------------------------- layout */

/** Scripts whose characters take two columns, and are written without spaces. */
const WIDE = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\u3000-\u303f\uff01-\uff60]/u;

/** Text length in caption columns: a wide character counts as two. */
function columns(text: string): number {
  if (!WIDE.test(text)) return text.length;
  let n = 0;
  for (const ch of text) n += WIDE.test(ch) ? 2 : ch.length;
  return n;
}

/**
 * Split text into cue-sized pieces, each timed by its share of `start`-`end`
 * in proportion to its length. TTS reads at a steady rate, so that lands
 * close to the spoken words. Times are not rounded and text is not wrapped.
 */
export function timePieces(line: Cue, maxChars = CUE_CHARS): Cue[] {
  return timeParts(line, splitText(line.text, maxChars), columns);
}

function timeParts(line: Cue, parts: string[], size: (text: string) => number): Cue[] {
  const total = parts.reduce((n, p) => n + size(p), 0) || 1;
  let at = line.start_s;
  return parts.map((text) => {
    const start_s = at;
    at += ((line.end_s - line.start_s) * size(text)) / total;
    return { start_s, end_s: at, text };
  });
}

/**
 * Split each line into cues of at most two lines of text. With a language, the
 * lines are as long as that language's are and break where its words do.
 */
export function cues(lines: Cue[], how: number | { language: string } = CUE_CHARS): Cue[] {
  const split =
    typeof how === "number"
      ? (line: Cue) => timePieces(line, how).map((c) => ({ ...c, text: wrapCue(c.text) }))
      : languageSplitter(how.language);
  return lines.flatMap((line) =>
    split(line).map((c) => ({ start_s: roundMs(c.start_s), end_s: roundMs(c.end_s), text: c.text })),
  );
}

/**
 * Break text into pieces of at most `max` columns at sentence, then word,
 * ends. A run with no spaces that is longer than that (Chinese, Japanese, a
 * URL) is broken inside, after punctuation where there is some.
 */
export function splitText(text: string, max: number): string[] {
  const words = oneLine(text).split(" ").filter(Boolean);
  const out: string[] = [];
  let cur = "";
  for (const w of words) {
    if (cur && columns(cur) + 1 + columns(w) > max) {
      out.push(cur);
      cur = "";
    }
    if (columns(w) > max) {
      const pieces = chop(w, max);
      cur = pieces.pop() ?? "";
      out.push(...pieces);
      continue;
    }
    cur = cur ? `${cur} ${w}` : w;
    // End a cue at a sentence end once it has some length.
    if (/[.!?]["')\]]?$/.test(w) && columns(cur) > max / 2) {
      out.push(cur);
      cur = "";
    }
  }
  if (cur) out.push(cur);
  return out;
}

/** Collapse line breaks, tabs and control characters. A blank line inside a
 *  cue would end it in both formats. */
export function oneLine(text: string): string {
  return text.replace(/[\s\p{Cc}]+/gu, " ").trim();
}

/** Cut an unspaced run into pieces of at most `max` columns. */
function chop(run: string, max: number): string[] {
  const out: string[] = [];
  let cur = "";
  let width = 0;
  /** Where in `cur` the last punctuation past the halfway mark ends. */
  let stop = 0;
  for (const ch of run) {
    const w = columns(ch);
    if (cur && width + w > max) {
      const at = stop || cur.length;
      out.push(cur.slice(0, at));
      cur = cur.slice(at);
      width = columns(cur);
      stop = 0;
    }
    cur += ch;
    width += w;
    if (width > max / 2 && /[。！？、，；：.!?,;:/]/.test(ch)) stop = cur.length;
  }
  if (cur) out.push(cur);
  return out;
}

/** Break a cue's text over two lines when it is too long for one. */
export function wrapCue(text: string, width = LINE): string {
  if (columns(text) <= width) return text;
  if (!WIDE.test(text)) {
    const mid = text.lastIndexOf(" ", Math.min(width, Math.ceil(text.length / 2) + 6));
    return mid > 0 ? `${text.slice(0, mid)}\n${text.slice(mid + 1)}` : text;
  }
  const spaced = breakAtSpace(text, width);
  if (spaced) return spaced;
  const [head = "", ...rest] = chop(text, Math.min(width, Math.ceil(columns(text) / 2) + 6));
  return `${head.trim()}\n${rest.join("").trim()}`;
}

/**
 * Two rows broken at a space, for Korean and for text that mixes in a few wide
 * characters. The most even break where both rows fit. When none does, the
 * last one that fits the first row, unless a word is so long that the text is
 * really unspaced (Japanese with one space in it): then null.
 */
function breakAtSpace(text: string, width: number): string | null {
  const breaks = [...text.matchAll(/ /g)].map(({ index }) => {
    const head = text.slice(0, index);
    const rest = text.slice(index + 1);
    return { text: `${head}\n${rest}`, head: columns(head), rest: columns(rest) };
  });
  const fitting = breaks.filter((b) => b.head <= width && b.rest <= width);
  if (fitting.length > 0) {
    return fitting.reduce((a, b) => (Math.max(b.head, b.rest) < Math.max(a.head, a.rest) ? b : a)).text;
  }
  if (text.split(" ").some((word) => columns(word) > width / 2)) return null;
  return breaks.filter((b) => b.head <= width).at(-1)?.text ?? null;
}

/* ---------------------------------------------------- layout by language */

/**
 * Columns in a line, from Netflix's Timed Text guides; the others have 42. A
 * full-width character is two columns: Chinese and Korean get 16 of them,
 * Japanese 13. Lao, Khmer and Burmese have no guide, and borrow Thai's.
 */
const LANGUAGE_LINE: Record<string, number> = { zh: 32, yue: 32, ko: 32, ja: 26, th: 35, lo: 35, km: 35, my: 35 };

const NO_WIDTH = /[\p{Mn}\p{Me}\p{Cf}]/u;
const HALF_WIDTH = /[\uff61-\uffdc]/;
/** Full width in Chinese and Japanese fonts, and narrow in others. */
const WIDE_THERE = /[ー“”‘’…—·]/;

/** What can't begin a row: closing punctuation, marks, small kana and repeat signs, a Burmese final. */
const NO_START =
  /^(?:[\s\u200b\p{M}\p{Pe}\p{Pf}.,!?:;%…·・‧~～\-–—/。．、，！？：；％｡､･‰°℃ー々〻ゝゞヽヾぁぃぅぇぉっゃゅょゎゕゖァィゥェォッャュョヮヵヶㇰ-ㇿｧ-ｰๆฯໆຯ។៕៖ៗ៘៙៚၊။।॥،؛؟۔]|[က-အ][\u1039\u103a])/u;
/** What can't end one: opening punctuation, Thai and Lao vowels written before their consonant, a stacking sign. */
const NO_END = /[\p{Ps}\p{Pi}\p{Sc}¿¡เ-ไເ-ໄ\u1039\u17d2]$/u;

/** Digits, and the characters numbers are written with. */
const NUMERAL = "\\p{Nd}〇零一二三四五六七八九十百千万萬亿億兆两点만억조천백십";
const IN_NUMBER = new RegExp(`[${NUMERAL}]\\s*$`, "u");
const NUMBER_ON = new RegExp(`^[${NUMERAL}]`, "u");
const NUMBER_MARK = /[.,:/+\-–−．，：$€£¥₩฿]$/;

const PUNCTUATION_END = /[\p{P}\s]$/u;
const SAID = /[\p{L}\p{N}]/u;

/** Whether no row may break between two neighbouring pieces of text. */
function sticks(before: string, next: string, spaced: boolean): boolean {
  if (IN_NUMBER.test(before) && NUMBER_ON.test(next)) return true;
  if (NUMBER_MARK.test(before) && /^\p{Nd}/u.test(next)) return true;
  // Between spaces, a quote with its word is fine on either end of a row: only
  // one on its own (French "mot !") has to stay with what it belongs to.
  if (spaced && SAID.test(next)) return NO_END.test(before.trimEnd()) && !SAID.test(before);
  return (spaced && !NO_END.test(next.trimEnd())) || NO_START.test(next) || NO_END.test(before.trimEnd());
}

/** Cuts lines into cues, wrapped, for one language. */
function languageSplitter(code: string): (line: Cue) => Cue[] {
  const { unspaced = false, rtl = false } = language(code) ?? {};
  const row = LANGUAGE_LINE[code] ?? LINE;
  const wideQuotes = ["zh", "yue", "ja"].includes(code);
  const words = new Intl.Segmenter(code, { granularity: "word" });
  const graphemes = new Intl.Segmenter(code, { granularity: "grapheme" });

  const width = (text: string): number => {
    let n = 0;
    for (const ch of text) {
      if (NO_WIDTH.test(ch)) continue;
      const wide = (WIDE.test(ch) && !HALF_WIDTH.test(ch)) || (wideQuotes && WIDE_THERE.test(ch));
      n += wide ? 2 : ch.length;
    }
    return n;
  };
  const fits = (text: string) => width(text.trim()) <= row;

  /** Join the pieces no row may break between. */
  const join = (pieces: string[], spaced: boolean): string[] => {
    const out: string[] = [];
    let before = "";
    /** Inside straight quotes, where the next one closes. */
    let quoted = false;
    for (const piece of pieces) {
      const quote = quoted && (before.endsWith('"') || piece.startsWith('"'));
      // "Dr." stays with the name, and "3." with "Mai".
      const title = spaced && /\.\s*$/.test(before) && !endsSentence(before.trim(), code);
      if (out.length && (quote || title || sticks(before, piece, spaced))) out[out.length - 1] += piece;
      else out.push(piece);
      if (piece.split('"').length % 2 === 0) quoted = !quoted;
      before = piece;
    }
    return out;
  };

  /** The pieces a row can break between, each with the space after it. */
  const atoms = (text: string): string[] => {
    const pieces = unspaced ? [...words.segment(text)].map((s) => s.segment) : (text.match(/[^ ]+ */g) ?? []);
    return join(pieces, !unspaced).flatMap((atom) =>
      // A web address, say. It is cut, but not inside a character.
      fits(atom) ? [atom] : join([...graphemes.segment(atom)].map((s) => s.segment), false),
    );
  };

  /** A comma or the like, or a space where words have none between them. */
  const endsPhrase = (atom: string) => PUNCTUATION_END.test(unspaced ? atom : atom.trimEnd());

  /** One row, or the most even two; null when it takes more. */
  const rows = (list: string[]): string[] | null => {
    const whole = list.join("").trim();
    if (fits(whole)) return [whole];
    let best: { rows: string[]; cost: number } | null = null;
    for (let i = 1; i < list.length; i++) {
      const two = [list.slice(0, i).join("").trim(), list.slice(i).join("").trim()];
      if (!two.every(fits)) continue;
      // Without spaces, a break at a comma or a phrase's end reads better than an even one.
      const good = unspaced && endsPhrase(list[i - 1]!) ? row / 4 : 0;
      const cost = Math.max(width(two[0]!), width(two[1]!)) - good;
      if (!best || cost < best.cost) best = { rows: two, cost };
    }
    return best?.rows ?? null;
  };

  /** Players take a row's direction from its first letter, so one that starts with a Latin name needs telling. */
  const direct = (text: string): string => {
    const first = /[\p{L}\u200e\u200f]/u.exec(text)?.[0];
    return rtl && first && !/[\p{Script=Arabic}\p{Script=Hebrew}\u200f]/u.test(first) ? `\u200f${text}` : text;
  };

  return (line) => {
    // No-break and full-width spaces were put there on purpose.
    const text = line.text.replace(/(?:(?![\u00a0\u202f\u3000])[\s\p{Cc}])+/gu, " ").trim();
    const out: string[][] = [];
    let cur: string[] = [];
    for (const atom of atoms(text)) {
      if (cur.length && !rows([...cur, atom])) {
        // Cut after the last phrase that ends past the halfway mark, if one does.
        const phrase = cur.findLastIndex((a, i) => endsPhrase(a) && !fits(cur.slice(0, i + 1).join("")));
        const at = phrase < 0 ? cur.length : phrase + 1;
        out.push(cur.slice(0, at));
        cur = cur.slice(at);
      }
      cur.push(atom);
      // End a cue at a sentence end once it has some length.
      if (endsSentence(atom.trim(), code) && !fits(cur.join(""))) {
        out.push(cur);
        cur = [];
      }
    }
    if (cur.length) out.push(cur);
    const wrapped = out.map((list) => (rows(list) ?? [list.join("").trim()]).map(direct).join("\n"));
    return timeParts(line, wrapped, width);
  };
}

/* -------------------------------------------------------------- formats */

function stamp(s: number, sep: "," | "."): string {
  const ms = Math.max(0, Math.round(s * 1000));
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  const sec = Math.floor((ms % 60_000) / 1000);
  const pad = (n: number, w = 2) => String(n).padStart(w, "0");
  return `${pad(h)}:${pad(m)}:${pad(sec)}${sep}${pad(ms % 1000, 3)}`;
}

/** SRT has no escapes. Only the timing arrow can break a parser. */
export function toSrt(list: Cue[]): string {
  return list
    .map(
      (c, i) =>
        `${i + 1}\n${stamp(c.start_s, ",")} --> ${stamp(c.end_s, ",")}\n${c.text.replaceAll("-->", "->")}\n`,
    )
    .join("\n");
}

/** WebVTT cue text is markup, so `&`, `<` and `>` are escaped. */
export function toVtt(list: Cue[]): string {
  const escape = (text: string) =>
    text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  return `WEBVTT\n\n${list.map((c) => `${stamp(c.start_s, ".")} --> ${stamp(c.end_s, ".")}\n${escape(c.text)}\n`).join("\n")}`;
}

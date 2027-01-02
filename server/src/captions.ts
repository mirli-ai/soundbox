/**
 * Writing SRT and VTT captions: breaking text into readable cues, wrapping
 * them to two lines, and the two file formats. Audiobook exports
 * (`audiobook/timings.ts`) and studio stories (`story-captions.ts`) share it.
 */

import { parseTags, stripTags } from "./speech/tags.js";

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
  const parts = splitText(line.text, maxChars);
  const total = parts.reduce((n, p) => n + columns(p), 0) || 1;
  let at = line.start_s;
  return parts.map((text) => {
    const start_s = at;
    at += ((line.end_s - line.start_s) * columns(text)) / total;
    return { start_s, end_s: at, text };
  });
}

/** A line as written, cut at its pause tags: each stretch of words has its
 *  share of the time that is not a pause. */
export function aroundPauses(line: Cue): Cue[] {
  const stretches = [{ raw: "", before_s: 0 }];
  let paused_s = 0;
  for (const piece of parseTags(line.text)) {
    const last = stretches.at(-1)!;
    if (piece.kind !== "pause") last.raw += piece.kind === "text" ? piece.text : piece.raw;
    else {
      paused_s += piece.seconds;
      // The pause stays in front, so its own full stop goes with it.
      if (stripTags(last.raw).trim()) stretches.push({ raw: piece.raw, before_s: piece.seconds });
      else last.before_s += piece.seconds;
    }
  }
  const length = line.end_s - line.start_s;
  // Audio shorter than its pauses was made before they were written.
  const paused = length > paused_s;
  const spoken_s = paused ? length - paused_s : length;
  const said = stretches.map((s) => ({ text: oneLine(stripTags(s.raw)), before_s: paused ? s.before_s : 0 }));
  const total = said.reduce((n, s) => n + columns(s.text), 0) || 1;
  let at = line.start_s;
  return said.flatMap(({ text, before_s }) => {
    const start_s = at + before_s;
    at = start_s + (spoken_s * columns(text)) / total;
    return text ? [{ start_s, end_s: at, text }] : [];
  });
}

/** Split each line into cues of at most two lines of text. */
export function cues(lines: Cue[], maxChars = CUE_CHARS): Cue[] {
  return lines.flatMap((line) =>
    timePieces(line, maxChars).map((c) => ({
      start_s: roundMs(c.start_s),
      end_s: roundMs(c.end_s),
      text: wrapCue(c.text),
    })),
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

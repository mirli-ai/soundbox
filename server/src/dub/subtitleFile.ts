/** Reads SRT and WebVTT files into the lines of a dub. */

import { language } from "./languages.js";
import type { SourceLine } from "./lines.js";
import { endsSentence } from "./text.js";

const TIME = /(?:(\d+):)?(\d{1,2}):(\d{1,2})[,.](\d{1,3})/;
const ARROW = new RegExp(`^\\s*${TIME.source}\\s*-->\\s*${TIME.source}`);

const seconds = (h: string | undefined, m: string, s: string, ms: string) =>
  Number(h ?? 0) * 3600 + Number(m) * 60 + Number(s) + Number(ms.padEnd(3, "0")) / 1000;

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", nbsp: " ", lrm: "\u200e", rlm: "\u200f", quot: '"', "#39": "'" };

/** The rows of a cue, as words to say: no markup, sound descriptions, songs or speaker labels. */
function spokenRows(rows: string[]): string[] {
  return rows
    .join("\n")
    .replace(/\{\\[^}]*\}/g, "")
    .replace(/<\/?[a-z\d][^>]*>/gi, "")
    .replace(/&(amp|lt|gt|nbsp|lrm|rlm|quot|#39);/g, (_, name: string) => ENTITIES[name]!)
    // These can open on one row and close on the next.
    .replace(/[[［【][^[［【\]］】]*[\]］】]/g, " ")
    // Round brackets are also ordinary punctuation, except where a row begins.
    .replace(/^([-–—‐]?\s*)[(（][^)）]*[)）]/gm, "$1")
    .split("\n")
    .filter((row) => !/[♪♫♬]/u.test(row) && /[\p{L}\p{N}]/u.test(row))
    .map((row) =>
      row
        .replace(/\s+/g, " ")
        .trim()
        .replace(/^([-–—‐]\s*)?\p{Lu}[\p{Lu}\p{N} .'’-]{1,24}:\s+/u, "$1"),
    );
}

const DASH = /^[-–—‐]\s*/;

/** The cues of an SRT or WebVTT file, in order. Rows are joined with a line break. */
export function parseSubtitles(text: string): SourceLine[] {
  const rows = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").split("\n");
  const out: SourceLine[] = [];
  for (let i = 0; i < rows.length; i++) {
    const at = ARROW.exec(rows[i]!);
    if (!at) continue;
    const start_s = seconds(at[1], at[2]!, at[3]!, at[4]!);
    const end_s = seconds(at[5], at[6]!, at[7]!, at[8]!);
    const body: string[] = [];
    while (i + 1 < rows.length && rows[i + 1]!.trim() && !ARROW.test(rows[i + 1]!)) body.push(rows[++i]!);
    // With no blank line between cues, the last row is the next one's number.
    if (ARROW.test(rows[i + 1] ?? "") && /^\s*\d+\s*$/.test(body.at(-1) ?? "")) body.pop();
    const said = spokenRows(body);
    if (!(end_s > start_s) || !said.length) continue;

    // Two people in one cue each begin a row with a dash, and share its time.
    const turns: string[] = [];
    for (const row of said) {
      if (DASH.test(row) || !turns.length) turns.push(row.replace(DASH, ""));
      else turns[turns.length - 1] += `\n${row}`;
    }
    const total = turns.reduce((n, t) => n + t.length, 0);
    let from = start_s;
    for (const turn of turns) {
      const to = from + ((end_s - start_s) * turn.length) / total;
      out.push({ start_s: from, end_s: to, text: turn });
      from = to;
    }
  }
  return out.sort((a, b) => a.start_s - b.start_s);
}

/** A cue this soon after the last can be the rest of its sentence. */
const SAME_BREATH_S = 0.5;
/** Longest line made of more than one cue. */
const JOINED_S = 12;

/**
 * Cues into lines to translate and speak. A sentence that runs over several is
 * one line, from where the first starts to where the last ends: half a sentence
 * can't be translated, and read on its own it sounds finished.
 */
export function joinSentences(cues: readonly SourceLine[], code: string): SourceLine[] {
  const space = language(code)?.unspaced ? "" : " ";
  const out: SourceLine[] = [];
  for (const cue of cues) {
    const text = cue.text.split("\n").join(space);
    const last = out.at(-1);
    if (
      last &&
      !endsSentence(last.text.split(" ").at(-1)!, code) &&
      cue.start_s - last.end_s <= SAME_BREATH_S &&
      cue.start_s >= last.end_s - 0.05 &&
      cue.end_s - last.start_s <= JOINED_S
    ) {
      last.text = `${last.text}${space}${text}`.replace(/(?:\.{3}|…) ?(?:\.{3}|…) ?/g, " ");
      last.end_s = cue.end_s;
    } else out.push({ start_s: cue.start_s, end_s: cue.end_s, text });
  }
  return out;
}

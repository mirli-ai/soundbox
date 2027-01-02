/** Performance tags in the editors. The list and the reader are the server's. */

import {
  parseTags, passedAsTyped, pauseSeconds, SOUND_TAGS, STYLE_TAGS, stripTags, type PerformanceTag,
} from "../../../server/src/speech/tags";

export { pauseSeconds, SOUND_TAGS, STYLE_TAGS, stripTags, type PerformanceTag };

/** The pauses the menu offers, in seconds. Any length can be typed. */
export const PAUSES = [0.5, 1, 2] as const;

/** `text` with "[tag]" in place of the selection, spaced from the words. */
export function insertTag(text: string, start: number, end: number, tag: string): { text: string; caret: number } {
  const before = text.slice(0, start);
  const after = text.slice(end);
  const put = `${before && !/\s$/.test(before) ? " " : ""}[${tag}]${/^\s/.test(after) ? "" : " "}`;
  return { text: before + put + after, caret: before.length + put.length };
}

/** The tags in a line its model cannot perform. Empty when the model is not
 *  known, or is an older server's that does not say. */
export function unsupportedTags(text: string, supported: readonly string[] | undefined, family?: string): PerformanceTag[] {
  if (!supported || !text.includes("[") && !text.includes("<")) return [];
  const out = new Set<PerformanceTag>();
  for (const p of parseTags(text)) {
    if (p.kind === "tag" && p.tag !== "normal" && !supported.includes(p.tag) && !passedAsTyped(p.raw, family)) out.add(p.tag);
  }
  return [...out];
}

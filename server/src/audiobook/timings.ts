/**
 * Paragraph timings for read-along and captions.
 *
 * A chapter's paragraphs sit on its story timeline at `start_s` for
 * `duration_s`, and the mixdown keeps timeline second t at file second t
 * (`MirliService.mixStory`). Mastering may then move the content to fit the
 * head room tone (`MasterResult.shiftS`), and a single-file export puts each
 * chapter after the ones before it. So a paragraph's time in the delivered
 * file is `start_s + shift + chapter offset`, and that is all this does.
 */

import { roundMs } from "../captions.js";
import { stripTags } from "../speech/tags.js";
import type { ParagraphTiming } from "./types.js";

/** The fields of a paragraph (core's `Paragraph`) that timing needs. */
export interface TimedParagraph {
  id: string;
  kind?: string | null;
  text: string;
  start_s: number;
  duration_s?: number | null;
  sound_id?: string | null;
  muted?: boolean | number | null;
  character_id: string | null;
}

/** Timings of every audible spoken paragraph, in file seconds, in order. */
export function paragraphTimings(paragraphs: TimedParagraph[], offsetS = 0, fileDurationS?: number): ParagraphTiming[] {
  const out = paragraphs
    .filter((p) => p.kind !== "pause" && !p.muted && p.sound_id && (p.duration_s ?? 0) > 0 && stripTags(p.text).trim())
    .map((p) => ({
      segment_id: p.id,
      start_s: roundMs(Math.max(0, p.start_s + offsetS)),
      end_s: roundMs(Math.max(0, p.start_s + (p.duration_s ?? 0) + offsetS)),
      text: stripTags(p.text).trim(),
      character_id: p.character_id,
    }))
    .sort((a, b) => a.start_s - b.start_s);
  if (fileDurationS !== undefined) {
    for (const t of out) t.end_s = Math.min(t.end_s, roundMs(fileDurationS));
  }
  return out;
}

/* ------------------------------------------------------------ read-along */

export interface ReadAlongChapter {
  chapter_id: string;
  title: string;
  /** File inside the export this chapter is in. */
  file: string;
  /** Where the chapter starts inside `file` (non-zero in single-file exports). */
  start_s: number;
  duration_s: number;
  paragraphs: ParagraphTiming[];
}

export interface ReadAlong {
  version: 1;
  book_id: string;
  title: string;
  chapters: ReadAlongChapter[];
}

export function readAlong(bookId: string, title: string, chapters: ReadAlongChapter[]): ReadAlong {
  return { version: 1, book_id: bookId, title, chapters };
}

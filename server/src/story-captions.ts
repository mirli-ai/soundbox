/**
 * Captions for a studio story: its spoken lines as SRT or VTT, in the time of
 * the story's mixdown.
 *
 * The clips come from `MirliService.planMix`, so the captions leave out
 * exactly what the mix leaves out: muted clips, muted lanes and lanes that are
 * not soloed. The mix starts at timeline zero, so a clip's place on the
 * timeline is its place in the file.
 *
 * There are no word timings to go by. A line's cues share its take's length in
 * proportion to their text, and a trim keeps the cues that fall in the part
 * that still plays.
 */

import {
  CUE_CHARS,
  type CaptionFormat,
  type Cue,
  oneLine,
  roundMs,
  timePieces,
  toSrt,
  toVtt,
  wrapCue,
} from "./captions.js";
import { ModelError } from "./errors.js";
import type { StorySegment } from "./schemas.js";
import type { MirliService } from "./service.js";

/** What captions need of a clip. */
export type CaptionClip = Pick<
  StorySegment,
  "text" | "speaker" | "voice_id" | "kind" | "track_index" | "start_s" | "duration_s" | "trim_start_s"
> & {
  sound?: { duration_s: number; prompt: string; model: string; parent_id?: string | null } | null;
};

/** Clips placed end to end differ by rounding, not by more than this. */
const TOUCHING_S = 0.02;
/** Overlap on one lane up to this long is a crossfade, not two people talking. */
const CROSSFADE_S = 0.5;
/** Less of a trimmed cue than this is not worth showing. */
const MIN_VISIBLE_S = 0.3;

interface SpokenLine {
  /** What plays, on the timeline. */
  start_s: number;
  end_s: number;
  /** Where the whole take would sit if nothing were trimmed off it. */
  take: { start_s: number; end_s: number };
  text: string;
  speaker: string;
  lane: number;
}

/** Seconds of the clip's sound that play, as the mix reads it. */
function playedS(clip: CaptionClip): number {
  const rest = (clip.sound?.duration_s ?? 0) - (clip.trim_start_s ?? 0);
  return Math.min(clip.duration_s ?? rest, rest);
}

/**
 * The spoken lines among `clips`, in time order. A library sound on the
 * timeline has a name but no text, so having text is what makes a clip speech.
 */
function spokenLines(clips: CaptionClip[]): SpokenLine[] {
  const audible = clips.filter((c) => c.kind !== "pause" && c.sound && playedS(c) > 0);
  const lines = audible
    .filter((c) => oneLine(c.text))
    .map((c): SpokenLine => {
      const takeStart = c.start_s - (c.trim_start_s ?? 0);
      const line: SpokenLine = {
        start_s: c.start_s,
        end_s: c.start_s + playedS(c),
        take: { start_s: takeStart, end_s: takeStart + c.sound!.duration_s },
        text: oneLine(c.text),
        speaker: oneLine(c.speaker ?? ""),
        lane: c.track_index,
      };
      // Splitting a clip leaves all its words on the first half. While the
      // other half still follows it, the line runs to the end of both.
      let next = splitTail(c, line, audible);
      while (next) {
        line.take.end_s = next.start_s + next.sound!.duration_s;
        line.end_s = next.start_s + playedS(next);
        next = splitTail(next, line, audible);
      }
      return line;
    })
    .sort((a, b) => a.start_s - b.start_s || a.lane - b.lane);

  for (const [i, line] of lines.entries()) {
    const next = lines.slice(i + 1).find((l) => l.lane === line.lane);
    if (!next || next.start_s <= line.start_s || next.end_s <= line.end_s) continue;
    const overlap = line.end_s - next.start_s;
    if (overlap > 0 && overlap <= CROSSFADE_S) line.end_s = next.start_s;
  }
  return lines;
}

/** The other half of a split clip, if it still plays straight on from it. */
function splitTail(clip: CaptionClip, line: SpokenLine, clips: CaptionClip[]): CaptionClip | undefined {
  const cut = clip.sound!;
  // A head trimmed short of the cut has a gap in its words.
  if (!cut.parent_id || Math.abs(line.take.end_s - line.end_s) > TOUCHING_S) return undefined;
  return clips.find(
    (c) =>
      c !== clip &&
      !c.text.trim() &&
      c.track_index === clip.track_index &&
      (c.speaker ?? null) === (clip.speaker ?? null) &&
      (c.voice_id ?? null) === (clip.voice_id ?? null) &&
      (c.trim_start_s ?? 0) <= TOUCHING_S &&
      c.start_s > clip.start_s &&
      Math.abs(c.start_s - line.end_s) <= TOUCHING_S &&
      Boolean(c.sound!.parent_id) &&
      c.sound!.model === cut.model &&
      c.sound!.prompt === cut.prompt,
  );
}

/** A line's cues, cut to the part of the take that plays. */
function lineCues(line: SpokenLine, maxChars: number): Cue[] {
  const pieces = timePieces({ ...line.take, text: line.text }, maxChars).map((p) => {
    const start_s = Math.max(p.start_s, line.start_s);
    const end_s = Math.min(p.end_s, line.end_s);
    const visible = end_s - start_s;
    return { cue: { start_s, end_s, text: p.text }, visible, share: visible / (p.end_s - p.start_s) };
  });
  const kept = pieces.filter((p) => p.visible >= MIN_VISIBLE_S || (p.visible > 0 && p.share >= 0.5));
  if (kept.length > 0) return kept.map((p) => p.cue);
  // Trimmed to a sliver: still one caption, the one most of it falls in.
  return pieces.length ? [pieces.reduce((a, b) => (b.visible > a.visible ? b : a)).cue] : [];
}

/**
 * Cues for a story's audible clips, in time order. Lines spoken at once keep
 * their own overlapping cues. With `speakers`, a cue names its speaker when a
 * line starts, and again when another line's cue came in between.
 */
export function storyCues(clips: CaptionClip[], speakers = true): Cue[] {
  const out: (Cue & { line: SpokenLine })[] = [];
  for (const line of spokenLines(clips)) {
    // Leave room for the name, but never less than half a cue for the words.
    const label = speakers && line.speaker ? line.speaker.length + 2 : 0;
    for (const cue of lineCues(line, Math.max(CUE_CHARS / 2, CUE_CHARS - label))) out.push({ ...cue, line });
  }
  out.sort((a, b) => a.start_s - b.start_s);
  return out
    .map(({ line, ...cue }, i) => {
      const named = speakers && line.speaker && out[i - 1]?.line !== line;
      return {
        start_s: roundMs(cue.start_s),
        end_s: roundMs(cue.end_s),
        text: wrapCue(named ? `${line.speaker}: ${cue.text}` : cue.text),
      };
    })
    .filter((c) => c.end_s > c.start_s);
}

export interface StoryCaptions {
  format: CaptionFormat;
  filename: string;
  content: string;
}

/** A story's captions as a file, or null when there is no such story. Throws
 *  when nothing in it is spoken. */
export function storyCaptions(
  svc: MirliService,
  storyId: string,
  options: { format: CaptionFormat; speakers?: boolean },
): StoryCaptions | null {
  const plan = svc.planMix(storyId);
  if (plan === null) return null;
  const list = storyCues(plan.segments, options.speakers ?? true);
  if (list.length === 0) throw new ModelError("Nothing to caption: no spoken line in this story is heard.");
  const stem = oneLine(plan.story.title).replace(/[\\/:*?"<>|]+/g, "").trim() || "story";
  return {
    format: options.format,
    filename: `${stem}.${options.format}`,
    content: options.format === "srt" ? toSrt(list) : toVtt(list),
  };
}

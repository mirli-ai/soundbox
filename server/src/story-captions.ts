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
 * that still plays. A split line keeps its text on the first half, so its take
 * is both halves' recordings, each heard wherever its clip now sits.
 */

import {
  CUE_CHARS,
  type CaptionFormat,
  type Cue,
  aroundPauses,
  oneLine,
  roundMs,
  timePieces,
  toSrt,
  toVtt,
  wrapCue,
} from "./captions.js";
import { ModelError } from "./errors.js";
import type { StorySegment } from "./schemas.js";
import { stripTags } from "./speech/tags.js";
import type { MirliService } from "./service.js";

/** What captions need of a clip. */
export type CaptionClip = Pick<
  StorySegment,
  "text" | "speaker" | "voice_id" | "kind" | "track_index" | "start_s" | "duration_s" | "trim_start_s"
> & {
  sound_id?: string | null;
  sound?: { duration_s: number; prompt: string; model: string; parent_id?: string | null } | null;
};

/** Clips placed end to end differ by rounding, not by more than this. */
const TOUCHING_S = 0.02;
/** Overlap on one lane up to this long is a crossfade, not two people talking. */
const CROSSFADE_S = 0.5;
/** Less of a trimmed cue than this is not worth showing. */
const MIN_VISIBLE_S = 0.3;

/** A stretch of a line's take that one clip plays. */
interface Span {
  /** Seconds into the take. */
  from: number;
  to: number;
  /** Where `from` falls on the timeline. */
  at: number;
  lane: number;
  /** Timeline time a caption has to end by: earlier than the audio does when
   *  the next line crossfades in. */
  cut: number;
}

interface SpokenLine {
  /** What plays, in take order. */
  spans: Span[];
  /** Seconds of the whole take, as if nothing were trimmed, moved or muted. */
  take_s: number;
  text: string;
  /** The line as written, with its tags. */
  written: string;
  speaker: string;
}

/** What the audible clips alone don't say. */
export interface CaptionContext {
  /** The story's other clips: muted, or on a lane that isn't heard. */
  silent?: CaptionClip[];
  /** The sound a sound was cut from. */
  parentOf?: (soundId: string) => string | null | undefined;
}

/** Seconds of the clip's sound that play, as the mix reads it. */
function playedS(clip: CaptionClip): number {
  const rest = (clip.sound?.duration_s ?? 0) - (clip.trim_start_s ?? 0);
  return Math.min(clip.duration_s ?? rest, rest);
}

/** Every sound this clip's sound was cut from, nearest first. */
function ancestors(clip: CaptionClip, parentOf: NonNullable<CaptionContext["parentOf"]>): Set<string> {
  const out = new Set<string>();
  for (let id = clip.sound?.parent_id; id && !out.has(id); id = parentOf(id)) out.add(id);
  return out;
}

/**
 * The spoken lines with something heard. A library sound on the timeline has a
 * name but no text, so having text is what makes a clip speech.
 */
function spokenLines(clips: CaptionClip[], { silent = [], parentOf = () => null }: CaptionContext): SpokenLine[] {
  const heard = new Set(clips);
  const all = [...clips, ...silent]
    .filter((c) => c.kind !== "pause" && c.sound && playedS(c) > 0)
    .map((clip) => ({ clip, text: oneLine(stripTags(clip.text)), cutFrom: ancestors(clip, parentOf) }));
  type Part = (typeof all)[number];
  const related = (a: Part, b: Part) => [...a.cutFrom].some((id) => b.cutFrom.has(id));

  /** The later halves of a split line, earliest first. */
  const tails = (head: Part): CaptionClip[] => {
    const { clip, cutFrom } = head;
    if (cutFrom.size === 0) return [];
    // A copy of the line, split the same way, has its own halves.
    const until = Math.min(
      ...all.filter((o) => o.text && o.clip.start_s > clip.start_s && related(o, head)).map((o) => o.clip.start_s),
    );
    const found = all.filter(
      (o) =>
        !o.text &&
        related(o, head) &&
        o.clip.start_s > clip.start_s &&
        o.clip.start_s < until &&
        (o.clip.speaker ?? null) === (clip.speaker ?? null) &&
        (o.clip.voice_id ?? null) === (clip.voice_id ?? null) &&
        o.clip.sound!.model === clip.sound!.model &&
        o.clip.sound!.prompt === clip.sound!.prompt,
    );
    // The same half placed twice counts once: the one that is heard.
    found.sort((a, b) => Number(heard.has(b.clip)) - Number(heard.has(a.clip)) || a.clip.start_s - b.clip.start_s);
    const unique = new Map(found.map((o) => [o.clip.sound_id ?? o.clip, o.clip] as const).reverse());
    return [...unique.values()].sort((a, b) => a.start_s - b.start_s);
  };

  const lines = all
    .filter((p) => p.text)
    .map((head): SpokenLine => {
      let take_s = 0;
      const spans: Span[] = [];
      for (const clip of [head.clip, ...tails(head)]) {
        const trim = clip.trim_start_s ?? 0;
        const played = playedS(clip);
        if (heard.has(clip)) {
          spans.push({
            from: take_s + trim,
            to: take_s + trim + played,
            at: clip.start_s,
            lane: clip.track_index,
            cut: clip.start_s + played,
          });
        }
        take_s += clip.sound!.duration_s;
      }
      return { spans, take_s, text: head.text, written: head.clip.text, speaker: oneLine(head.clip.speaker ?? "") };
    })
    .filter((line) => line.spans.length > 0);

  const placed = lines
    .flatMap((line) => line.spans.map((span) => ({ line, span })))
    .sort((a, b) => a.span.at - b.span.at || a.span.lane - b.span.lane);
  for (const [i, { line, span }] of placed.entries()) {
    const next = placed.slice(i + 1).find((p) => p.line !== line && p.span.lane === span.lane)?.span;
    const end = span.cut;
    if (!next || next.at <= span.at || next.cut <= end) continue;
    const overlap = end - next.at;
    if (overlap > 0 && overlap <= CROSSFADE_S) span.cut = next.at;
  }
  return lines;
}

/** Where a stretch of the take is heard, as unbroken runs on the timeline. */
function runs(line: SpokenLine, from: number, to: number): { start_s: number; end_s: number; cut: number }[] {
  const out: { start_s: number; end_s: number; cut: number }[] = [];
  const found = line.spans
    .filter((s) => Math.min(to, s.to) > Math.max(from, s.from))
    .map((s) => ({
      start_s: s.at + Math.max(from, s.from) - s.from,
      end_s: s.at + Math.min(to, s.to) - s.from,
      cut: s.cut,
    }))
    .sort((a, b) => a.start_s - b.start_s);
  for (const run of found) {
    const last = out.at(-1);
    if (last && run.start_s - last.end_s <= TOUCHING_S) {
      last.end_s = Math.max(last.end_s, run.end_s);
      last.cut = run.cut;
    } else {
      out.push(run);
    }
  }
  return out;
}

/** A line's cues, cut to the parts of the take that play. A cue that straddles
 *  a gap goes where most of it is heard. */
function lineCues(line: SpokenLine, maxChars: number): Cue[] {
  const pieces = aroundPauses({ start_s: 0, end_s: line.take_s, text: line.written })
    .flatMap((stretch) => timePieces(stretch, maxChars))
    .map((p) => {
    const [best] = runs(line, p.start_s, p.end_s).sort((a, b) => b.end_s - b.start_s - (a.end_s - a.start_s));
    const visible = best ? best.end_s - best.start_s : 0;
    return { text: p.text, best, visible, share: visible / (p.end_s - p.start_s) };
  });
  let kept = pieces.filter((p) => p.visible >= MIN_VISIBLE_S || (p.visible > 0 && p.share >= 0.5));
  // Trimmed to a sliver: still one caption, the one most of it falls in.
  if (kept.length === 0) kept = [pieces.reduce((a, b) => (b.visible > a.visible ? b : a))].filter((p) => p.best);

  const out: Cue[] = [];
  for (const { text, best } of kept) {
    const { start_s, end_s, cut } = best!;
    const last = out.at(-1);
    if (end_s <= cut) out.push({ start_s, end_s, text });
    else if (last && cut - start_s < MIN_VISIBLE_S) {
      // Too little left before the next line: the words join the cue before.
      last.text = `${last.text} ${text}`;
      last.end_s = cut;
    } else out.push({ start_s, end_s: cut, text });
  }
  return out;
}

/**
 * Cues for a story's audible clips, in time order. Lines spoken at once keep
 * their own overlapping cues. With `speakers`, a cue names its speaker when a
 * line starts, and again when another line's cue came in between.
 */
export function storyCues(clips: CaptionClip[], speakers = true, context: CaptionContext = {}): Cue[] {
  const out: (Cue & { line: SpokenLine })[] = [];
  for (const line of spokenLines(clips, context)) {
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
  const heard = new Set(plan.segments.map((s) => s.id));
  const list = storyCues(plan.segments, options.speakers ?? true, {
    silent: svc.listSegments(storyId).filter((s) => !heard.has(s.id)),
    parentOf: (id) => svc.getSound(id)?.parent_id,
  });
  if (list.length === 0) throw new ModelError("Nothing to caption: no spoken line in this story is heard.");
  const stem = oneLine(plan.story.title).replace(/[\\/:*?"<>|]+/g, "").trim() || "story";
  return {
    format: options.format,
    filename: `${stem}.${options.format}`,
    content: options.format === "srt" ? toSrt(list) : toVtt(list),
  };
}

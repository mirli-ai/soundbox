/**
 * The chapter's timeline, docked under the paragraphs: the studio's
 * `StoryTimeline` on the chapter's own story, so the text and the arrangement
 * are one thing seen two ways (a chapter *is* a story, and each paragraph is
 * one of its clips).
 *
 * The narration ripples. Its clips sit end to end with the book's pacing, the
 * way the render lays them out, so dragging a paragraph's clip reorders the
 * paragraphs and the chapter re-packs, and voicing one to a new length pushes
 * the rest along. Whatever leaves the narration unpacked (a voice landing, an
 * undo, a reorder in the text) is re-laid here once. Narration isn't split,
 * duplicated or moved to another lane from the timeline: those are edits to
 * the text. Beds, recordings and imported sounds on the other lanes behave as
 * they do in the studio.
 *
 * Edits share the editor's undo history, so Ctrl+Z walks back both.
 */

import { useCallback, useEffect, useMemo, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { voiceApi } from "@/components/audiobook/render/voice-api";
import { StoryTimeline } from "@/components/story-timeline";
import type { EditHistory } from "@/hooks/use-edit-history";
import { useTrackDevices } from "@/hooks/use-track-devices";
import { appIntl, useText } from "@/i18n/app";
import { audiobookEditorText } from "@/i18n/en/app/audiobook-editor";
import { fmt } from "@/i18n/format";
import { api, type StorySegment } from "@/lib/api";
import { toWav } from "@/lib/audio-file";
import { audiobookApi, type BookDetail, type ChapterWithStats, type Paragraph } from "@/lib/audiobook-api";
import { abk } from "@/lib/audiobook-queries";
import {
  qk,
  useCreateSegment,
  useDeleteSegment,
  useDeleteTrack,
  useInsertTrack,
  useSegments,
  useSplitSegment,
  useTracks,
  useUpdateSegment,
  useUpdateTrack,
} from "@/lib/queries";
import { timelineEdits, type ClipMove } from "@/lib/timeline-edits";

import type { BookOps } from "./use-book-ops";

/** The narration lane. Beds and other sounds go on the lanes below it. */
const NARRATION = 0;

/** How long the timeline draws a paragraph with no audio yet. The same rule
 *  as `estimateDuration` in story-timeline.tsx and the server's
 *  `placeholderSeconds`: about 0.4 s a word, at least 0.8 s. */
export function placeholderSeconds(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(0.8, words * 0.4);
}

/** How long a paragraph is on the timeline: its audio, its pause, or the
 *  placeholder it holds until it is voiced. */
function lengthOf(p: Pick<Paragraph, "kind" | "sound_id" | "duration_s" | "text">): number {
  if (p.kind === "pause") return p.duration_s ?? 0;
  // A take whose length isn't known yet keeps the placeholder rather than
  // collapsing to nothing.
  return (p.sound_id ? p.duration_s : null) ?? placeholderSeconds(p.text);
}

/** Where each paragraph should start when the narration is packed: the same
 *  rule as the server's `layoutChapter`. An unvoiced paragraph holds its place
 *  at its placeholder length, so nothing piles up at the start. */
export function packedStarts(
  paragraphs: Pick<Paragraph, "id" | "kind" | "position" | "sound_id" | "duration_s" | "is_heading" | "text">[],
  pacing: { paragraph_gap_s: number; heading_gap_s: number },
): Map<string, number> {
  const starts = new Map<string, number>();
  let at = 0;
  for (const p of [...paragraphs].sort((a, b) => a.position - b.position)) {
    starts.set(p.id, round3(at));
    at += lengthOf(p);
    if (p.kind !== "pause") at += pacing.paragraph_gap_s + (p.is_heading ? pacing.heading_gap_s : 0);
  }
  return starts;
}

/**
 * The order paragraphs would read in if each dragged clip landed where it was
 * dropped. Every paragraph has a place on the timeline (an unvoiced one at its
 * placeholder length), so a drop is read against all of them: the paragraph
 * goes just before the first one whose middle is past the drop point, or
 * after the last.
 */
export function orderAfterDrop(
  paragraphs: Pick<Paragraph, "id" | "position" | "start_s" | "kind" | "sound_id" | "duration_s" | "text">[],
  moves: { id: string; start_s: number }[],
): string[] {
  const reading = [...paragraphs].sort((a, b) => a.position - b.position);
  const placed = reading;
  const byId = new Map(placed.map((p) => [p.id, p]));
  const movedIds = new Set(moves.filter((m) => byId.has(m.id)).map((m) => m.id));
  const order = reading.map((p) => p.id);
  for (const move of [...moves].filter((m) => movedIds.has(m.id)).sort((a, b) => a.start_s - b.start_s)) {
    const stay = placed.filter((p) => !movedIds.has(p.id));
    const target = stay.find((p) => p.start_s + lengthOf(p) / 2 > move.start_s);
    const anchor = target ?? stay[stay.length - 1];
    if (!anchor) continue;
    order.splice(order.indexOf(move.id), 1);
    const at = order.indexOf(anchor.id);
    order.splice(target ? at : at + 1, 0, move.id);
  }
  return order;
}

function round3(x: number): number {
  return Math.round(x * 1000) / 1000;
}

export function ChapterTimeline({
  book,
  chapter,
  paragraphs,
  ops,
  history,
  selectedId,
  onSelect,
  onActiveParagraph,
}: {
  book: BookDetail;
  chapter: ChapterWithStats;
  /** The chapter's paragraphs, in reading order. */
  paragraphs: Paragraph[];
  ops: BookOps;
  history: EditHistory;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  /** The paragraph under the playhead while the timeline plays, or null. */
  onActiveParagraph: (id: string | null) => void;
}) {
  const all = useText(audiobookEditorText);
  const t = all.timeline;
  const qc = useQueryClient();
  const storyId = chapter.story_id;
  const segments = useSegments(storyId);
  const tracks = useTracks(storyId);
  const createSegment = useCreateSegment(storyId);
  const updateSegment = useUpdateSegment(storyId);
  const deleteSegment = useDeleteSegment(storyId);
  const splitSegment = useSplitSegment(storyId);
  const updateTrack = useUpdateTrack(storyId);
  const deleteTrack = useDeleteTrack(storyId);
  const insertTrack = useInsertTrack(storyId);
  const { devices } = useTrackDevices(storyId);

  const lines = useMemo(() => segments.data ?? [], [segments.data]);
  const narration = useMemo(() => new Set(paragraphs.map((p) => p.id)), [paragraphs]);
  const edits = timelineEdits({
    lines,
    tracks: tracks.data,
    history,
    createSegment,
    updateSegment,
    deleteSegment,
    splitSegment,
    updateTrack,
    deleteTrack,
    insertTrack,
  });

  const refresh = useCallback(() => {
    void qc.invalidateQueries({ queryKey: abk.paragraphs(book.id, chapter.id) });
    void qc.invalidateQueries({ queryKey: qk.segments(storyId) });
  }, [book.id, chapter.id, qc, storyId]);

  const relay = useCallback(async () => {
    try {
      const { moved } = await audiobookApi.layoutChapter(book.id, chapter.id);
      if (moved) refresh();
    } catch {
      // Leaves the clips where they are; the next change tries again.
    }
  }, [book.id, chapter.id, refresh]);

  // Re-pack once whenever the narration stops matching its pacing: after a
  // paragraph is voiced, an undo, a reorder in the text. Keyed on what the
  // layout depends on, so a layout that can't converge isn't retried forever.
  const pacing = book.settings.pacing;
  const signature = useMemo(
    () =>
      // The placeholder length too: rewording an unvoiced paragraph resizes it.
      paragraphs
        .map((p) => `${p.id}:${p.position}:${p.kind}:${p.sound_id ?? ""}:${p.duration_s ?? ""}:${p.is_heading}:${lengthOf(p)}`)
        .join("|") +
      `#${pacing.paragraph_gap_s}/${pacing.heading_gap_s}`,
    [paragraphs, pacing.heading_gap_s, pacing.paragraph_gap_s],
  );
  // The book's events refresh the paragraphs; the timeline reads the same
  // rows as story segments, so follow along whenever they change.
  useEffect(() => {
    void qc.invalidateQueries({ queryKey: qk.segments(storyId) });
  }, [qc, signature, storyId]);
  const laidOut = useRef<string | null>(null);
  useEffect(() => {
    if (laidOut.current === signature) return;
    const want = packedStarts(paragraphs, pacing);
    const off = paragraphs.some((p) => want.has(p.id) && Math.abs((want.get(p.id) ?? 0) - p.start_s) > 0.01);
    laidOut.current = signature;
    if (off) void relay();
  }, [pacing, paragraphs, relay, signature]);

  /** A narration clip dragged somewhere: read it as "put this paragraph
   *  here", reorder, and let the chapter re-pack. Other clips move freely. */
  const onMove = (moves: ClipMove[]) => {
    const spoken = moves.filter((m) => narration.has(m.id));
    const free = moves.filter((m) => !narration.has(m.id));
    if (free.length) edits.move(free);
    if (!spoken.length) return;
    const before = [...paragraphs].sort((a, b) => a.position - b.position).map((p) => p.id);
    const after = orderAfterDrop(paragraphs, spoken.map((m) => ({ id: m.id, start_s: m.patch.start_s })));
    if (after.join() === before.join()) {
      // Dropped back into its own slot (or onto another lane): snap back.
      void relay();
      return;
    }
    void ops.reorderParagraphs(chapter.id, before, after).then(relay);
  };

  /** The first lane below the narration, for a sound dropped onto it. */
  const offNarration = (at: { start_s: number; track_index: number }) => ({
    ...at,
    track_index: at.track_index === NARRATION ? 1 : at.track_index,
  });

  const textOnly = (message: string) => toast.info(message, { description: t.followsText });

  const intoLibrary = async (wav: Blob, name: string, source: string, at: { start_s: number; track_index: number }) => {
    const sound = await api.uploadSound(name, wav, source);
    edits.addClip(source === "recording" ? all.edits.record : all.edits.import, {
      sound_id: sound.id,
      speaker: sound.name,
      ...offNarration(at),
    });
    void qc.invalidateQueries({ queryKey: ["sounds"] });
    return sound;
  };

  return (
    <StoryTimeline
      segments={lines}
      selectedId={selectedId}
      onSelect={onSelect}
      onOpenSample={onSelect}
      onActiveSegmentChange={(id) => onActiveParagraph(id && narration.has(id) ? id : null)}
      onMove={onMove}
      onToggleMute={(s: StorySegment) => edits.editClip(s.muted ? all.edits.unmute : all.edits.mute, s.id, { muted: !s.muted })}
      onDelete={(ids) => {
        const spoken = paragraphs.filter((p) => ids.includes(p.id));
        if (spoken.length) void ops.remove(spoken);
        const rest = ids.filter((id) => !narration.has(id));
        if (rest.length) edits.removeLines(rest);
      }}
      onDuplicate={(originals) => {
        const rest = originals.filter((s) => !narration.has(s.id));
        if (rest.length < originals.length) textOnly(t.duplicateAbove);
        if (rest.length) edits.duplicate(rest);
      }}
      onSplit={(cuts) => {
        const rest = cuts.filter((c) => !narration.has(c.id));
        if (rest.length < cuts.length) textOnly(t.splitAbove);
        if (rest.length) edits.split(rest);
      }}
      onAddAt={({ start_s, track_index, text }) => {
        if (track_index === NARRATION) return textOnly(t.addAbove);
        edits.addClip(all.edits.addClip, { start_s, track_index, text });
      }}
      onInsertSound={(soundId, { start_s, track_index, name }) =>
        edits.addClip(all.edits.insertSound, {
          sound_id: soundId,
          ...offNarration({ start_s, track_index }),
          ...(name ? { speaker: name } : {}),
        })
      }
      onPaste={(segment, at) => {
        if (narration.has(segment.id) || at.track_index === NARRATION) return textOnly(t.addAbove);
        edits.addClip(all.edits.paste, {
          text: segment.text,
          speaker: segment.speaker,
          voice_id: segment.voice_id,
          kind: segment.kind,
          sound_id: segment.sound_id,
          duration_s: segment.duration_s,
          ...at,
        });
      }}
      // Through the book, so the voice, model and pronunciations are the
      // book's, and the chapter re-lays when the take lands.
      onRegenerate={(id) => {
        if (!narration.has(id)) return;
        voiceApi.generateParagraph(book.id, id).then(
          () => toast.success(t.voicing),
          (err: unknown) => toast.error(all.readNotStarted, { description: err instanceof Error ? err.message : String(err) }),
        );
      }}
      onFade={(id, patch) => edits.editClip(all.edits.fade, id, patch)}
      onResize={(id, patch) => edits.editClip(all.edits.trim, id, patch)}
      onRecorded={async (blob, at) => {
        try {
          const stamp = new Date().toLocaleTimeString(appIntl(), { hour: "2-digit", minute: "2-digit" });
          await intoLibrary(await toWav(blob), fmt(t.take, { time: stamp }), "recording", at);
        } catch (error) {
          toast.error(error instanceof Error ? error.message : t.recordingFailed);
        }
      }}
      onImported={async (wav, name, at) => {
        try {
          const sound = await intoLibrary(wav, name || t.importedSound, "import", at);
          toast.success(fmt(t.imported, { name: sound.name }));
        } catch (error) {
          toast.error(error instanceof Error ? error.message : t.importFailed);
        }
      }}
      onOpenPanel={() => toast.info(t.openInStudio)}
      undo={history.undo}
      redo={history.redo}
      canUndo={history.canUndo}
      canRedo={history.canRedo}
      undoLabel={history.undoLabel}
      generating={new Set()}
      tracks={tracks.data ?? []}
      devices={devices}
      onTrack={edits.editTrack}
      onAddTrack={(trackIndex) => updateTrack.mutate({ trackIndex, patch: {} })}
      onRemoveTrack={(trackIndex) => {
        if (trackIndex === NARRATION) return toast.info(t.laneStays);
        // No confirm: undo puts the lane back with its clips.
        edits.removeTrack(trackIndex);
      }}
    />
  );
}

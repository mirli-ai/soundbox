/**
 * A story's video and markers, and every change to them as an undoable edit.
 *
 * The studio's clips have the same arrangement in `lib/timeline-edits`. This
 * is its counterpart for the picture.
 */

import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  ApiError,
  MAX_VIDEO_BYTES,
  api,
  type StoryMarker,
  type StoryPicture,
  type StoryVideo,
} from "@/lib/api";
import type { EditHistory } from "@/hooks/use-edit-history";
import { getText } from "@/i18n/app";
import { createText } from "@/i18n/en/app/create";
import { timelineText } from "@/i18n/en/app/timeline";
import { formatDuration } from "@/lib/format";
import { qk } from "@/lib/queries";
import { nextCutNumber } from "@/lib/scene-cuts";

const byTime = (a: StoryMarker, b: StoryMarker): number => a.at_s - b.at_s;
const say = (error: unknown, otherwise: string): void => {
  toast.error(error instanceof Error && error.message ? error.message : otherwise);
};

/** What `<input type="file">` offers for a video. */
export const VIDEO_ACCEPT = "video/*,.mp4,.m4v,.mov,.webm,.mkv";

export interface StoryVideoEdits {
  video: StoryVideo | null;
  markers: StoryMarker[];
  /** How much of a video has been uploaded, 0 to 1. Null when none is. */
  uploading: number | null;
  /** The video's own sound is being taken out of it. */
  unpacking: boolean;
  attach: (file: File) => Promise<void>;
  remove: () => void;
  /** Returns the new marker's id. */
  addMarker: (at_s: number) => string;
  /** One marker on each cut, as one step. */
  markCuts: (times: number[]) => void;
  moveMarker: (id: string, at_s: number) => void;
  renameMarker: (id: string, name: string) => void;
  removeMarker: (id: string) => void;
}

export function useStoryVideo(storyId: string, history: EditHistory): StoryVideoEdits {
  const qc = useQueryClient();
  const key = qk.picture(storyId);
  const picture = useQuery({ queryKey: key, queryFn: () => api.getStoryPicture(storyId) });
  const video = picture.data?.video ?? null;
  const markers = picture.data?.markers ?? [];
  const [uploading, setUploading] = useState<number | null>(null);
  /** Videos whose sound is being read. Replacing one mid-read makes it two. */
  const [reading, setReading] = useState<readonly string[]>([]);

  // The same key as the clip edits, so a story event that lands while one of
  // these is in flight does not refetch over it (see `useStoryEvents`).
  const write = useMutation<unknown, Error, () => Promise<unknown>>({
    mutationKey: qk.storyEdits(storyId),
    mutationFn: (run) => run(),
    onSettled: () => {
      if (qc.isMutating({ mutationKey: qk.storyEdits(storyId) }) > 1) return;
      // The prefix, not just the picture: a video brings its sound along as a
      // clip and takes it away again.
      void qc.invalidateQueries({ queryKey: qk.story(storyId) });
      void qc.invalidateQueries({ queryKey: ["sounds"] });
    },
  });
  /** Run a write, say so if it fails, and report whether it was taken. */
  const commit = async (run: () => Promise<unknown>, otherwise: string): Promise<boolean> => {
    try {
      await write.mutateAsync(run);
      return true;
    } catch (error) {
      say(error, otherwise);
      return false;
    }
  };
  const patch = (change: (p: StoryPicture) => StoryPicture): void => {
    void qc.cancelQueries({ queryKey: key });
    qc.setQueryData<StoryPicture>(key, (p) => (p ? change(p) : p));
  };

  const show = (id: string) => () =>
    void commit(() => api.restoreVideo(storyId, id), getText(timelineText).video.restoreFailed);
  const takeOff = (): Promise<boolean> =>
    commit(() => api.detachVideo(storyId), getText(timelineText).video.removeFailed);

  const attach = async (file: File): Promise<void> => {
    if (uploading !== null) {
      toast.error(getText(createText).clips.videoBusy);
      return;
    }
    if (file.size > MAX_VIDEO_BYTES) {
      toast.error(getText(timelineText).video.tooBig);
      return;
    }
    const before = video?.id ?? null;
    setUploading(0);
    try {
      const { canShow } = await import("@/lib/video-file");
      if (!(await canShow(file))) {
        throw new Error(getText(timelineText).video.cannotPlayFile);
      }
      // Not a `write`: the studio holds its refetches while one of those runs,
      // and an upload can take minutes.
      const next = await api.attachVideo(storyId, file, setUploading);
      qc.setQueryData(key, next);
      void qc.invalidateQueries({ queryKey: qk.story(storyId) });
      const after = next.video?.id;
      if (after) {
        history.push({
          label: before ? getText(timelineText).edits.replaceVideo : getText(timelineText).edits.addVideo,
          undo: before ? show(before) : () => void takeOff(),
          redo: show(after),
        });
      }
    } catch (error) {
      say(error, getText(timelineText).video.addFailed);
    } finally {
      setUploading(null);
    }
  };

  const remove = (): void => {
    if (!video) return;
    const { id } = video;
    void takeOff().then((done) => {
      if (done) history.push({ label: getText(timelineText).edits.removeVideo, undo: show(id), redo: () => void takeOff() });
    });
  };

  /* --------------------------------------------------------------- markers */

  const put = (...added: StoryMarker[]): Promise<boolean> => {
    const ids = new Set(added.map((m) => m.id));
    patch((p) => ({
      ...p,
      markers: [...p.markers.filter((m) => !ids.has(m.id)), ...added].sort(byTime),
    }));
    return commit(
      () => api.addMarkers(storyId, added.map(({ id, at_s, name }) => ({ id, at_s, name }))),
      added.length === 1 ? getText(timelineText).markers.addFailed : getText(timelineText).markers.addManyFailed,
    );
  };
  const drop = (...ids: string[]): Promise<boolean> => {
    patch((p) => ({ ...p, markers: p.markers.filter((m) => !ids.includes(m.id)) }));
    return commit(
      () => api.deleteMarkers(storyId, ids),
      ids.length === 1 ? getText(timelineText).markers.deleteFailed : getText(timelineText).markers.deleteManyFailed,
    );
  };
  const edit = (id: string, change: { at_s?: number; name?: string }): Promise<boolean> => {
    patch((p) => ({
      ...p,
      markers: p.markers.map((m) => (m.id === id ? { ...m, ...change } : m)).sort(byTime),
    }));
    return commit(() => api.updateMarker(storyId, id, change), getText(timelineText).markers.changeFailed);
  };

  const addMarker = (at_s: number): string => {
    const taken = new Set(markers.map((m) => m.name));
    let n = markers.length + 1;
    while (taken.has(`Marker ${n}`)) n++;
    const marker: StoryMarker = { id: crypto.randomUUID(), story_id: storyId, at_s, name: `Marker ${n}` };
    void put(marker).then((done) => {
      if (done) {
        history.push({
          label: getText(timelineText).edits.addMarker,
          undo: () => void drop(marker.id),
          redo: () => void put(marker),
        });
      }
    });
    return marker.id;
  };
  const markCuts = (times: number[]): void => {
    const first = nextCutNumber(markers.map((m) => m.name));
    const added = times.map((at_s, i): StoryMarker => ({
      id: crypto.randomUUID(),
      story_id: storyId,
      at_s: Math.round(at_s * 1000) / 1000,
      name: `Cut ${first + i}`,
    }));
    void put(...added).then((done) => {
      if (done) {
        history.push({
          label: getText(timelineText).edits.markCuts,
          undo: () => void drop(...added.map((m) => m.id)),
          redo: () => void put(...added),
        });
      }
    });
  };
  const change = (label: string, id: string, after: { at_s?: number; name?: string }): void => {
    const marker = markers.find((m) => m.id === id);
    if (!marker) return;
    const before = after.at_s !== undefined ? { at_s: marker.at_s } : { name: marker.name };
    void edit(id, after).then((done) => {
      if (done) {
        history.push({ label, undo: () => void edit(id, before), redo: () => void edit(id, after) });
      }
    });
  };
  const removeMarker = (id: string): void => {
    const marker = markers.find((m) => m.id === id);
    if (!marker) return;
    void drop(id).then((done) => {
      if (done) {
        history.push({
          label: getText(timelineText).edits.deleteMarker,
          undo: () => void put(marker),
          redo: () => void drop(id),
        });
      }
    });
  };

  /* -------------------------------------------------- the video's own sound */

  // The server has no decoder for it, so whichever studio sees a video whose
  // sound is still inside takes it out, whether it was dropped here or added
  // by an agent. Once per video: a failure waits for the next visit, which may
  // be in a browser that can read it.
  const tried = useRef(new Set<string>());
  const pending = video?.audio === "pending" ? video : null;
  // Undo can bring a video back whose sound has been deleted since.
  const got = video?.audio === "ready" ? video.id : null;
  useEffect(() => {
    if (got) tried.current.delete(got);
  }, [got]);
  useEffect(() => {
    if (!pending || tried.current.has(pending.id)) return;
    tried.current.add(pending.id);
    setReading((ids) => [...ids, pending.id]);
    void (async () => {
      try {
        const { videoSound } = await import("@/lib/video-file");
        const wav = await videoSound(pending.url, pending.duration_s);
        await api.addVideoSound(storyId, pending.id, wav);
      } catch (error) {
        // Another tab got there first, or the video was taken off meanwhile.
        if (error instanceof ApiError && (error.status === 409 || error.status === 404)) return;
        say(error, getText(timelineText).video.soundFailed);
      } finally {
        setReading((ids) => ids.filter((id) => id !== pending.id));
        void qc.invalidateQueries({ queryKey: qk.story(storyId) });
        void qc.invalidateQueries({ queryKey: ["sounds"] });
      }
    })();
  }, [pending, storyId, qc]);

  return {
    video,
    markers,
    uploading,
    unpacking: video ? reading.includes(video.id) : false,
    attach,
    remove,
    addMarker,
    markCuts,
    moveMarker: (id, at_s) => change(getText(timelineText).edits.moveMarker, id, { at_s }),
    renameMarker: (id, name) => change(getText(timelineText).edits.renameMarker, id, { name }),
    removeMarker,
  };
}

/** "1280 × 720 · 30 fps · 0:24", leaving out what the file doesn't say. */
export function describeVideo(video: StoryVideo): string {
  return [
    `${video.width} × ${video.height}`,
    video.fps ? `${Math.round(video.fps * 100) / 100} fps` : null,
    formatDuration(video.duration_s),
  ]
    .filter(Boolean)
    .join(" · ");
}

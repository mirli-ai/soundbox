/**
 * One look through a video's frames, shared by everyone who wants it: the
 * Find cuts popover and an agent asking for the same thing.
 */

import type { FrameChange } from "@/lib/scene-cuts";

interface Scan {
  result: Promise<FrameChange[]>;
  stop: AbortController;
  watchers: Set<(progress: number) => void>;
}

const running = new Map<string, Scan>();
/** The last video looked at, so asking again is instant. */
let last: { videoId: string; changes: FrameChange[] } | null = null;

/** Starts a scan or joins the one under way, which ends with its last watcher. */
export async function scanVideo(
  video: { id: string; url: string },
  onProgress: (progress: number) => void,
  signal: AbortSignal,
): Promise<FrameChange[]> {
  signal.throwIfAborted();
  if (last?.videoId === video.id) return last.changes;
  const scan = running.get(video.id) ?? start(video);
  // A function of its own, so two watchers never count as one.
  const watcher = (progress: number): void => onProgress(progress);
  scan.watchers.add(watcher);
  let leave = (): void => {};
  const left = new Promise<never>((_, reject) => {
    leave = () => reject(signal.reason);
  });
  signal.addEventListener("abort", leave);
  try {
    return await Promise.race([scan.result, left]);
  } finally {
    signal.removeEventListener("abort", leave);
    scan.watchers.delete(watcher);
    if (scan.watchers.size === 0) {
      scan.stop.abort();
      if (running.get(video.id) === scan) running.delete(video.id);
    }
  }
}

function start(video: { id: string; url: string }): Scan {
  const stop = new AbortController();
  const watchers: Scan["watchers"] = new Set();
  const result = (async () => {
    const { scanFrames } = await import("@/lib/video-file");
    const changes = await scanFrames(video.url, (p) => watchers.forEach((w) => w(p)), stop.signal);
    last = { videoId: video.id, changes };
    return changes;
  })();
  const scan = { result, stop, watchers };
  running.set(video.id, scan);
  return scan;
}

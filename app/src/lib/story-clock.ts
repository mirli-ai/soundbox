/**
 * The studio's clock, for whatever has to keep time with the sound.
 *
 * The timeline schedules clips on an `AudioContext`, so that context is the
 * only thing that knows what is being heard. A picture following a position
 * published once a frame would run ahead of the sound by the speaker delay
 * (about 150 ms here), so what is shared is the context itself and where it
 * started from.
 */

import { create } from "zustand";

import { useTransportStore } from "@/lib/transport-store";

export interface StoryClock {
  ctx: AudioContext;
  /** Story time at `base`. */
  from: number;
  /** Context time the schedule starts at. */
  base: number;
}

interface StoryClockState {
  /** Null while nothing is playing. */
  clock: StoryClock | null;
  /** The playhead is being dragged: follow it, not the sound. */
  scrubbing: boolean;
  setClock: (clock: StoryClock | null) => void;
  setScrubbing: (on: boolean) => void;
}

export const useStoryClock = create<StoryClockState>((set) => ({
  clock: null,
  scrubbing: false,
  setClock: (clock) => set({ clock }),
  setScrubbing: (scrubbing) => set({ scrubbing }),
}));

/** The story time coming out of the speakers right now. */
export function heardAt({ ctx, from, base }: StoryClock): number {
  const out = ctx.getOutputTimestamp?.();
  const context =
    out?.contextTime !== undefined && out.performanceTime
      ? out.contextTime + (performance.now() - out.performanceTime) / 1000
      : // Nothing has come out yet, or the browser can't say.
        ctx.currentTime - (ctx.outputLatency || ctx.baseLatency || 0);
  return from + context - base;
}

/** Within this, the picture is in step and left alone. */
const IN_STEP_S = 0.012;
/** Beyond this, jump rather than catch up. */
const JUMP_S = 0.15;

/** What to do about a picture that is `error` seconds ahead of the sound. */
export function correction(error: number): { seek: true } | { seek: false; rate: number } {
  if (Math.abs(error) > JUMP_S) return { seek: true };
  if (Math.abs(error) <= IN_STEP_S) return { seek: false, rate: 1 };
  return { seek: false, rate: Math.min(1.25, Math.max(0.75, 1 - error * 3)) };
}

/**
 * Keep `video` showing the moment the studio is at: in step with the sound
 * while it plays, on the playhead while it is stopped or dragged. Returns the
 * function that lets go of it.
 */
export function followStory(video: HTMLVideoElement): () => void {
  // The element may live in a popped-out window, whose frames tick even when
  // the studio's own window is covered.
  const win = video.ownerDocument.defaultView ?? window;
  let wanted: number | null = null;
  let frame = 0;
  let poll = 0;
  let startTimer = 0;
  let frames = 0;
  let released = false;

  const last = (): number => Math.max(0, (Number.isFinite(video.duration) ? video.duration : 0) - 0.02);

  // One seek at a time and only the newest: a drag asks for sixty a second,
  // and a decoder given them all shows none until the drag ends.
  const seek = (at: number): void => {
    if (video.readyState === 0) return;
    // A hair past the frame's own start, or rounding shows the one before.
    const target = Math.min(last(), Math.max(0, at) + 0.001);
    if (video.seeking) {
      wanted = target;
      return;
    }
    wanted = null;
    if (Math.abs(video.currentTime - target) > 0.0005) video.currentTime = target;
  };
  const onSeeked = (): void => {
    if (wanted !== null) seek(wanted - 0.001);
  };

  const live = (): StoryClock | null => {
    const { clock, scrubbing } = useStoryClock.getState();
    return scrubbing ? null : clock;
  };

  const halt = (): void => {
    win.clearTimeout(startTimer);
    win.clearInterval(poll);
    if (frame) video.cancelVideoFrameCallback?.(frame);
    frame = 0;
    if (!video.paused) video.pause();
    video.playbackRate = 1;
  };

  const correct = (shown: number, heard: number): void => {
    if (heard >= last()) {
      halt();
      seek(last());
      return;
    }
    const fix = correction(shown - heard);
    if (fix.seek) seek(heard + 0.05);
    else video.playbackRate = fix.rate;
  };

  const run = (): void => {
    if (!video.requestVideoFrameCallback) {
      poll = win.setInterval(() => {
        const clock = live();
        if (clock && !video.seeking) correct(video.currentTime, heardAt(clock));
      }, 200);
      return;
    }
    const onFrame: VideoFrameRequestCallback = (_now, meta) => {
      const clock = live();
      if (!clock || released) return;
      // The metadata counts from the video's own window, the clock from this
      // one, so only the wait until the frame is shown crosses between them.
      const wait = (meta.expectedDisplayTime - win.performance.now()) / 1000;
      if (!video.seeking && ++frames % 5 === 0) correct(meta.mediaTime, heardAt(clock) + wait);
      if (!video.paused) frame = video.requestVideoFrameCallback(onFrame);
    };
    frame = video.requestVideoFrameCallback(onFrame);
  };

  const sync = (): void => {
    if (released || video.readyState === 0) return;
    const clock = live();
    halt();
    if (!clock) {
      seek(useTransportStore.getState().at);
      return;
    }
    const heard = heardAt(clock);
    const at = Math.max(clock.from, heard);
    seek(at);
    if (at >= last()) return;
    // The first sound is still on its way to the speakers: hold the first
    // frame until it gets there.
    startTimer = win.setTimeout(() => {
      // Blocked or interrupted play: the next change tries again.
      void video.play().catch(() => undefined);
      run();
    }, Math.max(0, clock.from - heard) * 1000);
  };

  video.addEventListener("seeked", onSeeked);
  video.addEventListener("loadedmetadata", sync);
  const stopClock = useStoryClock.subscribe((next, prev) => {
    if (next.clock !== prev.clock || next.scrubbing !== prev.scrubbing) sync();
  });
  const stopPlayhead = useTransportStore.subscribe((next, prev) => {
    if (next.at !== prev.at && !live()) seek(next.at);
  });
  sync();

  return () => {
    released = true;
    halt();
    stopClock();
    stopPlayhead();
    video.removeEventListener("seeked", onSeeked);
    video.removeEventListener("loadedmetadata", sync);
  };
}

/**
 * Finding the cuts in a video from how much each frame differs from the last.
 *
 * A cut is one frame that changes far more than the frames around it, so
 * camera moves, where every frame changes, don't count. The measure and its
 * middle setting follow PySceneDetect's adaptive detector (BSD-3-Clause):
 * https://www.scenedetect.com/docs/latest/api/detectors.html
 *
 * Reading the frames is the slow part and happens once (`scanFrames` in
 * ./video-file); `findCuts` is instant, so the sensitivity can be a slider.
 */

/** One frame, compared with the frame before it. Differences are 0 to 255. */
export interface FrameChange {
  at_s: number;
  change: number;
  /** How much of the change is real: what differs between the pictures a
   *  couple of frames before and after it, whichever way a flash fell. */
  lasting: number;
}

/** Hue (0-180), saturation and brightness (0-255), planar. */
export function toHsv(rgba: Uint8ClampedArray): Uint8Array {
  const n = rgba.length / 4;
  const out = new Uint8Array(n * 3);
  for (let i = 0; i < n; i++) {
    const r = rgba[i * 4]!;
    const g = rgba[i * 4 + 1]!;
    const b = rgba[i * 4 + 2]!;
    const max = Math.max(r, g, b);
    const span = max - Math.min(r, g, b);
    let hue = 0;
    if (span > 0) {
      if (max === r) hue = ((g - b) / span + 6) % 6;
      else if (max === g) hue = (b - r) / span + 2;
      else hue = (r - g) / span + 4;
    }
    out[i] = Math.round(hue * 30) % 180;
    out[n + i] = max > 0 ? Math.round((span / max) * 255) : 0;
    out[2 * n + i] = max;
  }
  return out;
}

/** The mean difference of two frames from `toHsv`. */
export function difference(a: Uint8Array, b: Uint8Array): number {
  const n = a.length / 3;
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    const d = Math.abs(a[i]! - b[i]!);
    // Hue is a circle: 179 is next to 0.
    sum += i < n && d > 90 ? 180 - d : d;
  }
  return sum / a.length;
}

/** The longest flash, in frames. */
const FLASH_FRAMES = 4;

/** Collects frames in order and compares them. */
export class ChangeMeter {
  readonly changes: FrameChange[] = [];
  /** The frame before each change that is still waiting for its `lasting`. */
  private waiting: { change: FrameChange; before: Uint8Array; left: number }[] = [];
  /** The latest frames, newest first. */
  private past: Uint8Array[] = [];

  add(at_s: number, frame: Uint8Array): void {
    this.waiting = this.waiting.filter((w) => {
      if (--w.left > 0) return true;
      w.change.lasting = Math.min(w.change.lasting, difference(w.before, frame));
      return false;
    });
    const [last] = this.past;
    if (last) {
      const change = difference(last, frame);
      const earlier = this.past[FLASH_FRAMES];
      const entry = { at_s, change, lasting: earlier ? Math.min(change, difference(earlier, frame)) : change };
      this.changes.push(entry);
      this.waiting.push({ change: entry, before: last, left: FLASH_FRAMES });
    }
    this.past = [frame, ...this.past.slice(0, FLASH_FRAMES)];
  }
}

/** Frames on each side that a change is measured against. */
const WINDOW = 2;
/** Cuts closer than this are one cut. */
const MIN_SHOT_S = 0.25;
/** With less than this much of a change lasting, it was a flash. */
const FLASH = 0.5;

/** When each cut's first new frame shows. `sensitivity` is 0 to 100. */
export function findCuts(changes: FrameChange[], sensitivity = 50): number[] {
  const ease = (50 - sensitivity) / 50;
  const minRatio = 3 * 2 ** ease;
  const minChange = 15 * 3 ** ease;
  const cuts: FrameChange[] = [];
  changes.forEach((frame, i) => {
    if (frame.change < minChange || frame.lasting < frame.change * FLASH) return;
    const around = changes.slice(Math.max(0, i - WINDOW), i + WINDOW + 1);
    const mean = (around.reduce((sum, f) => sum + f.change, 0) - frame.change) / Math.max(1, around.length - 1);
    if (frame.change < mean * minRatio) return;
    const previous = cuts[cuts.length - 1];
    if (previous && frame.at_s - previous.at_s < MIN_SHOT_S) {
      if (frame.change > previous.change) cuts[cuts.length - 1] = frame;
    } else {
      cuts.push(frame);
    }
  });
  return cuts.map((c) => c.at_s);
}

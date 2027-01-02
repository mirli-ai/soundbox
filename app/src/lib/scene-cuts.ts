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
  /** What it differs by from the frames further back: two frames, three, and
   *  on to the far side of the longest flash. */
  back: number[];
  /** Mean brightness, 0 to 255. */
  brightness: number;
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

/** The mean brightness of a frame from `toHsv`. */
function brightnessOf(frame: Uint8Array): number {
  const n = frame.length / 3;
  let sum = 0;
  for (let i = 2 * n; i < frame.length; i++) sum += frame[i]!;
  return sum / n;
}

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
      const back = this.past.slice(1).map((earlier) => difference(earlier, frame));
      const entry: FrameChange = {
        at_s,
        change,
        lasting: Math.min(change, back[FLASH_FRAMES - 1] ?? change),
        back,
        brightness: brightnessOf(frame),
      };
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

/** By now a flash that fades has faded more than halfway. */
const FADE_FRAMES = 12;

/** A flash is at least this much brighter or darker than both its sides. */
const FLASH_LIGHT = 20;

/**
 * The cut behind a flash that starts with change `from`, if it hides one: the
 * pictures on its two sides are compared, and the flash itself is left out.
 * `to` is the last change that belongs to it.
 */
function behindFlash(
  changes: FrameChange[],
  from: number,
  minChange: number,
  minRatio: number,
): { cut: FrameChange; to: number } | null {
  const before = changes[from - 1];
  if (!before || changes[from]!.change < minChange) return null;
  const quiet = (list: FrameChange[], across: number): boolean => list.every((f) => f.change < across * FLASH);
  for (let to = Math.min(changes.length - 1, from + FLASH_FRAMES); to > from; to--) {
    const after = changes[to]!;
    const across = after.back[to - from - 1];
    if (across === undefined || across < minChange) continue;
    // From white to a bright shot is a small step.
    if (after.change < minChange / 2) continue;
    const high = Math.max(before.brightness, after.brightness) + FLASH_LIGHT;
    const low = Math.min(before.brightness, after.brightness) - FLASH_LIGHT;
    const inside = changes.slice(from, to);
    const isFlash = (f: FrameChange): boolean => f.brightness > high || f.brightness < low;
    if (!inside.some(isFlash)) continue;
    const lead = changes.slice(Math.max(0, from - FLASH_FRAMES), from);
    const tail = changes.slice(to + 1, to + 1 + FLASH_FRAMES);
    // More flashes on either side: this is a strobe, not a cut.
    if (!quiet(lead, across) || !quiet(tail, across)) continue;
    // Light on its way back to where it was: the flash is still fading.
    const shift = Math.abs(after.brightness - before.brightness);
    const last = tail[tail.length - 1];
    if (last && shift > FLASH_LIGHT) {
      const left = Math.abs(last.brightness - before.brightness);
      const step = Math.abs(changes[to - 1]!.brightness - after.brightness);
      if (left < shift * FLASH) continue;
      if (shift - left > Math.max(FLASH_LIGHT, step * FLASH)) {
        // Or the new shot is the one that fades: then it stops short of that.
        const settled = changes[Math.min(changes.length - 1, to + FADE_FRAMES)]!;
        if (Math.abs(settled.brightness - before.brightness) < shift * FLASH) continue;
      }
    }
    const around = [...lead.slice(-WINDOW), ...tail.slice(0, WINDOW)];
    const mean = around.reduce((sum, f) => sum + f.change, 0) / Math.max(1, around.length);
    if (across < mean * minRatio) continue;
    // The new shot may have begun before the flash did.
    const start = inside.findIndex((f, i) => {
      const apart = i === inside.length - 1 ? after.change : after.back[inside.length - i - 2]!;
      return !isFlash(f) && apart < across * FLASH;
    });
    return { cut: { ...(start < 0 ? after : inside[start]!), change: across }, to };
  }
  return null;
}

/** The number after the highest "Cut 3" among `names`. */
export function nextCutNumber(names: string[]): number {
  return Math.max(0, ...names.map((name) => Number(/^Cut (\d+)$/.exec(name)?.[1] ?? 0))) + 1;
}

/** When each cut's first new frame shows. `sensitivity` is 0 to 100. */
export function findCuts(changes: FrameChange[], sensitivity = 50): number[] {
  const ease = (50 - sensitivity) / 50;
  const minRatio = 3 * 2 ** ease;
  const minChange = 15 * 3 ** ease;
  const cuts: FrameChange[] = [];
  const add = (frame: FrameChange): void => {
    const previous = cuts[cuts.length - 1];
    if (previous && frame.at_s - previous.at_s < MIN_SHOT_S) {
      if (frame.change > previous.change) cuts[cuts.length - 1] = frame;
    } else {
      cuts.push(frame);
    }
  };
  let flashed = -1;
  changes.forEach((frame, i) => {
    if (i <= flashed) return;
    const hidden = behindFlash(changes, i, minChange, minRatio);
    if (hidden) {
      flashed = hidden.to;
      add(hidden.cut);
      return;
    }
    if (frame.change < minChange || frame.lasting < frame.change * FLASH) return;
    const around = changes.slice(Math.max(0, i - WINDOW), i + WINDOW + 1);
    const mean = (around.reduce((sum, f) => sum + f.change, 0) - frame.change) / Math.max(1, around.length - 1);
    if (frame.change < mean * minRatio) return;
    add(frame);
  });
  return cuts.map((c) => c.at_s);
}

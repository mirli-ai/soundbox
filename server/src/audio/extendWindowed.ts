/**
 * Extend a clip past the model's length cap in windowed passes.
 *
 * A repaint returns the clip it was given **bit-for-bit** before the new
 * material. So the model does not need the whole take: hand it only the last
 * `window` seconds, ask for more, and everything past `window` in the result
 * is new audio that continues from exactly where the source ended. Append it
 * and repeat until the target length is reached.
 *
 * **Render past what you keep.** Each pass asks the model for a complete
 * piece, and a music model writes that piece an *ending*: ACE-Step fades the
 * last 3-6 seconds of every request to digital silence. Appending all of it
 * put ~3 s of dead air at every seam, and the next pass then had to restart
 * from silence. So every pass except the last renders `margin` seconds more
 * than it keeps and throws them away, and the next pass's tail ends before
 * that discarded margin, in the middle of the music:
 *
 *     window + stride + margin ≤ max_duration_s
 *
 * The last pass asks for exactly what is still wanted and keeps all of it, so
 * the finished take ends the way a single-shot extend of that length would.
 *
 * The cost is context, not continuity. Each pass sees only the previous tail,
 * so the join is seamless but long-range structure can drift: a fourth pass
 * has no memory of the opening. The same goes for lyrics. Every pass gets the
 * full lyrics with only `window` seconds of context, and nothing tells it how
 * far through them the song already is, so long extends tend to repeat the
 * chorus and skip later sections. Lyrics with no timing cannot be split
 * between passes reliably, so they are passed whole.
 */

import { concatAudio, frameCount, trimRange, type Audio } from "./dsp.js";

/** Seconds rendered past what a pass keeps, so the model's ending is discarded. */
export const EXTEND_MARGIN_S = 6;

export interface ExtendPlan {
  /** Seconds of the take's tail fed to each pass. */
  window: number;
  /** New seconds kept from each pass but the last. */
  stride: number;
  /** Seconds rendered past `stride` and discarded. */
  margin: number;
}

/**
 * Split a model's cap into context, new audio and discarded margin.
 *
 * The margin is `EXTEND_MARGIN_S` but never more than a tenth of the cap, so a
 * short model still makes progress. The window is the request (half the cap
 * by default), held to at least a tenth of the cap, at most what leaves a
 * tenth for the stride, and never more tail than exists.
 */
export function planExtend(capS: number, sourceS: number, requestedWindowS?: number | null): ExtendPlan {
  const margin = Math.min(EXTEND_MARGIN_S, capS * 0.1);
  const window = Math.min(
    Math.max(requestedWindowS ?? capS / 2, capS * 0.1),
    capS * 0.9 - margin,
    sourceS,
  );
  return { window, stride: capS - window - margin, margin };
}

export interface ExtendPassRequest {
  /** The take's last `window` seconds. */
  tail: Audio;
  /** Seconds the model is asked for, tail included. */
  wantS: number;
  /** 0-based pass number. */
  pass: number;
  /** Planned pass count, for progress messages. */
  passes: number;
}

/**
 * Run the passes. `generate` renders one pass and returns audio at `rate` that
 * starts with the tail it was given.
 */
export async function extendWindowed(
  source: Audio,
  rate: number,
  targetS: number,
  capS: number,
  generate: (req: ExtendPassRequest) => Promise<Audio>,
  requestedWindowS?: number | null,
  /** How many of a pass's seconds to keep, of at most `latest`. For a pass
   *  that isn't the last: its ending can start before the margin. */
  keepUntil: (result: Audio, latest: number) => number = (_, latest) => latest,
): Promise<Audio> {
  const { window, stride, margin } = planExtend(capS, frameCount(source) / rate, requestedWindowS);

  let take = source;
  const remaining = targetS - frameCount(take) / rate;
  // Every pass but the last keeps `stride`; the last keeps up to
  // `stride + margin`, since it has no ending to throw away.
  const passes = Math.max(1, Math.ceil((remaining - margin) / stride));

  for (let pass = 0; ; pass += 1) {
    const haveS = frameCount(take) / rate;
    if (haveS >= targetS - 0.01) break;

    const tail = trimRange(take, rate, haveS - window, haveS);
    const last = window + (targetS - haveS) <= capS;
    const wantS = last ? window + (targetS - haveS) : window + stride + margin;
    const result = await generate({ tail, wantS, pass, passes: Math.max(passes, pass + 1) });

    const returnedS = frameCount(result) / rate;
    // A pass that is not the last drops its margin, even when the model
    // returned less than asked: whatever it did return ends in an ending.
    const latest = last ? returnedS : Math.min(window + stride, returnedS - margin);
    // Too little new would take forever to get there.
    const keepEnd = last ? latest : Math.min(latest, Math.max(keepUntil(result, latest), window + stride / 2));
    if (keepEnd - window <= 0.01) {
      // The model returned the tail and nothing usable after it. Continuing
      // would spin, so stop with what there is.
      break;
    }
    take = concatAudio([take, trimRange(result, rate, window, keepEnd)], rate);
  }

  // The final pass can overshoot, because the model renders whole seconds of
  // its own choosing rather than stopping where asked.
  const haveS = frameCount(take) / rate;
  return haveS > targetS + 0.01 ? trimRange(take, rate, 0, targetS) : take;
}

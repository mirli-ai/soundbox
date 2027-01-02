/**
 * A long video is worked on in sections, so that a model never gets more sound
 * than it is known to manage, and a job that stops carries on from the last one
 * that was finished.
 */

import type * as dsp from "../audio/dsp.js";
import { type Piece, quietest } from "./pieces.js";

export type Section = Piece;

/** Longest section, for the splitter and the transcriber. Both were measured at this length. */
export const SECTION_S = 120;
/** A last section shorter than this joins the one before. */
const SHORTEST_S = 15;
/** Sound given to the splitter on either side of a section and then thrown away: it is worse at the ends of a clip. */
export const MARGIN_S = 2;

/** Even sections, for the splitter, which doesn't mind being cut in a word. */
export function evenSections(durationS: number): Section[] {
  const out: Section[] = [];
  for (let start_s = 0; start_s < durationS; start_s += SECTION_S) out.push({ start_s, end_s: Math.min(durationS, start_s + SECTION_S) });
  const last = out.at(-1);
  if (out.length > 1 && last!.end_s - last!.start_s < SHORTEST_S) {
    out.pop();
    out.at(-1)!.end_s = durationS;
  }
  return out;
}

/** Where a section may end, counted from its start. */
const CUT_FROM_S = 75;
const CUT_TO_S = 115;

/** Sections that end where nobody is speaking. `read` gives the speech between two times. */
export function speechSections(
  durationS: number,
  read: (startS: number, endS: number) => { audio: dsp.Audio; sampleRate: number },
): Section[] {
  const out: Section[] = [];
  let start_s = 0;
  while (durationS - start_s > SECTION_S + SHORTEST_S / 3) {
    const from = start_s + CUT_FROM_S;
    const { audio, sampleRate } = read(from, Math.min(durationS, start_s + CUT_TO_S));
    const end_s = from + quietest(audio, sampleRate);
    out.push({ start_s, end_s });
    start_s = end_s;
  }
  out.push({ start_s, end_s: durationS });
  return out;
}

/**
 * Tempos whose beats land on a set of moments, for music scored to picture.
 */

export interface TempoFit {
  bpm: number;
  /** Seconds from each moment to its nearest beat, in the order given.
   *  Negative when the beat comes first. */
  misses: number[];
  mean_s: number;
  worst_s: number;
  /** The mean miss as a share of the gap between beats: a fast tempo has a
   *  beat close to anything, so seconds alone would always favour it. */
  off: number;
}

/** How far each moment is from the nearest beat of `bpm`, counted from `start_s`. */
export function fitTempo(bpm: number, start_s: number, moments: number[], beats = 1): TempoFit {
  const step = (60 / bpm) * beats;
  const misses = moments.map((at) => {
    const offset = at - start_s;
    return Math.round(offset / step) * step - offset || 0;
  });
  const sizes = misses.map(Math.abs);
  const mean_s = sizes.reduce((a, b) => a + b, 0) / Math.max(1, sizes.length);
  return {
    bpm,
    misses,
    mean_s,
    worst_s: Math.max(0, ...sizes),
    off: mean_s / step,
  };
}

/**
 * The whole-number tempos that miss `moments` by least for
 * their beats, best first. Only the
 * best of neighbouring tempos is kept, so the list offers real choices.
 * `beats` is how far apart the beats that count are: 4 for the first of a bar.
 */
export function findTempos(
  moments: number[],
  { start_s, from = 60, to = 180, beats = 1, limit = 6 }: {
    start_s: number;
    from?: number;
    to?: number;
    beats?: number;
    limit?: number;
  },
): TempoFit[] {
  const after = moments.filter((m) => m > start_s + 0.001);
  if (after.length === 0) return [];
  const fits: TempoFit[] = [];
  for (let bpm = from; bpm <= to; bpm++) fits.push(fitTempo(bpm, start_s, after, beats));
  return fits
    .filter((f, i) => {
      const near = [fits[i - 1], fits[i + 1]];
      return near.every((n, side) => !n || (side === 0 ? f.off < n.off : f.off <= n.off));
    })
    .sort((a, b) => a.off - b.off || a.bpm - b.bpm)
    .slice(0, limit);
}

const NUMBER = String.raw`\d{2,3}(?:\.\d+)?`;
const RANGE = String.raw`${NUMBER}(?:\s*(?:-|–|—|to)\s*${NUMBER})?`;
/** "120 BPM", "90-100 bpm", "BPM: 120". */
const TEMPO = new RegExp(String.raw`\b${RANGE}[\s-]*bpm\b|\bbpm\s*[:=]?\s*${RANGE}(?![\d.]*\d)`, "gi");

/** Put a tempo in a music prompt, in place of any it already names. */
export function withTempo(prompt: string, bpm: number): string {
  const text = `${bpm} BPM`;
  const changed = prompt.replace(TEMPO, text);
  if (changed !== prompt || prompt.includes(text)) return changed;
  return prompt.trim() ? `${prompt.trim().replace(/,$/, "")}, ${text}` : text;
}

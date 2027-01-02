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
}

/** How far each moment is from the nearest beat of `bpm`, counted from `start_s`. */
export function fitTempo(bpm: number, start_s: number, moments: number[], beats = 1): TempoFit {
  const step = (60 / bpm) * beats;
  const misses = moments.map((at) => {
    const offset = at - start_s;
    return Math.round(offset / step) * step - offset || 0;
  });
  const sizes = misses.map(Math.abs);
  return {
    bpm,
    misses,
    mean_s: sizes.reduce((a, b) => a + b, 0) / Math.max(1, sizes.length),
    worst_s: Math.max(0, ...sizes),
  };
}

/**
 * The whole-number tempos that miss `moments` by least, best first. Only the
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
      return near.every((n, side) => !n || (side === 0 ? f.mean_s < n.mean_s : f.mean_s <= n.mean_s));
    })
    .sort((a, b) => a.mean_s - b.mean_s || a.worst_s - b.worst_s || a.bpm - b.bpm)
    .slice(0, limit);
}

/** Put a tempo in a music prompt, in place of any it already names. */
export function withTempo(prompt: string, bpm: number): string {
  const text = `${bpm} BPM`;
  const named = /\b\d{2,3}(?:\.\d+)?\s*bpm\b/i;
  if (named.test(prompt)) return prompt.replace(named, text);
  return prompt.trim() ? `${prompt.trim().replace(/,$/, "")}, ${text}` : text;
}

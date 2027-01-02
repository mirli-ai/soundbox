/** Which stills a filmstrip needs, and how many it keeps. */

/** Spacings between stills, in seconds. Each is at most 2.5 times the last, so
 *  a small zoom mostly reuses what is already decoded. */
const STEPS = [0.04, 0.1, 0.25, 0.5, 1, 2, 5, 10, 15, 30, 60];

export interface Still {
  /** Pixels from the start of the video. */
  left: number;
  at_s: number;
}

/**
 * Tiles of a fixed width covering `from` to `to` pixels, each showing a time
 * near its middle.
 */
export function stillTimes({
  from,
  to,
  tile,
  pxPerSecond,
  durationS,
}: {
  from: number;
  to: number;
  tile: number;
  pxPerSecond: number;
  durationS: number;
}): Still[] {
  const end = Math.min(to, durationS * pxPerSecond);
  const tileS = tile / pxPerSecond;
  const step = STEPS.filter((s) => s <= tileS / 2).at(-1) ?? STEPS[0]!;
  const out: Still[] = [];
  for (let i = Math.max(0, Math.floor(from / tile)); i * tile < end; i++) {
    const middle = (i + 0.5) * tileS;
    const at = Math.min(Math.round(middle / step) * step, Math.max(0, durationS - 0.05));
    out.push({ left: i * tile, at_s: Math.round(at * 1000) / 1000 });
  }
  return out;
}

/** Mark entries of a map used as a cache as in use, so they are dropped last. */
export function lruTouch<K, V>(map: Map<K, V>, keys: readonly K[]): void {
  for (const key of keys) {
    const value = map.get(key);
    if (value === undefined) continue;
    map.delete(key);
    map.set(key, value);
  }
}

/** Add to a map used as a cache, dropping the oldest past `limit`. */
export function lruSet<K, V>(map: Map<K, V>, key: K, value: V, limit: number, drop: (value: V) => void): void {
  const old = map.get(key);
  if (old !== undefined) {
    map.delete(key);
    drop(old);
  }
  map.set(key, value);
  for (const [k, v] of map) {
    if (map.size <= limit) break;
    map.delete(k);
    drop(v);
  }
}

/** What a sound's stems are called, which of them belong together, and which
 *  of them a balance lets through. */

import type { Model, Sound, StemLevel } from "@/lib/api";

/** Whatever these made is a stem; every other child of a sound is an edit. */
export function separatorIds(models: readonly Model[] | undefined): Set<string> {
  return new Set([...(models ?? []).filter((m) => m.task === "sep").map((m) => m.id), "mirli-stereo"]);
}

/** Just the stem, not the whole "{source name} (vocals)": the source is
 *  already named by the page. */
export function stemLabel(sound: Pick<Sound, "name">): string {
  return /\(([^()]+)\)\s*$/.exec(sound.name)?.[1] ?? sound.name;
}

/** Stems in the order a mixer lays them out, whatever order they were
 *  written in: the voice on top, the leftovers at the bottom. */
const STEM_ORDER = ["vocals", "drums", "bass", "guitar", "piano", "other", "rest"];
function stemRank(sound: Sound): number {
  const at = STEM_ORDER.indexOf(stemLabel(sound).toLowerCase());
  return at === -1 ? STEM_ORDER.length : at;
}

/** One split writes its stems back to back; a gap longer than this between two
 *  stems means they came from different splits. */
const SAME_SPLIT_MS = 10_000;

/**
 * The stems that add up to the track, out of everything it was ever split
 * into. A track split twice has two of each, and playing them all would double
 * it, so the newest of each name is kept, from the separator used last: two
 * separators cut a track along different lines, and their stems do not add up.
 *
 * "rest" is the sum of the stems its split left out, so it only goes with the
 * stems of that split: beside an older "drums" it would double the drums.
 * After a newer split it is dropped for the stems themselves.
 */
export function currentStems(stems: readonly Sound[]): Sound[] {
  const newestFirst = [...stems].sort((a, b) => b.created_at.localeCompare(a.created_at));
  const restIsNewest = newestFirst[0] !== undefined && stemLabel(newestFirst[0]) === "rest";
  const kept = new Map<string, Sound>();
  let previous: number | null = null;
  for (const stem of newestFirst) {
    if (stem.model !== newestFirst[0].model) continue;
    const name = stemLabel(stem).toLowerCase();
    const at = Date.parse(stem.created_at);
    if (restIsNewest && previous !== null && previous - at > SAME_SPLIT_MS) break;
    previous = at;
    if (kept.has(name) || (name === "rest" && !restIsNewest)) continue;
    kept.set(name, stem);
  }
  return [...kept.values()].reverse().sort((a, b) => stemRank(a) - stemRank(b));
}

/** The faders of the studio's lanes, so a balance fits them unchanged. */
export const FADER_MIN_DB = -30;
export const FADER_MAX_DB = 6;

export type StemLevels = Record<string, Omit<StemLevel, "sound_id">>;

const UNITY: Omit<StemLevel, "sound_id"> = { gain_db: 0, muted: false, soloed: false };

export function levelOf(levels: StemLevels, id: string): Omit<StemLevel, "sound_id"> {
  return levels[id] ?? UNITY;
}

export function toStemLevels(stems: readonly Sound[], levels: StemLevels): StemLevel[] {
  return stems.map((s) => ({ sound_id: s.id, ...levelOf(levels, s.id) }));
}

/** Each stem's linear gain, 0 when it is not heard. Solo wins over mute, as on
 *  the studio's lanes. */
export function stemGains(levels: readonly StemLevel[]): Map<string, number> {
  const soloing = levels.some((l) => l.soloed);
  return new Map(
    levels.map((l) => [l.sound_id, (soloing ? l.soloed : !l.muted) ? 10 ** (l.gain_db / 20) : 0]),
  );
}

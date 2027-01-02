/**
 * Which of a track's stems belong together, out of everything it was ever split
 * into. A track split twice has two of each, and playing them all would double
 * it. The sound page, the server and the mock all choose with this, so it
 * imports nothing.
 */

export interface SplitStem {
  name: string;
  model: string;
  created_at: string;
  /** Shared by the stems one split wrote. Null on stems made before it was
   *  recorded. */
  split_id?: string | null;
}

/**
 * Whether a sound made from another is a stem of it. A separator's model is
 * not enough: a master, and a stem that was cleaned or edited, keep the model
 * of what they were made from. `parentModel` is the model of that sound.
 */
export function isStemOf(
  child: Pick<SplitStem, "model" | "split_id"> & { mastering?: unknown },
  parentModel: string | null | undefined,
  separators: ReadonlySet<string>,
): boolean {
  if (!separators.has(child.model) || child.mastering) return false;
  // A stem can be split again, and a split says so. Without one, what came
  // from a stem is a version of it.
  return Boolean(child.split_id) || !separators.has(parentModel ?? "");
}

/** Ends the `split_id` of a split that threw stems away, so its stems do not
 *  add up to the track. */
export const PARTIAL_SPLIT = ":part";

/** For stems with no `split_id`: a longer gap than this between two of them
 *  means two splits. Writing one long stem can take more than a minute. */
const OLD_SPLIT_MS = 120_000;

/** The order a mixer lays stems out: the voice on top, the leftovers at the
 *  bottom. */
const STEM_ORDER = ["vocals", "drums", "bass", "guitar", "piano", "other", "rest"];

/** "Take 3 (vocals)" is the vocals stem of Take 3. A renamed stem is its name. */
function label(stem: SplitStem): string {
  return (/\(([^()]+)\)\s*$/.exec(stem.name)?.[1] ?? stem.name).toLowerCase();
}

function rank(stem: SplitStem): number {
  const at = STEM_ORDER.indexOf(label(stem));
  return at === -1 ? STEM_ORDER.length : at;
}

/** The stems grouped by the split that wrote them, newest split first. */
function splitsOf<T extends SplitStem>(newestFirst: readonly T[]): T[][] {
  const splits: T[][] = [];
  const byId = new Map<string, T[]>();
  let old: T[] | null = null;
  let previous = 0;
  for (const stem of newestFirst) {
    if (stem.split_id) {
      let split = byId.get(stem.split_id);
      if (!split) {
        split = [];
        byId.set(stem.split_id, split);
        splits.push(split);
      }
      split.push(stem);
      continue;
    }
    // An old stem, so work it out: a split has one separator and one stem of
    // each name, writes "rest" last, and writes its stems one after another.
    const name = label(stem);
    const at = Date.parse(stem.created_at);
    if (
      !old ||
      old[0].model !== stem.model ||
      name === "rest" ||
      previous - at > OLD_SPLIT_MS ||
      old.some((s) => label(s) === name)
    ) {
      old = [];
      splits.push(old);
    }
    old.push(stem);
    previous = at;
  }
  return splits;
}

/** Whether a split's stems add up to the whole track. Old stems do not say, so
 *  a leftovers stem, a two-way pair's second half or four stems count. */
function isWhole(split: readonly SplitStem[]): boolean {
  const id = split[0].split_id;
  if (id) return !id.endsWith(PARTIAL_SPLIT);
  return split.length >= 4 || split.some((s) => ["rest", "instrumental", "sides"].includes(label(s)));
}

/**
 * The newest split that covers the whole track. A later split that kept only
 * some stems does not replace it. When no split covers the track, the newest
 * stem of each name from the separator used last.
 */
export function currentStems<T extends SplitStem>(stems: readonly T[]): T[] {
  const newestFirst = [...stems].sort((a, b) => b.created_at.localeCompare(a.created_at));
  let picked = splitsOf(newestFirst).find(isWhole);
  if (!picked) {
    const byName = new Map<string, T>();
    for (const stem of newestFirst) {
      if (stem.model === newestFirst[0].model && !byName.has(label(stem))) byName.set(label(stem), stem);
    }
    picked = [...byName.values()];
  }
  // Stems of one name, or of no known one, in the order they were written.
  return [...picked].reverse().sort((a, b) => rank(a) - rank(b));
}

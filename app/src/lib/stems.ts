/** What a sound's stems are called, which of them belong together, and which
 *  of them a balance lets through. */

import { getText } from "@/i18n/app";
import { exportText } from "@/i18n/en/app/export";
import type { Model, Sound, StemLevel } from "@/lib/api";

export { currentStems, isStemOf } from "../../../server/src/stem-set";

/** Whatever these made is a stem; every other child of a sound is an edit. */
export function separatorIds(models: readonly Model[] | undefined): Set<string> {
  return new Set([...(models ?? []).filter((m) => m.task === "sep").map((m) => m.id), "mirli-stereo"]);
}

/** Just the stem, not the whole "{source name} (vocals)": the source is
 *  already named by the page. */
export function stemLabel(sound: Pick<Sound, "name">): string {
  return /\(([^()]+)\)\s*$/.exec(sound.name)?.[1] ?? sound.name;
}

/** A stem's name in the app's language, or as it is when it has none. */
export function stemName(name: string): string {
  const key = name.toLowerCase();
  const names: Record<string, string> = getText(exportText).stems.names;
  const word = names[key === "other" ? "remaining" : key];
  return word === undefined || word === key ? name : word;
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

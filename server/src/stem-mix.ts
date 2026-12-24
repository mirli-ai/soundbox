/**
 * A sound's stems, mixed and packed without opening the studio.
 *
 * The balance is a fader, mute and solo per stem, the same three controls a
 * studio lane has, and it is rendered by the story mixdown
 * (./audiobook/export-mix.ts) with one lane per stem. So a balance saved from
 * the sound page and the same balance on the studio's lanes are one sum.
 */

import { randomUUID } from "node:crypto";
import { createReadStream } from "node:fs";
import { rm } from "node:fs/promises";
import { join } from "node:path";
import type { Readable } from "node:stream";

import * as dsp from "./audio/dsp.js";
import { type MixPlan, renderMixLanes, runLaneBusses, sumLanes } from "./audiobook/export-mix.js";
import { writeZip } from "./audiobook/export-zip.js";
import type { StemLevel } from "./schemas.js";

/** Solo wins over mute, as on the studio's tracks (`MirliService.trackGains`). */
export function audibleLevels<T extends Pick<StemLevel, "muted" | "soloed">>(levels: readonly T[]): T[] {
  const soloing = levels.some((l) => l.soloed);
  return levels.filter((l) => (soloing ? l.soloed : !l.muted));
}

/** The highest sample a saved mix may reach: -0.1 dBFS, the ceiling
 *  `dsp.normalizeLoudness` keeps to. */
const PEAK_CEILING = 0.9885;

/**
 * Sum the stems at their gains, all starting at zero. Nothing is normalised,
 * so unity faders give the plain sum. Only a sum that would clip is turned
 * down, by one gain over the whole mix, so the balance stays as it was set.
 */
export function mixStems(stems: { path: string; gain_db: number }[]): { audio: dsp.Audio; sampleRate: number } {
  const { lanes, sampleRate } = renderMixLanes({
    clips: stems.map((s, lane) => ({
      path: s.path,
      start_s: 0,
      lane,
      trim_start_s: 0,
      length_s: null,
      fade_in_s: 0,
      fade_out_s: 0,
      gain_db: 0,
    })),
  });
  const faders: MixPlan["lanes"] = stems.map((s, lane) => [lane, { devices: [], gain_db: s.gain_db }]);
  const bussed = runLaneBusses(lanes, faders, sampleRate).lanes;
  // `sumLanes` clips, so the headroom has to be made before it.
  const peak = summedPeak([...bussed.values()]);
  if (peak > 1) {
    const down = 20 * Math.log10(PEAK_CEILING / peak);
    for (const [lane, audio] of bussed) bussed.set(lane, dsp.applyGainDb(audio, down));
  }
  return { audio: sumLanes(bussed), sampleRate };
}

/** The highest sample of the lanes' sum. `layLanes` gives every lane the same
 *  length and channel count. */
function summedPeak(lanes: dsp.Audio[]): number {
  let peak = 0;
  for (let ch = 0; ch < (lanes[0]?.length ?? 0); ch++) {
    for (let f = 0; f < lanes[0][ch].length; f++) {
      let sum = 0;
      for (const lane of lanes) sum += lane[ch][f];
      peak = Math.max(peak, Math.abs(sum));
    }
  }
  return peak;
}

/** "Take 3 (vocals)" is the vocals stem of Take 3. */
export function stemLabel(name: string): string {
  return /\(([^()]+)\)\s*$/.exec(name)?.[1] ?? name;
}

/** A name every file system takes. */
export function fileSafe(name: string, fallback: string): string {
  // Cut by code point, and no half of a pair: `encodeURIComponent` throws on one.
  const safe = name.replace(/[<>:"/\\|?*\u0000-\u001f\p{Surrogate}]+/gu, "_");
  return Array.from(safe).slice(0, 120).join("").replace(/[. ]+$/, "").trim() || fallback;
}

/** One zip name per stem; a second "vocals" becomes "vocals 2". */
export function zipNames(names: readonly string[]): string[] {
  const used = new Set<string>();
  return names.map((name) => {
    const base = fileSafe(stemLabel(name), "stem");
    let candidate = base;
    for (let n = 2; used.has(candidate.toLowerCase()); n += 1) candidate = `${base} ${n}`;
    used.add(candidate.toLowerCase());
    return `${candidate}.wav`;
  });
}

/** Zip the files into `dir` and stream the result; the zip is deleted once it
 *  has been sent, or the client has gone. */
export async function zipStems(
  files: { name: string; path: string }[],
  dir: string,
): Promise<{ stream: Readable; size: number }> {
  const path = join(dir, `stems-${randomUUID()}.zip`);
  const names = zipNames(files.map((f) => f.name));
  try {
    const size = await writeZip(path, files.map((f, i) => ({ name: names[i], source: f.path })));
    const stream = createReadStream(path);
    stream.once("close", () => void rm(path, { force: true }).catch(() => {}));
    return { stream, size };
  } catch (exc) {
    await rm(path, { force: true }).catch(() => {});
    throw exc;
  }
}

/**
 * The story mixdown as a plan plus a pure renderer, so the expensive half can
 * run on the export worker.
 *
 * `MirliService.planMix` reads the database: which clips are audible, their
 * files, trims, gains, fades and crossfades, and which lanes are beds and how
 * they duck. `renderMixLanes` then does the file reading and DSP with no
 * database at all. `MirliService.mixStory` (and through it `exportStory`)
 * runs both in-process; audiobook export runs the renderer on the worker.
 *
 * Each lane is a bus, in the order the studio plays it (app/src/lib/
 * device-chain.ts): its clips sum, its device rack runs over the sum, then its
 * fader. Device tails ring on past the last clip until they fall silent.
 *
 * Reading clips was the slow part: wavefile's float conversion took about a
 * quarter of a second per 9-second clip, a minute and a half for an hour-long
 * chapter. `readWavFast` decodes plain PCM and float WAV directly, with the
 * same scaling wavefile uses (checked sample for sample in the tests), and
 * hands anything else to wavefile.
 */

import { readFileSync } from "node:fs";

import { type DuckOptions, applyDucking } from "../audio/duck.js";
import * as dsp from "../audio/dsp.js";
import * as rack from "../audio/rack.js";
import type { DeviceSpec } from "../devices.js";
import { repeatLoop } from "../audio/loop.js";
import type { LoopPoints } from "../schemas.js";

/** One audible clip, everything the renderer needs to place it. */
export interface PlannedClip {
  path: string;
  start_s: number;
  lane: number;
  /** Seconds into the source where the clip starts. */
  trim_start_s: number;
  /** Seconds the clip plays, or null for the rest of the file. */
  length_s: number | null;
  fade_in_s: number;
  fade_out_s: number;
  /** The clip's own gain. The track's gain is its lane's `gain_db` in
   *  `MixPlan.lanes`, applied after the lane's devices. */
  gain_db: number;
  /** The sound's loop, which a clip longer than what is left of it repeats. */
  loop?: LoopPoints | null;
}

/** A lane's insert chain (bypassed devices already left out) and fader. */
export interface PlannedLane {
  devices: DeviceSpec[];
  gain_db: number;
}

export interface MixPlan {
  clips: PlannedClip[];
  /** Bed lanes and their ducking (null = not ducked). Empty when the story
   *  is not an audiobook chapter or has no beds. */
  beds: [lane: number, duck: DuckOptions | null][];
  includeBeds: boolean;
  /** Per-lane devices and fader. A lane missing here has neither. */
  lanes?: [lane: number, bus: PlannedLane][];
}

/* ---------------------------------------------------------------- busses */

/**
 * Run each lane's devices over its bus, then its fader. Returns the lanes and
 * where the dry mix ends, for `dsp.trimTail` to cut the device tails back to
 * once they fall silent.
 */
export function runLaneBusses(
  lanes: Map<number, dsp.Audio>,
  busses: MixPlan["lanes"],
  sampleRate: number,
): { lanes: Map<number, dsp.Audio>; dryFrames: number } {
  let dryFrames = 0;
  for (const audio of lanes.values()) dryFrames = Math.max(dryFrames, dsp.frameCount(audio));
  const byLane = new Map(busses ?? []);
  const out = new Map<number, dsp.Audio>();
  for (const [index, audio] of lanes) {
    const bus = byLane.get(index);
    let result = audio;
    if (bus && bus.devices.length > 0) {
      result = rack.renderChain(dsp.padEnd(result, rack.chainTailS(bus.devices), sampleRate), sampleRate, bus.devices);
    }
    if (bus?.gain_db) result = dsp.applyGainDb(result, bus.gain_db);
    out.set(index, result);
  }
  return { lanes: out, dryFrames };
}

/* ------------------------------------------------------------- decoding */

/**
 * Decode a WAV file to channels-first float32, scaled like wavefile's
 * `toBitDepth("32f")`: negative integers over 2^(n-1), positive over
 * 2^(n-1) - 1. Handles 8/16/24/32-bit PCM and 32/64-bit float, plain or
 * WAVE_FORMAT_EXTENSIBLE; anything else goes to `dsp.decodeWav`.
 */
export function decodeWavFast(bytes: Buffer): { audio: dsp.Audio; sampleRate: number } {
  if (bytes.length < 12 || bytes.toString("ascii", 0, 4) !== "RIFF" || bytes.toString("ascii", 8, 12) !== "WAVE") {
    return dsp.decodeWav(bytes);
  }
  let o = 12;
  let fmt: { format: number; channels: number; rate: number; bits: number } | null = null;
  let data: { start: number; size: number } | null = null;
  while (o + 8 <= bytes.length) {
    const id = bytes.toString("ascii", o, o + 4);
    const size = bytes.readUInt32LE(o + 4);
    const body = o + 8;
    if (id === "fmt ") {
      let format = bytes.readUInt16LE(body);
      if (format === 0xfffe && size >= 26) format = bytes.readUInt16LE(body + 24);
      fmt = {
        format,
        channels: bytes.readUInt16LE(body + 2),
        rate: bytes.readUInt32LE(body + 4),
        bits: bytes.readUInt16LE(body + 14),
      };
    } else if (id === "data") {
      data = { start: body, size: Math.min(size, bytes.length - body) };
      break;
    }
    o = body + size + (size & 1);
  }
  if (!fmt || !data) return dsp.decodeWav(bytes);
  const { format, channels, bits } = fmt;
  const width = bits / 8;
  const known = (format === 1 && [8, 16, 24, 32].includes(bits)) || (format === 3 && (bits === 32 || bits === 64));
  if (!known || channels < 1) return dsp.decodeWav(bytes);
  const frames = Math.floor(data.size / (width * channels));
  const audio: dsp.Audio = Array.from({ length: channels }, () => new Float32Array(frames));
  let p = data.start;
  const half = 2 ** (bits - 1);
  for (let i = 0; i < frames; i++) {
    for (let c = 0; c < channels; c++) {
      let v: number;
      if (format === 3) v = bits === 32 ? bytes.readFloatLE(p) : bytes.readDoubleLE(p);
      else if (bits === 8) {
        const u = bytes[p] - 128;
        v = u < 0 ? u / 128 : u / 127;
      } else {
        const n = bits === 16 ? bytes.readInt16LE(p) : bits === 24 ? bytes.readIntLE(p, 3) : bytes.readInt32LE(p);
        v = n < 0 ? n / half : n / (half - 1);
      }
      audio[c][i] = v;
      p += width;
    }
  }
  return { audio, sampleRate: fmt.rate };
}

export function readWavFast(path: string): { audio: dsp.Audio; sampleRate: number } {
  return decodeWavFast(readFileSync(path));
}

/* ---------------------------------------------------------------- lanes */

/**
 * Lay placed clips into one buffer per track, every lane the same length and
 * channel count, unclipped.
 */
export function layLanes(
  placed: { audio: dsp.Audio; startS: number; lane: number }[],
  sampleRate: number,
): Map<number, dsp.Audio> {
  const present = placed.filter((c) => c.audio.length > 0 && dsp.frameCount(c.audio) > 0);
  const lanes = new Map<number, dsp.Audio>();
  if (present.length === 0) return lanes;
  const channels = Math.max(...present.map((c) => c.audio.length));
  const offsets = present.map((c) => Math.max(0, Math.round(c.startS * sampleRate)));
  const total = Math.max(...present.map((c, i) => offsets[i] + dsp.frameCount(c.audio)));
  present.forEach((c, i) => {
    let lane = lanes.get(c.lane);
    if (!lane) {
      lane = Array.from({ length: channels }, () => new Float32Array(total));
      lanes.set(c.lane, lane);
    }
    const frames = dsp.frameCount(c.audio);
    for (let ch = 0; ch < channels; ch++) {
      // Mono into stereo duplicates channel 0, as mixTimeline does.
      const src = c.audio[Math.min(ch, c.audio.length - 1)];
      const dst = lane[ch];
      for (let f = 0; f < frames; f++) dst[offsets[i] + f] += src[f];
    }
  });
  return lanes;
}

/** Sum lane buffers in track order and clip, as `mixTimeline` does. */
export function sumLanes(lanes: Map<number, dsp.Audio>): dsp.Audio {
  const list = [...lanes.entries()].sort((a, b) => a[0] - b[0]).map(([, a]) => a);
  if (list.length === 0) return [new Float32Array(0)];
  const channels = Math.max(...list.map((a) => a.length));
  const frames = Math.max(...list.map((a) => dsp.frameCount(a)));
  const out: dsp.Audio = Array.from({ length: channels }, () => new Float32Array(frames));
  for (const lane of list) {
    for (let ch = 0; ch < channels; ch++) {
      const src = lane[Math.min(ch, lane.length - 1)];
      const dst = out[ch];
      for (let f = 0; f < src.length; f++) dst[f] += src[f];
    }
  }
  return dsp.clip(out);
}

/**
 * Duck bed lanes under lane 0, or drop them. The same rule as soundscape's
 * `BedService.duckChapterLanes`, taking the bed list as data so it can run
 * without the database.
 */
export function duckLanes(
  lanes: Map<number, dsp.Audio>,
  beds: MixPlan["beds"],
  sampleRate: number,
  includeBeds: boolean,
): Map<number, dsp.Audio> {
  if (beds.length === 0) return lanes;
  const bedMap = new Map(beds);
  const narration = lanes.get(0) ?? [new Float32Array(0)];
  const out = new Map<number, dsp.Audio>();
  for (const [lane, audio] of lanes) {
    if (!bedMap.has(lane)) {
      out.set(lane, audio);
      continue;
    }
    if (!includeBeds) continue;
    const duck = bedMap.get(lane);
    out.set(lane, duck ? applyDucking(audio, narration, { ...duck, sampleRate }) : audio);
  }
  return out;
}

/* --------------------------------------------------------------- render */

export class EmptyMixError extends Error {}

/**
 * What a clip plays of its source, at the mix's rate: `lengthS` from `fromS`
 * (the rest of it when null), or the sound's loop repeated when the clip is
 * longer than what is left. Null when nothing is left.
 *
 * A loop is repeated at the source's own rate and resampled afterwards:
 * resampling first treats the file's edges as silence, which puts a click at
 * every seam.
 */
export function clipAudio(
  source: { audio: dsp.Audio; sampleRate: number },
  sampleRate: number,
  fromS: number,
  lengthS: number | null,
  loop?: LoopPoints | null,
): dsp.Audio | null {
  const atMixRate = (a: dsp.Audio): dsp.Audio =>
    source.sampleRate === sampleRate ? a : dsp.resampleAudio(a, source.sampleRate, sampleRate);
  const sourceS = dsp.frameCount(source.audio) / source.sampleRate;
  if (loop && lengthS !== null && fromS + lengthS > sourceS + 0.001) {
    return atMixRate(repeatLoop(source.audio, source.sampleRate, loop, fromS, lengthS));
  }
  const audio = atMixRate(source.audio);
  if (fromS <= 0 && lengthS === null) return audio;
  const full = dsp.frameCount(audio) / sampleRate;
  const to = lengthS === null ? full : Math.min(full, fromS + lengthS);
  if (to <= fromS) return null;
  return fromS > 0 || to < full ? dsp.trimRange(audio, sampleRate, fromS, to) : audio;
}

/**
 * Read, trim, fade and place every planned clip. Everything mixes at the rate
 * of the first clip with sound in it: a silent one has only the rate its model
 * is listed with.
 */
export function renderMixLanes(
  plan: Pick<MixPlan, "clips">,
  read: (path: string) => { audio: dsp.Audio; sampleRate: number } = readWavFast,
): { lanes: Map<number, dsp.Audio>; sampleRate: number } {
  const placed: { audio: dsp.Audio; startS: number; lane: number }[] = [];
  const opening = new Map<PlannedClip, ReturnType<typeof read>>();
  let sampleRate = 0;
  for (const c of plan.clips) {
    const clip = read(c.path);
    opening.set(c, clip);
    sampleRate ||= clip.sampleRate;
    if (!clip.audio.some((ch) => ch.some((v) => v !== 0))) continue;
    sampleRate = clip.sampleRate;
    break;
  }
  for (const c of plan.clips) {
    const clip = opening.get(c) ?? read(c.path);
    opening.delete(c);
    // What plays is `length_s` of the source from `trim_start_s`; a trim
    // that leaves nothing drops the clip.
    const audio = clipAudio(clip, sampleRate, c.trim_start_s, c.length_s, c.loop);
    if (audio === null) continue;
    const faded = c.fade_in_s > 0 || c.fade_out_s > 0 ? dsp.applyFades(audio, sampleRate, c.fade_in_s, c.fade_out_s) : audio;
    placed.push({ audio: c.gain_db ? dsp.applyGainDb(faded, c.gain_db) : faded, startS: c.start_s, lane: c.lane });
  }
  if (placed.length === 0) throw new EmptyMixError("Nothing to export: every line's audio is missing from disk.");
  return { lanes: layLanes(placed, sampleRate), sampleRate };
}

/** The whole mixdown from a plan, devices run and beds ducked: what the
 *  worker runs. */
export function renderMix(plan: MixPlan, read = readWavFast): { audio: dsp.Audio; sampleRate: number } {
  const rendered = renderMixLanes(plan, read);
  const { sampleRate } = rendered;
  const { lanes, dryFrames } = runLaneBusses(rendered.lanes, plan.lanes, sampleRate);
  const mixed = sumLanes(duckLanes(lanes, plan.beds, sampleRate, plan.includeBeds));
  return { audio: dsp.trimTail(mixed, dryFrames), sampleRate };
}

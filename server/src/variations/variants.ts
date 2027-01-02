/**
 * Variants of a sound: small random changes of pitch, level and tone, with no
 * model. The result is close enough to be the same object hit again.
 *
 * Pitch moves with speed, as when an engine changes a source's pitch. The
 * studio's pitch shift keeps the length, but it works on overlapping windows,
 * which smears the attack a footstep or a shot is made of.
 */

import { setImmediate as nextTick } from "node:timers/promises";

import { z } from "zod";

import * as dsp from "../audio/dsp.js";
import { ModelError } from "../errors.js";
import type { Sound } from "../schemas.js";
import type { MirliService } from "../service.js";
import { resampleExact } from "../soundExport/encode.js";
import type { VariationSet } from "./store.js";

/** Longer sounds are beds and music, not one-shots, and would take a while. */
export const MAX_VARIANT_SOURCE_S = 60;
export const MAX_VARIANTS = 16;
/** Above this the tone control turns the sound brighter or darker. */
const TONE_HZ = 3000;

/** Shared with the MCP tool, whose callers read the descriptions. */
export const variantShape = {
  count: z.number().int().min(1).max(MAX_VARIANTS).default(4),
  pitch_semitones: z.number().min(0).max(12).default(1).describe("The most each may move, up or down."),
  volume_db: z.number().min(0).max(12).default(2).describe("The most each may move, up or down."),
  tone_db: z.number().min(0).max(12).default(3).describe("Brighter or darker above 3 kHz, by up to this much."),
  seed: z.number().int().min(0).max(0xffffffff).nullish().describe("The same seed makes the same variations."),
};

export const variantRequestSchema = z
  .object(variantShape)
  .refine((r) => r.pitch_semitones > 0 || r.volume_db > 0 || r.tone_db > 0, {
    message: "Raise pitch_semitones, volume_db or tone_db above 0, or every variation would be the same.",
  });

export type VariantRequest = z.infer<typeof variantRequestSchema>;

export interface VariantChange {
  pitch_semitones: number;
  volume_db: number;
  tone_db: number;
}

/** mulberry32: small, and the same everywhere. */
function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One value per variant from `low` to `high`: the range is cut into as many
 *  parts as there are variants and each gets its own, so no two come out alike. */
function spread(count: number, low: number, high: number, rand: () => number): number[] {
  const values = Array.from({ length: count }, (_, i) => low + ((i + rand()) / count) * (high - low));
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [values[i], values[j]] = [values[j]!, values[i]!];
  }
  return values;
}

const round = (v: number): number => Math.round(v * 100) / 100;

/** What each variant gets. `headroomDb` is how far the sound can be turned up. */
export function planVariants(req: VariantRequest, headroomDb: number, seed: number): VariantChange[] {
  const rand = random(seed);
  const pitch = spread(req.count, -req.pitch_semitones, req.pitch_semitones, rand);
  // A sound already at full level can only get quieter.
  const loudest = Math.min(req.volume_db, Math.max(0, headroomDb));
  const volume = spread(req.count, -req.volume_db, loudest, rand);
  const tone = spread(req.count, -req.tone_db, req.tone_db, rand);
  return pitch.map((p, i) => ({
    pitch_semitones: round(p),
    volume_db: round(volume[i]!),
    tone_db: round(tone[i]!),
  }));
}

export function applyVariant(audio: dsp.Audio, sampleRate: number, change: VariantChange): dsp.Audio {
  let a = audio;
  if (change.pitch_semitones) {
    // Whole rates, so the resampler's table stays small. Within 0.9 cents.
    a = resampleExact(a, Math.round(1000 * 2 ** (change.pitch_semitones / 12)), 1000);
  }
  if (change.tone_db) a = dsp.highShelf(a, sampleRate, TONE_HZ, change.tone_db);
  if (change.volume_db) a = dsp.applyGainDb(a, change.volume_db);
  // A brighter or resampled copy can peak higher. Never past full scale, and
  // never past the original when that was already hotter than the ceiling.
  return dsp.limitTruePeak(a, Math.min(0, Math.max(dsp.TRUE_PEAK_CEILING_DB, 20 * Math.log10(dsp.truePeak(audio)))));
}

export interface MadeVariants {
  seed: number;
  /** The set they went into, with the source. */
  set: VariationSet;
  variants: { sound: Sound; change: VariantChange }[];
}

/** Save variants of a sound and put them in a set with it: `setId`, or a new
 *  one named after the sound. Null when there is no such sound. */
export async function makeVariants(
  svc: MirliService,
  soundId: string,
  req: VariantRequest,
  setId?: string,
): Promise<MadeVariants | null> {
  const source = svc.db.getVisibleSound(soundId);
  const path = source && svc.absolutePath(soundId);
  if (!source || !path) return null;
  if (source.duration_s > MAX_VARIANT_SOURCE_S) {
    throw new ModelError(`Variations are for sounds up to ${MAX_VARIANT_SOURCE_S} s. This one is ${Math.round(source.duration_s)} s.`);
  }
  // Before any audio is written.
  if (setId !== undefined) svc.db.variationSets.checkRoom(setId, [soundId], req.count);
  const { audio, sampleRate } = dsp.readWav(path);
  const peak = dsp.truePeak(audio);
  if (peak === 0) throw new ModelError("This sound is silent, so its variations would be too.");
  const seed = req.seed ?? Math.floor(Math.random() * 0x100000000);
  const plan = planVariants(req, dsp.TRUE_PEAK_CEILING_DB - 20 * Math.log10(peak), seed);
  // A variation of a variation is another variation of the same sound.
  const base = source.name.replace(/ \((?:variant|variation) \d+\)$/, "");
  const variants: MadeVariants["variants"] = [];
  try {
    for (const [i, change] of plan.entries()) {
      // The audio work is synchronous; let other requests in between.
      await nextTick();
      if (svc.getSound(source.id) === null) throw new ModelError("The original was deleted while its variations were being made.");
      const sound = svc.saveDerived(source, applyVariant(audio, sampleRate, change), sampleRate, {
        name: `${base} (variation ${i + 1})`,
        project_id: source.project_id,
        voice_id: source.voice_id,
      });
      variants.push({ sound, change });
    }
    const ids = [source.id, ...variants.map((v) => v.sound.id)];
    const sets = svc.db.variationSets;
    const set = (setId === undefined ? null : sets.add(setId, ids)) ?? sets.create(base, ids);
    return { seed, set, variants };
  } catch (exc) {
    // All of them, in their set, or none.
    for (const { sound } of variants) await svc.discardSound(sound.id);
    throw exc;
  }
}

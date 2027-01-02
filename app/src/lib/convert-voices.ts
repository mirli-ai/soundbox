/**
 * Where the Convert vocals page gets its voices from.
 *
 * A voice to sing in can come from three places, and they need different
 * models: a cloned voice is a reference clip, which only a zero-shot model
 * (Seed-VC) can use; a trained voice is an RVC checkpoint made from your
 * recordings; and RVC also ships a few voices of its own. Each source is one
 * entry in `VOICE_SOURCES`, so adding a kind of voice is adding an entry,
 * and the page never has to know which model goes with which voice.
 *
 * Pure: no React, no fetching. Tested from server/test/convertVoices.test.ts.
 */

import { getText } from "@/i18n/app";
import { singingText } from "@/i18n/en/app/singing";
import type { ConvertRequest, Model, Voice } from "@/lib/api";

export type VoiceSourceId = "trained" | "clone" | "model";

/** One voice the page can offer, with everything the request needs. */
export interface ConvertVoice {
  /** Stable across reloads: what favourites and the selection remember. */
  key: string;
  label: string;
  source: VoiceSourceId;
  /** The model that will render it. */
  model: Model;
  /** The saved voice behind it, for its avatar. Absent for a model's own. */
  voice?: Voice;
  request: Pick<ConvertRequest, "model" | "voice_id" | "model_voice">;
}

export interface VoiceSource {
  id: VoiceSourceId;
  title: string;
  list: (models: Model[], voices: Voice[]) => ConvertVoice[];
}

function ready(model: Model): boolean {
  return model.status === "installed" || model.status === "loaded";
}

/** Installed conversion models that keep a melody: the only ones worth
 *  offering for a vocal. A speech converter flattens the tune. */
export function singingModels(models: Model[]): Model[] {
  return models.filter((m) => m.task === "vc" && ready(m) && m.vc_controls?.singing);
}

/** Every conversion model that keeps a melody, installed or not, for the
 *  "get one" prompt. */
export function singingCandidates(models: Model[]): Model[] {
  return models.filter((m) => m.task === "vc" && m.vc_controls?.singing);
}

/** Voices trained from your recordings. Which voices count as trained is
 *  decided here and nowhere else: a "trained" voice whose model is ready
 *  (Voice Lab → Singing voices). */
export function trainedVoices(models: Model[], voices: Voice[]): ConvertVoice[] {
  const model = singingModels(models).find((m) => m.vc_controls?.voice_model_option);
  if (!model) return [];
  return voices
    .filter((v) => v.kind === "trained" && v.trained?.status === "ready")
    .map((v) => ({
      key: `trained:${v.id}`,
      label: v.name,
      source: "trained" as const,
      model,
      voice: v,
      request: { model: model.id, voice_id: v.id },
    }));
}

/** Cloned voices, sung by a model that works from a reference clip. */
export function cloneVoices(models: Model[], voices: Voice[]): ConvertVoice[] {
  const model = singingModels(models).find((m) => m.vc_controls?.voice_reference);
  if (!model) return [];
  return voices
    .filter((v) => v.kind === "clone")
    .map((v) => ({
      key: `clone:${v.id}`,
      label: v.name,
      source: "clone" as const,
      model,
      voice: v,
      request: { model: model.id, voice_id: v.id },
    }));
}

/** Voices a model ships with. */
export function modelVoices(models: Model[]): ConvertVoice[] {
  return singingModels(models)
    .filter((m) => m.vc_controls?.voice_option)
    .flatMap((m) =>
      m.voice_ids.map((id) => ({
        key: `model:${m.id}:${id}`,
        label: id.charAt(0).toUpperCase() + id.slice(1),
        source: "model" as const,
        model: m,
        request: { model: m.id, model_voice: id },
      })),
    );
}

/** In the order the picker shows them: yours first. Titles are read when
 *  used, in the language of the moment. */
export const VOICE_SOURCES: VoiceSource[] = [
  {
    id: "trained",
    get title() {
      return getText(singingText).convert.sources.trained;
    },
    list: trainedVoices,
  },
  {
    id: "clone",
    get title() {
      return getText(singingText).convert.sources.clone;
    },
    list: cloneVoices,
  },
  {
    id: "model",
    get title() {
      return getText(singingText).convert.sources.model;
    },
    list: (models) => modelVoices(models),
  },
];

/** Every voice on offer, favourites first, each group otherwise in order. */
export function allVoices(
  models: Model[],
  voices: Voice[],
  favorites: ReadonlySet<string> = new Set(),
): { source: VoiceSource; voices: ConvertVoice[] }[] {
  return VOICE_SOURCES.map((source) => ({
    source,
    voices: source
      .list(models, voices)
      .sort((a, b) => Number(favorites.has(b.key)) - Number(favorites.has(a.key))),
  })).filter((group) => group.voices.length > 0);
}

/** The full request for one conversion. `strength` is 0-1, or null to keep
 *  the model's default; settings a model has no knob for are left out rather
 *  than sent and refused. */
export function convertRequest(
  voice: ConvertVoice,
  sourceSoundId: string,
  settings: { semitones: number; strength: number | null; isolateVocals: boolean; autoOctave?: boolean },
): ConvertRequest {
  const c = voice.model.vc_controls;
  // Only a trained voice knows its own register; the server measures the
  // vocal against it and reports the shift it used as `pitch_shift`.
  const auto = voice.source === "trained" && Boolean(settings.autoOctave);
  return {
    ...voice.request,
    source_sound_id: sourceSoundId,
    semitones: c?.semitones_option && !auto ? Math.round(settings.semitones) : 0,
    ...(auto ? { auto_octave: true } : {}),
    strength: c?.strength ? settings.strength : null,
    isolate_vocals: settings.isolateVocals,
  };
}

/** A model's default strength on the page's 0-1 scale. */
export function defaultStrength(model: Model): number | null {
  const s = model.vc_controls?.strength;
  if (!s) return null;
  return s.max === s.min ? 0 : (s.default - s.min) / (s.max - s.min);
}

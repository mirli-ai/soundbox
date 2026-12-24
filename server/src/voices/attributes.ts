/**
 * What a voice sounds like, as fields you can filter on, plus free tags.
 *
 * The preset tables hold only what a model's own documentation or voice
 * naming scheme states, with the source beside each. An attribute nobody
 * documents stays null: a name like "Leo" is not evidence of anything.
 */

import { z } from "zod";

export const VOICE_GENDERS = ["female", "male", "neutral"] as const;
export const VOICE_AGES = ["child", "teen", "young_adult", "middle_aged", "senior"] as const;
export const VOICE_USE_CASES = [
  "narration",
  "conversational",
  "characters",
  "assistant",
  "support",
  "broadcast",
  "education",
  "meditation",
  "advertising",
] as const;

export interface VoiceAttributes {
  gender: (typeof VOICE_GENDERS)[number] | null;
  age: (typeof VOICE_AGES)[number] | null;
  /** Free text: "American", "Scottish". */
  accent: string | null;
  /** ISO 639 code: "en", "pt". */
  language: string | null;
  use_case: (typeof VOICE_USE_CASES)[number] | null;
}

export const NO_ATTRIBUTES: VoiceAttributes = {
  gender: null,
  age: null,
  accent: null,
  language: null,
  use_case: null,
};

const languageSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z]{2,3}$/, "Use a two- or three-letter language code, such as en");
const accentSchema = z.string().trim().min(1).max(60);

/** Attributes in a request: a missing field is left alone, null clears it. */
export const voiceAttributesSchema = z.object({
  gender: z.enum(VOICE_GENDERS).nullish(),
  age: z.enum(VOICE_AGES).nullish(),
  accent: accentSchema.nullish(),
  language: languageSchema.nullish(),
  use_case: z.enum(VOICE_USE_CASES).nullish(),
});
export type VoiceAttributesPatch = z.infer<typeof voiceAttributesSchema>;

/** The same fields read from a voice file. A value this version doesn't know
 *  is dropped rather than refusing the voice. */
export const importedAttributesSchema = z
  .object({
    gender: z.enum(VOICE_GENDERS).nullish().catch(null),
    age: z.enum(VOICE_AGES).nullish().catch(null),
    accent: accentSchema.nullish().catch(null),
    language: languageSchema.nullish().catch(null),
    use_case: z.enum(VOICE_USE_CASES).nullish().catch(null),
  })
  .nullish();

const MAX_TAGS = 20;
const MAX_TAG_CHARS = 40;

function uniqueTags(tags: string[]): string[] {
  const seen = new Set<string>();
  return tags.filter((t) => !seen.has(t.toLowerCase()) && seen.add(t.toLowerCase()));
}

/** Up to 20 tags; repeats that differ only in case are dropped. */
export const voiceTagsSchema = z
  .array(z.string().trim().min(1).max(MAX_TAG_CHARS))
  .max(MAX_TAGS)
  .transform(uniqueTags);

/** Tags read from a voice file. One this version can't hold is cut to length
 *  or left out rather than losing them all. */
export const importedTagsSchema = z
  .array(z.unknown())
  .transform((tags) =>
    uniqueTags(
      tags.flatMap((t) => {
        // Not ending on half of a surrogate pair.
        const cut = typeof t === "string" ? t.trim().slice(0, MAX_TAG_CHARS).replace(/[\uD800-\uDBFF]$/, "").trim() : "";
        return cut ? [cut] : [];
      }),
    ).slice(0, MAX_TAGS),
  )
  .nullish();

/** What `mirli.list_voices` can narrow by. */
export const voiceFilterShape = {
  gender: z.enum(VOICE_GENDERS).optional(),
  age: z.enum(VOICE_AGES).optional(),
  accent: accentSchema.optional().describe('Such as "British". Case is ignored.'),
  language: languageSchema.optional().describe('A language code, such as "en".'),
  use_case: z.enum(VOICE_USE_CASES).optional(),
  tag: z.string().trim().min(1).max(40).optional().describe("One free tag. Case is ignored."),
};
export type VoiceFilter = z.infer<z.ZodObject<typeof voiceFilterShape>>;

/** True when the voice has every value asked for. An unset attribute never
 *  matches. */
export function matchesVoiceFilter(
  voice: { attributes?: VoiceAttributes; tags?: string[] },
  filter: VoiceFilter,
): boolean {
  const { tag, ...wanted } = filter;
  if (tag && !voice.tags?.some((t) => t.toLowerCase() === tag.toLowerCase())) return false;
  return (Object.entries(wanted) as [keyof VoiceAttributes, string | undefined][]).every(
    ([key, value]) => !value || voice.attributes?.[key]?.toLowerCase() === value.toLowerCase(),
  );
}

export function mergeAttributes(
  current: VoiceAttributes,
  patch: VoiceAttributesPatch,
): VoiceAttributes {
  const next: Record<string, string | null> = { ...current };
  for (const [key, value] of Object.entries(patch)) if (value !== undefined) next[key] = value;
  return next as unknown as VoiceAttributes;
}

/* ---------------------------------------------------------------- presets */

type Known = Partial<VoiceAttributes>;

/** Kokoro names a voice by language and gender: `bf_emma` is British English,
 *  female. https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md */
const KOKORO_LANGUAGES: Record<string, Known> = {
  a: { language: "en", accent: "American" },
  b: { language: "en", accent: "British" },
  e: { language: "es" },
  f: { language: "fr" },
  h: { language: "hi" },
  i: { language: "it" },
  j: { language: "ja" },
  p: { language: "pt", accent: "Brazilian" },
  z: { language: "zh" },
};

function kokoro(voiceId: string): Known {
  const m = /^([a-z])([fm])_/.exec(voiceId);
  const language = m && KOKORO_LANGUAGES[m[1]!];
  return language ? { ...language, gender: m[2] === "f" ? "female" : "male" } : {};
}

/** The model's config.json maps each name to an id ending in -f or -m
 *  ("Bella": "expr-voice-2-f"). The model is English only.
 *  https://huggingface.co/KittenML/kitten-tts-mini-0.8/blob/main/config.json */
const KITTEN: Record<string, "female" | "male"> = {
  Bella: "female",
  Jasper: "male",
  Luna: "female",
  Bruno: "male",
  Rosie: "female",
  Hugo: "male",
  Kiki: "female",
  Leo: "male",
};

/** The model card's voice table.
 *  https://huggingface.co/kugelaudio/kugelaudio-0-open#voices */
const KUGELAUDIO: Record<string, Known> = {
  default: { gender: "female", language: "de", use_case: "narration" },
  clear: { gender: "female", language: "de", use_case: "conversational" },
  english_female: { gender: "female", language: "en", accent: "British" },
  english_male: { gender: "male", language: "en", accent: "British", use_case: "conversational" },
};

/** Each Pocket TTS entry carries one language's weights. The card documents
 *  nothing else about its voices that these fields can hold. */
const POCKET_TTS: Record<string, string> = {
  "audiocpp-pocket-tts": "en",
  "audiocpp-pocket-tts-german": "de",
  "audiocpp-pocket-tts-italian": "it",
  "audiocpp-pocket-tts-portuguese": "pt",
  "audiocpp-pocket-tts-spanish": "es",
};

function presetFacts(modelId: string, voiceId: string | null): Known {
  // One default voice, on an English-only model.
  if (modelId === "audiocpp-chatterbox-turbo") return { language: "en" };
  if (!voiceId) return {};
  if (modelId === "audiocpp-kokoro") return kokoro(voiceId);
  if (modelId === "audiocpp-kitten-tts-mini") {
    const gender = KITTEN[voiceId];
    return gender ? { gender, language: "en" } : {};
  }
  if (modelId === "audiocpp-kugelaudio") return KUGELAUDIO[voiceId] ?? {};
  // "5 English speaker voices", with no word on which is which.
  // https://huggingface.co/nvidia/magpie_tts_multilingual_357m
  if (modelId === "audiocpp-magpie-tts") return { language: "en" };
  const language = POCKET_TTS[modelId];
  return language ? { language } : {};
}

/** The starters' jobs (`role` in starters.ts), and for the two clones what
 *  their source recordings document. */
const STARTERS: Record<string, Known> = {
  "starter-juno": { use_case: "support" },
  "starter-atlas": { use_case: "narration" },
  // GLOBE_V2's row for S_010973: female, twenties, United States English.
  "starter-wren": {
    use_case: "characters",
    gender: "female",
    age: "young_adult",
    language: "en",
    accent: "American",
  },
  // The speaker's id wasn't recorded; GLOBE_V2 is an English corpus.
  "starter-otis": { use_case: "broadcast", language: "en" },
  "starter-sol": { use_case: "meditation" },
  "starter-pip": { use_case: "narration" },
  "starter-dex": { use_case: "assistant" },
  "starter-marisol": { use_case: "assistant" },
};

/** What is documented about a model's own voice. */
export function presetAttributes(modelId: string, voiceId: string | null): VoiceAttributes {
  return { ...NO_ATTRIBUTES, ...presetFacts(modelId, voiceId) };
}

/** Attributes for each of a model's voices, leaving out the unknown ones. */
export function presetAttributesFor(
  modelId: string,
  voiceIds: readonly string[],
): Record<string, VoiceAttributes> {
  return Object.fromEntries(
    voiceIds
      .map((id) => [id, presetAttributes(modelId, id)] as const)
      .filter(([, a]) => Object.values(a).some(Boolean)),
  );
}

/** A saved voice's attributes until someone edits them. Worked out on read,
 *  so voices saved before attributes existed have them too. */
export function defaultAttributes(voice: {
  id: string;
  kind: string;
  model_id: string | null;
  voice_id: string | null;
}): VoiceAttributes {
  return {
    ...NO_ATTRIBUTES,
    ...(voice.kind === "builtin" && voice.model_id
      ? presetFacts(voice.model_id, voice.voice_id)
      : {}),
    ...STARTERS[voice.id],
  };
}

/** The tags and attributes to store with a new voice. Attributes given are
 *  laid over the documented ones; with none given, nothing is stored and the
 *  documented ones keep showing. */
export function newVoiceLabels(
  voice: { id: string; kind: string; model_id: string | null; voice_id: string | null },
  given: { tags?: string[]; attributes?: VoiceAttributesPatch },
): { tags?: string[]; attributes?: VoiceAttributes } {
  return {
    ...(given.tags?.length ? { tags: given.tags } : {}),
    ...(given.attributes
      ? { attributes: mergeAttributes(defaultAttributes(voice), given.attributes) }
      : {}),
  };
}

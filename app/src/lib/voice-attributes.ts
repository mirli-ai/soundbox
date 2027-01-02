/**
 * Voice attributes and tags in the app: their labels, and the filters the
 * Voice Lab and every voice picker share. Pure; tested from
 * server/test/voiceAttributes.test.ts.
 */

import { getText } from "@/i18n/app";
import { voicesText } from "@/i18n/en/app/voices";
import type { VoiceAttributes } from "./api";
import { languageName } from "./format";

export type AttributeKey = keyof VoiceAttributes;

/** What the filters read. A model's own voice has attributes and no tags. */
export interface Tagged {
  attributes?: VoiceAttributes | null;
  tags?: string[];
}

const KEYS: AttributeKey[] = ["gender", "age", "accent", "language", "use_case"];

/** The labels are read when used, in the language of the moment. */
export const ATTRIBUTES: { key: AttributeKey; label: string; any: string }[] = KEYS.map((key) => ({
  key,
  get label() {
    return getText(voicesText).attributes.labels[key];
  },
  get any() {
    return getText(voicesText).attributes.any[key];
  },
}));

/** The fixed lists, in the order they are offered. */
export const ATTRIBUTE_VALUES = {
  gender: ["female", "male", "neutral"],
  age: ["child", "teen", "young_adult", "middle_aged", "senior"],
  use_case: [
    "narration",
    "conversational",
    "characters",
    "assistant",
    "support",
    "broadcast",
    "education",
    "meditation",
    "advertising",
  ],
} as const;

/** Offered when setting a voice's language; any other code still shows. */
export const VOICE_LANGUAGES = [
  "ar", "bg", "cs", "da", "de", "el", "en", "es", "et", "fa", "fi", "fr", "he", "hi", "hr", "hu", "id", "it",
  "ja", "ko", "lt", "lv", "ms", "nb", "nl", "pl", "pt", "ro", "ru", "sk", "sl", "sv", "sw", "ta", "th", "tr",
  "uk", "ur", "vi", "yue", "zh",
];

/** "young_adult" → "Young adult", "en" → "English"; an accent as typed,
 *  unless it is one the built-in voices have. */
export function attributeLabel(key: AttributeKey, value: string): string {
  if (key === "accent") {
    const english = voicesText.en.attributes.accents;
    const known = (Object.keys(english) as (keyof typeof english)[]).find((id) => english[id] === value);
    return known ? getText(voicesText).attributes.accents[known] : value;
  }
  if (key === "language") return languageName(value);
  return valueLabel(getText(voicesText).attributes.values, value);
}

function valueLabel(labels: Record<string, string>, value: string): string {
  if (Object.hasOwn(labels, value)) return labels[value]!;
  const words = value.replace(/_/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

const englishLanguages = new Intl.DisplayNames(["en"], { type: "language" });

/** The English label, which a search matches in any language. */
export function englishLabel(key: AttributeKey, value: string): string {
  if (key === "accent") return value;
  if (key !== "language") return valueLabel(voicesText.en.attributes.values, value);
  try {
    return englishLanguages.of(value) ?? value;
  } catch {
    return value;
  }
}

/** Tags and attribute labels as one string, for a search box to match. */
export function voiceSearchText(voice: Tagged): string {
  return [
    ...(voice.tags ?? []),
    ...ATTRIBUTES.flatMap(({ key }) => {
      const value = voice.attributes?.[key];
      return value ? [...new Set([attributeLabel(key, value), englishLabel(key, value)])] : [];
    }),
  ].join(" ");
}

/** Chosen values by attribute, lower-cased. */
export type AttributeFilter = Partial<Record<AttributeKey, string>>;

const valueOf = (voice: Tagged, key: AttributeKey) => voice.attributes?.[key]?.toLowerCase();

export function matchesFacets(voice: Tagged, filter: AttributeFilter, except?: AttributeKey): boolean {
  return ATTRIBUTES.every(({ key }) => key === except || !filter[key] || valueOf(voice, key) === filter[key]);
}

export interface Facet {
  key: AttributeKey;
  label: string;
  any: string;
  options: { value: string; label: string; count: number }[];
}

/**
 * One entry per attribute that any voice has set. Each count is what picking
 * that value would show, given the other choices; a value the other choices
 * rule out is left off unless it is the one picked.
 */
export function attributeFacets(voices: Tagged[], filter: AttributeFilter): Facet[] {
  return ATTRIBUTES.flatMap(({ key, label, any }) => {
    const found = new Map<string, { label: string; count: number }>();
    let used = false;
    for (const voice of voices) {
      const raw = voice.attributes?.[key];
      const value = valueOf(voice, key);
      if (!raw || !value) continue;
      used = true;
      const counts = matchesFacets(voice, filter, key);
      if (!counts && filter[key] !== value) continue;
      const entry = found.get(value) ?? { label: attributeLabel(key, raw), count: 0 };
      if (counts) entry.count += 1;
      found.set(value, entry);
    }
    const picked = filter[key];
    if (!used && !picked) return [];
    if (picked && !found.has(picked)) found.set(picked, { label: attributeLabel(key, picked), count: 0 });
    const order: readonly string[] =
      key === "accent" || key === "language" ? [] : ATTRIBUTE_VALUES[key];
    const options = [...found]
      .map(([value, o]) => ({ value, ...o }))
      .sort((a, b) => order.indexOf(a.value) - order.indexOf(b.value) || a.label.localeCompare(b.label));
    return [{ key, label, any, options }];
  });
}

const KOKORO_LANGUAGES: Record<string, [language: string, accent: string | null]> = {
  a: ["en", "American"],
  b: ["en", "British"],
  e: ["es", null],
  f: ["fr", null],
  h: ["hi", null],
  i: ["it", null],
  j: ["ja", null],
  p: ["pt", "Brazilian"],
  z: ["zh", null],
};

/** Kokoro's naming scheme, for the builds with no server (Mirli Web and the
 *  mock). A test keeps it equal to the server's. */
export function kokoroAttributes(voiceId: string): VoiceAttributes | undefined {
  const m = /^([a-z])([fm])_/.exec(voiceId);
  const known = m ? KOKORO_LANGUAGES[m[1]!] : undefined;
  if (!m || !known) return undefined;
  return {
    gender: m[2] === "f" ? "female" : "male",
    age: null,
    accent: known[1],
    language: known[0],
    use_case: null,
  };
}

/** A typed search and the pills together. `unknown` is true when the words
 *  match no voice at all, rather than only ones the pills hide. */
export function searchVoices<T extends Tagged & { name: string }>(
  voices: T[],
  query: string,
  filter: AttributeFilter,
): { matches: T[]; unknown: boolean } {
  const q = query.trim().toLowerCase();
  const found = voices.filter((v) => !q || `${v.name} ${voiceSearchText(v)}`.toLowerCase().includes(q));
  return { matches: found.filter((v) => matchesFacets(v, filter)), unknown: q !== "" && found.length === 0 };
}

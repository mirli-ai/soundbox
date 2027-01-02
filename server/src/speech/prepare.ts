/**
 * The last step before text reaches a speech model, shared by every read:
 * Speech, studio lines, audiobooks, the HTTP APIs, MCP and the sockets.
 *
 * Only the model gets the result. The library, captions and the listening
 * check keep the text as it was written.
 */

import { detectLanguage, likeliestLanguage, likelyForeign, soundsEnglish } from "../audiobook/import/lang.js";
import { applyPronunciations } from "../audiobook/pronounce.js";
import type { PronunciationRule } from "../audiobook/types.js";
import { readNumbers } from "./numbers.js";
import { stripTags } from "./tags.js";

export const READ_NUMBERS = ["auto", "on", "off"] as const;
export type ReadNumbers = (typeof READ_NUMBERS)[number];

/**
 * Families with a number reader of their own, from audio.cpp's source
 * (`normalize_english_text` in src/framework/text/text_normalization.cpp, and
 * each family's own frontend). "auto" leaves the text to them, so the same
 * number is never rewritten twice. Everything else gets raw text or eSpeak.
 */
const READS_NUMBERS_ITSELF: ReadonlySet<string> = new Set([
  "confucius4_tts",
  "fireredtts3",
  "index_tts2",
  "inflect_v2",
  "soprano_tts",
  "xtts_v2",
  // A server Mirli does not run: what it does with numbers is its business.
  "endpoint",
]);

export interface SpokenContext {
  family: string;
  /** What the request says the language is: "en", "en-GB", "pt-BR", "auto". */
  language?: string | null;
  /** What the line or its book is marked as. Another language is believed; "en"
   *  is often only a default, so the text can overrule it. */
  textLanguage?: string | null;
  /** What is known about the voice, used when the text itself does not say. */
  voiceLanguage?: string | null;
  voiceAccent?: string | null;
  readNumbers: ReadNumbers;
  /** The shared dictionary, or none when its rules are in the text already. */
  rules?: PronunciationRule[];
}

/** Countries that write the day first in English, as an accent or a region. */
const BRITISH = /british|english accent|scottish|welsh|irish|australian|new zealand|indian|south african|[-_](?:gb|uk|au|nz|ie|in|za)$/i;

const ENGLISH = /^en(?:$|[-_]|glish)/i;

/** Languages a voice can have that are written in Cyrillic and are not Russian. */
const OTHER_CYRILLIC =
  /^(?:uk|ukr|ukrainian|be|bel|belarusian|bg|bul|bulgarian|sr|srp|serbian|mk|mkd|macedonian|kk|kaz|kazakh|ky|kir|kyrgyz|tg|tgk|tajik|tt|tat|tatar|mn|mon|mongolian)(?:$|[-_ ])/i;

/**
 * Is this text English? The request decides, then the text, then the voice,
 * then what it is marked as. Text with no sign of English in it is left alone
 * even for an English voice: a digit in another language is better than an
 * English word in it.
 */
export function isEnglish(text: string, ctx: Pick<SpokenContext, "language" | "textLanguage" | "voiceLanguage">): boolean {
  const asked = ctx.language?.trim().toLowerCase();
  if (asked && asked !== "auto") return ENGLISH.test(asked);
  const marked = ctx.textLanguage?.trim();
  if (marked && !ENGLISH.test(marked)) return false;
  const found = detectLanguage(text);
  if (found) return found === "en";
  if (likelyForeign(text)) return false;
  if (ctx.voiceLanguage && !ENGLISH.test(ctx.voiceLanguage)) return false;
  return soundsEnglish(text, Boolean(ctx.voiceLanguage || marked));
}

/** The language a line is in, as a code or the name the request gave it, or
 *  null when nothing says. The same order of belief as `isEnglish`. */
export function spokenLanguage(text: string, ctx: Pick<SpokenContext, "language" | "textLanguage" | "voiceLanguage">): string | null {
  const asked = ctx.language?.trim();
  if (asked && asked.toLowerCase() !== "auto") return asked;
  const marked = ctx.textLanguage?.trim();
  if (marked && !ENGLISH.test(marked)) return marked;
  if (/[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(text)) return "ja";
  if (/\p{Script=Hangul}/u.test(text)) return "ko";
  if (/\p{Script=Han}/u.test(text)) return ctx.voiceLanguage && /^(?:yue|cantonese)/i.test(ctx.voiceLanguage) ? "yue" : "zh";
  const words = text.match(/\p{L}[\p{L}\p{M}]*/gu) ?? [];
  const latin = words.filter((w) => /\p{Script=Latin}/u.test(w)).length;
  // "مرحبا iPhone" is Arabic, and "the α particle" is not Greek.
  if (words.length && latin * 2 <= words.length) {
    if (!/\p{Script=Cyrillic}/u.test(text)) return null;
    if (ctx.voiceLanguage && OTHER_CYRILLIC.test(ctx.voiceLanguage)) return ctx.voiceLanguage;
    return /(?![а-яё])\p{Script=Cyrillic}/iu.test(text) ? null : "ru";
  }
  const found = detectLanguage(text) ?? likeliestLanguage(text);
  if (found) return found;
  // A voice says more than the accent in "jalapeño" does.
  if (ctx.voiceLanguage) return ENGLISH.test(ctx.voiceLanguage) ? "en" : ctx.voiceLanguage;
  if (/[ñ¿¡]/iu.test(text)) return "es";
  if (/ß/u.test(text)) return "de";
  if (/[ãõ]/iu.test(text)) return "pt";
  // "Yes." says nothing either way, and English is the likeliest.
  return (latin || /\d/.test(text)) && !likelyForeign(text) ? "en" : null;
}

/** `text` with the dictionary's rules, which keep out of stage directions, markup and links. */
export function applyDictionary(text: string, rules: PronunciationRule[] | undefined, family: string): string {
  return rules?.length ? applyPronunciations(text, rules, family).text : text;
}

/** The dictionary first, so a rule for "3M" or "1984" beats the number reader. */
export function prepareSpeech(text: string, ctx: SpokenContext): string {
  return writeNumbers(applyDictionary(text, ctx.rules, ctx.family), text, ctx);
}

/** `original` decides the language: a respelling such as "shi-VAWN" has none. */
function writeNumbers(text: string, original: string, ctx: SpokenContext): string {
  if (ctx.readNumbers === "off") return text;
  if (ctx.readNumbers !== "on" && READS_NUMBERS_ITSELF.has(ctx.family)) return text;
  if (!isEnglish(stripTags(original), ctx)) return text;
  return readNumbers(text, { british: [ctx.voiceAccent, ctx.language, ctx.textLanguage].some((s) => BRITISH.test(s ?? "")) });
}

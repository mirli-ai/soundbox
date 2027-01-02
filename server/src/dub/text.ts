/**
 * What dubbing has to know about writing systems: where a sentence ends, and
 * how long a line takes to say. Tested in test/dubText.test.ts.
 */

import { outputLanguage } from "./languages.js";

/** Quotes and brackets that can follow a full stop. German closes with “ and «. */
export const CLOSERS = `"'”’“»«›)\\]」』）》〉】〕｣`;

const ENDS = new RegExp(`[.!?…。！？．｡।॥؟۔።។៕။][${CLOSERS}\\s]*$`, "u");
const GREEK_ENDS = new RegExp(`[;\u037e][${CLOSERS}\\s]*$`, "u");

const list = (words: string) => new Set(words.split(" "));

/**
 * Words that end in a full stop without ending a sentence, for the languages
 * dubbed from. Short on purpose: one left out costs a line break, and one that
 * is also a real word (Spanish "no.", Russian "им.") would hide a sentence end.
 * The languages not here write few of their own and borrow the English ones.
 */
const ENGLISH = list("mr. mrs. ms. dr. st. vs. etc. e.g. i.e. no. jr. sr.");
const ABBREVIATIONS: Record<string, ReadonlySet<string>> = {
  fr: list("mm. dr. st. ste. av. bd. p. ex. cf. env. etc."),
  de: list("dr. prof. hr. fr. nr. st. str. ca. bzw. usw. evtl. ggf. inkl. vgl. bspw. sog. z.b. d.h. u.a. z. d. h. u. a."),
  it: list("sig. dott. prof. ing. avv. pag. art. ecc. es. p.es."),
  pt: list("sr. sra. dr. dra. prof. av. pág. ex. p. etc."),
  es: list("sr. sra. srta. dr. dra. ud. uds. prof. av. pág. núm. ej. p. p.ej. ee. etc."),
  ru: list("т.е. т.к. г. ул. проф. см. стр."),
};

/** "J." or "J.K." or "J.-P.", before a surname. */
const INITIALS = /^(?:\p{Lu}\.-?)+$/u;

/** Whether a word, with the punctuation round it, is the last of its sentence. */
export function endsSentence(word: string, code: string): boolean {
  if (code === "el" && GREEK_ENDS.test(word)) return true;
  if (!ENDS.test(word)) return false;
  const bare = word.normalize("NFC").replace(/^[^\p{L}\p{N}]+/u, "");
  if ((ABBREVIATIONS[code] ?? ENGLISH).has(bare.toLowerCase())) return false;
  // "So do I." is far more common than a middle name.
  if (INITIALS.test(bare) && !(code === "en" && bare === "I.")) return false;
  // German ordinals: "am 3. Mai". A longer number is a year or an amount.
  return !(code === "de" && /^\d{1,3}\.$/.test(bare));
}

const count = (text: string, what: RegExp) => text.match(what)?.length ?? 0;

/**
 * Syllables in a text, or null when its writing doesn't show them: digits are
 * read out as words, and Arabic, Hebrew, Thai, Lao and Khmer leave vowels out
 * or write them where a count can't find them.
 */
function syllables(text: string, code: string): number | null {
  if (/\p{Nd}/u.test(text)) return null;
  let n = 0;
  const rest = text
    .normalize("NFC")
    .toLowerCase()
    // About two a kanji in Japanese is our guess: readings run from one to four.
    .replace(/\p{Script=Han}/gu, () => ((n += code === "ja" ? 2 : 1), " "))
    .replace(/\p{Script=Hangul}/gu, () => ((n += 1), " "))
    // A small kana belongs to the one before it, and ー only makes it longer.
    .replace(/[ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮー]/gu, " ")
    .replace(/[\p{Script=Hiragana}\p{Script=Katakana}]/gu, () => ((n += 1), " "));
  for (const word of rest.match(/[\p{L}\p{M}'’]*\p{L}[\p{L}\p{M}'’]*/gu) ?? []) {
    if (/[^\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{M}'’]/u.test(word)) return null;
    let vowels: number;
    if (/\p{Script=Cyrillic}/u.test(word)) vowels = count(word, /[аеёиоуыэюя]/gu);
    else if (code === "tr") vowels = count(word, /[aeıioöuüâîû]/gu);
    // Vowels in a row are one. A Vietnamese word always has just the one run.
    else vowels = count(word.normalize("NFD").replace(/\p{M}/gu, ""), /[aeiouyæøœıαεηιουω]+/gu);
    // "TV" and "hmm" still take a moment. Russian "в" and "с" don't.
    n += /\p{Script=Cyrillic}/u.test(word) ? vowels : Math.max(1, vowels);
  }
  return n || null;
}

/** Roughly how long `text` takes to say, or null when that can't be told. */
export function spokenSeconds(text: string, code: string): number | null {
  const rate = outputLanguage(code)?.rate;
  const n = rate ? syllables(text, code) : null;
  return rate && n ? n / rate : null;
}

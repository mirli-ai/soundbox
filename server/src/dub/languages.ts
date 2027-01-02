/**
 * The languages a video can be dubbed from and into.
 *
 * Into: 28 of the 30 VoxCPM2 speaks, all of which Hy-MT3 translates to. Lao and
 * Swahili are left out: their translations said something else. From: the 11 the
 * Qwen3 aligner times, all of which Qwen3-ASR writes down. Names are the
 * ones on the model cards, which the prompts need to the letter; sources and
 * what was measured per language are in docs/DUBBING.md.
 */

/** How a dub in this language did when Mirli read it back. */
export type LanguageCheck =
  /** The listen-back check heard what was meant. */
  | "passed"
  /** It often heard something else. */
  | "weak"
  /** No transcription model Mirli has knows the language. */
  | "unchecked";

interface Language {
  /** BCP 47, as stored and as the page's `lang`. */
  code: string;
  /** The English name on the model cards. */
  name: string;
  /** What its speakers call it. */
  native: string;
  /** ISO 639-2, which MP4 tracks carry. */
  iso: string;
  rtl?: true;
  /** Written without spaces between words. */
  unspaced?: true;
}

export interface OutputLanguage extends Language {
  /** Hy-MT3's name for it, where it differs from VoxCPM2's. */
  translate?: string;
  /** Qwen3-ASR's name for it, for the listen-back check; null when it has none. */
  listener: string | null;
  /** Measured syllables a second; null where none was found. */
  rate: number | null;
  check: LanguageCheck;
}

const out = (
  code: string,
  name: string,
  native: string,
  iso: string,
  rate: number | null,
  more: Partial<OutputLanguage> = {},
): OutputLanguage => ({ code, name, native, iso, rate, listener: name, check: "passed", ...more });

const unheard = { listener: null, check: "unchecked" } as const;

/** In the order of their English names, which is how pickers list them. */
export const OUTPUT_LANGUAGES: readonly OutputLanguage[] = [
  out("ar", "Arabic", "العربية", "ara", 5.61, { rtl: true }),
  out("my", "Burmese", "မြန်မာ", "mya", null, { unspaced: true, ...unheard }),
  out("zh", "Chinese", "简体中文", "zho", 5.86, { unspaced: true }),
  out("da", "Danish", "Dansk", "dan", 6.21, { check: "weak" }),
  out("nl", "Dutch", "Nederlands", "nld", 5.05),
  out("en", "English", "English", "eng", 6.34),
  out("fil", "Filipino", "Filipino", "fil", null, { check: "weak" }),
  out("fi", "Finnish", "Suomi", "fin", 7.17, { check: "weak" }),
  out("fr", "French", "Français", "fra", 6.88),
  out("de", "German", "Deutsch", "deu", 6.09),
  out("el", "Greek", "Ελληνικά", "ell", 7.47, { check: "weak" }),
  out("he", "Hebrew", "עברית", "heb", 6.4, { rtl: true, ...unheard }),
  out("hi", "Hindi", "हिन्दी", "hin", null),
  out("id", "Indonesian", "Bahasa Indonesia", "ind", null),
  out("it", "Italian", "Italiano", "ita", 7.16),
  out("ja", "Japanese", "日本語", "jpn", 8.03, { unspaced: true }),
  out("km", "Khmer", "ខ្មែរ", "khm", null, { unspaced: true, ...unheard }),
  out("ko", "Korean", "한국어", "kor", 7.12),
  out("ms", "Malay", "Bahasa Melayu", "msa", null),
  out("nb", "Norwegian", "Norsk bokmål", "nob", 5.37, unheard),
  out("pl", "Polish", "Polski", "pol", null),
  out("pt", "Portuguese", "Português", "por", 6.6),
  out("ru", "Russian", "Русский", "rus", 6.2),
  out("es", "Spanish", "Español", "spa", 7.73),
  out("sv", "Swedish", "Svenska", "swe", 5.35, { check: "weak" }),
  out("th", "Thai", "ไทย", "tha", 4.7, { unspaced: true }),
  out("tr", "Turkish", "Türkçe", "tur", 7.05),
  out("vi", "Vietnamese", "Tiếng Việt", "vie", 5.3),
];

/** Qwen3-ASR and the aligner call each of these by the same English name. */
export const INPUT_LANGUAGES: readonly Language[] = [
  { code: "yue", name: "Cantonese", native: "粵語", iso: "yue", unspaced: true },
  ...OUTPUT_LANGUAGES.filter((l) => ["zh", "en", "fr", "de", "it", "ja", "ko", "pt", "ru", "es"].includes(l.code)).map(
    ({ code, name, native, iso, unspaced }) => ({ code, name, native, iso, ...(unspaced ? { unspaced } : {}) }),
  ),
];

/** What a subtitle file can be written in: everything Hy-MT3 reads that is listed here. */
export const TEXT_LANGUAGES: readonly Language[] = [...OUTPUT_LANGUAGES, INPUT_LANGUAGES[0]!].sort((a, b) => a.name.localeCompare(b.name));

const byCode = (code: string) => (l: Language) => l.code === code;

export const outputLanguage = (code: string): OutputLanguage | null => OUTPUT_LANGUAGES.find(byCode(code)) ?? null;

/**
 * An input language by its code, or by the name Qwen3-ASR detected it as.
 * Speech in two languages comes back as "Chinese,English": the first counts.
 */
export function inputLanguage(found: string | null): Language | null {
  const key = found?.split(",")[0]!.trim().toLowerCase();
  return INPUT_LANGUAGES.find((l) => l.code === key || l.name.toLowerCase() === key) ?? null;
}

/** Any language here by its code. */
export const language = (code: string): Language | null =>
  outputLanguage(code) ?? INPUT_LANGUAGES.find(byCode(code)) ?? null;

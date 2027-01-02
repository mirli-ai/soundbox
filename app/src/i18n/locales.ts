/**
 * The languages the public site is translated into, and which of its pages
 * have a translation.
 *
 * Picked from the site's Vercel Analytics, November 2026: every language that
 * brought in more than 2% of visitors, except Dutch (Dutch visitors read the
 * English site fine). India is the third largest country and reads English.
 *
 * English lives at the site root. Every other language gets a prefix
 * (`/es/`, `/pt-br/`) and a copy of the pages in `TRANSLATED_PATHS` only; the
 * docs, blog and per-item catalog pages stay English, and a link to one from a
 * translated page goes to the English page.
 *
 * Plain data and string helpers, no React, so the build plugins can use it.
 */

export interface LocaleInfo {
  /** The URL segment, lower case: `/pt-br/sfx`. "en" has none. */
  code: string;
  /** The `lang` and `hreflang` value. */
  tag: string;
  /**
   * The locale for `Intl` number and date formatting, when it is not `tag`.
   * Arabic text on the site writes Western digits, and plain "ar" would format
   * page-filled numbers as Arabic-Indic ones (٣) beside them.
   */
  intl?: string;
  /** What the language calls itself, for the language menu. */
  name: string;
  /** The `og:locale` value, which wants an underscore and a region. */
  og: string;
  dir: "ltr" | "rtl";
}

export const LOCALES = [
  { code: "en", tag: "en-GB", name: "English", og: "en_GB", dir: "ltr" },
  { code: "es", tag: "es", name: "Español", og: "es_ES", dir: "ltr" },
  { code: "de", tag: "de", name: "Deutsch", og: "de_DE", dir: "ltr" },
  { code: "pt-br", tag: "pt-BR", name: "Português (Brasil)", og: "pt_BR", dir: "ltr" },
  { code: "zh-cn", tag: "zh-CN", name: "简体中文", og: "zh_CN", dir: "ltr" },
  { code: "fr", tag: "fr", name: "Français", og: "fr_FR", dir: "ltr" },
  { code: "ar", tag: "ar", intl: "ar-u-nu-latn", name: "العربية", og: "ar_AR", dir: "rtl" },
  { code: "ja", tag: "ja", name: "日本語", og: "ja_JP", dir: "ltr" },
  { code: "ko", tag: "ko", name: "한국어", og: "ko_KR", dir: "ltr" },
  { code: "tr", tag: "tr", name: "Türkçe", og: "tr_TR", dir: "ltr" },
  { code: "id", tag: "id", name: "Bahasa Indonesia", og: "id_ID", dir: "ltr" },
  { code: "vi", tag: "vi", name: "Tiếng Việt", og: "vi_VN", dir: "ltr" },
  { code: "pl", tag: "pl", name: "Polski", og: "pl_PL", dir: "ltr" },
] as const satisfies readonly LocaleInfo[];

export type Locale = (typeof LOCALES)[number]["code"];

export const DEFAULT_LOCALE: Locale = "en";

const BY_CODE = new Map<string, LocaleInfo>(LOCALES.map((l) => [l.code, l]));

export function localeInfo(locale: Locale): LocaleInfo {
  return BY_CODE.get(locale) ?? LOCALES[0];
}

/** The locale to hand `Intl` (and `toLocaleString`) for `locale`. */
export function intlLocale(locale: Locale): string {
  const info = localeInfo(locale);
  return info.intl ?? info.tag;
}

export function isLocale(value: string): value is Locale {
  return BY_CODE.has(value);
}

/** The pages that exist in every language, as their English paths. */
export const TRANSLATED_PATHS = [
  "/",
  "/sfx",
  "/music",
  "/studio",
  "/models",
  "/mcp",
  "/developers",
  "/press",
  "/download",
  "/voices/design",
  "/sfx/loops",
  "/music/mastering",
  "/music/stems",
  "/games/export",
] as const;

const TRANSLATED = new Set<string>(TRANSLATED_PATHS);

function trimSlash(pathname: string): string {
  return pathname.replace(/\/+$/, "") || "/";
}

/** True when `path` (no locale prefix; query and hash allowed) has a translation. */
export function isTranslated(path: string): boolean {
  const pathname = /^[^?#]*/.exec(path)?.[0] ?? path;
  return TRANSLATED.has(trimSlash(pathname));
}

/**
 * Split a router pathname into its locale and the English path:
 * `/pt-br/sfx/` is `{ locale: "pt-br", path: "/sfx/" }`, `/sfx` is English.
 */
export function splitLocale(pathname: string): { locale: Locale; path: string } {
  const match = /^\/([a-z]{2}(?:-[a-z]{2})?)(\/.*|$)/.exec(pathname);
  if (match && match[1] !== DEFAULT_LOCALE && isLocale(match[1])) {
    return { locale: match[1], path: match[2] || "/" };
  }
  return { locale: DEFAULT_LOCALE, path: pathname };
}

/**
 * The address of an English path in `locale`: `/sfx` in Spanish is `/es/sfx`.
 * A page with no translation, or an off-site or relative link, comes back
 * unchanged, so a translated page can link to the English docs without
 * pointing at a page that was never built.
 */
export function localePath(path: string, locale: Locale): string {
  if (locale === DEFAULT_LOCALE || !path.startsWith("/") || path.startsWith("//")) return path;
  if (splitLocale(path).locale !== DEFAULT_LOCALE) return path;
  if (!isTranslated(path)) return path;
  return path === "/" ? `/${locale}/` : `/${locale}${path}`;
}

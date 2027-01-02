/**
 * How the app's own interface declares its strings. The website's pages use
 * `Messages` in `en/index.ts`; the app is far bigger and loads page by page,
 * so its English is split into areas (`en/app/settings.ts`, …) and each
 * component imports only the area it reads.
 *
 * Plain data, no React and no browser, so scripts can import it.
 */

/** One area of the app's English, with the name its translations go by. */
export interface Area<T = unknown> {
  name: string;
  en: T;
}

/** Declare an area: `export const settingsText = area("settings", { … })`. */
export function area<T>(name: string, en: T): Area<T> {
  return { name, en };
}

/**
 * What a translation of an area looks like. A key may be missing, and then
 * the English shows, so adding an English string never breaks a language.
 * A key the English lacks is a type error.
 */
export type Partially<T> = T extends string
  ? string
  : T extends { other: string }
    ? T
    : { [K in keyof T]?: Partially<T[K]> };

export type TranslationOf<A> = A extends Area<infer T> ? Partially<T> : never;

/** A language's areas by name, each laid over the English by `overlay`. */
export type AppTranslation = Record<string, unknown>;

const FORMS = new Set(["zero", "one", "two", "few", "many", "other"]);

function isPlural(node: object): boolean {
  return "other" in node && Object.keys(node).every((key) => FORMS.has(key));
}

/** `translated` on top of `en`, key by key. Plurals and lists are taken whole. */
export function overlay<T>(en: T, translated: unknown): T {
  if (translated === undefined || translated === null) return en;
  if (typeof en !== "object" || en === null || Array.isArray(en) || isPlural(en)) return translated as T;
  const out: Record<string, unknown> = { ...(en as Record<string, unknown>) };
  for (const [key, value] of Object.entries(translated as Record<string, unknown>)) {
    if (key in out) out[key] = overlay(out[key], value);
  }
  return out as T;
}

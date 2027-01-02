/**
 * The language of the app's own interface.
 *
 * The website picks a language from the URL (`context.tsx`). The app has no
 * such URL: it follows the system until someone picks a language in Settings,
 * and keeps the pick in this browser. Everything else is shared with the
 * website: the language list, `fmt`, `plural` and `rich`.
 *
 *     const t = useText(settingsText);      // in a component
 *     getText(sharedText).undo              // in a toast or a helper
 *
 * Changing language redraws the whole app (App.tsx subscribes), so plain
 * helpers may call `getText` while rendering. Do not read text at module
 * level: that runs once, in whatever language was current then.
 */

import { useSyncExternalStore } from "react";

import { plural, type Plural } from "./format";
import { DEFAULT_LOCALE, LOCALES, intlLocale, localeInfo, type Locale } from "./locales";
import { overlay, type AppTranslation, type Area } from "./messages";

/** The languages the app is translated into. Each loads when it is picked. */
const LOADERS: Partial<Record<Locale, () => Promise<{ app: AppTranslation }>>> = {
  es: () => import("./es/app"),
  "pt-br": () => import("./pt-br/app"),
  de: () => import("./de/app"),
  "zh-cn": () => import("./zh-cn/app"),
};

export const APP_LOCALES = LOCALES.filter((l) => l.code === DEFAULT_LOCALE || l.code in LOADERS);

/** Languages with pages still in English. Take one out when its last page is done. */
const PARTIAL: readonly Locale[] = ["es", "pt-br", "de", "zh-cn"];

/** Whether the language the app is in now still has English pages. */
export function useIsPartlyTranslated(): boolean {
  return PARTIAL.includes(useAppLocale());
}

/** What Settings stores: a language, or "system" to follow the computer. */
export type LanguageChoice = Locale | "system";

const KEY = "mirli.language";

let choice: LanguageChoice = "system";
let locale: Locale = DEFAULT_LOCALE;
let translation: AppTranslation = {};
let cache = new WeakMap<Area, unknown>();
/** The newest `setLanguage`, so a slow load cannot undo a later pick. */
let request = 0;
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** "Hans" for zh-CN and zh-Hans-TW, "Hant" for zh-TW. */
function script(tag: string): string | undefined {
  try {
    return new Intl.Locale(tag).maximize().script;
  } catch {
    return undefined;
  }
}

/** One language written one way: zh-SG is zh-CN's, zh-TW is not. */
function sameLanguage(a: string, b: string): boolean {
  return a.toLowerCase().split("-")[0] === b.toLowerCase().split("-")[0] && script(a) === script(b);
}

/**
 * The first of the system's languages the app speaks. Traditional Chinese is
 * passed over rather than answered in Simplified: a reader who lists English
 * next gets English, and can still pick 简体中文.
 */
export function matchLanguage(
  wanted: readonly string[],
  available: readonly { code: Locale; tag: string }[] = APP_LOCALES,
): Locale {
  for (const tag of wanted) {
    const exact = available.find((l) => l.tag.toLowerCase() === tag.toLowerCase());
    const match = exact ?? available.find((l) => sameLanguage(l.tag, tag));
    if (match) return match.code;
  }
  return DEFAULT_LOCALE;
}

function systemLanguages(): readonly string[] {
  return typeof navigator === "undefined" ? [] : (navigator.languages ?? [navigator.language]);
}

export function systemLocale(): Locale {
  return matchLanguage(systemLanguages());
}

/** False when a later pick overtook this one while its file loaded. */
async function apply(next: LanguageChoice): Promise<boolean> {
  const mine = ++request;
  const target = next === "system" ? systemLocale() : next;
  const loaded = target === DEFAULT_LOCALE ? {} : ((await LOADERS[target]?.())?.app ?? {});
  if (mine !== request) return false;
  choice = next;
  locale = target;
  translation = loaded;
  cache = new WeakMap();
  document.documentElement.lang = localeInfo(target).tag;
  for (const listener of listeners) listener();
  return true;
}

let started = false;

/** False on the website, which shares some of the app's helpers but takes its
 *  language from the address. */
export const hasAppLanguage = (): boolean => started;

/** Before the first render (main.tsx), so the app never flashes English. */
export async function startLanguage(): Promise<void> {
  started = true;
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(KEY);
  } catch {
    /* storage blocked: follow the system */
  }
  const known = APP_LOCALES.find((l) => l.code === saved);
  try {
    await apply(known?.code ?? "system");
  } catch {
    // A language file that will not load must not keep the app from opening.
  }
  window.addEventListener("languagechange", () => {
    if (choice === "system") void apply("system").catch(() => {});
  });
}

/** Pick a language. Rejects, and changes nothing, if its file will not load. */
export async function setLanguage(next: LanguageChoice): Promise<void> {
  if (!(await apply(next))) return;
  try {
    if (next === "system") localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, next);
  } catch {
    /* private window, or storage blocked: the pick lasts the session */
  }
}

export function useLanguageChoice(): LanguageChoice {
  return useSyncExternalStore(subscribe, () => choice, () => "system" as const);
}

export function useAppLocale(): Locale {
  return useSyncExternalStore(subscribe, () => locale, () => DEFAULT_LOCALE);
}

/** An area's strings in the current language, English where one is missing. */
export function getText<T>(text: Area<T>): T {
  if (!cache.has(text)) cache.set(text, overlay(text.en, translation[text.name]));
  return cache.get(text) as T;
}

/** `getText` for a component, which redraws when the language changes. */
export function useText<T>(text: Area<T>): T {
  useAppLocale();
  return getText(text);
}

/**
 * The locale for `Intl` and `toLocaleString`. The system's own regional
 * variant when it speaks the app's language, so US and British readers each
 * keep their date order. Undefined on the website, where `Intl` then uses the
 * reader's own.
 */
export function appIntl(): string | undefined {
  if (!started) return undefined;
  const own = systemLanguages().find((tag) => sameLanguage(tag, localeInfo(locale).tag));
  // Arabic fixes its digits (see locales.ts), so it keeps the site's tag.
  return own && !("intl" in localeInfo(locale)) ? own : intlLocale(locale);
}

/** The locale of the words themselves, for picking a plural or a unit. */
export function wordsIntl(): string {
  return appIntl() ?? intlLocale(DEFAULT_LOCALE);
}

/** `plural` in the app's language: `count(t.sounds, 12)`. */
export function count(forms: Plural, n: number, values?: Record<string, string | number>): string {
  return plural(forms, n, wordsIntl(), { count: n.toLocaleString(appIntl()), ...values });
}

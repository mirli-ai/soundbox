/** The app's language: what it follows, and English where a translation has a gap. */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { matchLanguage } from "../../app/src/i18n/app";
import { area, overlay } from "../../app/src/i18n/messages";
import { plural } from "../../app/src/i18n/format";

const LANGUAGES = [
  { code: "en", tag: "en-GB" },
  { code: "zh-cn", tag: "zh-CN" },
  { code: "pt-br", tag: "pt-BR" },
] as const;
const match = (...wanted: string[]) => matchLanguage(wanted, LANGUAGES);

describe("matchLanguage", () => {
  it("takes the first language the app speaks", () => {
    expect(match("nl", "zh-CN", "en-US")).toBe("zh-cn");
    expect(match("en-US", "zh-CN")).toBe("en");
  });

  it("accepts another region of the same language", () => {
    expect(match("pt-PT")).toBe("pt-br");
    expect(match("zh-Hans-SG")).toBe("zh-cn");
    expect(match("zh")).toBe("zh-cn");
    for (const region of ["HK", "TW", "MO"]) expect(match(`zh-Hans-${region}`)).toBe("zh-cn");
  });

  it("does not answer Traditional Chinese in Simplified", () => {
    expect(match("zh-TW", "en-US")).toBe("en");
    expect(match("zh-Hant-HK")).toBe("en");
    expect(match("zh-HK")).toBe("en");
    expect(match("zh-MO")).toBe("en");
  });

  it("falls back to English", () => {
    expect(match("nl", "sv")).toBe("en");
    expect(match()).toBe("en");
  });
});

describe("overlay", () => {
  const text = area("x", { save: "Save", nav: { home: "Home", trash: "Trash" }, n: { one: "{count} sound", other: "{count} sounds" } });

  it("shows English for a missing string, group or area", () => {
    expect(overlay(text.en, { nav: { home: "主页" } })).toEqual({ ...text.en, nav: { home: "主页", trash: "Trash" } });
    expect(overlay(text.en, undefined)).toBe(text.en);
  });

  it("takes a plural whole, so an English form never mixes in", () => {
    const zh = overlay(text.en, { n: { other: "{count} 个声音" } });
    expect(plural(zh.n, 1, "zh-CN")).toBe("1 个声音");
  });

  it("ignores a string the English no longer has", () => {
    expect(overlay(text.en, { gone: "x" })).toEqual(text.en);
  });
});

describe("the running app's language", () => {
  const KEY = "mirli.language";
  const WORDS = { one: "{count} sound", other: "{count} sounds" };
  let saved: Map<string, string>;
  let app: typeof import("../../app/src/i18n/app");

  /** A fresh copy of the module in a browser with these languages. */
  async function open(languages: string[], choice?: string) {
    vi.stubGlobal("navigator", { languages, language: languages[0] });
    if (choice) saved.set(KEY, choice);
    vi.resetModules();
    app = await import("../../app/src/i18n/app");
  }

  beforeEach(() => {
    saved = new Map();
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => saved.get(k) ?? null,
      setItem: (k: string, v: string) => void saved.set(k, v),
      removeItem: (k: string) => void saved.delete(k),
    });
    vi.stubGlobal("window", new EventTarget());
    vi.stubGlobal("document", { documentElement: { lang: "" } });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("follows the system, or the saved pick", async () => {
    await open(["zh-CN", "en-US"]);
    await app.startLanguage();
    expect([document.documentElement.lang, app.appIntl()]).toEqual(["zh-CN", "zh-CN"]);

    await open(["zh-CN", "en-US"], "en");
    await app.startLanguage();
    expect([document.documentElement.lang, app.appIntl()]).toEqual(["en-GB", "en-US"]);
  });

  it("keeps a pick, and forgets it when told to follow the system", async () => {
    await open(["en-US"]);
    await app.startLanguage();
    await app.setLanguage("zh-cn");
    expect(saved.get(KEY)).toBe("zh-cn");
    await app.setLanguage("system");
    expect(saved.has(KEY)).toBe(false);
    expect(document.documentElement.lang).toBe("en-GB");
  });

  it("keeps the last of two quick picks, on screen and for next time", async () => {
    await open(["en-US"]);
    await app.startLanguage();
    await Promise.all([app.setLanguage("zh-cn"), app.setLanguage("en")]);
    expect(document.documentElement.lang).toBe("en-GB");
    expect(saved.get(KEY)).toBe("en");
  });

  it("writes dates in Simplified Chinese on a Traditional Chinese computer", async () => {
    await open(["zh-TW", "en-US"], "zh-cn");
    await app.startLanguage();
    expect(app.appIntl()).toBe("zh-CN");
  });

  it("leaves dates to the reader's browser on the website", async () => {
    await open(["de-DE"]);
    expect(app.appIntl()).toBeUndefined();
    const { formatRelative } = await import("../../app/src/lib/format");
    expect(formatRelative(new Date(Date.now() - 5 * 60_000).toISOString())).toBe("5m ago");
    expect(app.count(WORDS, 1)).toBe("1 sound");
    expect(app.count(WORDS, 0)).toBe("0 sounds");
    expect(app.count(WORDS, 1200)).toBe(`${(1200).toLocaleString()} sounds`);
  });
});

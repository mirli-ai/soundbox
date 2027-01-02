/** The app's language: what it follows, and English where a translation has a gap. */
import { describe, expect, it } from "vitest";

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
  });

  it("does not answer Traditional Chinese in Simplified", () => {
    expect(match("zh-TW", "en-US")).toBe("en");
    expect(match("zh-Hant-HK")).toBe("en");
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

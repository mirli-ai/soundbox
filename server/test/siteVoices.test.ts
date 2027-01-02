/**
 * The website's Kokoro list (/voices/languages) against the catalog.
 */

import { describe, expect, it, vi } from "vitest";

import { CATALOG_EXTRA, MODELS } from "../src/models/audiocpp.js";
import { KOKORO_LANGUAGES } from "../../app/src/content/voices/kokoro.js";
import { searchKokoro } from "../../app/src/content/voices/kokoro-search.js";

describe("the website's Kokoro voices", () => {
  it("are the catalog's, less the Japanese ones the GGUF cannot read", () => {
    const kokoro = [...MODELS, ...CATALOG_EXTRA].find((m) => m.id === "audiocpp-kokoro")!;
    const listed = KOKORO_LANGUAGES.flatMap((l) => l.voices.map((v) => v.id));
    expect([...listed].sort()).toEqual((kokoro.voice_ids ?? []).filter((id) => !/^j[fm]_/.test(id)).sort());
  });
});

describe("searching the website's Kokoro voices", () => {
  const ids = (query: string, filter = {}) => [...searchKokoro(query, filter).ids].sort();

  it("matches names, IDs, languages and accents", () => {
    expect(ids("heart")).toEqual(["af_heart"]);
    expect(ids("AF_HEART")).toEqual(["af_heart"]);
    expect(ids("french")).toEqual(["ff_siwis"]);
    expect(ids("mandarin")).toEqual(ids("chinese"));
    expect(ids("brazilian")).toEqual(["pf_dora", "pm_alex", "pm_santa"]);
  });

  it("finds English language names whatever the browser's language", async () => {
    const Real = Intl.DisplayNames;
    vi.stubGlobal("Intl", Object.assign(Object.create(Intl), {
      DisplayNames: class extends Real {
        constructor(locale: string[] | undefined, options: Intl.DisplayNamesOptions) {
          super(locale ?? ["de"], options);
        }
      },
    }));
    vi.resetModules();
    const german = await import("../../app/src/content/voices/kokoro-search.js");
    vi.unstubAllGlobals();
    expect([...german.searchKokoro("chinese", {}).ids].sort()).toEqual(ids("mandarin"));
    expect([...german.searchKokoro("chinesisch", {}).ids].sort()).toEqual(ids("mandarin"));
  });

  it("does not find male in female, and takes words in any order", () => {
    expect(ids("male").every((id) => id[1] === "m")).toBe(true);
    expect(ids("british female")).toEqual(["bf_alice", "bf_emma", "bf_isabella", "bf_lily"]);
    expect(ids("female british")).toEqual(ids("british female"));
  });

  it("applies the filters on top of the search", () => {
    expect(ids("santa", { language: "es" })).toEqual(["em_santa"]);
    expect(ids("", { gender: "female", accent: "british" })).toEqual(ids("british female"));
    expect(ids("nobody")).toEqual([]);
  });
});

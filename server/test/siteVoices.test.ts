/**
 * The website's Kokoro list (/voices/languages) against the catalog.
 */

import { describe, expect, it } from "vitest";

import { CATALOG_EXTRA, MODELS } from "../src/models/audiocpp.js";
import { KOKORO_LANGUAGES } from "../../app/src/content/voices/kokoro.js";

describe("the website's Kokoro voices", () => {
  it("are the catalog's, less the Japanese ones the GGUF cannot read", () => {
    const kokoro = [...MODELS, ...CATALOG_EXTRA].find((m) => m.id === "audiocpp-kokoro")!;
    const listed = KOKORO_LANGUAGES.flatMap((l) => l.voices.map((v) => v.id));
    expect([...listed].sort()).toEqual((kokoro.voice_ids ?? []).filter((id) => !/^j[fm]_/.test(id)).sort());
  });
});

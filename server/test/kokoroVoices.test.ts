/**
 * Kokoro's voice list against what the GGUF Mirli downloads can read.
 *
 * Japanese needs two things that download lacks: the UniDic dictionary, which
 * upstream ships only in `kokoro-82m-multilingual-q8_0.gguf` (933 MB, against
 * 190 MB), and a separately installed MeCab library. Without them every
 * `jf_`/`jm_` voice fails. Bring the voices back only with both in place.
 */

import { describe, expect, it } from "vitest";

import { CATALOG_EXTRA, MODELS } from "../src/models/audiocpp.js";

describe("the Kokoro catalog entry", () => {
  const kokoro = [...MODELS, ...CATALOG_EXTRA].find((m) => m.id === "audiocpp-kokoro")!;

  it("offers no Japanese voice", () => {
    expect(kokoro.voice_ids?.filter((id) => /^j[fm]_/.test(id))).toEqual([]);
  });

  it("states the number of voices it has", () => {
    expect(kokoro.voice_ids).toHaveLength(49);
    expect(kokoro.description).toContain("49 preset voices");
    expect(kokoro.description).not.toContain("Japanese");
  });
});

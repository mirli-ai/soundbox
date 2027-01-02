/** What Mirli says a model needs, and the options that keep it there. */
import { expect, it } from "vitest";

import { catalogById } from "../src/models/audiocpp.js";
import { MODELS } from "@/content/models/models";

it("the website and the app give the same video memory for a model", () => {
  const different = MODELS.flatMap((page) => {
    const entry = catalogById().get(page.catalogId);
    return entry && entry.vram_estimate_mb !== page.spec.vramEstimateMb
      ? [`${page.catalogId}: app ${entry.vram_estimate_mb}, website ${page.spec.vramEstimateMb}`]
      : [];
  });
  expect(different).toEqual([]);
});

it("ACE-Step runs with its memory saver, which its figure assumes", () => {
  for (const id of ["audiocpp-ace-step", "audiocpp-ace-step-base"]) {
    expect(catalogById().get(id)?.session_options).toEqual({ "ace_step.mem_saver": "true" });
  }
});

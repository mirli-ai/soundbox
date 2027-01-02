/** What the create form keeps when the model changes (app/src/lib/session-store.ts). */

import { expect, it } from "vitest";

import type { Model, Sound } from "../../app/src/lib/api.js";
import { modelChange, useSessionStore } from "../../app/src/lib/session-store.js";

const model = (id: string, category: string, supports: object) =>
  ({ id, category, max_duration_s: 30, defaults: { duration_s: 10, steps: 8, cfg: 1 }, supports: { steps: true, cfg: true, ...supports } }) as unknown as Model;
const MODELS = [model("song", "music", { extend: true }), model("song-2", "music", { extend: true }), model("thud", "sfx", {})];

/** A track being extended, as the Music page leaves it. */
const extending = {
  ...useSessionStore.getState().settings,
  modelId: "song",
  prompt: "slow piano",
  negativePrompt: "drums",
  lyrics: "[verse]",
  tags: ["calm"],
  seed: 7,
  seedLocked: true,
  steps: 50,
  edit: "extend" as const,
  sourceSound: { id: "s1" } as Sound,
};

it("clears the last page's settings when Music gives way to SFX", () => {
  // The SFX page mounts while the music model is still the chosen one.
  const mounted = modelChange("", MODELS, extending);
  expect(mounted).toEqual({ modelId: "song" });
  const { modelId, patch } = modelChange(mounted.modelId, MODELS, { ...extending, modelId: "thud" });
  expect(modelId).toBe("thud");
  expect(patch).toMatchObject({ edit: null, sourceSound: null, lyrics: "", negativePrompt: "", tags: [], seed: null, seedLocked: false, steps: 8 });
  expect(patch).not.toHaveProperty("prompt");
});

it("keeps saved settings on a first mount, and while models load", () => {
  expect(modelChange("", MODELS, extending).patch).toBeUndefined();
  expect(modelChange("", undefined, extending)).toEqual({ modelId: "" });
  expect(modelChange("song", MODELS, extending).patch).toBeUndefined();
});

it("keeps an edit that the next model can also run", () => {
  const { patch } = modelChange("song", MODELS, { ...extending, modelId: "song-2" });
  expect(patch).not.toHaveProperty("edit");
  expect(patch).not.toHaveProperty("lyrics");
});

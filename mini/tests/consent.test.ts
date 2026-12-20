import { composerBlocker } from "../../app/src/lib/composer-blocker";
import { expect, it, vi } from "vitest";
import { api, separator } from "../src/api";
import { confirmModel, useModelReview } from "../src/model-consent";

vi.mock("../../app/src/lib/api", () => ({ DESKTOP_CAPABILITIES: {} }));
vi.mock("../../app/src/lib/mock", () => ({ mockApi: {} }));

it("blocks loading and speech before consent and remembers acceptance for that model only", async () => {
  const id = "browser-kokoro-en";
  const pending = api.downloadModel(id);
  const first = useModelReview.getState().current!;
  expect(first.model.id).toBe(id);
  expect(await api.listJobs()).toHaveLength(0);
  first.finish(false);
  await expect(pending).rejects.toMatchObject({ name: "AbortError" });
  const speech = api.speak({ model: id, lines: [{ text: "Example" }] });
  useModelReview.getState().current!.finish(false);
  await expect(speech).rejects.toMatchObject({ name: "AbortError" });
  expect(await api.listJobs()).toHaveLength(0);
  const approve = confirmModel(first.model);
  useModelReview.getState().current!.finish(true);
  await approve;
  await confirmModel(first.model);
  expect(useModelReview.getState().current).toBeUndefined();
  const other = api.generate({ model: "mirli-synth-fx", prompt: "click", duration_s: 1 });
  expect(useModelReview.getState().current!.model.id).toBe("mirli-synth-fx");
  useModelReview.getState().current!.finish(false);
  await expect(other).rejects.toMatchObject({ name: "AbortError" });
});

it("requires fresh research confirmation for each separation", async () => {
  for (let i = 0; i < 2; ++i) {
    const pending = confirmModel(separator);
    expect(useModelReview.getState().current?.model).toBe(separator);
    useModelReview.getState().current!.finish(true);
    await pending;
  }
});

it("routes browser recovery through the selector instead of a desktop-only page", () => {
  for (const status of ["incomplete", "error"] as const) {
    const result = composerBlocker({
      modelId: separator.id, model: { ...separator, status }, modelsLoading: false,
      prompt: "test", edit: null, duration: 2, sourceDurationS: null,
    });
    expect(result?.sentence).toContain("model selector");
    expect(result?.link).toBeUndefined();
  }
});

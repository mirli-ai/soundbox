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
  const other = api.generate({ model: "webgpu-stable-audio-open-small", prompt: "click", duration_s: 1 });
  expect(useModelReview.getState().current!.model.id).toBe("webgpu-stable-audio-open-small");
  useModelReview.getState().current!.finish(false);
  await expect(other).rejects.toMatchObject({ name: "AbortError" });
});

it("remembers terms across reloads, but asks again after changes or clearing storage", async () => {
  const data = new Map<string, string>();
  vi.stubGlobal("localStorage", { getItem: data.get.bind(data), setItem: data.set.bind(data) });
  const count = vi.fn();
  vi.doMock("../src/telemetry", () => ({ count }));
  try {
    vi.resetModules();
    const page = await import("../src/model-consent");
    const first = page.confirmModel(separator);
    page.useModelReview.getState().current!.finish(true);
    await first;
    vi.resetModules();
    const next = await import("../src/model-consent");
    const repeat = next.confirmModel(separator);
    expect(next.useModelReview.getState().current).toBeUndefined();
    await repeat;
    const changed = next.confirmModel({ ...separator, license: { ...separator.license, note: "Updated" } });
    next.useModelReview.getState().current!.finish(false);
    await expect(changed).rejects.toMatchObject({ name: "AbortError" });
    data.clear();
    const again = next.confirmModel(separator);
    next.useModelReview.getState().current!.finish(true);
    await again;
    expect(count.mock.calls).toEqual(["shown", "accepted", "shown", "cancelled", "shown", "accepted"]
      .map(detail => ["model_terms", detail, separator.id]));
  } finally {
    vi.unstubAllGlobals();
    vi.doUnmock("../src/telemetry");
    vi.resetModules();
  }
});

it("falls back to page memory when storage is blocked", async () => {
  vi.stubGlobal("localStorage", undefined);
  try {
    const pending = confirmModel(separator);
    useModelReview.getState().current!.finish(true);
    await pending;
    await confirmModel(separator);
  } finally { vi.unstubAllGlobals(); }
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

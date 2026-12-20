import { expect, it, vi } from "vitest";
import { api } from "../src/api";
import { renderBrowserAudio, WEBGPU_SPECS } from "../src/webgpu-models";
import { stereo, timestep } from "mirli-test/stable-audio";
import { cachedFileBytes, base, files } from "mirli-test/browser-files";

vi.mock("../src/model-consent", () => ({ confirmModel: async () => {} }));
vi.mock("../../app/src/lib/api", () => ({ DESKTOP_CAPABILITIES: {} }));
vi.mock("../../app/src/lib/mock", () => ({ mockApi: {} }));
vi.mock("../src/song-store", () => ({ loadSongs: async () => [], saveSong: async () => {} }));
const synth = vi.hoisted(() => vi.fn(async () => new Float32Array([0, 0.5, -0.5])));
vi.mock("phonon-tts", () => ({
  PhononTTS: { load: async () => ({ synth, sampleRate: 24000, dispose() {} }) },
}));

const voice = WEBGPU_SPECS.find(s => s.model.category === "voice")!.id;

it("offers speech without WebGPU and stores a spoken line as a mono take", async () => {
  expect((await api.listModels()).map(m => m.id)).toEqual([voice, "browser-kokoro-en", "mirli-synth-fx", "browser-htdemucs"]);
  const { job_id } = await api.speak({ model: voice, lines: [{ text: "Hello" }], seed: 17 });
  await vi.waitFor(async () => expect(await api.getJob(job_id)).toMatchObject({ kind: "speak", status: "done" }));
  expect(synth).toHaveBeenCalledWith("Hello", expect.objectContaining({ seed: 17 }));
  const { items } = await api.listSounds({ models: [voice] });
  expect(items[0]).toMatchObject({ sample_rate: 24000, channels: 1, prompt: "Hello", size_bytes: 50 });
  expect((await api.listSounds({ models: [WEBGPU_SPECS[0].id] })).items).toEqual([]);
});

it("skips a cancelled render and accepts the next request", async () => {
  const req = { model: voice, prompt: "Test", durationS: 0 };
  await expect(renderBrowserAudio(req, undefined, AbortSignal.abort())).rejects.toMatchObject({ name: "AbortError" });
  expect((await renderBrowserAudio(req)).channels).toBe(1);
});

it("uses the eight-step shifted schedule and interleaves before trimming padding", () => {
  expect(timestep(0)).toBe(1);
  expect(timestep(4)).toBeCloseTo(0.890903);
  expect(timestep(8)).toBe(0);
  expect([...stereo(new Float32Array([1, 2, 9, -1, -2, 9]), 2)]).toEqual([0.5, -0.5, 1, -1]);
});

it("counts only files for the requested model revision", async () => {
  const keys = async () => [{ url: base + "dit.onnx" }, { url: base.replace(/resolve\/.+/, "resolve/main/cond.onnx") }];
  vi.stubGlobal("caches", { open: async () => ({ keys }) });
  try {
    expect(await cachedFileBytes(false)).toBe(files["dit.onnx"]);
    expect(await cachedFileBytes(true)).toBe(0);
  } finally {
    vi.unstubAllGlobals();
  }
});

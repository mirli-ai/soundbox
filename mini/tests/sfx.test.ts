import { expect, it, vi } from "vitest";
import { api } from "../src/api";

vi.mock("../src/model-consent", () => ({ confirmModel: async () => {} }));
vi.mock("../../app/src/lib/api", () => ({ DESKTOP_CAPABILITIES: {} }));
vi.mock("../../app/src/lib/mock", () => ({ mockApi: {} }));
vi.mock("../src/song-store", () => ({ loadSongs: async () => [], saveSong: async () => {} }));
vi.mock("mirli-test/browser-files", () => ({
  base: "https://example.invalid/", SFX_CACHE: "test",
  cachedFileBytes: async () => 0, totalBytes: () => 5, voiceFiles: {},
  files: { "tokenizer.json": 2, "cond.onnx": 1, "dit.onnx": 1, "dec.onnx": 1 },
}));
vi.mock("@huggingface/tokenizers", () => ({
  Tokenizer: class { encode() { return { ids: [7, 8] }; } },
}));
const run = vi.hoisted(() => vi.fn(async (input) => {
  if (input.input_ids) {
    expect([...input.input_ids.data.slice(0, 4)]).toEqual([7n, 8n, 1n, 0n]);
    expect([...input.attention_mask.data.slice(0, 4)]).toEqual([1n, 1n, 1n, 0n]);
    return { cross: {}, global: {} };
  }
  if (input.x) {
    expect(input.x.dims).toEqual([1, 64, 256]);
    return { v: { data: new Float32Array(64 * 256) } };
  }
  expect(input.z.dims).toEqual([1, 64, 22]);
  return { audio: { data: new Float32Array(2 * 22 * 2048).fill(0.5) } };
}));
vi.mock("onnxruntime-web/webgpu", () => ({
  env: { wasm: {} },
  InferenceSession: { create: async () => ({ run }) },
  Tensor: class {
    constructor(public type: string, public data: unknown, public dims: number[]) {}
  },
}));

it("conditions, runs eight denoising steps and saves exactly one second of stereo audio", async () => {
  vi.stubGlobal("fetch", async (url: string) => new Response(url.endsWith(".json") ? "{}" : "x"));
  try {
    const { job_id } = await api.generate({ model: "webgpu-stable-audio-open-small", prompt: "Rain", duration_s: 1, seed: 42 });
    await vi.waitFor(async () => expect(await api.getJob(job_id)).toMatchObject({ status: "done" }));
    expect(run).toHaveBeenCalledTimes(10);
    const { items } = await api.listSounds();
    expect(items[0]).toMatchObject({ sample_rate: 44100, channels: 2, duration_s: 1, seed: 42, steps: 8 });
  } finally {
    vi.unstubAllGlobals();
  }
});

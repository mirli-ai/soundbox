/** Renders of an exact length (src/audio/exactLength.ts). The model is a stub. */

import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { buildApp } from "../src/app.js";
import { type Audio, frameCount, readWav } from "../src/audio/dsp.js";
import { exactLength } from "../src/audio/exactLength.js";
import { Config } from "../src/config.js";
import type { JobHandle } from "../src/jobs.js";
import type { MirliService } from "../src/service.js";

const SR = 48000;
/** `lead` seconds of silence, then `seconds` of a tone. */
const tone = (lead: number, seconds: number): Audio => {
  const from = Math.round(lead * SR);
  return [Float32Array.from({ length: from + Math.round(seconds * SR) }, (_, i) => (i < from ? 0 : 0.3 * Math.sin((i - from + 20) * 0.06)))];
};
const loudestIn = (audio: Audio, from: number, to: number) =>
  audio[0]!.slice(Math.round(from * SR), Math.round(to * SR)).reduce((a, v) => Math.max(a, Math.abs(v)), 0);

it("starts on the sound, and fades where it is cut", () => {
  const out = exactLength(tone(0.5, 4), SR, 2);
  expect(frameCount(out)).toBe(2 * SR);
  expect(loudestIn(out, 0, 0.03)).toBeGreaterThan(0.2);
  expect(Math.abs(out[0]!.at(-1)!)).toBeLessThan(0.01);
});

it("ends a short sound in silence", () => {
  const out = exactLength(tone(0, 0.4), SR, 1.5);
  expect(frameCount(out)).toBe(1.5 * SR);
  expect(loudestIn(out, 0.1, 0.4)).toBeGreaterThan(0.2);
  expect(loudestIn(out, 0.45, 1.5)).toBe(0);
});

let dataDir: string;
let svc: MirliService;
let app: ReturnType<typeof buildApp>;
const handle = { phase: vi.fn(), progress: vi.fn(), checkCancelled: vi.fn() } as unknown as JobHandle;

beforeEach(async () => {
  dataDir = await mkdtemp(join(tmpdir(), "mirli-exact-"));
  app = buildApp(new Config(dataDir), { serveUi: false });
  svc = (app as unknown as { soundbox: MirliService }).soundbox;
  let n = 0;
  vi.spyOn(svc.models, "get").mockReturnValue({
    loaded: true,
    describe: () => ({
      name: "Stub", task: "gen", category: "sfx", family: "stub", sample_rate: SR, max_duration_s: 30, supports: {},
    }),
    // Early, late and long: what models do with the length they are asked for.
    generate: async () => ({ audio: [tone(0, 0.6), tone(0.3, 3), tone(0, 5)][n++ % 3], sampleRate: SR }),
  } as never);
}, 20_000);
afterEach(async () => {
  vi.restoreAllMocks();
  await app.close();
  await rm(dataDir, { recursive: true, force: true });
});

it("makes every variation exactly as long as asked", async () => {
  const { sounds } = await (
    svc as unknown as { runGenerate: (h: JobHandle, r: unknown) => Promise<{ sounds: string[] }> }
  ).runGenerate(handle, { model: "stub", prompt: "door", duration_s: 2.345, exact_length: true, variations: 3, tags: [] });
  expect(sounds).toHaveLength(3);
  for (const id of sounds) {
    expect(svc.getSound(id)!.duration_s).toBe(2.345);
    expect(frameCount(readWav(svc.absolutePath(id)!).audio)).toBe(Math.round(2.345 * SR));
  }
});

it.each([
  [{ loop: true }, "Loop"],
  [{ edit: "extend", source_sound_id: "s1" }, "extend"],
])("refuses an exact length with %o", async (extra, named) => {
  const res = await app.inject({
    method: "POST", url: "/api/generate", payload: { model: "stub", prompt: "door", duration_s: 3, exact_length: true, ...extra },
  });
  expect(res.statusCode).toBe(400);
  expect(res.body).toContain(named);
});

/** Fitting a take to a length, with its ending at the end. */

import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { frameCount, readWav } from "../src/audio/dsp.js";
import { beforeEnding, endingRenderSeconds, fitEnding, promptTempo } from "../src/audio/ending.js";
import { buildApp } from "../src/app.js";
import { Config } from "../src/config.js";
import type { JobHandle } from "../src/jobs.js";
import type { MirliService } from "../src/service.js";

const SR = 48_000;
// The passes test resamples and writes several files, slow on a busy machine.
vi.setConfig({ testTimeout: 20_000 });
/** A tone that plays to `end` seconds of `seconds`, with the time of each
 *  sample readable from its second channel. */
function take(seconds: number, end: number): Float32Array[] {
  const n = Math.round(seconds * SR);
  const tone = Float32Array.from({ length: n }, (_, i) =>
    i < end * SR ? 0.3 * Math.sin((2 * Math.PI * 220 * i) / SR) * Math.min(1, (end * SR - i) / SR) : 0,
  );
  const clock = Float32Array.from({ length: n }, (_, i) => (i < end * SR ? 0.01 + i / SR / 1000 : 0));
  return [tone, clock];
}
const startOf = (audio: Float32Array[]) => (audio[1]![SR]! - 0.01) * 1000 - 1;
const lastSound = (audio: Float32Array[]) => audio[0]!.findLastIndex((v) => Math.abs(v) > 1e-3) / SR;

describe("fitEnding", () => {
  it("puts the music's end at the end, by taking from the front", () => {
    const fitted = fitEnding(take(18, 16.5), SR, 15);
    expect(frameCount(fitted)).toBe(15 * SR);
    expect(Math.abs(startOf(fitted) - 1.7)).toBeLessThan(0.15);
    expect(lastSound(fitted)).toBeGreaterThan(14.6);
  });
  it("takes whole beats when the prompt names a tempo", () => {
    const fitted = fitEnding(take(18, 16.7), SR, 15, 120);
    expect(startOf(fitted)).toBeCloseTo(2, 3);
    expect(frameCount(fitted)).toBe(15 * SR);
    expect(lastSound(fitted)).toBeGreaterThan(14.6);
  });
  it("ends on time at a slow tempo, beat or not", () => {
    for (const bpm of [40, 50, 60, 75, 90, 100, 120, 140]) {
      for (const end of [16.1, 16.3, 16.55, 16.8, 17.1]) {
        const n = 22 * SR;
        const x = Float32Array.from({ length: n }, (_, i) => (i < end * SR ? 0.3 * Math.sin((2 * Math.PI * 220 * i) / SR) : 0));
        const last = fitEnding([x], SR, 15, bpm)[0]!.findLastIndex((v) => Math.abs(v) > 1e-3) / SR;
        expect([bpm, end, last > 14.3]).toEqual([bpm, end, true]);
      }
    }
  });
  it("keeps a hit at the front of a noise floor", () => {
    const hit = Float32Array.from({ length: 10 * SR }, (_, i) => (i < SR ? 0.3 * Math.sin(i / 20) : 0.004 * Math.sin(i * 1.7)));
    expect(Math.max(...fitEnding([hit], SR, 3)[0]!.subarray(0, SR))).toBeGreaterThan(0.29);
  });
  it("is as loud as the take in a very short region", () => {
    const n = 8 * SR;
    const x = Float32Array.from({ length: n }, (_, i) => 0.3 * Math.sin(i / 20) * (i < 4 * SR ? 1 : Math.exp(-(i / SR - 4) * 2)));
    expect(Math.max(...fitEnding([x], SR, 0.5)[0]!)).toBeGreaterThan(0.1);
  });
  it("has enough to spare for a short region", () => {
    for (const seconds of [3, 8, 20]) {
      const render = endingRenderSeconds(seconds, 120);
      expect(lastSound(fitEnding(take(render, render - 6.6), SR, seconds))).toBeGreaterThan(seconds - 0.5);
    }
  });
  it("is heard when it is shorter than a beat", () => {
    for (const seconds of [0.5, 0.8, 1]) {
      const [left] = fitEnding(take(3, 2.6), SR, seconds, 60);
      const loud = left!.filter((v) => Math.abs(v) > 1e-3).length;
      expect(loud / SR).toBeGreaterThan(seconds * 0.4);
    }
  });
  it("leaves the start alone when the music ends early", () => {
    const fitted = fitEnding(take(18, 13), SR, 15);
    expect(startOf(fitted)).toBeCloseTo(0, 3);
    expect(frameCount(fitted)).toBe(15 * SR);
  });
  it("fades music that never ended", () => {
    const fitted = fitEnding([Float32Array.from({ length: 10 * SR }, (_, i) => 0.3 * Math.sin(i / 20))], SR, 8);
    const level = (from: number) => Math.max(...fitted[0]!.subarray(from * SR, from * SR + 2000));
    expect(level(7)).toBeGreaterThan(0.25);
    expect(level(7.7)).toBeLessThan(0.2);
    expect(Math.abs(fitted[0]!.at(-1)!)).toBeLessThan(1e-3);
  });
  it("does not take the noise a model leaves behind for music", () => {
    const noisy = take(18, 15);
    noisy[0] = noisy[0]!.map((v, i) => v + 0.002 * Math.sin(i * 1.7));
    const fitted = fitEnding(noisy, SR, 12);
    expect(startOf(fitted)).toBeGreaterThan(2.9);
    expect(startOf(fitted)).toBeLessThan(3.4);
  });
  it("survives silence", () => {
    expect(frameCount(fitEnding([new Float32Array(SR)], SR, 2))).toBe(2 * SR);
  });
});

describe("a take with more to come", () => {
  /** Levels per second, as a tone. */
  const levels = (db: number[]) => [
    Float32Array.from({ length: db.length * SR }, (_, i) => 10 ** (db[Math.floor(i / SR)]! / 20) * Math.sin(i / 20)),
  ];
  const loud = (n: number) => Array<number>(n).fill(-18);
  it("goes on from before the model wound down", () => {
    const early = levels([...loud(42), ...Array<number>(18).fill(-33)]);
    expect(beforeEnding(early, SR, 54)).toBe(42);
    expect(beforeEnding(levels(loud(60)), SR, 54)).toBe(54);
    // A quiet passage inside the music is no ending.
    expect(beforeEnding(levels([...loud(18), -31, -31, -30, -35, ...loud(38)]), SR, 54)).toBe(54);
    expect(beforeEnding(levels([...loud(31), ...Array<number>(29).fill(-60)]), SR, 40)).toBe(31);
  });
  it("leaves out what a model starts after its ending", () => {
    const fitted = fitEnding(levels([...loud(24), -35, -70, -70, -30, -25]), SR, 20);
    expect(lastSound(fitted)).toBeGreaterThan(19.5);
    // The quiet end of the music, not the two seconds after the gap.
    const rmsOf = (from: number) => Math.sqrt(fitted[0]!.subarray(from * SR, (from + 1) * SR).reduce((a, v) => a + v * v, 0) / SR);
    expect(rmsOf(17)).toBeGreaterThan(0.07);
  });
});

it("reads a tempo from a prompt", () => {
  expect(promptTempo("warm piano, 100 BPM, hopeful")).toBe(100);
  expect(promptTempo("92.5bpm")).toBe(92.5);
  expect(promptTempo("999 bpm")).toBeNull();
  expect(promptTempo("slow piano")).toBeNull();
});

it("renders spare audio, up to the maximum", () => {
  expect(endingRenderSeconds(30, 60)).toBeCloseTo(37, 1);
  expect(endingRenderSeconds(58, 60)).toBe(60);
  expect(endingRenderSeconds(60, 60)).toBe(60);
});

describe("generating with an ending", () => {
  let dataDir: string;
  let app: ReturnType<typeof buildApp>;
  let svc: MirliService;
  const handle = { phase: vi.fn(), progress: vi.fn(), checkCancelled: vi.fn() } as unknown as JobHandle;
  const asked: { seconds: number; source: number | null }[] = [];

  beforeAll(async () => {
    dataDir = await mkdtemp(join(tmpdir(), "mirli-ending-"));
    app = buildApp(new Config(dataDir), { serveUi: false });
    svc = (app as unknown as { soundbox: MirliService }).soundbox;
  });
  afterEach(() => vi.restoreAllMocks());
  afterAll(async () => {
    await app.close();
    await rm(dataDir, { recursive: true, force: true });
  });
  function stub(extend = false, category = "music") {
    asked.length = 0;
    vi.spyOn(svc.models, "get").mockReturnValue({
      loaded: true,
      describe: () => ({
        name: "Stub", task: "gen", category, family: "stub", sample_rate: SR, max_duration_s: 30,
        supports: { extend },
      }),
      generate: async (_p: string, d: number, o: { edit?: { sourceDurationS: number } | null }) => {
        asked.push({ seconds: d, source: o.edit?.sourceDurationS ?? null });
        return { audio: [take(d, d - 2)[0]!], sampleRate: SR };
      },
    } as never);
  }
  const run = async (seconds: number) => {
    const { sounds } = await (
      svc as unknown as { runGenerate: (h: JobHandle, r: unknown) => Promise<{ sounds: string[] }> }
    ).runGenerate(handle, {
      model: "stub", prompt: "piano", duration_s: seconds, variations: 1, tags: [], ending: true,
    });
    return svc.getSound(sounds[0]!)!;
  };

  it("returns exactly the length asked for", async () => {
    stub();
    const sound = await run(12.34);
    expect(asked[0]!.seconds).toBeGreaterThan(14);
    expect(sound.duration_s).toBeCloseTo(12.34, 2);
    expect(lastSound(readWav(svc.absolutePath(sound.id)!).audio)).toBeGreaterThan(11.9);
  });

  it("goes past the maximum in passes, on a model that extends", async () => {
    stub(true);
    const sound = await run(70);
    expect(asked[0]).toEqual({ seconds: 30, source: null });
    expect(asked.length).toBeGreaterThan(2);
    expect(asked.slice(1).every((a) => a.source !== null && a.seconds <= 30)).toBe(true);
    expect(sound.duration_s).toBeCloseTo(70, 2);
  });

  it("refuses what it cannot do", async () => {
    stub();
    const post = (extra: object) =>
      app.inject({ method: "POST", url: "/api/generate", payload: { model: "stub", prompt: "x", duration_s: 5, ending: true, ...extra } });
    expect((await post({ loop: true })).json().detail).toMatch(/cannot be combined with Loop/);
    expect((await post({ duration_s: 70 })).json().detail).toMatch(/at most 30s/);
    stub(false, "sfx");
    expect((await post({})).json().detail).toMatch(/needs a music model/);
  });
});

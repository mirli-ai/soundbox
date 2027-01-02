/** Loops end to end on the server: generating one, refusing one, moving its
 *  points, and repeating it in a studio mix. The model is a stub. */

import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { frameCount, readWav, writeWav } from "../src/audio/dsp.js";
import { checkSeam, seamWarnings } from "../src/audio/loop.js";
import { readWavLoop } from "../src/audio/smpl.js";
import { type PlannedClip, renderMixLanes } from "../src/audiobook/export-mix.js";
import { chapterMix } from "../src/audiobook/publish/mix.js";
import type { Chapter } from "../src/audiobook/types.js";
import { buildApp } from "../src/app.js";
import { Config } from "../src/config.js";
import type { JobHandle } from "../src/jobs.js";
import type { MirliService } from "../src/service.js";

const SR = 48000;
const noise = (seconds: number): Float32Array[] => {
  let s = 7;
  return [
    Float32Array.from({ length: Math.round(seconds * SR) }, () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return 0.2 * (s / 2 ** 31 - 1);
    }),
  ];
};

// Each test starts a whole server, which takes seconds on a busy machine.
vi.setConfig({ testTimeout: 20_000 });

let dataDir: string;
let svc: MirliService;
let app: ReturnType<typeof buildApp>;
const asked: number[] = [];
const handle = { phase: vi.fn(), progress: vi.fn(), checkCancelled: vi.fn() } as unknown as JobHandle;

/** A model that renders as long as it is asked to, or `cap` if shorter. */
function stub(cap = Infinity) {
  asked.length = 0;
  vi.spyOn(svc.models, "get").mockReturnValue({
    loaded: true,
    describe: () => ({
      name: "Stub", task: "gen", category: "sfx", family: "stub", sample_rate: SR, max_duration_s: 30, supports: {},
    }),
    generate: async (_p: string, d: number) => {
      asked.push(d);
      return { audio: noise(Math.min(d, cap)), sampleRate: SR };
    },
  } as never);
}

const run = async (extra: Record<string, unknown> = {}) => {
  const { sounds } = await (
    svc as unknown as { runGenerate: (h: JobHandle, r: unknown) => Promise<{ sounds: string[] }> }
  ).runGenerate(handle, { model: "stub", prompt: "rain", duration_s: 4, variations: 1, tags: [], ...extra });
  return svc.getSound(sounds[0]!)!;
};

const patch = (id: string, body: unknown) =>
  app.inject({ method: "PATCH", url: `/api/sounds/${id}`, payload: body as object });

beforeEach(async () => {
  dataDir = await mkdtemp(join(tmpdir(), "mirli-loops-"));
  app = buildApp(new Config(dataDir), { serveUi: false });
  svc = (app as unknown as { soundbox: MirliService }).soundbox;
});
afterEach(async () => {
  vi.restoreAllMocks();
  await app.close();
  await rm(dataDir, { recursive: true, force: true });
});

describe("generating a loop", () => {
  it("renders spare audio, saves a clean loop, and marks it in the library and the file", async () => {
    stub();
    const sound = await run({ loop: true });
    expect(asked[0]).toBeGreaterThan(4);
    expect(Math.abs(sound.duration_s - 4)).toBeLessThan(0.5);

    const path = svc.absolutePath(sound.id)!;
    const { audio } = readWav(path);
    const frames = frameCount(audio);
    expect(seamWarnings(checkSeam(audio, SR))).toEqual([]);
    expect(sound.loop_points!.start_s).toBe(0);
    expect(Math.round(sound.loop_points!.end_s * SR)).toBe(frames);
    expect(readWavLoop(path)).toEqual({ start: 0, end: frames });
    expect(sound.size_bytes).toBe((await readFile(path)).length);

    // What a download hands over is that same file.
    const file = await app.inject({ url: sound.file });
    expect(file.rawPayload.equals(await readFile(path))).toBe(true);
  });

  it("changes nothing for a plain render", async () => {
    stub();
    const sound = await run();
    expect(asked[0]).toBe(4);
    expect(sound.loop_points).toBeNull();
    const bytes = await readFile(svc.absolutePath(sound.id)!);
    expect(bytes.includes("smpl")).toBe(false);
    expect(bytes.length).toBe(sound.size_bytes);
  });

  it("refuses a one-shot with the reason, before rendering and after", async () => {
    stub(1);
    const early = await app.inject({
      method: "POST", url: "/api/generate", payload: { model: "stub", prompt: "click", duration_s: 1, loop: true },
    });
    expect(early.statusCode).toBe(400);
    expect(early.json().detail).toMatch(/at least 2s; 1s is a one-shot/);
    // Asked for 4 s, and the model came back with 1.
    await expect(run({ loop: true })).rejects.toThrow(/one-shot: 1\.0s/);
    expect(svc.listSounds().items).toHaveLength(0);
  });

  it("refuses a loop of an edit or a split", async () => {
    stub();
    const res = await app.inject({
      method: "POST", url: "/api/generate",
      payload: { model: "stub", prompt: "rain", duration_s: 5, loop: true, separate: { keep: [] } },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json().detail).toMatch(/cannot be combined with a split/);
  });
});

describe("moving loop points", () => {
  it("sets, moves and clears them, leaving the audio's bytes alone", async () => {
    stub();
    const { id } = await run();
    const path = svc.absolutePath(id)!;
    const before = await readFile(path);

    const set = await patch(id, { loop_points: { start_s: 0.5, end_s: 3.25 } });
    expect(set.json().loop_points).toEqual({ start_s: 0.5, end_s: 3.25 });
    expect(readWavLoop(path)).toEqual({ start: 24000, end: 156000 });
    expect(set.json().size_bytes).toBe((await readFile(path)).length);

    // Any other change leaves them.
    expect((await patch(id, { name: "Rain" })).json().loop_points).not.toBeNull();

    const cleared = await patch(id, { loop_points: null });
    expect(cleared.json().loop_points).toBeNull();
    expect((await readFile(path)).equals(before)).toBe(true);
    expect(cleared.json().size_bytes).toBe(before.length);
  });

  it("refuses points outside the sound, and changes nothing else", async () => {
    stub();
    const { id, name } = await run();
    for (const loop_points of [{ start_s: 1, end_s: 9 }, { start_s: 2, end_s: 1 }, { start_s: 1, end_s: 1.01 }]) {
      expect((await patch(id, { name: "changed", loop_points })).statusCode).toBe(400);
    }
    expect(svc.getSound(id)!.name).toBe(name);
    expect((await patch("missing", { loop_points: null })).statusCode).toBe(404);
  });
});

describe("a studio clip longer than its loop", () => {
  const clip = (path: string, extra: Partial<PlannedClip>): PlannedClip => ({
    path, start_s: 0, trim_start_s: 0, length_s: null, lane: 0, fade_in_s: 0, fade_out_s: 0, gain_db: 0, ...extra,
  });

  it("repeats in the export, sample for sample", () => {
    const path = join(dataDir, "a.wav");
    writeWav(path, noise(2), SR);
    const source = readWav(path).audio[0]!;
    const loop = { start_s: 0.5, end_s: 1.5 };
    const out = renderMixLanes({ clips: [clip(path, { length_s: 4, trim_start_s: 0.25, loop })] }).lanes.get(0)![0]!;
    expect(out).toHaveLength(4 * SR);
    expect(out[0]).toBeCloseTo(source[0.25 * SR]!, 5);
    expect(out[1.25 * SR]).toBeCloseTo(source[0.5 * SR]!, 5); // first time round
    expect(out[3.25 * SR + 10]).toBeCloseTo(source[0.5 * SR + 10]!, 5); // third
  });

  it("plays straight when it is not longer, or the sound is not a loop", () => {
    const path = join(dataDir, "a.wav");
    writeWav(path, noise(2), SR);
    const loop = { start_s: 0.5, end_s: 1 };
    const straight = renderMixLanes({ clips: [clip(path, { length_s: 2, loop })] }).lanes.get(0)![0]!;
    expect(straight).toEqual(readWav(path).audio[0]);
    const capped = renderMixLanes({ clips: [clip(path, { length_s: 4 })] }).lanes.get(0)![0]!;
    expect(capped).toHaveLength(2 * SR);
  });

  it("has no sharper step at the seam when the mix resamples it", () => {
    const first = join(dataDir, "first.wav");
    const hum = join(dataDir, "hum.wav");
    writeWav(first, noise(0.1), SR);
    // Whole periods in 2 s, so the file itself loops without a step.
    writeWav(hum, [Float32Array.from({ length: 2 * 44100 }, (_, i) => 0.5 * Math.cos((2 * Math.PI * 441 * i) / 44100))], 44100);
    const loop = { start_s: 0, end_s: 2 };
    const out = renderMixLanes({ clips: [clip(first, {}), clip(hum, { length_s: 5, lane: 1, loop })] }).lanes.get(1)![0]!;
    let seam = 0;
    let elsewhere = 0;
    // The clip's own two edges are not seams.
    for (let i = 100; i < 5 * SR - 100; i++) {
      const step = Math.abs(out[i]! - out[i - 1]!);
      if ([2, 4].some((s) => Math.abs(i - s * SR) <= 32)) seam = Math.max(seam, step);
      else elsewhere = Math.max(elsewhere, step);
    }
    expect(seam).toBeLessThanOrEqual(elsewhere + 1e-4);
  });

  it("repeats in an audiobook's chapter mix, which is redone when the loop moves", async () => {
    stub();
    const sound = await run({ loop: true });
    const story = svc.createStory("Bed");
    svc.createSegment(story.id, { sound_id: sound.id, duration_s: 10, kind: "line" } as never);
    const chapter = { id: "chapter", story_id: story.id } as Chapter;
    const mix = () => {
      const path = chapterMix(svc, chapter)!;
      return { path, audio: readWav(path).audio[0]! };
    };

    const looped = mix();
    expect(looped.audio).toHaveLength(10 * SR);
    const source = readWav(svc.absolutePath(sound.id)!).audio[0]!;
    expect(looped.audio[source.length + 10]).toBeCloseTo(source[10]!, 5);

    await patch(sound.id, { loop_points: { start_s: 0.5, end_s: 3 } });
    const moved = mix();
    expect(moved.path).not.toBe(looped.path);
    expect(moved.audio[source.length + 10]).not.toBeCloseTo(looped.audio[source.length + 10]!, 5);

    await patch(sound.id, { loop_points: null });
    const cleared = mix();
    expect(cleared.path).not.toBe(moved.path);
    expect(cleared.audio).toHaveLength(source.length);
  });

  it("keeps its length when it is placed, and is cut as it plays", async () => {
    stub();
    const sound = await run({ loop: true });
    const story = svc.createStory("Bed");
    const segment = svc.createSegment(story.id, { sound_id: sound.id, duration_s: 10, kind: "line" } as never)!;
    expect(segment.duration_s).toBe(10);
    const halves = svc.splitSegment(segment.id, 7);
    const lengths = halves!.map((h) => h.sound!.duration_s);
    expect(lengths[0]).toBeCloseTo(7, 2);
    expect(lengths[1]).toBeCloseTo(3, 2);
  });
});

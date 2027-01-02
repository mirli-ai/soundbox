/**
 * The automatic quality check wired into generation: a render the model
 * botched is made again once with a new seed, the report is stored with the
 * sound, and a pinned seed is never second-guessed.
 *
 * The model is a stub that hands back samples, so nothing loads or downloads.
 */

import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Config } from "../src/config.js";
import { Database } from "../src/db.js";
import type { JobHandle } from "../src/jobs.js";
import { MirliService } from "../src/service.js";

const SR = 48000;
const tone = (): Float32Array[] => [
  Float32Array.from({ length: SR }, (_, n) => 0.3 * Math.sin((2 * Math.PI * 440 * n) / SR)),
];
const silent = (): Float32Array[] => [new Float32Array(SR)];

let dataDir: string;
let svc: MirliService;

const handle = {
  phase: vi.fn(),
  progress: vi.fn(),
  checkCancelled: vi.fn(),
} as unknown as JobHandle;

/** A model whose renders come from `takes`, one per call. */
function stubModel(task: "sfx" | "tts", takes: (() => Float32Array[])[]) {
  const calls: { seed: number | null }[] = [];
  const next = (seed: number | null) => {
    calls.push({ seed });
    const take = takes[Math.min(calls.length - 1, takes.length - 1)]!;
    return { audio: take(), sampleRate: SR };
  };
  const info = {
    name: "Stub",
    task,
    family: "stub",
    sample_rate: SR,
    max_duration_s: 30,
    supports: {},
  };
  const model = {
    loaded: true,
    describe: () => info,
    generate: vi.fn(async (_p: string, _d: number, o: { seed: number }) => next(o.seed)),
    speak: vi.fn(async (_t: string, o: { seed: number | null }) => next(o.seed)),
  };
  vi.spyOn(svc.models, "get").mockReturnValue(model as never);
  return { model, calls };
}

const generate = (extra: Record<string, unknown> = {}) =>
  (svc as unknown as { runGenerate: (h: JobHandle, r: unknown) => Promise<{ sounds: string[] }> }).runGenerate(
    handle,
    { model: "stub", prompt: "a door", duration_s: 1, variations: 1, tags: [], ...extra },
  );

const speak = (lines: string[], extra: Record<string, unknown> = {}) =>
  (svc as unknown as { runSpeak: (h: JobHandle, r: unknown, s: null) => Promise<{ sounds: string[] }> }).runSpeak(
    handle,
    { model: "stub", lines: lines.map((text) => ({ text })), gap_s: 0.2, tags: [], ...extra },
    null,
  );

beforeEach(async () => {
  dataDir = await mkdtemp(join(tmpdir(), "mirli-qa-gate-"));
  svc = new MirliService(new Config(dataDir));
  vi.spyOn(svc, "resolveVoice" as never).mockReturnValue({
    refPath: null,
    builtinId: null,
    requestOptions: {},
  } as never);
});

afterEach(async () => {
  vi.restoreAllMocks();
  await svc.close();
  await rm(dataDir, { recursive: true, force: true });
});

describe("generate", () => {
  it("stores a passing report with a clean render, and renders once", async () => {
    const { calls } = stubModel("sfx", [tone]);
    const { sounds } = await generate();
    expect(calls).toHaveLength(1);
    const sound = svc.getSound(sounds[0]!)!;
    expect(sound.qa?.verdict).toBe("pass");
    expect(sound.qa?.retried).toBeUndefined();
  });

  it("retries a silent render once with a new seed and keeps the good take", async () => {
    const { calls } = stubModel("sfx", [silent, tone]);
    const { sounds } = await generate();
    expect(calls).toHaveLength(2);
    expect(calls[1]!.seed).not.toBe(calls[0]!.seed);
    const sound = svc.getSound(sounds[0]!)!;
    expect(sound.seed).toBe(calls[1]!.seed);
    expect(sound.qa).toMatchObject({ verdict: "pass", retried: true, retry_reasons: ["silent"] });
  });

  it("keeps a render that fails twice, marked as failed", async () => {
    const { calls } = stubModel("sfx", [silent, silent]);
    const { sounds } = await generate();
    expect(calls).toHaveLength(2);
    const sound = svc.getSound(sounds[0]!)!;
    expect(sound.qa).toMatchObject({ verdict: "fail", retried: true });
    expect(sound.qa?.reasons).toContain("silent");
  });

  it("never retries a pinned seed", async () => {
    const { calls } = stubModel("sfx", [silent, tone]);
    const { sounds } = await generate({ seed: 7 });
    expect(calls).toEqual([{ seed: 7 }]);
    expect(svc.getSound(sounds[0]!)!.qa?.verdict).toBe("fail");
  });

  it("keeps the report across a reopen of the database", async () => {
    stubModel("sfx", [tone]);
    const { sounds } = await generate();
    const db = new Database(svc.config.paths.db);
    expect(db.getSound(sounds[0]!)?.qa?.verdict).toBe("pass");
    db.close();
  });
});

describe("speak", () => {
  it("re-speaks only the line that came back silent", async () => {
    const { calls } = stubModel("tts", [tone, silent, tone]);
    const { sounds } = await speak(["one", "two"]);
    expect(calls).toHaveLength(3);
    expect(svc.getSound(sounds[0]!)!.qa).toMatchObject({
      verdict: "pass",
      retried: true,
      retry_reasons: ["line 2: silent"],
    });
  });

  it("fails the whole read when a line stays silent", async () => {
    stubModel("tts", [tone, silent, silent]);
    const { sounds } = await speak(["one", "two"]);
    const qa = svc.getSound(sounds[0]!)!.qa!;
    expect(qa.verdict).toBe("fail");
    expect(qa.reasons).toContain("line 2: silent");
  });
});

describe("speech check", () => {
  const SCRIPT = "Please leave the package by the side door before noon.";

  /** An installed transcription model whose CPU pass hears `heard`, one per call. */
  function stubListener(heard: string[]) {
    const tts = stubModel("tts", [tone]);
    const asr = {
      loaded: false,
      describe: () => ({ name: "Listener", task: "asr", family: "qwen3_asr", supports: {} }),
      transcribeOnCpu: vi.fn(async () => heard[Math.min(asr.transcribeOnCpu.mock.calls.length - 1, heard.length - 1)]!),
    };
    vi.spyOn(svc.models, "get").mockImplementation(((id: string) => (id === "asr" ? asr : tts.model)) as never);
    vi.spyOn(svc, "listModels").mockResolvedValue([
      { id: "asr", task: "asr", status: "installed" },
    ] as never);
    return { ...tts, asr };
  }

  it("records the word error rate of a clean read", async () => {
    const { asr } = stubListener([SCRIPT]);
    const { sounds } = await speak([SCRIPT]);
    expect(asr.transcribeOnCpu).toHaveBeenCalledTimes(1);
    expect(svc.getSound(sounds[0]!)!.qa).toMatchObject({
      verdict: "pass",
      speech: { wer: 0, lines_checked: 1, model: "asr" },
    });
  });

  it("re-speaks a garbled take once", async () => {
    const { calls } = stubListener(["uh the ba ba lorem dar", SCRIPT]);
    const { sounds } = await speak([SCRIPT]);
    expect(calls).toHaveLength(2);
    const qa = svc.getSound(sounds[0]!)!.qa!;
    expect(qa.verdict).toBe("pass");
    expect(qa.retry_reasons?.[0]).toMatch(/^garbled/);
  });

  it("knows numbers heard as words, whether or not Mirli wrote them out", async () => {
    for (const read_numbers of ["on", "off"]) {
      const { calls } = stubListener(["Her ticket cost five dollars. The train left at three thirty."]);
      const { sounds } = await speak(["Her ticket cost $5. [pause 1s] The train left at 3:30."], { read_numbers });
      expect(calls).toHaveLength(2); // one part either side of the pause, read once
      expect(svc.getSound(sounds[0]!)!.qa).toMatchObject({ verdict: "pass", speech: { wer: 0 } });
      vi.restoreAllMocks();
    }
  });

  it("marks a read that stays garbled", async () => {
    stubListener(["uh the ba ba lorem dar"]);
    const { sounds } = await speak([SCRIPT]);
    const qa = svc.getSound(sounds[0]!)!.qa!;
    expect(qa.verdict).toBe("fail");
    expect(qa.reasons[0]).toMatch(/^garbled/);
  });

  it("skips the check when no transcription model is installed", async () => {
    stubModel("tts", [tone]);
    vi.spyOn(svc, "listModels").mockResolvedValue([]);
    const { sounds } = await speak([SCRIPT]);
    expect(svc.getSound(sounds[0]!)!.qa?.speech).toBeUndefined();
  });
});

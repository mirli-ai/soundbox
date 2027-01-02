/** Sounds fitted to an exact length (src/audio/fitStart.ts). The model is a stub. */

import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { buildApp } from "../src/app.js";
import { type Audio, concatAudio, frameCount, readWav } from "../src/audio/dsp.js";
import { fitRenderSeconds, fitStart, soundStart } from "../src/audio/fitStart.js";
import { Config } from "../src/config.js";
import type { JobHandle } from "../src/jobs.js";
import { buildMcp } from "../src/mcp/server.js";
import type { MirliService } from "../src/service.js";

const SR = 48000;
const wave = (seconds: number, at: (i: number) => number): Audio => [
  Float32Array.from({ length: Math.round(seconds * SR) }, (_, i) => at(i)),
];
const tone = (seconds: number, level = 0.3) => wave(seconds, (i) => level * Math.sin((i + 20) * 0.06));
const quiet = (seconds: number) => wave(seconds, () => 0);
/** Alternating samples at `db`: a hiss of a known level. */
const hiss = (seconds: number, db: number) => wave(seconds, (i) => (i % 2 ? -1 : 1) * 10 ** (db / 20));
const join2 = (...parts: Audio[]) => concatAudio(parts, SR);
const loudestIn = (audio: Audio, from: number, to: number) =>
  audio[0]!.slice(Math.round(from * SR), Math.round(to * SR)).reduce((a, v) => Math.max(a, Math.abs(v)), 0);
/** The largest step between two samples after the first 0.1 s, where the tone
 *  begins abruptly by design. */
const step = (audio: Audio) => audio[0]!.subarray(0.1 * SR).reduce((a, v, i, all) => (i ? Math.max(a, Math.abs(v - all[i - 1]!)) : 0), 0);

describe("where the sound starts", () => {
  it.each([
    ["after silence", join2(quiet(0.5), tone(1)), 0.5],
    ["after hiss", join2(hiss(1.5, -46), tone(1)), 1.5],
    ["after a stray click", join2(quiet(0.2), tone(0.005), quiet(0.8), tone(1)), 1.005],
    ["at once", tone(1), 0],
    ["in a very quiet render", join2(quiet(0.5), tone(1, 0.002)), 0.5],
    ["on the first tick of a clock, not the loudest", join2(quiet(0.3), ...[0.3, 0.3, 0.3, 0.3, 0.32].flatMap((l) => [tone(0.012, l), quiet(0.988)])), 0.3],
    ["on the first tick when a later one is off the block grid", join2(quiet(0.3), tone(0.012), quiet(0.988), tone(0.012), quiet(0.997), tone(0.012), quiet(1)), 0.3],
    ["on the first drip, not the loudest", join2(quiet(0.2), tone(0.02, 0.1), quiet(1), tone(0.02, 0.2), quiet(1), tone(0.02, 0.4)), 0.2],
    ["on a sound shorter than the hold", join2(quiet(0.4), tone(0.01), quiet(0.4)), 0.4],
  ])("%s", (_name, audio, at) => {
    expect(Math.abs(soundStart(audio, SR) / SR - at)).toBeLessThan(0.016);
  });
});

it("cuts a long render with a fade", () => {
  const { audio } = fitStart(join2(quiet(0.5), tone(4)), SR, 2);
  expect(frameCount(audio)).toBe(2 * SR);
  expect(loudestIn(audio, 0, 0.03)).toBeGreaterThan(0.2);
  expect(Math.abs(audio[0]!.at(-1)!)).toBeLessThan(0.01);
});

it("fades a sound that runs out before the silence after it", () => {
  const { audio, sound } = fitStart(join2(quiet(0.5), tone(1.5)), SR, 2);
  expect(frameCount(audio)).toBe(2 * SR);
  expect(frameCount(sound) / SR).toBeCloseTo(1.505, 2);
  expect(loudestIn(audio, 1.6, 2)).toBe(0);
  // 0.3 * 0.06 is the steepest the tone itself gets.
  expect(step(audio)).toBeLessThan(0.02);
});

it("keeps a long decay", () => {
  const decay = wave(2, (i) => 0.5 * Math.exp(-i / (0.2 * SR)) * Math.sin((i + 20) * 0.06));
  expect(loudestIn(fitStart(decay, SR, 2).audio, 1.7, 1.9)).toBeGreaterThan(0);
});

it("renders spare, up to what the model can make", () => {
  expect(fitRenderSeconds(2, 30)).toBe(3.5);
  expect(fitRenderSeconds(29, 30)).toBe(30);
});

let dataDir: string;
let svc: MirliService;
let app: ReturnType<typeof buildApp>;
let task = "gen";
let takes: Audio[] = [];
const asked: number[] = [];
const handle = { phase: vi.fn(), progress: vi.fn(), checkCancelled: vi.fn() } as unknown as JobHandle;

beforeEach(async () => {
  dataDir = await mkdtemp(join(tmpdir(), "mirli-exact-"));
  app = buildApp(new Config(dataDir), { serveUi: false });
  svc = (app as unknown as { soundbox: MirliService }).soundbox;
  task = "gen";
  asked.length = 0;
  vi.spyOn(svc.models, "get").mockReturnValue({
    loaded: true,
    describe: () => ({
      name: "Stub", task, category: "sfx", family: "stub", sample_rate: SR, max_duration_s: 30, supports: {},
    }),
    generate: async (_p: string, seconds: number) => {
      asked.push(seconds);
      return { audio: takes[(asked.length - 1) % takes.length], sampleRate: SR };
    },
  } as never);
}, 20_000);
afterEach(async () => {
  vi.restoreAllMocks();
  await app.close();
  await rm(dataDir, { recursive: true, force: true });
});

const run = async (extra: Record<string, unknown> = {}) => {
  const { sounds } = await (
    svc as unknown as { runGenerate: (h: JobHandle, r: unknown) => Promise<{ sounds: string[] }> }
  ).runGenerate(handle, { model: "stub", prompt: "door", duration_s: 2.345, fit: "start", variations: 1, tags: [], ...extra });
  return sounds.map((id) => svc.getSound(id)!);
};

it("makes every variation exactly as long as asked", async () => {
  // Early, late and long: what models do with the length they are asked for.
  takes = [tone(0.6), join2(quiet(0.3), tone(3)), tone(5)];
  const sounds = await run({ variations: 3 });
  expect(asked).toEqual([3.845, 3.845, 3.845]);
  for (const sound of sounds) {
    expect(sound.duration_s).toBe(2.345);
    expect(frameCount(readWav(svc.absolutePath(sound.id)!).audio)).toBe(Math.round(2.345 * SR));
  }
  expect(sounds[0]!.qa!.reasons).toEqual(["74% silence"]);
  expect(sounds[1]!.qa!.reasons).toEqual([]);
});

it("does not make a short hit again for the silence after it", async () => {
  takes = [tone(0.1)];
  const [sound] = await run({ duration_s: 20 });
  expect(asked).toHaveLength(1);
  expect(sound!.qa!.verdict).toBe("warn");
});

it("makes a silent take again", async () => {
  takes = [quiet(3), tone(3)];
  const [sound] = await run();
  expect(asked).toHaveLength(2);
  expect(sound!.qa!.retry_reasons).toEqual(["silent"]);
});

const ask = (extra: object) =>
  app.inject({ method: "POST", url: "/api/generate", payload: { model: "stub", prompt: "door", duration_s: 3, fit: "start", ...extra } });

it.each([
  [{ loop: true }, "Loop"],
  [{ edit: "extend", source_sound_id: "s1" }, "extend"],
])("refuses a fit with %o", async (extra, named) => {
  const res = await ask(extra);
  expect(res.statusCode).toBe(400);
  expect(res.body).toContain(named);
});

it("refuses a fit on a speech model", async () => {
  task = "tts";
  const res = await ask({});
  expect(res.statusCode).toBe(400);
  expect(res.body).toContain("cannot fit a length");
});

it("never picks a speech model for a fit over MCP", async () => {
  task = "tts";
  vi.spyOn(svc.models, "resident", "get").mockReturnValue("voice");
  vi.spyOn(svc, "listModels").mockResolvedValue([
    { id: "voice", task: "tts", status: "loaded" },
    { id: "sfx", task: "gen", status: "installed" },
  ] as never);
  const submit = vi.spyOn(svc, "submitGenerate").mockImplementation(() => {
    throw new Error("stop here");
  });
  const client = new Client({ name: "test", version: "0" });
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await Promise.all([buildMcp(() => svc).connect(serverSide), client.connect(clientSide)]);
  const call = (args: object) => client.callTool({ name: "mirli.generate", arguments: { prompt: "door", ...args } });
  await call({ fit: "start" });
  await call({});
  await client.close();
  expect(submit.mock.calls.map(([request]) => request.model)).toEqual(["sfx", "voice"]);
});

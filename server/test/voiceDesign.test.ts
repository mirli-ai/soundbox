/**
 * Describe a voice, hear takes, save one. The model is stubbed, so what is
 * checked is what it is asked for, where the takes live and what a saved one
 * becomes. What a family makes of a description can only be heard.
 */

import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import type { FastifyInstance } from "fastify";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { buildApp } from "../src/app.js";
import { integratedLoudness, readWav } from "../src/audio/dsp.js";
import { Config } from "../src/config.js";
import { buildMcp } from "../src/mcp/server.js";
import type { ModelInfo } from "../src/models/types.js";
import type { Job, Voice, VoiceDesignTake } from "../src/schemas.js";
import { DEFAULT_SAMPLE_TEXT, DesignTakes, MAX_TAKES, TAKE_TTL_MS, designRequest } from "../src/voices/design.js";

const SR = 16000;
const VOXCPM2 = "audiocpp-voxcpm2";
const QWEN_DESIGN = "audiocpp-qwen3-tts-1-7b-voicedesign";
const QWEN_BASE = "audiocpp-qwen3-tts-1-7b-base";
const IRODORI = "audiocpp-irodori-tts-600m-v3-voicedesign";
const CHATTERBOX = "audiocpp-chatterbox";

function tone(seconds: number, amp = 0.3): Float32Array {
  return Float32Array.from({ length: Math.round(seconds * SR) }, (_, i) => amp * Math.sin((2 * Math.PI * 220 * i) / SR));
}

describe("how each family is asked", () => {
  it("puts a VoxCPM2 description in parentheses before the text", () => {
    expect(designRequest(null, "A young woman, gentle", "Hello.")).toEqual({
      text: "(A young woman, gentle)Hello.",
      requestOptions: {},
    });
  });

  it("keeps the description's own brackets and line breaks from ending it early", () => {
    expect(designRequest(null, "An old man (gravelly),\nslow（低い）", "Hello.").text).toBe(
      "(An old man gravelly, slow 低い)Hello.",
    );
  });

  it("sends the others the description as an option and leaves the text alone", () => {
    expect(designRequest("instruct", "A low (very low) voice", "Hello.")).toEqual({
      text: "Hello.",
      requestOptions: { instruct: "A low (very low) voice" },
    });
  });

  it("refuses a description with no words in it", () => {
    expect(() => designRequest(null, "()", "Hello.")).toThrow(/Describe the voice/);
  });
});

describe("unsaved takes", () => {
  let dir: string;
  beforeEach(async () => {
    dir = join(await mkdtemp(join(tmpdir(), "soundbox-takes-")), "takes");
  });
  const take = (id: string): VoiceDesignTake => ({
    id, file: "", model: VOXCPM2, description: "d", text: "t", seed: 1, duration_s: 1,
  });
  const clip = { audio: [tone(0.1)], sampleRate: SR };

  it("go after an hour unused, and playing one keeps it", () => {
    let now = 0;
    const takes = new DesignTakes(() => dir, () => now);
    takes.add(take("a"), clip);
    takes.add(take("b"), clip);
    now = TAKE_TTL_MS - 1;
    expect(takes.get("a")).not.toBeNull();
    now = TAKE_TTL_MS + 1;
    expect(takes.get("b")).toBeNull();
    expect(readdirSync(dir)).toEqual(["a.wav"]);
    takes.clear();
    expect(existsSync(dir)).toBe(false);
  });

  it("drop the oldest past the cap", () => {
    const takes = new DesignTakes(() => dir);
    for (let i = 0; i <= MAX_TAKES; i++) takes.add(take(`t${i}`), clip);
    expect(takes.get("t0")).not.toBeNull();
    takes.trim();
    expect(takes.get("t0")).toBeNull();
    expect(readdirSync(dir)).toHaveLength(MAX_TAKES);
    takes.clear();
  });
});

describe("over HTTP", () => {
  let app: FastifyInstance;
  let dataDir: string;
  let installed: Set<string>;
  let speak: ReturnType<typeof vi.fn>;

  const takesDir = () => join(app.soundbox.config.paths.cache, "voice-design");
  const files = () => (existsSync(takesDir()) ? readdirSync(takesDir()) : []);

  beforeAll(async () => {
    dataDir = await mkdtemp(join(tmpdir(), "soundbox-design-"));
    const config = new Config(dataDir);
    // Left by a server that was killed.
    mkdirSync(join(config.paths.cache, "voice-design"), { recursive: true });
    writeFileSync(join(config.paths.cache, "voice-design", "stale.wav"), "x");
    app = await buildApp(config, { serveUi: false });
    await app.ready();
    const svc = app.soundbox;
    await svc.models.setAudiocppEnabled([VOXCPM2, QWEN_DESIGN, QWEN_BASE, IRODORI, CHATTERBOX]);
    const real = svc.listModels.bind(svc);
    vi.spyOn(svc, "listModels").mockImplementation(async () =>
      (await real()).map((m): ModelInfo => ({ ...m, status: installed.has(m.id) ? "installed" : "not_downloaded" })),
    );
    vi.spyOn(svc.models, "load").mockResolvedValue({} as ModelInfo);
    for (const id of [VOXCPM2, QWEN_DESIGN, IRODORI]) {
      vi.spyOn(svc.models.get(id), "speak").mockImplementation((...a: unknown[]) => speak(id, ...a));
    }
  });

  beforeEach(() => {
    installed = new Set([VOXCPM2]);
    speak = vi.fn(async () => ({ audio: [tone(3)], sampleRate: SR }));
    app.soundbox.designTakes.clear();
  });

  afterAll(async () => {
    await app.close();
    await rm(dataDir, { recursive: true, force: true });
  });

  async function design(payload: Record<string, unknown>): Promise<Job> {
    const res = await app.inject({ method: "POST", url: "/api/voices/design", payload });
    expect(res.statusCode, res.body).toBe(202);
    return vi.waitFor(async () => {
      const job = (await app.inject({ url: `/api/jobs/${res.json().job_id}` })).json() as Job;
      expect(["done", "error", "cancelled"]).toContain(job.status);
      return job;
    }, 10_000);
  }
  const takesOf = (job: Job) => (job.result as unknown as { takes: VoiceDesignTake[] }).takes;

  it("starts with the takes folder empty", () => expect(files()).not.toContain("stale.wav"));

  it("says which models design a voice, and what their takes say", async () => {
    const models = (await app.inject({ url: "/api/models" })).json() as ModelInfo[];
    const byId = new Map(models.map((m) => [m.id, m]));
    expect(byId.get(VOXCPM2)!.voice_design).toEqual({ option: null, sample_text: DEFAULT_SAMPLE_TEXT });
    expect(byId.get(QWEN_DESIGN)!.voice_design!.option).toBe("instruct");
    expect(byId.get(IRODORI)!.voice_design!.option).toBe("caption");
    // Japanese only, so English would be the wrong thing to have it say.
    expect(byId.get(IRODORI)!.voice_design!.sample_text).toMatch(/[ぁ-ん]/);
    expect(byId.get(CHATTERBOX)!.voice_design).toBeNull();
  });

  it("keeps the older takes when a run past the limit fails", async () => {
    const [first] = takesOf(await design({ description: "An old man", count: 1 }));
    const clip = { audio: [tone(1)], sampleRate: SR };
    for (let i = 1; i < MAX_TAKES; i++) app.soundbox.designTakes.add({ ...first!, id: `old${i}` }, clip);
    const before = files().sort();
    expect(before).toHaveLength(MAX_TAKES);
    speak.mockImplementationOnce(async () => ({ audio: [tone(3)], sampleRate: SR }));
    speak.mockImplementation(async () => {
      throw new Error("out of memory");
    });
    expect((await design({ description: "An old man" })).status).toBe("error");
    expect(files().sort()).toEqual(before);
  });

  it("makes three takes with different seeds, and nothing in the library", async () => {
    const job = await design({ description: "An old man, low and slow" });
    expect(job.error).toBeFalsy();
    const takes = takesOf(job);
    expect(takes).toHaveLength(3);
    expect(new Set(takes.map((t) => t.seed)).size).toBe(3);
    expect(speak).toHaveBeenCalledTimes(3);
    const [model, text, opts] = speak.mock.calls[0]!;
    expect(model).toBe(VOXCPM2);
    expect(text).toBe(`(An old man, low and slow)${DEFAULT_SAMPLE_TEXT}`);
    expect(opts.seed).toBe(takes[0]!.seed);
    expect(files()).toHaveLength(3);
    expect(app.soundbox.listVoices()).toHaveLength(0);
    expect(app.soundbox.listSounds({}).total).toBe(0);

    const played = await app.inject({ url: takes[0]!.file });
    expect(played.statusCode).toBe(200);
    expect(played.headers["content-type"]).toContain("audio/wav");
    expect(played.rawPayload.subarray(0, 4).toString()).toBe("RIFF");
  });

  it("counts up from a given seed", async () => {
    const takes = takesOf(await design({ description: "A child", seed: 40, count: 2, text: "Look at that!" }));
    expect(takes.map((t) => t.seed)).toEqual([40, 41]);
    expect(takes[0]!.text).toBe("Look at that!");
  });

  it("saves a take as a clone, keeping its words and the description", async () => {
    const [first, second] = takesOf(await design({ description: "A child", count: 2, text: "Look at that!" }));
    const res = await app.inject({ method: "POST", url: `${first!.file}/save`, payload: { name: "Pip" } });
    expect(res.statusCode, res.body).toBe(201);
    const voice = res.json() as Voice;
    expect(voice).toMatchObject({ name: "Pip", kind: "clone", model_id: VOXCPM2, notes: "A child" });
    expect(voice.samples).toHaveLength(1);
    expect(voice.samples![0]!.reference_text).toBe("Look at that!");
    expect((await app.inject({ url: voice.reference_file! })).statusCode).toBe(200);
    // The saved take is gone; the other still plays.
    expect(files()).toEqual([`${second!.id}.wav`]);
    expect((await app.inject({ method: "POST", url: `${first!.file}/save`, payload: { name: "Pip" } })).statusCode).toBe(404);

    expect((await app.inject({ method: "DELETE", url: second!.file, headers: { "x-soundbox": "1" } })).statusCode).toBe(204);
    expect(files()).toEqual([]);
    expect((await app.inject({ url: second!.file })).statusCode).toBe(404);
  });

  it("hands a Qwen voice to a model that can clone, its own family first", async () => {
    installed = new Set([QWEN_DESIGN]);
    const one = { description: "A bright host", count: 1 };
    const [take] = takesOf(await design(one));
    expect(speak.mock.calls[0]![2].requestOptions).toEqual({ instruct: "A bright host" });
    const save = () => app.inject({ method: "POST", url: `${take!.file}/save`, payload: { name: "Host" } });
    const refused = await save();
    expect(refused.statusCode).toBe(400);
    expect(refused.json().detail).toMatch(/cloning model/);

    installed = new Set([QWEN_DESIGN, CHATTERBOX, QWEN_BASE]);
    expect((await save()).json().model_id).toBe(QWEN_BASE);
  });

  it("levels the takes with each other", async () => {
    let n = 0;
    speak = vi.fn(async () => ({ audio: [tone(3, n++ === 0 ? 0.02 : 0.8)], sampleRate: SR }));
    await design({ description: "A whisper", count: 2 });
    const levels = files().map((f) => {
      const { audio, sampleRate } = readWav(join(takesDir(), f));
      return integratedLoudness(audio, sampleRate);
    });
    expect(levels).toHaveLength(2);
    for (const l of levels) expect(l).toBeCloseTo(-16, 0);
  });

  it("drops a take that came out silent, and fails when none is left", async () => {
    let n = 0;
    speak = vi.fn(async () => ({ audio: [tone(3, n++ === 0 ? 0 : 0.3)], sampleRate: SR }));
    expect(takesOf(await design({ description: "A whisper", count: 2, seed: 1 }))).toHaveLength(1);

    speak = vi.fn(async () => ({ audio: [tone(3, 0)], sampleRate: SR }));
    const job = await design({ description: "A whisper", count: 1, seed: 1 });
    expect(job.status).toBe("error");
    expect(job.error).toMatch(/No usable take/);
  });

  it("leaves nothing behind when it is cancelled or fails part way", async () => {
    let n = 0;
    speak = vi.fn(async () => {
      if (n++ === 1) throw new Error("out of memory");
      return { audio: [tone(3)], sampleRate: SR };
    });
    expect((await design({ description: "A whisper" })).status).toBe("error");
    expect(files()).toEqual([]);
  });

  it("refuses a model that cannot, and says what to install when there is none", async () => {
    const post = (payload: Record<string, unknown>) =>
      app.inject({ method: "POST", url: "/api/voices/design", payload });
    const wrong = await post({ description: "A child", model: CHATTERBOX });
    expect(wrong.statusCode).toBe(400);
    expect(wrong.json().detail).toMatch(/cannot make a voice/);
    installed = new Set();
    expect((await post({ description: "A child" })).json().detail).toMatch(/VoxCPM2/);
    expect((await post({ description: "  " })).statusCode).toBeGreaterThanOrEqual(400);
  });

  it("does the same over MCP, and carries the model's licence", async () => {
    const server = buildMcp(() => app.soundbox);
    const client = new Client({ name: "test", version: "0" });
    const [a, b] = InMemoryTransport.createLinkedPair();
    await Promise.all([server.connect(b), client.connect(a)]);
    const call = async (args: Record<string, unknown>) => {
      const res = (await client.callTool({ name: "mirli.design_voice", arguments: args })) as {
        content: { text: string }[];
        isError?: boolean;
      };
      return { error: !!res.isError, text: res.content[0]!.text };
    };
    const heard = JSON.parse((await call({ description: "A tired detective", count: 2 })).text);
    const licence = app.soundbox.models.get(VOXCPM2).describe().license;
    expect(heard).toMatchObject({ model: VOXCPM2, license: licence.name, commercial_use: licence.commercial });
    expect(heard.takes).toHaveLength(2);
    expect(existsSync(heard.takes[0].path)).toBe(true);

    const take_id = heard.takes[0].take_id;
    expect((await call({ take_id })).text).toMatch(/needs a `name`/);
    const saved = JSON.parse((await call({ take_id, name: "Marlowe" })).text);
    expect(app.soundbox.getVoice(saved.voice_id)).toMatchObject({ name: "Marlowe", notes: "A tired detective" });
    expect(await call({ take_id, name: "Again" })).toMatchObject({ error: true });
    expect(await call({})).toMatchObject({ error: true });
    await client.close();
  });
});

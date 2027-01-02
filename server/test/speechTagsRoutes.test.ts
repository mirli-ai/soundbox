import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import type { FastifyInstance } from "fastify";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { buildApp } from "../src/app.js";
import { Config } from "../src/config.js";
import { buildMcp } from "../src/mcp/server.js";
import type { ModelInfo } from "../src/schemas.js";

/** A model with no tags of its own. */
const PLAIN = "audiocpp-chatterbox";
const RATE = 16_000;
let app: FastifyInstance;
let dir: string;
let client: Client;
let voiceId: string;

const clip = (seconds = 1) => ({
  audio: [Float32Array.from({ length: RATE * seconds }, (_, i) => 0.3 * Math.sin((2 * Math.PI * 220 * i) / RATE))],
  sampleRate: RATE,
});
const said = () => vi.mocked(app.soundbox.models.get(PLAIN).speak).mock.calls.map((c) => c[0]);

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), "mirli-tags-"));
  app = buildApp(new Config(dir), { serveUi: false });
  await app.ready();
  await app.soundbox.models.setAudiocppEnabled([PLAIN]);
  vi.spyOn(app.soundbox.models, "load").mockResolvedValue({} as never);
  vi.spyOn(app.soundbox.models.get(PLAIN), "speak").mockImplementation(async () => clip());
  voiceId = app.soundbox.createVoice({ name: "Ada", kind: "clone", model_id: PLAIN }, clip(2)).id;
  const server = buildMcp(() => app.soundbox);
  client = new Client({ name: "tags-test", version: "1" });
  const [a, b] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(b), client.connect(a)]);
});
beforeEach(() => vi.clearAllMocks());
afterAll(async () => {
  await client.close();
  await app.close();
  await rm(dir, { recursive: true, force: true });
});

const post = (url: string, payload: object) => app.inject({ method: "POST", url, payload });
async function finished(jobId: string) {
  await vi.waitFor(() => expect(["done", "error"]).toContain(app.soundbox.jobs.get(jobId)?.status), { timeout: 10_000 });
  return app.soundbox.jobs.get(jobId)!;
}

describe("performance tags through the API", () => {
  it("speaks the words, adds the pause, and reports what was left out", async () => {
    const res = await post("/api/speak", { model: PLAIN, lines: [{ text: "[whisper] Come in. [pause 2s] Sit down. [laughs]", voice_id: voiceId }] });
    expect(res.statusCode, res.body).toBe(202);
    const job = await finished(res.json().job_id);
    expect(job.error ?? null).toBeNull();
    expect(said()).toEqual(["Come in.", "Sit down."]);
    expect(job.result?.tags_left_out).toEqual(["whisper", "laugh"]);
    const sound = app.soundbox.getSound((job.result!.sounds as string[])[0]!)!;
    expect(sound.duration_s).toBeCloseTo(4, 1);
    // The library keeps the line as it was written.
    expect(sound.prompt).toContain("[laughs]");
  });

  it("refuses a line of nothing but tags before it is queued", async () => {
    const res = await post("/api/speak", { model: PLAIN, lines: [{ text: "[laugh]", voice_id: voiceId }] });
    expect(res.statusCode).toBe(400);
    expect(res.body).toContain("can't do [laugh]");
    expect(said()).toEqual([]);
  });

  it("is silent for a line of pauses, and skips one with nothing left", async () => {
    const lines = ["One.", "[pause 2s]", "[laughs]", "Two."].map((text) => ({ text, voice_id: voiceId }));
    const res = await post("/api/speak", { model: PLAIN, gap_s: 0, lines });
    expect(res.statusCode, res.body).toBe(202);
    const job = await finished(res.json().job_id);
    expect(job.error ?? null).toBeNull();
    expect(said()).toEqual(["One.", "Two."]);
    expect(job.result?.tags_left_out).toEqual(["laugh"]);
    expect(app.soundbox.getSound((job.result!.sounds as string[])[0]!)!.duration_s).toBeCloseTo(4, 1);
  });

  it("keeps the rate of the speech when silence comes first", async () => {
    const lines = ["[pause 1s]", "One."].map((text) => ({ text, voice_id: voiceId }));
    expect(app.soundbox.models.get(PLAIN).describe().sample_rate).not.toBe(RATE);
    const job = await finished((await post("/api/speak", { model: PLAIN, lines })).json().job_id);
    expect(app.soundbox.getSound((job.result!.sounds as string[])[0]!)?.sample_rate).toBe(RATE);
  });

  it.each([["[pause 2s]", 2, undefined], ["[sigh]", 0.1, ["sigh"]]])("a script line of only %s is there, and silent", async (text, seconds, left) => {
    const story = (await post("/api/stories", { title: "Hush" })).json();
    const line = (await post(`/api/stories/${story.id}/segments`, { text, voice_id: voiceId })).json();
    const res = await post(`/api/stories/${story.id}/segments/${line.id}/generate`, { model: PLAIN });
    expect(res.statusCode, res.body).toBe(202);
    const job = await finished(res.json().job_id);
    expect(job.error ?? null).toBeNull();
    expect(job.result?.tags_left_out).toEqual(left);
    const sound = app.soundbox.getSound((job.result!.sounds as string[])[0]!)!;
    expect(sound.duration_s).toBeCloseTo(seconds, 1);
    expect(JSON.stringify(sound)).not.toMatch(/"silent"|% silence/);
    expect(said()).toEqual([]);
  });

  it("reads dialogue in an audiobook whose part is only a pause", async () => {
    const story = (await post("/api/stories", { title: "Parts" })).json();
    const line = (await post(`/api/stories/${story.id}/segments`, { text: "x", voice_id: voiceId })).json();
    const parts = [{ text: "[pause 1s]", voice_id: voiceId, model: PLAIN }];
    const done = await app.soundbox.generateSegment(line.id, { model: PLAIN, load_options: {} }, undefined, parts);
    expect(done?.sound_id && app.soundbox.getSound(done.sound_id)?.duration_s).toBeCloseTo(1, 1);
  });

  it("refuses a read that is mostly silence", async () => {
    const lines = Array.from({ length: 11 }, () => ({ text: `Hm. ${"[pause 10s]".repeat(6)}`, voice_id: voiceId }));
    expect((await post("/api/speak", { model: PLAIN, lines })).statusCode).toBe(400);
  });

  it("says which tags each speech model performs", async () => {
    const models = (await app.inject({ method: "GET", url: "/api/models" })).json() as ModelInfo[];
    expect(models.find((m) => m.id === PLAIN)?.performance_tags).toEqual(["pause"]);
    for (const m of models) expect(m.performance_tags.includes("pause")).toBe(m.task === "tts");
  });
});

describe("performance tags in a story", () => {
  it("are performed or left out, and never reach the captions", async () => {
    const story = (await post("/api/stories", { title: "Door" })).json();
    const line = (await post(`/api/stories/${story.id}/segments`, { text: "Hello. [pause 1s] [sigh] Anyone home?", voice_id: voiceId })).json();
    const job = await finished(app.soundbox.submitSegmentGenerate(line.id, { model: PLAIN, load_options: {} }).id);
    expect(job.error ?? null).toBeNull();
    expect(said()).toEqual(["Hello.", "Anyone home?"]);
    expect(job.result?.tags_left_out).toEqual(["sigh"]);
    const srt = (await app.inject({ method: "GET", url: `/api/stories/${story.id}/captions?format=srt` })).body;
    expect(srt).toContain("Anyone home?");
    expect(srt).not.toMatch(/\[|sigh/);
  });
});

describe("performance tags over MCP", () => {
  it("names the tags that were left out", async () => {
    const res = await client.callTool({ name: "mirli.speak", arguments: { model: PLAIN, lines: [{ text: "Well. [laugh] Fine.", voice_id: voiceId }] } });
    const text = (res.content as { text: string }[])[0]!.text;
    expect(said()).toEqual(["Well. Fine."]);
    expect(text).toContain("can't perform [laugh]");
  });

  it("lists each model's tags", async () => {
    const res = await client.callTool({ name: "mirli.list_models", arguments: {} });
    expect((res.content as { text: string }[])[0]!.text).toMatch(/"performance_tags":\s*\[\s*"pause"/);
  });
});

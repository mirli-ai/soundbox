import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import type { FastifyInstance } from "fastify";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { buildApp } from "../src/app.js";
import { Config } from "../src/config.js";
import { CancelledJob } from "../src/errors.js";
import { buildMcp } from "../src/mcp/server.js";
import { alignedWords } from "../src/models/audiocpp.js";
import type { ProgressFn } from "../src/models/types.js";
import type { SoundWords } from "../src/schemas.js";

const MODEL = "audiocpp-chatterbox";
const ALIGNER = "audiocpp-qwen3-forced-aligner";
const RATE = 24_000;
let app: FastifyInstance;
let dir: string;
let client: Client;
let voiceId: string;
let installed = true;
/** A word a quarter of a second, from the start of whatever it is given. */
const align = vi.fn(async (_path: string, text: string, _language: string, _progress?: ProgressFn) =>
  text.replace(/[^\p{L}\p{N} ]/gu, "").split(" ").map((word, i) => ({ word, start_s: i / 4, end_s: (i + 1) / 4 })));

const clip = (seconds = 2) => ({
  audio: [Float32Array.from({ length: RATE * seconds }, (_, i) => 0.3 * Math.sin((2 * Math.PI * 220 * i) / RATE))],
  sampleRate: RATE,
});
const post = (url: string, payload: object) => app.inject({ method: "POST", url, payload });
const get = (url: string) => app.inject({ method: "GET", url });
const short = (w: SoundWords) => w.words.map((x) => `${x.line} ${x.word} ${x.start_s}-${x.end_s}`);

async function finished(jobId: string) {
  await vi.waitFor(() => expect(["done", "error"]).toContain(app.soundbox.jobs.get(jobId)?.status), { timeout: 10_000 });
  const job = app.soundbox.jobs.get(jobId)!;
  expect(job.error ?? null).toBeNull();
  return job.result as { sounds: string[]; untimed_lines?: number[] };
}
async function speak(payload: object) {
  const res = await post("/api/speak", { model: MODEL, word_timings: true, ...payload });
  expect(res.statusCode, res.body).toBe(202);
  return finished(res.json().job_id);
}

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), "mirli-words-"));
  app = buildApp(new Config(dir), { serveUi: false });
  await app.ready();
  await app.soundbox.models.setAudiocppEnabled([MODEL, ALIGNER]);
  vi.spyOn(app.soundbox.models, "load").mockResolvedValue({} as never);
  vi.spyOn(app.soundbox.models.get(MODEL), "speak").mockImplementation(async () => clip());
  app.soundbox.models.get(ALIGNER).alignOnCpu = align;
  vi.spyOn(app.soundbox, "listModels").mockImplementation(async () =>
    [MODEL, ...(installed ? [ALIGNER] : [])].map((id) => ({ ...app.soundbox.models.get(id).describe(), installed_deps: true, status: "installed" }) as never));
  voiceId = app.soundbox.createVoice({ name: "Ada", kind: "clone", model_id: MODEL }, clip(2)).id;
  const server = buildMcp(() => app.soundbox);
  client = new Client({ name: "words-test", version: "1" });
  const [a, b] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(b), client.connect(a)]);
});
beforeEach(() => {
  installed = true;
  align.mockClear();
});
afterAll(async () => {
  await client.close();
  await app.close();
  await rm(dir, { recursive: true, force: true });
});

describe("word timings", () => {
  it("come back on the words as written, line by line, past pauses and gaps", async () => {
    const { sounds, untimed_lines } = await speak({
      gap_s: 1,
      lines: [
        { text: "It cost $5. [pause 2s] The end.", voice_id: voiceId },
        { text: "Yes.", voice_id: voiceId },
      ],
    });
    expect(untimed_lines).toBeUndefined();
    // The aligner gets what was said, and each part by itself.
    expect(align.mock.calls.map((c) => [c[1], c[2]])).toEqual([
      ["It cost five dollars.", "English"], ["The end.", "English"], ["Yes.", "English"],
    ]);
    const res = await get(`/api/sounds/${sounds[0]}/words`);
    expect(short(res.json())).toEqual([
      "1 It 0-0.25", "1 cost 0.25-0.5", "1 $5. 0.5-1", "1 The 4-4.25", "1 end. 4.25-4.5", "2 Yes. 7-7.25",
    ]);
  });

  it("are not made unless asked for", async () => {
    const { sounds } = await speak({ word_timings: false, lines: [{ text: "Hello there.", voice_id: voiceId }] });
    expect(align).not.toHaveBeenCalled();
    expect((await get(`/api/sounds/${sounds[0]}/words`)).statusCode).toBe(404);
    expect((await get("/api/sounds/nope/words")).json().detail).toBe("Sound not found");
  });

  it("keep the audio of a line that could not be timed, and name the line", async () => {
    align.mockRejectedValueOnce(new Error("crashed"));
    const { sounds, untimed_lines } = await speak({
      lines: [{ text: "One two.", voice_id: voiceId }, { text: "Three four.", voice_id: voiceId }],
    });
    expect(untimed_lines).toEqual([1]);
    const words = (await get(`/api/sounds/${sounds[0]}/words`)).json() as SoundWords;
    expect(words.untimed_lines).toEqual([1]);
    expect(words.words.map((w) => w.word)).toEqual(["Three", "four."]);
  });

  it("keep each line's number past one that is skipped or silent", async () => {
    const { sounds, untimed_lines } = await speak({
      gap_s: 1,
      lines: ["One.", "[laugh]", "[pause 2s]", "Two."].map((text) => ({ text, voice_id: voiceId })),
    });
    expect(untimed_lines).toBeUndefined();
    expect(short((await get(`/api/sounds/${sounds[0]}/words`)).json())).toEqual(["1 One. 0-0.25", "4 Two. 6-6.25"]);
  });

  it("stop with the job", async () => {
    let started = () => {};
    const waiting = new Promise<void>((resolve) => (started = resolve));
    align.mockImplementationOnce(async (_p, _t, _l, progress) => {
      started();
      while (!progress?.handle?.cancelled) await new Promise((r) => setTimeout(r, 5));
      throw new CancelledJob();
    });
    const res = await post("/api/speak", { model: MODEL, word_timings: true, lines: [{ text: "One. [pause 1s] Two.", voice_id: voiceId }] });
    await waiting;
    app.soundbox.jobs.cancel(res.json().job_id);
    await vi.waitFor(() => expect(app.soundbox.jobs.get(res.json().job_id)?.status).toBe("cancelled"));
    expect(align).toHaveBeenCalledTimes(1);
  });

  it("leave a language the aligner does not know", async () => {
    const { untimed_lines } = await speak({ lines: [{ text: "Hej där.", voice_id: voiceId }], request_options: { language: "sv" } });
    expect(untimed_lines).toEqual([1]);
    expect(align).not.toHaveBeenCalled();
  });

  it("are refused before a read starts when the model is missing", async () => {
    installed = false;
    const res = await post("/api/speak", { model: MODEL, word_timings: true, lines: [{ text: "Hi.", voice_id: voiceId }] });
    expect(res.statusCode).toBe(400);
    expect(res.body).toContain("Forced Aligner");
  });

  it("work for a script line", async () => {
    const story = (await post("/api/stories", { title: "Words" })).json();
    const line = (await post(`/api/stories/${story.id}/segments`, { text: "Hello you.", voice_id: voiceId })).json();
    const res = await post(`/api/stories/${story.id}/segments/${line.id}/generate`, { model: MODEL, word_timings: true });
    const { sounds } = await finished(res.json().job_id);
    expect(short((await get(`/api/sounds/${sounds[0]}/words`)).json())).toEqual(["1 Hello 0-0.25", "1 you. 0.25-0.5"]);
  });

  it("go to an agent that asks", async () => {
    const res = await client.callTool({ name: "mirli.speak", arguments: { model: MODEL, lines: [{ text: "Hello you.", voice_id: voiceId }], word_timings: true } });
    const out = JSON.parse((res.content as { text: string }[])[0]!.text);
    expect((Array.isArray(out) ? out[0] : out.results?.[0] ?? out).words).toHaveLength(2);
  });

  it("answer ElevenLabs' with-timestamps, one entry a character", async () => {
    const before = (await get("/api/sounds")).json().total;
    const text = "It cost $5. 👍 [pause 1s] Ok";
    const res = await post(`/elevenlabs/v1/text-to-speech/${voiceId}/with-timestamps?output_format=wav_44100`, { text, model_id: MODEL });
    expect(res.statusCode, res.body).toBe(200);
    const { audio_base64, alignment, normalized_alignment } = res.json();
    expect(Buffer.from(audio_base64, "base64").subarray(0, 4).toString()).toBe("RIFF");
    expect(alignment.characters.join("")).toBe(text);
    const starts = alignment.character_start_times_seconds as number[];
    const ends = alignment.character_end_times_seconds as number[];
    expect([starts.length, ends.length]).toEqual([alignment.characters.length, alignment.characters.length]);
    expect(starts.every((s, i) => ends[i]! >= s && (i === 0 || s >= starts[i - 1]!))).toBe(true);
    const at = (c: string) => alignment.characters.indexOf(c);
    expect([starts[at("$")], ends[at("5")]]).toEqual([0.5, 0.833]);
    expect(starts[at("O")]).toBe(3);
    expect(normalized_alignment).toBeNull();
    // The read is not left in the library.
    expect((await get("/api/sounds")).json().total).toBe(before);
  });

  it("take ElevenLabs' language_code, for a model with no language setting", async () => {
    align.mockClear();
    const ask = async (language_code?: string) =>
      (await post(`/elevenlabs/v1/text-to-speech/${voiceId}/with-timestamps?output_format=wav_44100`, { text: "- Ok", model_id: MODEL, language_code })).json().alignment;
    const { characters } = await ask("de");
    expect(characters.join("")).toBe("- Ok");
    await ask("fra");
    await ask();
    expect(align.mock.calls.map((c) => c[2])).toEqual(["German", "French", "English"]);
    expect(await ask("nl")).toBeNull();
  });
});

it("reads audio.cpp's word list", () => {
  expect(alignedWords('[{"start_sample":1600,"end_sample":3200,"word":"Hi","confidence":0},{"word":"bad"}]')).toEqual([
    { word: "Hi", start_s: 0.1, end_s: 0.2 },
  ]);
  expect(() => alignedWords("{}")).toThrow();
});

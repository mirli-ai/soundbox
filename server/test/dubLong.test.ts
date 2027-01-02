/** Long dubs: sound in parts, sections, resuming, time left, and lines from a subtitle file. Every model is a fake. */

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { FastifyInstance } from "fastify";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { buildApp } from "../src/app.js";
import * as dsp from "../src/audio/dsp.js";
import { readWavPart, wavInfo, writeWavPart } from "../src/audio/wavFile.js";
import { Config } from "../src/config.js";
import type { Clip, DubEngine, Report } from "../src/dub/engine.js";
import { guess, Pace } from "../src/dub/pace.js";
import { quietest } from "../src/dub/pieces.js";
import { evenSections, speechSections } from "../src/dub/sections.js";
import { dubs, type DubView } from "../src/dub/service.js";
import { joinSentences, parseSubtitles } from "../src/dub/subtitleFile.js";

const RATE = 8_000;
let dir: string;
beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), "mirli-dub-long-"));
});
afterAll(async () => {
  await rm(dir, { recursive: true, force: true });
});

const tone = (seconds: number, level = 0.3) => Float32Array.from({ length: Math.round(seconds * RATE) }, (_, i) => level * Math.sin(i / 6));

describe("parts of a WAV file", () => {
  it("reads every frame once, in any sample format", () => {
    const audio = [tone(1.7), tone(1.7, 0.1)];
    const path = join(dir, "24.wav");
    dsp.writeWav(path, audio, RATE);
    const whole = dsp.readWav(path).audio;
    expect(wavInfo(path)).toMatchObject({ channels: 2, sampleRate: RATE, frames: whole[0]!.length });
    const cuts = [0, 0.33333, 0.71, 1.2, 5];
    const parts = cuts.slice(1).map((end, i) => readWavPart(path, cuts[i]!, end).audio);
    expect(dsp.concatAudio(parts, RATE, 0).map((c) => [...c])).toEqual(whole.map((c) => [...c]));
  });

  it("writes a part again over a half-written one", () => {
    const path = join(dir, "parts.wav");
    writeWavPart(path, [tone(1)], RATE, 0);
    writeWavPart(path, [new Float32Array(3 * RATE).fill(0.9)], RATE, RATE);
    writeWavPart(path, [tone(0.5, 0.2)], RATE, RATE);
    const { audio } = dsp.readWav(path);
    expect(audio[0]).toHaveLength(1.5 * RATE);
    expect(Math.max(...audio[0]!.slice(RATE))).toBeCloseTo(0.2, 2);
    expect(() => writeWavPart(path, [tone(1)], RATE, 9 * RATE)).toThrow(/missing/);
    expect(() => wavInfo(join(__dirname, "dubLong.test.ts"))).toThrow(/WAV/);
  });

  it("measures the same loudness in parts as in one piece", () => {
    const audio = [dsp.concatAudio([[tone(4, 0.5)], [tone(4, 0.05)]], RATE, 0)[0]!];
    const parts = [0, 4].flatMap((s) => [...dsp.loudnessBlocks([audio[0]!.slice(s * RATE, (s + 4) * RATE)], RATE)]);
    expect(dsp.gatedLoudness(parts)).toBeCloseTo(dsp.integratedLoudness(audio, RATE), 0);
  });
});

describe("sections", () => {
  it("covers the video without gaps, and leaves no sliver at the end", () => {
    expect(evenSections(40)).toEqual([{ start_s: 0, end_s: 40 }]);
    expect(evenSections(250)).toEqual([{ start_s: 0, end_s: 120 }, { start_s: 120, end_s: 250 }]);
    expect(evenSections(1800)).toHaveLength(15);
  });

  it("ends one where it is quiet", () => {
    const sound = tone(400);
    for (const at of [97, 180]) sound.fill(0, at * RATE, (at + 1) * RATE);
    const read = (a: number, b: number) => ({ audio: [sound.slice(a * RATE, b * RATE)], sampleRate: RATE });
    const found = speechSections(400, read);
    expect(found[0]!.end_s).toBeGreaterThan(97);
    expect(found[0]!.end_s).toBeLessThan(98);
    expect(found[1]!.end_s).toBeGreaterThan(180);
    expect(found[1]!.end_s).toBeLessThan(181);
    expect(found.at(-1)!.end_s).toBe(400);
    found.forEach((s, i) => {
      expect(s.end_s - s.start_s).toBeLessThanOrEqual(125);
      expect(s.start_s).toBe(i ? found[i - 1]!.end_s : 0);
    });
    expect(speechSections(120, read)).toEqual([{ start_s: 0, end_s: 120 }]);
    expect(quietest([new Float32Array(10)], RATE)).toBeGreaterThanOrEqual(0);
  });
});

describe("time left", () => {
  const clock = () => {
    let t = 0;
    return { now: () => t, pass: (s: number) => void (t += s) };
  };

  it("says nothing until it has something to go by", () => {
    const { now, pass } = clock();
    const pace = new Pace(join(dir, "none.json"), { steps: {}, density: null }, now);
    pace.plan("separate", 100, 50);
    pace.plan("speak", 50, 50);
    pace.start("separate");
    expect(pace.remaining()).toBeNull();
    pass(40);
    pace.done(50);
    expect(pace.remaining()).toBeNull();
    pace.plan("speak", 0, 50);
    expect(pace.remaining()).toBeCloseTo(40);
    pace.plan("translate", null, 50);
    expect(pace.remaining()).toBeNull();
  });

  it("doesn't take loading the model for the pace", () => {
    const { now, pass } = clock();
    const pace = new Pace(join(dir, "none.json"), { steps: {}, density: null }, now);
    pace.plan("translate", 1000, 100);
    pace.start("translate");
    pass(8);
    pace.done(100);
    expect(pace.remaining()).toBeNull();
    pass(1);
    pace.done(100);
    expect(pace.remaining()).toBeCloseTo(8);
  });

  it("grows when a part takes longer than the ones before", () => {
    const { now, pass } = clock();
    const pace = new Pace(join(dir, "none.json"), { steps: {}, density: null }, now);
    pace.plan("speak", 50, 10);
    pace.start("speak");
    for (let i = 0; i < 3; i++) {
      pass(10);
      pace.done(10);
    }
    expect(pace.remaining()).toBeCloseTo(20);
    pass(30);
    expect(pace.remaining()).toBeCloseTo(30 * 0.25 + 30);
  });

  it("counts loading the model once, and remembers for the next job", () => {
    const { now, pass } = clock();
    const path = join(dir, "pace.json");
    const pace = new Pace(path, undefined, now);
    pace.plan("speak", 40, 10);
    pace.start("speak");
    pass(25); // 20 to load, 5 to speak
    pace.done(10);
    pass(5);
    pace.done(10);
    expect(pace.remaining()).toBeCloseTo(10);
    pass(4);
    expect(pace.remaining()).toBeCloseTo(6);
    pace.save();
    const next = new Pace(path, undefined, now);
    next.plan("speak", 30, 10);
    expect(next.remaining()).toBeCloseTo(35);
  });

  it("doesn't take a short clip's time as the measure of a long one", () => {
    expect(guess([[18, 8]], 120)).toBeNull();
    expect(guess([[60, 8]], 120)).toBeCloseTo(16);
    // 5 s for every part and 0.1 s for each unit.
    expect(guess([[20, 7], [100, 15]], 120)).toBeCloseTo(17);
    expect(guess([[20, 9], [100, 8]], 120)).toBeCloseTo((17 / 120) * 120);
  });
});

describe("subtitle files", () => {
  it("reads SRT, without markup, sounds, songs and names", () => {
    const srt = [
      "\uFEFF1", "00:00:01,000 --> 00:00:03,500", "<i>Hello</i> there,", "{\\an8}my friend.", "",
      "2", "00:00:04,000 --> 00:00:05,000", "[door", "slams]", "",
      "3", "00:00:05,000 --> 00:00:06,000", "♪ La la la ♪", "",
      "4", "00:00:06,000 --> 00:00:10,000", "- Who is it?", "- JOHN: Me (again).", "",
      "5", "00:00:11,000 --> 00:00:12,000", "No blank line", "6", "00:00:12,000 --> 00:00:13,000", "(whispering) Ready.",
    ].join("\r\n");
    expect(parseSubtitles(srt).map((c) => [c.start_s, c.end_s, c.text])).toEqual([
      [1, 3.5, "Hello there,\nmy friend."],
      [6, expect.closeTo(8.1, 0), "Who is it?"],
      [expect.closeTo(8.1, 0), 10, "Me (again)."],
      [11, 12, "No blank line"],
      [12, 13, "Ready."],
    ]);
  });

  it("reads WebVTT, and nothing out of other files", () => {
    const vtt = "WEBVTT\n\nNOTE not --> this\n\nSTYLE\n::cue { color: red }\n\nintro\n00:01.000 --> 00:02.500 align:start\n<v Ann>Fish &amp; chips</v>\n\n01:00:00.000 --> 01:00:01.000\nLate\n";
    expect(parseSubtitles(vtt).map((c) => [c.start_s, c.end_s, c.text])).toEqual([[1, 2.5, "Fish & chips"], [3600, 3601, "Late"]]);
    expect(parseSubtitles("just words\n\nand more")).toEqual([]);
  });

  it("joins a sentence that runs over several cues, and no others", () => {
    const cue = (start_s: number, end_s: number, text: string) => ({ start_s, end_s, text });
    expect(
      joinSentences([cue(0, 2, "When it is"), cue(2, 4, "smooth, stop."), cue(4, 5, "Good"), cue(8, 9, "night.")], "en"),
    ).toEqual([cue(0, 4, "When it is smooth, stop."), cue(4, 5, "Good"), cue(8, 9, "night.")]);
    expect(joinSentences([cue(0, 2, "これは\nペン"), cue(2, 3, "です。")], "ja")[0]!.text).toBe("これはペンです。");
  });
});

/** Ten words, one a second from the start of each section. */
class FakeEngine implements DubEngine {
  calls: string[] = [];
  /** Throws when the nth call of a kind comes. */
  failAt: { kind: string; n: number } | null = null;
  private counts = new Map<string, number>();
  longest = 0;
  private last: string[] = [];

  private note(kind: string, clip?: Clip) {
    const n = (this.counts.get(kind) ?? 0) + 1;
    this.counts.set(kind, n);
    if (clip) this.longest = Math.max(this.longest, dsp.frameCount(clip.audio) / clip.sampleRate);
    if (this.failAt?.kind === kind && this.failAt.n === n) throw new Error("The power went out.");
    this.calls.push(kind);
  }
  reset() {
    this.calls = [];
    this.counts.clear();
    this.failAt = null;
  }
  async requirements() {
    return [];
  }
  async separate(clip: Clip) {
    this.note("separate", clip);
    return { vocals: clip, background: { audio: clip.audio.map((c) => c.map((x) => x * 0.5)), sampleRate: clip.sampleRate } };
  }
  async transcribe(clip: Clip, language: string | null) {
    const take = this.last.shift();
    if (take !== undefined) return { text: take, language };
    this.note("transcribe", clip);
    return { text: "One two three. Four five six.", language: "English" };
  }
  async align(clip: Clip, text: string) {
    this.note("align", clip);
    return text.split(" ").map((word, i) => ({ word, start_s: i, end_s: i + 0.8 }));
  }
  async translate(script: readonly string[], tasks: readonly { line: number; target: string }[], onLine: (i: number, t: string) => void) {
    tasks.forEach(({ line, target }, i) => {
      this.note("translate");
      onLine(i, `${target}: ${script[line]}`);
    });
  }
  async speak(text: string, _ref: string, _seed: number, report: Report) {
    this.note("speak");
    report(1);
    this.last.push(text);
    return { audio: [tone(0.5)], sampleRate: RATE };
  }
}

// Minutes of sound go through each of these.
describe("a long dub", { timeout: 30_000 }, () => {
  let app: FastifyInstance;
  let engine: FakeEngine;
  let data: string;

  beforeAll(async () => {
    data = await mkdtemp(join(tmpdir(), "mirli-dub-long-app-"));
    app = buildApp(new Config(data), { serveUi: false });
    await app.ready();
    engine = new FakeEngine();
    dubs(app.soundbox).engine = engine;
  });
  afterAll(async () => {
    await app.close();
    await rm(data, { recursive: true, force: true });
  });

  const call = async (method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE", url: string, payload?: unknown, type?: string) =>
    await app.inject({
      method,
      url,
      ...(payload === undefined ? {} : { payload: payload as object }),
      headers: { "x-soundbox": "1", ...(type ? { "content-type": type } : {}) },
    });
  const run = async (url: string, body?: object) => {
    const resp = await call("POST", url, body);
    expect(resp.statusCode).toBe(202);
    for (;;) {
      const job = (await call("GET", `/api/jobs/${resp.json().job_id}`)).json();
      if (["done", "error", "cancelled"].includes(job.status)) return job;
      await new Promise((r) => setTimeout(r, 10));
    }
  };
  const view = async (id: string) => (await call("GET", `/api/dubs/${id}`)).json() as DubView;
  const SECONDS = 400;
  const create = async () => {
    const dub = (
      await call("POST", "/api/dubs", { name: "Talk", file_name: "t.mp4", mime: "video/mp4", duration_s: SECONDS, languages: ["es", "fr"] })
    ).json() as DubView;
    const path = join(data, "talk.wav");
    dsp.writeWav(path, [tone(SECONDS)], RATE);
    expect((await call("PUT", `/api/dubs/${dub.id}/audio`, readFileSync(path), "audio/wav")).statusCode).toBe(200);
    return dub.id;
  };

  it("carries on from the section it stopped in, at every step", async () => {
    const id = await create();
    expect((await view(id)).unfinished).toBeNull();
    const parts = evenSections(SECONDS).length;

    engine.reset();
    engine.failAt = { kind: "separate", n: 2 };
    expect((await run(`/api/dubs/${id}/prepare`)).status).toBe("error");
    expect((await view(id)).unfinished).toEqual({ done: 1, total: parts * 3 });

    engine.reset();
    engine.failAt = { kind: "transcribe", n: 3 };
    await run(`/api/dubs/${id}/prepare`);
    expect(engine.calls).toEqual([...Array<string>(parts - 1).fill("separate"), "transcribe", "transcribe"]);

    engine.reset();
    engine.failAt = { kind: "align", n: 2 };
    await run(`/api/dubs/${id}/prepare`);
    expect(engine.calls).not.toContain("separate");
    const before = await view(id);
    expect(before.unfinished!.done).toBeGreaterThan(parts);
    expect(before.lines).toEqual([]);

    engine.reset();
    const job = await run(`/api/dubs/${id}/prepare`);
    expect(job).toMatchObject({ status: "done", eta_s: null });
    expect(engine.calls.filter((c) => c === "transcribe")).toHaveLength(0);
    const dub = await view(id);
    expect(dub.unfinished).toBeNull();
    // Each section's words are at its own place in the video.
    const starts = dub.lines.map((l) => l.start_s);
    expect(starts).toEqual([...starts].sort((a, b) => a - b));
    expect(dub.lines.at(-1)!.start_s).toBeGreaterThan(280);
    expect(dub.languages.every((l) => l.lines.every((t) => t.text))).toBe(true);
    // No model was given more than a section and its margins.
    expect(engine.longest).toBeLessThanOrEqual(125);
    // The halves join up to the sound that went in.
    const vocals = dsp.readWav(join(dubs(app.soundbox).store.dir(id), "vocals.wav")).audio[0]!;
    const original = tone(SECONDS);
    expect(vocals).toHaveLength(original.length);
    expect(Math.max(...Array.from({ length: original.length / 50 }, (_, i) => Math.abs(vocals[i * 50]! - original[i * 50]!)))).toBeLessThan(1e-3);

    // With nothing left over, asking again changes nothing, and a restart writes the words down again.
    engine.reset();
    await run(`/api/dubs/${id}/prepare`);
    expect(engine.calls).toEqual([]);
    await run(`/api/dubs/${id}/prepare`, { restart: true });
    expect(engine.calls.filter((c) => c === "transcribe").length).toBe(engine.calls.filter((c) => c === "align").length);
    expect(engine.calls).not.toContain("separate");
    expect((await view(id)).lines.map((l) => l.id)).not.toEqual(dub.lines.map((l) => l.id));
  });

  it("keeps the lines already spoken when a job stops, and mixes the whole length", async () => {
    const id = await create();
    await run(`/api/dubs/${id}/prepare`);
    await call("PATCH", `/api/dubs/${id}`, { consent: true });
    const store = dubs(app.soundbox).store;
    // More lines than one batch, inside the video.
    store.update(id, (d) => {
      d.lines = Array.from({ length: 50 }, (_, i) => ({ id: `l${i}`, start_s: i * 7.9, end_s: i * 7.9 + 1, source: `Line ${i}.`, speaker: "s1" }));
      for (const l of Object.values(d.languages)) {
        l.lines = Object.fromEntries(d.lines.map((x) => [x.id, { text: `Line ${x.id}.`, translated_from: x.source, take: null }]));
      }
    });
    engine.reset();
    engine.failAt = { kind: "speak", n: 45 };
    expect((await run(`/api/dubs/${id}/speak`, { languages: ["es"] })).status).toBe("error");
    const es = async () => (await view(id)).languages.find((l) => l.code === "es")!;
    expect((await es()).lines.filter((l) => l.take)).toHaveLength(40);
    engine.reset();
    await run(`/api/dubs/${id}/speak`, { languages: ["es"] });
    expect(engine.calls.filter((c) => c === "speak")).toHaveLength(10);
    const got = await call("GET", `/api/dubs/${id}/languages/es/mix`);
    const mix = dsp.decodeWav(got.rawPayload);
    expect(dsp.frameCount(mix.audio) / RATE).toBeCloseTo(SECONDS, 3);
    // A take is twice as loud as the background, wherever it falls.
    const level = (s: number) => Math.max(...mix.audio[0]!.slice(s * RATE, (s + 0.2) * RATE).map(Math.abs));
    for (const i of [0, 19, 30, 49]) expect(level(i * 7.9 + 0.1)).toBeGreaterThan(level(i * 7.9 + 3) * 1.2);
    expect(readdirSync(store.dir(id)).filter((f) => f.startsWith("mix-"))).toHaveLength(1);
  });

  const SRT = "1\n00:00:01,000 --> 00:00:02,000\nHello.\n\n2\n00:00:05,000 --> 00:00:07,000\nGood\n\n3\n00:00:07,100 --> 00:00:08,000\nnight.\n";

  it("speaks a subtitle file with no video, in a chosen voice", async () => {
    const body = { name: "S", file_name: "s.srt", text: SRT, language: "pl", languages: ["es", "pl"] };
    expect((await call("POST", "/api/dubs/from-subtitles", { ...body, text: "nothing" })).statusCode).toBe(400);
    expect((await call("POST", "/api/dubs/from-subtitles", { ...body, text: SRT.replaceAll("00:00:0", "00:31:0") })).statusCode).toBe(400);
    const made = await call("POST", "/api/dubs/from-subtitles", body);
    expect(made.statusCode).toBe(201);
    const dub = made.json() as DubView;
    expect(dub).toMatchObject({ video: null, audio_ready: false, origin: "subtitles", source_language: "pl", duration_s: 9, unfinished: null });
    expect(dub.lines.map((l) => [l.start_s, l.end_s, l.source])).toEqual([[1, 2, "Hello."], [5, 8, "Good night."]]);
    engine.reset();
    await run(`/api/dubs/${dub.id}/prepare`);
    expect(engine.calls).toEqual(["translate", "translate"]);
    expect((await view(dub.id)).languages.find((l) => l.code === "pl")!.lines[1]!.text).toBe("Good night.");
    const refused = await call("POST", `/api/dubs/${dub.id}/speak`);
    expect(refused.json().detail).toMatch(/Choose a voice for Speaker 1/);
    expect((await call("POST", `/api/dubs/${dub.id}/prepare`, { restart: true })).statusCode).toBe(400);
    expect((await call("GET", `/api/dubs/${dub.id}/video`)).statusCode).toBe(404);

    dubs(app.soundbox).store.update(dub.id, (d) => {
      for (const line of d.lines) {
        d.languages["es"]!.lines[line.id]!.take = { file: "take-1.wav", text: "x", voice: "x", duration_s: 0.5, seed: 1, heard: null, problem: null };
      }
    });
    dsp.writeWav(join(dubs(app.soundbox).store.dir(dub.id), "take-1.wav"), [tone(0.5)], RATE);
    const mix = dsp.decodeWav((await call("GET", `/api/dubs/${dub.id}/languages/es/mix`)).rawPayload);
    expect(dsp.frameCount(mix.audio) / mix.sampleRate).toBeCloseTo(9);
    const cues = (await call("GET", `/api/dubs/${dub.id}/languages/es/cues`)).json().cues;
    expect(cues[1]).toMatchObject({ start_s: 5, text: "es: Good night." });
  });

  it("puts a subtitle file on a video that has lines, and can go back to what is said", async () => {
    const id = await create();
    await run(`/api/dubs/${id}/prepare`);
    const dub = (await call("PUT", `/api/dubs/${id}/subtitles`, { text: SRT, language: "en" })).json() as DubView;
    expect(dub.origin).toBe("subtitles");
    expect(dub.duration_s).toBeCloseTo(SECONDS);
    expect(dub.lines).toHaveLength(2);
    expect(dub.languages[0]!.lines[0]!.text).toBe("");
    engine.reset();
    await run(`/api/dubs/${id}/prepare`);
    expect(new Set(engine.calls)).toEqual(new Set(["translate"]));
    await run(`/api/dubs/${id}/prepare`, { restart: true });
    expect(await view(id)).toMatchObject({ origin: "speech", source_language: "en" });
  });

  it("changes nothing when transcribing again is stopped", async () => {
    const id = await create();
    await run(`/api/dubs/${id}/prepare`);
    const before = await view(id);
    engine.reset();
    engine.failAt = { kind: "align", n: 2 };
    expect((await run(`/api/dubs/${id}/prepare`, { restart: true })).status).toBe("error");
    const { updated_at: _a, ...after } = await view(id);
    const { updated_at: _b, ...was } = before;
    expect(after).toEqual(was);
  });

  it("won't speak over a background that isn't all there", async () => {
    const id = await create();
    engine.reset();
    engine.failAt = { kind: "separate", n: 2 };
    await run(`/api/dubs/${id}/prepare`);
    const dub = (await call("PUT", `/api/dubs/${id}/subtitles`, { text: SRT, language: "en" })).json() as DubView;
    expect(dub.unfinished).toEqual({ done: 1, total: evenSections(SECONDS).length });
    await call("PATCH", `/api/dubs/${id}`, { consent: true });
    await call("PATCH", `/api/dubs/${id}/languages/es/lines/${dub.lines[0]!.id}`, { text: "Hola." });
    expect((await call("POST", `/api/dubs/${id}/speak`)).json().detail).toMatch(/Prepare this dub first/);
    engine.reset();
    await run(`/api/dubs/${id}/prepare`);
    expect((await view(id)).unfinished).toBeNull();
    expect((await run(`/api/dubs/${id}/speak`)).status).toBe("done");
  });

  it("plays a language as it was until it is all spoken", async () => {
    const id = await create();
    await run(`/api/dubs/${id}/prepare`);
    await call("PATCH", `/api/dubs/${id}`, { consent: true });
    await run(`/api/dubs/${id}/speak`, { languages: ["es"] });
    const es = (dub: DubView) => dub.languages.find((l) => l.code === "es")!;
    const first = es(await view(id));
    const seen = new Set<string | null>();
    const speak = engine.speak.bind(engine);
    engine.speak = async (...args) => {
      seen.add(es(await view(id)).mix_version);
      expect((await call("GET", `/api/dubs/${id}/languages/es/mix`)).statusCode).toBe(200);
      return await speak(...args);
    };
    await run(`/api/dubs/${id}/speak`, { languages: ["es"], line_ids: first.lines.slice(0, 3).map((l) => l.line_id) });
    engine.speak = speak;
    expect([...seen]).toEqual([first.mix_version]);
    expect(es(await view(id)).mix_version).not.toBe(first.mix_version);
  });

  it("mixes again when a take is replaced meanwhile, and leaves nothing of a deleted dub", async () => {
    const id = await create();
    await run(`/api/dubs/${id}/prepare`);
    await call("PATCH", `/api/dubs/${id}`, { consent: true });
    await run(`/api/dubs/${id}/speak`, { languages: ["es"] });
    const service = dubs(app.soundbox);
    const folder = service.store.dir(id);
    const replace = (n: number) => {
      let old = "";
      service.store.update(id, (d) => {
        const take = d.languages["es"]!.lines[d.lines.at(-1)!.id]!.take!;
        old = take.file;
        take.file = `take-${n}.wav`;
        dsp.writeWav(join(folder, take.file), [tone(0.5)], RATE);
      });
      service.store.removeFile(id, old);
    };
    replace(1);
    const mixing = service.mix(service.store.get(id)!, "es");
    replace(2);
    const { version } = await mixing;
    expect(version).toBe((await view(id)).languages.find((l) => l.code === "es")!.mix_version);

    replace(3);
    const last = service.mix(service.store.get(id)!, "es");
    service.store.remove(id);
    await expect(last).rejects.toThrow();
    expect(existsSync(folder)).toBe(false);
  });

  it("doesn't cut off the last line when there is no video", async () => {
    const made = (await call("POST", "/api/dubs/from-subtitles", { name: "S", file_name: "s.srt", text: SRT, language: "en", languages: ["es"] })).json() as DubView;
    const { store } = dubs(app.soundbox);
    dsp.writeWav(join(store.dir(made.id), "take-1.wav"), [tone(6)], RATE);
    store.update(made.id, (d) => {
      for (const line of d.lines) d.languages["es"]!.lines[line.id] = { text: "x", translated_from: line.source, take: { file: "take-1.wav", text: "x", voice: "x", duration_s: 6, seed: 1, heard: null, problem: null } };
    });
    const places = (await view(made.id)).languages[0]!.lines.map((l) => l.place!);
    expect(places[1]!.end_s - places[1]!.start_s).toBeCloseTo(6);
    const mix = dsp.decodeWav((await call("GET", `/api/dubs/${made.id}/languages/es/mix`)).rawPayload);
    expect(dsp.frameCount(mix.audio) / mix.sampleRate).toBeCloseTo(places[1]!.end_s + 1);
  });

  it("stores how subtitles look, and refuses what isn't a style", async () => {
    const id = await create();
    const style = { size: "large", position: "top", color: "#ffff00", background: "box", font: "serif" };
    expect((await call("PATCH", `/api/dubs/${id}`, { subtitle_style: style })).json().subtitle_style).toEqual(style);
    expect((await call("PATCH", `/api/dubs/${id}`, { subtitle_style: { ...style, color: "red;x" } })).statusCode).toBe(422);
  });

  it("leaves no half-written sound behind", async () => {
    const id = await create();
    const folder = dubs(app.soundbox).store.dir(id);
    expect((await call("PUT", `/api/dubs/${id}/audio`, Buffer.from("not sound"), "audio/wav")).statusCode).toBe(400);
    expect(existsSync(join(folder, "audio.part"))).toBe(false);
    expect(statSync(join(folder, "audio.wav")).size).toBeGreaterThan(SECONDS * RATE);
  });
});

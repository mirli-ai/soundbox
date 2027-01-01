/**
 * Video dubbing, with fakes for every model: how words become lines, where
 * the takes go, what each route accepts, and that a bad take is read again.
 */

import { existsSync, readdirSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { FastifyInstance } from "fastify";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { linesToSpeak, videoType } from "../../app/src/lib/dub-api.js";
import { buildApp } from "../src/app.js";
import * as dsp from "../src/audio/dsp.js";
import { Config } from "../src/config.js";
import { splitStems, type DubEngine } from "../src/dub/engine.js";
import { MAX_SPEED, mixDub, placeTakes, referenceSpan, splitLines, timeText, type TimedWord } from "../src/dub/lines.js";
import { dubs, judgeTake, type DubView } from "../src/dub/service.js";
import { cleanTranslation, translateWith, translationPrompt } from "../src/dub/translate.js";
import { alignedWords } from "../src/models/audiocpp.js";

const RATE = 16_000;
const tone = (seconds: number, level = 0.3, rate = RATE) =>
  Float32Array.from({ length: Math.round(seconds * rate) }, (_, i) => level * Math.sin(i / 6));

/** Words a third of a second long, one every half second. */
const timed = (words: string, from = 0): TimedWord[] =>
  words.split(" ").map((word, i) => ({ word, start_s: from + i * 0.5, end_s: from + i * 0.5 + 0.35 }));

describe("cutting a transcript into lines", () => {
  it("puts the written words back on the aligner's times", () => {
    const words = timeText("Well, it's forty-two — okay?", [
      { word: "Well", start_s: 0, end_s: 0.3 },
      { word: "its", start_s: 0.4, end_s: 0.6 },
      { word: "forty", start_s: 0.7, end_s: 0.9 },
      { word: "two", start_s: 0.9, end_s: 1.1 },
      { word: "okay", start_s: 1.5, end_s: 1.8 },
    ]);
    expect(words.map((w) => w.word)).toEqual(["Well,", "it's", "forty-two —", "okay?"]);
    expect(words[2]).toMatchObject({ start_s: 0.7, end_s: 1.1 });
    expect(words[3]!.start_s).toBe(1.5);
  });

  it("keeps words the aligner left out", () => {
    const words = timeText("one two three", timed("one two"));
    expect(words).toHaveLength(3);
    expect(words[2]!.start_s).toBe(words[1]!.end_s);
  });

  it("splits at sentence ends and pauses, not after Mr.", () => {
    const lines = splitLines([...timed("Ask Mr. Hale. Then wait"), ...timed("and go.", 6)]);
    expect(lines.map((l) => l.text)).toEqual(["Ask Mr. Hale.", "Then wait", "and go."]);
  });

  it("splits a long sentence at the comma nearest its middle", () => {
    const words = Array.from({ length: 24 }, (_, i) => (i === 3 || i === 11 ? `w${i},` : `w${i}`)).join(" ");
    const lines = splitLines(timed(`${words}.`));
    expect(lines).toHaveLength(2);
    expect(lines[0]!.text.endsWith("w11,")).toBe(true);
  });

  it("clones from the stretch with the most speech, up to 12 seconds", () => {
    const line = (start_s: number, end_s: number) => ({ text: "x", start_s, end_s });
    expect(referenceSpan([line(0, 1), line(20, 25), line(25.5, 30)])).toEqual({ start_s: 20, end_s: 30 });
    expect(referenceSpan([line(2, 30)])).toEqual({ start_s: 2, end_s: 14 });
    expect(referenceSpan([])).toBeNull();
  });
});

describe("placing takes", () => {
  it("leaves a take that fits alone, and speeds up one that almost does", () => {
    const [a, b] = placeTakes(
      [
        { id: "a", start_s: 1, take_s: 2 },
        { id: "b", start_s: 5, take_s: 5.5 },
      ],
      10,
    );
    expect(a).toMatchObject({ start_s: 1, end_s: 3, speed: 1, long: false });
    expect(b!.speed).toBeCloseTo(1.1);
    expect(b).toMatchObject({ long: false });
    expect(b!.end_s).toBeCloseTo(10);
  });

  it("marks a take that can't fit, and never lets two overlap", () => {
    const placed = placeTakes(
      [
        { id: "a", start_s: 0, take_s: 6 },
        { id: "b", start_s: 2, take_s: 1 },
        { id: "c", start_s: 2.5, take_s: 1 },
      ],
      20,
    );
    expect(placed[0]).toMatchObject({ speed: MAX_SPEED, long: true });
    for (let i = 1; i < placed.length; i++) expect(placed[i]!.start_s).toBeGreaterThan(placed[i - 1]!.end_s);
  });

  it("never runs past the end, and skips lines with no take", () => {
    const placed = placeTakes(
      [
        { id: "a", start_s: 0, take_s: null },
        { id: "b", start_s: 8, take_s: 9 },
      ],
      10,
    );
    expect(placed).toHaveLength(1);
    expect(placed[0]).toMatchObject({ id: "b", end_s: 10, long: true });
  });

  it("mixes at the background's length and keeps the peak down", () => {
    const at = { id: "a", start_s: 0.5, end_s: 1.5, speed: 1, long: false };
    const mixed = mixDub([tone(2, 0.8), tone(2, 0.8)], RATE, [{ audio: [tone(1, 0.9)], sampleRate: RATE, at }]);
    expect(mixed).toHaveLength(2);
    expect(mixed[0]).toHaveLength(2 * RATE);
    expect(dsp.truePeak(mixed)).toBeLessThanOrEqual(10 ** (-1 / 20) + 0.01);
  });
});

describe("model helpers", () => {
  it("adds the other stems together, or takes the voice out of the original", () => {
    const clip = (v: number, n = 4) => ({ audio: [new Float32Array(n).fill(v)], sampleRate: RATE });
    const four = splitStems(
      [
        { stemName: "drums", audio: clip(0.25) },
        { stemName: "vocals", audio: clip(0.5) },
        { stemName: "bass", audio: clip(0.125) },
      ],
      clip(1),
    );
    expect(four.background.audio[0]![0]).toBeCloseTo(0.375);
    const alone = splitStems([{ stemName: "vocals", audio: clip(0.5) }], clip(0.75));
    expect(alone.background.audio[0]![0]).toBeCloseTo(0.25);
    expect(() => splitStems([{ stemName: "drums", audio: clip(1) }], clip(1))).toThrow(/no speech/);
  });

  it("reads the aligner's file, skipping what isn't a timed word", () => {
    const raw = JSON.stringify([{ word: "This", start_sample: 16_000, end_sample: 24_000, confidence: 0 }, { word: "x" }]);
    expect(alignedWords(raw, 16_000)).toEqual([{ word: "This", start_s: 1, end_s: 1.5 }]);
    expect(alignedWords("nope", 16_000)).toEqual([]);
  });

  it("judges short takes by their letters and longer ones by their words", () => {
    expect(judgeTake("Escribe una canción.", "escribe una cancion").problem).toBeNull();
    expect(judgeTake("Hola.", "Hola").problem).toBeNull();
    expect(judgeTake("Hola.", "Muchísimas gracias").problem).toBe("garbled");
    expect(judgeTake("Elige una voz y escribe.", "el perro come pan duro hoy").problem).toMatch(/garbled/);
  });
});

describe("translation", () => {
  it("cleans the answer but keeps quotes that were in the original", () => {
    expect(cleanTranslation("Hello", "<think>\n\n</think>\n“Hola”\n")).toBe("Hola");
    expect(cleanTranslation('"Hello"', '"Hola"')).toBe('"Hola"');
  });

  it("sends one line at a time with the model card's prompt", async () => {
    const asked: string[] = [];
    const answer = (async (_url: unknown, init?: { body?: unknown }) => {
      const body = JSON.parse(String(init?.body)) as { temperature: number; messages: { content: string }[] };
      expect(body.temperature).toBe(0);
      asked.push(body.messages[0]!.content);
      return new Response(JSON.stringify({ choices: [{ message: { content: `es ${asked.length}` } }] }), {
        headers: { "content-type": "application/json" },
      });
    }) as typeof fetch;
    const got: string[] = [];
    await translateWith("http://x", ["One.", "Two."], "Spanish", (i, t) => (got[i] = t), answer);
    expect(asked).toEqual([translationPrompt("One.", "Spanish"), translationPrompt("Two.", "Spanish")]);
    expect(got).toEqual(["es 1", "es 2"]);
  });
});

describe("the page's client", () => {
  it("knows a video by its type, or by its name when the type is blank", () => {
    expect(videoType({ name: "a.bin", type: "video/mp4" })).toBe("video/mp4");
    expect(videoType({ name: "A.MOV", type: "" })).toBe("video/quicktime");
    expect(videoType({ name: "a.mp4", type: "video/webm" })).toBeNull();
    expect(videoType({ name: "a.txt", type: "" })).toBeNull();
  });
});

/** Every model a dub uses, pretending. Keeps what it was asked. */
class FakeEngine implements DubEngine {
  spoken: { text: string; ref: string; seed: number }[] = [];
  /** How many more takes of a text come out garbled. */
  garble = new Map<string, number>();
  private last: string[] = [];

  async requirements() {
    return [];
  }
  async separate(clip: { audio: dsp.Audio; sampleRate: number }) {
    return { vocals: clip, background: { audio: clip.audio.map((c) => c.map((x) => x * 0.1)), sampleRate: clip.sampleRate } };
  }
  async transcribe(_clip: unknown, language: string) {
    if (language === "en") return "Write a little song. Pick a voice.";
    return this.last.shift()!;
  }
  async align() {
    return timed("Write a little song Pick a voice", 0.5);
  }
  async translate(texts: readonly string[], _target: string, onLine: (i: number, t: string) => void) {
    texts.forEach((t, i) => onLine(i, `es: ${t}`));
  }
  async speak(text: string, ref: string, seed: number) {
    this.spoken.push({ text, ref, seed });
    const left = this.garble.get(text) ?? 0;
    if (left > 0) this.garble.set(text, left - 1);
    this.last.push(left > 0 ? "nothing like that was ever said here" : text);
    return { audio: [tone(1)], sampleRate: RATE };
  }
}

describe("the dub routes", () => {
  let app: FastifyInstance;
  let dataDir: string;
  let engine: FakeEngine;

  beforeAll(async () => {
    dataDir = await mkdtemp(join(tmpdir(), "mirli-dub-test-"));
    app = buildApp(new Config(dataDir), { serveUi: false });
    await app.ready();
    engine = new FakeEngine();
    dubs(app.soundbox).engine = engine;
  });
  afterAll(async () => {
    await app.close();
    await rm(dataDir, { recursive: true, force: true });
  });

  const call = async (method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE", url: string, payload?: unknown, type?: string) =>
    await app.inject({
      method,
      url,
      ...(payload === undefined ? {} : { payload: payload as object }),
      headers: { "x-soundbox": "1", ...(type ? { "content-type": type } : {}) },
    });
  const wav = (seconds: number) => {
    const path = join(dataDir, `in-${seconds}.wav`);
    dsp.writeWav(path, [tone(seconds), tone(seconds)], RATE);
    return import("node:fs").then((fs) => fs.readFileSync(path));
  };
  const settle = async (resp: { statusCode: number; json: () => { job_id: string } }) => {
    expect(resp.statusCode).toBe(202);
    const { job_id } = resp.json();
    for (;;) {
      const job = (await call("GET", `/api/jobs/${job_id}`)).json();
      if (["done", "error", "cancelled"].includes(job.status)) return job;
      await new Promise((r) => setTimeout(r, 10));
    }
  };
  const create = async () => {
    const resp = await call("POST", "/api/dubs", { name: "Tour", file_name: "tour.mp4", mime: "video/mp4", duration_s: 6 });
    expect(resp.statusCode).toBe(201);
    return resp.json() as DubView;
  };
  const view = async (id: string) => (await call("GET", `/api/dubs/${id}`)).json() as DubView;

  it("refuses long videos, other types and unknown ids", async () => {
    const body = { name: "a", file_name: "a.mp4", mime: "video/mp4", duration_s: 6 };
    expect((await call("POST", "/api/dubs", { ...body, duration_s: 121 })).statusCode).toBe(422);
    expect((await call("POST", "/api/dubs", { ...body, mime: "video/webm" })).statusCode).toBe(422);
    expect((await call("GET", "/api/dubs/nope")).statusCode).toBe(404);
    expect((await call("GET", "/api/dubs/..%2f..%2fsettings")).statusCode).toBe(404);
  });

  it("stores the video as sent and serves parts of it", async () => {
    const dub = await create();
    const bytes = Buffer.from("0123456789");
    expect((await call("PUT", `/api/dubs/${dub.id}/video`, bytes, "video/quicktime")).statusCode).toBe(415);
    expect((await call("PUT", `/api/dubs/${dub.id}/video`, bytes, "video/mp4")).json().video.ready).toBe(true);
    const part = await app.inject({ url: `/api/dubs/${dub.id}/video`, headers: { range: "bytes=2-4" } });
    expect(part.statusCode).toBe(206);
    expect(part.body).toBe("234");
    expect((await call("PUT", `/api/dubs/${dub.id}/audio`, Buffer.from("not sound"), "audio/wav")).statusCode).toBe(400);
  });

  it("goes from sound to a dub, and redoes only what changed", async () => {
    const { id } = await create();
    expect((await call("POST", `/api/dubs/${id}/prepare`)).statusCode).toBe(400);
    await call("PUT", `/api/dubs/${id}/audio`, await wav(6), "audio/wav");
    expect((await settle(await call("POST", `/api/dubs/${id}/prepare`))).status).toBe("done");

    let dub = await view(id);
    expect(dub.lines.map((l) => l.target)).toEqual(["es: Write a little song.", "es: Pick a voice."]);
    expect(dub.mix_version).toBeNull();
    expect((await call("GET", `/api/dubs/${id}/mix`)).statusCode).toBe(400);

    // The speaker's own voice needs a yes first.
    const refused = await call("POST", `/api/dubs/${id}/speak`);
    expect(refused.statusCode).toBe(400);
    expect(refused.json().detail).toMatch(/permission/);
    await call("PATCH", `/api/dubs/${id}`, { consent: true });

    engine.garble.set("es: Write a little song.", 1);
    expect((await settle(await call("POST", `/api/dubs/${id}/speak`))).result).toMatchObject({ unclear: 0 });
    // Two lines, and the garbled one again with another seed.
    expect(engine.spoken.map((s) => s.text)).toEqual([
      "es: Write a little song.",
      "es: Pick a voice.",
      "es: Write a little song.",
    ]);
    expect(engine.spoken[2]!.seed).not.toBe(engine.spoken[0]!.seed);
    expect(engine.spoken[0]!.ref.endsWith("reference.wav")).toBe(true);

    dub = await view(id);
    expect(dub.lines.every((l) => l.take && !l.take_stale && l.take.problem === null)).toBe(true);
    const mix = await call("GET", `/api/dubs/${id}/mix`);
    expect(mix.statusCode).toBe(200);
    expect(dsp.frameCount(dsp.decodeWav(mix.rawPayload).audio) / RATE).toBeCloseTo(6);
    expect((await call("GET", `/api/dubs/${id}/subtitles`)).body).toContain("es: Pick a voice.");

    // Change one line: only that one is spoken again.
    const first = dub.lines[0]!;
    const before = dub.mix_version;
    dub = (await call("PATCH", `/api/dubs/${id}/lines/${first.id}`, { target: "Escribe otra." })).json();
    expect(linesToSpeak(dub as never).map((l) => l.id)).toEqual([first.id]);
    engine.spoken = [];
    await settle(await call("POST", `/api/dubs/${id}/speak`));
    expect(engine.spoken.map((s) => s.text)).toEqual(["Escribe otra."]);
    dub = await view(id);
    expect(dub.mix_version).not.toBe(before);
    // The take it replaced is gone from the folder.
    const dir = dubs(app.soundbox).store.dir(id);
    expect(readdirSync(dir).filter((f) => f.startsWith("take-"))).toHaveLength(2);

    // Change the original: the translation is out of date until it is redone.
    dub = (await call("PATCH", `/api/dubs/${id}/lines/${first.id}`, { source: "Write two songs." })).json();
    expect(dub.lines[0]!.translation_stale).toBe(true);
    await settle(await call("POST", `/api/dubs/${id}/translate`));
    expect((await view(id)).lines[0]).toMatchObject({ target: "es: Write two songs.", translation_stale: false });

    expect((await call("DELETE", `/api/dubs/${id}`)).statusCode).toBe(204);
    expect(existsSync(dir)).toBe(false);
  });

  it("keeps the best take and says so when none is clear", async () => {
    const { id } = await create();
    await call("PUT", `/api/dubs/${id}/audio`, await wav(6), "audio/wav");
    await settle(await call("POST", `/api/dubs/${id}/prepare`));
    await call("PATCH", `/api/dubs/${id}`, { consent: true });
    engine.garble.set("es: Write a little song.", 99);
    engine.spoken = [];
    expect((await settle(await call("POST", `/api/dubs/${id}/speak`))).result).toMatchObject({ unclear: 1 });
    expect(engine.spoken).toHaveLength(4);
    expect((await view(id)).lines[0]!.take!.problem).toMatch(/garbled/);
  });

  it("refuses a library voice that isn't there", async () => {
    const { id } = await create();
    expect((await call("PATCH", `/api/dubs/${id}`, { voice_id: "nope" })).statusCode).toBe(400);
  });
});

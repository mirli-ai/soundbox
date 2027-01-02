/**
 * Video dubbing, with fakes for every model: how words become lines, where
 * the takes go, what each route accepts, and that a bad take is read again.
 */

import { existsSync, readdirSync, writeFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { FastifyInstance } from "fastify";
import {
  ALL_FORMATS,
  BufferSource,
  BufferTarget,
  EncodedPacket,
  EncodedVideoPacketSource,
  Input,
  Mp4OutputFormat,
  Output,
} from "mediabunny";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { linesToSpeak, videoType } from "../../app/src/lib/dub-api.js";
import { copyPicture, toStereo } from "../../app/src/lib/dub-video.js";
import { createSaveQueue } from "../../app/src/lib/save-queue.js";
import { buildApp } from "../src/app.js";
import * as dsp from "../src/audio/dsp.js";
import { Config } from "../src/config.js";
import { LocalDubEngine, splitStems, type DubEngine, type Report } from "../src/dub/engine.js";
import { addClip, fitTake, MAX_SPEED, placeTakes, referenceSpan, splitLines, timeText, type TimedWord } from "../src/dub/lines.js";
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
  const times = (text: string, list: TimedWord[]) => timeText(text, list).map((w) => [w.word, w.start_s, w.end_s]);

  it("keeps every other word's time when the aligner leaves one out", () => {
    const aligned = timed("one two three four").filter((w) => w.word !== "two");
    expect(times("one two three four", aligned)).toEqual([
      ["one", 0, 0.35],
      // In the gap between its neighbours.
      ["two", 0.35, 0.85],
      ["three", 1, 1.35],
      ["four", 1.5, 1.85],
    ]);
    expect(times("zero one two", timed("one two", 1)).map((t) => t[1])).toEqual([1, 1, 1.5]);
    expect(times("one two three", timed("one two")).at(-1)).toEqual(["three", 0.85, 0.85]);
  });

  it("puts a missing first word by its sentence, not before the pause", () => {
    const words = times("Stop. So go on.", [
      { word: "stop", start_s: 0, end_s: 0.5 },
      { word: "go", start_s: 4, end_s: 4.2 },
      { word: "on", start_s: 4.3, end_s: 4.5 },
    ]);
    expect(words[1]).toEqual(["So", 3.5, 4]);
  });

  it("copes with extra, joined and differently written words", () => {
    expect(times("one two", timed("one um two")).map((t) => t[1])).toEqual([0, 1]);
    const joined = timeText("a kind of blue", [
      { word: "a", start_s: 0, end_s: 0.1 },
      { word: "kindof", start_s: 0.2, end_s: 0.8 },
      { word: "blue", start_s: 1, end_s: 1.3 },
    ]);
    expect(joined[1]!.end_s).toBeCloseTo(0.6);
    expect(joined[2]!.start_s).toBeCloseTo(0.6);
    expect(joined[3]!.start_s).toBe(1);
    expect(times("take 42 now", timed("take fortytwo now")).map((t) => t[1])).toEqual([0, 0.5, 1]);
    expect(timeText("one two", [])).toHaveLength(2);
  });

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

  it("never places a take past the end of the video", () => {
    const placed = placeTakes(
      [
        { id: "a", start_s: 8, take_s: 6 },
        { id: "b", start_s: 9, take_s: 1 },
      ],
      10,
    );
    expect(placed.map((p) => [p.start_s, p.end_s, p.long])).toEqual([
      [8, 10, true],
      [10, 10, true],
    ]);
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

  it("cuts a take to its place and adds only what falls inside a part", () => {
    const at = { id: "a", start_s: 0.5, end_s: 1.5, speed: 1, long: false };
    const take = fitTake([new Float32Array(2 * RATE).fill(0.5)], RATE, at, RATE);
    expect(take[0]).toHaveLength(RATE);
    expect(take[0]![0]).toBe(0);
    const whole = [new Float32Array(2 * RATE), new Float32Array(2 * RATE)];
    addClip(whole, 0, take, RATE / 2);
    const halves = [0, RATE].flatMap((from) => {
      const half = [new Float32Array(RATE)];
      addClip(half, from, take, RATE / 2);
      return [...half[0]!];
    });
    expect(halves).toEqual([...whole[1]!]);
    expect(whole[0]!.findIndex((v) => v > 0)).toBe(RATE / 2 + 1);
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
    expect(judgeTake("Mamá canción", "mama cancion").score).toBe(0);
    expect(judgeTake("की", "का").score).toBeGreaterThan(0);
    expect(judgeTake("歌を書こう。", "歌を書こう").problem).toBeNull();
    // Only whether anything was said can be told of a number on its own.
    expect(judgeTake("2026!", "twenty twenty-six").problem).toBeNull();
    expect(judgeTake("2026!", "").problem).toBe("garbled");
    expect(judgeTake("我们二零二六年见面。", "我们2026年见面").score).toBe(0);
    expect(judgeTake("２０２６年に会いましょう。", "二千二十六年に会いましょう").score).toBe(0);
    expect(judgeTake("Elige una voz y escribe.", "el perro come pan duro hoy").problem).toMatch(/garbled/);
  });
});

describe("translation", () => {
  it("cleans the answer but keeps quotes that were in the original", () => {
    expect(cleanTranslation("Hello", "<think>\n\n</think>\n“Hola”\n")).toBe("Hola");
    expect(cleanTranslation('"Hello"', '"Hola"')).toBe('"Hola"');
    expect(cleanTranslation("Hello", "「こんにちは」")).toBe("こんにちは");
  });

  /** A model that answers each row with `answer`, and notes what it was asked. */
  const model = (answer: (row: string, rows: string[]) => string | null) => {
    const asked: string[] = [];
    const reply = (async (_url: unknown, init?: { body?: unknown }) => {
      const body = JSON.parse(String(init?.body)) as { temperature: number; messages: { content: string }[] };
      expect(body.temperature).toBe(0);
      asked.push(body.messages[0]!.content);
      const rows = body.messages[0]!.content.split(":\n\n")[1]!.split("\n");
      const content = rows.map((r) => answer(r, rows)).filter((r) => r !== null).join("\n");
      return new Response(JSON.stringify({ choices: [{ message: { content } }] }), { headers: { "content-type": "application/json" } });
    }) as typeof fetch;
    return { asked, reply };
  };
  const script = ["L0", "L1", "L2", "L3", "L4", "L5", "L6", "L7"];
  const every = (target: string) => script.map((_, line) => ({ line, target }));

  it("sends lines with their neighbours, and keeps only the lines asked for", async () => {
    const { asked, reply } = model((r) => r.toLowerCase());
    const got: string[] = [];
    await translateWith("http://x", script, [...every("Spanish"), { line: 3, target: "Greek" }], (i, t) => (got[i] = t), undefined, reply);
    expect(asked).toEqual([
      translationPrompt("L0\nL1\nL2\nL3\nL4\nL5\nL6", "Spanish"),
      translationPrompt("L3\nL4\nL5\nL6\nL7", "Spanish"),
      translationPrompt("L1\nL2\nL3\nL4\nL5", "Greek"),
    ]);
    expect(got).toEqual([...script.map((l) => l.toLowerCase()), "l3"]);
  });

  it("falls back to less around a line when the rows don't match up", async () => {
    // L2 is joined to its neighbour whenever both are sent.
    const { asked, reply } = model((r, rows) => (r === "L2" && rows.length > 1 ? null : r.toLowerCase()));
    const got: string[] = [];
    await translateWith("http://x", script, every("Spanish"), (i, t) => (got[i] = t), (i) => i !== 1, reply);
    expect(got).toEqual(["l0", undefined, ...script.slice(2).map((l) => l.toLowerCase())]);
    expect(asked.filter((a) => a === translationPrompt("L2", "Spanish"))).toHaveLength(1);
  });

  it("says so when there is no answer at all", async () => {
    const got: string[] = [];
    await translateWith("http://x", ["Only"], [{ line: 0, target: "Lao" }], (i, t) => (got[i] = t), undefined, model(() => " ").reply);
    expect(got).toEqual([""]);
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
  /** The job each call was made for. */
  handles: unknown[] = [];
  /** Run while the words are being timed, and before the first translated line. */
  whileAligning: (() => void) | null = null;
  whileTranslating: (() => void) | null = null;
  /** How many more takes of a text come out garbled. */
  garble = new Map<string, number>();
  private last: string[] = [];

  async requirements() {
    return [];
  }
  async separate(clip: { audio: dsp.Audio; sampleRate: number }, report: Report) {
    this.handles.push(report.handle);
    return { vocals: clip, background: { audio: clip.audio.map((c) => c.map((x) => x * 0.1)), sampleRate: clip.sampleRate } };
  }
  /** What the next video is found to be in. */
  detected: string | null = "English";
  asked: (string | null)[] = [];
  async transcribe(_clip: unknown, language: string | null, report: Report) {
    this.handles.push(report.handle);
    this.asked.push(language);
    const take = this.last.shift();
    if (take !== undefined) return { text: take, language };
    return { text: "Write a little song. Pick a voice.", language: language ?? this.detected };
  }
  async align(_clip: unknown, _text: string, _language: string, report: Report) {
    this.handles.push(report.handle);
    this.whileAligning?.();
    return timed("Write a little song Pick a voice", 0.5);
  }
  translated = 0;
  /** Languages the model has no answer in. */
  mute = new Set<string>();
  async translate(
    script: readonly string[],
    tasks: readonly { line: number; target: string }[],
    onLine: (i: number, t: string) => void,
    wanted: (i: number) => boolean,
  ) {
    this.whileTranslating?.();
    tasks.forEach(({ line, target }, i) => {
      if (!wanted(i)) return;
      this.translated++;
      onLine(i, this.mute.has(target) ? "" : `${target}: ${script[line]}`);
    });
  }
  /** Run as each line starts to be spoken. */
  whileSpeaking: (() => void) | null = null;
  async speak(text: string, ref: string, seed: number, report: Report) {
    this.whileSpeaking?.();
    this.handles.push(report.handle);
    this.spoken.push({ text, ref, seed });
    const left = this.garble.get(text) ?? 0;
    if (left > 0) this.garble.set(text, left - 1);
    this.last.push(left > 0 ? "nothing like that was ever said here" : text);
    return { audio: [tone(1)], sampleRate: RATE };
  }
}

describe("reading and writing the video", () => {
  it("mixes every channel of surround sound into two", () => {
    const only = (n: number, at: number) => Array.from({ length: n }, (_, c) => Float32Array.of(c === at ? 1 : 0));
    const mixed = (n: number, at: number) => toStereo(only(n, at)).map((ch) => Math.round(ch[0]! * 100) / 100);
    expect(mixed(6, 0)).toEqual([1, 0]);
    // Where the dialogue is.
    expect(mixed(6, 2)).toEqual([0.71, 0.71]);
    expect(mixed(6, 5)).toEqual([0, 0.71]);
    expect(mixed(7, 6)).toEqual([0.14, 0.14]);
    const stereo = only(2, 0);
    expect(toStereo(stereo)).toBe(stereo);
  });

  it("leaves a picture that starts late where it was", async () => {
    const write = async (fill: (o: Output<Mp4OutputFormat, BufferTarget>) => Promise<void>) => {
      const output = new Output({ format: new Mp4OutputFormat(), target: new BufferTarget() });
      await fill(output);
      await output.finalize();
      return new Input({ source: new BufferSource(output.target.buffer!), formats: ALL_FORMATS });
    };
    // VP9 needs no codec setup data, so a made-up frame will do.
    const late = await write(async (output) => {
      const source = new EncodedVideoPacketSource("vp9");
      output.addVideoTrack(source);
      await output.start();
      for (let i = 0; i < 3; i++) {
        const packet = new EncodedPacket(Uint8Array.of(0x82, 0x49, 0x83, 0x42, 0), i ? "delta" : "key", 1 + i * 0.1, 0.1);
        await source.add(packet, { decoderConfig: { codec: "vp09.00.10.08", codedWidth: 64, codedHeight: 64 } });
      }
    });
    expect(await late.getFirstTimestamp()).toBeCloseTo(1);
    const copied = await write(async (output) => {
      const copy = await copyPicture(late, output);
      await output.start();
      await copy.execute();
    });
    expect(await copied.getFirstTimestamp()).toBeCloseTo(1);
  });

  it("waits for edits, in order, and says when one failed", async () => {
    const queue = createSaveQueue();
    const log: string[] = [];
    const slow = (name: string, ms: number) => () =>
      new Promise<void>((done) => setTimeout(() => (log.push(name), done()), ms));
    void queue.add(slow("first", 20));
    void queue.add(slow("second", 1));
    expect(await queue.settled()).toBe(true);
    expect(log).toEqual(["first", "second"]);
  });

  it("tries an edit that is still on screen again, and refuses while it can't be stored", async () => {
    const queue = createSaveQueue();
    let online = false;
    const stored: string[] = [];
    const save = (text: string) => async () => {
      if (!online) throw new Error("offline");
      stored.push(text);
    };
    await expect(queue.add(save("one"), "line 1")).rejects.toThrow("offline");
    expect(await queue.settled()).toBe(false);
    expect(await queue.settled()).toBe(false);
    online = true;
    // Another line saving does not hide that this one is missing.
    await queue.add(save("two"), "line 2");
    expect(await queue.settled()).toBe(true);
    expect(stored).toEqual(["two", "one"]);

    // A newer edit replaces the failed one, and a dropped one is forgotten.
    online = false;
    await queue.add(save("old"), "line 1").catch(() => {});
    await queue.add(save("gone"), "line 2").catch(() => {});
    online = true;
    queue.discard("line 2");
    await queue.add(save("new"), "line 1");
    expect(await queue.settled()).toBe(true);
    expect(stored).toEqual(["two", "one", "new"]);
  });

  it("never puts an older edit back over a newer one that was already waiting", async () => {
    const queue = createSaveQueue();
    const stored: string[] = [];
    let tries = 0;
    const old = async () => {
      if (++tries === 1) throw new Error("offline");
      stored.push("old");
    };
    queue.add(old, "line 1").catch(() => {});
    queue.add(async () => stored.push("new"), "line 1").catch(() => {});
    expect(await queue.settled()).toBe(true);
    expect(stored).toEqual(["new"]);
  });

  it("refuses only the click that was waiting on a setting that failed", async () => {
    const queue = createSaveQueue();
    queue.add(() => Promise.reject(new Error("offline"))).catch(() => {});
    expect(await queue.settled()).toBe(false);
    // The switch shows the stored value again, so there is nothing to retry.
    expect(await queue.settled()).toBe(true);
  });
});

describe("the local engine", () => {
  it("tells every model which job it works for, so cancelling stops it", async () => {
    const seen: Record<string, unknown> = {};
    const clip = { audio: [tone(0.1)], sampleRate: RATE };
    const model = {
      loaded: false,
      describe: () => ({ sample_rate: RATE }),
      separate: async (_p: string, o: { progress: Report }) => {
        seen["separate"] = o.progress.handle;
        return [{ stemName: "vocals", audio: clip }];
      },
      transcribe: async (_p: string, o: { progress: Report }) => ((seen["transcribe"] = o.progress.handle), { text: "a", language: null }),
      align: async (_p: string, _t: string, _l: string, progress: Report) => ((seen["align"] = progress.handle), []),
      speak: async (_t: string, o: { progress: Report }) => ((seen["speak"] = o.progress.handle), clip),
    };
    const loads: unknown[] = [];
    const models = {
      get: () => model,
      load: async (_id: string, progress: Report) => void loads.push(progress.handle),
      unload: async () => null,
      touch: () => {},
    };
    class Engine extends LocalDubEngine {
      override async requirements() {
        return (["separator", "transcriber", "aligner", "voice"] as const).map((key) => ({
          key,
          name: key,
          model: null,
          install: { kind: "model" as const, id: key },
          ready: true,
        }));
      }
    }
    const engine = new Engine({ models } as never);
    const handle = { cancelled: false };
    const fractions: number[] = [];
    const report: Report = Object.assign((f: number) => void fractions.push(f), { handle });
    await engine.separate(clip, report);
    await engine.transcribe(clip, "en", report);
    await engine.align(clip, "a", "en", report);
    await engine.speak("a", "ref.wav", 1, report);
    expect(seen).toEqual({ separate: handle, transcribe: handle, align: handle, speak: handle });
    expect(loads).toEqual([handle, handle, handle]);
  });
});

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
  const create = async (more: object = {}) => {
    const body = { name: "Tour", file_name: "tour.mp4", mime: "video/mp4", duration_s: 6, languages: ["es"], ...more };
    const resp = await call("POST", "/api/dubs", body);
    expect(resp.statusCode).toBe(201);
    return resp.json() as DubView;
  };
  const view = async (id: string) => (await call("GET", `/api/dubs/${id}`)).json() as DubView;
  const inLanguage = (dub: DubView, code = "es") => dub.languages.find((l) => l.code === code)!;

  it("refuses long videos, other types and unknown ids", async () => {
    const body = { name: "a", file_name: "a.mp4", mime: "video/mp4", duration_s: 6, languages: ["es"] };
    expect((await call("POST", "/api/dubs", { ...body, duration_s: 1801 })).statusCode).toBe(422);
    expect((await call("POST", "/api/dubs", { ...body, mime: "video/webm" })).statusCode).toBe(422);
    expect((await call("POST", "/api/dubs", { ...body, languages: [] })).statusCode).toBe(422);
    expect((await call("POST", "/api/dubs", { ...body, languages: ["tlh"] })).statusCode).toBe(422);
    expect((await call("POST", "/api/dubs", { ...body, source_language: "hi" })).statusCode).toBe(422);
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
    expect(dub.source_language).toBe("en");
    expect(inLanguage(dub).lines.map((l) => l.text)).toEqual(["es: Write a little song.", "es: Pick a voice."]);
    expect(inLanguage(dub).mix_version).toBeNull();
    expect((await call("GET", `/api/dubs/${id}/languages/es/mix`)).statusCode).toBe(400);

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
    expect(engine.spoken[0]!.ref.endsWith("reference-s1.wav")).toBe(true);

    dub = await view(id);
    expect(inLanguage(dub).lines.every((l) => l.take && !l.take_stale && l.take.problem === null)).toBe(true);
    const mix = await call("GET", `/api/dubs/${id}/languages/es/mix`);
    expect(mix.statusCode).toBe(200);
    expect(dsp.frameCount(dsp.decodeWav(mix.rawPayload).audio) / RATE).toBeCloseTo(6);
    expect((await call("GET", `/api/dubs/${id}/languages/es/subtitles`)).body).toContain("es: Pick a voice.");

    // Change one line: only that one is spoken again.
    const first = dub.lines[0]!;
    const before = inLanguage(dub).mix_version;
    dub = (await call("PATCH", `/api/dubs/${id}/languages/es/lines/${first.id}`, { text: "Escribe otra." })).json();
    expect(linesToSpeak(inLanguage(dub)).map((l) => l.line_id)).toEqual([first.id]);
    engine.spoken = [];
    await settle(await call("POST", `/api/dubs/${id}/speak`));
    expect(engine.spoken.map((s) => s.text)).toEqual(["Escribe otra."]);
    dub = await view(id);
    expect(inLanguage(dub).mix_version).not.toBe(before);
    // The take it replaced is gone from the folder.
    const dir = dubs(app.soundbox).store.dir(id);
    expect(readdirSync(dir).filter((f) => f.startsWith("take-"))).toHaveLength(2);

    // Change the original: the translation is out of date until it is redone.
    dub = (await call("PATCH", `/api/dubs/${id}/lines/${first.id}`, { source: "Write two songs." })).json();
    expect(inLanguage(dub).lines[0]!.translation_stale).toBe(true);
    await settle(await call("POST", `/api/dubs/${id}/translate`));
    expect(inLanguage(await view(id)).lines[0]).toMatchObject({ text: "es: Write two songs.", translation_stale: false });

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
    expect(inLanguage(await view(id)).lines[0]!.take!.problem).toMatch(/garbled/);
  });

  const prepared = async (more: object = {}) => {
    const { id } = await create(more);
    await call("PUT", `/api/dubs/${id}/audio`, await wav(6), "audio/wav");
    await settle(await call("POST", `/api/dubs/${id}/prepare`));
    return id;
  };

  it("gives every model call its job", async () => {
    engine.handles = [];
    engine.garble.clear();
    const id = await prepared();
    await call("PATCH", `/api/dubs/${id}`, { consent: true });
    await settle(await call("POST", `/api/dubs/${id}/speak`));
    expect(engine.handles).toHaveLength(7);
    expect(engine.handles.every((h) => typeof (h as { cancelled?: unknown })?.cancelled === "boolean")).toBe(true);
  });

  it("keeps the sound a dub was made from", async () => {
    const { id } = await create();
    expect((await call("PUT", `/api/dubs/${id}/audio`, await wav(6), "audio/wav")).statusCode).toBe(200);
    expect((await call("PUT", `/api/dubs/${id}/audio`, await wav(6), "audio/wav")).statusCode).toBe(200);
    const started = await call("POST", `/api/dubs/${id}/prepare`);
    expect((await call("PUT", `/api/dubs/${id}/audio`, await wav(5), "audio/wav")).statusCode).toBe(409);
    await settle(started);
    expect((await call("PUT", `/api/dubs/${id}/audio`, await wav(5), "audio/wav")).statusCode).toBe(409);
    expect((await view(id)).duration_s).toBeCloseTo(6);
  });

  it("writes nothing back after a dub is deleted", async () => {
    const { id } = await create();
    await call("PUT", `/api/dubs/${id}/audio`, await wav(6), "audio/wav");
    const store = dubs(app.soundbox).store;
    engine.whileAligning = () => store.remove(id);
    const job = await settle(await call("POST", `/api/dubs/${id}/prepare`));
    engine.whileAligning = null;
    expect(job.status).toBe("cancelled");
    expect(existsSync(store.dir(id))).toBe(false);
  });

  it("keeps an edit made while the line was being translated", async () => {
    const id = await prepared();
    const store = dubs(app.soundbox).store;
    const [a, b] = (await view(id)).lines;
    for (const l of [a!, b!]) await call("PATCH", `/api/dubs/${id}/lines/${l.id}`, { source: `New ${l.source}` });
    engine.whileTranslating = () =>
      void store.update(id, (d) => {
        d.languages["es"]!.lines[d.lines[0]!.id]!.text = "La mía.";
        d.lines[1]!.source = "Newer.";
      });
    await settle(await call("POST", `/api/dubs/${id}/translate`));
    engine.whileTranslating = null;
    const dub = await view(id);
    expect(inLanguage(dub).lines[0]!.text).toBe("La mía.");
    expect(dub.lines[1]!.source).toBe("Newer.");
    expect(inLanguage(dub).lines[1]).toMatchObject({ text: "es: Pick a voice.", translation_stale: true });
  });

  it("makes several languages from one transcript, each with its own takes", async () => {
    engine.handles = [];
    engine.asked = [];
    engine.spoken = [];
    const id = await prepared({ languages: ["es", "ja", "he", "en"] });
    // Split, written down and timed once, whatever the number of languages.
    expect(engine.handles).toHaveLength(3);
    let dub = await view(id);
    expect(dub.languages.map((l) => l.code)).toEqual(["es", "ja", "he", "en"]);
    expect(inLanguage(dub, "ja").lines[0]!.text).toBe("ja: Write a little song.");
    // Already in the language that is spoken: nothing to translate.
    expect(inLanguage(dub, "en").lines[0]!.text).toBe("Write a little song.");

    await call("PATCH", `/api/dubs/${id}`, { consent: true });
    await settle(await call("POST", `/api/dubs/${id}/speak`, { languages: ["ja", "he"] }));
    dub = await view(id);
    expect(inLanguage(dub, "es").mix_version).toBeNull();
    expect(inLanguage(dub, "ja").mix_version).not.toBeNull();
    // Nothing here can listen to Hebrew, so it says so and doesn't pretend to pass.
    expect(inLanguage(dub, "he").lines[0]!.take).toMatchObject({ heard: null, problem: null });
    expect(engine.asked).toEqual([null, "Japanese", "Japanese"]);
    (engine as unknown as { last: string[] }).last = [];

    // A change in one language leaves the other's takes alone.
    const line = dub.lines[0]!.id;
    dub = (await call("PATCH", `/api/dubs/${id}/languages/ja/lines/${line}`, { text: "歌を書こう。" })).json();
    expect(inLanguage(dub, "ja").lines[0]!.take_stale).toBe(true);
    expect(inLanguage(dub, "he").lines[0]!.take_stale).toBe(false);

    // Taking a language away takes its files with it; adding one starts it empty.
    const dir = dubs(app.soundbox).store.dir(id);
    const takes = () => readdirSync(dir).filter((f) => f.startsWith("take-")).length;
    expect(takes()).toBe(4);
    dub = (await call("PATCH", `/api/dubs/${id}`, { languages: ["es", "he", "fr"] })).json();
    expect(takes()).toBe(2);
    expect(existsSync(join(dir, "mix-ja.wav"))).toBe(false);
    expect(inLanguage(dub, "fr").lines[0]).toMatchObject({ text: "", translation_stale: true });
    expect((await call("GET", `/api/dubs/${id}/languages/ja/mix`)).statusCode).toBe(404);
    expect((await call("GET", `/api/dubs/${id}/languages/constructor/mix`)).statusCode).toBe(404);
    engine.translated = 0;
    await settle(await call("POST", `/api/dubs/${id}/translate`));
    expect(engine.translated).toBe(2);
  });

  it("detects what is spoken, and says so when it can't dub from it", async () => {
    engine.detected = "Korean,English";
    expect((await view(await prepared())).source_language).toBe("ko");
    for (const [detected, problem] of [["Hindi", /Hindi/], [null, /Choose it/]] as const) {
      engine.detected = detected;
      const { id } = await create();
      await call("PUT", `/api/dubs/${id}/audio`, await wav(6), "audio/wav");
      const job = await settle(await call("POST", `/api/dubs/${id}/prepare`));
      expect(job.status).toBe("error");
      expect(job.error).toMatch(problem);
    }
    // What the user says wins.
    expect((await view(await prepared({ source_language: "fr" }))).source_language).toBe("fr");
    engine.detected = "English";
  });

  it("reads each speaker in their own voice, and redoes a line that changes hands", async () => {
    const id = await prepared();
    await call("PATCH", `/api/dubs/${id}`, { consent: true });
    let dub = (
      await call("PATCH", `/api/dubs/${id}`, { speakers: [{ id: "s1", name: "Ana", voice_id: null }, { name: "Ben", voice_id: null }] })
    ).json() as DubView;
    expect(dub.speakers.map((p) => p.id)).toEqual(["s1", "s2"]);
    const second = dub.lines[1]!.id;
    expect((await call("PATCH", `/api/dubs/${id}/lines/${second}`, { speaker: "s9" })).statusCode).toBe(400);
    await call("PATCH", `/api/dubs/${id}/lines/${second}`, { speaker: "s2" });
    engine.spoken = [];
    await settle(await call("POST", `/api/dubs/${id}/speak`));
    expect(engine.spoken.map((t) => t.ref.replace(/.*reference-/, ""))).toEqual(["s1.wav", "s2.wav"]);

    dub = (await call("PATCH", `/api/dubs/${id}/lines/${second}`, { speaker: "s1" })).json();
    // Ana's own voice is now copied from both lines, so the first is out of date too.
    expect(inLanguage(dub).lines.map((l) => l.take_stale)).toEqual([true, true]);
    // Ben goes, and the next speaker is not mistaken for him.
    await call("PATCH", `/api/dubs/${id}`, { speakers: [{ id: "s1", name: "Ana", voice_id: null }] });
    dub = (
      await call("PATCH", `/api/dubs/${id}`, { speakers: [{ id: "s1", name: "Ana", voice_id: null }, { name: "Cleo", voice_id: null }] })
    ).json();
    expect(dub.speakers[1]!.id).toBe("s3");
  });

  it("redoes a speaker's lines once somebody else's are out of the clip they are copied from", async () => {
    const id = await prepared();
    await call("PATCH", `/api/dubs/${id}`, { consent: true });
    await settle(await call("POST", `/api/dubs/${id}/speak`));
    let dub = (
      await call("PATCH", `/api/dubs/${id}`, { speakers: [{ id: "s1", name: "Ana", voice_id: null }, { name: "Ben", voice_id: null }] })
    ).json() as DubView;
    expect(inLanguage(dub).lines.map((l) => l.take_stale)).toEqual([false, false]);
    dub = (await call("PATCH", `/api/dubs/${id}/lines/${dub.lines[1]!.id}`, { speaker: "s2" })).json();
    expect(inLanguage(dub).lines.map((l) => l.take_stale)).toEqual([true, true]);
  });

  it("stops working on a language that is removed", async () => {
    const id = await prepared({ languages: ["es", "fr", "de"] });
    await call("PATCH", `/api/dubs/${id}`, { consent: true });
    engine.spoken = [];
    engine.whileSpeaking = () => void dubs(app.soundbox).setLanguages(id, ["es"]);
    const job = await settle(await call("POST", `/api/dubs/${id}/speak`));
    expect(job.status).toBe("done");
    expect(engine.spoken.map((t) => t.text)).toEqual(["es: Write a little song.", "es: Pick a voice."]);

    engine.translated = 0;
    await call("PATCH", `/api/dubs/${id}`, { languages: ["es", "fr", "de"] });
    engine.whileTranslating = engine.whileSpeaking;
    await settle(await call("POST", `/api/dubs/${id}/translate`));
    engine.whileTranslating = engine.whileSpeaking = null;
    expect(engine.translated).toBe(0);
  });

  it("translates the other languages when one line has no answer", async () => {
    engine.mute.add("fr");
    const id = await prepared({ languages: ["fr", "de"] });
    const dub = await view(id);
    expect(inLanguage(dub, "fr").lines.every((l) => l.translation_stale)).toBe(true);
    expect(inLanguage(dub, "de").lines.every((l) => l.text.startsWith("de: "))).toBe(true);
    const job = await settle(await call("POST", `/api/dubs/${id}/translate`));
    engine.mute.clear();
    expect(job.error).toMatch(/^2 lines couldn't be translated/);
  });

  it("opens a dub made by the first version", async () => {
    const id = await prepared();
    await call("PATCH", `/api/dubs/${id}`, { consent: true });
    await settle(await call("POST", `/api/dubs/${id}/speak`));
    const { store } = dubs(app.soundbox);
    const { version: _v, source_choice: _c, speakers: _s, speakers_made: _n, languages, lines, ...rest } = store.get(id)!;
    const old = {
      ...rest,
      source_language: "en",
      target_language: "es",
      voice_id: null,
      mixed: "x",
      lines: lines.map(({ speaker: _p, ...line }) => {
        const { text, translated_from, take } = languages["es"]!.lines[line.id]!;
        const { voice: _w, ...kept } = take!;
        return { ...line, target: text, translated_from, take: { ...kept, voice_id: null } };
      }),
    };
    writeFileSync(join(store.dir(id), "dub.json"), JSON.stringify(old));
    const dub = await view(id);
    expect(dub.source_language).toBe("en");
    expect(inLanguage(dub).lines.map((l) => [l.text, l.translation_stale, l.take_stale])).toEqual([
      ["es: Write a little song.", false, false],
      ["es: Pick a voice.", false, false],
    ]);
    expect((await call("GET", `/api/dubs/${id}/languages/es/mix`)).statusCode).toBe(200);
  });

  it("refuses a library voice that isn't there", async () => {
    const { id } = await create();
    expect((await call("PATCH", `/api/dubs/${id}`, { speakers: [{ id: "s1", name: "Ana", voice_id: "nope" }] })).statusCode).toBe(400);
    expect((await call("POST", `/api/dubs/${id}/speak`, { languages: ["ja"] })).body).toMatch(/no dub in that language/);
    // One deleted after it was chosen doesn't block the rest.
    dubs(app.soundbox).store.update(id, (d) => void (d.speakers[0]!.voice_id = "gone"));
    const kept = await call("PATCH", `/api/dubs/${id}`, { speakers: [{ id: "s1", name: "Bea", voice_id: "gone" }] });
    expect(kept.statusCode).toBe(200);
  });
});

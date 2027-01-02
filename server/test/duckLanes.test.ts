/**
 * Lowering a story's tracks under its speech: which tracks count as speech,
 * the export, and that the app's curve is the one the export applies.
 */

import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { FastifyInstance } from "fastify";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { blockPower, duckEnvelope, speechPower } from "../../app/src/lib/duck.js";
import type { StorySegment } from "../../app/src/lib/api.js";
import { buildApp } from "../src/app.js";
import { duckingEnvelope } from "../src/audio/duck.js";
import { Config } from "../src/config.js";
import type { MirliService } from "../src/service.js";

const RATE = 48_000;
const DUCK = { depth_db: 12, hold_ms: 400, threshold_db: -45 };

let app: FastifyInstance;
let svc: MirliService;
let dataDir: string;

beforeAll(async () => {
  dataDir = await mkdtemp(join(tmpdir(), "mirli-duck-"));
  app = buildApp(new Config(dataDir), { serveUi: false });
  await app.ready();
  svc = (app as unknown as { soundbox: MirliService }).soundbox;
});
afterAll(async () => {
  await app.close();
  await rm(dataDir, { recursive: true, force: true });
});

const tone = (seconds: number, level: number, hz = 220) =>
  Float32Array.from({ length: Math.round(seconds * RATE) }, (_, i) => level * Math.sin((2 * Math.PI * hz * i) / RATE));
const rms = (x: Float32Array, from: number, to: number) => {
  const part = x.subarray(Math.round(from * RATE), Math.round(to * RATE));
  return Math.sqrt(part.reduce((sum, v) => sum + v * v, 0) / part.length);
};

/** Ten seconds of "music" on track 1 and a line from 4 s to 6 s on track 0. */
function scene(text = "Hello there") {
  const story = svc.createStory("Duck", null, "script").id;
  const music = svc.importSound([tone(10, 0.2)], RATE, { name: "Music", source: "import", normalize: false });
  // Silent apart from a DC-free whisper of level: loud enough to be heard as
  // speech, at a frequency the music doesn't have.
  const line = svc.importSound([tone(2, 0.05, 3000)], RATE, { name: "Line", source: "import", normalize: false });
  svc.createSegment(story, { sound_id: line.id, track_index: 0, start_s: 4, text, kind: "line" });
  svc.createSegment(story, { sound_id: music.id, track_index: 1, start_s: 0, text: "", kind: "line" });
  return story;
}
/** How far the music is down while the line plays, in dB. */
function drop(story: string): number {
  const [left] = svc.mixStory(story)!.audio;
  // The line's own power comes off: the two tones don't correlate.
  const under = Math.sqrt(rms(left!, 4.5, 5.5) ** 2 - rms(tone(1, 0.05, 3000), 0, 1) ** 2);
  return 20 * Math.log10(under / rms(left!, 1, 2));
}

describe("lowering a track under speech", () => {
  it("turns it down while a line is heard, and back up after", async () => {
    const story = scene();
    expect(drop(story)).toBeCloseTo(0, 1);
    const res = await app.inject({
      method: "PATCH", url: `/api/stories/${story}/tracks/1`, payload: { duck: {} },
    });
    expect(res.json().duck).toEqual(DUCK);
    expect(drop(story)).toBeCloseTo(-12, 1);
    const [left] = svc.mixStory(story)!.audio;
    expect(rms(left!, 8, 9) / rms(left!, 1, 2)).toBeCloseTo(1, 2);
  });

  it("goes by what is set, then by the clips", () => {
    const story = scene("");
    svc.updateTrack(story, 1, { duck: DUCK });
    expect(drop(story)).toBeCloseTo(0, 1);
    svc.updateTrack(story, 0, { speech: true });
    expect(drop(story)).toBeCloseTo(-12, 1);
    const spoken = scene("Hello");
    svc.updateTrack(spoken, 1, { duck: DUCK });
    svc.updateTrack(spoken, 0, { speech: false });
    expect(drop(spoken)).toBeCloseTo(0, 1);
  });

  it("is not lowered under a muted track", () => {
    const story = scene();
    svc.updateTrack(story, 1, { duck: DUCK });
    svc.updateTrack(story, 0, { muted: true });
    const [left] = svc.mixStory(story)!.audio;
    expect(rms(left!, 4.5, 5.5) / rms(left!, 1, 2)).toBeCloseTo(1, 2);
  });

  it("counts a track as speech by all its clips, muted ones too, as the app does", () => {
    const story = scene("");
    svc.updateTrack(story, 1, { duck: DUCK });
    svc.createSegment(story, { track_index: 0, start_s: 8, text: "Said later", kind: "line", muted: true });
    expect(drop(story)).toBeCloseTo(-12, 1);
  });

  it("is measured before the speech's own devices", () => {
    const story = scene();
    svc.updateTrack(story, 1, { duck: DUCK });
    const before = svc.mixStory(story)!.audio[0]!;
    svc.updateTrack(story, 0, {
      devices: [{ id: "echo", kind: "delay", bypassed: false, params: { delayTime: 0.9, feedback: 0.8, wet: 0.9 } }],
    });
    const after = svc.mixStory(story)!.audio[0]!;
    // Back up a second and a half after the line, though its echoes go on.
    const music = (x: Float32Array) => {
      let re = 0, im = 0;
      for (let i = 7.5 * RATE; i < 8.5 * RATE; i++) {
        re += x[i]! * Math.cos((2 * Math.PI * 220 * i) / RATE);
        im += x[i]! * Math.sin((2 * Math.PI * 220 * i) / RATE);
      }
      return Math.hypot(re, im);
    };
    expect(music(after) / music(before)).toBeCloseTo(1, 1);
  });

  it("counts a video's own sound as speech, also on a track from before that was set", () => {
    const story = scene("");
    svc.updateTrack(story, 1, { duck: DUCK });
    const [clip] = svc.listSegments(story).filter((s) => s.track_index === 0);
    svc.updateSegment(clip!.id, { speaker: "Original sound" });
    expect(drop(story)).toBeCloseTo(-12, 1);
  });

  it("is left to the book in an audiobook chapter", async () => {
    const story = scene();
    const book = svc.db.audiobooks.createBook({ title: "Book" });
    svc.db.audiobooks.createChapter(book.id, story, { title: "One" });
    expect((await app.inject(`/api/stories/${story}`)).json().is_chapter).toBe(true);
    const set = (payload: object) => app.inject({ method: "PATCH", url: `/api/stories/${story}/tracks/1`, payload });
    expect((await set({ duck: {} })).statusCode).toBe(400);
    expect((await set({ duck: null, gain_db: -3 })).statusCode).toBe(200);
  });

  it("moves with its lane, and refuses settings out of range", async () => {
    const story = scene();
    svc.updateTrack(story, 1, { duck: DUCK });
    svc.insertTrack(story, 0, { name: "New" });
    expect(svc.listTracks(story).find((t) => t.duck)?.track_index).toBe(2);
    const res = await app.inject({
      method: "PATCH", url: `/api/stories/${story}/tracks/1`, payload: { duck: { depth_db: 900 } },
    });
    expect(res.statusCode).toBe(422);
  });
});

describe("the app's curve", () => {
  it("keeps time at rates where a block isn't a whole number of samples", () => {
    for (const rate of [22_050, 11_025]) {
      const seconds = 300;
      const line = new Float32Array(rate * seconds);
      for (let i = rate * 290; i < rate * 292; i++) line[i] = 0.3 * Math.sin(i * 0.3);
      const power = blockPower({
        length: line.length, sampleRate: rate, numberOfChannels: 1, getChannelData: () => line,
      } as unknown as AudioBuffer);
      const clip = { id: "a", track_index: 0, start_s: 0, duration_s: seconds, gain_db: 0, text: "x" } as StorySegment;
      const begins = (env: Float32Array, block: number) => env.findIndex((g) => g < -0.01) * block;
      const ours = begins(duckEnvelope(speechPower([clip], () => power, () => 1, seconds), DUCK), 0.01);
      const theirs = begins(duckingEnvelope([line], rate, line.length, DUCK), Math.round(rate * 0.01) / rate);
      expect(Math.abs(ours - theirs)).toBeLessThan(0.03);
    }
  });

  it("is the one the export applies", () => {
    const words: [number, number, number][] = [[0.1, 0.9, 0.3], [1.2, 2, 0.1], [3.4, 3.6, 0.5], [6, 6.3, 0.002], [7, 7.5, 0.2]];
    const line = new Float32Array(RATE * 8);
    for (const [from, to, level] of words) line.set(tone(to - from, level), Math.round(from * RATE));
    const power = blockPower({
      length: line.length, sampleRate: RATE, numberOfChannels: 1, getChannelData: () => line,
    } as unknown as AudioBuffer);
    for (const duck of [DUCK, { depth_db: 20, hold_ms: 1500, threshold_db: -30 }, { ...DUCK, hold_ms: 0 }]) {
      // The clip starts a second in, two seconds of it cut off the front.
      const clip = {
        id: "a", track_index: 0, start_s: 1, trim_start_s: 2, duration_s: 6, gain_db: -6, text: "x",
      } as StorySegment;
      const ours = duckEnvelope(speechPower([clip], () => power, () => 1, 10), duck);
      const key = new Float32Array(RATE * 10);
      key.set(line.subarray(2 * RATE).map((v) => v * 10 ** (-6 / 20)), RATE);
      const theirs = duckingEnvelope([key], RATE, RATE * 10, duck);
      expect(ours.length).toBe(theirs.length);
      expect(Math.max(...ours.map((g, i) => Math.abs(g - theirs[i]!)))).toBeLessThan(0.01);
    }
  });
});

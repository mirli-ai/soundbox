/** Timing speech in pieces the aligner has the memory for. The models are fakes. */

import { describe, expect, it } from "vitest";

import { frameCount, readWav } from "../src/audio/dsp.js";
import { LocalDubEngine, type Report } from "../src/dub/engine.js";
import { alignable } from "../src/dub/pieces.js";

// What the aligner takes, so nothing is resampled.
const RATE = 16_000;
const tone = (seconds: number) => Float32Array.from({ length: Math.round(seconds * RATE) }, (_, i) => 0.3 * Math.sin(i / 6));

describe("pieces for the aligner", () => {
  it("are never too long for it, leave nothing out, and end where it is quiet", () => {
    const sound = tone(70);
    sound.fill(0, 17 * RATE, 18 * RATE);
    const pieces = alignable([sound], RATE);
    expect(pieces[0]!.end_s).toBeGreaterThan(17);
    expect(pieces[0]!.end_s).toBeLessThan(18);
    expect(pieces.at(-1)!.end_s).toBe(70);
    pieces.forEach((p, i) => {
      expect(p.start_s).toBe(i ? pieces[i - 1]!.end_s : 0);
      expect(p.end_s - p.start_s).toBeGreaterThanOrEqual(3);
      expect(p.end_s - p.start_s).toBeLessThanOrEqual(20);
    });
    expect(alignable([tone(20)], RATE)).toEqual([{ start_s: 0, end_s: 20 }]);
    expect(alignable([tone(20.5)], RATE)).toHaveLength(2);
  });

  it("are timed on their own words, and put back where they were", async () => {
    const heard: number[] = [];
    const timed: [string, number][] = [];
    const length = async (path: string) => {
      const { audio, sampleRate } = readWav(path);
      return frameCount(audio) / sampleRate;
    };
    const model = {
      loaded: false,
      describe: () => ({ sample_rate: RATE }),
      transcribe: async (path: string) => {
        heard.push(await length(path));
        return { text: `piece${heard.length}`, language: null };
      },
      align: async (path: string, text: string) => {
        timed.push([text, await length(path)]);
        return [{ word: text, start_s: 1, end_s: 2 }];
      },
    };
    const models = { get: () => model, load: async () => {}, unload: async () => null, touch: () => {} };
    class Engine extends LocalDubEngine {
      override async requirements() {
        return (["transcriber", "aligner"] as const).map((key) => ({ key, name: key, model: null, install: { kind: "model" as const, id: key }, ready: true }));
      }
    }
    const engine = new Engine({ models } as never);
    const report: Report = Object.assign(() => {}, { handle: undefined });
    const sound = tone(45);
    const spans = alignable([sound], RATE);
    const words = await engine.align({ audio: [sound], sampleRate: RATE }, "All of it.", "en", report);
    expect(words.map((w) => w.word)).toEqual(spans.map((_, i) => `piece${i + 1}`));
    words.forEach((w, i) => expect(w.start_s).toBeCloseTo(spans[i]!.start_s + 1));
    expect(Math.max(...heard, ...timed.map(([, s]) => s))).toBeLessThanOrEqual(20.01);

    // A short one is heard once, before: its text is used as it is.
    heard.length = timed.length = 0;
    await engine.align({ audio: [tone(10)], sampleRate: RATE }, "All of it.", "en", report);
    expect(heard).toEqual([]);
    expect(timed.map(([text]) => text)).toEqual(["All of it."]);
  });
});

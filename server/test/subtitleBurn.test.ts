/**
 * The pure parts of `app/src/lib/subtitle-burn.ts`: where rows go, how ones
 * that are too long are broken, and which cue a frame gets. Drawing and
 * encoding need a browser.
 */

import { describe, expect, it } from "vitest";

import type { SubtitleStyle } from "../../app/src/lib/dub-api.js";
import { burnBitrate, contrasting, cueAt, frameTimes, layoutCue } from "../../app/src/lib/subtitle-burn.js";

const style: SubtitleStyle = { size: "medium", position: "bottom", color: "#ffffff", background: "outline", font: "sans" };
/** Every character half as wide as it is high; Chinese and Japanese ones square. */
const measure = (text: string) => ({
  width: [...text].reduce((n, c) => n + (c > "\u2e80" ? 1 : 0.5), 0),
  ascent: 0.8,
  descent: 0.2,
});
const en = { code: "en" };
const ja = { code: "ja" };
const lay = (w: number, h: number, text: string, more: Partial<SubtitleStyle> = {}, language = en, m = measure) =>
  layoutCue(w, h, text, { ...style, ...more }, language, m)!;
const texts = (l: ReturnType<typeof lay>) => l.rows.map((r) => r.text);
const TWO = "I never said that she took the money, only\nthat the money was gone when I came back.";

describe("laying out a cue", () => {
  it("keeps the rows it was given when they fit", () => {
    const l = lay(1920, 1080, TWO);
    expect(texts(l)).toEqual(TWO.split("\n"));
    // 7% of the height a row, and the last one ends at the safe area.
    expect(l.size * 1.2).toBeCloseTo(75.6);
    expect(l.rows[1]!.bottom).toBeCloseTo(1080 * 0.95);
    expect(l.rows[0]!.bottom).toBeCloseTo(l.rows[1]!.top);
    expect(lay(1920, 1080, TWO, { position: "top" }).rows[0]!.top).toBeCloseTo(54);
  });

  it("stays inside every shape of picture, at every size", () => {
    const long = [TWO, "Donaudampfschifffahrtsgesellschaftskapitaensmuetzenabzeichen".repeat(3), "a\nb\nc\nd\ne\nf\ng\nh"];
    for (const [w, h] of [[1920, 1080], [1080, 1920], [1080, 1080], [640, 480], [2560, 1080], [320, 50], [50, 320]] as const) {
      for (const size of ["small", "medium", "large"] as const) {
        for (const background of ["box", "outline", "none"] as const) {
          for (const position of ["top", "bottom"] as const) {
            for (const text of long) {
              const { rows } = lay(w, h, text, { size, background, position });
              expect(rows[0]!.top).toBeGreaterThanOrEqual(h * 0.05 - 0.01);
              expect(rows.at(-1)!.bottom).toBeLessThanOrEqual(h * 0.95 + 0.01);
              for (const r of rows) expect(r.width).toBeLessThanOrEqual(w * 0.9 + 0.01);
            }
          }
        }
      }
    }
  });

  it("breaks long rows again in a tall picture, and loses no words", () => {
    const l = lay(1080, 1920, TWO);
    expect(l.rows).toHaveLength(3);
    expect(texts(l).join(" ")).toBe(TWO.replace("\n", " "));
    expect(l.size * 1.2).toBeGreaterThan(0.9 * 0.07 * 1080);
  });

  it("keeps two speakers on their own rows", () => {
    const talk = "- I never said that she took the money, did I?\n- No.";
    expect(texts(lay(1080, 1920, talk))).toEqual(talk.split("\n"));
  });

  it("breaks Japanese between words, never before a full stop", () => {
    const text = "私は彼女がお金を盗んだとは言っていません。\nただお金がなくなっていたと言っただけです。";
    const l = lay(720, 1280, text, {}, ja);
    expect(l.rows.length).toBeGreaterThan(2);
    expect(texts(l).join("")).toBe(text.replace("\n", ""));
    for (const row of texts(l)) expect(row).not.toMatch(/^[。、っ]/);
  });

  it("gives scripts with tall marks taller rows, so they don't touch", () => {
    const stacked = (t: string) => ({ ...measure(t), ascent: 1.1, descent: 0.7 });
    const [a, b] = lay(1920, 1080, "a\nb", {}, en, stacked).rows;
    const size = lay(1920, 1080, "a\nb", {}, en, stacked).size;
    expect(a!.y + 0.7 * size).toBeLessThan(b!.y - 1.1 * size);
  });

  it("has nothing to draw for an empty cue", () => {
    expect(layoutCue(1920, 1080, " \n ", style, en, measure)).toBeNull();
  });
});

describe("timing", () => {
  const cues = [
    { start_s: 1, end_s: 2, text: "one" },
    { start_s: 2, end_s: 9, text: "two" },
    { start_s: 4, end_s: 5, text: "over it" },
  ];

  it("finds the cue at a time", () => {
    const at = (s: number) => cueAt(cues, s)?.text ?? null;
    expect([0.99, 1, 1.999, 2, 4, 5, 9].map(at)).toEqual([null, "one", "one", "two", "over it", "two", null]);
  });

  it("shows a frame once, and a long one again where the subtitle changes", () => {
    expect(frameTimes(0.98, 1.02, cues)).toEqual([0.98]);
    expect(frameTimes(0, 10, cues)).toEqual([0, 1, 2, 4, 5, 9]);
    expect(frameTimes(5, 8, cues)).toEqual([5]);
    expect(frameTimes(1, 2, cues)).toEqual([1]);
    expect(frameTimes(3, 3, cues)).toEqual([3]);
  });
});

it("outlines in whichever of black and white stands out", () => {
  expect(["#ffffff", "#ffff00", "#00FF00", "#000000", "#1a1aff", "bad"].map(contrasting)).toEqual([
    "#000000", "#000000", "#000000", "#ffffff", "#ffffff", "#000000",
  ]);
});

it("takes its bitrate from the source, within reason", () => {
  const rate = (codec: "avc" | "hevc", bitrate: number) => burnBitrate({ codec, bitrate, fps: 30 }, 1920, 1080);
  expect(rate("avc", 6e6)).toBe(7.5e6);
  expect(rate("hevc", 4e6)).toBe(7.6e6);
  expect(rate("avc", 1e5)).toBe(1_866_240);
  expect(rate("avc", 200e6)).toBe(15_552_000);
});

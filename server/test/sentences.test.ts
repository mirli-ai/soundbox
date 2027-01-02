import { describe, expect, it } from "vitest";

import { SentenceBuffer } from "../src/audio/sentences.js";

/** Feed text a few characters at a time, as a language model writes it. */
function spoken(text: string, step = 3, max?: number): string[] {
  const buffer = new SentenceBuffer(max);
  const out: string[] = [];
  for (let i = 0; i < text.length; i += step) out.push(...buffer.push(text.slice(i, i + step)));
  const rest = buffer.flush();
  if (rest) out.push(rest);
  return out;
}

describe("SentenceBuffer", () => {
  it.each([1, 3, 500])("splits the same whatever the pieces (%i characters)", (step) => {
    expect(spoken('Sure. I found 3.5 of them! "Really?" he said.\nNext line', step)).toEqual([
      "Sure.",
      "I found 3.5 of them!",
      '"Really?"',
      "he said.",
      "Next line",
    ]);
  });

  it("gives a sentence only once the next character shows it ended", () => {
    const buffer = new SentenceBuffer();
    expect(buffer.push("It is 3.")).toEqual([]);
    expect(buffer.push("5 metres. ")).toEqual(["It is 3.5 metres."]);
    expect(buffer.pending).toBe(0);
  });

  it("keeps abbreviations, initials and list markers whole", () => {
    expect(spoken("Dr. Smith met J. R. Jones. 1. Wash up. 2. Dry.")).toEqual([
      "Dr. Smith met J. R. Jones.",
      "1. Wash up.",
      "2. Dry.",
    ]);
  });

  it("splits Chinese and Japanese with no spaces", () => {
    expect(spoken("你好。今天好吗？「はい。」そう")).toEqual(["你好。", "今天好吗？", "「はい。」", "そう"]);
  });

  it("splits Hindi, Arabic and Urdu", () => {
    expect(spoken("नमस्ते। आप कैसे हैं? ठीक।")).toEqual(["नमस्ते।", "आप कैसे हैं?", "ठीक।"]);
    expect(spoken("كيف حالك؟ أنا بخير.")).toEqual(["كيف حالك؟", "أنا بخير."]);
    expect(spoken("یہ ٹھیک ہے۔ شکریہ۔")).toEqual(["یہ ٹھیک ہے۔", "شکریہ۔"]);
  });

  it.each([1, 7, 500])("does not cut a number at its comma (%i characters at a time)", (step) => {
    for (let pad = 30; pad <= 50; pad++) {
      const text = `${"a".repeat(pad - 1)} 1,000,000 people`;
      expect(spoken(text, step, 50).join(" ")).toBe(text);
    }
  });

  it("says nothing for text with no letters or digits", () => {
    expect(spoken("... \n — ")).toEqual([]);
    expect(spoken("... well. ")).toEqual(["... well."]);
  });

  it("cuts an endless sentence, at a clause or a space when there is one", () => {
    const words = spoken("word ".repeat(100), 7, 60);
    expect(words.every((w) => w.length <= 60 && /^(word ?)+$/.test(w))).toBe(true);
    expect(words.join(" ").split(" ")).toHaveLength(100);
    expect(spoken("x".repeat(150), 150, 60).map((s) => s.length)).toEqual([60, 60, 30]);
    expect(spoken("😀a".repeat(40), 120, 50).join("")).toBe("😀a".repeat(40));
  });

  it("stays fast on hostile text", () => {
    const started = Date.now();
    for (const text of [".".repeat(200_000), '"'.repeat(200_000), ".)".repeat(100_000), "\n".repeat(200_000)]) {
      const buffer = new SentenceBuffer();
      buffer.push(text);
      buffer.flush();
    }
    expect(Date.now() - started).toBeLessThan(2000);
  });

  it("gives the same sentences however the text is cut up", () => {
    const text =
      'Dr. Smith said "Wait... what?" Then he left.\n\n\n1. First thing. 2.5 more! 好的。是吗？ ... and so on. ' +
      `${"word, ".repeat(250)}end.`;
    const whole = new SentenceBuffer();
    const wanted = [...whole.push(text), whole.flush()];
    for (const size of [1, 3, 17]) {
      const buffer = new SentenceBuffer();
      const out: (string | null)[] = [];
      for (let i = 0; i < text.length; i += size) out.push(...buffer.push(text.slice(i, i + size)), ...buffer.push(""));
      expect([...out, buffer.flush()]).toEqual(wanted);
    }
  });

  it("does not read held text again for each piece", () => {
    const buffer = new SentenceBuffer();
    buffer.push("\n".repeat(598));
    const started = performance.now();
    for (let i = 0; i < 20_000; i++) buffer.push(i % 2 ? " " : ".");
    expect(performance.now() - started).toBeLessThan(1500);
  });
});

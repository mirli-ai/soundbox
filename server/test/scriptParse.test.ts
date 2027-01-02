/** Pasted text to script lines: `app/src/lib/script-parse.ts`. */
import { describe, expect, it } from "vitest";
import { autoCast, splitIntoLines } from "../../app/src/lib/script-parse.js";

const cast = (text: string, max?: number) => autoCast(text, max).lines.map((l) => [l.speaker, l.text]);

describe("English scripts", () => {
  it("reads cues, directions and brackets", () => {
    expect(
      cast("MARA: You said the door would be open.\nTHEO (quietly): I said it might be.\n(pause)\n[Mara] Give me the key, then."),
    ).toEqual([
      ["Mara", "You said the door would be open."],
      ["Theo", "I said it might be."],
      ["Mara", "Give me the key, then."],
    ]);
  });

  it("casts quotes by who said them", () => {
    expect(cast('"Did you hear that?" asked Theo. Then he left! "Go," said Mara. Mara said, "Wait here."')).toEqual([
      ["Theo", "Did you hear that?"],
      [null, "Then he left!"],
      ["Mara", "Go,"],
      ["Mara", "Wait here."],
    ]);
  });

  it("keeps the space a line break stands for, and splits at chapters", () => {
    expect(splitIntoLines("Chapter 1\nIt was cold.\nVery cold.\n\nChapter 2\nIt was warm.", "chapter")).toEqual([
      "Chapter 1",
      "It was cold. Very cold.",
      "Chapter 2",
      "It was warm.",
    ]);
  });

  it("keeps the spaces around curly quotes", () => {
    expect(splitIntoLines("“Go.” “Stay.” He paused… “Now?”", "paragraph")).toEqual(["“Go.” “Stay.” He paused… “Now?”"]);
  });

  it("cuts a long line at a clause, and leaves a long word whole", () => {
    expect(splitIntoLines("The lamps went out, and nobody spoke at all.", "sentence", 30)).toEqual([
      "The lamps went out,",
      "and nobody spoke at all.",
    ]);
    expect(splitIntoLines("a".repeat(50), "sentence", 30)).toEqual(["a".repeat(50)]);
  });
});

describe("Chinese scripts", () => {
  it("splits at 。！？ with no space after them", () => {
    expect(splitIntoLines("今天下雨了。我没带伞！你呢？", "sentence")).toEqual(["今天下雨了。", "我没带伞！", "你呢？"]);
  });

  it("keeps a quote with who said it, an ellipsis in its sentence, and a decimal whole", () => {
    expect(splitIntoLines("“你听到了吗？”小明问。我……不知道。版本是3.14。", "sentence")).toEqual([
      "“你听到了吗？”小明问。",
      "我……不知道。",
      "版本是3.14。",
    ]);
  });

  it("joins wrapped lines without a space", () => {
    expect(splitIntoLines("他看了看\n窗外。", "paragraph")).toEqual(["他看了看窗外。"]);
  });

  it("holds every line to the limit, and loses nothing", () => {
    const text = "雨下了一整夜。街上没有人，只有路灯还亮着！你听见了吗？".repeat(20);
    for (const source of [text, "雨".repeat(600)]) {
      const lines = splitIntoLines(source, "paragraph", 280);
      expect(Math.max(...lines.map((l) => l.length))).toBeLessThanOrEqual(280);
      expect(lines.join("")).toBe(source);
    }
    expect(cast(`小红：${text}`, 280).every(([who, line]) => who === "小红" && line!.length <= 280)).toBe(true);
  });

  it("reads names before a full-width or ASCII colon", () => {
    expect(cast("小红：你好。\n小明（低声）：你来了！\n（停顿）\n服务员A: 请坐。\n【旁白】门开了。\nMARA：你好。")).toEqual([
      ["小红", "你好。"],
      ["小明", "你来了！"],
      ["服务员A", "请坐。"],
      ["旁白", "门开了。"],
      ["Mara", "你好。"],
    ]);
  });

  it("does not take a time, a pronoun or a whole clause for a name", () => {
    expect(cast("下午3:30见面。\n小红说：“我走了。”\n他说：“再见。”\n她站在门口想了很久才开口：算了。")).toEqual([
      [null, "下午3:30见面。"],
      ["小红", "我走了。"],
      [null, "他说：“再见。”"],
      [null, "她站在门口想了很久才开口：算了。"],
    ]);
  });

  it("splits at chapter headings", () => {
    expect(splitIntoLines("第一章 雨夜\n下雨了。\n很冷。\n第二章\n天晴了。", "chapter")).toEqual([
      "第一章 雨夜",
      "下雨了。很冷。",
      "第二章",
      "天晴了。",
    ]);
  });
});

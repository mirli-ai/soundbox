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

  it("joins wrapped lines without a space, and keeps titles and lists apart", () => {
    const wrapped = "街上没有人，只有路灯还亮着，他看了看\n窗外，雨下了一整夜，还没有停下来的意\n思。";
    expect(splitIntoLines(wrapped, "paragraph")).toEqual([wrapped.replace(/\n/g, "")]);
    expect(splitIntoLines("苹果\n香蕉\n西瓜", "paragraph")).toEqual(["苹果 香蕉 西瓜"]);
    expect(splitIntoLines("雨夜\n街上没有人，只有路灯还亮着。", "sentence")).toEqual(["雨夜 街上没有人，只有路灯还亮着。"]);
    expect(splitIntoLines("苹果 香蕉", "paragraph")).toEqual(["苹果 香蕉"]);
  });

  it("cuts near the middle, and never inside a time or a number", () => {
    const early = `我用 ${"雨".repeat(60)}`;
    expect(splitIntoLines(early, "paragraph", 40)[0]!.length).toBeGreaterThan(20);
    expect(splitIntoLines(`${"雨".repeat(20)}10：30${"雨".repeat(20)}`, "paragraph", 30).some((l) => l.includes("10：30"))).toBe(true);
    expect(splitIntoLines(`${"雨".repeat(20)}１０：３０${"雨".repeat(20)}`, "paragraph", 30).some((l) => l.includes("１０：３０"))).toBe(true);
  });

  it("keeps an ellipsis a line opens with", () => {
    expect(splitIntoLines("……你走吧。我不送了。", "sentence")).toEqual(["……你走吧。", "我不送了。"]);
  });

  it("parts two speakers' quotes", () => {
    expect(splitIntoLines("他问：“你去吗？”我说：“去。”", "sentence")).toEqual(["他问：“你去吗？”", "我说：“去。”"]);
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

  it("keeps a whole line as narration when what is before the colon is not clearly a name", () => {
    for (const line of [
      "他接着说：“快。”",
      "他对我说：“快。”",
      "他笑了笑说：“快。”",
      "然后他说：“快。”",
      "小明对小红说：“快。”",
      "小明又说：“快。”",
      "原因很简单：太贵了。",
      "答案只有一个：钱。",
      "他想了想：算了。",
      "门上写着：请勿入内。",
      "注意：小心。",
      "请看：这里。",
      "理由如下：太贵。",
      "温馨提示：带伞。",
      "小明忙道：“快。”",
      "小明忙说：“快。”",
      "大家齐声道：“快。”",
      "小明道：“快。”",
      "彼は言った：行こう。",
      "【第一章】",
      "【第一章】雨夜",
    ]) {
      expect(cast(line)).toEqual([[null, line]]);
    }
  });

  it("leaves the verb out of the name", () => {
    expect(cast("小红轻声道：“快。”\n妈妈叫道：“快。”\n老王低声道：“快。”\n小明皱眉道：“快。”\n老王冷笑道：“快。”\n小明点头说：“快。”\n小明柔声道：“快。”\n小明问：“快？”")).toEqual([
      ["小红", "快。"],
      ["妈妈", "快。"],
      ["老王", "快。"],
      ["小明", "快。"],
      ["老王", "快。"],
      ["小明", "快。"],
      ["小明", "快。"],
      ["小明", "快？"],
    ]);
  });

  it("knows names that look like words", () => {
    for (const name of ["李想", "李有才", "向阳", "圆圆", "欧阳修", "服务员", "出租车司机", "さくら", "田中", "叶问", "小道", "王明道", "王大喊", "我妈", "张三的妈妈", "阿尔伯特·爱因斯坦", "マリー・キュリー"]) {
      expect(cast(`${name}：好。`)).toEqual([[name, "好。"]]);
    }
    expect(cast("叶问：“好。”")).toEqual([["叶问", "“好。”"]]);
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

describe("performance tags", () => {
  it("is not a speaker or a direction", () => {
    expect(cast("[whisper] Hello.\nMARA\n[sigh] Fine.\n[pause 2s]\n\n[Mara] Go.\n[door slams]\n[pause 1.5s]")).toEqual([
      [null, "[whisper] Hello."],
      ["Mara", "[sigh] Fine."],
      ["Mara", "[pause 2s]"],
      ["Mara", "Go."],
      [null, "[pause 1.5s]"],
    ]);
  });

  it("leaves the speaker behind it, and no direction", () => {
    expect(cast("[laugh] MARA: I know.\n[pause] 小红：好。\n[laugh] [Theo] Hi.\n[laugh] [door opens]\n[sigh] (quietly) Hello [laugh]")).toEqual([
      ["Mara", "[laugh] I know."],
      ["小红", "[pause] 好。"],
      ["Theo", "[laugh] Hi."],
      [null, "[laugh]"],
      [null, "[sigh] (quietly) Hello [laugh]"],
    ]);
  });

  it("keeps the words and every tag of a line that opens with a direction", () => {
    expect(cast("(quietly) Hello [laugh]\n(beat) [pause 2s] (beat) [laugh]\n[laugh] [door opens] [sigh]\n(quietly) (beat)")).toEqual([
      [null, "(quietly) Hello [laugh]"],
      [null, "[pause 2s] [laugh]"],
      [null, "[laugh] [sigh]"],
    ]);
    expect(cast("[door opens] Hello [laugh]")[0]![1]).toBe("Hello [laugh]");
    expect(cast("【Sigh】：你好。")).toEqual([["Sigh", "你好。"]]);
  });

  it("is not in the way of a quote", () => {
    for (const line of ["小红道：[pause]“走。”", "王明道：[sigh]“走。”"]) expect(cast(line)).toEqual([[null, line]]);
  });

  it("can have Chinese brackets", () => {
    expect(cast("【laugh】你好。\n【pause 2s】\n小红：【sigh】好。\n【旁白】门开了。")).toEqual([
      [null, "[laugh]你好。"],
      [null, "[pause 2s]"],
      ["小红", "[sigh]好。"],
      ["旁白", "门开了。"],
    ]);
    expect(splitIntoLines("你好【pause 1s】小红。", "sentence")).toEqual(["你好[pause 1s]小红。"]);
  });

  it("is never cut", () => {
    expect(splitIntoLines("Wait [pause 1.5s] here. Go.", "sentence")).toEqual(["Wait [pause 1.5s] here.", "Go."]);
    for (let max = 5; max < 40; max++) {
      const lines = splitIntoLines("He waited by the door [pause 2s] and went in [laugh] again", "paragraph", max);
      expect(lines.filter((l) => l.includes("[pause 2s]"))).toHaveLength(1);
      expect(lines.join(" ")).toBe("He waited by the door [pause 2s] and went in [laugh] again");
    }
    expect(splitIntoLines("雨下了一整夜[pause 2s]街上没有人".repeat(4), "paragraph", 15).join("").match(/\[pause 2s\]/g)).toHaveLength(4);
  });
});

it("takes a very long script", () => {
  expect(splitIntoLines("雨下了一整夜。\n".repeat(200_000), "paragraph").length).toBeGreaterThan(1000);
});

import { describe, expect, it } from "vitest";

import { ALIGN_MAX_S, alignLanguage, timeWords, timeWritten, writtenWords } from "../src/speech/words.js";

/** Words said one after another, each `each` seconds long. */
const said = (text: string, each = 1, from = 0) =>
  text.split(" ").map((word, i) => ({ word, start_s: from + i * each, end_s: from + (i + 1) * each }));
const short = (words: { word: string; start_s: number; end_s: number }[] | null) => (words ?? []).map((w) => `${w.word} ${w.start_s}-${w.end_s}`);

describe("the words of a text", () => {
  it.each([
    ["“Hello,” she said — twice.", ["“Hello,”", "she", "said —", "twice."]],
    ["Well. [pause 1s] [laugh] Fine.", ["Well.", "Fine."]],
    ["Tom & Jo paid 50 %.", ["Tom", "&", "Jo", "paid", "50", "%."]],
    ["今天，我有 3 apples。", ["今", "天，", "我", "有", "3", "apples。"]],
    ["— Yes.", ["— Yes."]],
    ["- Yes.", ["- Yes."]],
    ["👍 Ok", ["👍 Ok"]],
    ["「今天」", ["「今", "天」"]],
    ["...", []],
  ])("%s", (text, words) => expect(writtenWords(text)).toEqual(words));
});

describe("times on the words as written", () => {
  it("gives a number the time of all its words", () => {
    expect(short(timeWritten("It cost $5 at 3:30.", [said("It cost five dollars at three thirty")]))).toEqual([
      "It 0-1", "cost 1-2", "$5 2-4", "at 4-5", "3:30. 5-7",
    ]);
  });

  it("leaves nothing that was said without a word", () => {
    expect(short(timeWritten("It cost $5 million today.", [said("It cost five million dollars today")]))).toEqual([
      "It 0-1", "cost 1-2", "$5 2-3", "million 3-5", "today. 5-6",
    ]);
    expect(short(timeWritten("Yes.", [said("um yes")]))).toEqual(["Yes. 0-2"]);
    expect(short(timeWritten("$5 million", [said("five million dollars")]))).toEqual(["$5 0-1", "million 1-3"]);
  });

  it("gives a respelled name its own time", () => {
    expect(short(timeWritten("Ask Siobhan now.", [said("Ask shiVAWN now")]))).toEqual(["Ask 0-1", "Siobhan 1-2", "now. 2-3"]);
  });

  it("shares the time of a run that differs by length", () => {
    expect(short(timeWritten("a PR or two b", [said("a pull request b", 2)]))).toEqual([
      "a 0-2", "PR 2-3.143", "or 3.143-4.286", "two 4.286-6", "b 6-8",
    ]);
  });

  it("keeps two reworded words apart when a pause is between them", () => {
    const words = timeWritten("at 3:30. [pause 1s] [laugh] Siobhan left", [said("at three thirty"), said("shivawn left", 1, 8)]);
    expect(short(words)).toEqual(["at 0-1", "3:30. 1-3", "Siobhan 8-9", "left 9-10"]);
  });

  it("matches kana a character at a time", () => {
    const times = [{ word: "東", start_s: 0, end_s: 1 }, { word: "ですね", start_s: 1, end_s: 4 }];
    expect(short(timeWritten("東ですね。", [times]))).toEqual(["東 0-1", "で 1-2", "す 2-3", "ね。 3-4"]);
  });

  it("never goes back in time, and keeps a word nothing was said for", () => {
    const words = timeWritten("one two three", [[
      { word: "one", start_s: 2, end_s: 3 }, { word: "three", start_s: 1, end_s: 4 },
    ]]);
    expect(short(words)).toEqual(["one 2-3", "two 3-3", "three 3-4"]);
  });

  it("gives up quickly on a text too long to compare", () => {
    const began = performance.now();
    expect(timeWritten("a ".repeat(6000), [said("b ".repeat(5999).trim())])).toBeNull();
    expect(performance.now() - began).toBeLessThan(2000);
  });

  it("is exact on a long line in many stretches, reworded at both ends", () => {
    const each = 600;
    const at = Array.from({ length: 10 }, (_, k) => k * (each * 0.1 + 5));
    const text = at.map((_, k) => `${k ? "" : "5"}${"字".repeat(each - 1)}${k === 9 ? "9" : ""}`);
    const spoken = text.map((t, k) => [...t.replace("5", "五").replace("9", "九")].map((word, i) => (
      { word, start_s: at[k]! + i * 0.1, end_s: at[k]! + (i + 1) * 0.1 })));
    const words = timeWritten(text.join(" [pause 5s] "), spoken)!;
    for (const k of at.keys()) expect(words.some((w) => Math.abs(w.start_s - at[k]!) < 0.11)).toBe(true);
    expect(words.every((w) => at.some((s) => w.start_s >= s - 0.001 && w.end_s <= s + each * 0.1 + 0.001))).toBe(true);
  });
});

describe("timing a read", () => {
  const parts = [{ text: "One two.", start_s: 0.5, end_s: 2 }, { text: "[laugh] Three.", start_s: 5, end_s: 6 }];

  it("aligns each part by itself, and keeps words out of the pause", async () => {
    const asked: string[] = [];
    const words = await timeWords("One two. [pause 3s] [laugh] Three.", parts, async (_, text) => {
      asked.push(text);
      return said(text.replace(/\./g, ""), 1);
    });
    expect(asked).toEqual(["One two.", "Three."]);
    expect(short(words!)).toEqual(["One 0.5-1.5", "two. 1.5-2", "Three. 5-6"]);
  });

  it("has no times when a part failed or is too long", async () => {
    expect(await timeWords("One two. Three.", parts, async () => null)).toBeNull();
    const long = [{ text: "One", start_s: 0, end_s: ALIGN_MAX_S + 1 }];
    expect(await timeWords("One", long, async (_, text) => said(text))).toBeNull();
  });
});

it("knows the aligner's languages by name, code and region", () => {
  expect(["en", "en-GB", "English", "zh_CN", "yue", "nl", "auto", "", null, "deu", "nld"].map(alignLanguage)).toEqual([
    "English", "English", "English", "Chinese", "Cantonese", null, null, null, null, "German", null,
  ]);
});

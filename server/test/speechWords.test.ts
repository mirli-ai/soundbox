import { describe, expect, it } from "vitest";

import { ALIGN_MAX_S, alignLanguage, timeWords, timeWritten, writtenWords } from "../src/speech/words.js";

/** Words said one after another, each `each` seconds long. */
const said = (text: string, each = 1, from = 0) =>
  text.split(" ").map((word, i) => ({ word, start_s: from + i * each, end_s: from + (i + 1) * each }));
const short = (words: { word: string; start_s: number; end_s: number }[]) => words.map((w) => `${w.word} ${w.start_s}-${w.end_s}`);

describe("the words of a text", () => {
  it.each([
    ["“Hello,” she said — twice.", ["“Hello,”", "she", "said —", "twice."]],
    ["Well. [pause 1s] [laugh] Fine.", ["Well.", "Fine."]],
    ["Tom & Jo paid 50 %.", ["Tom", "&", "Jo", "paid", "50", "%."]],
    ["今天，我有 3 apples。", ["今", "天，", "我", "有", "3", "apples。"]],
    ["— Yes.", ["—Yes."]],
    ["...", []],
  ])("%s", (text, words) => expect(writtenWords(text)).toEqual(words));
});

describe("times on the words as written", () => {
  it("gives a number the time of all its words", () => {
    expect(short(timeWritten("It cost $5 at 3:30.", [said("It cost five dollars at three thirty")]))).toEqual([
      "It 0-1", "cost 1-2", "$5 2-4", "at 4-5", "3:30. 5-7",
    ]);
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

  it("is quick on a long text with nothing in common", () => {
    const began = performance.now();
    const words = timeWritten("a ".repeat(6000), [said("b ".repeat(5999).trim())]);
    expect(words).toHaveLength(6000);
    expect(performance.now() - began).toBeLessThan(2000);
  });
});

describe("timing a read", () => {
  const parts = [{ text: "One two.", start_s: 0.5, end_s: 2 }, { text: "[laugh] Three.", start_s: 5, end_s: 6, after_pause: true }];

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
  expect(["en", "en-GB", "English", "zh_CN", "yue", "nl", "auto", "", null].map(alignLanguage)).toEqual([
    "English", "English", "English", "Chinese", "Cantonese", null, null, null, null,
  ]);
});

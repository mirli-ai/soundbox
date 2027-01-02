import { describe, expect, it } from "vitest";

import { speakPlan, streamPlan } from "../src/speech/perform.js";
import {
  hasWords, leftOut, MAX_TOTAL_PAUSE_S, parseTags, pauseSeconds, planSpeech, stripTags, TagCarry,
} from "../src/speech/tags.js";

/** A family with no tags of its own. */
const PLAIN = "kokoro_tts";

describe("reading tags", () => {
  it.each([
    ["[pause]", 0.5],
    ["[PAUSE 2]", 2],
    ["[pause 1.5s]", 1.5],
    ["[pause: 300ms]", 0.3],
    ["[short pause]", 0.25],
    ["[long pause]", 1],
    ["[pause 99999s]", 10],
    ['<break time="500ms"/>', 0.5],
    ["<break time='2s' />", 2],
    ['<break strength="strong"/>', 0.75],
    ["<break/>", 0.5],
  ])("%s is %s s of silence", (tag, seconds) => {
    expect(parseTags(tag)).toEqual([{ kind: "pause", seconds }]);
  });

  it.each([
    ["[laughs]", "laugh"],
    ["[ Laughter ]", "laugh"],
    ["<laugh>", "laugh"],
    ["<sigh/>", "sigh"],
    ["[clears throat]", "clear throat"],
    ["[whispering]", "whisper"],
    ["[/whisper]", "normal"],
    ["</whisper>", "normal"],
  ])("%s is %s", (raw, tag) => {
    expect(parseTags(raw)).toEqual([{ kind: "tag", tag, raw }]);
  });

  it.each([
    "See [note 3] and [sic].",
    "[Kokoro](/kˈOkəɹO/) says hello.",
    "[happy](/hˈæpi/) days",
    "He paused. (pause) Then a laugh.",
    "Press <enter> now.",
    "a < b > c",
    "[constructor] [toString] [__proto__]",
    "[laugh 3]",
    "[]",
  ])("leaves %s as it is", (text) => {
    expect(planSpeech(text, PLAIN)).toEqual({ pieces: [{ text }], left_out: [] });
    expect(stripTags(text)).toBe(text);
  });
});

describe("taking tags out", () => {
  it.each([
    ["It worked. [laugh] You should see.", "It worked. You should see."],
    ["It worked [laugh].", "It worked."],
    ["It worked. [laugh].", "It worked."],
    ["[sigh] Fine.", "Fine."],
    ["[sigh], fine.", "fine."],
    ["Well [sigh], fine.", "Well, fine."],
    ["One[pause]two", "One two"],
    ["Stop. [pause 1s]", "Stop."],
  ])("%s", (text, words) => {
    expect(stripTags(text)).toBe(words);
  });

  it("never leaves a tag in what a model without tags is given", () => {
    const plan = planSpeech("[whisper] Come in. [laughs] <sigh> Sit [angry] down!", PLAIN);
    expect(plan.pieces).toEqual([{ text: "Come in. Sit down!" }]);
    expect(plan.left_out).toEqual(["whisper", "laugh", "sigh", "angry"]);
  });

  it("says so when nothing is left to read", () => {
    expect(hasWords(planSpeech("[laugh]", PLAIN))).toBe(false);
    expect(hasWords(planSpeech("[pause 2s]", PLAIN))).toBe(false);
  });
});

describe("pauses", () => {
  it("split the line on any model", () => {
    expect(planSpeech("Ready? [pause 1s] Go.", PLAIN).pieces).toEqual([{ text: "Ready?" }, { pause_s: 1 }, { text: "Go." }]);
  });

  it("are kept at both ends", () => {
    expect(planSpeech("[pause 1s] Go. [pause 2s]", PLAIN).pieces).toEqual([{ pause_s: 1 }, { text: "Go." }, { pause_s: 2 }]);
  });

  it("cannot ask for more than a minute in one line", () => {
    const text = "a [pause 10s] ".repeat(20);
    expect(pauseSeconds(text)).toBe(MAX_TOTAL_PAUSE_S);
    const silence = planSpeech(text, PLAIN).pieces.reduce((s, p) => s + ("pause_s" in p ? p.pause_s : 0), 0);
    expect(silence).toBe(MAX_TOTAL_PAUSE_S);
  });

  it("cannot split a line into endless runs of the model", () => {
    expect(() => planSpeech("a [pause] ".repeat(60), PLAIN)).toThrow(/splits into 60 parts/);
  });
});

describe("models with tags of their own", () => {
  it("are sent their documented spellings as typed", () => {
    expect(planSpeech("Well [laughter] yes.", "omnivoice").pieces).toEqual([{ text: "Well [laughter] yes." }]);
    expect(leftOut("Well [laughter] [whisper] yes.", "omnivoice")).toEqual(["whisper"]);
  });

  it("a custom endpoint gets every tag, and its pauses from Mirli", () => {
    expect(planSpeech("Well [laugh] yes. [pause] No.", "endpoint").pieces).toEqual([
      { text: "Well [laugh] yes." }, { pause_s: 0.5 }, { text: "No." },
    ]);
  });
});

it("stays quick on hostile text", () => {
  const started = Date.now();
  for (const s of ["[", "<", "[pause ", "<break ", "[a ", "[ ", "<break time=", "[laugh", "[pause 1"]) {
    parseTags(s.repeat(20_000 / s.length));
    stripTags(`${s.repeat(20_000 / s.length)}]`);
  }
  expect(Date.now() - started).toBeLessThan(1_500);
});

describe("sentence by sentence", () => {
  it("carries a style on, and a pause to the next words", () => {
    const tags = new TagCarry();
    expect(tags.next("[whisper] Come in.")).toBe("[whisper] Come in.");
    expect(tags.next("Sit.")).toBe("[whisper] Sit.");
    expect(tags.next("[pause 2s]")).toBeNull();
    expect(tags.next("Now.")).toBe("[pause 2s] [whisper] Now.");
    expect(tags.next("[normal] Done.")).toBe("[whisper] [normal] Done.");
    expect(tags.next("Bye.")).toBe("Bye.");
  });
});

/** A model that "speaks" a tenth of a second of tone for each word. */
function fake() {
  const said: string[] = [];
  const rate = 1000;
  const tone = (text: string) => [Float32Array.from({ length: text.split(" ").length * 100 }, (_, i) => (i % 2 ? 0.5 : -0.5))];
  const model = {
    speak: async (text: string) => {
      said.push(text);
      return { audio: tone(text), sampleRate: rate };
    },
    async *speakStream(text: string) {
      said.push(text);
      yield { kind: "audio" as const, audio: tone(text), sampleRate: rate };
      yield { kind: "done" as const, ttftMs: 5 };
    },
  };
  return { said, model: model as unknown as Parameters<typeof streamPlan>[0] };
}

const quiet = (a: Float32Array) => a.filter((v) => v === 0).length;

describe("reading a plan", () => {
  it("puts exactly the asked silence between the words", async () => {
    const { model, said } = fake();
    const { audio } = await speakPlan(model, planSpeech("One two. [pause 1s] Three. [pause 2s]", PLAIN), {});
    expect(said).toEqual(["One two.", "Three."]);
    expect(quiet(audio[0]!)).toBe(3000);
    expect(audio[0]!.length).toBe(3300);
  });

  it("hands a line with no tags to the model untouched", async () => {
    const { model, said } = fake();
    await speakPlan(model, planSpeech("  One [sic] two.  ", PLAIN), {});
    expect(said).toEqual(["  One [sic] two.  "]);
  });

  it("streams the same, with one end", async () => {
    const { model } = fake();
    let silent = 0;
    const ends: unknown[] = [];
    for await (const c of streamPlan(model, planSpeech("[pause 1s] One. [pause 1s] Two.", PLAIN), { signal: new AbortController().signal })) {
      if (c.kind === "audio") silent += quiet(c.audio[0]!);
      else ends.push(c);
    }
    expect(silent).toBe(2000);
    expect(ends).toEqual([{ kind: "done", ttftMs: 5 }]);
  });
});

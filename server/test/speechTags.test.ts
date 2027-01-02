import { describe, expect, it } from "vitest";

import { speakPlan, streamPlan } from "../src/speech/perform.js";
import { analyseRender } from "../src/audio/qa.js";
import { SentenceBuffer } from "../src/audio/sentences.js";
import { dialogueParts } from "../src/audiobook/dialogue-parts.js";
import { limitLength, splitLongParagraph, splitSentences } from "../src/audiobook/import/text.js";
import { CancelledJob, ModelError } from "../src/errors.js";
import {
  hasWords, leftOut, MAX_TOTAL_PAUSE_S, parseTags, pauseSeconds, planSpeech, SOUND_TAGS, stripTags, TagCarry, tagsFor,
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
    ["[pause .5s]", 0.5],
    ["[pause 1,5s]", 1.5],
    ["[pause 500msec]", 0.5],
    ["[pause 0.1 minute]", 6],
    ["[pause 1.5555s]", 1.5555],
    ["[pause 100000ms]", 10],
    ["[pause for effect]", 0.5],
    ["[pause1s]", 1],
    ["[pause - 1s]", 1],
    ["[pause 2 sec.]", 2],
    ["[pause 1h]", 10],
    ["[pause -5s]", 0],
    ["[silence 2s]", 2],
    ['<break time="1 s"/>', 1],
    ['<break time="1.5000s"/>', 1.5],
  ])("%s is %s s of silence", (tag, seconds) => {
    expect(parseTags(tag)).toEqual([{ kind: "pause", seconds, raw: tag }]);
  });

  it.each([
    ["[laughs]", "laugh"],
    ["[ Laughter ]", "laugh"],
    ["[clears throat]", "clear throat"],
    ["[whispers]", "whisper"],
    ["[/whisper]", "whisper"],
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
    "I was [happy] to see him. The [sad] truth, on a [normal] day.",
    "A [surprise] party for the [excited] kids.",
    "[Silence] fell. [silence, 1984]",
    "Press <pause> to stop, or <break> to leave.",
    "[Laugh]ing, he [sigh]ed.",
    "<sad> face, List<normal>, <em>hi</em>",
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
    const plan = planSpeech("[whisper] Come in. [laughs] [sigh] Sit down! [/whisper]", PLAIN);
    expect(plan.pieces).toEqual([{ text: "Come in. Sit down!" }]);
    expect(plan.left_out).toEqual(["whisper", "laugh", "sigh"]);
  });

  it("says so when nothing is left to read", () => {
    expect(hasWords(planSpeech("[laugh]", PLAIN))).toBe(false);
    expect(hasWords(planSpeech("[pause 2s]", PLAIN))).toBe(false);
    expect(planSpeech("[laugh]", PLAIN).pieces).toEqual([]);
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
  it.each([
    ["maya1", "Well <chuckle> that was <angry> not fair. <giggle> <excited> Yes! <sarcastic> Sure."],
    ["cosyvoice3", "He said <laughter>no way</laughter> to me. [breath] [cough]"],
    ["supertonic", "Right. <laugh> <breath> <sigh> Fine."],
    ["dots_tts", "One. <pause/> <emo>Two</emo>."],
    ["higgs_audio_tts", "<|sfx:laughter|>Haha, yes."],
    ["breeze_tts", "Well (laugh) yes (sigh)."],
    ["chatterbox_turbo", "Stay [whispering] here [angry]."],
    ["fish_audio", `[excited] One. [pause] [short pause] [whisper] Two. ${"[sigh] a ".repeat(50)}`],
  ])("%s gets its tags as they were typed", (family, text) => {
    expect(planSpeech(text, family)).toEqual({ pieces: [{ text }], left_out: [] });
    expect(new TagCarry().next(text, family)).toBe(text);
    expect(leftOut(text, family)).toEqual([]);
  });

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
  it("carries a pause to the next words, and hands over one at the end", () => {
    const tags = new TagCarry();
    expect(tags.next("Sit.", PLAIN)).toBe("Sit.");
    expect(tags.next("[pause 2s]", PLAIN)).toBeNull();
    expect(tags.next("Now.", PLAIN)).toBe("[pause 2s] Now.");
    expect(tags.end()).toBeNull();
    expect(tags.next("[pause 12s]", PLAIN)).toBeNull();
    expect(tags.next("[pause 3s]", PLAIN)).toBeNull();
    expect(tags.end()).toBe("[pause 10s] [pause 3s]");
    expect(tags.end()).toBeNull();
  });
});

/** A model that "speaks" a tenth of a second of tone for each word. */
function fake() {
  const said: string[] = [];
  const seeds: (number | null | undefined)[] = [];
  const rate = 1000;
  const tone = (text: string) => [Float32Array.from({ length: text.split(" ").length * 100 }, (_, i) => (i % 2 ? 0.5 : -0.5))];
  const model = {
    describe: () => ({ sample_rate: 500, channels: 2 }),
    speak: async (text: string, options: { seed?: number | null } = {}) => {
      said.push(text);
      seeds.push(options.seed);
      return { audio: tone(text), sampleRate: rate };
    },
    async *speakStream(text: string) {
      said.push(text);
      yield { kind: "audio" as const, audio: tone(text), sampleRate: rate };
      yield { kind: "done" as const, ttftMs: 5 };
    },
  };
  return { said, seeds, model: model as unknown as Parameters<typeof streamPlan>[0] };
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

  it("is silence when the line is only pauses, and never runs the model", async () => {
    const { model, said } = fake();
    const plan = planSpeech("[pause 1s] [pause 1s]", PLAIN);
    const spoken = await speakPlan(model, plan, {});
    expect([spoken.audio.length, spoken.audio[0]!.length, spoken.paused_s]).toEqual([2, 1000, 2]);
    const chunks = [];
    for await (const c of streamPlan(model, plan, { signal: new AbortController().signal })) chunks.push(c.kind);
    expect(chunks).toEqual(["audio", "done"]);
    expect(said).toEqual([]);
    expect(analyseRender(spoken.audio, spoken.audio, 500, 2).reasons.join()).not.toMatch(/silen/);
  });

  it("gives every part of a line one seed, and a whole line what was asked", async () => {
    const { model, seeds } = fake();
    await speakPlan(model, planSpeech("One. [pause] Two. [pause] Three.", PLAIN), { seed: null });
    expect(seeds[0]).toEqual(expect.any(Number));
    expect(new Set(seeds).size).toBe(1);
    await speakPlan(model, planSpeech("One. [pause] Two.", PLAIN), { seed: 7 });
    await speakPlan(model, planSpeech("One.", PLAIN), { seed: null });
    expect(seeds.slice(3)).toEqual([7, 7, null]);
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

describe("text that is cut up", () => {
  const long = "word ".repeat(40);

  it("keeps a tag whole in every splitter", () => {
    const text = `${long}[pause 1.5s] and [clears throat] then <break time="1.5s"/> on. ${long}[pause: 2s] ${long}`;
    for (const pieces of [splitSentences(text), splitLongParagraph(text, 100), limitLength(text, 60)]) {
      for (const tag of ["[pause 1.5s]", "[clears throat]", '<break time="1.5s"/>', "[pause: 2s]"]) {
        expect(pieces.filter((p) => p.includes(tag))).toHaveLength(1);
      }
      expect(pieces.join(" ").replace(/\s+/g, " ")).toBe(text.replace(/\s+/g, " ").trim());
    }
    const buffer = new SentenceBuffer(210);
    const out = [...buffer.push(`${long}a b [clears throat] ${long}`), buffer.flush()];
    expect(out.filter((p) => p?.includes("[clears throat]"))).toHaveLength(1);
  });

  it("holds any pause between sentences as one that can be read", () => {
    const tags = new TagCarry();
    expect(tags.next('<break time="100ms"/> <break time="200ms"/>', PLAIN)).toBeNull();
    expect(tags.next("[pause 1.5ms]", PLAIN)).toBeNull();
    const text = tags.next("Now then.", PLAIN)!;
    expect(stripTags(text)).toBe("Now then.");
    expect(pauseSeconds(text)).toBeCloseTo(0.302, 3);
    for (let i = 0; i < 50; i++) expect(tags.next("[pause 10s]", PLAIN)).toBeNull();
    const capped = tags.next("Go.", PLAIN)!;
    expect(stripTags(capped)).toBe("Go.");
    expect(pauseSeconds(capped)).toBe(MAX_TOTAL_PAUSE_S);
  });

  it("holds a pause past a tag the model cannot do", () => {
    const tags = new TagCarry();
    expect(tags.next("[pause 2s] [laugh]", PLAIN)).toBeNull();
    expect(tags.next("Yes.", PLAIN)).toBe("[pause 2s] Yes.");
  });

});

describe("dialogue in a paragraph", () => {
  const parts = (text: string) => dialogueParts(text)?.map((p) => `${p.quote ? "Q" : "N"} ${p.text}`);

  it("does not take the quotes in a break as speech", () => {
    expect(parts('"Stop <break time="1s"/> now," he said, turning to the door.')).toEqual([
      'Q Stop <break time="1s"/> now,', "N he said, turning to the door.",
    ]);
  });

  it("keeps a tag with the words it was written for", () => {
    expect(parts('[whisper] "Come in," she said.')).toEqual(["Q [whisper] Come in,"]);
    expect(parts('"Hello," she said. [pause 2s]')).toEqual(["Q Hello, [pause 2s]"]);
    expect(parts('"One," she said. [pause 1s] "Two."')?.join(" ")).toContain("[pause 1s]");
  });
});

it("gives Chatterbox Turbo its own spelling of each sound", () => {
  const turbo = "chatterbox_turbo";
  expect(tagsFor(turbo)).toEqual([...SOUND_TAGS]);
  expect(planSpeech("It worked. [laughs] [whisper] You [clears throat], [sighs] see.[coughs]there", turbo)).toEqual({
    pieces: [{ text: "It worked. [laugh] You [clear throat], [sigh] see. [cough] there" }],
    left_out: ["whisper"],
  });
  expect(planSpeech("[laugh]", turbo).pieces).toEqual([{ text: "[laugh]" }]);
});

it.each(["[silence in the court]", "[pause for applause, 2024 speech]", "[silence falls over the town]", "[pause button]", "[pause, 3 men enter]"])(
  "leaves %s as writing", (text) => {
    expect(stripTags(`So ${text} it was.`)).toBe(`So ${text} it was.`);
    expect(planSpeech(text, PLAIN).pieces).toEqual([{ text }]);
  });

it("refuses too many parts as a request that cannot be met, on a stream too", () => {
  expect(() => new TagCarry().next(`${"a [pause] ".repeat(41)}end.`, PLAIN)).toThrow(ModelError);
});

it("leaves the label of a link alone", () => {
  expect(stripTags("[Laugh](https://example.com/x) here.")).toBe("[Laugh](https://example.com/x) here.");
});

it("leaves no stray comma behind a tag", () => {
  expect(planSpeech("[sigh], fine.", PLAIN).pieces).toEqual([{ text: "fine." }]);
});

describe("checking a read in parts", () => {
  it("finds a silent part, which would pass for a pause", async () => {
    const { model } = fake();
    const speak = model.speak.bind(model);
    model.speak = async (text, options) => (text.startsWith("Three")
      ? { audio: [new Float32Array(400)], sampleRate: 1000 }
      : speak(text, options));
    const spoken = await speakPlan(model, planSpeech("One two. [pause] Three four.", PLAIN), {} as never);
    expect(spoken.faults).toEqual(["silent"]);
    expect(spoken.paused_s).toBe(0.5);
  });

  it("does not hold a pause that was asked for against the file", () => {
    const rate = 8000;
    const audio = [Float32Array.from({ length: rate * 60 }, (_, i) => (i < rate * 0.5 ? 0.2 * Math.sin(i / 5) : 0))];
    const verdict = (paused?: number) => analyseRender(audio, audio, rate, paused).reasons.join();
    expect(verdict()).toMatch(/silent|silence/);
    expect(verdict(59.5)).not.toMatch(/silent|silence/);
  });

  it("a cancelled stream is not a finished one", async () => {
    const { model } = fake();
    const stop = new AbortController();
    const read = async () => {
      for await (const _ of streamPlan(model, planSpeech("One. [pause 1s] Two.", PLAIN), { signal: stop.signal } as never)) stop.abort();
    };
    await expect(read()).rejects.toBeInstanceOf(CancelledJob);
  });
});

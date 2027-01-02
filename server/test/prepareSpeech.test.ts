/**
 * The one step every read goes through before a model gets its text. The model
 * is a spy, so each test sees exactly what would have been spoken.
 */
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { FastifyInstance } from "fastify";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { buildApp } from "../src/app.js";
import { Config } from "../src/config.js";
import { isEnglish, prepareSpeech, spokenLanguage } from "../src/speech/prepare.js";

const prepare = (text: string, more: Partial<Parameters<typeof prepareSpeech>[1]> = {}) =>
  prepareSpeech(text, { family: "voxcpm2", readNumbers: "auto", ...more });

describe("prepareSpeech", () => {
  it("writes numbers out on auto, and on, and not when off", () => {
    expect(prepare("I have 3 cats.")).toBe("I have three cats.");
    expect(prepare("I have 3 cats.", { readNumbers: "on" })).toBe("I have three cats.");
    expect(prepare("I have 3 cats.", { readNumbers: "off" })).toBe("I have 3 cats.");
  });

  it("on auto, leaves a model that reads numbers itself to do so", () => {
    for (const family of ["index_tts2", "fireredtts3", "xtts_v2", "endpoint"]) {
      expect(prepare("I have 3 cats.", { family })).toBe("I have 3 cats.");
      expect(prepare("I have 3 cats.", { family, readNumbers: "on" })).toBe("I have three cats.");
    }
  });

  it.each([
    "Ich habe 3 Katzen und einen Hund.",
    "J'ai 3 chats et 2 chiens.",
    "Tengo 3 gatos y 2 perros.",
    "我有3只猫。",
    "У меня 3 кошки.",
    "Mañana 5",
    "Chapitre 5",
    "Kapitel 3",
    "Hoofdstuk 4",
    "Capítulo 12",
  ])("leaves another language alone, even on: %s", (text) => {
    expect(prepare(text, { readNumbers: "on" })).toBe(text);
  });

  it.each(["I have 3 cats.", "A 5 a.m. start", "Los Angeles has 4 million people.", "Café opens at 5", "We met 3 people.", "I was in a van in 1984."])(
    "takes short English for English: %s",
    (text) => expect(prepare(text)).not.toMatch(/\d/),
  );

  it.each(["No 5 do.", "5", "$20"])("reads what could be any language when the voice is English: %s", (text) => {
    expect(prepare(text)).toBe(text);
    expect(prepare(text, { voiceLanguage: "en" })).not.toMatch(/\d/);
  });

  it.each(["Merci beaucoup, 3 fois", "5 minutos", "Kocham 5 kotów", "Bravo, 7 volte"])("puts no English in text that may not be: %s", (text) => {
    expect(prepare(text)).toBe(text);
  });

  it.each(["Tengo 3 gatos", "Mam 3 koty", "We gaan om 3 uur", "To kosztuje 20 zł", "Jag har 3 katter"])("puts no English in it for an English voice either: %s", (text) => {
    expect(prepare(text)).toBe(text);
    expect(prepare(text, { voiceLanguage: "en" })).toBe(text);
    expect(prepare(text, { textLanguage: "en" })).toBe(text);
  });

  it("believes a voice over a line that is only marked English", () => {
    expect(prepare("Mam 5 kotów", { textLanguage: "en", voiceLanguage: "pl" })).toBe("Mam 5 kotów");
    expect(prepare("Tengo 5 años", { textLanguage: "en" })).toBe("Tengo 5 años");
    expect(prepare("Page 5", { textLanguage: "en" })).toBe("Page five");
  });

  it("decides the language by the request, then the text, then the voice", () => {
    expect(isEnglish("Room 5", { language: "de" })).toBe(false);
    expect(isEnglish("Ich habe 3 Katzen und einen Hund.", { language: "en-GB" })).toBe(true);
    expect(isEnglish("Ich habe 3 Katzen und einen Hund.", { voiceLanguage: "en" })).toBe(false);
    expect(isEnglish("Room 5", { voiceLanguage: "de" })).toBe(false);
    expect(isEnglish("Room 5", { language: "auto" })).toBe(true);
    expect(isEnglish("Ha 2 figli.", { voiceLanguage: "it" })).toBe(false);
    expect(isEnglish("Ha 2 figli.", { textLanguage: "it", voiceLanguage: "en" })).toBe(false);
    expect(isEnglish("Ich habe 3 Katzen und einen Hund.", { textLanguage: "en" })).toBe(false);
    expect(isEnglish("Room 5", { language: "english" })).toBe(true);
  });

  it("puts the day first for a voice or language that does", () => {
    expect(prepare("On 3/4/2025", { voiceLanguage: "en" })).toMatch(/March fourth/);
    expect(prepare("On 3/4/2025", { voiceLanguage: "en", voiceAccent: "British" })).toMatch(/the third of April/);
    expect(prepare("On 3/4/2025", { language: "en-GB" })).toMatch(/the third of April/);
  });
});

describe("every read goes through it", () => {
  const MODEL = "audiocpp-voxcpm2";
  const clip = () => ({
    audio: [Float32Array.from({ length: 16_000 }, (_, i) => 0.3 * Math.sin((2 * Math.PI * 220 * i) / 16_000))],
    sampleRate: 16_000,
  });
  let app: FastifyInstance;
  let dir: string;
  const spoken = () => vi.mocked(app.soundbox.models.get(MODEL).speak).mock.calls.map((c) => c[0]);

  beforeAll(async () => {
    dir = await mkdtemp(join(tmpdir(), "mirli-prepare-speech-"));
    app = buildApp(new Config(dir), { serveUi: false });
    await app.ready();
    await app.soundbox.models.setAudiocppEnabled([MODEL]);
    vi.spyOn(app.soundbox.models, "load").mockResolvedValue({} as never);
    const model = app.soundbox.models.get(MODEL);
    vi.spyOn(model, "speak").mockImplementation(async () => clip());
    model.speakStream = vi.fn(async function* () {
      yield { kind: "audio" as const, ...clip() };
    }) as never;
  });
  beforeEach(async () => {
    vi.clearAllMocks();
    await app.inject({ method: "PATCH", url: "/api/settings", payload: { read_numbers: "auto" } });
  });
  afterAll(async () => {
    await app.close();
    await rm(dir, { recursive: true, force: true });
  });

  const speak = async (body: Record<string, unknown>) => {
    const res = await app.inject({ method: "POST", url: "/api/speak", payload: { model: MODEL, ...body } });
    expect(res.statusCode, res.body).toBe(202);
    const id = res.json().job_id as string;
    await vi.waitFor(() => expect(app.soundbox.jobs.get(id)?.status).toBe("done"), 15_000);
    return app.soundbox.getSound((app.soundbox.jobs.get(id)!.result!.sounds as string[])[0]!)!;
  };

  it("a script, whose library sound keeps the text as written", async () => {
    const sound = await speak({ lines: [{ text: "Room 5." }, { text: "It is $20." }] });
    expect(spoken()).toEqual(["Room five.", "It is twenty dollars."]);
    expect(sound.prompt).toContain("It is $20.");
  });

  it("follows the setting, and a request that says otherwise", async () => {
    const res = await app.inject({ method: "PATCH", url: "/api/settings", payload: { read_numbers: "off" } });
    expect(res.json().read_numbers).toBe("off");
    await speak({ lines: [{ text: "Room 5." }] });
    await speak({ lines: [{ text: "Room 5." }], read_numbers: "on" });
    expect(spoken()).toEqual(["Room 5.", "Room five."]);
  });

  it("knows the language from load options", async () => {
    await speak({ lines: [{ text: "Gate 5." }], load_options: { language: "german" } });
    expect(spoken()).toEqual(["Gate 5."]);
  });

  it("a studio line, in one voice or several", async () => {
    const story = app.soundbox.createStory("Test");
    const line = app.soundbox.createSegment(story.id, { text: "Room 5." })!;
    await app.soundbox.generateSegment(line.id, { model: MODEL, load_options: {} });
    await app.soundbox.generateSegment(line.id, { model: MODEL, load_options: {} }, undefined, [
      { text: "Room 6,", model: MODEL, voice_id: null },
      { text: "he said.", model: MODEL, voice_id: null },
    ]);
    expect(spoken()).toEqual(["Room five.", "Room six,", "he said."]);
    expect(app.soundbox.getSegment(line.id)!.text).toBe("Room 5.");
  });

  it("a stream", async () => {
    const events = app.soundbox.speakStream(
      { model: MODEL, text: "Room 5.", format: "pcm", request_options: {}, save: false, tags: [] },
      new AbortController().signal,
    );
    for await (const _ of events);
    expect(vi.mocked(app.soundbox.models.get(MODEL).speakStream!).mock.calls[0]![0]).toBe("Room five.");
  });

  it("an ElevenLabs request, with its own switch", async () => {
    const say = (apply_text_normalization?: string) =>
      app.inject({
        method: "POST",
        url: "/elevenlabs/v1/text-to-speech/default?output_format=wav_24000",
        payload: { text: "Room 5.", model_id: MODEL, apply_text_normalization },
      });
    vi.spyOn(app.soundbox, "listModels").mockResolvedValue([
      { ...app.soundbox.models.get(MODEL).describe(), status: "installed", installed_deps: true },
    ]);
    for (const mode of [undefined, "off"]) {
      const res = await say(mode);
      expect(res.statusCode, res.body).toBe(200);
    }
    expect(spoken()).toEqual(["Room five.", "Room 5."]);
    expect((await say("loud")).statusCode).toBe(400);
    // Their SDK sends "auto" for no preference: off in Settings stays off.
    await app.inject({ method: "PATCH", url: "/api/settings", payload: { read_numbers: "off" } });
    for (const mode of ["auto", "on"]) await say(mode);
    await app.inject({ method: "PATCH", url: "/api/settings", payload: { read_numbers: "auto" } });
    expect(spoken().slice(-2)).toEqual(["Room 5.", "Room five."]);
  });

  describe("the shared dictionary", () => {
    const rule = (payload: Record<string, unknown>, at = "/api/pronunciations") =>
      app.inject({ method: "POST", url: at, payload });
    beforeAll(async () => {
      expect((await rule({ term: "Siobhan", replacement: "shi-VAWN" })).statusCode).toBe(201);
      await rule({ term: "3M", replacement: "three em" });
      await rule({ term: "laughs", replacement: "WRONG" });
    });

    it("is used by every read, before numbers, and not inside stage directions", async () => {
      const sound = await speak({ lines: [{ text: "[laughs] Siobhan was with 3M in 1984." }] });
      const story = app.soundbox.createStory("Test");
      const line = app.soundbox.createSegment(story.id, { text: "Siobhan." })!;
      await app.soundbox.generateSegment(line.id, { model: MODEL, load_options: {} });
      expect(spoken()).toEqual(["shi-VAWN was with three em in nineteen eighty-four.", "shi-VAWN."]);
      expect(sound.prompt).toContain("Siobhan");
      for await (const _ of app.soundbox.speakStream(
        { model: MODEL, text: "Siobhan.", format: "pcm", request_options: {}, save: false, tags: [] },
        new AbortController().signal,
      ));
      expect(vi.mocked(app.soundbox.models.get(MODEL).speakStream!).mock.calls[0]![0]).toBe("shi-VAWN.");
    });

    it("can be left out of one request, and works with numbers off", async () => {
      await speak({ lines: [{ text: "Siobhan wants the 5 of them." }], use_dictionary: false });
      await speak({ lines: [{ text: "Siobhan wants the 5 of them." }], read_numbers: "off" });
      expect(spoken()).toEqual(["Siobhan wants the five of them.", "shi-VAWN wants the 5 of them."]);
    });

    it("matches a term that is markup itself", async () => {
      await rule({ term: "[sic]", replacement: "as written" });
      await speak({ lines: [{ text: "He wrote [sic] here, [laughs] again." }] });
      expect(spoken()).toEqual(["He wrote as written here, again."]);
    });

    it("does not make the listening check fail a right read", async () => {
      await rule({ term: "PR", replacement: "pull request" });
      const transcribeOnCpu = vi.fn().mockResolvedValueOnce("Merge the pull request and close the pull request")
        .mockResolvedValueOnce("Siobhan told Siobhan and Siobhan");
      vi.spyOn(app.soundbox as never, "qaListener").mockResolvedValue({ id: "asr", model: { transcribeOnCpu } } as never);
      await speak({ lines: [{ text: "Merge the PR and close the PR" }] });
      await speak({ lines: [{ text: "Siobhan told Siobhan and Siobhan" }] });
      expect(transcribeOnCpu).toHaveBeenCalledTimes(2);
      expect(spoken()).toHaveLength(2);
    });

    it("plays a term on a model that needs no voice", async () => {
      const info = { ...app.soundbox.models.get(MODEL).describe(), installed_deps: true };
      vi.spyOn(app.soundbox, "listModels").mockResolvedValue([
        { ...info, id: "clones", status: "loaded", requires_voice_reference: true },
        { ...info, status: "installed" },
      ] as never);
      const res = await app.inject({ method: "POST", url: "/api/pronunciations/play", payload: { draft: { term: "Siobhan", replacement: "shi-VAWN" } } });
      expect(res.json().job.request.model).toBe(MODEL);
    });

    it("gives way to a book's own rule, and is not applied twice", async () => {
      await rule({ term: "VAWN", replacement: "TWICE", case_sensitive: true });
      vi.spyOn(app.soundbox, "listModels").mockResolvedValue([
        { ...app.soundbox.models.get(MODEL).describe(), status: "installed", installed_deps: true },
      ]);
      const played = await app.inject({
        method: "POST",
        url: "/api/pronunciations/play",
        payload: { draft: { term: "Siobhan", replacement: "shi-VAWN", kind: "alias" } },
      });
      expect(played.statusCode, played.body).toBe(200);
      await vi.waitFor(() => expect(spoken()).toEqual(["shi-VAWN"]));
      vi.mocked(app.soundbox.models.get(MODEL).speak).mockClear();
      await app.inject({ method: "POST", url: "/api/pronunciations/play", payload: { text: "[laughs] Siobhan." } });
      await vi.waitFor(() => expect(spoken()).toEqual(["shi-VAWN."]));
      const post = async (url: string, payload: Record<string, unknown>) => {
        const res = await app.inject({ method: "POST", url, payload });
        expect(res.statusCode, res.body).toBe(201);
        return res.json();
      };
      const book = await post("/api/audiobooks", { title: "Book" });
      const made = await post(`/api/audiobooks/${book.id}/chapters/from-text`, {
        title: "One",
        text: "[laughs] Siobhan met Siobhan's friend Aoife in the old town that day.",
      });
      await rule({ term: "Aoife", replacement: "EE-fa" }, `/api/audiobooks/${book.id}/pronunciations`);
      const chapter = made.chapter ?? made;
      const paragraphs = (await app.inject({ url: `/api/audiobooks/${book.id}/chapters/${chapter.id}/paragraphs` })).json();
      const p = (paragraphs.paragraphs ?? paragraphs).find((x: { text: string }) => x.text.includes("Siobhan"));
      vi.mocked(app.soundbox.models.get(MODEL).speak).mockClear();
      const voiced = await app.inject({ method: "POST", url: `/api/audiobooks/${book.id}/paragraphs/${p.id}/generate`, payload: {} });
      expect(voiced.statusCode, voiced.body).toBeLessThan(300);
      await vi.waitFor(() => expect(spoken()).toEqual(["shi-VAWN met shi-VAWN's friend EE-fa in the old town that day."]));

      // The same line read from the studio, or by speak_story.
      await rule({ term: "Aoife", replacement: "AY-fa" });
      vi.mocked(app.soundbox.models.get(MODEL).speak).mockClear();
      await app.soundbox.generateSegment(p.id, { model: MODEL, load_options: {} });
      expect(spoken()).toEqual(["shi-VAWN met shi-VAWN's friend EE-fa in the old town that day."]);
    });
  });

  it("refuses an unknown mode", async () => {
    const res = await app.inject({ method: "PATCH", url: "/api/settings", payload: { read_numbers: "loud" } });
    expect(res.statusCode).toBe(422);
  });
});

describe("the language a line is in", () => {
  it.each([
    ["Yes.", {}, "en"],
    ["Yes.", { language: "auto", voiceLanguage: "German" }, "German"],
    ["Yes.", { language: "fr-CA", voiceLanguage: "en" }, "fr-CA"],
    ["Yes.", { textLanguage: "es" }, "es"],
    ["Yes.", { textLanguage: "en" }, "en"],
    ["こんにちは。", { voiceLanguage: "English" }, "ja"],
    ["你好。", {}, "zh"],
    ["你好。", { voiceLanguage: "Cantonese" }, "yue"],
    ["안녕하세요.", {}, "ko"],
    ["Привет.", {}, "ru"],
    ["Привіт.", {}, null],
    ["Добрий день", { voiceLanguage: "Ukrainian" }, "Ukrainian"],
    ["Добър ден", { voiceLanguage: "bg-BG" }, "bg-BG"],
    ["Привет.", { voiceLanguage: "German" }, "ru"],
    ["Қайырлы таң", {}, null],
    ["مرحبا iPhone", { voiceLanguage: "en" }, null],
    ["The α particle", {}, "en"],
    ["I love jalapeño tacos", { voiceLanguage: "en-US" }, "en"],
    ["I love jalapeño tacos and they love me", {}, "en"],
    ["Guten Morgen, wie geht es dir?", {}, "de"],
    ["Bonjour, comment ça va?", { voiceLanguage: "English" }, "fr"],
    ["Buenos días a todos", {}, "es"],
    ["Ciao, grazie.", {}, "it"],
    ["Bom dia, tudo bem?", {}, "pt"],
    ["Het is niet ver van hier.", {}, "nl"],
    ["Smith & Co.", { voiceLanguage: "en" }, "en"],
    ["Que sera", {}, "fr"],
    ["Op de la mer", {}, "es"],
  ])("%s %o", (text, ctx, language) => expect(spokenLanguage(text, ctx)).toBe(language));
});

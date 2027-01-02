/**
 * Captions for studio stories. The pure half checks where cues land and what
 * they say; the other half drives a real story through HTTP and MCP, with
 * sine-wave clips standing in for speech.
 */

import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import type { FastifyInstance } from "fastify";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { buildApp } from "../src/app.js";
import * as dsp from "../src/audio/dsp.js";
import { splitText, toSrt, toVtt, wrapCue } from "../src/captions.js";
import { Config } from "../src/config.js";
import { buildMcp } from "../src/mcp/server.js";
import type { MirliService } from "../src/service.js";
import { type CaptionClip, storyCues } from "../src/story-captions.js";

function clip(text: string, start_s: number, take_s: number, over: Partial<CaptionClip> = {}): CaptionClip {
  return {
    text,
    speaker: null,
    voice_id: null,
    kind: "line",
    track_index: 0,
    start_s,
    duration_s: take_s,
    trim_start_s: 0,
    sound: { duration_s: take_s, prompt: text, model: "tts", parent_id: null },
    ...over,
  };
}

const LONG =
  "The kettle had been singing for a while before anyone noticed it. Nobody answered the door. " +
  "The dog would not stop barking at whoever was standing on the other side of it, and the rain kept on.";

describe("storyCues", () => {
  it("keeps captions out of a pause in the line", () => {
    const cues = storyCues([clip("[pause 1s] One two. [pause 8s] [laugh] Three four.", 2, 13)]);
    expect(cues.map((c) => c.text)).toEqual(["One two.", "Three four."]);
    expect(cues[0]!.start_s).toBe(3);
    expect(cues[1]!.start_s - cues[0]!.end_s).toBeCloseTo(8, 2);
    expect(cues[1]!.end_s).toBe(15);
    // The take is from before the pause was written.
    expect(storyCues([clip("One. [pause 8s] Two.", 0, 2)]).map((c) => c.start_s)).toEqual([0, 1]);
  });

  it("places each line at its clip's offset, in time order", () => {
    expect(storyCues([clip("Second.", 5.25, 1), clip("First.", 1.5, 2)])).toEqual([
      { start_s: 1.5, end_s: 3.5, text: "First." },
      { start_s: 5.25, end_s: 6.25, text: "Second." },
    ]);
  });

  it("leaves out pauses, unspoken lines and library sounds", () => {
    const cues = storyCues([
      clip("Heard.", 0, 1),
      clip("", 1, 1, { kind: "pause", sound: null }),
      clip("Not read yet.", 2, 1, { sound: null, duration_s: null }),
      clip("", 3, 1, { speaker: "Door slam" }),
    ]);
    expect(cues.map((c) => c.text)).toEqual(["Heard."]);
  });

  it("names speakers when asked, once per line", () => {
    const clips = [clip(LONG, 0, 12, { speaker: "Ada" }), clip("Quite.", 12, 1, { speaker: "Bo" })];
    const named = storyCues(clips, true).map((c) => c.text);
    expect(named.filter((t) => t.startsWith("Ada: "))).toHaveLength(1);
    expect(named[0]).toMatch(/^Ada: The kettle/);
    expect(named.at(-1)).toBe("Bo: Quite.");
    expect(storyCues(clips, false).map((c) => c.text).join(" ")).not.toMatch(/Ada|Bo:/);
  });

  it("splits a long line into cues that cover it without gaps", () => {
    const cues = storyCues([clip(LONG, 10, 12)]);
    expect(cues.length).toBeGreaterThan(2);
    expect(cues[0]!.start_s).toBe(10);
    expect(cues.at(-1)!.end_s).toBe(22);
    for (let i = 1; i < cues.length; i += 1) expect(cues[i]!.start_s).toBe(cues[i - 1]!.end_s);
    for (const c of cues) {
      expect(c.text.split("\n").length).toBeLessThanOrEqual(2);
      for (const row of c.text.split("\n")) expect(row.length).toBeLessThanOrEqual(50);
    }
    expect(cues.map((c) => c.text.replace("\n", " ")).join(" ")).toBe(LONG);
  });

  it("keeps the cues a trim leaves playing", () => {
    const whole = storyCues([clip(LONG, 0, 12)]);
    // The second half of the take, moved to 30 s.
    const tail = storyCues([clip(LONG, 30, 12, { trim_start_s: 6, duration_s: 6 })]);
    expect(tail[0]!.start_s).toBe(30);
    expect(tail.at(-1)!.end_s).toBe(36);
    expect(tail.at(-1)!.text).toBe(whole.at(-1)!.text);
    expect(tail.map((c) => c.text)).not.toContain(whole[0]!.text);
    // Shaving silence off the ends loses no words.
    const shaved = storyCues([clip(LONG, 0.2, 12, { trim_start_s: 0.2, duration_s: 11.6 })]);
    expect(shaved.map((c) => c.text)).toEqual(whole.map((c) => c.text));
    expect([shaved[0]!.start_s, shaved.at(-1)!.end_s]).toEqual([0.2, 11.8]);
  });

  it("never runs past the audio a clip has", () => {
    const sound = { duration_s: 2, prompt: "x", model: "tts", parent_id: null };
    expect(storyCues([clip("Short take.", 1, 2, { duration_s: 9, sound })])[0]!.end_s).toBe(3);
    expect(storyCues([clip("No length.", 1, 2, { duration_s: null, sound })])[0]!.end_s).toBe(3);
    expect(storyCues([clip("All trimmed.", 1, 2, { trim_start_s: 2, duration_s: 1, sound })])).toEqual([]);
    expect(storyCues([clip("Sliver.", 1, 2, { duration_s: 0.1, sound })])).toHaveLength(1);
  });

  it("overlaps cues for lines spoken at once, and names both", () => {
    const cues = storyCues([
      clip("I said wait.", 0, 4, { speaker: "Ada" }),
      clip("No.", 1, 1, { speaker: "Bo", track_index: 1 }),
    ]);
    expect(cues).toEqual([
      { start_s: 0, end_s: 4, text: "Ada: I said wait." },
      { start_s: 1, end_s: 2, text: "Bo: No." },
    ]);
  });

  it("names a speaker again after another line cuts in", () => {
    const texts = storyCues([
      clip(LONG, 0, 12, { speaker: "Ada" }),
      clip("Shh.", 1, 1, { speaker: "Bo", track_index: 1 }),
    ]).map((c) => c.text);
    expect(texts[1]).toBe("Bo: Shh.");
    expect(texts[2]).toMatch(/^Ada: /);
    expect(texts[3]).not.toMatch(/^Ada: /);
  });

  it("ends a cue where the next begins when two clips on a lane crossfade", () => {
    const cues = storyCues([clip("One.", 0, 2.3), clip("Two.", 2, 2)]);
    expect(cues.map((c) => [c.start_s, c.end_s])).toEqual([[0, 2], [2, 4]]);
  });
});

describe("caption text", () => {
  it("escapes markup in VTT", () => {
    const [cue] = storyCues([clip("Tom & <b>Jerry</b> --> 5 > 3", 0, 2)]);
    expect(toVtt([cue!])).toBe(
      "WEBVTT\n\n00:00:00.000 --> 00:00:02.000\nTom &amp; &lt;b&gt;Jerry&lt;/b&gt; --&gt; 5 &gt; 3\n",
    );
  });

  it("leaves SRT text alone but for the timing arrow", () => {
    const [cue] = storyCues([clip("Tom & Zoë “go” --> 😀", 0, 2)]);
    expect(toSrt([cue!])).toBe("1\n00:00:00,000 --> 00:00:02,000\nTom & Zoë “go” -> 😀\n");
  });

  it("folds blank lines and control characters, which would end a cue", () => {
    const [cue] = storyCues([clip("One.\r\n\r\nTwo.\u0000\u2028Three.", 0, 2, { speaker: "A\n\nB" })]);
    expect(cue!.text).toBe("A B: One. Two. Three.");
  });

  it("breaks text written without spaces, two columns to a character", () => {
    const text = "雨が降り始めたとき、彼女はまだ駅にいた。".repeat(6);
    const parts = splitText(text, 84);
    expect(parts.join("")).toBe(text);
    expect(parts.length).toBeGreaterThan(2);
    for (const p of parts) {
      expect([...p].length).toBeLessThanOrEqual(42);
      const rows = wrapCue(p).split("\n");
      expect(rows.length).toBeLessThanOrEqual(2);
      for (const r of rows) expect([...r].length).toBeLessThanOrEqual(24);
    }
    // Cut after punctuation, not mid-word.
    expect(parts[0]).toMatch(/[、。]$/);
  });
});

describe("wrapping text with wide characters", () => {
  const words = (rows: string) => rows.split("\n").join(" ");

  it("breaks Korean between words", () => {
    for (const text of [
      "우리는 내일 아침 일찍 기차를 타고 부산으로 여행을 떠날 예정입니다",
      "저는 어제 친구들과 함께 도서관에서 열심히 공부했습니다 그리고 집에 갔어요",
    ]) {
      const wrapped = wrapCue(text);
      expect(wrapped.split("\n")).toHaveLength(2);
      expect(words(wrapped)).toBe(text);
    }
  });

  it("breaks English with one CJK word between words", () => {
    const text = "I really think 寿司 is something we should all be eating much more";
    const wrapped = wrapCue(text);
    expect(wrapped.split("\n")).toHaveLength(2);
    expect(words(wrapped)).toBe(text);
  });

  it("still cuts unspaced text that has a space near the start", () => {
    const rows = wrapCue(`はい ${"雨が降り始めたとき彼女はまだ駅にいた".repeat(2)}`).split("\n");
    expect(rows).toHaveLength(2);
    expect(rows[0]!.length).toBeGreaterThan(10);
  });
});

describe("split lines", () => {
  const half = (start_s: number, id: string, text = "", over: Partial<CaptionClip> = {}): CaptionClip =>
    clip(text, start_s, 5, {
      sound_id: id,
      sound: { duration_s: 5, prompt: "line", model: "tts", parent_id: "take" },
      ...over,
    });
  const words = (cues: { text: string }[]) => cues.map((c) => c.text.replace("\n", " ")).join(" ");

  it("follows a second half that was moved later", () => {
    const cues = storyCues([half(0, "a", LONG), half(8, "b")]);
    expect(words(cues)).toBe(LONG);
    expect(cues.every((c) => c.end_s <= 5 || c.start_s >= 8)).toBe(true);
    expect(cues.at(-1)!.end_s).toBe(13);
  });

  it("drops the words of a muted half and keeps the other's", () => {
    const whole = storyCues([half(0, "a", LONG), half(5, "b")]);
    const headOnly = storyCues([half(0, "a", LONG)], true, { silent: [half(5, "b")] });
    const tailOnly = storyCues([half(5, "b")], true, { silent: [half(0, "a", LONG)] });
    expect(headOnly.at(-1)!.end_s).toBeLessThanOrEqual(5);
    expect(headOnly[0]!.text).toBe(whole[0]!.text);
    expect(words(headOnly)).not.toBe(LONG);
    expect(tailOnly[0]!.start_s).toBeGreaterThanOrEqual(5);
    expect(tailOnly.at(-1)!.text).toBe(whole.at(-1)!.text);
    expect(words(tailOnly)).not.toContain("kettle");
  });

  it("finds halves of a half, and gives each copy of a line its own", () => {
    const parentOf = (id: string) => (id === "a" ? "take" : null);
    const sound = (parent_id: string) => ({ duration_s: 2.5, prompt: "line", model: "tts", parent_id });
    const again = storyCues(
      [
        half(0, "aa", LONG, { duration_s: 2.5, sound: sound("a") }),
        half(2.5, "ab", "", { duration_s: 2.5, sound: sound("a") }),
        half(9, "b"),
      ],
      true,
      { parentOf },
    );
    expect(words(again)).toBe(LONG);
    expect(again.at(-1)!.end_s).toBe(14);
    const copies = storyCues([half(0, "a", LONG), half(5, "b"), half(20, "a", LONG), half(25, "b")]);
    expect(words(copies)).toBe(`${LONG} ${LONG}`);
  });

  it("keeps a short last cue's words when a crossfade covers it", () => {
    const text = "The kettle had been singing for a while before anyone in the house noticed it at all. No.";
    const cues = storyCues([clip(text, 0, 6), clip("Next.", 5.6, 2)]);
    const first = cues.filter((c) => c.start_s < 5.6);
    expect(words(first)).toBe(text);
    expect(first.at(-1)!.end_s).toBe(5.6);
  });
});

describe("a story's captions over HTTP and MCP", () => {
  let app: FastifyInstance;
  let client: Client;
  let dataDir: string;
  let soundId: string;
  let storyId: string;

  const add = async (payload: Record<string, unknown>): Promise<string> => {
    const res = await app.inject({
      method: "POST",
      url: `/api/stories/${storyId}/segments`,
      payload: { sound_id: soundId, ...payload },
    });
    expect(res.statusCode).toBeLessThan(300);
    return res.json().id;
  };
  const captions = (query = "") =>
    app.inject({ method: "GET", url: `/api/stories/${storyId}/captions${query}` });
  const track = (index: number, payload: Record<string, unknown>) =>
    app.inject({ method: "PATCH", url: `/api/stories/${storyId}/tracks/${index}`, payload });

  beforeAll(async () => {
    dataDir = await mkdtemp(join(tmpdir(), "mirli-captions-test-"));
    app = buildApp(new Config(join(dataDir, "data")), { serveUi: false });
    await app.ready();
    const wav = join(dataDir, "clip.wav");
    const rate = 24000;
    dsp.writeWav(wav, [Float32Array.from({ length: rate * 4 }, (_, i) => 0.3 * Math.sin(i / 10))], rate);
    const upload = await app.inject({
      method: "POST",
      url: "/api/sounds/upload?name=Clip",
      headers: { "content-type": "audio/wav" },
      payload: await readFile(wav),
    });
    soundId = upload.json().id;

    const server = buildMcp(() => (app as unknown as { soundbox: MirliService }).soundbox);
    client = new Client({ name: "test", version: "0" });
    const [a, b] = InMemoryTransport.createLinkedPair();
    await Promise.all([server.connect(b), client.connect(a)]);
  });

  beforeEach(async () => {
    const res = await app.inject({ method: "POST", url: "/api/stories", payload: { title: "Gate: Zoë" } });
    storyId = res.json().id;
  });

  afterAll(async () => {
    await client.close();
    await app.close();
    await rm(dataDir, { recursive: true, force: true });
  });

  it("serves SRT by default and VTT on request, with or without names", async () => {
    await add({ text: "Who goes there?", speaker: "Guard", start_s: 1 });
    const srt = await captions();
    expect(srt.statusCode).toBe(200);
    expect(srt.headers["content-type"]).toContain("application/x-subrip");
    expect(srt.headers["content-disposition"]).toContain("filename*=UTF-8''Gate%20Zo%C3%AB.srt");
    expect(srt.body).toBe("1\n00:00:01,000 --> 00:00:05,000\nGuard: Who goes there?\n");
    const vtt = await captions("?format=vtt&speakers=false");
    expect(vtt.headers["content-type"]).toContain("text/vtt");
    expect(vtt.body).toBe("WEBVTT\n\n00:00:01.000 --> 00:00:05.000\nWho goes there?\n");
  });

  it("follows mutes and solos", async () => {
    await add({ text: "Lane zero.", start_s: 0, track_index: 0 });
    await add({ text: "Lane one.", start_s: 4, track_index: 1 });
    await add({ text: "Muted clip.", start_s: 8, track_index: 1, muted: true });
    expect((await captions()).body).toMatch(/Lane zero[^]*Lane one/);
    expect((await captions()).body).not.toContain("Muted clip");
    await track(0, { muted: true });
    expect((await captions()).body).not.toContain("Lane zero");
    await track(0, { muted: false, soloed: true });
    expect((await captions()).body).not.toContain("Lane one");
  });

  it("runs a split line across both halves, wherever the second one goes", async () => {
    const id = await add({ text: "One line, cut in two.", speaker: "Ada", start_s: 2 });
    const url = `/api/stories/${storyId}/segments`;
    const halves = (
      await app.inject({ method: "POST", url: `${url}/${id}/split`, payload: { at_s: 1.5 } })
    ).json();
    expect((await captions()).body).toContain("00:00:02,000 --> 00:00:06,000");
    await app.inject({ method: "PATCH", url: `${url}/${halves[1].id}`, payload: { start_s: 20 } });
    // Most of the one cue is heard in the longer second half.
    expect((await captions()).body).toContain("00:00:20,000 --> 00:00:22,500");
    await app.inject({ method: "PATCH", url: `${url}/${halves[1].id}`, payload: { muted: true } });
    expect((await captions()).body).toContain("00:00:02,000 --> 00:00:03,500");
  });

  it("refuses an unknown story or format, and a story with no speech", async () => {
    expect((await app.inject({ method: "GET", url: "/api/stories/nope/captions" })).statusCode).toBe(404);
    expect((await captions("?format=ass")).statusCode).toBe(422);
    await add({ speaker: "Door slam" });
    const res = await captions();
    expect(res.statusCode).toBe(400);
    expect(res.json().detail).toMatch(/no spoken line/i);
  });

  it("comes back from mirli.export_story, timed to the sound it made", async () => {
    await add({ text: "Halt.", speaker: "Guard", start_s: 1 });
    const run = async (args: Record<string, unknown>) => {
      const res = (await client.callTool({
        name: "mirli.export_story",
        arguments: { story_id: storyId, ...args },
      })) as { content: { text: string }[]; isError?: boolean };
      return { isError: res.isError, text: res.content.map((c) => c.text).join("") };
    };
    const vtt = JSON.parse((await run({ captions: "vtt", speaker_names: false })).text);
    expect(vtt.captions).toEqual({
      format: "vtt",
      filename: "Gate Zoë.vtt",
      content: "WEBVTT\n\n00:00:01.000 --> 00:00:05.000\nHalt.\n",
    });
    expect(vtt.duration_s).toBeCloseTo(5, 1);
    expect(JSON.parse((await run({ captions: "srt" })).text).captions.content).toContain("Guard: Halt.");
    expect(JSON.parse((await run({})).text)).not.toHaveProperty("captions");
    expect((await run({ captions: "ass" })).isError).toBe(true);
  });
});

/** Voice tags and attributes: storage, defaults, the API, voice files and
 *  the filter `mirli.list_voices` and the app's pickers use. */

import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import BetterSqlite3 from "better-sqlite3";
import type { FastifyInstance } from "fastify";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";

import {
  attributeFacets,
  kokoroAttributes,
  searchVoices,
  matchesFacets,
  voiceSearchText,
} from "../../app/src/lib/voice-attributes.js";
import { homeIndex } from "../../app/src/lib/picker.js";
import { buildApp } from "../src/app.js";
import * as dsp from "../src/audio/dsp.js";
import { Config } from "../src/config.js";
import { Database } from "../src/db.js";
import { buildMcp } from "../src/mcp/server.js";
import { CATALOG_EXTRA, MODELS } from "../src/models/audiocpp.js";
import type { Voice } from "../src/schemas.js";
import { MirliService } from "../src/service.js";
import {
  NO_ATTRIBUTES,
  importedTagsSchema,
  matchesVoiceFilter,
  presetAttributes,
  presetAttributesFor,
} from "../src/voices/attributes.js";
import { seedStarterVoices, starterVoiceId } from "../src/voices/starters.js";

let dir: string | null = null;
afterEach(() => {
  if (dir) rmSync(dir, { recursive: true, force: true });
  dir = null;
});
const scratch = () => (dir = mkdtempSync(join(tmpdir(), "mirli-voice-attrs-")));

describe("documented attributes", () => {
  it("reads Kokoro's naming scheme for every voice in the catalogue", () => {
    const kokoro = [...MODELS, ...CATALOG_EXTRA].find((m) => m.id === "audiocpp-kokoro")!;
    const all = presetAttributesFor(kokoro.id, kokoro.voice_ids);
    expect(Object.keys(all)).toHaveLength(kokoro.voice_ids.length);
    expect(all["bm_george"]).toEqual({ ...NO_ATTRIBUTES, gender: "male", accent: "British", language: "en" });
    expect(all["pf_dora"]).toEqual({ ...NO_ATTRIBUTES, gender: "female", accent: "Brazilian", language: "pt" });
    // The app's copy, for the builds with no server.
    for (const id of kokoro.voice_ids) expect(kokoroAttributes(id)).toEqual(all[id]);
    expect(all["zf_xiaobei"]).toEqual({ ...NO_ATTRIBUTES, gender: "female", language: "zh" });
  });

  it("covers every Kitten and KugelAudio voice in the catalogue", () => {
    for (const id of ["audiocpp-kitten-tts-mini", "audiocpp-kugelaudio"]) {
      const model = [...MODELS, ...CATALOG_EXTRA].find((m) => m.id === id)!;
      for (const v of model.voice_ids) {
        const a = presetAttributes(id, v);
        expect(a.gender, `${id} ${v}`).not.toBeNull();
        expect(a.language, `${id} ${v}`).not.toBeNull();
      }
    }
  });

  it("does not guess from a name", () => {
    expect(presetAttributes("audiocpp-magpie-tts", "Sofia").gender).toBeNull();
    expect(presetAttributes("audiocpp-pocket-tts-german", "mary")).toEqual({ ...NO_ATTRIBUTES, language: "de" });
    expect(presetAttributes("audiocpp-rvc", "fraise")).toEqual(NO_ATTRIBUTES);
    expect(presetAttributes("custom-model", "af_heart")).toEqual(NO_ATTRIBUTES);
  });
});

describe("storage", () => {
  it("opens a database from before the columns, keeping its voices", () => {
    const root = scratch();
    const path = join(root, "soundbox.db");
    const paths = { sounds: join(root, "sounds"), artwork: join(root, "artwork") };
    mkdirSync(paths.sounds);
    mkdirSync(paths.artwork);
    const first = new Database(path);
    seedStarterVoices(first, paths);
    first.createVoice({ id: "b1", name: "Emma", kind: "builtin", created_at: "2026-01-01", voice_id: "bf_emma", model_id: "audiocpp-kokoro", notes: "mine" }, null);
    first.close();
    const old = new BetterSqlite3(path);
    old.exec("ALTER TABLE voices DROP COLUMN tags; ALTER TABLE voices DROP COLUMN attributes");
    old.close();

    const db = new Database(path);
    expect(db.listVoices()).toHaveLength(9);
    expect(db.getVoice("b1")).toMatchObject({
      name: "Emma",
      notes: "mine",
      tags: [],
      attributes: { gender: "female", accent: "British", language: "en", age: null, use_case: null },
    });
    expect(db.getVoice(starterVoiceId("atlas"))!.attributes).toEqual({
      gender: "male", age: null, accent: "British", language: "en", use_case: "narration",
    });
    expect(db.getVoice(starterVoiceId("wren"))!.attributes).toEqual({
      gender: "female", age: "young_adult", accent: "American", language: "en", use_case: "characters",
    });
    expect(db.getVoice(starterVoiceId("otis"))!.attributes!.gender).toBeNull();
    // Cleared by hand stays cleared, across a restart.
    db.updateVoice("b1", { attributes: { accent: null }, tags: ["calm"] });
    db.close();
    const again = new Database(path);
    expect(again.getVoice("b1")).toMatchObject({ tags: ["calm"], attributes: { gender: "female", accent: null } });
    again.close();

    // An older version names its columns, so it can still write to this file.
    const older = new BetterSqlite3(path);
    older.prepare("INSERT INTO voices (id, name, kind, created_at) VALUES ('o1', 'Old', 'clone', '2026-01-02')").run();
    older.close();
    const last = new Database(path);
    expect(last.getVoice("o1")).toMatchObject({ tags: [], attributes: NO_ATTRIBUTES });
    last.close();
  });
});

describe("filters", () => {
  const voice = (id: string, attributes: Partial<typeof NO_ATTRIBUTES>, tags: string[] = []) => ({
    id, tags, attributes: { ...NO_ATTRIBUTES, ...attributes } as Voice["attributes"],
  });
  const cast = [
    voice("a", { gender: "female", accent: "British", language: "en" } as never, ["Calm"]),
    voice("b", { gender: "male", accent: "british", language: "en" } as never),
    voice("c", { gender: "female", language: "es" } as never),
    voice("d", {}),
  ];

  it("matches every value asked for, ignoring case", () => {
    const ids = (f: Parameters<typeof matchesVoiceFilter>[1]) => cast.filter((v) => matchesVoiceFilter(v, f)).map((v) => v.id);
    expect(ids({})).toEqual(["a", "b", "c", "d"]);
    expect(ids({ accent: "BRITISH" })).toEqual(["a", "b"]);
    expect(ids({ gender: "female", language: "en" })).toEqual(["a"]);
    expect(ids({ tag: "calm" })).toEqual(["a"]);
  });

  it("counts each value under the other filters", () => {
    const facets = Object.fromEntries(attributeFacets(cast, { gender: "female" }).map((f) => [f.key, f.options]));
    // Its own choice doesn't narrow the gender list; it narrows the others.
    expect(facets["gender"]!.map((o) => [o.value, o.count])).toEqual([["female", 2], ["male", 1]]);
    expect(facets["language"]!.map((o) => [o.value, o.count])).toEqual([["en", 1], ["es", 1]]);
    expect(facets["accent"]!.map((o) => [o.value, o.count])).toEqual([["british", 1]]);
    expect(facets["age"]).toBeUndefined();
    expect(cast.filter((v) => matchesFacets(v, { accent: "british" })).map((v) => v.id)).toEqual(["a", "b"]);
  });

  it("makes tags and attributes searchable by their labels", () => {
    expect(voiceSearchText(cast[0]!)).toMatch(/Calm.*Female.*British.*English/);
  });
});

describe("mirli.list_voices", () => {
  it("returns tags and attributes, and filters by them", async () => {
    const svc = new MirliService(new Config(scratch()));
    const server = buildMcp(() => svc);
    const client = new Client({ name: "test", version: "0" });
    const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
    await Promise.all([server.connect(serverSide), client.connect(clientSide)]);
    const list = async (args: Record<string, unknown>) => {
      const res = (await client.callTool({ name: "mirli.list_voices", arguments: args })) as {
        content: { text: string }[];
        isError?: boolean;
      };
      return { error: Boolean(res.isError), text: res.content[0]!.text };
    };
    const names = async (args: Record<string, unknown>) =>
      (JSON.parse((await list(args)).text) as { name: string }[]).map((v) => v.name).sort();
    try {
      seedStarterVoices(svc.db, svc.config.paths);
      svc.updateVoice(starterVoiceId("sol"), { tags: ["Whisper"] });
      expect(await names({})).toHaveLength(8);
      expect(await names({ accent: "british" })).toEqual(["Atlas"]);
      expect(await names({ gender: "female", language: "en" })).toEqual(["Juno", "Sol", "Wren"]);
      expect(await names({ use_case: "narration" })).toEqual(["Atlas", "Pip"]);
      expect(await names({ tag: "whisper" })).toEqual(["Sol"]);
      const [marisol] = JSON.parse((await list({ language: "es" })).text);
      expect(marisol).toMatchObject({ name: "Marisol", tags: [], attributes: { gender: "female", language: "es" } });
      expect((await list({ gender: "robot" })).error).toBe(true);
    } finally {
      await client.close();
      await svc.close();
    }
  });
});

describe("the API", () => {
  let app: FastifyInstance;
  let data: string;
  beforeAll(async () => {
    data = mkdtempSync(join(tmpdir(), "mirli-voice-attrs-api-"));
    app = buildApp(new Config(data), { serveUi: false });
    await app.ready();
    const on = await app.inject({ method: "PATCH", url: "/api/settings", payload: { enabled_audiocpp_models: ["audiocpp-kokoro"] } });
    expect(on.statusCode, on.body).toBe(200);
  });
  afterAll(async () => {
    await app.close();
    rmSync(data, { recursive: true, force: true });
  });
  const patch = (id: string, payload: object) => app.inject({ method: "PATCH", url: `/api/voices/${id}`, payload });
  const post = (url: string, payload: object) => app.inject({ method: "POST", url, payload });

  it("creates, patches and refuses", async () => {
    const res = await post("/api/voices", { name: "Emma", kind: "builtin", voice_id: "bf_emma", model_id: "audiocpp-kokoro" });
    expect(res.statusCode, res.body).toBe(201);
    const made = res.json() as Voice;
    expect(made.attributes).toMatchObject({ gender: "female", accent: "British" });

    const edited = (await patch(made.id, { tags: ["Warm", " warm ", "Trailer"], attributes: { age: "senior", language: "EN" } })).json() as Voice;
    expect(edited.tags).toEqual(["Warm", "Trailer"]);
    expect(edited.attributes).toEqual({ gender: "female", age: "senior", accent: "British", language: "en", use_case: null });
    // Neither field is touched by an unrelated change.
    expect((await patch(made.id, { name: "Em" })).json()).toMatchObject({ tags: ["Warm", "Trailer"], attributes: edited.attributes });

    expect((await patch(made.id, { attributes: { gender: "robot" } })).statusCode).toBe(422);
    expect((await patch(made.id, { attributes: { language: "English" } })).statusCode).toBe(422);
    expect((await patch(made.id, { tags: [""] })).statusCode).toBe(422);
  });

  it("lists attributes with a model's own voices", async () => {
    const models = (await app.inject({ url: "/api/models" })).json() as { id: string; voice_attributes?: Record<string, object> }[];
    const kokoro = models.find((m) => m.id === "audiocpp-kokoro")!;
    expect(kokoro.voice_attributes!["af_heart"]).toMatchObject({ gender: "female", accent: "American" });
  });

  it("carries both through a voice file, and copes with old and newer files", async () => {
    const wav = join(data, "clip.wav");
    dsp.writeWav(wav, [Float32Array.from({ length: 32000 }, (_, i) => 0.3 * Math.sin(i / 12))], 16000);
    const made = app.soundbox.createVoice({ name: "Ada", kind: "clone" }, dsp.readWav(wav));
    await patch(made.id, { tags: ["Dry"], attributes: { gender: "female", accent: "Scottish", use_case: "education" } });
    const file = (await app.inject({ url: `/api/voices/${made.id}/export` })).json();
    const copy = (await post("/api/voices/import", file)).json() as Voice;
    expect(copy.id).not.toBe(made.id);
    expect(copy.tags).toEqual(["Dry"]);
    expect(copy.attributes).toEqual({ gender: "female", age: null, accent: "Scottish", language: null, use_case: "education" });

    const { tags: _t, attributes: _a, ...before } = file.voice;
    const old = await post("/api/voices/import", { ...file, voice: before });
    expect(old.statusCode, old.body).toBe(201);
    expect(old.json()).toMatchObject({ tags: [], attributes: NO_ATTRIBUTES });

    const newer = await post("/api/voices/import", { ...file, voice: { ...file.voice, attributes: { gender: "female", use_case: "from-the-future" } } });
    expect(newer.statusCode, newer.body).toBe(201);
    expect(newer.json().attributes).toMatchObject({ gender: "female", use_case: null });
  });

  it("keeps a cleared documented attribute cleared through a voice file", async () => {
    const made = (await post("/api/voices", { name: "Lewis", kind: "builtin", voice_id: "bm_lewis", model_id: "audiocpp-kokoro" })).json() as Voice;
    await patch(made.id, { attributes: { accent: null } });
    const file = (await app.inject({ url: `/api/voices/${made.id}/export` })).json();
    expect((await post("/api/voices/import", file)).json().attributes).toMatchObject({ gender: "male", accent: null });
  });
});

describe("the pickers", () => {
  it("starts the highlight from the list as filtered", () => {
    // "c" is chosen; the filters leave it second of two, or hide it.
    expect(homeIndex(["a", "c"], "c", "")).toBe(1);
    expect(homeIndex(["a", "b"], "c", "")).toBe(0);
    expect(homeIndex(["a", "c"], "c", "c")).toBe(0);
    expect(homeIndex([], null, "")).toBe(0);
  });

  it("only offers typed words as a speaker name when no voice has them", () => {
    const voices = [{ name: "Bob", attributes: { ...NO_ATTRIBUTES, gender: "male" as const } }];
    expect(searchVoices(voices, "bob", { gender: "female" })).toEqual({ matches: [], unknown: false });
    expect(searchVoices(voices, "zed", {})).toEqual({ matches: [], unknown: true });
    expect(searchVoices(voices, "bob", {})).toEqual({ matches: voices, unknown: false });
  });
});

describe("tags in a voice file", () => {
  it("keeps the ones it can hold", () => {
    const many = Array.from({ length: 30 }, (_, i) => `t${i}`);
    expect(importedTagsSchema.parse(["x".repeat(50), 7, "", "Warm", "warm"])).toEqual(["x".repeat(40), "Warm"]);
    expect(importedTagsSchema.parse(many)).toEqual(many.slice(0, 20));
    expect(importedTagsSchema.parse(undefined)).toBeUndefined();
  });
});

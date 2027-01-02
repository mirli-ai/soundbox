/**
 * Variation sets: what a set keeps, what the variant maker does to the audio,
 * and the files an export writes for each engine.
 *
 * Pitch, level and length are measured on the files written.
 */

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import type { FastifyInstance } from "fastify";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { buildApp } from "../src/app.js";
import * as dsp from "../src/audio/dsp.js";
import { Config } from "../src/config.js";
import { ModelError } from "../src/errors.js";
import { buildMcp } from "../src/mcp/server.js";
import { applyVariant, planVariants, variantRequestSchema } from "../src/variations/variants.js";

const RATE = 44100;
const sine = (hz: number, seconds: number, amp: number): Float32Array =>
  Float32Array.from({ length: Math.round(RATE * seconds) }, (_, i) => amp * Math.sin((2 * Math.PI * hz * i) / RATE));
const rms = (x: Float32Array): number => Math.sqrt(x.reduce((a, v) => a + v * v, 0) / x.length);
const db = (v: number): number => 20 * Math.log10(v);
/** Cycles per second, from upward zero crossings. */
const pitch = (x: Float32Array): number => {
  let n = 0;
  for (let i = 1; i < x.length; i++) if (x[i - 1]! < 0 && x[i]! >= 0) n++;
  return (n * RATE) / x.length;
};

describe("variants", () => {
  const req = (over = {}) => variantRequestSchema.parse({ count: 8, ...over });

  it("keeps every change in range and no two alike", () => {
    const plan = planVariants(req({ pitch_semitones: 2, volume_db: 3, tone_db: 4 }), 20, 7);
    expect(plan).toHaveLength(8);
    for (const key of ["pitch_semitones", "volume_db", "tone_db"] as const) {
      const limit = { pitch_semitones: 2, volume_db: 3, tone_db: 4 }[key];
      const sorted = plan.map((c) => c[key]).sort((a, b) => a - b);
      // One in each eighth of the range.
      sorted.forEach((v, i) => {
        expect(v).toBeGreaterThanOrEqual(-limit + (i * limit) / 4 - 0.01);
        expect(v).toBeLessThanOrEqual(-limit + ((i + 1) * limit) / 4 + 0.01);
      });
    }
    expect(planVariants(req(), 20, 7)).toEqual(planVariants(req(), 20, 7));
    expect(planVariants(req(), 20, 7)).not.toEqual(planVariants(req(), 20, 8));
  });

  it("only turns a full-level sound down", () => {
    for (const c of planVariants(req({ volume_db: 6 }), 0, 1)) expect(c.volume_db).toBeLessThanOrEqual(0);
  });

  it("moves pitch with length, and level on its own", () => {
    const x = [sine(440, 1, 0.25)];
    const up = applyVariant(x, RATE, { pitch_semitones: 12, volume_db: 0, tone_db: 0 })[0]!;
    expect(up.length).toBe(Math.ceil(RATE / 2));
    expect(pitch(up)).toBeCloseTo(880, -1);
    const quiet = applyVariant(x, RATE, { pitch_semitones: 0, volume_db: -6, tone_db: 0 })[0]!;
    expect(db(rms(quiet)) - db(rms(x[0]!))).toBeCloseTo(-6, 1);
  });

  it("brightens above 3 kHz and leaves the lows, without clipping", () => {
    const change = { pitch_semitones: 0, volume_db: 0, tone_db: 6 };
    const low = [sine(200, 0.5, 0.2)];
    const high = [sine(10000, 0.5, 0.2)];
    expect(db(rms(applyVariant(low, RATE, change)[0]!) / rms(low[0]!))).toBeCloseTo(0, 1);
    expect(db(rms(applyVariant(high, RATE, change)[0]!) / rms(high[0]!))).toBeCloseTo(6, 0);
    const loud = applyVariant([sine(10000, 0.5, 0.95)], RATE, change);
    expect(dsp.truePeak(loud)).toBeLessThanOrEqual(1.0001);
  });

  it("refuses a request that would change nothing", () => {
    expect(() => variantRequestSchema.parse({ pitch_semitones: 0, volume_db: 0, tone_db: 0 })).toThrow(/same/);
  });
});

describe("over HTTP", () => {
  let dir: string;
  let app: FastifyInstance;
  let ids: string[];

  const call = async (method: "GET" | "POST" | "PATCH" | "DELETE", url: string, payload?: object) => {
    const res = await app.inject({ method, url, payload, headers: { "content-type": "application/json" } });
    return { status: res.statusCode, body: res.body ? res.json() : null };
  };

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), "mirli-variations-"));
    app = await buildApp(new Config(dir));
    ids = ["Step one", "Step two", "Step three"].map(
      (name) => app.soundbox.importSound([sine(300, 0.4, 0.4)], RATE, { name, source: "import", projectId: null }).id,
    );
  });
  afterEach(async () => {
    await app.close();
    await rm(dir, { recursive: true, force: true });
  });

  it("keeps the order, adds once, and deletes only the set", async () => {
    const made = await call("POST", "/api/variation-sets", { name: " Steps ", sound_ids: [ids[2], ids[0]] });
    expect(made.status).toBe(201);
    expect(made.body).toMatchObject({ name: "Steps", mode: "shuffle", pitch_semitones: 0, volume_db: 0 });
    const url = `/api/variation-sets/${made.body.id}`;
    const added = await call("POST", `${url}/sounds`, { sound_ids: [ids[0], ids[1]] });
    expect(added.body.sounds.map((s: { id: string }) => s.id)).toEqual([ids[2], ids[0], ids[1]]);
    const changed = await call("PATCH", url, { mode: "random", pitch_semitones: 1.5, sound_ids: [ids[1], ids[2]] });
    expect(changed.body).toMatchObject({ name: "Steps", mode: "random", pitch_semitones: 1.5 });
    expect(changed.body.sounds.map((s: { id: string }) => s.id)).toEqual([ids[1], ids[2]]);
    expect((await call("GET", "/api/variation-sets")).body).toHaveLength(1);
    expect((await call("DELETE", url)).status).toBe(204);
    expect((await call("GET", url)).status).toBe(404);
    expect((await call("GET", `/api/sounds/${ids[1]}`)).status).toBe(200);
  });

  it("hides a trashed sound, keeps its place in the set, and forgets a deleted one", async () => {
    const { body } = await call("POST", "/api/variation-sets", { name: "Steps", sound_ids: ids });
    const url = `/api/variation-sets/${body.id}`;
    await call("DELETE", `/api/sounds/${ids[0]}`);
    expect((await call("GET", url)).body.sounds).toHaveLength(2);
    // Reordering what is shown must not lose the one that isn't.
    await call("PATCH", url, { sound_ids: [ids[2], ids[1]] });
    await call("POST", `/api/trash/sound/${ids[0]}/restore`);
    expect((await call("GET", url)).body.sounds.map((s: { id: string }) => s.id)).toEqual([ids[2], ids[1], ids[0]]);
    await call("DELETE", `/api/sounds/${ids[2]}?permanent=true`);
    expect((await call("GET", url)).body.sounds.map((s: { id: string }) => s.id)).toEqual([ids[1], ids[0]]);
    // The gap it leaves must not put the next one in the middle.
    const extra = app.soundbox.importSound([sine(200, 0.2, 0.4)], RATE, { name: "Extra", source: "import", projectId: null }).id;
    const added = await call("POST", `${url}/sounds`, { sound_ids: [extra] });
    expect(added.body.sounds.map((s: { id: string }) => s.id)).toEqual([ids[1], ids[0], extra]);
  });

  it("makes variants into a new set with the source first, or into one you name", async () => {
    const { status, body } = await call("POST", `/api/sounds/${ids[0]}/variants`, { count: 3, seed: 5 });
    expect(status).toBe(201);
    expect(body.seed).toBe(5);
    expect(body.set.name).toBe("Step one");
    expect(body.set.sounds.map((s: { name: string }) => s.name)).toEqual([
      "Step one", "Step one (variation 1)", "Step one (variation 2)", "Step one (variation 3)",
    ]);
    for (const { sound, change } of body.variants) {
      expect(sound.parent_id).toBe(ids[0]);
      const { audio } = dsp.readWav(app.soundbox.absolutePath(sound.id)!);
      expect(audio[0]!.length / (RATE * 0.4)).toBeCloseTo(2 ** (-change.pitch_semitones / 12), 2);
    }
    const again = await call("POST", `/api/sounds/${ids[1]}/variants`, { count: 1, set_id: body.set.id });
    expect(again.body.set.id).toBe(body.set.id);
    expect(again.body.set.sounds).toHaveLength(6);
  });

  it("treats a sound in the trash as gone", async () => {
    const { body } = await call("POST", "/api/variation-sets", { name: "Steps", sound_ids: [ids[1]] });
    await call("DELETE", `/api/sounds/${ids[0]}`);
    expect((await call("POST", `/api/sounds/${ids[0]}/variants`, {})).status).toBe(404);
    expect((await call("POST", `/api/variation-sets/${body.id}/sounds`, { sound_ids: [ids[0]] })).status).toBe(404);
    expect((await call("POST", "/api/sound-exports", { sound_ids: [ids[0]], preset_id: "godot" })).status).toBe(404);
  });

  it("never gives two sets one class, whatever they are called", async () => {
    const names = await Promise.all(
      ["脚步声", "爆炸", "Foot step", "Foot step", "FootStep"].map(async (name) => (await exportSet("unity", "unity", { name })).body.manifest.helpers[0]),
    );
    expect(names[0]).toMatch(/^Sound_[0-9a-f]{6}Player\.cs$/);
    expect(new Set(names).size).toBe(names.length);
    expect((await exportSet("unity", "unity", { name: "Café’s door" })).body.manifest.helpers[0]).toMatch(/^CafesDoor_[0-9a-f]{6}Player\.cs$/);
    const cues = await Promise.all([1, 2].map(async () => helper((await exportSet("unreal", "unreal")).body).match(/DEST = (.*)/)![1]));
    expect(cues[0]).not.toBe(cues[1]);
  });

  it("makes every variant or none", async () => {
    const files = () => readdirSync(app.soundbox.config.paths.sounds).length;
    const total = async () => (await call("GET", "/api/sounds")).body.total;
    const before = files();
    // Deleted for good while they are being made.
    const run = call("POST", `/api/sounds/${ids[0]}/variants`, { count: 8 });
    await expect.poll(files, { interval: 1 }).toBeGreaterThan(before);
    await app.soundbox.deleteSound(ids[0]!);
    expect((await run).status).toBe(400);
    expect([files(), await total()]).toEqual([before - 1, 2]);

    // The set filled up meanwhile.
    const set = await call("POST", "/api/variation-sets", { name: "Steps" });
    vi.spyOn(app.soundbox.db.variationSets, "add").mockImplementation(() => {
      throw new ModelError("A set holds up to 200 sounds.");
    });
    expect((await call("POST", `/api/sounds/${ids[1]}/variants`, { count: 3, set_id: set.body.id })).status).toBe(400);
    expect([files(), await total()]).toEqual([before - 1, 2]);
  });

  it("says what is missing", async () => {
    expect((await call("POST", "/api/variation-sets", { name: "x", sound_ids: ["nope"] })).status).toBe(404);
    expect((await call("POST", "/api/sounds/nope/variants", {})).status).toBe(404);
    expect((await call("POST", `/api/sounds/${ids[0]}/variants`, { set_id: "nope" })).status).toBe(404);
    expect((await call("PATCH", "/api/variation-sets/nope", { name: "x" })).status).toBe(404);
    const long = app.soundbox.importSound([new Float32Array(61 * 8000).fill(0.1)], 8000, { name: "Long", source: "import", projectId: null });
    expect((await call("POST", `/api/sounds/${long.id}/variants`, {})).body.detail).toMatch(/up to 60 s/);
  });

  const exportSet = async (engine: string | null | undefined, preset: string, over = {}) => {
    const set = await call("POST", "/api/variation-sets", {
      name: "9 Steps, wet", sound_ids: ids, mode: "sequence", pitch_semitones: 2, volume_db: 1.5, ...over,
    });
    return call("POST", "/api/sound-exports", { set_id: set.body.id, preset_id: preset, ...(engine === undefined ? {} : { engine }) });
  };
  const helper = (body: { folder: string; manifest: { helpers: string[] } }) =>
    readFileSync(join(body.folder, body.manifest.helpers[0]!), "utf-8");

  it("exports a Godot randomizer that points at the files", async () => {
    const { status, body } = await exportSet(undefined, "godot");
    expect(status).toBe(201);
    expect(body.manifest.set).toMatchObject({ name: "9 Steps, wet", mode: "sequence", engine: "godot", notes: [expect.stringContaining("Volume dB on the player to -1.5")] });
    expect(body.manifest.helpers).toEqual(["9_steps_wet.tres"]);
    const text = helper(body);
    for (const [, path] of text.matchAll(/path="(.*?)"/g)) expect(existsSync(join(body.folder, path!))).toBe(true);
    expect(text).toContain("playback_mode = 2\nrandom_pitch = 1.1225\nrandom_volume_offset_db = 1.5\nstreams_count = 3\n");
    expect(text).toContain('stream_2/stream = ExtResource("3")');
  });

  it("names the Unity class and the Unreal assets after the set", async () => {
    const unity = await exportSet("unity", "unity");
    expect(unity.body.manifest.helpers).toEqual([expect.stringMatching(/^Sound9StepsWet_[0-9a-f]{6}Player\.cs$/)]);
    expect(helper(unity.body)).toContain(`public class ${unity.body.manifest.helpers[0].replace(".cs", "")} : MonoBehaviour`);
    expect(helper(unity.body)).toContain("order = Order.InOrder;");
    const unreal = await exportSet("unreal", "unreal");
    expect(unreal.body.manifest.helpers).toEqual([expect.stringMatching(/^import_Sound9StepsWet_[0-9a-f]{6}\.py$/)]);
    expect(helper(unreal.body)).toContain('FILES = ["StepOne.wav","StepTwo.wav","StepThree.wav"]');
    expect(unreal.body.manifest.set.notes).toHaveLength(2);
  });

  it("puts the helper in the zip, and leaves it out when asked", async () => {
    const { body } = await exportSet(undefined, "godot");
    const zip = await app.inject({ method: "GET", url: `/api/sound-exports/${body.id}/download` });
    expect(zip.statusCode).toBe(200);
    expect(zip.rawPayload.includes(Buffer.from("9_steps_wet.tres"))).toBe(true);
    expect((await exportSet(null, "godot")).body.manifest.helpers).toEqual([]);
  });

  it("refuses an engine without a set, and an empty set", async () => {
    expect((await call("POST", "/api/sound-exports", { sound_ids: ids, preset_id: "godot", engine: "godot" })).status).toBe(422);
    expect((await exportSet(undefined, "godot", { sound_ids: [] })).body.detail).toMatch(/no sounds/);
  });

  it("works over MCP", async () => {
    const mcp = buildMcp(() => app.soundbox);
    const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
    await mcp.connect(serverSide);
    const client = new Client({ name: "test", version: "0" });
    await client.connect(clientSide);
    const use = async (name: string, args = {}) => {
      const res = (await client.callTool({ name, arguments: args })) as { isError?: boolean; content: { text: string }[] };
      if (res.isError) throw new Error(res.content[0]!.text);
      return JSON.parse(res.content[0]!.text);
    };
    const made = await use("mirli.make_variants", { sound_id: ids[0], count: 2 });
    expect(made.set.sound_ids).toHaveLength(3);
    await use("mirli.save_variation_set", { set_id: made.set.id, pitch_semitones: 1 });
    const [set] = await use("mirli.list_variation_sets");
    expect(set).toMatchObject({ name: "Step one", pitch_semitones: 1, sound_ids: made.set.sound_ids });
    const out = await use("mirli.export_sounds", { set_id: set.id, preset: "godot" });
    expect(existsSync(out.helper_paths[0])).toBe(true);
    await expect(use("mirli.save_variation_set", { sound_ids: ids })).rejects.toThrow(/needs a name/);
    await client.close();
    await mcp.close();
  });
});

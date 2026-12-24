/**
 * Export presets: what a preset does to the audio, how files are named, saved
 * presets, the folder and manifest, and what happens without ffmpeg.
 *
 * Levels, rates and lengths are measured on the files written. The encodes
 * that need ffmpeg run only where it is installed; the refusals run everywhere,
 * with PATH emptied.
 */

import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import type { FastifyInstance } from "fastify";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { buildApp } from "../src/app.js";
import * as dsp from "../src/audio/dsp.js";
import { unzipCapped } from "../src/audiobook/import/unzip.js";
import { Config } from "../src/config.js";
import { buildMcp } from "../src/mcp/server.js";
import { encodeArgs, prepare, problemFrom, resampleExact } from "../src/soundExport/encode.js";
import { applyCase, exportsRoot, fileNames } from "../src/soundExport/index.js";
import { PresetStore, presetSettingsSchema, type PresetSettings } from "../src/soundExport/presets.js";

const HAS_FFMPEG = spawnSync("ffmpeg", ["-version"], { stdio: "ignore", windowsHide: true }).status === 0;

const settings = (over: Partial<PresetSettings> = {}): PresetSettings =>
  presetSettingsSchema.parse({ format: "wav", sample_rate: 44100, ...over });

const sine = (hz: number, rate: number, seconds: number, amp: number): Float32Array =>
  Float32Array.from({ length: Math.round(rate * seconds) }, (_, i) => amp * Math.sin((2 * Math.PI * hz * i) / rate));

/** Amplitude of one frequency, by projecting onto it. */
function level(x: Float32Array, hz: number, rate: number): number {
  let re = 0;
  let im = 0;
  for (let i = 0; i < x.length; i++) {
    re += x[i]! * Math.cos((2 * Math.PI * hz * i) / rate);
    im += x[i]! * Math.sin((2 * Math.PI * hz * i) / rate);
  }
  return (2 * Math.hypot(re, im)) / x.length;
}

const db = (v: number): number => 20 * Math.log10(v);

describe("the audio a preset makes", () => {
  it("resamples to the same samples as the library's own resampler", () => {
    const x = [sine(997, 44100, 0.1, 0.5)];
    for (const to of [22050, 48000]) {
      const ours = resampleExact(x, 44100, to)[0]!;
      const theirs = dsp.resampleAudio(x, 44100, to)[0]!;
      expect(ours.length).toBe(theirs.length);
      let worst = 0;
      for (let i = 0; i < ours.length; i++) worst = Math.max(worst, Math.abs(ours[i]! - theirs[i]!));
      expect(worst).toBeLessThan(1e-6);
    }
  });

  it("keeps a tone's pitch and level, and drops what the new rate can't hold", () => {
    const low = sine(1000, 48000, 1, 0.4);
    const high = sine(15000, 48000, 1, 0.4);
    const out = prepare([low.map((v, i) => v + high[i]!)], 48000, settings({ sample_rate: 22050, peak_db: null }))[0]!;
    expect(out.length).toBe(22050);
    expect(level(out, 1000, 22050)).toBeCloseTo(0.4, 2);
    // 15 kHz would fold back to 7050 Hz.
    expect(db(level(out, 7050, 22050))).toBeLessThan(-60);
  });

  it("turns a loud sound down to the ceiling and leaves a quiet one alone", () => {
    const loud = prepare([sine(997, 44100, 0.5, 1)], 44100, settings({ peak_db: -3 }));
    expect(db(dsp.truePeak(loud))).toBeCloseTo(-3, 1);
    const quiet = prepare([sine(997, 44100, 0.5, 0.1)], 44100, settings({ peak_db: -3 }));
    expect(db(dsp.truePeak(quiet))).toBeCloseTo(-20, 1);
  });

  it("mixes to mono, and spreads mono to stereo", () => {
    const stereo = [sine(500, 44100, 0.2, 0.6), sine(500, 44100, 0.2, 0.2)];
    const mono = prepare(stereo, 44100, settings({ channels: "mono" }));
    expect(mono).toHaveLength(1);
    expect(level(mono[0]!, 500, 44100)).toBeCloseTo(0.4, 2);
    const back = prepare(mono, 44100, settings({ channels: "stereo" }));
    expect(back).toHaveLength(2);
    expect(back[0]).toEqual(back[1]);
    expect(prepare(stereo, 44100, settings())).toHaveLength(2);
  });
});

describe("preset settings", () => {
  const bad = (over: object): string =>
    presetSettingsSchema.safeParse({ format: "wav", sample_rate: 44100, ...over }).error?.issues[0]?.message ?? "";

  it("refuses rates, patterns and tokens that can't work", () => {
    expect(bad({ sample_rate: 32000 })).not.toBe("");
    expect(bad({ bit_depth: 8 })).not.toBe("");
    expect(bad({ format: "opus" })).toMatch(/48 kHz/);
    expect(bad({ format: "opus", sample_rate: 48000 })).toBe("");
    expect(bad({ naming: "sound" })).toMatch(/needs \{name\}/);
    expect(bad({ naming: "{name}_{bpm}" })).toMatch(/\{bpm\}/);
    expect(bad({ naming: "../{name}" })).toMatch(/can't contain/);
  });

  it("has built-ins that pass their own rules", () => {
    const store = new PresetStore(join(tmpdir(), "mirli-no-such-profile"));
    const ids = store.list().map((p) => p.id);
    expect(ids).toEqual(expect.arrayContaining(["godot", "unity", "unreal", "web", "mobile"]));
    for (const p of store.list()) expect(presetSettingsSchema.safeParse(p).success).toBe(true);
    // The engine presets must work on a machine without ffmpeg.
    for (const id of ["godot", "unity", "unreal"]) expect(store.get(id).format).toBe("wav");
  });
});

describe("file names", () => {
  const names = (list: string[], over: Partial<PresetSettings>): string[] =>
    fileNames(list.map((name, i) => ({ id: `id${i}`, name })), settings(over));

  it("writes each case style", () => {
    expect(applyCase("Vault door — slam 2", "snake")).toBe("vault_door_slam_2");
    expect(applyCase("Café's door", "kebab")).toBe("cafes-door");
    expect(applyCase("vault door slam", "pascal")).toBe("VaultDoorSlam");
    expect(applyCase("ドア slam", "snake")).toBe("ドア_slam");
  });

  it("numbers, prefixes and never repeats a name, whatever its case", () => {
    expect(names(["Door", "door", "Door 2"], { name_case: "snake" })).toEqual(["door.wav", "door_2.wav", "door_2_2.wav"]);
    expect(names(["A", "B"], { naming: "SFX_{index}_{name}" })).toEqual(["SFX_01_A.wav", "SFX_02_B.wav"]);
  });

  it("makes names every file system takes", () => {
    expect(names(["a/b:c?", "...", "CON", "  "], {})).toEqual(["a b c.wav", "sound.wav", "_CON.wav", "sound_2.wav"]);
  });
});

describe("file names at the limits", () => {
  const named = (...names: string[]): string[] =>
    fileNames(names.map((name, i) => ({ id: String(i), name })), settings({ name_case: "keep" }));

  it("cuts a long CJK name by bytes, leaving room for a number and the encode suffix", () => {
    const long = "\u9580".repeat(100);
    const files = named(long, long);
    expect(files[0]).toBe(`${"\u9580".repeat(60)}.wav`);
    expect(files[1]).toBe(`${"\u9580".repeat(60)}_2.wav`);
    for (const file of files) expect(Buffer.byteLength(`${file}.${"0".repeat(36)}.part`)).toBeLessThanOrEqual(255);
  });

  it("never splits an emoji at the cut", () => {
    const [kept, dropped, lone] = named(`${"a".repeat(99)}\u{1F600}`, `${"b".repeat(100)}\u{1F600}`, "c\ud83d");
    expect(kept).toBe(`${"a".repeat(99)}\u{1F600}.wav`);
    expect(dropped).toBe(`${"b".repeat(100)}.wav`);
    expect(lone).toBe("c.wav");
    for (const file of [kept!, dropped!, lone!]) expect(() => encodeURIComponent(file)).not.toThrow();
  });

  it("prefixes Windows device names, spaced or with superscript digits", () => {
    expect(named("CON .x", "com\u00b9", "LPT\u00b3.take", "conin$", "Console")).toEqual([
      "_CON .x.wav",
      "_com\u00b9.wav",
      "_LPT\u00b3.take.wav",
      "_conin$.wav",
      "Console.wav",
    ]);
  });
});

describe("ffmpeg", () => {
  it("is asked for by the formats that need it, and names a missing encoder", () => {
    expect(problemFrom("wav", null)).toBeNull();
    expect(problemFrom("ogg", null)).toMatch(/OGG export needs ffmpeg.*WAV/s);
    const list = " A....D libopus              libopus Opus (codec opus)\n A..X.D vorbis               Vorbis\n";
    expect(problemFrom("opus", list)).toBeNull();
    expect(problemFrom("ogg", list)).toMatch(/libvorbis/);
  });

  it("gets the right codec and container", () => {
    expect(encodeArgs("ogg", "a", "b", 44100).join(" ")).toContain("-c:a libvorbis -q:a 5 -f ogg b");
    expect(encodeArgs("opus", "a", "b", 48000).join(" ")).toContain("-c:a libopus -f opus b");
    expect(encodeArgs("mp3", "a", "b", 22050).join(" ")).toContain("-b:a 160k");
  });
});

/* ------------------------------------------------------------------ server */

let app: FastifyInstance;
let dataDir: string;
let door: string;
let wind: string;
const savedPath = process.env.PATH;

beforeEach(async () => {
  dataDir = await mkdtemp(join(tmpdir(), "mirli-sound-export-"));
  app = buildApp(new Config(dataDir), { serveUi: false });
  await app.ready();
  const add = (name: string, audio: dsp.Audio, rate: number): string =>
    app.soundbox.importSound(audio, rate, { name, source: "import", projectId: null }).id;
  door = add("Vault door slam", [sine(300, 48000, 1.5, 0.9), sine(300, 48000, 1.5, 0.9)], 48000);
  wind = add("Wind", [sine(200, 44100, 0.5, 0.3)], 44100);
});

afterEach(async () => {
  process.env.PATH = savedPath;
  await app.close();
  await rm(dataDir, { recursive: true, force: true });
});

/** The level the library stored, which importing may have normalised. */
const windLevel = (): number => level(dsp.readWav(app.soundbox.absolutePath(wind)!).audio[0]!, 200, 44100);

const send = (method: "GET" | "POST" | "PUT" | "DELETE", url: string, payload?: object) =>
  app.inject({ method, url, headers: { "x-soundbox": "1" }, ...(payload ? { payload } : {}) });

describe("presets over HTTP", () => {
  it("saves, changes and deletes a custom preset, and keeps it across a restart", async () => {
    const made = await send("POST", "/api/export-presets", {
      name: "My game",
      format: "wav",
      sample_rate: 22050,
      bit_depth: 24,
      channels: "mono",
      naming: "sfx_{name}",
    });
    expect(made.statusCode).toBe(201);
    const { id } = made.json();
    const reread = new PresetStore(dataDir).get(id);
    expect(reread).toMatchObject({ name: "My game", sample_rate: 22050, bit_depth: 24, naming: "sfx_{name}", built_in: false });

    const put = await send("PUT", `/api/export-presets/${id}`, { name: "My game", format: "wav", sample_rate: 48000 });
    expect(put.json().sample_rate).toBe(48000);
    expect((await send("DELETE", `/api/export-presets/${id}`)).statusCode).toBe(204);
    const list = (await send("GET", "/api/export-presets")).json() as { id: string }[];
    expect(list.some((p) => p.id === id)).toBe(false);
  });

  it("refuses to change a built-in, reuse a name, or find a preset that isn't there", async () => {
    const body = { name: "Godot", format: "wav", sample_rate: 44100 };
    expect((await send("PUT", "/api/export-presets/godot", body)).statusCode).toBe(400);
    expect((await send("DELETE", "/api/export-presets/godot")).statusCode).toBe(400);
    expect((await send("POST", "/api/export-presets", body)).json().detail).toMatch(/already/);
    expect((await send("DELETE", "/api/export-presets/nope")).statusCode).toBe(404);
  });

  it("does not write over a presets file it can't read", async () => {
    const path = join(dataDir, "export-presets.json");
    writeFileSync(path, "{ broken");
    const r = await send("POST", "/api/export-presets", { name: "New", format: "wav", sample_rate: 44100 });
    expect(r.statusCode).toBe(400);
    expect(readFileSync(path, "utf-8")).toBe("{ broken");
  });

  it("still offers and exports with the built-ins when the file is damaged", async () => {
    const path = join(dataDir, "export-presets.json");
    for (const damaged of ["{ broken", '{"not": "a list"}']) {
      writeFileSync(path, damaged);
      const list = await send("GET", "/api/export-presets");
      expect(list.statusCode).toBe(200);
      expect((list.json() as { id: string }[]).map((p) => p.id)).toContain("godot");
      expect((await send("POST", "/api/sound-exports", { sound_ids: [wind], preset_id: "godot" })).statusCode).toBe(201);
      const body = { name: "New", format: "wav", sample_rate: 44100 };
      for (const r of [
        await send("POST", "/api/export-presets", body),
        await send("PUT", "/api/export-presets/mine", body),
        await send("DELETE", "/api/export-presets/mine"),
      ]) {
        expect(r.statusCode).toBe(400);
        expect(r.json().detail).toMatch(/Could not read/);
      }
      expect(readFileSync(path, "utf-8")).toBe(damaged);
    }
  });

  it("keeps an entry it can't use when it saves", async () => {
    const path = join(dataDir, "export-presets.json");
    const unknown = { id: "later", name: "From a later version", format: "flac" };
    writeFileSync(path, JSON.stringify([unknown]));
    const { id } = (await send("POST", "/api/export-presets", { name: "New", format: "wav", sample_rate: 44100 })).json();
    await send("PUT", `/api/export-presets/${id}`, { name: "Newer", format: "wav", sample_rate: 48000 });
    await send("DELETE", `/api/export-presets/${id}`);
    expect(JSON.parse(readFileSync(path, "utf-8"))).toEqual([unknown]);
  });
});

describe("exporting", () => {
  it("writes one folder of files plus a manifest that matches them, without ffmpeg", async () => {
    process.env.PATH = dataDir;
    const r = await send("POST", "/api/sound-exports", { sound_ids: [door, wind, door], preset_id: "godot" });
    expect(r.statusCode).toBe(201);
    const { folder, manifest_path } = r.json();
    expect(readdirSync(folder).sort()).toEqual(["manifest.json", "vault_door_slam.wav", "wind.wav"]);

    const manifest = JSON.parse(readFileSync(manifest_path, "utf-8"));
    expect(manifest.preset).toMatchObject({ name: "Godot", format: "wav", sample_rate: 44100 });
    expect(manifest.sounds.map((s: { name: string }) => s.name)).toEqual(["Vault door slam", "Wind"]);
    expect(manifest.sounds.map((s: { duration_s: number }) => s.duration_s)).toEqual([1.5, 0.5]);
    for (const s of manifest.sounds) {
      const bytes = readFileSync(join(folder, s.file));
      expect(bytes.readUInt16LE(22)).toBe(1); // channels
      expect(bytes.readUInt32LE(24)).toBe(44100);
      expect(bytes.readUInt16LE(34)).toBe(16); // bits
      const { audio } = dsp.decodeWav(bytes);
      expect(dsp.frameCount(audio)).toBe(s.frames);
      expect(s.size_bytes).toBe(bytes.length);
      expect(db(dsp.truePeak(audio))).toBeLessThan(-0.9);
    }
  });

  it("writes 24-bit when asked, from settings sent with the export", async () => {
    const r = await send("POST", "/api/sound-exports", {
      sound_ids: [wind],
      settings: { format: "wav", sample_rate: 22050, bit_depth: 24 },
    });
    const { folder, manifest } = r.json();
    const { audio, sampleRate } = dsp.readWav(join(folder, manifest.sounds[0].file));
    expect([sampleRate, dsp.frameCount(audio), manifest.sounds[0].bit_depth]).toEqual([22050, 11025, 24]);
    expect(level(audio[0]!, 200, 22050)).toBeCloseTo(windLevel(), 2);
  });

  it("refuses a lossy format without ffmpeg and leaves no folder", async () => {
    process.env.PATH = dataDir;
    for (const settings of [
      { format: "ogg", sample_rate: 44100 },
      { format: "opus", sample_rate: 48000 },
    ]) {
      const r = await send("POST", "/api/sound-exports", { sound_ids: [wind], settings });
      expect(r.statusCode).toBe(400);
      expect(r.json().detail).toMatch(/needs ffmpeg/);
      const file = await send("GET", `/files/${wind}.wav?format=${settings.format}`);
      expect(file.statusCode).toBe(400);
      expect(file.json().detail).toMatch(/needs ffmpeg/);
    }
    expect(existsSync(exportsRoot(app.soundbox))).toBe(false);
    const presets = (await send("GET", "/api/export-presets")).json() as { id: string; problem: string | null }[];
    expect(presets.find((p) => p.id === "unity")!.problem).toBeNull();
    expect(presets.find((p) => p.id === "web")!.problem).toMatch(/ffmpeg/);
  });

  it("refuses unknown sounds and presets, and a body with both or neither", async () => {
    const status = async (body: object): Promise<number> => (await send("POST", "/api/sound-exports", body)).statusCode;
    expect(await status({ sound_ids: ["nope"], preset_id: "godot" })).toBe(404);
    expect(await status({ sound_ids: [wind], preset_id: "nope" })).toBe(404);
    expect(await status({ sound_ids: [wind] })).toBe(422);
    expect(await status({ sound_ids: [], preset_id: "godot" })).toBe(422);
  });

  it("serves the folder as a zip and one file at a time, and nothing outside it", async () => {
    const { id } = (await send("POST", "/api/sound-exports", { sound_ids: [door, wind], preset_id: "unity" })).json();
    const zip = await send("GET", `/api/sound-exports/${id}/download`);
    expect(zip.headers["content-type"]).toBe("application/zip");
    expect(Object.keys(unzipCapped(zip.rawPayload))).toEqual([`${id}/VaultDoorSlam.wav`, `${id}/Wind.wav`, `${id}/manifest.json`]);

    const one = await send("GET", `/api/sound-exports/${id}/download?file=Wind.wav`);
    expect(dsp.decodeWav(one.rawPayload).sampleRate).toBe(48000);
    for (const file of ["..%2F..%2F..%2Fsettings.json", "nope.wav"]) {
      expect((await send("GET", `/api/sound-exports/${id}/download?file=${file}`)).statusCode).toBe(404);
    }
    expect((await send("GET", "/api/sound-exports/..%2F..%2Fsounds/download")).statusCode).toBe(404);
  });

  it.skipIf(!HAS_FFMPEG)("encodes OGG, Opus and MP3 that decode to the same tone and length", async () => {
    for (const [format, sample_rate, magic] of [
      ["ogg", 44100, "\x01vorbis"],
      ["opus", 48000, "OpusHead"],
      ["mp3", 44100, ""],
    ] as const) {
      const r = await send("POST", "/api/sound-exports", { sound_ids: [wind], settings: { format, sample_rate } });
      expect(r.statusCode).toBe(201);
      const { folder, manifest } = r.json();
      expect(manifest.sounds[0]).toMatchObject({ file: `Wind.${format}`, duration_s: 0.5, bit_depth: null });
      const path = join(folder, `Wind.${format}`);
      expect(readFileSync(path).subarray(0, 64).toString("latin1")).toContain(magic);
      const decoded = join(dataDir, `${format}.wav`);
      spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-i", path, "-c:a", "pcm_s16le", decoded], { windowsHide: true });
      const { audio, sampleRate } = dsp.readWav(decoded);
      expect(sampleRate).toBe(sample_rate);
      expect(Math.abs(dsp.frameCount(audio) / sampleRate - 0.5)).toBeLessThan(0.06);
      expect(level(audio[0]!.subarray(4000, 4000 + sampleRate / 4), 200, sampleRate)).toBeCloseTo(windLevel(), 1);
    }
  });

  it.skipIf(!HAS_FFMPEG)("downloads a library sound as OGG or Opus", async () => {
    for (const format of ["ogg", "opus"]) {
      const r = await send("GET", `/files/${wind}.wav?format=${format}`);
      expect(r.statusCode).toBe(200);
      expect(r.headers["content-type"]).toBe("audio/ogg");
      expect(r.headers["content-disposition"]).toContain(`.${format}`);
      expect(r.rawPayload.subarray(0, 4).toString()).toBe("OggS");
    }
  });
});

describe("deleting a sound", () => {
  it("removes the OGG, Opus and MP3 copies made for downloads", async () => {
    const cache = app.soundbox.config.paths.cache;
    const copies = ["ogg", "opus", "mp3"].map((format) => join(cache, `${wind}.${format}`));
    for (const copy of copies) writeFileSync(copy, "copy");
    expect(await app.soundbox.deleteSound(wind)).toBe(true);
    expect(copies.filter((copy) => existsSync(copy))).toEqual([]);
  });
});

describe("over MCP", () => {
  it("lists presets and exports with one", async () => {
    const server = buildMcp(() => app.soundbox);
    const client = new Client({ name: "test", version: "0" });
    const [a, b] = InMemoryTransport.createLinkedPair();
    await Promise.all([server.connect(b), client.connect(a)]);
    const call = async (name: string, args: object) => {
      const r = (await client.callTool({ name, arguments: { ...args } })) as { content: { text: string }[]; isError?: boolean };
      return { error: r.isError === true, text: r.content.map((c) => c.text).join("") };
    };
    try {
      const presets = JSON.parse((await call("mirli.list_export_presets", {})).text) as { id: string }[];
      expect(presets.map((p) => p.id)).toContain("unreal");
      const done = JSON.parse((await call("mirli.export_sounds", { sound_ids: [door], preset: "unreal" })).text);
      expect(existsSync(done.manifest_path)).toBe(true);
      expect(done.sounds[0].path).toBe(join(done.folder, "VaultDoorSlam.wav"));
      expect(existsSync(done.sounds[0].path)).toBe(true);
      const bad = await call("mirli.export_sounds", { sound_ids: [door], preset: "nope" });
      expect(bad).toMatchObject({ error: true, text: expect.stringContaining("nope") });
    } finally {
      await client.close();
    }
  });
});

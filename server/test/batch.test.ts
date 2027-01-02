import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { buildApp } from "../src/app.js";
import { type Audio, integratedLoudness, readWav, writeWav } from "../src/audio/dsp.js";
import { detectFfmpeg, runFfmpeg } from "../src/audio/encode.js";
import type { BatchResult } from "../src/batch/index.js";
import { applySteps } from "../src/batch/worker.js";
import { ExportFolder } from "../src/soundExport/index.js";
import { Config } from "../src/config.js";
import { buildMcp } from "../src/mcp/server.js";
import type { Job } from "../src/schemas.js";

const RATE = 44_100;
const ffmpeg = (await detectFfmpeg()).available;

/** A tone with silence on both sides, and optionally a click in the middle. */
function sound({ level = 0.1, seconds = 1, quiet = 0.5, click = false } = {}): Audio {
  const pad = Math.round(quiet * RATE);
  const n = Math.round(seconds * RATE);
  const ch = new Float32Array(n + 2 * pad);
  for (let i = 0; i < n; i++) ch[pad + i] = level * Math.sin((2 * Math.PI * 440 * i) / RATE);
  if (click) ch[pad + (n >> 1)] = 0.9;
  return [ch];
}

const off = { repair: false, trim: false, loudness_lufs: null };

describe("the steps", () => {
  it("says what each one did", () => {
    const done = applySteps(sound({ click: true }), RATE, { repair: true, trim: true, loudness_lufs: -20 });
    expect(done).toMatchObject({ repaired: 1, changed: true, lufs: -20 });
    expect(done.trimmed_s).toBeCloseTo(0.98, 1);
  });

  it("changes nothing the second time", () => {
    const steps = { repair: true, trim: true, loudness_lufs: -20 };
    const once = applySteps(sound({ click: true }), RATE, steps);
    expect(applySteps(once.audio, RATE, steps)).toMatchObject({ changed: false, repaired: 0, trimmed_s: 0, lufs: -20 });
  });

  it("leaves silence alone", () => {
    const silence: Audio = [new Float32Array(RATE)];
    expect(applySteps(silence, RATE, { repair: true, trim: true, loudness_lufs: -16 })).toMatchObject({ changed: false, lufs: null });
  });

  it("trims by the loudest channel, and not by less than it can report", () => {
    const tone = Float32Array.from({ length: RATE * 2 }, (_, i) => 0.3 * Math.sin((2 * Math.PI * 300 * i) / RATE));
    const phased: Audio = [tone, tone.map((v, i) => (i < RATE ? -v : v))];
    expect(applySteps(phased, RATE, { ...off, trim: true })).toMatchObject({ changed: false, trimmed_s: 0 });
    const edge = new Float32Array(RATE).fill(0.3, Math.round(0.0101 * RATE));
    const done = applySteps([edge], RATE, { ...off, trim: true });
    expect(done).toMatchObject({ changed: false, trimmed_s: 0 });
    expect(done.audio[0]).toHaveLength(RATE);
  });

  it("has no loudness for a sound too short to measure", () => {
    const done = applySteps(sound({ seconds: 0.2, quiet: 0 }), RATE, { ...off, loudness_lufs: -30 });
    expect(done).toMatchObject({ changed: true, lufs: null });
    expect(Math.max(...done.audio[0]!)).toBeCloseTo(0.891, 2);
  });
});

describe("a batch", () => {
  let dir: string;
  let files: string;
  let app: ReturnType<typeof buildApp>;
  const svc = () => app.soundbox;
  const add = (audio: Audio, name: string): string => svc().importSound(audio, RATE, { name, source: "import", normalize: false }).id;
  const post = async (payload: object) => {
    const res = await app.inject({ method: "POST", url: "/api/batch", payload });
    return { status: res.statusCode, body: res.json() };
  };
  const ended = async (id: string): Promise<Job> => {
    for (;;) {
      const job = svc().jobs.get(id)!;
      if (["done", "error", "cancelled"].includes(job.status)) return job;
      await new Promise((r) => setTimeout(r, 10));
    }
  };
  const batch = async (payload: object): Promise<BatchResult & { job: Job }> => {
    const { status, body } = await post(payload);
    expect(status, JSON.stringify(body)).toBe(202);
    const job = await ended(body.id);
    return { ...(job.result as unknown as BatchResult), job };
  };
  const inFolder = (name: string, audio: Audio): void => void writeWav(join(files, name), audio, RATE);
  const leftovers = (): string[] =>
    existsSync(svc().config.paths.cache) ? readdirSync(svc().config.paths.cache).filter((f) => f.startsWith("batch-")) : [];

  beforeEach(async () => {
    dir = mkdtempSync(join(tmpdir(), "batch-"));
    files = join(dir, "in");
    mkdirSync(files);
    app = buildApp(new Config(join(dir, "data")));
    await app.ready();
  });
  afterEach(async () => {
    vi.restoreAllMocks();
    await app.close();
    rmSync(dir, { recursive: true, force: true });
  });

  it("saves each changed sound beside the original, and skips what needs nothing", async () => {
    const a = add(sound({ click: true }), "Door");
    const clean = add(sound({ quiet: 0 }), "Clean");
    const before = readFileSync(svc().absolutePath(a)!);
    const { items, sounds, job } = await batch({ sound_ids: [a, clean, a], repair: true, trim: true });
    expect(items.map((i) => [i.name, i.status])).toEqual([["Door", "done"], ["Clean", "unchanged"]]);
    expect(items[0]).toMatchObject({ sound_id: a, repaired: 1, error: null, files: [] });
    expect(sounds).toHaveLength(1);
    const made = svc().getSound(sounds[0]!)!;
    expect(made).toMatchObject({ name: "Door (repaired, trimmed)", parent_id: a });
    expect(made.duration_s).toBeCloseTo(1.02, 1);
    expect(made.peaks.length).toBeGreaterThan(0);
    expect(made.qa).toBeTruthy();
    expect(readFileSync(svc().absolutePath(a)!)).toEqual(before);
    expect(job).toMatchObject({ status: "done", progress: 1 });
  }, 30_000);

  it("sets the loudness, and keeps the loop, project and tags", async () => {
    const id = add(sound({ quiet: 0, seconds: 2 }), "Hum");
    svc().setLoopPoints(id, { start_s: 0.5, end_s: 1.5 });
    svc().db.updateSound(id, { tags: ["bed"] });
    const { sounds, items } = await batch({ sound_ids: [id], loudness_lufs: -23 });
    const made = svc().getSound(sounds[0]!)!;
    expect(made).toMatchObject({ name: "Hum (normalised)", tags: ["bed"], loop_points: { start_s: 0.5, end_s: 1.5 } });
    const { audio, sampleRate } = readWav(svc().absolutePath(made.id)!);
    expect(integratedLoudness(audio, sampleRate)).toBeCloseTo(-23, 1);
    expect(items[0]!.lufs).toBe(-23);
  }, 30_000);

  it("goes on past a file that fails, and says why", async () => {
    inFolder("2 good.wav", sound());
    inFolder("10 good.wav", sound());
    writeFileSync(join(files, "3 broken.wav"), "not a wav");
    writeFileSync(join(files, "notes.txt"), "hello");
    mkdirSync(join(files, "deeper.wav"));
    const { items, sounds, job } = await batch({ folder: files, trim: true });
    expect(items.map((i) => [i.name, i.status])).toEqual([
      ["2 good.wav", "done"],
      ["3 broken.wav", "failed"],
      ["10 good.wav", "done"],
      ["deeper.wav", "failed"],
    ]);
    expect(items[1]!.error).toBe("This WAV can't be read.");
    expect(job).toMatchObject({ status: "done", message: "2 of 4 failed" });
    expect(svc().getSound(sounds[0]!)).toMatchObject({ name: "2 good", model: "import", parent_id: null });
  }, 30_000);

  it("converts a folder to files without touching the library", async () => {
    inFolder("Vault Door.wav", sound());
    inFolder("vault door!.wav", sound());
    const { items, export: out, sounds } = await batch({ folder: files, save: "files", preset_id: "godot", trim: true });
    expect(items.map((i) => i.files)).toEqual([["vault_door.wav"], ["vault_door_2.wav"]]);
    expect(sounds).toEqual([]);
    expect(svc().listSounds().total).toBe(0);
    expect(readdirSync(files)).toHaveLength(2);
    expect(readWav(join(out!.folder, "vault_door.wav")).sampleRate).toBe(44100);
    const res = await app.inject({ url: `/api/sound-exports/${out!.id}/download` });
    expect(res.statusCode).toBe(200);
    const manifest = JSON.parse(readFileSync(join(out!.folder, "manifest.json"), "utf-8"));
    expect(manifest.sounds[0]).toMatchObject({ file: "vault_door.wav", id: null, name: "vault door!" });
    expect(leftovers()).toEqual([]);
  }, 30_000);

  it("writes files as loud as it says, whatever the preset does to the channels", async () => {
    const mono = sound({ seconds: 2, quiet: 0 })[0]!;
    const other = mono.map((_, i) => 0.4 * Math.sin((2 * Math.PI * 1234 * i) / RATE));
    inFolder("1 same.wav", [mono, mono]);
    inFolder("2 apart.wav", [mono, other]);
    inFolder("3 mono.wav", [mono]);
    for (const channels of ["mono", "stereo"]) {
      const settings = { format: "wav", sample_rate: 48000, channels, peak_db: -1 };
      const { items, export: out } = await batch({ folder: files, save: "files", settings, loudness_lufs: -20 });
      for (const item of items) {
        const { audio, sampleRate } = readWav(join(out!.folder, item.files[0]!));
        expect(integratedLoudness(audio, sampleRate), `${item.name} as ${channels}`).toBeCloseTo(-20, 0);
        expect(item.lufs).toBeCloseTo(integratedLoudness(audio, sampleRate), 1);
      }
    }
  }, 30_000);

  it("puts its files in order when the server closes", async () => {
    const ids = Array.from({ length: 12 }, (_, i) => add(sound({ seconds: 3 }), `Take ${i}`));
    const { body } = await post({ sound_ids: ids, trim: true, save: "files", preset_id: "unity" });
    // Live, which what `get` returns is not.
    while (!(svc().jobs.get(body.id)!.result as unknown as BatchResult).items[1]!.files.length) await new Promise((r) => setTimeout(r, 2));
    await app.close();
    const job = svc().jobs.get(body.id)!;
    expect(job.status).toBe("cancelled");
    const { export: out, items } = job.result as unknown as BatchResult;
    expect(readdirSync(out!.folder).sort()).toEqual([...items.flatMap((i) => i.files), "manifest.json"].sort());
    expect(leftovers()).toEqual([]);
  }, 30_000);

  it("sends few events for many sounds, and no rows in the job list", async () => {
    const ids = Array.from({ length: 60 }, (_, i) => add(sound({ seconds: 0.2 }), `Tick ${i}`));
    const { body } = await post({ sound_ids: ids, trim: true });
    expect(body.result.items).toHaveLength(60);
    const began = performance.now();
    let events = 0;
    let last: Job | null = null;
    for await (const job of svc().jobs.subscribe(body.id)) {
      events++;
      last = job;
      if (job.status === "done") break;
    }
    expect(events).toBeLessThan(4 + (performance.now() - began) / 250);
    expect((last!.result as unknown as BatchResult).sounds).toHaveLength(60);
    const listed = (await app.inject({ url: "/api/jobs" })).json() as Job[];
    expect(listed.find((j) => j.id === body.id)).toMatchObject({ status: "done", result: null });
  }, 60_000);

  it("leaves no export folder when every file failed", async () => {
    inFolder("a.wav", [new Float32Array(0)]);
    const { export: out } = await batch({ folder: files, save: "files", preset_id: "unity" });
    expect(out).toBeNull();
    expect(readdirSync(join(dir, "data", "exports", "sounds"))).toEqual([]);
  }, 30_000);

  it.runIf(ffmpeg)("reads and writes the other formats with ffmpeg", async () => {
    inFolder("in.wav", sound());
    await runFfmpeg(["-y", "-i", join(files, "in.wav"), join(files, "a.mp3")]);
    writeFileSync(join(files, "b.mp3"), "#EXTM3U\n#EXTINF:1,\nhttp://127.0.0.1:9/x.ts\n");
    const settings = { format: "ogg", sample_rate: 48000 };
    const { items } = await batch({ folder: files, save: "files", settings });
    expect(items.map((i) => [i.name, i.status, i.files])).toEqual([
      ["a.mp3", "done", ["a.ogg"]],
      ["b.mp3", "failed", []],
      ["in.wav", "done", ["in.ogg"]],
    ]);
    expect(leftovers()).toEqual([]);
  }, 60_000);

  it.runIf(ffmpeg)("reads a compressed WAV with ffmpeg", async () => {
    writeWav(join(dir, "in.wav"), sound(), RATE);
    await runFfmpeg(["-y", "-i", join(dir, "in.wav"), "-c:a", "adpcm_ms", join(files, "adpcm.wav")]);
    writeFileSync(join(files, "broken.wav"), "no");
    const { items } = await batch({ folder: files, trim: true });
    expect(items.map((i) => [i.status, i.error])).toEqual([["done", null], ["failed", "This WAV can't be read."]]);
    expect(items[0]!.trimmed_s).toBeCloseTo(0.98, 1);
  }, 30_000);

  it("stops when cancelled, and keeps what was finished", async () => {
    const ids = Array.from({ length: 12 }, (_, i) => add(sound({ seconds: 3 }), `Take ${i}`));
    const { body } = await post({ sound_ids: ids, trim: true, save: "files", preset_id: "unity" });
    while (!(svc().jobs.get(body.id)!.result as unknown as BatchResult | null)?.items[1]?.files.length) {
      await new Promise((r) => setTimeout(r, 2));
    }
    svc().jobs.cancel(body.id);
    const job = await ended(body.id);
    const { items, export: out } = job.result as unknown as BatchResult;
    expect(job.status).toBe("cancelled");
    expect(items[0]!.status).toBe("done");
    expect(items.at(-1)!.status).toBe("waiting");
    expect(items.some((i) => i.status === "running")).toBe(false);
    const made = items.flatMap((i) => i.files);
    expect(readdirSync(out!.folder).sort()).toEqual([...made, "manifest.json"].sort());
  }, 30_000);

  it("answers other requests while it works", async () => {
    const ids = Array.from({ length: 3 }, (_, i) => add(sound({ seconds: 20 }), `Long ${i}`));
    const { body } = await post({ sound_ids: ids, repair: true, loudness_lufs: -16 });
    let slowest = 0;
    while (svc().jobs.get(body.id)!.status !== "done") {
      const began = performance.now();
      await app.inject({ url: "/api/health" });
      slowest = Math.max(slowest, performance.now() - began);
      await new Promise((r) => setTimeout(r, 5));
    }
    expect(slowest).toBeLessThan(1000);
  }, 60_000);

  describe("split", () => {
    beforeEach(() => {
      vi.spyOn(svc(), "separatorFor").mockResolvedValue("htdemucs");
      vi.spyOn(svc(), "separateFile").mockImplementation(async (handle, _model, path) => {
        handle.progress(0.5, "Separating stems", "generating");
        if (readWav(path).audio[0]!.length > 2 * RATE) throw new Error("out of memory");
        const stem = (stemName: string) => ({ stemName, audio: { audio: sound({ quiet: 0 }), sampleRate: RATE } });
        return { write: [stem("vocals"), stem("drums")], rest: [] } as never;
      });
    });

    it("files stems under the sound", async () => {
      const id = add(sound({ quiet: 0 }), "Song");
      const { items, sounds } = await batch({ sound_ids: [id], split: {} });
      expect(items[0]!.sounds).toEqual(sounds);
      expect(sounds.map((s) => svc().getSound(s)).map((s) => [s!.name, s!.parent_id])).toEqual([
        ["Song (vocals)", id],
        ["Song (drums)", id],
      ]);
    });

    it("brings a file in with its stems, and takes it out again when the split fails", async () => {
      inFolder("a.wav", sound({ quiet: 0 }));
      inFolder("b.wav", sound({ seconds: 3 }));
      const { items } = await batch({ folder: files, split: {} });
      expect(items.map((i) => [i.status, i.sounds.length, i.error])).toEqual([["done", 3, null], ["failed", 0, "out of memory"]]);
      expect(svc().listSounds().items.map((s) => s.name).sort()).toEqual(["a", "a (drums)", "a (vocals)"]);
    });

    it("keeps none of a sound's stems in the library when one can't be saved", async () => {
      const a = add(sound({ quiet: 0 }), "Song");
      inFolder("file.wav", sound({ quiet: 0 }));
      const insert = svc().db.insertSound.bind(svc().db);
      vi.spyOn(svc().db, "insertSound").mockImplementation((s, ...rest) => {
        if (s.name?.endsWith("(drums)")) throw new Error("disk full");
        return insert(s, ...rest);
      });
      for (const from of [{ sound_ids: [a] }, { folder: files }]) {
        const { items } = await batch({ ...from, split: {} });
        expect(items[0]).toMatchObject({ status: "failed", error: "disk full", sounds: [] });
      }
      expect(svc().listSounds().items.map((s) => s.name)).toEqual(["Song"]);
      expect(readdirSync(svc().config.paths.sounds)).toEqual([`${a}.wav`]);
    }, 30_000);

    it("names stems apart when files are named by id", async () => {
      const a = add(sound({ quiet: 0 }), "Song");
      const settings = { format: "wav", sample_rate: 44100, naming: "{id}" };
      const { items } = await batch({ sound_ids: [a], split: {}, save: "files", settings });
      expect(items[0]!.files).toEqual([`${a}_vocals.wav`, `${a}_drums.wav`]);
    }, 30_000);

    it("keeps none of a sound's stems when one can't be written", async () => {
      const a = add(sound({ quiet: 0 }), "Song");
      const real = ExportFolder.prototype.add;
      let n = 0;
      vi.spyOn(ExportFolder.prototype, "add").mockImplementation(function (this: ExportFolder, ...args) {
        if (++n === 2) throw new Error("disk full");
        return real.apply(this, args);
      });
      const { items, export: out } = await batch({ sound_ids: [a], split: {}, save: "files", preset_id: "unity" });
      expect(items[0]).toMatchObject({ status: "failed", error: "disk full", files: [] });
      expect(out).toBeNull();
      expect(readdirSync(join(dir, "data", "exports", "sounds"))).toEqual([]);
    }, 30_000);

    it("writes stems as files", async () => {
      inFolder("a.wav", sound({ quiet: 0 }));
      const { items } = await batch({ folder: files, split: {}, save: "files", preset_id: "unreal" });
      expect(items[0]!.files).toEqual(["AVocals.wav", "ADrums.wav"]);
      expect(svc().listSounds().total).toBe(0);
    }, 30_000);
  });

  it("refuses what makes no sense before it starts", async () => {
    const id = add(sound(), "Door");
    const status = async (payload: object) => (await post(payload)).status;
    expect(await status({ trim: true })).toBe(422);
    expect(await status({ sound_ids: [id], folder: files, trim: true })).toBe(422);
    expect(await status({ sound_ids: [id] })).toBe(422);
    expect(await status({ sound_ids: [id], split: {}, trim: true })).toBe(422);
    expect(await status({ sound_ids: [id], trim: true, preset_id: "godot" })).toBe(422);
    expect(await status({ sound_ids: [id], save: "files" })).toBe(422);
    expect(await status({ sound_ids: [id], trim: true, louder: 1 })).toBe(422);
    expect(await status({ sound_ids: ["nope"], trim: true })).toBe(400);
    expect(await status({ sound_ids: [id], save: "files", preset_id: "nope" })).toBe(404);
    expect(await status({ folder: join(dir, "missing"), trim: true })).toBe(400);
    expect(await status({ folder: files, trim: true })).toBe(400);
    expect(await status({ sound_ids: [id], split: {} })).toBe(400);
    expect(svc().jobs.list()).toEqual([]);
  });

  it("reads no folder on a server that may not", async () => {
    vi.spyOn(svc(), "capabilities", "get").mockReturnValue({ ...svc().capabilities, filesystem: false });
    inFolder("a.wav", sound());
    expect((await post({ folder: files, trim: true })).status).toBe(403);
  });

  it("runs over MCP", async () => {
    const id = add(sound(), "Door");
    const mcp = buildMcp(() => svc());
    const client = new Client({ name: "test", version: "0" });
    const [a, b] = InMemoryTransport.createLinkedPair();
    await Promise.all([mcp.connect(a), client.connect(b)]);
    const call = async (args: object) =>
      (await client.callTool({ name: "mirli.batch_sounds", arguments: args as never })) as { isError?: boolean; content: { text: string }[] };
    const made = JSON.parse((await call({ sound_ids: [id], trim: true })).content[0]!.text);
    expect(made).toMatchObject({ status: "done", folder: null, items: [{ name: "Door", status: "done" }] });
    expect(existsSync(made.items[0].sounds[0].path)).toBe(true);
    const files = JSON.parse((await call({ sound_ids: [id], preset: "godot" })).content[0]!.text);
    expect(existsSync(files.items[0].files[0])).toBe(true);
    const bad = await call({ sound_ids: [id] });
    expect(bad.isError).toBe(true);
    expect(bad.content[0]!.text).toContain("Pick at least one of");
    await client.close();
  }, 30_000);
});

/**
 * Mastering, measured: every preset on several kinds of signal, read back
 * with meters that are not the ones the mastering chain steers by.
 */

import { access, mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { FastifyInstance } from "fastify";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { MASTER_CHARACTERS as APP_CHARACTERS, MASTER_LOUDNESS as APP_LOUDNESS, matchedGains } from "@/lib/mastering";
import { buildMcp } from "../src/mcp/server.js";
import { buildApp } from "../src/app.js";
import { type Audio, fft, integratedLoudness, readWav, truePeak } from "../src/audio/dsp.js";
import { prng } from "../src/audio/master.js";
import { CancelledJob } from "../src/errors.js";
import { loudnessRange, masterMusic, masterPresets } from "../src/audio/music-master.js";
import { runMusicMaster } from "../src/audio/music-master-worker.js";
import { Config } from "../src/config.js";
import { MASTER_CHARACTERS, MASTER_LOUDNESS, type Sound } from "../src/schemas.js";
import type { MirliService } from "../src/service.js";
import type { SoundExport } from "../src/soundExport/index.js";

const RATE = 44_100;
const db = (v: number) => 20 * Math.log10(v);

/** A stand-in for a song: bass, chords, noise hats and a kick, in stereo. */
function song(seconds: number, peakDb: number, drive = 1): Audio {
  const rand = prng(5);
  const n = Math.round(seconds * RATE);
  const l = new Float32Array(n);
  const r = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / RATE;
    const beat = t % 0.5;
    const kick = Math.sin(2 * Math.PI * (45 + 80 * Math.exp(-beat * 30)) * beat) * Math.exp(-beat * 9);
    const bass = 0.5 * Math.sin(2 * Math.PI * 82.4 * t);
    let chord = 0;
    for (const f of [329.6, 415.3, 493.9, 1318]) chord += 0.12 * Math.sin(2 * Math.PI * f * t);
    const wide = 0.1 * Math.sin(2 * Math.PI * 660 * t + 1);
    const hat = (t + 0.25) % 0.5;
    const noise = () => (rand() * 2 - 1) * (0.25 * Math.exp(-hat * 40) + 0.02);
    // A verse and a chorus, so there is some loudness range.
    const section = t % 8 < 4 ? 0.5 : 1;
    l[i] = Math.tanh(drive * section * (kick + bass + chord + wide + noise()));
    r[i] = Math.tanh(drive * section * (kick + bass + chord - wide + noise()));
  }
  let peak = 0;
  for (const ch of [l, r]) for (const v of ch) peak = Math.max(peak, Math.abs(v));
  const g = 10 ** (peakDb / 20) / peak;
  return [l.map((v) => v * g), r.map((v) => v * g)];
}

function noise(seconds: number, level: number): Audio {
  const rand = prng(9);
  return [0, 1].map(() => Float32Array.from({ length: seconds * RATE }, () => (rand() * 2 - 1) * level));
}

const tone = (seconds: number, hz: number, level: number, rate = RATE): Float32Array =>
  Float32Array.from({ length: Math.round(seconds * rate) }, (_, i) => level * Math.sin((2 * Math.PI * hz * i) / rate));

const SIGNALS: Record<string, Audio> = {
  "a song": song(12, -3),
  "a hot, clipped song": song(12, 0, 6),
  "a very quiet song": song(12, -45),
  "white noise": noise(6, 0.5),
  "a mono song": [song(8, -6)[0]],
};

/** True peak at 16x with a 64-point sinc: finer than either meter in the
 *  server, so it catches what a 4x meter lets through. */
function fineTruePeakDb(audio: Audio): number {
  const half = 32;
  const kernels = Array.from({ length: 16 }, (_, p) =>
    Float64Array.from({ length: 2 * half }, (_, k) => {
      const x = p / 16 - (k - half + 1);
      const w = Math.abs(x) >= half ? 0 : Math.cos((Math.PI * x) / (2 * half)) ** 2;
      return (x === 0 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x)) * w;
    }),
  );
  let peak = 0;
  for (const ch of audio) {
    for (let i = half; i < ch.length - half; i++) {
      if (Math.max(Math.abs(ch[i]), Math.abs(ch[i + 1])) < 0.6) continue;
      for (const k of kernels) {
        let acc = 0;
        for (let j = 0; j < k.length; j++) acc += k[j] * ch[i + j - half + 1];
        peak = Math.max(peak, Math.abs(acc));
      }
    }
  }
  return db(peak);
}

/** Share of energy in a band, in dB relative to the whole. */
function bandDb(audio: Audio, lowHz: number, highHz: number): number {
  const size = 65536;
  let band = 0;
  let all = 0;
  for (const ch of audio) {
    for (let at = 0; at + size <= ch.length; at += size) {
      const re = Float64Array.from(ch.subarray(at, at + size), (v, i) => v * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / size)));
      const im = new Float64Array(size);
      fft(re, im, false);
      for (let k = 1; k < size / 2; k++) {
        const e = re[k] ** 2 + im[k] ** 2;
        const hz = (k * RATE) / size;
        all += e;
        if (hz >= lowHz && hz < highHz) band += e;
      }
    }
  }
  return 10 * Math.log10(band / all);
}

describe("every preset", () => {
  for (const [name, input] of Object.entries(SIGNALS)) {
    it(`holds the ceiling and lands on target for ${name}`, () => {
      const targets = Object.fromEntries(masterPresets().loudness.map((l) => [l.id, l.target_lufs]));
      for (const character of MASTER_CHARACTERS) {
        for (const loudness of MASTER_LOUDNESS) {
          const label = `${character}/${loudness}`;
          const { audio, mastering } = masterMusic(input, RATE, { character, loudness });
          expect(fineTruePeakDb(audio), `${label} true peak`).toBeLessThanOrEqual(-1);
          expect(db(truePeak(audio)), `${label} true peak`).toBeLessThanOrEqual(-1);
          expect(mastering.true_peak_db).toBeLessThanOrEqual(-1);
          const lufs = integratedLoudness(audio, RATE);
          expect(Math.abs(lufs - targets[loudness]), `${label} at ${lufs} LUFS`).toBeLessThanOrEqual(0.5);
          expect(Math.abs(lufs - mastering.lufs)).toBeLessThanOrEqual(0.06);
          // Same layout and length, or the comparison could not switch in time.
          expect(audio.map((c) => c.length)).toEqual(input.map((c) => c.length));
        }
      }
    }, 120_000);
  }
});

describe("the characters", { timeout: 120_000 }, () => {
  const make = (input: Audio) =>
    Object.fromEntries(
      MASTER_CHARACTERS.map((character) => [character, masterMusic(input, RATE, { character, loudness: "medium" }).audio]),
    ) as Record<(typeof MASTER_CHARACTERS)[number], Audio>;

  it("differ in spectral balance: warm is darkest, bright is brightest", () => {
    for (const input of [SIGNALS["a song"], SIGNALS["a hot, clipped song"], SIGNALS["white noise"]]) {
      const m = make(input);
      const tilt = (a: Audio) => bandDb(a, 6000, 20000) - bandDb(a, 30, 180);
      expect(tilt(m.balanced) - tilt(m.warm)).toBeGreaterThan(2);
      expect(tilt(m.bright) - tilt(m.balanced)).toBeGreaterThan(2);
    }
  });

  it("widen the image without touching the bass in it", () => {
    const m = make(SIGNALS["a song"]);
    const width = (a: Audio) => {
      let side = 0;
      let mid = 0;
      for (let i = 0; i < a[0].length; i++) {
        side += (a[0][i] - a[1][i]) ** 2;
        mid += (a[0][i] + a[1][i]) ** 2;
      }
      return 10 * Math.log10(side / mid);
    };
    expect(width(m.bright)).toBeGreaterThan(width(m.warm) + 0.5);
  });

  it("stay in time with the original", () => {
    const input = SIGNALS["a song"];
    const { audio } = masterMusic(input, RATE, { character: "balanced", loudness: "low" });
    const match = (lag: number) => {
      let sum = 0;
      for (let i = RATE; i < 5 * RATE; i++) sum += input[0][i] * audio[0][i + lag];
      return sum;
    };
    const best = Array.from({ length: 401 }, (_, i) => i - 200).reduce((a, b) => (match(b) > match(a) ? b : a));
    // Filters turn phase a little; a real delay would be hundreds of samples.
    expect(Math.abs(best)).toBeLessThanOrEqual(8);
  });
});

describe("the app's side", { timeout: 120_000 }, () => {
  it("offers the same presets", () => {
    expect(masterPresets()).toMatchObject({ characters: APP_CHARACTERS, loudness: APP_LOUDNESS });
  });

  it("compares the two at one loudness, by turning the louder one down", () => {
    const input = SIGNALS["a song"];
    const { audio, mastering } = masterMusic(input, RATE, { character: "bright", loudness: "high" });
    const gains = matchedGains(mastering);
    const heard = (a: Audio, g: number) => integratedLoudness(a.map((ch) => ch.map((v) => v * g)), RATE);
    expect(Math.abs(heard(input, gains.original) - heard(audio, gains.master))).toBeLessThanOrEqual(0.15);
    expect(Math.max(gains.original, gains.master)).toBe(1);
  });
});

it("refuses silence and clips too short to measure", () => {
  const settings = { character: "warm", loudness: "low" } as const;
  expect(() => masterMusic([new Float32Array(RATE)], RATE, settings)).toThrow(/silent or too short/);
  expect(() => masterMusic([tone(0.2, 440, 0.5)], RATE, settings)).toThrow(/silent or too short/);
});

describe("loudness range", { timeout: 120_000 }, () => {
  // The test signals of EBU Tech 3342, table 1: 1 kHz stereo tones, 20 s each.
  const steps = (...levels: number[]): Audio => {
    const ch = Float32Array.from(levels.flatMap((l) => Array.from(tone(20, 1000, 10 ** (l / 20), 48_000))));
    return [ch, ch];
  };
  it.each([
    [[-20, -30], 10],
    [[-20, -15], 5],
    [[-40, -20], 20],
    [[-50, -35, -20, -35, -50], 15],
  ])("reads %j dBFS as %d LU", (levels, expected) => {
    expect(Math.abs(loudnessRange(steps(...levels), 48_000)! - expected)).toBeLessThanOrEqual(1);
  });

  it("has no reading under 3 seconds", () => {
    expect(loudnessRange([tone(2, 1000, 0.5)], RATE)).toBeNull();
  });
});

describe("in the library", { timeout: 120_000 }, () => {
  let dir: string;
  let svc: MirliService;
  let app: FastifyInstance;
  let source: Sound;

  const finished = async (jobId: string) => {
    for (;;) {
      const job = svc.jobs.get(jobId)!;
      if (job.status === "error") throw new Error(job.error ?? "failed");
      if (job.status === "done") return job.result as { sounds: string[] };
      await new Promise((r) => setTimeout(r, 25));
    }
  };

  beforeAll(async () => {
    dir = await mkdtemp(join(tmpdir(), "mirli-master-"));
    app = buildApp(new Config(dir), { serveUi: false });
    await app.ready();
    svc = (app as unknown as { soundbox: MirliService }).soundbox;
    source = svc.importSound(song(5, -12), RATE, { name: "Song", source: "import", normalize: false });
  });
  afterAll(async () => {
    await app.close();
    await rm(dir, { recursive: true, force: true });
  });

  it("masters over MCP with the same presets", async () => {
    const client = new Client({ name: "test", version: "0" });
    const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
    await Promise.all([buildMcp(() => svc).connect(serverSide), client.connect(clientSide)]);
    try {
      const tool = (await client.listTools()).tools.find((t) => t.name === "mirli.master")!;
      const props = tool.inputSchema.properties as Record<string, { enum?: string[] }>;
      expect(props.character.enum).toEqual([...MASTER_CHARACTERS]);
      expect(props.loudness.enum).toEqual([...MASTER_LOUDNESS]);
      const res = (await client.callTool({
        name: "mirli.master",
        arguments: { sound_id: source.id, character: "warm", loudness: "low" },
      })) as { content: { text: string }[]; isError?: boolean };
      expect(res.isError, res.content[0].text).toBeFalsy();
      expect(res.content[0].text).toContain("true_peak_db");
      const missing = await client.callTool({ name: "mirli.master", arguments: { sound_id: "nope" } });
      expect(missing.isError).toBe(true);
    } finally {
      await client.close();
    }
  });

  it("lists the presets", async () => {
    const body = (await app.inject({ method: "GET", url: "/api/master/presets" })).json();
    expect(body.characters.map((c: { id: string }) => c.id)).toEqual(["warm", "balanced", "bright"]);
    expect(body.loudness.map((c: { id: string }) => c.id)).toEqual(["low", "medium", "high"]);
  });

  it("saves the master as a new sound with its readings", async () => {
    const res = await app.inject({
      method: "POST",
      url: `/api/sounds/${source.id}/master`,
      payload: { character: "bright", loudness: "high" },
    });
    expect(res.statusCode).toBe(202);
    const { sounds } = await finished(res.json().job_id);
    const master = (await app.inject({ method: "GET", url: `/api/sounds/${sounds[0]}` })).json() as Sound;
    expect(master).toMatchObject({ parent_id: source.id, name: "Song (bright master)", duration_s: source.duration_s });
    expect(master.mastering).toMatchObject({ character: "bright", loudness: "high", target_lufs: -11 });
    expect(master.mastering!.loudness_range).toEqual(expect.any(Number));
    // The file on disk, not the buffer it came from.
    const file = readWav(svc.absolutePath(master.id)!);
    expect(fineTruePeakDb(file.audio)).toBeLessThanOrEqual(-1);
    expect(Math.abs(integratedLoudness(file.audio, file.sampleRate) - master.mastering!.lufs)).toBeLessThan(0.1);
    expect(svc.getSound(source.id)!.mastering).toBeNull();
  }, 60_000);

  it("masters a studio mix and keeps the mix to compare with", async () => {
    const story = svc.createStory("Mix");
    svc.createSegment(story.id, { sound_id: source.id, text: "" } as Parameters<typeof svc.createSegment>[1]);
    const res = await app.inject({
      method: "POST",
      url: `/api/stories/${story.id}/export`,
      payload: { mastering: { character: "warm", loudness: "low" } },
    });
    const { sounds } = await finished(res.json().job_id);
    const [master, mix] = sounds.map((id) => svc.getSound(id)!);
    expect(master).toMatchObject({ name: "Mix (warm master)", parent_id: mix.id });
    expect(mix.mastering).toBeNull();

    const plain = await app.inject({ method: "POST", url: `/api/stories/${story.id}/export`, headers: { "x-soundbox": "1" } });
    expect((await finished(plain.json().job_id)).sounds).toHaveLength(1);
  }, 60_000);

  it("writes the mix to a file as well when asked", async () => {
    const story = svc.createStory("My mix");
    svc.createSegment(story.id, { sound_id: source.id, text: "" } as Parameters<typeof svc.createSegment>[1]);
    const post = (payload: object) =>
      app.inject({ method: "POST", url: `/api/stories/${story.id}/export`, payload });
    const job = await settled((await post({ file: "wav" })).json().job_id);
    const { file, sounds } = job.result as { file: SoundExport; sounds: string[] };
    expect(file.manifest.sounds).toMatchObject([{ file: "My mix.wav", id: sounds[0] }]);
    const out = readWav(join(file.folder, "My mix.wav"));
    expect(out.audio[0]!.every((v) => Math.abs(v) <= 1)).toBe(true);
    expect((await post({ file: "flac" })).statusCode).toBe(422);

    // It can't be written: the sound is kept, and the job says why there is no file.
    const exporter = await import("../src/soundExport/index.js");
    const spy = vi.spyOn(exporter, "exportSounds").mockRejectedValue(new Error("MP3 needs ffmpeg."));
    try {
      const failed = await settled((await post({ file: "mp3" })).json().job_id);
      expect(failed).toMatchObject({ status: "done", result: { file_error: expect.stringContaining("ffmpeg") } });
      expect(failed.result!.sounds).toHaveLength(1);
    } finally {
      spy.mockRestore();
    }
  }, 60_000);

  const settled = async (jobId: string) => {
    for (;;) {
      const job = svc.jobs.get(jobId)!;
      if (["done", "error", "cancelled"].includes(job.status)) return job;
      await new Promise((r) => setTimeout(r, 5));
    }
  };
  const wavs = async () => (await readdir(join(dir, "sounds"))).filter((f) => f.endsWith(".wav")).sort();
  const soundCount = () => svc.db.listSounds({ limit: 500 })[1];

  it.each([null, { character: "warm", loudness: "low" } as const])(
    "keeps nothing when cancelled while the file is written (master: %o)",
    async (mastering) => {
      const story = svc.createStory("Called off");
      svc.createSegment(story.id, { sound_id: source.id, text: "" } as Parameters<typeof svc.createSegment>[1]);
      const files = async () => await readdir(join(dir, "exports", "sounds")).catch(() => []);
      const before = [soundCount(), await wavs(), await files()];
      const exporter = await import("../src/soundExport/index.js");
      const real = exporter.exportSounds;
      const spy = vi.spyOn(exporter, "exportSounds").mockImplementation((...args) => {
        svc.jobs.cancel(job.id);
        return real(...args);
      });
      const job = svc.submitStoryExport(story.id, mastering, "wav");
      try {
        expect((await settled(job.id)).status).toBe("cancelled");
      } finally {
        spy.mockRestore();
      }
      expect([soundCount(), await wavs(), await files()]).toEqual(before);
    },
  );

  it("leaves no mix behind when a mastered export cannot be mastered", async () => {
    // Under the 0.4 s a loudness reading needs, so mastering throws.
    const blip = svc.importSound(song(0.2, -12), RATE, { name: "Blip", source: "import", normalize: false });
    const story = svc.createStory("Short");
    svc.createSegment(story.id, { sound_id: blip.id, text: "" } as Parameters<typeof svc.createSegment>[1]);
    const before = [soundCount(), await wavs()];
    const job = await settled(svc.submitStoryExport(story.id, { character: "warm", loudness: "low" }).id);
    expect(job).toMatchObject({ status: "error", error: expect.stringContaining("too short") });
    expect([soundCount(), await wavs()]).toEqual(before);
  });

  // With the file gone the worker fails to read it; with only the row gone it
  // succeeds, and the master would point at a sound that no longer exists.
  it.each([true, false])("fails cleanly when the original is deleted while mastering (file too: %s)", async (file) => {
    const doomed = svc.importSound(song(5, -12), RATE, { name: "Doomed", source: "import", normalize: false });
    const path = svc.absolutePath(doomed.id)!;
    const before = (await wavs()).filter((f) => !file || f !== `${doomed.id}.wav`);
    const id = svc.submitMaster(doomed.id, { character: "warm", loudness: "low" }).id;
    while (svc.jobs.get(id)!.phase !== "encoding") await new Promise((r) => setTimeout(r, 1));
    svc.db.deleteSound(doomed.id);
    if (file) await rm(path, { force: true });
    const job = await settled(id);
    expect(job).toMatchObject({ status: "error", error: expect.stringContaining("original was deleted") });
    expect(await wavs()).toEqual(before);
  });

  it("stops the worker when the job is cancelled", async () => {
    const target = join(dir, "cancelled.wav");
    const long = svc.importSound(song(60, -12), RATE, { name: "Long", source: "import", normalize: false });
    const aborter = new AbortController();
    const running = runMusicMaster(
      { source: svc.absolutePath(long.id)!, target, settings: { character: "warm", loudness: "high" } },
      aborter.signal,
    );
    const refused = expect(running).rejects.toBeInstanceOf(CancelledJob);
    setTimeout(() => aborter.abort(), 200);
    await refused;
    await expect(access(target)).rejects.toThrow();

    // And through the queue: the job ends cancelled with nothing added.
    const before = [soundCount(), await wavs()];
    const id = svc.submitMaster(long.id, { character: "warm", loudness: "high" }).id;
    while (svc.jobs.get(id)!.phase !== "encoding") await new Promise((r) => setTimeout(r, 1));
    svc.jobs.cancel(id);
    expect((await settled(id)).status).toBe("cancelled");
    expect([soundCount(), await wavs()]).toEqual(before);
  });

  it("answers 404 and 422 for a missing sound and an unknown preset", async () => {
    const post = (id: string, payload: object) => app.inject({ method: "POST", url: `/api/sounds/${id}/master`, payload });
    expect((await post("nope", { character: "warm" })).statusCode).toBe(404);
    expect((await post(source.id, { character: "crunchy" })).statusCode).toBe(422);
  });
});

/**
 * Clean-up of speech recordings: hum and echo measured against the recording
 * they were added to, and noise removal with a stand-in for audio.cpp.
 */

import { existsSync } from "node:fs";
import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { FastifyInstance } from "fastify";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { buildApp } from "../src/app.js";
import { findHum, reduceEcho, removeHum } from "../src/audio/clean.js";
import { runClean, runCleanJob } from "../src/audio/clean-worker.js";
import { type Audio, readWav, resampleAudio, writeWav } from "../src/audio/dsp.js";
import { prng } from "../src/audio/master.js";
import { NoiseRemover } from "../src/audio/noise-remover.js";
import { Config } from "../src/config.js";
import { CancelledJob } from "../src/errors.js";
import type { Sound } from "../src/schemas.js";
import type { MirliService } from "../src/service.js";

const RATE = 24_000;

/** A stand-in for a voice: short syllables with a moving pitch, and pauses. */
function voice(seconds: number, rate = RATE): Float32Array {
  const rand = prng(3);
  const out = new Float32Array(Math.round(seconds * rate));
  let at = 0;
  while (at < out.length) {
    const length = Math.round((0.12 + 0.15 * rand()) * rate);
    const from = 105 + 70 * rand();
    const glide = (rand() - 0.5) * 60;
    let phase = 0;
    for (let i = 0; i < length && at + i < out.length; i++) {
      const p = i / length;
      phase += (2 * Math.PI * (from + glide * p)) / rate;
      let v = 0;
      for (let h = 1; h <= 20; h++) v += Math.sin(phase * h) / h ** 1.2;
      out[at + i] = 0.12 * v * Math.sin(Math.PI * p);
    }
    at += length + Math.round((rand() < 0.2 ? 0.4 : 0.05) * rate);
  }
  return out;
}

/** How far `got` stands over its difference from `want`, in dB. */
function match(want: Float32Array, got: Float32Array): number {
  let dot = 0, power = 0;
  for (let i = 0; i < want.length; i++) {
    dot += want[i] * got[i];
    power += want[i] ** 2;
  }
  const g = dot / power;
  let signal = 0, rest = 0;
  for (let i = 0; i < want.length; i++) {
    signal += (g * want[i]) ** 2;
    rest += (got[i] - g * want[i]) ** 2;
  }
  return 10 * Math.log10(signal / (rest + 1e-20));
}

const withHum = (x: Float32Array, hz: number, rate = RATE): Float32Array =>
  x.map((v, i) => {
    let hum = 0;
    for (const [h, level] of [[1, 0.05], [2, 0.03], [3, 0.03], [5, 0.02]]) hum += level * Math.sin((2 * Math.PI * hz * h * i) / rate + h);
    return v + hum;
  });

describe("mains hum", { timeout: 120_000 }, () => {
  it.each([50, 60, 59.9])("finds %d Hz and takes it out of the voice", (hz) => {
    const clean = voice(9);
    const noisy = withHum(clean, hz);
    const hum = findHum([noisy], RATE)!;
    expect(Math.abs(hum.hz - hz)).toBeLessThanOrEqual(0.15);
    expect(hum.harmonics).toEqual(expect.arrayContaining([1, 2, 3, 5]));
    const [out] = removeHum([noisy], RATE, hum);
    expect(out).toHaveLength(noisy.length);
    expect(match(clean, out)).toBeGreaterThan(match(clean, noisy) + 8);
  });

  it.each([[50, 48_000], [60, 16_000], [59.95, 44_100]])("finds faint hum at %d Hz alone, sampled at %d, from the first moment", (hz, rate) => {
    const clean = voice(6, rate).map((v) => v * 0.5);
    const buzz = clean.map((_, i) => 0.01 * Math.sin((2 * Math.PI * hz * i) / rate + 1));
    const hum = findHum([clean.map((v, i) => v + buzz[i])], rate)!;
    expect(Math.abs(hum.hz - hz)).toBeLessThanOrEqual(0.05);
    // What is left of the hum itself, start and end included.
    const [left] = removeHum([buzz], rate, hum);
    const rms = (x: Float32Array) => Math.sqrt(x.reduce((sum, v) => sum + v * v, 0) / x.length);
    const edge = Math.round(0.05 * rate);
    expect(20 * Math.log10(rms(left) / rms(buzz))).toBeLessThan(-25);
    for (const part of [left.subarray(0, edge), left.subarray(-edge)]) expect(20 * Math.log10(rms(part) / rms(buzz))).toBeLessThan(-25);
  });

  it.each([[50, [5, 7]], [60, [5, 7]], [50, [2, 4, 6, 8]]])("finds %d Hz by harmonics %j alone", (hz, harmonics) => {
    const noisy = voice(9).map((v, i) => v + harmonics.reduce((sum, h) => sum + 0.03 * Math.sin((2 * Math.PI * hz * h * i) / RATE + h), 0));
    const hum = findHum([noisy], RATE)!;
    expect(Math.abs(hum.hz - hz)).toBeLessThanOrEqual(0.15);
    expect(hum.harmonics).toEqual(expect.arrayContaining(harmonics));
  });

  it("finds none in a clean voice, silence or a short clip", () => {
    expect(findHum([voice(9)], RATE)).toBeNull();
    expect(findHum([new Float32Array(9 * RATE)], RATE)).toBeNull();
    expect(findHum([withHum(voice(1), 50)], RATE)).toBeNull();
  });

  it.each([659.26, 587.33, 349.23])("takes a held note at %d Hz for a note", (hz) => {
    const note = Float32Array.from({ length: 9 * RATE }, (_, i) => 0.2 * Math.sin((2 * Math.PI * hz * i) / RATE));
    expect(findHum([note], RATE)).toBeNull();
  });
});

describe("resampling", () => {
  it.each([[44_100, 48_000], [48_000, 44_100], [24_000, 48_000], [48_000, 16_000], [22_050, 48_000]])("keeps a tone from %d to %d", (from, to) => {
    const tone = (rate: number) => Float32Array.from({ length: rate }, (_, i) => 0.5 * Math.sin((2 * Math.PI * 1000 * i) / rate));
    const [out] = resampleAudio([tone(from)], from, to);
    const want = tone(to);
    expect(out).toHaveLength(Math.ceil(from * (to / from)));
    expect(match(want.subarray(200, -200), out.subarray(200, -200))).toBeGreaterThan(60);
  });
});

it("resamples to the same length at every size", () => {
  for (let n = 140; n < 600; n++) {
    expect(resampleAudio([new Float32Array(n)], 44_100, 48_000)[0]).toHaveLength(Math.ceil(n * (48_000 / 44_100)));
  }
});

describe("room echo", { timeout: 120_000 }, () => {
  const rand = prng(11);
  const room = Float32Array.from({ length: Math.round(0.35 * RATE) }, (_, i) => (i ? 0.05 * (rand() * 2 - 1) * Math.exp((-6.9 * i) / (0.4 * RATE)) : 1));
  const inRoom = (x: Float32Array): Float32Array => {
    const out = new Float32Array(x.length);
    for (let k = 0; k < room.length; k++) for (let i = k; i < x.length; i++) out[i] += x[i - k] * room[k];
    return out;
  };

  it("is turned down, in a recording longer than one block too", () => {
    const clean = voice(20);
    const wet = inRoom(clean);
    const seen: number[] = [];
    const [out] = reduceEcho([wet], RATE, (f) => seen.push(f));
    expect(out).toHaveLength(wet.length);
    expect(match(clean, out)).toBeGreaterThan(match(clean, wet) + 1);
    expect(seen.at(-1)).toBe(1);
  });

  it("leaves silence silent and keeps very short clips", () => {
    expect(reduceEcho([new Float32Array(RATE)], RATE)[0].every((v) => v === 0)).toBe(true);
    const [out] = reduceEcho([voice(0.05)], RATE);
    expect(out).toHaveLength(Math.round(0.05 * RATE));
    expect(out.every(Number.isFinite)).toBe(true);
  });
});

describe("noise", () => {
  let dir: string;
  const progress = Object.assign(() => {}, {});
  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), "mirli-rnnoise-"));
    return () => rm(dir, { recursive: true, force: true });
  });

  /** audio.cpp's RNNoise without the model: 20 ms late, and nothing else. */
  const remover = (version: string | null, binary: string | null = "audiocpp_cli", delay = 960, fetching?: () => Promise<never>) => {
    const calls = { downloads: [] as string[], args: [] as string[][] };
    const made = new NoiseRemover(() => dir, {
      findBinary: async () => binary,
      runtimeVersion: async () => ({ version, older_than: null }),
      downloadToFile: async (url, dest, options) => {
        calls.downloads.push(url);
        if (fetching) await fetching();
        expect(options?.expectedSha256).toMatch(/^[0-9a-f]{64}$/);
        await writeFile(dest, Buffer.alloc(options!.expectedBytes!));
        return { bytes: 0, sha256: "", resumedFrom: 0, attempts: 1 };
      },
      runChild: async (_file, args) => {
        calls.args.push([...args]);
        const { audio, sampleRate } = readWav(args[args.indexOf("--audio") + 1]);
        expect(sampleRate).toBe(48_000);
        const late = new Float32Array(audio[0].length);
        late.set(audio[0].subarray(0, late.length - delay), delay);
        writeWav(args[args.indexOf("--out") + 1], [late], sampleRate);
        return "";
      },
    });
    return { made, calls };
  };

  const clean = async (made: NoiseRemover, input: Audio): Promise<Audio> => {
    const source = join(dir, "source.wav");
    const target = join(dir, "target.wav");
    writeWav(source, input, RATE);
    const first = runCleanJob({ step: "before", source, hum: false, echo: false, target, parts: join(dir, "ch") });
    const parts = await made.run(first.parts, new AbortController().signal, progress);
    runCleanJob({ step: "after", parts, frames: first.frames, sampleRate: first.sampleRate, target });
    const out = readWav(target);
    expect(out.sampleRate).toBe(RATE);
    return out.audio;
  };

  it.each([960, 0])("keeps length, channels and timing when audio.cpp answers %d samples late", async (late) => {
    const { made, calls } = remover("0.9.6", "audiocpp_cli", late);
    const input: Audio = [voice(2), voice(2).map((v) => v * 0.5)];
    expect(made.status().installed).toBe(false);
    const out = await clean(made, input);
    expect(out.map((ch) => ch.length)).toEqual(input.map((ch) => ch.length));
    for (const c of [0, 1]) expect(match(input[c], out[c])).toBeGreaterThan(25);
    expect(made.status().installed).toBe(true);
    await clean(made, [input[0]]);
    expect(calls.downloads).toHaveLength(1);
    expect(calls.args).toHaveLength(3);
    expect(calls.args[0].join(" ")).toContain("--load-option utility=rnnoise --backend cpu");
  });

  it("counts a download that was stopped as cancelled, and a broken one as failed", async () => {
    for (const stopped of [true, false]) {
      const abort = new AbortController();
      const { made } = remover("0.9.6", "audiocpp_cli", 0, async () => {
        if (stopped) abort.abort();
        throw new DOMException("This operation was aborted", "AbortError");
      });
      const running = made.run(["in.wav"], abort.signal, progress);
      if (stopped) await expect(running).rejects.toBeInstanceOf(CancelledJob);
      else await expect(running).rejects.toThrow("This operation was aborted");
    }
  });

  it("tells the window whether audio.cpp can do it", async () => {
    expect(await remover("0.9.6").made.info()).toMatchObject({ installed: false, runtime: "ready" });
    expect(await remover("0.7.3").made.info()).toMatchObject({ runtime: "outdated" });
    expect(await remover("0.9.6", null).made.info()).toMatchObject({ runtime: "missing" });
  });

  it("says what is missing before it downloads anything", async () => {
    for (const [r, message] of [
      [remover("0.9.6", null), /needs audio\.cpp\. Install/],
      [remover("0.7.3"), /0\.8\.0 or newer.*0\.7\.3/],
    ] as const) {
      await expect(r.made.run(["in.wav"], new AbortController().signal, progress)).rejects.toThrow(message);
      expect(r.calls.downloads).toEqual([]);
    }
  });
});

describe("in the library", { timeout: 120_000 }, () => {
  let dir: string;
  let app: FastifyInstance;
  let svc: MirliService;
  let source: Sound;
  const ended = async (jobId: string) => {
    for (;;) {
      const job = svc.jobs.get(jobId)!;
      if (["error", "done", "cancelled"].includes(job.status)) return job;
      await new Promise((r) => setTimeout(r, 25));
    }
  };
  const clean = (id: string, payload: object = {}) => app.inject({ method: "POST", url: `/api/sounds/${id}/clean`, payload });

  beforeAll(async () => {
    dir = await mkdtemp(join(tmpdir(), "mirli-clean-test-"));
    app = buildApp(new Config(dir), { serveUi: false });
    await app.ready();
    svc = (app as unknown as { soundbox: MirliService }).soundbox;
    source = svc.importSound([withHum(voice(9), 50)], RATE, { name: "Interview", source: "import", normalize: false });
  });
  afterAll(async () => {
    await app.close();
    await rm(dir, { recursive: true, force: true });
  });

  it("saves the clean version beside the original", async () => {
    const res = await clean(source.id, { noise: false, hum: true, echo: true });
    expect(res.statusCode).toBe(202);
    const job = await ended(res.json().job_id);
    expect(job.error ?? null).toBeNull();
    const result = job.result as { sounds: string[]; hum_hz: number };
    expect(result.hum_hz).toBeCloseTo(50, 0);
    const made = svc.getSound(result.sounds[0])!;
    expect(made).toMatchObject({ name: "Interview (cleaned)", parent_id: source.id, sample_rate: RATE, duration_s: source.duration_s });
    expect(findHum(readWav(svc.absolutePath(made.id)!).audio, RATE)).toBeNull();
    expect(svc.getSound(source.id)!.name).toBe("Interview");
  });

  it("says so when there was no hum to remove", async () => {
    const plain = svc.importSound([voice(9)], RATE, { name: "Plain", source: "import", normalize: false });
    const job = await ended((await clean(plain.id, { noise: false })).json().job_id);
    expect(job.error).toContain("No hum found");
    const short = svc.importSound([voice(0.6)], RATE, { name: "Short", source: "import", normalize: false });
    for (const [part, message] of [["hum", "too short to remove hum"], ["echo", "too short to remove echo"]]) {
      const tried = await ended((await clean(short.id, { noise: false, hum: false, [part]: true })).json().job_id);
      expect(tried.error).toContain(message);
    }
    expect((await readdir(svc.config.paths.sounds)).filter((f) => f.endsWith(".wav"))).toHaveLength(svc.db.listSounds({})[1]);
  });

  it("does not remove noise where programs or downloads are off", async () => {
    const before = svc.capabilities;
    try {
      for (const off of ["local_models", "downloads"] as const) {
        Object.defineProperty(svc, "capabilities", { value: { ...before, [off]: false }, configurable: true });
        const res = await clean(source.id);
        expect(res.statusCode).toBe(400);
        expect(res.json().detail).toContain("can't remove noise");
      }
    } finally {
      Reflect.deleteProperty(svc, "capabilities");
    }
  });

  it("refuses nothing to do, unknown sounds and very long recordings", async () => {
    expect((await clean(source.id, { noise: false, hum: false })).statusCode).toBe(422);
    expect((await clean("nope")).statusCode).toBe(404);
    const real = svc.db.getSound.bind(svc.db);
    svc.db.getSound = (id) => ({ ...real(id)!, duration_s: 1801 });
    try {
      expect((await clean(source.id)).statusCode).toBe(400);
      // As many samples as 32 minutes of stereo at 48 kHz.
      svc.db.getSound = (id) => ({ ...real(id)!, duration_s: 960, sample_rate: 96_000, channels: 2 });
      const res = await clean(source.id);
      expect(res.statusCode).toBe(400);
      expect(res.json().detail).toContain("up to 15 minutes");
    } finally {
      svc.db.getSound = real;
    }
  });

  it("does not take a cleaned stem for a stem of that stem", async () => {
    const stem = svc.importSound([withHum(voice(9), 50)], RATE, { name: "Song (vocals)", source: "import", normalize: false });
    const real = { list: svc.listModels.bind(svc), sound: svc.db.getSound.bind(svc.db), all: svc.db.listSounds.bind(svc.db) };
    const asStem = (s: Sound): Sound => ({ ...s, model: "htdemucs" });
    svc.listModels = async () => [{ id: "htdemucs", task: "sep" }] as never;
    try {
      const job = await ended((await clean(stem.id, { noise: false })).json().job_id);
      const [copy] = (job.result as { sounds: string[] }).sounds;
      svc.db.getSound = (id) => { const s = real.sound(id); return s && asStem(s); };
      svc.db.listSounds = (q) => { const [items, total] = real.all(q); return [items.map(asStem), total]; };
      expect(svc.db.listSounds({ parent_id: stem.id })[0].map((s) => s.id)).toEqual([copy]);
      const stems = (svc as unknown as { existingStems(id: string): Promise<unknown[]> }).existingStems(stem.id);
      expect(await stems).toEqual([]);
    } finally {
      svc.listModels = real.list;
      svc.db.getSound = real.sound;
      svc.db.listSounds = real.all;
    }
  });

  it("says whether the noise model is here", async () => {
    expect((await app.inject({ method: "GET", url: "/api/clean" })).json()).toEqual({
      noise: { installed: false, size_bytes: 11_540_996, runtime: expect.stringMatching(/^(ready|missing|outdated)$/) },
    });
  });

  it("stops its worker when cancelled", async () => {
    const abort = new AbortController();
    const target = join(dir, "cancelled.wav");
    const running = runClean({ step: "before", parts: null, source: svc.absolutePath(source.id)!, target, hum: true, echo: true }, abort.signal);
    abort.abort();
    await expect(running).rejects.toBeInstanceOf(CancelledJob);
    expect(existsSync(target)).toBe(false);
  });
});

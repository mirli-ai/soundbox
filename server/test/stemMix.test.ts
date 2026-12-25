/**
 * Mixing a sound's stems on its own page (`src/stem-mix.ts`), driven over
 * HTTP: a split, a balance saved, the stems packed, and the same balance
 * handed to the studio. The separator is a stand-in that cuts a known track
 * into known parts, so every result can be measured against the parts.
 */

import { readdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { FastifyInstance } from "fastify";
import { unzipSync } from "fflate";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { buildApp } from "../src/app.js";
import * as dsp from "../src/audio/dsp.js";
import { Config } from "../src/config.js";
import { AudioCppModel } from "../src/models/audiocpp.js";
import type { Job, Sound, StoryTrack } from "../src/schemas.js";
import type { MirliService } from "../src/service.js";
import { audibleLevels, zipNames } from "../src/stem-mix.js";

const SEPARATOR = "audiocpp-htdemucs-sep";
const RATE = 44100;
const FRAMES = RATE / 2;

function tone(hz: number, amplitude: number): Float32Array {
  return Float32Array.from({ length: FRAMES }, (_, i) => amplitude * Math.sin((2 * Math.PI * hz * i) / RATE));
}

/** Stereo, each at its own level: the vocals loud, the bass ten times quieter. */
const PARTS: Record<string, dsp.Audio> = {
  vocals: [tone(440, 0.3), tone(440, 0.2)],
  drums: [tone(1500, 0.15), tone(1500, 0.15)],
  bass: [tone(80, 0.03), tone(80, 0.03)],
  other: [tone(700, 0.1), tone(900, 0.1)],
};

function sum(parts: dsp.Audio[], gains = parts.map(() => 1)): dsp.Audio {
  return [0, 1].map((ch) => {
    const out = new Float32Array(FRAMES);
    parts.forEach((p, n) => p[ch].forEach((v, i) => (out[i] += v * gains[n])));
    return out;
  });
}

/** The largest difference between any two samples. */
function worst(a: dsp.Audio, b: dsp.Audio): number {
  expect(a.map((c) => c.length)).toEqual(b.map((c) => c.length));
  let max = 0;
  a.forEach((channel, ch) => channel.forEach((v, i) => (max = Math.max(max, Math.abs(v - b[ch][i])))));
  return max;
}

const db = (gain: number): number => 10 ** (gain / 20);

/** Writing a 24-bit WAV moves a sample by up to 1.1e-6 (measured), once for each
 *  stem and once for the mix. This is -106 dBFS. */
const ROUNDING = 5e-6;

let app: FastifyInstance;
let svc: MirliService;
let dataDir: string;
let source: Sound;
let stems: Record<string, Sound>;

const audioOf = (sound: Sound): dsp.Audio => dsp.readWav(svc.absolutePath(sound.id)!).audio;

async function finished(jobId: string): Promise<Job> {
  for (;;) {
    const job = (await app.inject({ url: `/api/jobs/${jobId}` })).json() as Job;
    if (job.status === "done") return job;
    if (job.status === "error" || job.status === "cancelled") throw new Error(job.error ?? job.status);
    await new Promise((r) => setTimeout(r, 10));
  }
}

const saveMix = (levels: Record<string, unknown>[], id = source.id) =>
  app.inject({ method: "POST", url: `/api/sounds/${id}/stem-mix`, payload: { stems: levels } });

beforeAll(async () => {
  dataDir = await mkdtemp(join(tmpdir(), "mirli-stem-mix-"));
  app = buildApp(new Config(dataDir), { serveUi: false });
  await app.ready();
  svc = (app as unknown as { soundbox: MirliService }).soundbox;
  await svc.updateSettings({ enabled_audiocpp_models: [SEPARATOR] });
  vi.spyOn(svc.models, "load").mockResolvedValue(undefined as never);
  vi.spyOn(AudioCppModel.prototype, "separate").mockImplementation(async () =>
    Object.entries(PARTS).map(([stemName, audio]) => ({ stemName, audio: { audio, sampleRate: RATE } })),
  );

  source = svc.importSound(sum(Object.values(PARTS)), RATE, { name: "Song", source: "import", normalize: false });
  const split = await app.inject({
    method: "POST",
    url: "/api/separate",
    payload: { model: SEPARATOR, source_sound_id: source.id },
  });
  const job = await finished(split.json().job_id);
  stems = Object.fromEntries(
    (job.result!.sounds as string[]).map((id) => {
      const sound = svc.getSound(id)!;
      return [/\((.+)\)$/.exec(sound.name)![1], sound];
    }),
  );
});

afterAll(async () => {
  await app.close();
  vi.restoreAllMocks();
  await rm(dataDir, { recursive: true, force: true });
});

describe("a split", () => {
  it("writes each stem at the level it has in the track", () => {
    for (const [name, audio] of Object.entries(PARTS)) {
      expect(worst(audioOf(stems[name]), audio)).toBeLessThan(ROUNDING);
    }
  });
});

describe("which split is current", () => {
  it("is recorded on every stem of one split", () => {
    const ids = new Set(Object.values(stems).map((s) => s.split_id));
    expect(ids.size).toBe(1);
    expect([...ids][0]).toEqual(expect.any(String));
  });
});

describe("saving a mix", () => {
  it("at unity is the sum of the stems, and so the track they came from", async () => {
    const res = await saveMix(Object.values(stems).map((s) => ({ sound_id: s.id })));
    expect(res.statusCode).toBe(201);
    const mix = res.json() as Sound;
    expect(worst(audioOf(mix), sum(Object.values(stems).map(audioOf)))).toBeLessThan(ROUNDING);
    expect(worst(audioOf(mix), audioOf(source))).toBeLessThan(ROUNDING);
  });

  it("is a new sound linked to the original, which is left alone", async () => {
    const before = audioOf(source);
    const mix = (await saveMix([{ sound_id: stems.drums.id }])).json() as Sound;
    expect(mix).toMatchObject({ parent_id: source.id, name: "Song (mix)", model: "mix" });
    const children = (await app.inject({ url: `/api/sounds?parent_id=${source.id}` })).json().items as Sound[];
    expect(children.map((c) => c.id)).toContain(mix.id);
    expect(worst(audioOf(source), before)).toBe(0);
  });

  it("applies each fader and leaves muted stems out", async () => {
    const mix = (
      await saveMix([
        { sound_id: stems.vocals.id, muted: true },
        { sound_id: stems.drums.id, gain_db: -6 },
        { sound_id: stems.bass.id, gain_db: 6 },
        { sound_id: stems.other.id },
      ])
    ).json() as Sound;
    const expected = sum([PARTS.drums, PARTS.bass, PARTS.other], [db(-6), db(6), 1]);
    expect(worst(audioOf(mix), expected)).toBeLessThan(ROUNDING);
  });

  it("hears only the soloed stems, muted or not", async () => {
    const mix = (
      await saveMix([
        { sound_id: stems.vocals.id },
        { sound_id: stems.bass.id, soloed: true, muted: true },
      ])
    ).json() as Sound;
    expect(worst(audioOf(mix), PARTS.bass)).toBeLessThan(ROUNDING);
  });

  it("turns the whole mix down rather than clip it", async () => {
    const mix = (
      await saveMix([
        { sound_id: stems.vocals.id, gain_db: 12 },
        { sound_id: stems.drums.id, gain_db: 12 },
      ])
    ).json() as Sound;
    const loud = sum([PARTS.vocals, PARTS.drums], [db(12), db(12)]);
    const peak = Math.max(...loud.map((c) => c.reduce((m, v) => Math.max(m, Math.abs(v)), 0)));
    expect(peak).toBeGreaterThan(1);
    const scaled = loud.map((c) => c.map((v) => (v * 0.9885) / peak));
    expect(worst(audioOf(mix), scaled)).toBeLessThan(ROUNDING);
  });

  it("refuses silence, strangers, repeats and a missing source", async () => {
    const muted = await saveMix([{ sound_id: stems.vocals.id, muted: true }]);
    expect(muted.statusCode).toBe(400);
    expect(muted.json().detail).toMatch(/muted/);
    expect((await saveMix([{ sound_id: source.id }])).json().detail).toMatch(/not a stem of this sound/);
    const twice = [{ sound_id: stems.bass.id }, { sound_id: stems.bass.id }];
    expect((await saveMix(twice)).statusCode).toBe(422);
    expect((await saveMix([{ sound_id: stems.bass.id }], "nope")).statusCode).toBe(404);
  });
});

describe("downloading the stems", () => {
  it("zips each stem's WAV, byte for byte, and cleans up", async () => {
    const ids = Object.values(stems).map((s) => s.id);
    const res = await app.inject({ url: `/api/sounds/${source.id}/stems.zip?ids=${ids.join(",")}` });
    expect(res.statusCode).toBe(200);
    expect(res.headers["content-type"]).toBe("application/zip");
    expect(res.headers["content-disposition"]).toContain('filename="Song stems.zip"');
    const files = unzipSync(res.rawPayload);
    expect(Object.keys(files).sort()).toEqual(["bass.wav", "drums.wav", "other.wav", "vocals.wav"]);
    for (const name of Object.keys(PARTS)) {
      expect(worst(dsp.decodeWav(files[`${name}.wav`]).audio, audioOf(stems[name]))).toBe(0);
    }
    await vi.waitFor(async () => {
      expect((await readdir(svc.config.paths.cache)).filter((f) => f.endsWith(".zip"))).toEqual([]);
    });
  });

  it("takes a source name an emoji straddles the length limit of", async () => {
    const id = source.id;
    const rename = (name: string) => app.inject({ method: "PATCH", url: `/api/sounds/${id}`, payload: { name } });
    await rename(`${"x".repeat(119)}\u{1F3B5}`);
    const res = await app.inject({ url: `/api/sounds/${id}/stems.zip?ids=${stems.bass.id}` });
    await rename("Song");
    expect(res.statusCode).toBe(200);
    expect(res.headers["content-disposition"]).toContain(`${"x".repeat(119)}%F0%9F%8E%B5%20stems.zip`);
  });

  it("only packs stems of this sound", async () => {
    const res = await app.inject({ url: `/api/sounds/${source.id}/stems.zip?ids=${source.id}` });
    expect(res.statusCode).toBe(400);
    expect((await app.inject({ url: `/api/sounds/${source.id}/stems.zip` })).statusCode).toBe(400);
  });
});

describe("opening the stems in the studio", () => {
  it("puts each stem on a lane with its volume, mute and solo", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/stories/from-sound",
      payload: {
        sound_id: source.id,
        separate: true,
        levels: [
          { sound_id: stems.vocals.id, gain_db: -9 },
          { sound_id: stems.bass.id, gain_db: 3, soloed: true },
          { sound_id: stems.drums.id, muted: true },
        ],
      },
    });
    const { story_id, sounds } = (await finished(res.json().job_id)).result as { story_id: string; sounds: string[] };
    expect(sounds).toEqual([stems.vocals.id, stems.bass.id, stems.drums.id]);
    const tracks = (await app.inject({ url: `/api/stories/${story_id}/tracks` })).json() as StoryTrack[];
    expect(tracks.map(({ gain_db, muted, soloed }) => ({ gain_db, muted, soloed }))).toEqual([
      { gain_db: -9, muted: false, soloed: false },
      { gain_db: 3, muted: false, soloed: true },
      { gain_db: 0, muted: true, soloed: false },
    ]);
  });
});

describe("after a split that threw stems away", () => {
  it("still opens the whole set in the studio", async () => {
    const split = await app.inject({
      method: "POST",
      url: "/api/separate",
      payload: { model: SEPARATOR, source_sound_id: source.id, stems: { keep: ["vocals"], rest: "discard" } },
    });
    const [vocal] = (await finished(split.json().job_id)).result!.sounds as string[];
    expect(svc.getSound(vocal)!.split_id).toMatch(/:part$/);
    const res = await app.inject({
      method: "POST",
      url: "/api/stories/from-sound",
      payload: { sound_id: source.id, separate: true },
    });
    const { sounds } = (await finished(res.json().job_id)).result as { sounds: string[] };
    expect([...sounds].sort()).toEqual(Object.values(stems).map((s) => s.id).sort());
  });
});

describe("the rules on their own", () => {
  it("lets solo win over mute", () => {
    const level = (muted: boolean, soloed: boolean) => ({ muted, soloed });
    expect(audibleLevels([level(false, false), level(true, false)])).toEqual([level(false, false)]);
    expect(audibleLevels([level(false, false), level(true, true)])).toEqual([level(true, true)]);
  });

  it("gives every file in the zip a safe name of its own", () => {
    expect(zipNames(["Song (vocals)", "Song (Vocals)", "a/b:c", "..."])).toEqual([
      "vocals.wav",
      "Vocals 2.wav",
      "a_b_c.wav",
      "stem.wav",
    ]);
  });
});

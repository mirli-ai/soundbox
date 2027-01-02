import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { buildApp } from "../src/app.js";
import { type Audio, readWav, readWavPart, writeWav } from "../src/audio/dsp.js";
import { Config } from "../src/config.js";
import { buildMcp } from "../src/mcp/server.js";
import { measure, soundVector } from "../src/similar/features.js";
import { measureFile } from "../src/similar/worker.js";

const RATE = 44_100;
const N = (s: number): number => Math.round(s * RATE);

/** Repeatable noise, so a run never depends on luck. */
function noise(seconds: number, seed: number): Float32Array {
  let s = seed;
  return Float32Array.from({ length: N(seconds) }, () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x3fffffff - 1;
  });
}
const fade = (x: Float32Array, seconds: number): Float32Array => x.map((v, i) => v * Math.exp(-i / (seconds * RATE)));
const tone = (hz: number, seconds: number): Float32Array =>
  Float32Array.from({ length: N(seconds) }, (_, i) => 0.5 * Math.sin((2 * Math.PI * hz * i) / RATE));

/** A hit: noise that dies away, duller as `dull` rises. */
function hit(seed: number, dull = 0.7, seconds = 0.5): Audio {
  let last = 0;
  return [fade(noise(seconds, seed), 0.06).map((v) => (last = dull * last + (1 - dull) * v) * 0.8)];
}
const beep = (hz: number, seconds = 1): Audio => [tone(hz, seconds)];

const apart = (a: Audio, b: Audio, rateB = RATE): number => {
  const [x, y] = [soundVector(a, RATE)!, soundVector(b, rateB)!];
  return Math.hypot(...x.map((v, i) => v - y[i]!));
};

describe("what a sound is like", () => {
  it("does not change with its level, its channels or silence around it", () => {
    const a = hit(1);
    expect(apart(a, [a[0]!.map((v) => v * 0.05)])).toBeLessThan(0.1);
    expect(apart(a, [a[0]!, a[0]!])).toBeLessThan(0.1);
    const padded = new Float32Array(N(1.5));
    padded.set(a[0]!, N(0.7));
    expect(apart(a, [padded])).toBeLessThan(0.5);
  });

  it("hardly changes with the sample rate", () => {
    const half = Float32Array.from({ length: N(1) / 2 }, (_, i) => 0.5 * Math.sin((2 * Math.PI * 440 * i * 2) / RATE));
    expect(apart(beep(440), [half], RATE / 2)).toBeLessThan(1);
  });

  it("puts two hits nearer than a hit and a beep", () => {
    expect(apart(hit(1), hit(2))).toBeLessThan(2);
    expect(apart(hit(1), beep(880))).toBeGreaterThan(5);
  });

  it("has nothing to say about silence, and only finite numbers about anything else", () => {
    expect(soundVector([new Float32Array(N(1))], RATE)).toBeNull();
    expect(soundVector([new Float32Array(0)], RATE)).toBeNull();
    for (const audio of [[Float32Array.of(1)], beep(60, 0.01), hit(3, 0), beep(440, 35), [new Float32Array(N(1)).fill(0.5)]] as Audio[]) {
      expect(measure(audio, RATE)!.every(Number.isFinite)).toBe(true);
    }
  });
});

describe("a long file", () => {
  it("hears a sound whose channels cancel out", () => {
    const a = hit(1)[0]!;
    expect(apart([a], [a, a.map((v) => -v)])).toBeLessThan(0.1);
  });

  it("is measured by where its sound starts and ends, not by the silence around it", () => {
    const dir = mkdtempSync(join(tmpdir(), "similar-"));
    const at = (seconds: number, start: number, audio: Audio): Float32Array => {
      const path = join(dir, "a.wav");
      const long = new Float32Array(N(seconds));
      long.set(audio[0]!, N(start));
      writeWav(path, [long], RATE);
      return (measureFile({ path }) as { vector: Float32Array }).vector;
    };
    const far = (a: Float32Array, b: Float32Array): number => Math.hypot(...a.map((v, i) => v - b[i]!));
    const alone = soundVector(hit(1), RATE)!;
    for (const [seconds, start] of [[39, 0], [41, 0], [41, 40.2], [95, 39.8], [95, 85]] as const) {
      expect(far(at(seconds, start, hit(1)), alone), `${seconds} s, from ${start} s`).toBeLessThan(0.5);
    }
    // Real length still counts, past what is listened to.
    const long = soundVector(beep(440, 45), RATE)!;
    expect(far(at(60, 2, beep(440, 45)), long)).toBeLessThan(0.5);
    const silent = join(dir, "silent.wav");
    writeWav(silent, [new Float32Array(N(90))], RATE);
    expect(measureFile({ path: silent })).toEqual({ vector: null });
    rmSync(dir, { recursive: true, force: true });
  });

  it("is only called unreadable when the file is at fault", () => {
    const dir = mkdtempSync(join(tmpdir(), "similar-"));
    expect(measureFile({ path: join(dir, "gone.wav") })).toHaveProperty("failed");
    writeFileSync(join(dir, "bad.wav"), "not audio");
    expect(measureFile({ path: join(dir, "bad.wav") })).toEqual({ vector: null });
    const alloc = vi.spyOn(Buffer, "alloc").mockImplementation(() => {
      throw new RangeError("Array buffer allocation failed");
    });
    try {
      expect(measureFile({ path: join(dir, "bad.wav") })).toHaveProperty("failed");
    } finally {
      alloc.mockRestore();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("reads only the start, the same as the whole file has it", () => {
    const dir = mkdtempSync(join(tmpdir(), "similar-"));
    const path = join(dir, "a.wav");
    const left = tone(440, 2);
    writeWav(path, [left, left.map((v) => -v)], RATE);
    const whole = readWav(path);
    const start = readWavPart(path, 0.5)!;
    expect(start.whole).toBe(false);
    expect(start.sampleRate).toBe(RATE);
    expect(start.audio.map((ch) => ch.length)).toEqual([N(0.5), N(0.5)]);
    expect(start.audio[1]).toEqual(whole.audio[1]!.slice(0, N(0.5)));
    expect(readWavPart(path, 60)).toEqual({ ...whole, whole: true });
    expect(readWavPart(path, 60, N(1.5))!.audio[1]).toEqual(whole.audio[1]!.slice(N(1.5)));
    expect(readWavPart(path, 1, N(2))).toBeNull();
    rmSync(dir, { recursive: true, force: true });
  });
});

describe("finding similar sounds", () => {
  let dir: string;
  let app: ReturnType<typeof buildApp>;
  const add = (audio: Audio, name: string): string =>
    app.soundbox.importSound(audio, RATE, { name, source: "import", projectId: null }).id;
  const find = async (id: string, query = "") => {
    const res = await app.inject({ url: `/api/sounds/${id}/similar${query}` });
    return { status: res.statusCode, body: res.json() };
  };
  const names = (body: { items: { sound: { name: string } }[] }) => body.items.map((i) => i.sound.name);

  beforeEach(async () => {
    dir = mkdtempSync(join(tmpdir(), "similar-"));
    app = buildApp(new Config(dir));
    await app.ready();
  });
  afterEach(async () => {
    await app.close();
    rmSync(dir, { recursive: true, force: true });
  });

  it("lists the nearest first, and leaves out what is not alike", async () => {
    const id = add(hit(1), "Hit");
    add(hit(4, 0.95), "Duller hit");
    add(hit(2), "Same hit");
    add(beep(880), "Beep");
    await app.soundbox.similar.settled();
    const { body } = await find(id);
    expect(body).toMatchObject({ comparable: true, pending: 0 });
    expect(names(body)).toEqual(["Same hit", "Duller hit"]);
    expect(body.items[0].distance).toBeLessThan(body.items[1].distance);
    expect(names((await find(id, "?limit=1")).body)).toEqual(["Same hit"]);
  }, 30_000);

  it("answers before the library has been measured, and says how much is left", async () => {
    add(hit(2), "Same hit");
    const id = add(hit(1), "Hit");
    expect((await find(id)).body).toEqual({ comparable: true, pending: 1, items: [] });
    await app.soundbox.similar.settled();
    expect(names((await find(id)).body)).toEqual(["Same hit"]);
  }, 30_000);

  it("measures a sound saved after it started", async () => {
    app.soundbox.similar.start(0);
    const id = add(hit(1), "Hit");
    add(hit(2), "Same hit");
    await expect.poll(async () => names((await find(id)).body), { timeout: 20_000 }).toEqual(["Same hit"]);
  }, 30_000);

  it("leaves out its own versions unless asked, and anything in the trash", async () => {
    const id = add(hit(1), "Hit");
    const other = add(hit(2), "Same hit");
    const version = (await app.inject({ method: "POST", url: `/api/sounds/${id}/edit`, payload: { op: "gain", gain_db: -3 } })).json();
    await app.soundbox.similar.settled();
    expect(names((await find(id)).body)).toEqual(["Same hit"]);
    expect(names((await find(version.id)).body)).toEqual(["Same hit"]);
    expect((await find(id, "?related=true")).body.items[0].sound.id).toBe(version.id);
    await app.inject({ method: "DELETE", url: `/api/sounds/${other}`, headers: { "x-soundbox": "1" } });
    expect((await find(id)).body.items).toEqual([]);
    expect((await find(other)).status).toBe(404);
  }, 30_000);

  it("gets past silence, a broken file and a missing one", async () => {
    const silent = add([new Float32Array(N(0.5))], "Silence");
    const broken = add(hit(5), "Broken");
    const missing = add(hit(6), "Missing");
    writeFileSync(app.soundbox.absolutePath(broken)!, "not a wav");
    rmSync(app.soundbox.absolutePath(missing)!);
    const id = add(hit(1), "Hit");
    add(hit(2), "Same hit");
    await app.soundbox.similar.settled();
    expect(names((await find(id)).body)).toEqual(["Same hit"]);
    for (const none of [silent, broken, missing]) {
      expect((await find(none)).body).toEqual({ comparable: false, pending: 0, items: [] });
    }
  }, 30_000);

  it("finds a sound that starts late in a long file", async () => {
    const late = new Float32Array(N(46));
    late.set(hit(2)[0]!, N(45));
    const id = add(hit(1), "Hit");
    add([late], "Late");
    await app.soundbox.similar.settled();
    expect(names((await find(id)).body)).toEqual(["Late"]);
  }, 30_000);

  it("follows a profile switch, also in the middle of measuring", async () => {
    const svc = app.soundbox;
    for (let i = 0; i < 4; i++) add(hit(i + 1), `Hit ${i}`);
    svc.similar.start(0);
    await new Promise((r) => setTimeout(r, 20));
    await svc.switchProfile(svc.createProfile("Other").id);
    const id = add(hit(1), "Here");
    add(hit(2), "Same hit");
    await svc.similar.settled();
    expect(names((await find(id)).body)).toEqual(["Same hit"]);
    await svc.switchProfile("default");
    await svc.similar.settled();
    expect((await find(svc.listSounds().items[0]!.id)).body.items).toHaveLength(3);
  }, 30_000);

  it("closes at once while it rests between two sounds", async () => {
    const similar = app.soundbox.similar as unknown as { running: Promise<void> | null; rest(ms: number): Promise<void>; close(): Promise<void> };
    similar.running = similar.rest(600_000);
    await similar.close();
  });

  it("carries on after a database error", async () => {
    const { similar, db } = app.soundbox;
    const id = add(hit(1), "Hit");
    similar.start(60_000);
    db.sqlite.exec("ALTER TABLE sound_features RENAME TO gone");
    await similar.settled();
    db.sqlite.exec("ALTER TABLE gone RENAME TO sound_features");
    await similar.settled();
    expect((await find(id)).body).toMatchObject({ comparable: true, pending: 0 });
  }, 30_000);

  it("answers over MCP", async () => {
    const id = add(hit(1), "Hit");
    add(hit(2), "Same hit");
    const silent = add([new Float32Array(N(0.5))], "Silence");
    await app.soundbox.similar.settled();
    const server = buildMcp(() => app.soundbox);
    const client = new Client({ name: "test", version: "0" });
    const [a, b] = InMemoryTransport.createLinkedPair();
    await Promise.all([server.connect(a), client.connect(b)]);
    const ask = async (sound_id: string) =>
      (await client.callTool({ name: "mirli.find_similar_sounds", arguments: { sound_id } })) as {
        isError?: boolean;
        content: { text: string }[];
      };
    const found = JSON.parse((await ask(id)).content[0]!.text);
    expect(found).toMatchObject({ pending: 0, sounds: [{ name: "Same hit", distance: expect.any(Number), path: expect.any(String) }] });
    expect((await ask(silent)).content[0]!.text).toMatch(/silent/);
    expect((await ask("nope")).isError).toBe(true);
    await client.close();
  }, 30_000);

  it("says what is missing or out of range", async () => {
    expect((await find("nope")).status).toBe(404);
    expect((await find(add(hit(1), "Hit"), "?limit=0")).status).toBe(422);
  }, 30_000);
});

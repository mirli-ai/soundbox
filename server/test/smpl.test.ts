/** Loop points in WAV files: the `smpl` chunk's bytes, and what setting and
 *  clearing it does to the rest of the file. */

import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { readWav, writeWav } from "../src/audio/dsp.js";
import { encodeSmpl, readWavLoop, setWavLoop, wavFrames } from "../src/audio/smpl.js";

const SR = 48000;
let dir: string;
let path: string;

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "mirli-smpl-"));
  path = join(dir, "a.wav");
});
afterEach(() => rm(dir, { recursive: true, force: true }));

const write = (frames: number, channels = 1) =>
  writeWav(
    path,
    Array.from({ length: channels }, () => Float32Array.from({ length: frames }, (_, i) => Math.sin(i / 9) * 0.4)),
    SR,
  );

/** What Godot 4's `AudioStreamWAV::load_from_buffer` does with a file: walk
 *  the chunks to the end, padding odd ones, and for `smpl` skip ten words and
 *  read the type, `loop_begin` and `loop_end` as they are. */
function godotImport(b: Buffer): { type: number; begin: number; end: number } | null {
  let at = 12;
  let found = null;
  while (at + 8 <= b.length) {
    const size = b.readUInt32LE(at + 4);
    if (b.toString("latin1", at, at + 4) === "smpl") {
      const loop = at + 8 + 10 * 4;
      found = { type: b.readUInt32LE(loop), begin: b.readUInt32LE(loop + 4), end: b.readUInt32LE(loop + 8) };
    }
    at += 8 + size + (size & 1);
  }
  return found;
}

describe("smpl chunk", () => {
  it("has the documented layout, with an inclusive end", () => {
    const b = encodeSmpl({ start: 100, end: 48000 }, SR);
    expect(b.toString("latin1", 0, 4)).toBe("smpl");
    const words = Array.from({ length: 16 }, (_, i) => b.readUInt32LE(4 + i * 4));
    expect(b).toHaveLength(68);
    expect(words).toEqual([
      60, // chunk size
      0, 0, // manufacturer, product
      20833, // nanoseconds per sample
      60, 0, // unity note, pitch fraction
      0, 0, // SMPTE format, offset
      1, 0, // loops, sampler data
      0, 0, 100, 47999, 0, 0, // id, forward, start, end, fraction, play count
    ]);
  });

  // 24-bit mono with an odd frame count has an odd data size, so a pad byte.
  it.each([
    ["even mono", 4800, 1],
    ["odd mono", 4801, 1],
    ["odd stereo", 4801, 2],
  ])("round-trips on %s, and clearing puts back the same bytes", async (_name, frames, channels) => {
    write(frames, channels);
    const before = await readFile(path);
    const audio = readWav(path).audio;

    const size = setWavLoop(path, { start: 10, end: frames }, SR);
    const marked = await readFile(path);
    expect(size).toBe(marked.length);
    expect(marked.readUInt32LE(4)).toBe(marked.length - 8);
    expect(wavFrames(path)).toBe(frames);
    expect(readWavLoop(path)).toEqual({ start: 10, end: frames });
    expect(godotImport(marked)).toEqual({ type: 0, begin: 10, end: frames - 1 });
    expect(readWav(path).audio).toEqual(audio);

    // Again: replaced, not added to.
    expect(setWavLoop(path, { start: 20, end: 4000 }, SR)).toBe(size);
    expect(readWavLoop(path)).toEqual({ start: 20, end: 4000 });

    setWavLoop(path, null, SR);
    expect(readWavLoop(path)).toBeNull();
    expect((await readFile(path)).equals(before)).toBe(true);
  });

  it("does not touch a file with no loop to clear", async () => {
    write(4801);
    const before = await readFile(path);
    expect(setWavLoop(path, null, SR)).toBe(before.length);
    expect((await readFile(path)).equals(before)).toBe(true);
  });

  it("replaces a chunk another program wrote ahead of the audio", async () => {
    write(4800);
    const plain = await readFile(path);
    const chunk = encodeSmpl({ start: 1, end: 2 }, SR);
    const riff = Buffer.concat([plain.subarray(0, 36), chunk, plain.subarray(36)]);
    riff.writeUInt32LE(riff.length - 8, 4);
    await writeFile(path, riff);
    expect(readWavLoop(path)).toEqual({ start: 1, end: 2 });

    setWavLoop(path, { start: 5, end: 4000 }, SR);
    expect(readWavLoop(path)).toEqual({ start: 5, end: 4000 });
    expect(godotImport(await readFile(path))).toMatchObject({ begin: 5, end: 3999 });
    expect(wavFrames(path)).toBe(4800);
  });
});

import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterAll, describe, expect, it } from "vitest";
import wavefile from "wavefile";

import { decodeWav, writeWav, type Audio } from "../src/audio/dsp.js";

const { WaveFile } = wavefile;

/**
 * WAV reading and writing.
 *
 * decodeWav and writeWav read and write the common formats directly instead
 * of through wavefile, which took seconds per 30 s take. The direct paths
 * must give the same samples and the same bytes wavefile did, so every case
 * here is checked against wavefile itself. The one exception is 32-bit float
 * under WAVE_FORMAT_EXTENSIBLE, which wavefile misreads.
 */

const dir = mkdtempSync(join(tmpdir(), "soundbox-wav-io-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

/** Seeded so a failure reproduces. */
function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function noise(channels: number, frames: number, seed: number, scale = 1): Audio {
  const r = rng(seed);
  return Array.from({ length: channels }, () => {
    const ch = new Float32Array(frames);
    for (let i = 0; i < frames; i++) ch[i] = (r() * 2 - 1) * scale;
    return ch;
  });
}

/** Values that land on wavefile's edges: clamps, zeros, parseInt's exponent strings, NaN. */
function edges(): Audio {
  const v = [
    0, -0, 1, -1, 1.5, -1.5, 2, -2, 1e-7, -1e-7, 1e-13, -1e-13, 1.2e-38, -1.2e-38, 1e-45, -1e-45,
    0.5, -0.5, 1 / 8388607, -1 / 8388608, 0.9999999, -0.9999999, NaN, Infinity, -Infinity, 1e30, -1e30,
  ];
  const ch = Float32Array.from(v);
  return [ch, Float32Array.from(ch).reverse()];
}

/** The decoder before the direct path, kept here as the reference. */
function decodeWithWavefile(bytes: Uint8Array): { audio: Audio; sampleRate: number } {
  const wav = new WaveFile();
  wav.fromBuffer(Buffer.from(bytes));
  wav.toBitDepth("32f");
  const fmt = wav.fmt as { numChannels: number; sampleRate: number };
  const raw = wav.getSamples(false) as unknown as Float64Array | Float64Array[];
  const channels = fmt.numChannels === 1 ? [raw as Float64Array] : (raw as Float64Array[]);
  return { audio: channels.map((ch) => Float32Array.from(ch)), sampleRate: fmt.sampleRate };
}

/** The writer before the direct path, kept here as the reference. */
function encodeWithWavefile(audio: Audio, sampleRate: number): Uint8Array {
  const wav = new WaveFile();
  const channels = audio.map((ch) => Array.from(ch));
  wav.fromScratch(audio.length, sampleRate, "32f", channels.length === 1 ? channels[0] : channels);
  wav.toBitDepth("24");
  return wav.toBuffer();
}

/** A WAV at `depth` made by wavefile from float input. */
function wavefileAt(audio: Audio, sampleRate: number, depth: string): Uint8Array {
  const wav = new WaveFile();
  const channels = audio.map((ch) => Array.from(ch));
  wav.fromScratch(audio.length, sampleRate, "32f", channels.length === 1 ? channels[0] : channels);
  if (depth !== "32f") wav.toBitDepth(depth);
  return wav.toBuffer();
}

/** Rewrap a plain-PCM file's fmt chunk as WAVE_FORMAT_EXTENSIBLE. */
function asExtensible(bytes: Uint8Array): Uint8Array {
  const src = Buffer.from(bytes);
  expect(src.toString("latin1", 12, 16)).toBe("fmt ");
  const format = src.readUInt16LE(20);
  const fmtSize = src.readUInt32LE(16);
  const rest = src.subarray(20 + fmtSize);
  const fmt = Buffer.alloc(48);
  fmt.write("fmt ", 0, "latin1");
  fmt.writeUInt32LE(40, 4);
  src.copy(fmt, 8, 20, 36);
  fmt.writeUInt16LE(0xfffe, 8);
  fmt.writeUInt16LE(22, 24);
  fmt.writeUInt16LE(src.readUInt16LE(34), 26);
  fmt.writeUInt32LE(0, 28);
  fmt.writeUInt16LE(format, 32);
  Buffer.from([0, 0, 0, 0, 0x10, 0, 0x80, 0, 0, 0xaa, 0, 0x38, 0x9b, 0x71]).copy(fmt, 34);
  const out = Buffer.concat([src.subarray(0, 12), fmt, rest]);
  out.writeUInt32LE(out.length - 8, 4);
  return out;
}

/** Put an unknown chunk (odd size, so with a pad byte) before fmt and one before data. */
function withJunk(bytes: Uint8Array): Uint8Array {
  const src = Buffer.from(bytes);
  const junk = (id: string, n: number) => {
    const b = Buffer.alloc(8 + n + (n & 1), 0x5a);
    b.write(id, 0, "latin1");
    b.writeUInt32LE(n, 4);
    return b;
  };
  const fmtEnd = 20 + src.readUInt32LE(16);
  const out = Buffer.concat([
    src.subarray(0, 12),
    junk("JUNK", 13),
    src.subarray(12, fmtEnd),
    junk("LIST", 7),
    src.subarray(fmtEnd),
  ]);
  out.writeUInt32LE(out.length - 8, 4);
  return out;
}

/** A mono file around raw sample bytes. */
function pcm(format: number, bits: number, data: Buffer): Buffer {
  const head = float32Wav([new Float32Array(0)], 48000);
  head.writeUInt32LE(36 + data.length, 4);
  head.writeUInt16LE(format, 20);
  head.writeUInt32LE((48000 * bits) / 8, 28);
  head.writeUInt16LE(bits / 8, 32);
  head.writeUInt16LE(bits, 34);
  head.writeUInt32LE(data.length, 40);
  return Buffer.concat([head, data]);
}

/** A plain 32-bit float WAV, built by hand so a long one is quick to make. */
function float32Wav(audio: Audio, sampleRate: number): Buffer {
  const channels = audio.length;
  const frames = audio[0].length;
  const out = Buffer.alloc(44 + frames * channels * 4);
  out.write("RIFF", 0, "latin1");
  out.writeUInt32LE(out.length - 8, 4);
  out.write("WAVEfmt ", 8, "latin1");
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(3, 20);
  out.writeUInt16LE(channels, 22);
  out.writeUInt32LE(sampleRate, 24);
  out.writeUInt32LE(sampleRate * channels * 4, 28);
  out.writeUInt16LE(channels * 4, 32);
  out.writeUInt16LE(32, 34);
  out.write("data", 36, "latin1");
  out.writeUInt32LE(frames * channels * 4, 40);
  for (let i = 0, p = 44; i < frames; i++) for (let c = 0; c < channels; c++, p += 4) out.writeFloatLE(audio[c][i], p);
  return out;
}

function expectSame(a: { audio: Audio; sampleRate: number }, b: { audio: Audio; sampleRate: number }) {
  expect(a.sampleRate).toBe(b.sampleRate);
  expect(a.audio.length).toBe(b.audio.length);
  for (let c = 0; c < a.audio.length; c++) {
    expect(a.audio[c].length).toBe(b.audio[c].length);
    expect(Buffer.from(a.audio[c].buffer).equals(Buffer.from(b.audio[c].buffer))).toBe(true);
  }
}

/** Same samples, or the same error. */
function expectAlike(bytes: Uint8Array) {
  let want: { audio: Audio; sampleRate: number };
  try {
    want = decodeWithWavefile(bytes);
  } catch (exc) {
    expect(() => decodeWav(bytes)).toThrow((exc as Error).message);
    return;
  }
  expectSame(decodeWav(bytes), want);
}

describe("decodeWav", () => {
  const depths = ["8", "16", "24", "32", "32f", "64"];
  for (const depth of depths) {
    for (const channels of [1, 2, 3, 6]) {
      it(`reads ${depth}-bit, ${channels} ch the same as wavefile`, () => {
        const audio = noise(channels, 1001, channels * 100 + depths.indexOf(depth));
        const bytes = wavefileAt(audio, 44100, depth);
        expectSame(decodeWav(bytes), decodeWithWavefile(bytes));
      });
    }
  }

  // The wrapper changes the header only, so the samples have to be the plain
  // file's. wavefile itself gets 32-bit float wrong: it reads it as integers.
  for (const depth of ["16", "24", "32", "32f", "64"]) {
    for (const channels of [1, 2, 6]) {
      it(`reads ${depth}-bit, ${channels} ch wrapped in WAVE_FORMAT_EXTENSIBLE`, () => {
        const plain = wavefileAt(noise(channels, 777, 7), 96000, depth);
        expectSame(decodeWav(asExtensible(plain)), decodeWithWavefile(plain));
      });
    }
  }

  it("skips unknown chunks and their pad bytes", () => {
    const audio = noise(2, 640, 9);
    const plain = wavefileAt(audio, 22050, "24");
    expectSame(decodeWav(withJunk(plain)), decodeWithWavefile(plain));
  });

  it("reads a hand-built float file like wavefile", () => {
    const bytes = float32Wav(noise(2, 999, 12), 48000);
    expectSame(decodeWav(bytes), decodeWithWavefile(bytes));
  });

  it("reads a data chunk whose size was never filled in", () => {
    const audio = noise(1, 300, 10);
    const bytes = Buffer.from(wavefileAt(audio, 16000, "16"));
    bytes.writeUInt32LE(0xffffffff, 40);
    expectSame(decodeWav(bytes), decodeWithWavefile(wavefileAt(audio, 16000, "16")));
  });

  it("reads every 16-bit value like wavefile", () => {
    const bytes = pcm(1, 16, Buffer.from(Uint16Array.from({ length: 65536 }, (_, i) => i).buffer));
    expectSame(decodeWav(bytes), decodeWithWavefile(bytes));
  });

  it("reads powers of two and their neighbours like wavefile", () => {
    const floats: number[] = [];
    const ints: number[] = [];
    for (let e = -149; e < 128; e++) {
      for (const near of [1, 1 + 2 ** -23, 1 - 2 ** -24, 1 + 2 ** -25, 1 - 2 ** -26, 1 - 2 ** -52]) {
        floats.push(near * 2 ** e, -near * 2 ** e);
      }
    }
    floats.push(0, -0, Infinity, -Infinity, 3.4028235677973366e38, 1.7e308, 5e-324);
    for (let e = 0; e < 31; e++) for (const k of [-1, 0, 1]) ints.push(2 ** e + k, -(2 ** e) + k);
    for (const bytes of [
      pcm(3, 32, Buffer.from(Float32Array.from(floats).buffer)),
      pcm(3, 64, Buffer.from(Float64Array.from(floats).buffer)),
      pcm(1, 32, Buffer.from(Int32Array.from(ints).buffer)),
    ]) {
      expectSame(decodeWav(bytes), decodeWithWavefile(bytes));
    }
  });

  // Files a writer left odd, short or unfinished. Whatever wavefile makes of
  // them, an error included, is what decodeWav has to answer.
  for (const depth of ["8", "16", "24", "32f"]) {
    for (const channels of [1, 2]) {
      it(`treats damaged ${depth}-bit, ${channels} ch files like wavefile`, () => {
        const plain = Buffer.from(wavefileAt(noise(channels, 41, 13), 48000, depth));
        const dataSizeAt = plain.indexOf("data") + 4;
        const dataSize = plain.readUInt32LE(dataSizeAt);
        const resized = (size: number) => {
          const b = Buffer.concat([plain, Buffer.from("tail\x02\0\0\0xy", "latin1")]);
          b.writeUInt32LE(size >>> 0, dataSizeAt);
          return b;
        };
        const files: Uint8Array[] = [0, 0xffffffff, dataSize + 1, dataSize + 7].map(resized);
        for (let cut = 1; cut <= 9; cut++) files.push(resized(dataSize - cut));
        for (let end = 0; end <= plain.length; end++) files.push(plain.subarray(0, end));
        for (const bytes of files) expectAlike(bytes);
      });
    }
  }

  it("treats LIST chunks like wavefile", () => {
    const plain = wavefileAt(noise(2, 300, 14), 48000, "24");
    const list = Buffer.from("LIST\x14\0\0\0INFOISFT\x07\0\0\0Lavf60\0\0", "latin1");
    expect(() => decodeWithWavefile(Buffer.concat([plain, list]))).not.toThrow();
    expectAlike(Buffer.concat([plain, list]));
    // wavefile throws on a second one.
    expectAlike(Buffer.concat([plain, list, list]));
  });

  it("falls back to wavefile for other encodings", () => {
    const wav = new WaveFile();
    wav.fromScratch(1, 8000, "16", Array.from(noise(1, 400, 11, 30000)[0], Math.round));
    wav.toMuLaw();
    const bytes = wav.toBuffer();
    expectSame(decodeWav(bytes), decodeWithWavefile(bytes));
  });
});

describe("writeWav", () => {
  const cases: [string, Audio][] = [
    ["mono", noise(1, 1001, 21)],
    ["stereo", noise(2, 1001, 22)],
    ["stereo past full scale", noise(2, 4000, 23, 1.6)],
    ["quiet stereo", noise(2, 4000, 24, 1e-6)],
    ["three channels", noise(3, 501, 25)],
    ["six channels", noise(6, 501, 26)],
    ["edge values", edges()],
    ["empty", [new Float32Array(0), new Float32Array(0)]],
  ];
  for (const [name, audio] of cases) {
    it(`writes ${name} byte-for-byte like wavefile`, () => {
      const path = join(dir, `${name.replace(/ /g, "-")}.wav`);
      const size = writeWav(path, audio, 48000);
      const got = readFileSync(path);
      expect(size).toBe(got.length);
      expect(got.equals(Buffer.from(encodeWithWavefile(audio, 48000)))).toBe(true);
    });
  }

  it("round-trips through decodeWav within 24-bit precision", () => {
    const audio = noise(2, 2000, 27, 0.9);
    const path = join(dir, "roundtrip.wav");
    writeWav(path, audio, 44100);
    const back = decodeWav(readFileSync(path));
    expect(back.sampleRate).toBe(44100);
    for (let c = 0; c < 2; c++) {
      for (let i = 0; i < 2000; i++) expect(Math.abs(back.audio[c][i] - audio[c][i])).toBeLessThan(2 / 8388607);
    }
  });
});

describe("speed", () => {
  it("writes and reads 30 s of 48 kHz stereo in well under a second", () => {
    const audio = noise(2, 30 * 48000, 31, 0.8);
    const float = float32Wav(audio, 48000);
    const t0 = performance.now();
    const decoded = decodeWav(float);
    const t1 = performance.now();
    writeWav(join(dir, "long.wav"), decoded.audio, 48000);
    const t2 = performance.now();
    expect(t1 - t0).toBeLessThan(500);
    expect(t2 - t1).toBeLessThan(500);
  });
});

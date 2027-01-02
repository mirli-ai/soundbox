/**
 * Parts of a WAV file, for sound too long to hold in memory: half an hour of
 * stereo is over 600 MB as float samples.
 */

import { closeSync, existsSync, fstatSync, ftruncateSync, mkdirSync, openSync, readSync, writeSync } from "node:fs";
import { dirname } from "node:path";

import * as dsp from "./dsp.js";

export interface WavInfo {
  channels: number;
  sampleRate: number;
  frames: number;
  seconds: number;
}

interface Layout extends WavInfo {
  /** The `fmt ` chunk as it is in the file, with its header. */
  fmt: Buffer;
  blockAlign: number;
  dataAt: number;
}

const HEADER = 44;

function readAt(fd: number, at: number, length: number): Buffer {
  const out = Buffer.alloc(length);
  let got = 0;
  while (got < length) {
    const n = readSync(fd, out, got, length - got, at + got);
    if (!n) break;
    got += n;
  }
  return out.subarray(0, got);
}

function layout(fd: number): Layout {
  const { size } = fstatSync(fd);
  const head = readAt(fd, 0, 12);
  if (head.toString("latin1", 0, 4) !== "RIFF" || head.toString("latin1", 8, 12) !== "WAVE") throw new Error("Not a WAV file");
  let fmt: Buffer | null = null;
  for (let at = 12; at + 8 <= size; ) {
    const chunk = readAt(fd, at, 8);
    const id = chunk.toString("latin1", 0, 4);
    const length = chunk.readUInt32LE(4);
    if (id === "fmt ") fmt = readAt(fd, at, 8 + Math.min(length, 64));
    if (id === "data") {
      if (!fmt || fmt.length < 24) break;
      const blockAlign = fmt.readUInt16LE(20);
      const sampleRate = fmt.readUInt32LE(12);
      if (!blockAlign || !sampleRate) break;
      const frames = Math.floor(Math.min(length, size - at - 8) / blockAlign);
      return { fmt, blockAlign, sampleRate, channels: fmt.readUInt16LE(10), frames, seconds: frames / sampleRate, dataAt: at + 8 };
    }
    at += 8 + length + (length & 1);
  }
  throw new Error("Not a WAV file");
}

function withFile<T>(path: string, flags: string, run: (fd: number) => T): T {
  const fd = openSync(path, flags);
  try {
    return run(fd);
  } finally {
    closeSync(fd);
  }
}

export const wavInfo = (path: string): WavInfo => withFile(path, "r", layout);

/** What the file has between two times. Two parts that meet share no frame and miss none. */
export function readWavPart(path: string, startS: number, endS: number): { audio: dsp.Audio; sampleRate: number } {
  return withFile(path, "r", (fd) => {
    const { fmt, blockAlign, sampleRate, frames, dataAt } = layout(fd);
    const from = Math.min(frames, Math.max(0, Math.round(startS * sampleRate)));
    const to = Math.min(frames, Math.max(from, Math.round(endS * sampleRate)));
    const data = readAt(fd, dataAt + from * blockAlign, (to - from) * blockAlign);
    // A small WAV of its own, so every sample format decodes as it does elsewhere.
    const head = Buffer.alloc(12);
    head.write("RIFF", 0, "latin1");
    head.writeUInt32LE(4 + fmt.length + 8 + data.length, 4);
    head.write("WAVE", 8, "latin1");
    const size = Buffer.alloc(8);
    size.write("data", 0, "latin1");
    size.writeUInt32LE(data.length, 4);
    return dsp.decodeWav(Buffer.concat([head, fmt, size, data]));
  });
}

type Depth = "16" | "32f";

function header(channels: number, sampleRate: number, depth: Depth, dataBytes: number): Buffer {
  const bytes = depth === "16" ? 2 : 4;
  const out = Buffer.alloc(HEADER);
  out.write("RIFF", 0, "latin1");
  out.writeUInt32LE(HEADER - 8 + dataBytes, 4);
  out.write("WAVEfmt ", 8, "latin1");
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(depth === "16" ? 1 : 3, 20);
  out.writeUInt16LE(channels, 22);
  out.writeUInt32LE(sampleRate, 24);
  out.writeUInt32LE(sampleRate * channels * bytes, 28);
  out.writeUInt16LE(channels * bytes, 32);
  out.writeUInt16LE(bytes * 8, 34);
  out.write("data", 36, "latin1");
  out.writeUInt32LE(dataBytes, 40);
  return out;
}

/**
 * Write `audio` at `atFrame` and end the file there. The file is complete after
 * every call, and writing a part again after an interruption leaves no trace of
 * the first try. Only for files this function made.
 */
export function writeWavPart(path: string, audio: dsp.Audio, sampleRate: number, atFrame: number, depth: Depth = "16"): void {
  const channels = audio.length;
  const frames = dsp.frameCount(audio);
  const samples = depth === "16" ? new Int16Array(frames * channels) : new Float32Array(frames * channels);
  audio.forEach((ch, c) => {
    for (let i = 0, at = c; i < frames; i++, at += channels) {
      const v = ch[i]!;
      samples[at] = depth === "32f" ? v : Math.round(Math.max(-1, Math.min(1, v)) * 32767);
    }
  });
  const data = Buffer.from(samples.buffer);
  mkdirSync(dirname(path), { recursive: true });
  if (atFrame > 0 && !existsSync(path)) throw new Error("The start of this file is missing.");
  withFile(path, atFrame > 0 ? "r+" : "w", (fd) => {
    const at = HEADER + atFrame * channels * (depth === "16" ? 2 : 4);
    if (atFrame > 0 && fstatSync(fd).size < at) throw new Error("The start of this file is missing.");
    ftruncateSync(fd, at);
    for (let done = 0; done < data.length; ) done += writeSync(fd, data, done, data.length - done, at + done);
    writeSync(fd, header(channels, sampleRate, depth, at - HEADER + data.length), 0, HEADER, 0);
  });
}

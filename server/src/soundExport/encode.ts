/**
 * One sound through a preset: channels, sample rate, peak ceiling, file.
 *
 * WAV is written here. OGG, Opus and MP3 go through ffmpeg, which Mirli does
 * not bundle, so `formatProblem` answers "can this be written" before any work
 * starts, and the refusal names what to install.
 */

import { randomUUID } from "node:crypto";
import { mkdirSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

import * as dsp from "../audio/dsp.js";
import { capture, runFfmpeg, wav16Bytes } from "../audio/encode.js";
import { ModelError } from "../errors.js";
import type { PresetSettings, SoundFormat } from "./presets.js";

type LossyFormat = Exclude<SoundFormat, "wav">;

const ENCODER: Record<LossyFormat, string> = { ogg: "libvorbis", opus: "libopus", mp3: "libmp3lame" };
export const FORMAT_LABEL: Record<SoundFormat, string> = { wav: "WAV", ogg: "OGG", opus: "Opus", mp3: "MP3" };

export const SOUND_MIME: Record<SoundFormat, string> = {
  wav: "audio/wav",
  ogg: "audio/ogg",
  opus: "audio/ogg",
  mp3: "audio/mpeg",
};

/** `ffmpeg -encoders`, or null without ffmpeg. Asked each time, which costs a
 *  moment, so that installing ffmpeg needs no restart. */
async function encoderList(): Promise<string | null> {
  const r = await capture(["-hide_banner", "-encoders"]);
  return r.code === 0 ? r.out : null;
}

/** Why `format` can't be written on this machine, or null when it can. */
export function problemFrom(format: SoundFormat, list: string | null): string | null {
  if (format === "wav") return null;
  const label = FORMAT_LABEL[format];
  if (list === null) {
    return (
      `${label} export needs ffmpeg, which was not found on PATH. ` +
      "Install it from https://ffmpeg.org/download.html, or export as WAV."
    );
  }
  const encoder = ENCODER[format];
  if (!new RegExp(`^\\s*A\\S*\\s+${encoder}\\b`, "m").test(list)) {
    return `The installed ffmpeg has no ${encoder} encoder, which ${label} needs.`;
  }
  return null;
}

export async function formatProblem(format: SoundFormat): Promise<string | null> {
  return format === "wav" ? null : problemFrom(format, await encoderList());
}

export async function formatProblems(): Promise<Record<SoundFormat, string | null>> {
  const list = await encoderList();
  return { wav: null, ogg: problemFrom("ogg", list), opus: problemFrom("opus", list), mp3: problemFrom("mp3", list) };
}

/** ffmpeg arguments for one encode. Pure. */
export function encodeArgs(format: LossyFormat, src: string, dst: string, sampleRate: number): string[] {
  const codec = {
    ogg: ["-c:a", "libvorbis", "-q:a", "5", "-f", "ogg"],
    // libopus's own bitrate, which follows the channel count.
    opus: ["-c:a", "libopus", "-f", "opus"],
    // 160k is the most MPEG-2 Layer III, the 22.05 kHz variant, allows.
    mp3: ["-c:a", "libmp3lame", "-b:a", sampleRate < 32000 ? "160k" : "192k", "-f", "mp3"],
  }[format];
  return ["-y", "-loglevel", "error", "-i", src, "-vn", "-map_metadata", "-1", ...codec, dst];
}

/** Encode a WAV file, whole or not at all: `dst` appears only when finished. */
export async function encodeFile(
  format: LossyFormat,
  src: string,
  dst: string,
  sampleRate = 44100,
  signal?: AbortSignal,
): Promise<void> {
  mkdirSync(dirname(dst), { recursive: true });
  const tmp = `${dst}.${randomUUID()}.part`;
  try {
    const r = await runFfmpeg(encodeArgs(format, src, tmp, sampleRate), dsp.TRANSCODE_TIMEOUT_MS, signal);
    if (!r.ok) throw new ModelError(`${FORMAT_LABEL[format]} export failed: ${r.error}`);
    renameSync(tmp, dst);
  } finally {
    rmSync(tmp, { force: true });
  }
}

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

function besselI0(x: number): number {
  let sum = 1;
  let term = 1;
  for (let k = 1; k < 50 && term > 1e-12 * sum; k++) {
    term *= (x / (2 * k)) ** 2;
    sum += term;
  }
  return sum;
}

/**
 * `dsp.resampleAudio`'s windowed-sinc filter with its weights worked out once.
 *
 * Between two whole sample rates the filter only ever sits at `up` different
 * offsets, so a table of them replaces a Bessel series per tap. That is the
 * difference between a three-minute stereo track holding up every other
 * request for many seconds and for about one.
 */
export function resampleExact(audio: dsp.Audio, fromRate: number, toRate: number): dsp.Audio {
  if (fromRate === toRate) return audio;
  const g = gcd(fromRate, toRate);
  const up = toRate / g;
  const down = fromRate / g;
  const cutoff = Math.min(1, toRate / fromRate);
  const half = 16 / cutoff;
  const reach = Math.ceil(half);
  const taps = 2 * reach + 1;
  const table = new Float64Array(up * taps);
  const i0beta = besselI0(8.6);
  for (let phase = 0; phase < up; phase++) {
    let sum = 0;
    for (let k = 0; k < taps; k++) {
      const d = phase / up - (k - reach);
      const r = d / half;
      if (Math.abs(r) >= 1) continue;
      const x = Math.PI * cutoff * d;
      const h = (x === 0 ? 1 : Math.sin(x) / x) * (besselI0(8.6 * Math.sqrt(1 - r * r)) / i0beta);
      table[phase * taps + k] = h;
      sum += h;
    }
    for (let k = 0; k < taps; k++) table[phase * taps + k]! /= sum;
  }
  return audio.map((ch) => {
    const out = new Float32Array(Math.ceil((ch.length * up) / down));
    for (let i = 0; i < out.length; i++) {
      const at = i * down;
      const row = (at % up) * taps;
      const first = Math.floor(at / up) - reach;
      const from = Math.max(0, -first);
      const to = Math.min(taps, ch.length - first);
      let acc = 0;
      for (let k = from; k < to; k++) acc += table[row + k]! * ch[first + k]!;
      out[i] = acc;
    }
    return out;
  });
}

/** The preset's channels and sample rate. Pure. */
export function shape(audio: dsp.Audio, sampleRate: number, preset: PresetSettings): dsp.Audio {
  let a = audio;
  if (preset.channels === "mono" && a.length > 1) a = [dsp.mixToMono(a)];
  if (preset.channels === "stereo" && a.length !== 2) {
    const mono = a.length === 1 ? a[0]! : dsp.mixToMono(a);
    a = [mono, mono];
  }
  return resampleExact(a, sampleRate, preset.sample_rate);
}

/** Its peak ceiling. After `shape`, which can raise the peak. Pure. */
export function limit(audio: dsp.Audio, preset: PresetSettings): dsp.Audio {
  return dsp.clip(preset.peak_db === null ? audio : dsp.limitTruePeak(audio, preset.peak_db));
}

/** The preset's audio, before it is written. Pure. */
export function prepare(audio: dsp.Audio, sampleRate: number, preset: PresetSettings): dsp.Audio {
  return limit(shape(audio, sampleRate, preset), preset);
}

export interface WrittenSound {
  frames: number;
  channels: number;
  size_bytes: number;
}

/** A WAV of prepared audio: the preset's own, or 24-bit for an encoder to
 *  read. Returns its size. */
export function writePrepared(path: string, audio: dsp.Audio, preset: PresetSettings): number {
  if (preset.format !== "wav" || preset.bit_depth === 24) return dsp.writeWav(path, audio, preset.sample_rate);
  const bytes = wav16Bytes(audio, preset.sample_rate);
  writeFileSync(path, bytes);
  return bytes.length;
}

/** Read the library WAV at `src`, apply `preset`, write `dst`. */
export async function writeSound(src: string, dst: string, preset: PresetSettings, tmpDir: string): Promise<WrittenSound> {
  const source = dsp.readWav(src);
  const audio = prepare(source.audio, source.sampleRate, preset);
  if (preset.format === "wav") {
    writePrepared(dst, audio, preset);
  } else {
    mkdirSync(tmpDir, { recursive: true });
    const tmp = join(tmpDir, `export-${randomUUID()}.wav`);
    try {
      writePrepared(tmp, audio, preset);
      await encodeFile(preset.format, tmp, dst, preset.sample_rate);
    } finally {
      rmSync(tmp, { force: true });
    }
  }
  return { frames: dsp.frameCount(audio), channels: audio.length, size_bytes: statSync(dst).size };
}

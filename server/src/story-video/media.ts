/**
 * Reading and writing video files with Mediabunny: no ffmpeg needed.
 *
 * Export never touches the picture. Its packets are copied as they are and
 * only the soundtrack is encoded, so the picture is bit for bit the one that
 * was dropped in.
 */

import { registerAacEncoder } from "@mediabunny/aac-encoder";
import {
  ALL_FORMATS,
  AudioSample,
  AudioSampleSource,
  Conversion,
  FilePathSource,
  FilePathTarget,
  Input,
  MovOutputFormat,
  Mp4OutputFormat,
  Output,
} from "mediabunny";

import type { Audio } from "../audio/dsp.js";
import { ModelError } from "../errors.js";

export const MAX_VIDEO_BYTES = 2 * 1024 * 1024 * 1024;
export const MAX_VIDEO_S = 15 * 60;
export const VIDEO_EXTS = [".mp4", ".mov", ".m4v", ".webm", ".mkv"] as const;

/** AAC-LC stereo. */
const AUDIO_BITRATE = 256_000;
/** Above this the index goes at the end of the file instead of being held in
 *  memory with the whole file until it can go at the front. */
const FAST_START_BYTES = 400 * 1024 * 1024;

/** Detected container → the extension and type the file is kept under. */
const CONTAINERS: Record<string, { ext: string; mime: string }> = {
  MP4: { ext: ".mp4", mime: "video/mp4" },
  "QuickTime File Format": { ext: ".mov", mime: "video/quicktime" },
  WebM: { ext: ".webm", mime: "video/webm" },
  Matroska: { ext: ".mkv", mime: "video/x-matroska" },
};

export interface VideoProbe {
  ext: string;
  mime: string;
  duration_s: number;
  width: number;
  height: number;
  fps: number | null;
  codec: string;
  has_audio: boolean;
}

/** What a file is, read from the file itself. Refuses what the studio can't use. */
export async function probeVideo(path: string): Promise<VideoProbe> {
  const input = new Input({ source: new FilePathSource(path), formats: ALL_FORMATS });
  try {
    if (!(await input.canRead())) throw new ModelError("Not a video file Mirli can read. Use MP4, MOV, WebM or MKV.");
    const container = CONTAINERS[(await input.getFormat()).name];
    const video = container ? await input.getPrimaryVideoTrack() : null;
    if (!container || !video) throw new ModelError("There is no picture in that file.");
    const codec = await video.getCodec();
    if (codec === null) throw new ModelError("The picture is in a format Mirli can't read.");
    const duration = await video.computeDuration();
    if (!(duration > 0)) throw new ModelError("The video has no length.");
    if (duration > MAX_VIDEO_S) throw new ModelError(`Videos can be up to ${MAX_VIDEO_S / 60} minutes long.`);
    const rate = (await video.computePacketStats(120)).averagePacketRate;
    return {
      ...container,
      duration_s: Math.round(duration * 1000) / 1000,
      width: Math.round(await video.getDisplayWidth()),
      height: Math.round(await video.getDisplayHeight()),
      fps: Number.isFinite(rate) && rate > 0 ? Math.round(rate * 1000) / 1000 : null,
      codec,
      has_audio: (await input.getPrimaryAudioTrack()) !== null,
    };
  } catch (exc) {
    if (exc instanceof ModelError) throw exc;
    throw new ModelError(`That video can't be read: ${exc instanceof Error ? exc.message : String(exc)}`);
  } finally {
    input.dispose();
  }
}

/** The container a picture can be copied into without re-encoding it. */
export function exportExt(codec: string): ".mp4" | ".mov" {
  const fits = (format: Mp4OutputFormat | MovOutputFormat) =>
    (format.getSupportedVideoCodecs() as string[]).includes(codec);
  if (fits(new Mp4OutputFormat())) return ".mp4";
  if (fits(new MovOutputFormat())) return ".mov";
  throw new ModelError(`A ${codec} picture can't be exported.`);
}

/** Frames `from`..`to` of `audio`, silence where there is none. */
export function slicePadded(audio: Audio, from: number, to: number): Audio {
  return audio.map((ch) => {
    const out = new Float32Array(Math.max(0, to - from));
    out.set(ch.subarray(Math.min(from, ch.length), Math.min(to, ch.length)));
    return out;
  });
}

/**
 * Write the picture of `source` to `target` with a new soundtrack (null for a
 * silent file). The soundtrack is padded or cut to the picture's length.
 */
export async function muxVideo(opts: {
  source: string;
  target: string;
  codec: string;
  durationS: number;
  sizeBytes: number;
  soundtrack: { audio: Audio; sampleRate: number } | null;
  signal?: AbortSignal;
  onProgress?: (fraction: number) => void;
}): Promise<void> {
  const { soundtrack, signal } = opts;
  const input = new Input({ source: new FilePathSource(opts.source), formats: ALL_FORMATS });
  const container = { fastStart: opts.sizeBytes < FAST_START_BYTES ? ("in-memory" as const) : (false as const) };
  const output = new Output({
    format: exportExt(opts.codec) === ".mp4" ? new Mp4OutputFormat(container) : new MovOutputFormat(container),
    target: new FilePathTarget(opts.target),
  });
  try {
    const picture = await Conversion.init({
      input,
      output,
      // Keep the file's own clock: 0:00 in the export is 0:00 on the timeline.
      trim: { start: 0 },
      audio: { discard: true },
      copy: { mode: "forced" },
      tracks: "primary",
      composable: true,
      showWarnings: false,
    });
    if (!picture.utilizedTracks.some((t) => t.type === "video")) {
      throw new ModelError("The picture can't be copied into the export.");
    }
    let track: AudioSampleSource | null = null;
    if (soundtrack) {
      registerAacEncoder();
      track = new AudioSampleSource({ codec: "aac", bitrate: AUDIO_BITRATE });
      output.addAudioTrack(track);
    }
    picture.onProgress = (p) => opts.onProgress?.(soundtrack ? p / 2 : p);
    signal?.addEventListener("abort", () => void picture.cancel(), { once: true });
    await output.start();
    await Promise.all([
      picture.execute(),
      track && soundtrack ? encode(track, soundtrack, opts.durationS, signal, (p) => opts.onProgress?.(0.5 + p / 2)) : null,
    ]);
    signal?.throwIfAborted();
    await output.finalize();
  } catch (exc) {
    await output.cancel().catch(() => {});
    throw exc;
  } finally {
    input.dispose();
  }
}

async function encode(
  track: AudioSampleSource,
  { audio, sampleRate }: { audio: Audio; sampleRate: number },
  durationS: number,
  signal: AbortSignal | undefined,
  onProgress: (fraction: number) => void,
): Promise<void> {
  const total = Math.round(durationS * sampleRate);
  // A second at a time: the encoder runs on this thread, and the server has
  // other requests to answer in between.
  for (let at = 0; at < total; at += sampleRate) {
    signal?.throwIfAborted();
    const chunk = slicePadded(audio, at, Math.min(total, at + sampleRate));
    const data = new Float32Array(chunk[0]!.length * chunk.length);
    chunk.forEach((ch, i) => data.set(ch, i * ch.length));
    const sample = new AudioSample({
      format: "f32-planar",
      sampleRate,
      numberOfChannels: chunk.length,
      timestamp: at / sampleRate,
      data,
    });
    await track.add(sample);
    sample.close();
    onProgress(at / total);
    await new Promise((resolve) => setImmediate(resolve));
  }
  track.close();
}

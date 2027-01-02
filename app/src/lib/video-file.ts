/**
 * Reading and writing video in the browser, for the studio.
 *
 * Mirli doesn't ship ffmpeg, so the page takes the sound out of a video, grabs
 * its frames and re-encodes a region with Mediabunny and the browser's own
 * codecs. Import this lazily: the AAC encoder alone is over a megabyte.
 */

import {
  ALL_FORMATS,
  AudioBufferSink,
  AudioBufferSource,
  BlobSource,
  BufferTarget,
  CanvasSink,
  Conversion,
  Input,
  Mp4OutputFormat,
  Output,
  QUALITY_HIGH,
  UrlSource,
  VideoSampleSink,
  getFirstEncodableVideoCodec,
} from "mediabunny";
import { registerAacEncoder } from "@mediabunny/aac-encoder";

import { getText } from "@/i18n/app";
import { timelineText } from "@/i18n/en/app/timeline";
import { encodeWav } from "@/lib/audio-file";
import { ChangeMeter, toHsv, type FrameChange } from "@/lib/scene-cuts";

const open = (source: BlobSource | UrlSource) => new Input({ source, formats: ALL_FORMATS });

/** Whether a file has a picture, or only sound in a video container. */
export async function hasPicture(file: File): Promise<boolean> {
  const input = open(new BlobSource(file));
  try {
    return (await input.canRead()) && (await input.getPrimaryVideoTrack()) !== null;
  } catch {
    return false;
  } finally {
    input.dispose();
  }
}

/** Whether this browser can show the picture, by loading it in a player: a
 *  decoder that exists for the frames can still be missing for playback. */
export async function canShow(file: File): Promise<boolean> {
  const url = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.muted = true;
  video.preload = "auto";
  try {
    return await new Promise<boolean>((resolve) => {
      const giveUp = window.setTimeout(() => resolve(video.videoWidth > 0), 8000);
      const settle = (ok: boolean): void => {
        window.clearTimeout(giveUp);
        resolve(ok);
      };
      video.onloadeddata = () => settle(video.videoWidth > 0);
      video.onerror = () => settle(false);
      video.src = url;
    });
  } finally {
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(url);
  }
}

const SIDE = Math.SQRT1_2;
/** Left and right gains per channel, in the order decoders give them: the Web
 *  Audio API's down-mix, which drops the low-frequency channel. */
const TO_STEREO: Record<number, [left: number, right: number][]> = {
  3: [[1, 0], [0, 1], [SIDE, SIDE]],
  4: [[0.5, 0], [0, 0.5], [0.5, 0], [0, 0.5]],
  5: [[1, 0], [0, 1], [SIDE, SIDE], [SIDE, 0], [0, SIDE]],
  6: [[1, 0], [0, 1], [SIDE, SIDE], [0, 0], [SIDE, 0], [0, SIDE]],
  8: [[1, 0], [0, 1], [SIDE, SIDE], [0, 0], [SIDE, 0], [0, SIDE], [SIDE, 0], [0, SIDE]],
};

/** One or two channels as they are; more mixed to two, so none is lost. */
export function toStereo(channels: Float32Array[]): Float32Array[] {
  if (channels.length <= 2) return channels;
  const even = 1 / channels.length;
  const gains = TO_STEREO[channels.length] ?? channels.map((): [number, number] => [even, even]);
  return [0, 1].map((side) => {
    const out = new Float32Array(channels[0]!.length);
    channels.forEach((ch, c) => {
      const gain = gains[c]![side]!;
      if (gain) for (let i = 0; i < out.length; i++) out[i]! += ch[i]! * gain;
    });
    return out;
  });
}

async function resample(audio: AudioBuffer, rate: number): Promise<AudioBuffer> {
  const ctx = new OfflineAudioContext(audio.numberOfChannels, Math.ceil(audio.duration * rate), rate);
  const source = ctx.createBufferSource();
  source.buffer = audio;
  source.connect(ctx.destination);
  source.start();
  return await ctx.startRendering();
}

/**
 * A video's own sound as a WAV that starts at the picture's 0:00. Null when it
 * has none. Throws when this browser can't decode it: another may.
 */
export async function videoSound(url: string, durationS: number): Promise<Blob | null> {
  const input = open(new UrlSource(url));
  try {
    const track = await input.getPrimaryAudioTrack();
    if (!track) return null;
    if (!(await track.canDecode())) throw new Error(getText(timelineText).video.cannotReadSound);
    let out: AudioBuffer | null = null;
    let peak = 0;
    for await (const { buffer, timestamp } of new AudioBufferSink(track).buffers()) {
      out ??= new AudioBuffer({
        length: Math.ceil(durationS * buffer.sampleRate),
        numberOfChannels: Math.min(2, buffer.numberOfChannels),
        sampleRate: buffer.sampleRate,
      });
      // The sound may start before or after the picture does.
      const at = Math.round(timestamp * out.sampleRate);
      const channels = toStereo(
        Array.from({ length: buffer.numberOfChannels }, (_, c) => buffer.getChannelData(c)),
      );
      if (buffer.numberOfChannels > 2) {
        for (const ch of channels) for (const x of ch) peak = Math.max(peak, Math.abs(x));
      }
      for (let c = 0; c < out.numberOfChannels; c++) {
        const whole = channels[Math.min(c, channels.length - 1)]!;
        const part = at < 0 ? whole.subarray(-at) : whole;
        const from = Math.max(0, at);
        if (from < out.length) out.getChannelData(c).set(part.subarray(0, out.length - from), from);
      }
    }
    if (!out) return null;
    // Channels added together can go over full scale: turn it down, don't clip it.
    if (peak > 1) {
      for (let c = 0; c < out.numberOfChannels; c++) {
        const ch = out.getChannelData(c);
        for (let i = 0; i < ch.length; i++) ch[i]! /= peak;
      }
    }
    return encodeWav(out.sampleRate > 48_000 ? await resample(out, 48_000) : out);
  } finally {
    input.dispose();
  }
}

/**
 * Stills at the given times, in order, as JPEGs. Stops early once `signal`
 * aborts. Yields nothing in a browser that can't decode frames.
 */
export async function* videoStills(
  url: string,
  times: number[],
  size: { width: number } | { height: number },
  signal?: AbortSignal,
): AsyncGenerator<{ at_s: number; jpeg: Blob }> {
  const input = open(new UrlSource(url));
  try {
    const track = await input.getPrimaryVideoTrack();
    if (!track || !(await track.canDecode())) return;
    const ordered = [...times].sort((a, b) => a - b);
    let i = 0;
    for await (const got of new CanvasSink(track, size).canvasesAtTimestamps(ordered)) {
      if (signal?.aborted) return;
      const at_s = ordered[i++]!;
      if (!got) continue;
      yield { at_s, jpeg: await toJpeg(got.canvas) };
    }
  } finally {
    input.dispose();
  }
}

/** Give other work a turn. Not a timer: browsers hold those back for a
 *  second or more in a tab that is out of sight. */
function breathe(): Promise<void> {
  return new Promise((resolve) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => {
      port1.close();
      resolve();
    };
    port2.postMessage(null);
  });
}

/** Frames are compared at this size: enough to tell shots apart. */
const SCAN = { width: 64, height: 36 };
/** Drawn side by side and read back together, which is the slow part. */
const SCAN_TILES = { across: 8, down: 8 };

/**
 * Look at every frame of a video for `findCuts`. Takes a while: about as long
 * as decoding the whole picture.
 */
export async function scanFrames(
  url: string,
  onProgress: (progress: number) => void,
  signal: AbortSignal,
): Promise<FrameChange[]> {
  const input = open(new UrlSource(url));
  try {
    const track = await input.getPrimaryVideoTrack();
    if (!track || !(await track.canDecode())) throw new Error("This browser can't read the video.");
    const duration = (await track.computeDuration()) || 1;
    const meter = new ChangeMeter();
    const { width, height } = SCAN;
    const sheet = new OffscreenCanvas(width * SCAN_TILES.across, height * SCAN_TILES.down);
    const ctx = sheet.getContext("2d", { alpha: false })!;
    const tile = (i: number): [x: number, y: number] => [
      (i % SCAN_TILES.across) * width,
      Math.floor(i / SCAN_TILES.across) * height,
    ];
    let times: number[] = [];
    const read = (): void => {
      if (times.length === 0) return;
      const all = ctx.getImageData(0, 0, sheet.width, sheet.height);
      times.forEach((at_s, i) => {
        const [x, y] = tile(i);
        const rgba = new Uint8ClampedArray(width * height * 4);
        for (let row = 0; row < height; row++) {
          const from = ((y + row) * sheet.width + x) * 4;
          rgba.set(all.data.subarray(from, from + width * 4), row * width * 4);
        }
        meter.add(at_s, toHsv(rgba));
      });
      times = [];
    };
    let told = 0;
    for await (const sample of new VideoSampleSink(track).samples()) {
      const at_s = sample.timestamp;
      sample.draw(ctx, ...tile(times.length), width, height);
      sample.close();
      signal.throwIfAborted();
      times.push(Math.max(0, at_s));
      if (times.length === SCAN_TILES.across * SCAN_TILES.down) read();
      if (performance.now() - told > 100) {
        told = performance.now();
        onProgress(Math.min(1, at_s / duration));
        // Let the page draw and the playhead move.
        await breathe();
      }
    }
    read();
    return meter.changes;
  } finally {
    input.dispose();
  }
}

async function toJpeg(canvas: HTMLCanvasElement | OffscreenCanvas): Promise<Blob> {
  if (!(canvas instanceof HTMLCanvasElement)) {
    return await canvas.convertToBlob({ type: "image/jpeg", quality: 0.8 });
  }
  return await new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("That frame could not be read."))), "image/jpeg", 0.8),
  );
}

/** The bytes of a blob as base64, without the `data:` prefix. */
export async function toBase64(blob: Blob): Promise<string> {
  const url = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error ?? new Error("That frame could not be read."));
    reader.readAsDataURL(blob);
  });
  return url.slice(url.indexOf(",") + 1);
}

async function readWav(url: string): Promise<AudioBuffer> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(getText(timelineText).videoExport.mixFailed);
  const bytes = await res.arrayBuffer();
  // The rate in the file's header, so decoding doesn't resample it.
  const rate = new DataView(bytes).getUint32(24, true);
  return await new OfflineAudioContext(1, 1, rate).decodeAudioData(bytes);
}

/**
 * Part of a video as an MP4, with `soundUrl` as its sound (null for silence).
 *
 * The picture is encoded again: a copy can only start on a key frame, which
 * may be seconds before the start that was marked.
 */
export async function exportRegion(
  videoUrl: string,
  soundUrl: string | null,
  region: { from_s: number; to_s: number },
  onProgress: (progress: number) => void,
  signal: AbortSignal,
): Promise<Blob> {
  registerAacEncoder();
  const input = open(new UrlSource(videoUrl));
  try {
    const track = await input.getPrimaryVideoTrack();
    if (!track || !(await track.canDecode())) throw new Error(getText(timelineText).videoExport.cannotRead);
    // Encoders take even sizes only.
    const width = Math.max(2, (await track.getDisplayWidth()) & ~1);
    const height = Math.max(2, (await track.getDisplayHeight()) & ~1);
    const codec = await getFirstEncodableVideoCodec(["avc", "vp9", "av1"], { width, height });
    if (!codec) throw new Error(getText(timelineText).videoExport.cannotWrite);
    const output = new Output({
      format: new Mp4OutputFormat({ fastStart: "in-memory" }),
      target: new BufferTarget(),
    });
    const sound = soundUrl ? await readWav(soundUrl) : null;
    const picture = await Conversion.init({
      input,
      output,
      tracks: "primary",
      trim: { start: region.from_s, end: region.to_s },
      video: {
        width,
        height,
        fit: "fill",
        codec,
        quality: QUALITY_HIGH,
        forceTranscode: true,
        allowTransformationMetadata: false,
      },
      audio: { discard: true },
      composable: true,
      showWarnings: false,
    });
    if (!picture.isValid) throw new Error(getText(timelineText).videoExport.cannotExport);
    picture.onProgress = onProgress;
    const source = sound ? new AudioBufferSource({ codec: "aac", bitrate: 256_000 }) : null;
    if (source) output.addAudioTrack(source);
    signal.throwIfAborted();
    signal.addEventListener("abort", () => void picture.cancel(), { once: true });
    await output.start();
    await Promise.all([picture.execute(), source?.add(sound!).then(() => source.close())]);
    signal.throwIfAborted();
    await output.finalize();
    return new Blob([output.target.buffer!], { type: "video/mp4" });
  } finally {
    input.dispose();
  }
}

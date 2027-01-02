/**
 * Reading and writing the video for a dub, in the browser.
 *
 * Mirli doesn't ship ffmpeg, so the page does both ends with Mediabunny: it
 * pulls the sound out of the dropped file, and at the end copies the picture
 * across untouched beside the new sound. A video can be half an hour and
 * 2 GB, so neither end ever holds all of it. Import this lazily; the AAC encoder
 * alone is over a megabyte.
 */

import {
  ALL_FORMATS,
  AudioSampleSink,
  AudioSampleSource,
  BlobSource,
  BufferTarget,
  Conversion,
  Input,
  Mp4OutputFormat,
  Output,
  StreamTarget,
  UrlSource,
  type AudioSample,
  type StreamTargetChunk,
} from "mediabunny";
import { registerAacEncoder } from "@mediabunny/aac-encoder";

import { createWavWriter, type WavWriter } from "@/lib/audio-file";
import type { SubtitleCue, SubtitleStyle } from "@/lib/dub-api";

const open = (source: BlobSource | UrlSource) => new Input({ source, formats: ALL_FORMATS });

/** How much of each channel goes left and right, in the order decoders give
 *  them. From the Web Audio API's speaker down-mixing for 4 and 5.1, which
 *  drops the low-frequency channel; the rest follow the same rule. */
const SIDE = Math.SQRT1_2;
const TO_STEREO: Record<number, [left: number, right: number][]> = {
  // L R C
  3: [[1, 0], [0, 1], [SIDE, SIDE]],
  // L R SL SR
  4: [[0.5, 0], [0, 0.5], [0.5, 0], [0, 0.5]],
  // L R C SL SR
  5: [[1, 0], [0, 1], [SIDE, SIDE], [SIDE, 0], [0, SIDE]],
  // L R C LFE SL SR
  6: [[1, 0], [0, 1], [SIDE, SIDE], [0, 0], [SIDE, 0], [0, SIDE]],
  // L R C LFE BL BR SL SR
  8: [[1, 0], [0, 1], [SIDE, SIDE], [0, 0], [SIDE, 0], [0, SIDE], [SIDE, 0], [0, SIDE]],
};

/** One or two channels as they are; more mixed to two, so none is lost. */
export function toStereo(channels: Float32Array[]): Float32Array[] {
  if (channels.length <= 2) return channels;
  // A layout nobody named: every channel in the middle, evenly.
  const gains = TO_STEREO[channels.length] ?? channels.map(() => [1 / channels.length, 1 / channels.length]);
  return [0, 1].map((side) => {
    const out = new Float32Array(channels[0]!.length);
    channels.forEach((ch, c) => {
      const gain = gains[c]![side]!;
      if (gain) for (let i = 0; i < out.length; i++) out[i]! += ch[i]! * gain;
    });
    return out;
  });
}

export interface Watch {
  /** From 0 to 1. */
  onProgress?: (fraction: number) => void;
  signal?: AbortSignal;
}

function channelsOf(sample: AudioSample): Float32Array[] {
  return Array.from({ length: sample.numberOfChannels }, (_, planeIndex) => {
    const channel = new Float32Array(sample.numberOfFrames);
    sample.copyTo(channel, { planeIndex, format: "f32-planar" });
    return channel;
  });
}

/** The sound of a file as a WAV, in step with the picture from 0:00. */
async function soundOf(input: Input, durationS: number, { onProgress, signal }: Watch): Promise<Blob> {
  const track = await input.getPrimaryAudioTrack();
  if (!track) throw new Error("This video has no sound.");
  if (!(await track.canDecode())) throw new Error("This video's sound can't be read here.");
  let wav: WavWriter | null = null;
  let rate = 0;
  for await (const sample of new AudioSampleSink(track).samples()) {
    try {
      signal?.throwIfAborted();
      rate ||= sample.sampleRate;
      wav ??= createWavWriter({
        channels: Math.min(2, sample.numberOfChannels),
        sampleRate: rate,
        frames: Math.ceil(durationS * rate),
        // Channels added together can go over full scale.
        turnDown: sample.numberOfChannels > 2,
      });
      // A track may start before or after the picture does.
      wav.write(Math.round(sample.timestamp * rate), toStereo(channelsOf(sample)));
      onProgress?.(Math.min(1, Math.max(0, sample.timestamp / durationS)));
    } finally {
      sample.close();
    }
  }
  if (!wav) throw new Error("This video has no sound.");
  return await wav.finish();
}

export interface VideoSound {
  wav: Blob;
  duration_s: number;
}

/** Check a dropped video and take its sound out as a WAV. */
export async function readVideo(file: File, maxS: number, watch: Watch = {}): Promise<VideoSound> {
  const input = open(new BlobSource(file));
  try {
    if (!(await input.canRead())) throw new Error("Use an MP4 or MOV video.");
    const video = await input.getPrimaryVideoTrack();
    if (!video) throw new Error("This file has no picture.");
    const duration_s = await video.computeDuration();
    if (duration_s > maxS) throw new Error(`Videos can be up to ${Math.round(maxS / 60)} minutes long.`);
    return { wav: await soundOf(input, duration_s, watch), duration_s };
  } finally {
    input.dispose();
  }
}

/**
 * Copy the picture, untouched, into `output`. It keeps its own times: by
 * default Mediabunny moves the first frame to 0:00, which would shift a
 * picture that starts late against the sound.
 */
export async function copyPicture(input: Input, output: Output): Promise<Conversion> {
  const copy = await Conversion.init({
    input,
    output,
    trim: { start: 0 },
    audio: { discard: true },
    copy: { mode: "forced" },
    composable: true,
    showWarnings: false,
  });
  if (copy.discardedTracks.some((d) => d.track.type === "video")) {
    throw new Error("This video's picture can't be copied into an MP4.");
  }
  return copy;
}

/** AAC rate for speech over music, bits per second. */
const AAC_BITRATE = 256_000;

/** A sound track's language, as an MP4 stores it. */
export interface TrackLanguage {
  /** ISO 639-2. */
  iso: string;
  /** In English, which players list tracks by. */
  name: string;
}

/** Most an MP4 made in memory may come to, in bytes. It is there three times over at the end. Our choice. */
const MOST_IN_MEMORY = 1e9;
/** How much is written of one track before the others catch up. What is ahead waits in memory. */
const STEP_S = 1;
/** How far the sound may run ahead of a picture being drawn. */
const AHEAD_S = 2;

/** Encodes one sound into the file, up to the time asked for. */
function feed(input: Input, track: AudioSampleSource, signal: AbortSignal) {
  let samples: AsyncGenerator<AudioSample, void, unknown> | null = null;
  let next: AudioSample | null = null;
  let done = false;
  const read = async () => {
    next = (await samples!.next()).value ?? null;
  };
  return {
    async until(time: number) {
      if (done) return;
      if (!samples) {
        const sound = await input.getPrimaryAudioTrack().catch(() => null);
        if (!sound) throw new Error("The dubbed sound could not be read.");
        samples = new AudioSampleSink(sound).samples();
        await read();
      }
      while (next && next.timestamp < time) {
        signal.throwIfAborted();
        await track.add(next);
        next.close();
        await read();
      }
      if (next) return;
      done = true;
      track.close();
    },
    async stop() {
      next?.close();
      await samples?.return();
    },
  };
}

/**
 * The finished MP4: the original picture, the dub as the first sound track and
 * the original sound as the second. `original` is null when nobody knows what
 * is spoken. The picture is copied as it is, or drawn again when there are
 * subtitles to burn in.
 *
 * Written to `to` as it is made, which is left open. Without it the file is
 * made in memory and returned.
 */
export async function exportDub(
  urls: { video: string; dub: string; original: string },
  languages: { dub: TrackLanguage; original: TrackLanguage | null },
  {
    to = null,
    burn,
    onProgress,
    signal,
  }: Watch & {
    to?: WritableStream<StreamTargetChunk> | null;
    burn?: { cues: SubtitleCue[]; style: SubtitleStyle; language: { code: string; rtl?: true } };
  } = {},
): Promise<Blob | null> {
  // Always this encoder: the Windows one stops at 192 kbps.
  registerAacEncoder();
  const failed = new AbortController();
  const stop = signal ? AbortSignal.any([signal, failed.signal]) : failed.signal;
  const inputs = [urls.video, urls.dub, urls.original].map((url) => open(new UrlSource(url)));
  const [input, ...sounds] = inputs as [Input, ...Input[]];
  const memory = to ? null : new BufferTarget();
  // Mediabunny closes its stream when it is cancelled too, and closing the
  // file itself would save half a video.
  const writer = to?.getWriter();
  const target =
    memory ?? new StreamTarget(new WritableStream({ write: (chunk) => writer!.write(chunk) }), { chunked: true });
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: memory ? "in-memory" : false }), target });
  let feeds: ReturnType<typeof feed>[] = [];
  try {
    if (memory && ((await input.source.getSizeOrNull()) ?? 0) > MOST_IN_MEMORY) {
      throw new Error("This video is too big to export here. Open Mirli in Chrome or Edge.");
    }
    const video = await input.getPrimaryVideoTrack();
    if (!video) throw new Error("This video has no picture.");
    const durationS = await video.computeDuration();
    stop.throwIfAborted();

    let copy: Conversion | null = null;
    let drawing: { execute(): Promise<void> } | null = null;
    /** How far the drawn picture has got, and what waits for it. */
    let drawn = 0;
    let wake = () => {};
    if (burn) {
      const { burnPicture } = await import("@/lib/subtitle-burn");
      drawing = await burnPicture(input, output, {
        ...burn,
        signal: stop,
        onProgress: (fraction) => {
          drawn = fraction * durationS;
          onProgress?.(fraction);
          wake();
        },
      });
    } else copy = await copyPicture(input, output);

    feeds = [languages.dub, languages.original ?? { iso: "und", name: "Original" }].map(({ iso, name }, i) => {
      const source = new AudioSampleSource({ codec: "aac", bitrate: AAC_BITRATE });
      output.addAudioTrack(source, { languageCode: iso, name, disposition: { default: i === 0, original: i === 1 } });
      return feed(sounds[i]!, source, stop);
    });
    await output.start();

    // Side by side: packets of a track that is ahead are kept in memory until
    // the others reach the same time.
    const sound = async (ready: (time: number) => Promise<unknown>) => {
      for (let time = STEP_S; time < durationS; time += STEP_S) {
        stop.throwIfAborted();
        await ready(time);
        for (const f of feeds) await f.until(time);
      }
    };
    if (copy) {
      await sound(async (time) => {
        onProgress?.(time / durationS);
        await copy.execute({ until: time });
      });
      await copy.execute();
    } else {
      const picture = drawing!.execute().finally(() => {
        drawn = Infinity;
        wake();
      });
      const beside = sound(async (time) => {
        while (time > drawn + AHEAD_S) await new Promise<void>((done) => (wake = done));
      });
      await Promise.all([picture, beside]);
    }
    for (const f of feeds) await f.until(Infinity);
    stop.throwIfAborted();
    await output.finalize();
    return memory && new Blob([memory.buffer!], { type: "video/mp4" });
  } catch (error) {
    failed.abort();
    await output.cancel().catch(() => {});
    throw signal?.aborted ? signal.reason : error;
  } finally {
    writer?.releaseLock();
    for (const f of feeds) await f.stop().catch(() => {});
    for (const i of inputs) i.dispose();
  }
}

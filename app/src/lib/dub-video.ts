/**
 * Reading and writing the video for a dub, in the browser.
 *
 * Mirli doesn't ship ffmpeg, so the page does both ends with Mediabunny: it
 * pulls the sound out of the dropped file, and at the end copies the picture
 * across untouched beside the new sound. Import this lazily; the AAC encoder
 * alone is over a megabyte.
 */

import {
  ALL_FORMATS,
  AudioBufferSink,
  AudioBufferSource,
  BlobSource,
  BufferTarget,
  Conversion,
  Input,
  Mp4OutputFormat,
  Output,
  UrlSource,
} from "mediabunny";
import { registerAacEncoder } from "@mediabunny/aac-encoder";

import { encodeWav } from "@/lib/audio-file";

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

/** The sound of a file as one buffer, in step with the picture from 0:00. */
async function decodeAudio(input: Input, durationS: number): Promise<AudioBuffer> {
  const track = await input.getPrimaryAudioTrack();
  if (!track) throw new Error("This video has no sound.");
  if (!(await track.canDecode())) throw new Error("This video's sound can't be read here.");
  let out: AudioBuffer | null = null;
  let peak = 0;
  for await (const { buffer, timestamp } of new AudioBufferSink(track).buffers()) {
    out ??= new AudioBuffer({
      length: Math.ceil(durationS * buffer.sampleRate),
      numberOfChannels: Math.min(2, buffer.numberOfChannels),
      sampleRate: buffer.sampleRate,
    });
    // A track may start before or after the picture does.
    const at = Math.round(timestamp * out.sampleRate);
    const channels = toStereo(Array.from({ length: buffer.numberOfChannels }, (_, c) => buffer.getChannelData(c)));
    if (buffer.numberOfChannels > 2) for (const ch of channels) for (const x of ch) peak = Math.max(peak, Math.abs(x));
    for (let c = 0; c < out.numberOfChannels; c++) {
      const whole = channels[Math.min(c, channels.length - 1)]!;
      const part = at < 0 ? whole.subarray(-at) : whole;
      const from = Math.max(0, at);
      if (from < out.length) out.getChannelData(c).set(part.subarray(0, out.length - from), from);
    }
  }
  if (!out) throw new Error("This video has no sound.");
  // Channels added together can go over full scale: turn it down, don't clip it.
  if (peak > 1) {
    for (let c = 0; c < out.numberOfChannels; c++) {
      const ch = out.getChannelData(c);
      for (let i = 0; i < ch.length; i++) ch[i]! /= peak;
    }
  }
  return out;
}

export interface VideoSound {
  wav: Blob;
  duration_s: number;
}

/** Check a dropped video and take its sound out as a WAV. */
export async function readVideo(file: File, maxS: number): Promise<VideoSound> {
  const input = open(new BlobSource(file));
  try {
    if (!(await input.canRead())) throw new Error("Use an MP4 or MOV video.");
    const video = await input.getPrimaryVideoTrack();
    if (!video) throw new Error("This file has no picture.");
    const duration_s = await video.computeDuration();
    if (duration_s > maxS) throw new Error(`Videos can be up to ${Math.round(maxS / 60)} minutes long.`);
    return { wav: encodeWav(await decodeAudio(input, duration_s)), duration_s };
  } finally {
    input.dispose();
  }
}

async function wavBuffer(url: string): Promise<AudioBuffer> {
  const res = await fetch(url);
  if (!res.ok) throw new Error("The dubbed sound could not be read.");
  const bytes = await res.arrayBuffer();
  // The rate in the file's header, so decoding doesn't resample it.
  const rate = new DataView(bytes).getUint32(24, true);
  return await new OfflineAudioContext(1, 1, rate).decodeAudioData(bytes);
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

/**
 * The finished MP4: the original picture copied as it is, the dub as the
 * first sound track and the original sound as the second. `original` is null
 * when nobody knows what is spoken.
 */
export async function exportDub(
  urls: { video: string; dub: string; original: string },
  languages: { dub: TrackLanguage; original: TrackLanguage | null },
): Promise<Blob> {
  // Always this encoder: the Windows one stops at 192 kbps.
  registerAacEncoder();
  const input = open(new UrlSource(urls.video));
  try {
    const sounds = await Promise.all([wavBuffer(urls.dub), wavBuffer(urls.original)]);
    const output = new Output({ format: new Mp4OutputFormat({ fastStart: "in-memory" }), target: new BufferTarget() });
    const copy = await copyPicture(input, output);
    const tracks = [languages.dub, languages.original ?? { iso: "und", name: "Original" }].map(({ iso, name }, i) => {
      const source = new AudioBufferSource({ codec: "aac", bitrate: AAC_BITRATE });
      output.addAudioTrack(source, { languageCode: iso, name, disposition: { default: i === 0, original: i === 1 } });
      return source;
    });
    await output.start();
    await Promise.all([copy.execute(), ...tracks.map((track, i) => track.add(sounds[i]!).then(() => track.close()))]);
    await output.finalize();
    return new Blob([output.target.buffer!], { type: "video/mp4" });
  } finally {
    input.dispose();
  }
}

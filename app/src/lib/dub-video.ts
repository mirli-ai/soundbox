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

/** The sound of a file as one buffer, in step with the picture from 0:00. */
async function decodeAudio(input: Input, durationS: number): Promise<AudioBuffer> {
  const track = await input.getPrimaryAudioTrack();
  if (!track) throw new Error("This video has no sound.");
  if (!(await track.canDecode())) throw new Error("This video's sound can't be read here.");
  let out: AudioBuffer | null = null;
  for await (const { buffer, timestamp } of new AudioBufferSink(track).buffers()) {
    out ??= new AudioBuffer({
      length: Math.ceil(durationS * buffer.sampleRate),
      numberOfChannels: Math.min(2, buffer.numberOfChannels),
      sampleRate: buffer.sampleRate,
    });
    // A track may start before or after the picture does.
    const at = Math.round(timestamp * out.sampleRate);
    for (let c = 0; c < out.numberOfChannels; c++) {
      const part = at < 0 ? buffer.getChannelData(c).subarray(-at) : buffer.getChannelData(c);
      const from = Math.max(0, at);
      if (from < out.length) out.getChannelData(c).set(part.subarray(0, out.length - from), from);
    }
  }
  if (!out) throw new Error("This video has no sound.");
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

/** AAC rate for speech over music, bits per second. */
const AAC_BITRATE = 256_000;

/**
 * The finished MP4: the original picture copied as it is, the dub as the
 * first sound track and the original sound as the second.
 */
export async function exportDub(videoUrl: string, dubUrl: string, originalUrl: string): Promise<Blob> {
  // Always this encoder: the Windows one stops at 192 kbps.
  registerAacEncoder();
  const input = open(new UrlSource(videoUrl));
  try {
    const [dub, original] = await Promise.all([wavBuffer(dubUrl), wavBuffer(originalUrl)]);
    const output = new Output({ format: new Mp4OutputFormat({ fastStart: "in-memory" }), target: new BufferTarget() });
    const copy = await Conversion.init({
      input,
      output,
      audio: { discard: true },
      copy: { mode: "forced" },
      composable: true,
      showWarnings: false,
    });
    if (copy.discardedTracks.some((d) => d.track.type === "video")) {
      throw new Error("This video's picture can't be copied into an MP4.");
    }
    const spanish = new AudioBufferSource({ codec: "aac", bitrate: AAC_BITRATE });
    const english = new AudioBufferSource({ codec: "aac", bitrate: AAC_BITRATE });
    output.addAudioTrack(spanish, { languageCode: "spa", name: "Spanish", disposition: { default: true, original: false } });
    output.addAudioTrack(english, { languageCode: "eng", name: "English", disposition: { default: false, original: true } });
    await output.start();
    await Promise.all([
      copy.execute(),
      spanish.add(dub).then(() => spanish.close()),
      english.add(original).then(() => english.close()),
    ]);
    await output.finalize();
    return new Blob([output.target.buffer!], { type: "video/mp4" });
  } finally {
    input.dispose();
  }
}

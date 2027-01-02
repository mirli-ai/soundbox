/**
 * The page's side of a long dub: a WAV made in parts, the sound of a video
 * read packet by packet, subtitle files in old encodings, and the small
 * decisions about names, voices and time left. Encoding needs a browser.
 */

import {
  AudioSample,
  AudioSampleSource,
  BufferTarget,
  EncodedPacket,
  EncodedVideoPacketSource,
  MovOutputFormat,
  Output,
} from "mediabunny";
import { describe, expect, it } from "vitest";

import { needsVoice, timeLeft, voiceless } from "../../app/src/components/dub/model.js";
import { freeName } from "../../app/src/components/dub/save-file.js";
import { decodeText, isSubtitles, languageOfFile } from "../../app/src/components/dub/subtitle-file.js";
import { createWavWriter } from "../../app/src/lib/audio-file.js";
import type { Dub } from "../../app/src/lib/dub-api.js";
import { readVideo } from "../../app/src/lib/dub-video.js";

async function readWav(blob: Blob) {
  const bytes = await blob.arrayBuffer();
  const view = new DataView(bytes);
  const channels = view.getUint16(22, true);
  const samples = new Int16Array(bytes, 44);
  return {
    channels,
    rate: view.getUint32(24, true),
    dataBytes: view.getUint32(40, true),
    size: bytes.byteLength,
    frames: samples.length / channels,
    /** One channel, from -1 to 1, to two places. */
    channel: (c: number) => Array.from(samples).filter((_, i) => i % channels === c).map((x) => Math.round((x / 0x7fff) * 100) / 100),
  };
}

describe("a WAV made in parts", () => {
  const writer = (frames: number, more = {}) =>
    createWavWriter({ channels: 1, sampleRate: 8000, frames, partFrames: 4, ...more });

  it("keeps silence where nothing was written, and its length", async () => {
    const wav = writer(14);
    wav.write(2, [Float32Array.of(0.1, 0.2, 0.3)]);
    wav.write(11, [Float32Array.of(0.5, 0.5, 0.5, 0.5, 0.5)]);
    const out = await readWav(await wav.finish());
    expect(out.channel(0)).toEqual([0, 0, 0.1, 0.2, 0.3, 0, 0, 0, 0, 0, 0, 0.5, 0.5, 0.5]);
    expect(out).toMatchObject({ rate: 8000, channels: 1, dataBytes: 28, size: 72 });
  });

  it("drops what comes before 0:00, and survives times that step back a little", async () => {
    const wav = writer(6);
    wav.write(-2, [Float32Array.of(0.9, 0.9, 0.1, 0.1, 0.1)]);
    wav.write(2, [Float32Array.of(0.2, 0.2, 0.2)]);
    wav.write(3, [Float32Array.of(0.3, 0.3, 0.3)]);
    expect((await readWav(await wav.finish())).channel(0)).toEqual([0.1, 0.1, 0.2, 0.2, 0.3, 0.3]);
  });

  it("turns the whole file down by its loudest moment, or clips", async () => {
    const sound = [Float32Array.of(0.5, 0.5, 0.5, 0.5, 1.5, 1, 1, 1, 2, 0.5, 0.5, 0.5)];
    const quiet = writer(12, { turnDown: true });
    quiet.write(0, sound);
    expect((await readWav(await quiet.finish())).channel(0)).toEqual([0.25, 0.25, 0.25, 0.25, 0.75, 0.5, 0.5, 0.5, 1, 0.25, 0.25, 0.25]);
    const loud = writer(12);
    loud.write(0, sound);
    expect((await readWav(await loud.finish())).channel(0).slice(4, 10)).toEqual([1, 1, 1, 1, 1, 0.5]);
  });
});

/** A MOV with a made-up picture `seconds` long and uncompressed sound from `from` to `to`. */
async function movie(seconds: number, channels: number, from: number, to: number, level: (channel: number) => number): Promise<File> {
  const rate = 8000;
  const output = new Output({ format: new MovOutputFormat(), target: new BufferTarget() });
  const picture = new EncodedVideoPacketSource("vp9");
  const sound = new AudioSampleSource({ codec: "pcm-f32" });
  output.addVideoTrack(picture);
  output.addAudioTrack(sound);
  await output.start();
  for (let i = 0; i < seconds; i++) {
    const packet = new EncodedPacket(Uint8Array.of(0x82, 0x49, 0x83, 0x42, 0), i ? "delta" : "key", i, 1);
    await picture.add(packet, { decoderConfig: { codec: "vp09.00.10.08", codedWidth: 64, codedHeight: 64 } });
  }
  for (let at = from; at < to; at++) {
    const data = Float32Array.from({ length: rate * channels }, (_, i) => level(i % channels));
    const sample = new AudioSample({ data, format: "f32", numberOfChannels: channels, sampleRate: rate, timestamp: at });
    await sound.add(sample);
    sample.close();
  }
  await output.finalize();
  return new File([output.target.buffer!], "made-up.mov", { type: "video/quicktime" });
}

describe("reading a video's sound", () => {
  it("is as long as the picture, with silence before sound that starts late and after sound that ends early", async () => {
    const seen: number[] = [];
    const { wav, duration_s } = await readVideo(await movie(4, 2, 1, 3, (c) => (c ? -0.25 : 0.5)), 60, {
      onProgress: (f) => seen.push(f),
    });
    expect(duration_s).toBeCloseTo(4);
    const out = await readWav(wav);
    expect(out).toMatchObject({ channels: 2, rate: 8000, frames: 32_000 });
    const left = out.channel(0);
    expect([left[7999], left[8000], left[23_999], left[24_000]]).toEqual([0, 0.5, 0.5, 0]);
    expect(out.channel(1)[16_000]).toBe(-0.25);
    expect(seen.length).toBeGreaterThan(0);
    expect(seen.every((f, i) => f >= 0 && f <= 1 && f >= (seen[i - 1] ?? 0))).toBe(true);
  });

  it("mixes surround to two channels without clipping", async () => {
    const { wav } = await readVideo(await movie(1, 6, 0, 1, () => 0.8), 60);
    const out = await readWav(wav);
    expect(out.channels).toBe(2);
    expect(out.channel(0)[100]).toBe(1);
  });

  it("stops when cancelled, and refuses a video that is too long", async () => {
    const file = await movie(3, 1, 0, 3, () => 0.1);
    const stop = new AbortController();
    const reading = readVideo(file, 60, { signal: stop.signal, onProgress: () => stop.abort() });
    await expect(reading).rejects.toThrow(/abort/i);
    await expect(readVideo(file, 2)).rejects.toThrow("minutes long");
  });
});

describe("subtitle files", () => {
  it("reads UTF-8, UTF-16 and the old Windows code page", () => {
    const wide = (text: string, little: boolean) =>
      Uint8Array.from([...`\uFEFF${text}`].flatMap((ch) => {
        const unit = ch.charCodeAt(0);
        return little ? [unit & 255, unit >> 8] : [unit >> 8, unit & 255];
      }));
    expect(decodeText(new TextEncoder().encode("\uFEFF¿Qué? 日本"))).toBe("¿Qué? 日本");
    expect(decodeText(wide("¿Qué? 日本", true))).toBe("¿Qué? 日本");
    expect(decodeText(wide("¿Qué? 日本", false))).toBe("¿Qué? 日本");
    // No curly quotes here: Node reads this code page as Latin-1, browsers don't.
    expect(decodeText(Uint8Array.of(0xbf, 0x51, 0x75, 0xe9, 0x3f))).toBe("¿Qué?");
    expect(decodeText(Uint8Array.of(0xcf, 0xf0, 0xe8, 0xe2, 0xe5, 0xf2), "ru")).toBe("Привет");
    expect(decodeText(Uint8Array.of(0x93, 0xfa, 0x96, 0x7b), "ja")).toBe("日本");
  });

  it("knows one by its name, and the language a name carries", () => {
    expect(["a.srt", "a.VTT", "a.mp4", "srt"].map((name) => isSubtitles({ name }))).toEqual([true, true, false, false]);
    const languages = [{ code: "es", iso: "spa" }, { code: "pt", iso: "por" }];
    const of = (name: string) => languageOfFile(name, languages);
    expect([of("Talk.es.srt"), of("Talk.spa.vtt"), of("Talk.pt-BR.srt"), of("Talk.de.srt"), of("es.srt")]).toEqual(["es", "es", "pt", null, null]);
  });
});

describe("the dub page", () => {
  it("numbers a file that is already in the folder", async () => {
    const there = new Set(["Talk (Spanish).mp4", "Talk (Spanish) (2).mp4"]);
    const taken = (name: string) => Promise.resolve(there.has(name));
    expect(await freeName("Talk (Spanish).mp4", taken)).toBe("Talk (Spanish) (3).mp4");
    expect(await freeName("Talk (French).mp4", taken)).toBe("Talk (French).mp4");
  });

  it("says how long is left only when it is known", () => {
    expect([null, undefined, 0, 59, 60, 61, 700].map(timeLeft)).toEqual([
      null,
      null,
      "less than a minute left",
      "less than a minute left",
      "about 1 min left",
      "about 2 min left",
      "about 12 min left",
    ]);
  });

  it("needs a library voice when there is no video to copy one from", () => {
    const dub = (video: boolean, consent: boolean) =>
      ({
        video: video ? { original_name: "a.mp4", mime: "video/mp4", ready: true } : null,
        consent_at: consent ? "2027-01-01T00:00:00Z" : null,
        speakers: [{ id: "s1", name: "A", voice_id: null }, { id: "s2", name: "B", voice_id: "v" }],
        lines: [{ id: "l1", speaker: "s1" }, { id: "l2", speaker: "s2" }],
      }) as Dub;
    expect([...voiceless(dub(true, true))]).toEqual([]);
    expect([...voiceless(dub(true, false))]).toEqual(["s1"]);
    expect([...voiceless(dub(false, true))]).toEqual(["s1"]);
    expect(needsVoice(dub(false, true), ["l2"])).toBe(false);
    expect(needsVoice(dub(false, true), ["l1", "l2"])).toBe(true);
  });
});

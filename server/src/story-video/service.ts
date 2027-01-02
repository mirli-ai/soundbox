/**
 * The picture behind a story: attaching a video, its original sound, named
 * markers, frames for an agent to look at, and export.
 *
 * One timeline second is one second of the video, from the video's own 0:00.
 * The original sound is an ordinary clip at 0:00 on its own lane, so it can be
 * muted, moved and mixed like anything else.
 */

import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createWriteStream, mkdirSync } from "node:fs";
import { copyFile, mkdtemp, readFile, readdir, rename, rm, stat, statfs, utimes, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, extname, join, parse } from "node:path";
import { type Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";

import { ORIGINAL_SOUND } from "../duck-lanes.js";
import * as dsp from "../audio/dsp.js";
import { capture, detectFfmpeg } from "../audio/encode.js";
import { resampleFast } from "../audio/master.js";
import { runMusicMaster } from "../audio/music-master-worker.js";
import { sumLanes } from "../audiobook/export-mix.js";
import { type ZipEntry, writeZip } from "../audiobook/export-zip.js";
import { ModelError } from "../errors.js";
import type { JobHandle } from "../jobs.js";
import { getLogger } from "../logging.js";
import { importSourceFile } from "../safePath.js";
import type { Job, MasterSettings } from "../schemas.js";
import { type MirliService, NothingToMixError } from "../service.js";
import { StudioNotOpenError } from "../story-hub.js";
import { MAX_VIDEO_BYTES, VIDEO_EXTS, exportExt, muxVideo, probeVideo, slicePadded } from "./media.js";
import type { StoryMarker, VideoRow } from "./store.js";

const log = getLogger("mirli.video");

const DAY_MS = 24 * 60 * 60 * 1000;
/** Left free on the disk after an upload or an export. */
const DISK_RESERVE_BYTES = 512 * 1024 * 1024;
export const MAX_MARKERS = 500;
export const MAX_FRAMES = 12;
/** Reading every frame of 15 minutes of video. */
const SCAN_TIMEOUT_MS = 10 * 60_000;
/** The highest lane the segment schema allows. */
const MAX_LANE = 16;

export interface StoryVideo {
  id: string;
  story_id: string;
  name: string;
  url: string;
  mime: string;
  size_bytes: number;
  duration_s: number;
  width: number;
  height: number;
  fps: number | null;
  codec: string;
  /** `pending`: the file has sound that is not in the library yet. */
  audio: "none" | "pending" | "ready";
  audio_sound_id: string | null;
  created_at: string;
}

export interface StoryPicture {
  video: StoryVideo | null;
  markers: StoryMarker[];
}

export interface VideoFrame {
  at_s: number;
  jpeg: Buffer;
}

/** What an export job made. `mix` is a region's soundtrack as WAV: the studio
 *  cuts the picture itself, because a cut that starts between two key frames
 *  has to be re-encoded and only a browser can do that here. */
export interface VideoExport {
  id: string;
  kind: "video" | "mix" | "stems";
  url: string;
  file_name: string;
  size_bytes: number;
  duration_s: number;
}

export class VideoTooLargeError extends Error {}
/** The original sound is already on the timeline. */
export class AudioAlreadyInError extends Error {}

const services = new WeakMap<MirliService, StoryVideoService>();

/** The video service for this server. One per MirliService. */
export function storyVideos(svc: MirliService): StoryVideoService {
  let service = services.get(svc);
  if (!service) services.set(svc, (service = new StoryVideoService(svc)));
  return service;
}

/** A name that is safe as a file name on every platform. */
export function fileStem(name: string): string {
  // eslint-disable-next-line no-control-regex
  const clean = name.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ").replace(/\s+/g, " ").replace(/^[. ]+|[. ]+$/g, "");
  // By character, as half an emoji can't go in a header, up to 80 of them and
  // what a file system takes: 255 bytes, with room for an id and an ending.
  let out = "";
  let bytes = 0;
  for (const c of [...clean].slice(0, 80)) {
    bytes += Buffer.byteLength(c);
    if (bytes > 220) break;
    out += c;
  }
  return out.trim() || "Video";
}

export class StoryVideoService {
  constructor(private readonly svc: MirliService) {}

  private get store() {
    return this.svc.db.storyVideos;
  }

  private get dir(): string {
    return this.svc.config.paths.videos;
  }

  /** Where an export goes to stay. */
  private get keptDir(): string {
    return join(this.svc.config.paths.root, "exports", "videos");
  }

  private get keptStemsDir(): string {
    return join(this.svc.config.paths.root, "exports", "stems");
  }

  /** Exports waiting to be downloaded. Swept after a day. Also a note for each
   *  kept one, `<id>.kept`, with its file's name. */
  private get exportsDir(): string {
    return join(this.svc.config.paths.cache, "video-exports");
  }

  private requireStory(storyId: string): void {
    if (this.svc.getStory(storyId) === null) throw new ModelError("Story not found.");
  }

  private present(row: VideoRow): StoryVideo {
    return {
      id: row.id,
      story_id: row.story_id,
      name: row.name,
      url: `/api/stories/${row.story_id}/video/${row.id}/file`,
      mime: row.mime,
      size_bytes: row.size_bytes,
      duration_s: row.duration_s,
      width: row.width,
      height: row.height,
      fps: row.fps,
      codec: row.codec,
      audio: !row.has_audio ? "none" : row.audio_sound_id ? "ready" : "pending",
      audio_sound_id: row.audio_sound_id,
      created_at: row.created_at,
    };
  }

  picture(storyId: string): StoryPicture {
    const row = this.store.current(storyId);
    return { video: row ? this.present(row) : null, markers: this.store.markers(storyId) };
  }

  /** The file behind a video of this story, attached or just taken off. */
  file(storyId: string, videoId: string): { path: string; mime: string; name: string } | null {
    const row = this.store.get(storyId, videoId);
    return row ? { path: join(this.dir, row.filename), mime: row.mime, name: row.name } : null;
  }

  /* ---------------------------------------------------------------- attach */

  private async checkDisk(dir: string, bytes: number, what = "that video"): Promise<void> {
    const { bavail, bsize } = await statfs(dir);
    if (bavail * bsize < bytes + DISK_RESERVE_BYTES) throw new ModelError(`Not enough disk space for ${what}.`);
  }

  /** Attach an uploaded video, read from `body` as it arrives. */
  async attachStream(storyId: string, name: string, body: Readable, expectedBytes: number | null): Promise<StoryPicture> {
    this.requireStory(storyId);
    if (expectedBytes !== null && expectedBytes > MAX_VIDEO_BYTES) throw new VideoTooLargeError();
    return this.attach(storyId, name, async (path) => {
      await this.checkDisk(this.dir, expectedBytes ?? 0);
      let bytes = 0;
      const count = new Transform({
        transform(chunk: Buffer, _enc, done) {
          bytes += chunk.length;
          if (bytes > MAX_VIDEO_BYTES) done(new VideoTooLargeError());
          else done(null, chunk);
        },
      });
      await pipeline(body, count, createWriteStream(path));
      // A connection that dropped can end the stream without an error.
      if (expectedBytes !== null && bytes !== expectedBytes) throw new ModelError("The upload was cut short.");
      if (bytes === 0) throw new ModelError("The file is empty.");
    });
  }

  /** Attach a copy of a video on this computer, and bring its sound in. */
  async attachPath(storyId: string, path: string): Promise<StoryPicture> {
    if (!this.svc.capabilities.filesystem) throw new ModelError("This server can't read files by path.");
    this.requireStory(storyId);
    const source = importSourceFile(path, { what: "video", exts: VIDEO_EXTS, maxBytes: MAX_VIDEO_BYTES });
    await this.attach(storyId, parse(source).name, async (target) => {
      await this.checkDisk(this.dir, (await stat(source)).size);
      await copyFile(source, target);
      // The copy keeps the source's date, and the sweep goes by it.
      const now = new Date();
      await utimes(target, now, now);
    });
    await this.extractAudio(storyId);
    return this.picture(storyId);
  }

  private async attach(storyId: string, name: string, write: (path: string) => Promise<void>): Promise<StoryPicture> {
    mkdirSync(this.dir, { recursive: true });
    const id = randomUUID();
    const part = join(this.dir, `${id}.part`);
    try {
      await write(part);
      const probe = await probeVideo(part);
      const filename = id + probe.ext;
      const size = (await stat(part)).size;
      await rename(part, join(this.dir, filename));
      try {
        // The story can go while the file is still arriving.
        this.requireStory(storyId);
        this.store.attach({
          id,
          story_id: storyId,
          name: [...name.trim()].slice(0, 200).join("") || "Video",
          filename,
          mime: probe.mime,
          size_bytes: size,
          duration_s: probe.duration_s,
          width: probe.width,
          height: probe.height,
          fps: probe.fps,
          codec: probe.codec,
          has_audio: probe.has_audio ? 1 : 0,
        });
      } catch (exc) {
        await rm(join(this.dir, filename), { force: true });
        throw exc;
      }
    } finally {
      await rm(part, { force: true }).catch(() => {});
    }
    this.svc.stories.changed(storyId);
    return this.picture(storyId);
  }

  detach(storyId: string): boolean {
    const done = this.store.detach(storyId);
    if (done) this.svc.stories.changed(storyId);
    return done;
  }

  restore(storyId: string, videoId: string): StoryPicture | null {
    const before = this.store.get(storyId, videoId);
    if (before === null || !this.store.restore(storyId, videoId)) return null;
    if (this.store.owesClip(before)) {
      if (this.store.soundExists(before.audio_sound_id!)) this.placeAudio(before, before.audio_sound_id!);
      else this.store.forgetAudio(videoId);
    }
    this.svc.stories.changed(storyId);
    return this.picture(storyId);
  }

  /* -------------------------------------------------------- original sound */

  /**
   * Put a video's own sound in the library and on a free lane at 0:00. Its
   * level is left alone: it is what everything else is scored against.
   */
  addAudio(storyId: string, videoId: string, audio: dsp.Audio, sampleRate: number): StoryPicture {
    const row = this.store.get(storyId, videoId);
    if (row === null) throw new ModelError("Video not found.");
    if (row.audio_sound_id !== null) throw new AudioAlreadyInError();
    const sound = this.svc.importSound(audio, sampleRate, {
      name: `${row.name} (original sound)`,
      source: "import",
      projectId: this.svc.getStory(storyId)?.project_id ?? null,
      normalize: false,
    });
    // Everything from the check above to here is synchronous, so two tabs
    // can't both get this far.
    this.store.claimAudio(videoId, sound.id);
    if (row.removed_at === null) this.placeAudio(row, sound.id);
    else this.store.oweClip(row);
    this.svc.stories.changed(storyId);
    return this.picture(storyId);
  }

  /** On a lane of its own, or the one the replaced video's sound had, mixed
   *  the way that one was. */
  private placeAudio(video: VideoRow, soundId: string): void {
    const storyId = video.story_id;
    const before = this.store.replaced(video);
    // Its lane went with it, so a track there now was added since.
    const used = this.usedLanes(storyId);
    const lane = before && before.lane >= 0 && !used.has(before.lane) ? before.lane : this.freeLane(used);
    if (before?.track) this.store.copyTrack(before.track, lane);
    else this.svc.updateTrack(storyId, lane, { name: ORIGINAL_SOUND, speech: true });
    this.svc.createSegment(storyId, {
      sound_id: soundId, track_index: lane, start_s: 0, text: "", kind: "line", speaker: ORIGINAL_SOUND,
      gain_db: before?.gain_db, muted: before?.muted,
    });
  }

  /** The video's sound track turned out to be empty. */
  skipAudio(storyId: string, videoId: string): StoryPicture | null {
    if (this.store.get(storyId, videoId) === null) return null;
    this.store.clearAudio(videoId);
    this.svc.stories.changed(storyId);
    return this.picture(storyId);
  }

  private usedLanes(storyId: string): Set<number> {
    return new Set([
      ...this.svc.listSegments(storyId).map((s) => s.track_index),
      ...this.svc.listTracks(storyId).map((t) => t.track_index),
    ]);
  }

  private freeLane(used: Set<number>): number {
    for (let lane = 0; lane <= MAX_LANE; lane++) if (!used.has(lane)) return lane;
    return MAX_LANE;
  }

  /**
   * Take the sound out with ffmpeg when it is installed. Without it the video
   * stays `pending` and the studio does it the next time the story is open.
   */
  private async extractAudio(storyId: string): Promise<void> {
    const row = this.store.current(storyId);
    if (row === null || !row.has_audio || row.audio_sound_id !== null) return;
    if (!(await detectFfmpeg()).available) return;
    const tmp = await mkdtemp(join(tmpdir(), "mirli-video-"));
    try {
      const wav = join(tmp, "sound.wav");
      const { code, out } = await capture(
        // copyts and first_pts=0: the file's own clock, which the picture is
        // shown by. A track that starts late gets silence up front.
        ["-v", "error", "-nostdin", "-y", "-copyts", "-i", join(this.dir, row.filename), "-map", "0:a:0", "-vn",
          "-af", "aresample=48000:async=1:first_pts=0", "-ac", "2", "-c:a", "pcm_s16le", wav],
        5 * 60_000,
      );
      if (code !== 0) {
        log.info(`no sound taken from video ${row.id}: ${out.trim().slice(-300)}`);
        return;
      }
      const { audio, sampleRate } = dsp.readWav(wav);
      this.addAudio(storyId, row.id, audio, sampleRate);
    } catch (exc) {
      if (!(exc instanceof AudioAlreadyInError)) throw exc;
    } finally {
      await rm(tmp, { recursive: true, force: true }).catch(() => {});
    }
  }

  /* --------------------------------------------------------------- markers */

  addMarkers(storyId: string, markers: { id?: string; at_s: number; name?: string }[]): StoryMarker[] {
    this.requireStory(storyId);
    const existing = this.store.markers(storyId);
    if (existing.length + markers.length > MAX_MARKERS) throw new ModelError(`A story can have up to ${MAX_MARKERS} markers.`);
    const given = markers.flatMap((m) => m.id ?? []);
    if (new Set(given).size < given.length) throw new ModelError("Two markers have the same id.");
    const ids = new Set(existing.map((m) => m.id));
    let n = existing.length;
    const added = markers.map((m) => ({
      id: m.id && !ids.has(m.id) ? m.id : randomUUID(),
      at_s: m.at_s,
      name: m.name?.trim() || `Marker ${++n}`,
    }));
    this.store.addMarkers(storyId, added);
    this.svc.stories.changed(storyId);
    return added.map((m) => ({ ...m, story_id: storyId }));
  }

  updateMarker(storyId: string, markerId: string, patch: { at_s?: number; name?: string }): StoryMarker | null {
    const marker = this.store.updateMarker(storyId, markerId, patch);
    if (marker) this.svc.stories.changed(storyId);
    return marker;
  }

  /** True when any of them was there to remove. */
  removeMarkers(storyId: string, markerIds: string[]): boolean {
    const gone = this.store.removeMarkers(storyId, markerIds) > 0;
    if (gone) this.svc.stories.changed(storyId);
    return gone;
  }

  /**
   * Put a marker on every cut in the picture. The studio reads the frames, so
   * it has to be open. Cuts that already have a marker are left alone.
   */
  async markCuts(storyId: string, sensitivity = 50): Promise<StoryMarker[]> {
    this.requireStory(storyId);
    const row = this.store.current(storyId);
    if (row === null) throw new ModelError("This story has no video.");
    let reply: unknown;
    try {
      reply = await this.svc.stories.ask(storyId, "cuts", { video_id: row.id, sensitivity }, SCAN_TIMEOUT_MS);
    } catch (exc) {
      if (exc instanceof StudioNotOpenError) throw new ModelError("Finding cuts needs the story open in the studio.");
      throw exc;
    }
    if (this.store.current(storyId)?.id !== row.id) throw new ModelError("The video changed meanwhile. Try again.");
    const near = 0.5 / (row.fps ?? 25);
    const marked = this.store.markers(storyId);
    const cuts = (Array.isArray(reply) ? reply : []).filter(
      (at): at is number =>
        typeof at === "number" && at >= 0 && at <= row.duration_s && !marked.some((m) => Math.abs(m.at_s - at) <= near),
    );
    if (cuts.length === 0) return [];
    const first = Math.max(0, ...marked.map((m) => Number(/^Cut (\d+)$/.exec(m.name)?.[1] ?? 0))) + 1;
    return this.addMarkers(storyId, cuts.map((at, i) => ({ at_s: Math.round(at * 1000) / 1000, name: `Cut ${first + i}` })));
  }

  /* ---------------------------------------------------------------- frames */

  /**
   * Stills for an agent to look at. From ffmpeg when it is installed, else
   * from the studio, which can decode what the browser can.
   */
  async frames(storyId: string, times: number[] | null, width = 640): Promise<VideoFrame[]> {
    this.requireStory(storyId);
    const row = this.store.current(storyId);
    if (row === null) throw new ModelError("This story has no video.");
    // The last frame starts one frame before the end.
    const last = Math.max(0, row.duration_s - 1 / (row.fps ?? 25));
    const wanted = (times ?? Array.from({ length: 8 }, (_, i) => ((i + 0.5) * row.duration_s) / 8))
      .slice(0, MAX_FRAMES)
      .map((t) => Math.round(Math.min(Math.max(0, t), last) * 1000) / 1000);
    if ((await detectFfmpeg()).available) {
      const path = join(this.dir, row.filename);
      const frames: VideoFrame[] = [];
      for (const at_s of wanted) {
        const jpeg = await grabFrame(path, at_s, width);
        if (jpeg) frames.push({ at_s, jpeg });
      }
      if (frames.length > 0) return frames;
    }
    let reply: unknown;
    try {
      reply = await this.svc.stories.ask(storyId, "frames", { times: wanted, width }, 30_000);
    } catch (exc) {
      if (exc instanceof StudioNotOpenError) {
        throw new ModelError("Reading frames needs ffmpeg on this computer, or the story open in the studio.");
      }
      throw exc;
    }
    const list = Array.isArray(reply) ? (reply as { at_s?: unknown; jpeg?: unknown }[]) : [];
    return list.flatMap((f) =>
      typeof f.at_s === "number" && typeof f.jpeg === "string"
        ? [{ at_s: f.at_s, jpeg: Buffer.from(f.jpeg, "base64") }]
        : [],
    );
  }

  /* ---------------------------------------------------------------- export */

  /**
   * The soundtrack as the export will have it: the same mix, devices and
   * loudness as an audio export. Null when nothing on the timeline is heard.
   */
  private async soundtrack(
    storyId: string,
    mastering: MasterSettings | null,
    handle: JobHandle,
  ): Promise<{ audio: dsp.Audio; sampleRate: number } | null> {
    let mix;
    try {
      mix = this.svc.mixStory(storyId, handle);
    } catch (exc) {
      if (exc instanceof NothingToMixError) return null;
      throw exc;
    }
    if (mix === null) throw new ModelError("Story not found.");
    let { audio, sampleRate } = mix;
    if (mastering) {
      handle.progress(0.3, "Mastering", "encoding");
      const tmp = await mkdtemp(join(tmpdir(), "mirli-video-"));
      try {
        const source = join(tmp, "mix.wav");
        const target = join(tmp, "master.wav");
        dsp.writeWav(source, audio, sampleRate);
        await runMusicMaster({ source, target, settings: mastering }, handle.signal);
        ({ audio, sampleRate } = dsp.readWav(target));
      } finally {
        await rm(tmp, { recursive: true, force: true }).catch(() => {});
      }
    } else {
      audio = dsp.processAudio(audio, sampleRate, {
        trim: false,
        normalizeLufs: this.svc.config.settings.normalize_lufs,
      });
    }
    handle.checkCancelled();
    if (sampleRate !== 48_000 && sampleRate !== 44_100) {
      audio = resampleFast(audio, sampleRate, 48_000);
      sampleRate = 48_000;
    }
    return { audio: audio.slice(0, 2), sampleRate };
  }

  /**
   * Export the story's video with the timeline as its sound. With `region`,
   * only that stretch of the soundtrack (see `VideoExport`). `keep` writes to
   * the exports folder for good instead of somewhere a download comes from.
   * Refused while the video's own sound is still inside it, which would leave
   * it out of the export, unless `withoutOriginal`.
   */
  submitExport(
    storyId: string,
    options: { mastering?: MasterSettings | null; region?: { from_s: number; to_s: number } | null; keep?: boolean; withoutOriginal?: boolean } = {},
  ): Job {
    this.requireStory(storyId);
    const row = this.store.current(storyId);
    if (row === null) throw new ModelError("This story has no video.");
    const { mastering = null, region = null, keep = false } = options;
    if (region && !(region.from_s < region.to_s && region.from_s < row.duration_s)) {
      throw new ModelError("That region has no picture in it.");
    }
    if (!options.withoutOriginal) this.requireOriginal(row);
    exportExt(row.codec); // refuses a picture that can't be exported before any work
    const title = fileStem(this.svc.getStory(storyId)!.title);
    void this.sweepExports();
    return this.svc.jobs.submit("export", { story_id: storyId, video: true }, async (handle) => {
      try {
        const made = await this.runExport(storyId, row, title, { mastering, region, keep }, handle);
        return { sounds: [], story_id: storyId, export: made };
      } catch (exc) {
        handle.checkCancelled(); // an aborted step throws its own error
        throw exc;
      }
    });
  }

  /** Refuse while the video's own sound is still inside it: the export would
   *  go out without it. */
  private requireOriginal(row: VideoRow | null): void {
    if (row?.has_audio && row.audio_sound_id === null) {
      throw new ModelError("The video's own sound isn't on the timeline yet. Open the story in the studio to add it, or set without_original to export without it.");
    }
  }

  /** So that its download link finds an export kept under another name. */
  private async noteKept(id: string, name: string): Promise<void> {
    mkdirSync(this.exportsDir, { recursive: true });
    await writeFile(join(this.exportsDir, `${id}.kept`), name);
  }

  private async runExport(
    storyId: string,
    row: VideoRow,
    title: string,
    { mastering, region, keep }: {
      mastering: MasterSettings | null;
      region: { from_s: number; to_s: number } | null;
      keep: boolean;
    },
    handle: JobHandle,
  ): Promise<(VideoExport & { path: string }) | null> {
    handle.progress(0.05, "Mixing", "encoding");
    const soundtrack = await this.soundtrack(storyId, mastering, handle);
    const id = randomUUID();
    const dir = keep ? this.keptDir : this.exportsDir;
    mkdirSync(dir, { recursive: true });

    if (region) {
      if (!soundtrack) return null; // silent: the picture goes out on its own
      const { audio, sampleRate } = soundtrack;
      const to = Math.min(region.to_s, row.duration_s);
      const cut = slicePadded(audio, Math.round(region.from_s * sampleRate), Math.round(to * sampleRate));
      const path = join(dir, `${id}.wav`);
      const size = dsp.writeWav(path, cut, sampleRate);
      return { ...this.exported(storyId, id, "mix", ".wav", title, size, to - region.from_s), path };
    }

    const ext = exportExt(row.codec);
    const name = keep ? `${title} ${id.slice(0, 8)}${ext}` : id + ext;
    const path = join(dir, name);
    // Under another name until it is whole: a crash leaves no broken video.
    const part = join(dir, `${id}.part`);
    await this.checkDisk(dir, row.size_bytes);
    handle.progress(0.4, "Writing the video", "encoding");
    try {
      await muxVideo({
        source: join(this.dir, row.filename),
        target: part,
        codec: row.codec,
        durationS: row.duration_s,
        sizeBytes: row.size_bytes,
        soundtrack,
        signal: handle.signal,
        onProgress: (p) => {
          if (!handle.cancelled) handle.progress(0.4 + p * 0.6);
        },
      });
      await rename(part, path);
    } catch (exc) {
      await rm(part, { force: true }).catch(() => {});
      throw exc;
    }
    if (keep) await this.noteKept(id, name);
    return { ...this.exported(storyId, id, "video", ext, title, (await stat(path)).size, row.duration_s), path };
  }

  private exported(
    storyId: string, id: string, kind: VideoExport["kind"], ext: string, title: string, size: number, duration: number,
  ): VideoExport {
    return {
      id,
      kind,
      url: `/api/stories/${storyId}/video/exports/${id}${ext}`,
      file_name: title + ext,
      size_bytes: size,
      duration_s: Math.round(duration * 1000) / 1000,
    };
  }

  /**
   * Every heard track as its own WAV, plus their mix, in one zip for another
   * editor. All start at 0:00 and have the same length, which is the video's
   * when there is one. One gain over all of them, the one that gives the other
   * exports their loudness, so the tracks add up to the mix. `keep` and
   * `withoutOriginal` are as in `submitExport`.
   */
  submitStems(
    storyId: string,
    { keep = false, withoutOriginal = false }: { keep?: boolean; withoutOriginal?: boolean } = {},
  ): Job {
    this.requireStory(storyId);
    if (!withoutOriginal) this.requireOriginal(this.store.current(storyId));
    const title = fileStem(this.svc.getStory(storyId)!.title);
    void this.sweepExports();
    return this.svc.jobs.submit("export", { story_id: storyId, stems: true }, async (handle) => {
      const mixed = this.svc.mixLanes(storyId, handle);
      if (mixed === null) throw new ModelError("Story not found.");
      const names = new Map(this.svc.listTracks(storyId).map((t) => [t.track_index, t.name]));
      const from = mixed.sampleRate;
      const loudness = this.exportGain(dsp.trimTail(sumLanes(mixed.lanes), mixed.dryFrames), from);
      const sampleRate = from === 48_000 || from === 44_100 ? from : 48_000;
      const frames = Math.round((this.store.current(storyId)?.duration_s ?? mixed.frames / from) * sampleRate);
      const stems = [...mixed.lanes.keys()]
        .sort((a, b) => a - b)
        .map((lane) => {
          const audio = mixed.lanes.get(lane)!;
          mixed.lanes.delete(lane); // a long story's tracks are large: hold each once
          return {
            name: names.get(lane) || `Track ${lane}`,
            audio: slicePadded(from === sampleRate ? audio : resampleFast(audio, from, sampleRate), 0, frames),
          };
        });
      const width = Math.max(...stems.map((s) => s.audio.length));
      const mix = Array.from({ length: width }, () => new Float32Array(frames));
      let peak = 0;
      for (const { audio } of stems) {
        mix.forEach((out, ch) => {
          const source = audio[Math.min(ch, audio.length - 1)]!;
          for (let i = 0; i < frames; i++) {
            out[i]! += source[i]!;
            peak = Math.max(peak, Math.abs(source[i]!));
          }
        });
      }
      for (const channel of mix) for (const v of channel) peak = Math.max(peak, Math.abs(v));
      const gain = Math.min(loudness, peak > 0 ? 0.99 / peak : 1);

      const id = randomUUID();
      const dir = keep ? this.keptStemsDir : this.exportsDir;
      const name = keep ? `${title} stems ${id.slice(0, 8)}.zip` : `${id}.zip`;
      const path = join(dir, name);
      // Under another name until it is whole: a crash leaves no broken zip.
      const part = join(dir, `${id}.part`);
      mkdirSync(dir, { recursive: true });
      // Once as WAVs and once in the zip, often on the same disk.
      const bytes = frames * width * 3 * (stems.length + 1);
      await this.checkDisk(dir, bytes * 2, "the stems");
      await this.checkDisk(tmpdir(), bytes, "the stems");
      const tmp = await mkdtemp(join(tmpdir(), "mirli-stems-"));
      try {
        const entries: ZipEntry[] = [];
        const files = [...stems.map((s, i) => ({ ...s, name: `${String(i + 1).padStart(2, "0")} ${fileStem(s.name)}` })),
          { name: "Mix", audio: mix }];
        for (const [i, file] of files.entries()) {
          await new Promise(setImmediate); // lets a cancel in
          handle.checkCancelled();
          handle.progress(0.6 + (0.3 * i) / files.length, "Writing the tracks", "encoding");
          const source = join(tmp, `${i}.wav`);
          const audio = gain === 1 ? file.audio : file.audio.map((ch) => ch.map((v) => v * gain));
          dsp.writeWav(source, audio, sampleRate);
          entries.push({ name: `${file.name}.wav`, source });
        }
        await writeZip(part, entries);
        handle.checkCancelled();
        await rename(part, path);
        if (keep) await this.noteKept(id, name);
        const made = this.exported(
          storyId, id, "stems", ".zip", `${title} stems`, (await stat(path)).size, frames / sampleRate,
        );
        return { sounds: [], story_id: storyId, export: { ...made, path, files: entries.map((e) => e.name) } };
      } catch (exc) {
        await rm(part, { force: true }).catch(() => {});
        throw exc;
      } finally {
        await rm(tmp, { recursive: true, force: true }).catch(() => {});
      }
    });
  }

  /** What an export without a master multiplies this mix by. */
  private exportGain(mix: dsp.Audio, sampleRate: number): number {
    const normalizeLufs = this.svc.config.settings.normalize_lufs;
    const before = dsp.maxAbs(mix);
    if (normalizeLufs === null || before === 0) return 1;
    // Its loudness and its peak limit are both one gain over the whole file.
    return dsp.maxAbs(dsp.processAudio(mix, sampleRate, { trim: false, normalizeLufs })) / before;
  }

  /** An export on this disk, waiting to be downloaded or kept. Null for a name that isn't one. */
  async exportFile(file: string): Promise<string | null> {
    if (!/^[0-9a-f-]{36}\.(mp4|mov|wav|zip)$/.test(file)) return null;
    const path = join(this.exportsDir, file);
    if ((await stat(path).catch(() => null))?.isFile()) return path;
    const name = await readFile(join(this.exportsDir, `${file.slice(0, 36)}.kept`), "utf8").catch(() => null);
    if (name === null || extname(name) !== extname(file)) return null;
    const kept = join(extname(name) === ".zip" ? this.keptStemsDir : this.keptDir, basename(name));
    return (await stat(kept).catch(() => null))?.isFile() ? kept : null;
  }

  /* --------------------------------------------------------------- cleanup */

  /** Delete the files of a story that is about to go. */
  async removeFiles(filenames: string[]): Promise<void> {
    for (const name of filenames) await rm(join(this.dir, basename(name)), { force: true }).catch(() => {});
  }

  /** Sweep now and every few hours. Returns how to stop. */
  startSweeping(): () => void {
    const run = () => void this.sweep().catch((exc) => log.info(`video sweep: ${String(exc)}`));
    run();
    const timer = setInterval(run, 6 * 60 * 60 * 1000);
    timer.unref();
    return () => clearInterval(timer);
  }

  /** Videos taken off over a day ago, files no video uses, and old downloads. */
  async sweep(now = Date.now()): Promise<void> {
    const before = now - DAY_MS;
    this.store.purge(new Date(before).toISOString());
    const used = this.store.allFilenames();
    await sweepDir(this.dir, before, (name) => !used.has(name));
    await this.sweepExports(now);
  }

  /** Also before every export: a server can run for weeks. */
  private async sweepExports(now = Date.now()): Promise<void> {
    await sweepDir(this.exportsDir, now - DAY_MS, () => true);
    for (const dir of [this.keptDir, this.keptStemsDir]) {
      await sweepDir(dir, now - DAY_MS, (name) => name.endsWith(".part"));
    }
  }
}

/** Delete files in `dir` not touched since `before` that `goes` picks. Only
 *  files with the names this module gives them. */
async function sweepDir(dir: string, before: number, goes: (name: string) => boolean): Promise<void> {
  const ours = new Set([".part", ".zip", ".wav", ".mp4", ".mov", ".webm", ".mkv"]);
  for (const name of await readdir(dir).catch(() => [] as string[])) {
    if (!/^[0-9a-f-]{36}\./.test(name) || !ours.has(extname(name)) || !goes(name)) continue;
    const path = join(dir, name);
    const info = await stat(path).catch(() => null);
    if (info?.isFile() && info.mtimeMs < before) await rm(path, { force: true }).catch(() => {});
  }
}

/** One frame as JPEG, or null when ffmpeg can't decode it. */
async function grabFrame(path: string, atS: number, width: number): Promise<Buffer | null> {
  return new Promise((resolve) => {
    const proc = spawn(
      "ffmpeg",
      // seek_timestamp: by the file's own clock, which need not start at 0.
      ["-v", "error", "-nostdin", "-seek_timestamp", "1", "-ss", String(atS), "-i", path, "-frames:v", "1",
        "-vf", `scale='min(${width},iw)':-2`, "-c:v", "mjpeg", "-q:v", "4", "-f", "image2pipe", "pipe:1"],
      { windowsHide: true, stdio: ["ignore", "pipe", "ignore"] },
    );
    const chunks: Buffer[] = [];
    const timer = setTimeout(() => proc.kill("SIGKILL"), 20_000);
    proc.stdout.on("data", (b: Buffer) => chunks.push(b));
    proc.on("error", () => {
      clearTimeout(timer);
      resolve(null);
    });
    proc.on("close", (code) => {
      clearTimeout(timer);
      resolve(code === 0 && chunks.length > 0 ? Buffer.concat(chunks) : null);
    });
  });
}

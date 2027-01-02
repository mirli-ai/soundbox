/**
 * A video behind a story: attach, original sound, undo, markers, export.
 *
 * Everything runs on two tiny files in fixtures/: `clip.mp4` (2 s, H.264 and
 * AAC with a beep at each second) and `silent.webm` (1 s, VP9, no sound).
 */

import { spawnSync } from "node:child_process";
import { existsSync, statSync } from "node:fs";
import { mkdtemp, readFile, readdir, rm, utimes, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import type { FastifyInstance } from "fastify";
import { ALL_FORMATS, EncodedPacketSink, FilePathSource, Input } from "mediabunny";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { revealCommand, revealInFileManager } from "../src/file-manager.js";
import { buildApp } from "../src/app.js";
import * as dsp from "../src/audio/dsp.js";
import { Config } from "../src/config.js";
import { buildMcp } from "../src/mcp/server.js";
import type { MirliService } from "../src/service.js";
import { VideoTooLargeError, fileStem, storyVideos } from "../src/story-video/service.js";

const fixture = (name: string) => fileURLToPath(new URL(`./fixtures/${name}`, import.meta.url));
const CLIP = fixture("clip.mp4");
const SILENT = fixture("silent.webm");
const RATE = 48_000;

let app: FastifyInstance;
let svc: MirliService;
let dataDir: string;

beforeAll(async () => {
  dataDir = await mkdtemp(join(tmpdir(), "mirli-story-video-"));
  app = buildApp(new Config(dataDir), { serveUi: false });
  await app.ready();
  svc = (app as unknown as { soundbox: MirliService }).soundbox;
});

afterAll(async () => {
  await app.close();
  await rm(dataDir, { recursive: true, force: true });
});

const newStory = (title = "Scene") => svc.createStory(title, null, "script").id;

async function upload(storyId: string, path = CLIP, name = "Chase") {
  return app.inject({
    method: "POST",
    url: `/api/stories/${storyId}/video?name=${encodeURIComponent(name)}`,
    headers: { "content-type": "video/mp4" },
    payload: await readFile(path),
  });
}

/** A WAV of a steady tone, as the studio would upload the original sound. */
async function wav(seconds: number): Promise<Buffer> {
  const path = join(dataDir, "tone.wav");
  dsp.writeWav(path, [Float32Array.from({ length: RATE * seconds }, (_, i) => 0.3 * Math.sin(i / 10))], RATE);
  return readFile(path);
}

async function addSound(storyId: string, videoId: string, seconds = 2) {
  return app.inject({
    method: "POST",
    url: `/api/stories/${storyId}/video/${videoId}/audio`,
    headers: { "content-type": "audio/wav" },
    payload: await wav(seconds),
  });
}

async function finished(jobId: string) {
  return vi.waitFor(
    () => {
      const job = svc.jobs.get(jobId)!;
      if (job.status !== "done" && job.status !== "error") throw new Error(`still ${job.status}`);
      return job;
    },
    { timeout: 15_000, interval: 20 },
  );
}

/** Every packet of the picture, and the length of the sound. */
async function readBack(path: string) {
  const input = new Input({ source: new FilePathSource(path), formats: ALL_FORMATS });
  const video = (await input.getPrimaryVideoTrack())!;
  const packets: string[] = [];
  for await (const p of new EncodedPacketSink(video).packets()) {
    packets.push(`${p.timestamp.toFixed(3)} ${Buffer.from(p.data).toString("base64")}`);
  }
  const audio = await input.getPrimaryAudioTrack();
  const result = { packets, audio: audio && { codec: await audio.getCodec(), duration: await audio.computeDuration() } };
  input.dispose();
  return result;
}

describe("attaching a video", () => {
  it("stores the file and reads what it is", async () => {
    const id = newStory();
    const res = await upload(id);
    expect(res.statusCode).toBe(201);
    expect(res.json().video).toMatchObject({
      name: "Chase", mime: "video/mp4", duration_s: 2, width: 160, height: 90, fps: 25, codec: "avc", audio: "pending",
    });
    expect((await app.inject(`/api/stories/${id}/video`)).json()).toEqual(res.json());
  });

  it("serves the file in ranges, so it can be scrubbed", async () => {
    const id = newStory();
    const { video } = (await upload(id)).json();
    const res = await app.inject({ url: video.url, headers: { range: "bytes=10-19" } });
    expect(res.statusCode).toBe(206);
    expect(res.rawPayload).toEqual((await readFile(CLIP)).subarray(10, 20));
  });

  it("goes by what the file is, not what it is called", async () => {
    const res = await upload(newStory(), SILENT);
    expect(res.json().video).toMatchObject({ mime: "video/webm", codec: "vp9", audio: "none" });
  });

  it("refuses what has no picture and leaves nothing behind", async () => {
    const id = newStory();
    const before = await readdir(svc.config.paths.videos);
    for (const payload of [await wav(1), Buffer.from("not a video at all")]) {
      const res = await app.inject({
        method: "POST", url: `/api/stories/${id}/video`, headers: { "content-type": "video/mp4" }, payload,
      });
      expect(res.statusCode).toBe(400);
    }
    expect(await readdir(svc.config.paths.videos)).toEqual(before);
    expect((await app.inject(`/api/stories/${id}/video`)).json().video).toBeNull();
  });

  it("refuses an upload that is too large before reading it", async () => {
    await expect(
      storyVideos(svc).attachStream(newStory(), "Big", null as never, 3 * 1024 ** 3),
    ).rejects.toThrow(VideoTooLargeError);
  });

  it("answers 404 for a story that isn't there", async () => {
    expect((await upload("nope")).statusCode).toBe(404);
    expect((await app.inject("/api/stories/nope/video")).statusCode).toBe(404);
  });
});

describe("the original sound", () => {
  it("lands at 0:00 on a free lane at its own level, once", async () => {
    const id = newStory();
    svc.createSegment(id, { text: "A line", track_index: 0, kind: "line" });
    const { video } = (await upload(id)).json();
    const res = await addSound(id, video.id);
    expect(res.statusCode).toBe(201);
    expect(res.json().video.audio).toBe("ready");
    const clip = svc.listSegments(id).find((s) => s.sound_id === res.json().video.audio_sound_id)!;
    expect(clip).toMatchObject({ start_s: 0, track_index: 1, duration_s: 2 });
    expect(Math.max(...dsp.readWav(svc.absolutePath(clip.sound_id!)!).audio[0]!)).toBeCloseTo(0.3, 2);
    expect(svc.listTracks(id).find((t) => t.track_index === 1)?.name).toBe("Original sound");
    expect((await addSound(id, video.id)).statusCode).toBe(409);
    expect(svc.listSegments(id)).toHaveLength(2);
  });

  it("can be marked as having nothing to play", async () => {
    const id = newStory();
    const { video } = (await upload(id)).json();
    const res = await app.inject({
      method: "POST", url: `/api/stories/${id}/video/${video.id}/audio?none=1`, headers: { "x-soundbox": "1" },
    });
    expect(res.json().video.audio).toBe("none");
  });

  it("leaves with the video and comes back with it, under the same ids", async () => {
    const id = newStory();
    const first = (await upload(id)).json().video;
    await addSound(id, first.id);
    const clip = svc.listSegments(id)[0]!;
    svc.updateSegment(clip.id, { gain_db: -9, trim_start_s: 0.5, duration_s: 1 });
    const other = svc.createSegment(id, { text: "Kept", track_index: 2, kind: "line" });

    // Replacing swaps the sound out too: two original sounds at once is noise.
    const second = (await upload(id, SILENT, "New cut")).json().video;
    expect(svc.listSegments(id).map((s) => s.id)).toEqual([other.id]);

    const back = await app.inject({
      method: "POST", url: `/api/stories/${id}/video/${first.id}/restore`, headers: { "x-soundbox": "1" },
    });
    expect(back.json().video.id).toBe(first.id);
    expect(svc.getSegment(clip.id)).toMatchObject({ gain_db: -9, trim_start_s: 0.5, duration_s: 1 });
    expect(svc.listSegments(id).map((s) => s.position)).toEqual([0, 1]);

    const off = { method: "DELETE" as const, url: `/api/stories/${id}/video`, headers: { "x-soundbox": "1" } };
    expect((await app.inject(off)).statusCode).toBe(204);
    expect((await app.inject(off)).statusCode).toBe(404);
    expect(storyVideos(svc).restore(id, second.id)!.video!.name).toBe("New cut");
  });

  it("is placed by undo when it was ready only after the video came off", async () => {
    const id = newStory();
    const { video } = (await upload(id)).json();
    storyVideos(svc).detach(id);
    expect((await addSound(id, video.id)).statusCode).toBe(201);
    expect(svc.listSegments(id)).toHaveLength(0);

    const back = storyVideos(svc).restore(id, video.id)!;
    expect(svc.listSegments(id)).toMatchObject([{ sound_id: back.video!.audio_sound_id, start_s: 0 }]);
    storyVideos(svc).detach(id);
    storyVideos(svc).restore(id, video.id);
    expect(svc.listSegments(id)).toHaveLength(1);
  });

  it("leaves in full after it was split, but not the music made from it", async () => {
    const id = newStory();
    const { video } = (await upload(id)).json();
    await addSound(id, video.id);
    const halves = svc.splitSegment(svc.listSegments(id)[0]!.id, 1)!;
    expect(halves).toHaveLength(2);
    const source = svc.getSound(halves[0]!.sound_id!)!;
    const cover = { ...source, id: "cover-of-it", parent_id: source.id, edit: "cover" as const };
    svc.db.insertSound(cover, "cover-of-it.wav");
    const music = svc.createSegment(id, { sound_id: cover.id, track_index: 3, start_s: 0, text: "", kind: "line" });

    storyVideos(svc).detach(id);
    expect(svc.listSegments(id).map((s) => s.id)).toEqual([music.id]);
    storyVideos(svc).restore(id, video.id);
    expect(svc.listSegments(id)).toHaveLength(3);
  });

  it("takes its lane with it, and brings the lane's settings back", async () => {
    const id = newStory();
    const first = (await upload(id)).json().video;
    await addSound(id, first.id);
    svc.updateTrack(id, 0, { gain_db: -6 });
    for (let i = 0; i < 3; i++) {
      const { video } = (await upload(id)).json();
      await addSound(id, video.id);
    }
    expect(svc.listTracks(id).map((t) => t.track_index)).toEqual([0]);
    storyVideos(svc).restore(id, first.id);
    expect(svc.listTracks(id)).toMatchObject([{ track_index: 0, name: "Original sound", gain_db: -6 }]);
  });

  it("takes over the lane and the mix of the one it replaces", async () => {
    const id = newStory();
    const first = (await upload(id)).json().video;
    const sound = (await addSound(id, first.id)).json().video.audio_sound_id as string;
    svc.createSegment(id, { sound_id: sound, track_index: 1, start_s: 1, text: "", kind: "line" });
    svc.insertTrack(id, 0, { name: "Music" });
    const [clip] = svc.listSegments(id);
    svc.updateSegment(clip!.id, { gain_db: -3 });
    svc.updateTrack(id, 1, { name: "Location", gain_db: -6, muted: true });
    await app.inject({ method: "POST", url: `/api/stories/${id}/markers`, payload: { at_s: 1, name: "Door" } });

    const { video } = (await upload(id)).json();
    // The sound takes a while to come out of the video. Undone and redone first.
    storyVideos(svc).restore(id, first.id);
    storyVideos(svc).restore(id, video.id);
    await addSound(id, video.id);
    const clips = svc.listSegments(id);
    expect(clips).toHaveLength(1);
    expect(clips[0]).toMatchObject({ track_index: 1, start_s: 0, gain_db: -3, muted: false });
    expect(svc.listTracks(id).find((t) => t.track_index === 1)).toMatchObject({
      name: "Location", gain_db: -6, muted: true,
    });
    expect(storyVideos(svc).picture(id).markers.map((m) => m.name)).toEqual(["Door"]);
  });

  it("keeps the mix through a video replaced before its sound was ready", async () => {
    const id = newStory();
    await addSound(id, (await upload(id)).json().video.id);
    svc.updateSegment(svc.listSegments(id)[0]!.id, { gain_db: -3 });
    svc.updateTrack(id, 0, { name: "Location", gain_db: -6 });
    const second = (await upload(id)).json().video;
    await new Promise((r) => setTimeout(r, 5));
    const third = (await upload(id)).json().video;
    await addSound(id, second.id); // late, and for a video that is gone
    await addSound(id, third.id);
    expect(svc.listSegments(id)).toMatchObject([{ track_index: 0, gain_db: -3, muted: false }]);
    expect(svc.listTracks(id)).toMatchObject([{ name: "Location", gain_db: -6 }]);
  });

  it("goes by the video it replaced, also after undo", async () => {
    const id = newStory();
    await addSound(id, (await upload(id)).json().video.id);
    svc.updateTrack(id, 0, { name: "Location", gain_db: -6 });
    const second = (await upload(id)).json().video;
    await new Promise((r) => setTimeout(r, 5));
    await upload(id);
    storyVideos(svc).restore(id, second.id);
    await addSound(id, second.id);
    expect(svc.listTracks(id)).toMatchObject([{ track_index: 0, name: "Location", gain_db: -6 }]);
  });

  it("leaves a track added in its place while it loaded alone", async () => {
    const id = newStory();
    await addSound(id, (await upload(id)).json().video.id);
    svc.updateTrack(id, 0, { name: "Location", gain_db: -6 });
    const second = (await upload(id)).json().video;
    svc.updateTrack(id, 0, { name: "Foley", muted: true });
    await addSound(id, second.id);
    expect(svc.listSegments(id)).toMatchObject([{ track_index: 1 }]);
    expect(svc.listTracks(id)).toMatchObject([
      { track_index: 0, name: "Foley", muted: true },
      { track_index: 1, name: "Location", gain_db: -6, muted: false },
    ]);
  });

  it("is heard when the first video's sound came too late to be placed", async () => {
    for (const lateFirst of [true, false]) {
      const id = newStory();
      const first = (await upload(id)).json().video;
      await new Promise((r) => setTimeout(r, 5));
      const second = (await upload(id)).json().video;
      for (const video of lateFirst ? [first, second] : [second, first]) await addSound(id, video.id);
      expect(svc.listSegments(id)).toMatchObject([{ muted: false, gain_db: 0 }]);
    }
  });

  it("starts over when the last video was removed, not replaced", async () => {
    const id = newStory();
    await addSound(id, (await upload(id)).json().video.id);
    svc.updateTrack(id, 0, { muted: true });
    storyVideos(svc).detach(id);
    await new Promise((r) => setTimeout(r, 5));
    await addSound(id, (await upload(id)).json().video.id);
    expect(svc.listTracks(id)).toMatchObject([{ name: "Original sound", muted: false }]);
  });

  it("comes in muted when the one it replaces had been deleted", async () => {
    const id = newStory();
    await addSound(id, (await upload(id)).json().video.id);
    svc.deleteSegment(svc.listSegments(id)[0]!.id);
    await addSound(id, (await upload(id)).json().video.id);
    expect(svc.listSegments(id)).toMatchObject([{ muted: true, speaker: "Original sound" }]);
  });

  it("is taken out of the video again when it was deleted meanwhile", async () => {
    const id = newStory();
    const { video } = (await upload(id)).json();
    const soundId = (await addSound(id, video.id)).json().video.audio_sound_id as string;
    storyVideos(svc).detach(id);
    await svc.deleteSound(soundId);
    expect(storyVideos(svc).restore(id, video.id)!.video!.audio).toBe("pending");
    expect((await addSound(id, video.id)).statusCode).toBe(201);
    expect(svc.listSegments(id)).toHaveLength(1);
  });
});

describe("markers", () => {
  it("are named, moved, listed in order and put back", async () => {
    const id = newStory();
    const post = (payload: object) => app.inject({ method: "POST", url: `/api/stories/${id}/markers`, payload });
    const late = (await post({ at_s: 5 })).json();
    const early = (await post({ at_s: 1.25, name: "Door" })).json();
    expect(late.name).toBe("Marker 1");
    const url = `/api/stories/${id}/markers/${late.id}`;
    const moved = await app.inject({ method: "PATCH", url, payload: { at_s: 0.5, name: "Cut" } });
    expect(moved.json()).toMatchObject({ at_s: 0.5, name: "Cut" });
    expect(storyVideos(svc).picture(id).markers.map((m) => m.name)).toEqual(["Cut", "Door"]);

    expect((await app.inject({ method: "DELETE", url, headers: { "x-soundbox": "1" } })).statusCode).toBe(204);
    expect((await post({ id: late.id, at_s: 0.5, name: "Cut" })).json().id).toBe(late.id);
    expect((await post({ at_s: -1 })).statusCode).toBe(422);
    expect((await app.inject({ method: "PATCH", url, payload: {} })).statusCode).toBe(422);
    // Another story's marker is not this one's to change.
    expect(storyVideos(svc).removeMarkers(newStory(), [early.id])).toBe(false);
  });

  it("are added and deleted together", async () => {
    const id = newStory();
    const url = `/api/stories/${id}/markers`;
    const res = await app.inject({ method: "POST", url, payload: { markers: [{ at_s: 2 }, { at_s: 1, name: "Cut 1" }] } });
    expect(res.statusCode).toBe(201);
    const ids = res.json().markers.map((m: { id: string }) => m.id);
    expect(storyVideos(svc).picture(id).markers).toHaveLength(2);
    expect((await app.inject({ method: "POST", url, payload: { markers: [] } })).statusCode).toBe(422);
    expect((await app.inject({ method: "POST", url: `${url}/delete`, payload: { ids } })).statusCode).toBe(204);
    expect(storyVideos(svc).picture(id).markers).toEqual([]);
  });

  it("refuses two with the same id", async () => {
    const id = newStory();
    const twin = { id: "0b0e9a52-3a53-4f0e-8a5e-0d3c5c0c9a11", at_s: 1 };
    const res = await app.inject({ method: "POST", url: `/api/stories/${id}/markers`, payload: { markers: [twin, twin] } });
    expect(res.statusCode).toBe(400);
    expect(storyVideos(svc).picture(id).markers).toEqual([]);
  });

  it("go on the cuts an open studio finds", async () => {
    const id = newStory();
    const videos = storyVideos(svc);
    await expect(videos.markCuts(id)).rejects.toThrow("no video");
    await upload(id);
    await expect(videos.markCuts(id)).rejects.toThrow("open in the studio");
    videos.addMarkers(id, [{ at_s: 0.5, name: "Mine" }]);
    const ask = vi.spyOn(svc.stories, "ask").mockResolvedValue([0.5, 1.25, 99, "x"]);
    try {
      expect((await videos.markCuts(id, 70)).map((m) => [m.at_s, m.name])).toEqual([[1.25, "Cut 1"]]);
      expect(ask.mock.calls[0]!.slice(0, 3)).toEqual([id, "cuts", { video_id: videos.picture(id).video!.id, sensitivity: 70 }]);
      // A second run carries on counting.
      ask.mockResolvedValue([1.25, 1.75]);
      expect((await videos.markCuts(id)).map((m) => [m.at_s, m.name])).toEqual([[1.75, "Cut 2"]]);
    } finally {
      ask.mockRestore();
    }
  });
});

describe("export", () => {
  async function run(storyId: string, payload: object = {}) {
    const res = await app.inject({ method: "POST", url: `/api/stories/${storyId}/video/export`, payload });
    expect(res.statusCode).toBe(202);
    const job = await finished(res.json().job_id);
    expect(job.error ?? null).toBeNull();
    return job.result!.export as { url: string; kind: string; path: string; file_name: string } | null;
  }

  it("copies the picture untouched and gives the sound its length", async () => {
    const id = newStory("Scene: one/two");
    const { video } = (await upload(id)).json();
    await addSound(id, video.id, 5); // longer than the picture
    const made = (await run(id))!;
    const [before, after] = [await readBack(CLIP), await readBack(made.path)];
    expect(after.packets).toEqual(before.packets);
    expect(after.audio!.codec).toBe("aac");
    expect(after.audio!.duration).toBeCloseTo(2, 1);

    const res = await app.inject(made.url);
    expect(res.statusCode).toBe(200);
    expect(res.headers["content-disposition"]).toContain('filename="Scene one two.mp4"');
    expect(res.rawPayload).toEqual(await readFile(made.path));
  });

  it("keeps one in the exports folder when asked, and still serves it", async () => {
    const id = newStory("Harbour");
    await upload(id);
    const made = (await run(id, { keep: true, without_original: true }))!;
    expect(dirname(made.path)).toBe(join(svc.config.paths.root, "exports", "videos"));
    expect(basename(made.path)).toMatch(/^Harbour [0-9a-f]{8}\.mp4$/);
    expect((await app.inject(made.url)).rawPayload).toEqual(await readFile(made.path));
    expect((await readdir(dirname(made.path))).filter((n) => n.endsWith(".part"))).toEqual([]);
    // Another file that looks like one isn't served.
    await writeFile(join(dirname(made.path), "Mine 12345678.mp4"), "x");
    const other = made.url.replace(/[0-9a-f-]{36}\.mp4$/, "12345678-0000-0000-0000-000000000000.mp4");
    expect((await app.inject(other)).statusCode).toBe(404);
    expect((await app.inject({ method: "POST", url: `${other}/reveal`, headers: { "x-soundbox": "1" } })).statusCode).toBe(404);
    await rm(made.path);
    expect((await app.inject(made.url)).statusCode).toBe(404);
  });

  it("says so when there is no file manager", async () => {
    await expect(revealInFileManager("x", ["mirli-no-such-program", []])).rejects.toMatchObject({ status: 501 });
    expect(revealCommand("C:\\a, b\\c.mp4", "win32")[1]).toEqual(['/select,"C:\\a, b\\c.mp4"']);
  });

  it("pads a short soundtrack to the picture's length", async () => {
    const id = newStory();
    const { video } = (await upload(id)).json();
    await addSound(id, video.id, 1);
    expect((await readBack((await run(id))!.path)).audio!.duration).toBeCloseTo(2, 1);
  });

  it("goes out silent when nothing is heard", async () => {
    const id = newStory();
    await addSound(id, (await upload(id)).json().video.id);
    svc.updateTrack(id, 0, { muted: true });
    const back = await readBack((await run(id))!.path);
    expect(back.audio).toBeNull();
    expect(back.packets).toHaveLength(50);
  });

  it("gives a region's soundtrack, cut at the picture's end", async () => {
    const id = newStory();
    const { video } = (await upload(id)).json();
    await addSound(id, video.id, 5);
    const made = (await run(id, { region: { from_s: 0.5, to_s: 9 } }))!;
    expect(made.kind).toBe("mix");
    const { audio, sampleRate } = dsp.readWav(made.path);
    expect(audio[0]!.length / sampleRate).toBeCloseTo(1.5, 3);
  });

  it("refuses a region past the end, and a story with no video", async () => {
    const id = newStory();
    const post = (payload: object) => app.inject({ method: "POST", url: `/api/stories/${id}/video/export`, payload });
    expect((await post({})).statusCode).toBe(400);
    await upload(id);
    expect((await post({ region: { from_s: 2, to_s: 3 } })).statusCode).toBe(400);
  });

  it("doesn't leave out the video's own sound without being told to", async () => {
    const id = newStory();
    const { video } = (await upload(id)).json();
    const post = (payload: object) => app.inject({ method: "POST", url: `/api/stories/${id}/video/export`, payload });
    const res = await post({});
    expect(res.statusCode).toBe(400);
    expect(res.json().detail).toContain("own sound");
    expect((await post({ region: { from_s: 0, to_s: 1 } })).statusCode).toBe(400);
    expect((await readBack((await run(id, { without_original: true }))!.path)).audio).toBeNull();
    await addSound(id, video.id);
    expect((await readBack((await run(id))!.path)).audio).not.toBeNull();
  });

  it("names a file without breaking a character in two", () => {
    const stem = fileStem("a".repeat(79) + "🎬🎬");
    expect(stem).toBe("a".repeat(79) + "🎬");
    expect(() => encodeURIComponent(stem)).not.toThrow();
    expect(Buffer.byteLength(fileStem("🎬".repeat(80)))).toBeLessThanOrEqual(220);
  });

  it("only serves names it made", async () => {
    for (const name of ["..%2F..%2Fsoundbox.db", "soundbox.db", "x.mp4"]) {
      expect((await app.inject(`/api/stories/x/video/exports/${name}`)).statusCode).toBe(404);
    }
  });
});

describe("stems", () => {
  const tone = (seconds: number, level: number, hz: number) =>
    Float32Array.from({ length: RATE * seconds }, (_, i) => level * Math.sin((2 * Math.PI * hz * i) / RATE));
  function story(withLevels = 0.2) {
    const id = newStory("Trailer: v2");
    const place = (lane: number, start: number, audio: Float32Array) =>
      svc.createSegment(id, {
        sound_id: svc.importSound([audio], RATE, { name: "x", source: "import", normalize: false }).id,
        track_index: lane, start_s: start, text: "", kind: "line",
      });
    place(0, 0, tone(1, withLevels, 220));
    place(2, 0.5, tone(1, withLevels, 330));
    place(3, 0, tone(1, withLevels, 440));
    svc.updateTrack(id, 0, { name: "Music/Bed", gain_db: -6 });
    svc.updateTrack(id, 3, { muted: true });
    return id;
  }
  async function unpack(storyId: string, payload: object = {}) {
    const res = await app.inject({ method: "POST", url: `/api/stories/${storyId}/export`, payload: { stems: true, ...payload } });
    expect(res.statusCode).toBe(202);
    const job = await finished(res.json().job_id);
    expect(job.error ?? null).toBeNull();
    const made = job.result!.export as { url: string; path: string; files: string[]; duration_s: number };
    const zip = await app.inject(made.url);
    expect(zip.headers["content-type"]).toBe("application/zip");
    expect(zip.headers["content-disposition"]).toContain('filename="Trailer v2 stems.zip"');
    // Stored, not compressed: the WAVs are in there as they are.
    const files = new Map<string, Float32Array>();
    for (let at = 0; zip.rawPayload.readUInt32LE(at) === 0x04034b50; ) {
      const size = zip.rawPayload.readUInt32LE(at + 18);
      const nameLen = zip.rawPayload.readUInt16LE(at + 26);
      const from = at + 30 + nameLen + zip.rawPayload.readUInt16LE(at + 28);
      files.set(
        zip.rawPayload.toString("utf8", at + 30, at + 30 + nameLen),
        dsp.decodeWav(zip.rawPayload.subarray(from, from + size)).audio[0]!,
      );
      at = from + size;
    }
    return { made, files };
  }
  /** How far the tracks' sum is from the mix, at most. */
  const gap = (files: Map<string, Float32Array>) => {
    const tracks = [...files].filter(([name]) => name !== "Mix.wav").map(([, audio]) => audio);
    return Math.max(...files.get("Mix.wav")!.map((v, i) => Math.abs(v - tracks.reduce((sum, t) => sum + t[i]!, 0))));
  };

  it("are the heard tracks at full length, adding up to the mix", async () => {
    const { made, files } = await unpack(story());
    expect([...files.keys()]).toEqual(["01 Music Bed.wav", "02 Track 2.wav", "Mix.wav"]);
    expect(made.files).toEqual([...files.keys()]);
    expect([...files.values()].map((f) => f.length)).toEqual([1.5 * RATE, 1.5 * RATE, 1.5 * RATE]);
    // The bed is 6 dB down, before and after the gain they share.
    expect(Math.max(...files.get("01 Music Bed.wav")!) / Math.max(...files.get("02 Track 2.wav")!)).toBeCloseTo(0.5, 2);
    expect(files.get("02 Track 2.wav")!.subarray(0, 0.49 * RATE).every((v) => v === 0)).toBe(true);
    expect(gap(files)).toBeLessThan(1e-5);
  });

  it("are as loud as the other exports", async () => {
    const id = story(0.01);
    const job = await finished(svc.submitStoryExport(id).id);
    const { audio } = dsp.readWav(svc.absolutePath((job.result!.sounds as string[])[0]!)!);
    const { files } = await unpack(id);
    const mix = files.get("Mix.wav")!;
    expect(mix.length).toBe(audio[0]!.length);
    expect(Math.max(...mix.map((v, i) => Math.abs(v - audio[0]![i]!)))).toBeLessThan(1e-3);
    expect(Math.max(...mix)).toBeGreaterThan(0.05);
    expect(gap(files)).toBeLessThan(1e-5);
  });

  it("have music lowered under speech, as the mix does", async () => {
    const id = story();
    svc.updateTrack(id, 2, { speech: true });
    svc.updateTrack(id, 0, { duck: { depth_db: 20, hold_ms: 400, threshold_db: -45 } });
    const { files } = await unpack(id);
    const music = files.get("01 Music Bed.wav")!;
    expect(Math.max(...music.subarray(0.8 * RATE, 0.95 * RATE))).toBeLessThan(0.2 * Math.max(...music.subarray(0, 0.2 * RATE)));
    expect(gap(files)).toBeLessThan(1e-5);
  });

  it("come down together when the mix would clip", async () => {
    const id = story(0.9);
    svc.updateTrack(id, 0, { gain_db: 0 });
    const { files } = await unpack(id);
    expect(Math.max(...files.get("Mix.wav")!)).toBeLessThanOrEqual(0.99);
    expect(gap(files)).toBeLessThan(1e-5);
  });

  it("are as long as the video", async () => {
    const id = story();
    await upload(id);
    const { made, files } = await unpack(id, { without_original: true });
    expect(made.duration_s).toBeCloseTo(2, 1);
    expect(new Set([...files.values()].map((f) => f.length)).size).toBe(1);
    expect(files.get("Mix.wav")!.length / RATE).toBeCloseTo(made.duration_s, 2);
  });

  it("don't leave out the video's own sound without being told to", async () => {
    const id = story();
    const { video } = (await upload(id)).json();
    const res = await app.inject({ method: "POST", url: `/api/stories/${id}/export`, payload: { stems: true } });
    expect(res.statusCode).toBe(400);
    expect(res.json().detail).toContain("without_original");
    await addSound(id, video.id);
    expect([...(await unpack(id)).files.keys()]).toContain("02 Original sound.wav");
  });

  it("stay in the exports folder when kept, and are still served", async () => {
    const job = await finished(storyVideos(svc).submitStems(story(), { keep: true }).id);
    const made = job.result!.export as { url: string; path: string };
    expect(basename(made.path)).toMatch(/^Trailer v2 stems [0-9a-f]{8}\.zip$/);
    expect(await readdir(dirname(made.path))).toEqual([basename(made.path)]);
    expect((await app.inject(made.url)).rawPayload).toEqual(await readFile(made.path));
  });

  it("cannot be mastered, and need something to hear", async () => {
    const id = story();
    const url = `/api/stories/${id}/export`;
    const mastering = { character: "warm", loudness: "low" };
    expect((await app.inject({ method: "POST", url, payload: { stems: true, mastering } })).statusCode).toBe(422);
    const job = storyVideos(svc).submitStems(newStory());
    expect((await finished(job.id)).status).toBe("error");
  });
});

const ffmpeg = spawnSync("ffmpeg", ["-version"]).status === 0;
describe.skipIf(!ffmpeg)("a video whose clock doesn't start at 0", () => {
  const make = (name: string, ...args: string[]) => {
    const path = join(dataDir, name);
    expect(spawnSync("ffmpeg", ["-v", "error", "-y", ...args, path]).status).toBe(0);
    return path;
  };

  it("keeps its sound and frames where the picture has them", async () => {
    // White from 1 s, with a tone from the same moment, all 0.5 s later.
    const path = make(
      "late.mkv",
      "-f", "lavfi", "-i", "color=black:s=160x90:r=10:d=2,drawbox=c=white:t=fill:enable='gte(t,1)'",
      "-f", "lavfi", "-i", "sine=f=440:r=48000:d=2,volume=0:enable='lt(t,1)'",
      "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "pcm_s16le", "-output_ts_offset", "0.5",
    );
    const id = newStory();
    const { video } = await storyVideos(svc).attachPath(id, path);
    const { audio, sampleRate } = dsp.readWav(join(svc.config.paths.sounds, `${video!.audio_sound_id}.wav`));
    expect(audio[0]!.findIndex((v) => Math.abs(v) > 0.02) / sampleRate).toBeCloseTo(1.5, 1);
    const [before, after] = await storyVideos(svc).frames(id, [1.35, 1.65]);
    expect(after!.jpeg.equals(before!.jpeg)).toBe(false);
  });
});

describe("cleaning up", () => {
  it("deletes a story's video files with the story", async () => {
    const id = newStory();
    const { video } = (await upload(id)).json();
    const path = storyVideos(svc).file(id, video.id)!.path;
    expect(existsSync(path)).toBe(true);
    await svc.deleteStory(id);
    expect(existsSync(path)).toBe(false);
  });

  it("dates a video added by path from now, so a sweep can't take it mid-attach", async () => {
    const path = join(dataDir, "old.webm");
    await writeFile(path, await readFile(SILENT));
    const old = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);
    await utimes(path, old, old);
    const id = newStory();
    const { video } = await storyVideos(svc).attachPath(id, path);
    const kept = storyVideos(svc).file(id, video!.id)!.path;
    expect(Date.now() - statSync(kept).mtimeMs).toBeLessThan(60_000);
  });

  it("sweeps what has been off for a day, and nothing else", async () => {
    const id = newStory();
    const gone = (await upload(id)).json().video;
    const gonePath = storyVideos(svc).file(id, gone.id)!.path;
    const kept = (await upload(id)).json().video;
    const keptPath = storyVideos(svc).file(id, kept.id)!.path;
    const stranger = join(svc.config.paths.videos, "holiday.mp4");
    await writeFile(stranger, "mine");
    const old = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);
    for (const p of [gonePath, keptPath, stranger]) await utimes(p, old, old);

    await storyVideos(svc).sweep();
    expect(existsSync(gonePath)).toBe(true); // undo still works

    await storyVideos(svc).sweep(Date.now() + 2 * 24 * 60 * 60 * 1000);
    expect([gonePath, keptPath, stranger].map(existsSync)).toEqual([false, true, true]);
    expect(storyVideos(svc).restore(id, gone.id)).toBeNull();
  });

  it("does not count a story with a video or a marker as empty", () => {
    const withMarker = newStory("Untitled story");
    storyVideos(svc).addMarkers(withMarker, [{ at_s: 1 }]);
    const empty = newStory("Untitled story");
    svc.db.pruneEmptyStories("Untitled story");
    expect(svc.getStory(withMarker)).not.toBeNull();
    expect(svc.getStory(empty)).toBeNull();
  });
});

describe("agent tools", () => {
  let client: Client;

  beforeAll(async () => {
    const [a, b] = InMemoryTransport.createLinkedPair();
    client = new Client({ name: "test", version: "1" });
    await Promise.all([buildMcp(() => svc).connect(a), client.connect(b)]);
  });
  afterAll(() => client.close());

  async function call(name: string, args: Record<string, unknown>) {
    const res = (await client.callTool({ name, arguments: args })) as {
      content: { type: string; text?: string; data?: string; mimeType?: string }[];
      isError?: boolean;
    };
    if (res.isError) throw new Error(res.content.map((c) => c.text).join(""));
    return res.content;
  }
  const data = (content: { text?: string }[]) => JSON.parse(content[0]!.text!);

  it("attach, mark and export a video", async () => {
    const id = newStory("Agent cut");
    const attached = data(await call("mirli.attach_video", { story_id: id, path: CLIP }));
    expect(attached.video).toMatchObject({ name: "clip", duration_s: 2 });
    // With ffmpeg the sound is in already; without it the studio adds it.
    expect(["ready", "pending"]).toContain(attached.video.audio);

    await call("mirli.add_markers", { story_id: id, markers: [{ at_s: 1, name: "Beep" }] });
    const story = data(await call("mirli.get_story", { story_id: id }));
    expect(story.markers).toMatchObject([{ at_s: 1, name: "Beep" }]);
    await call("mirli.remove_marker", { story_id: id, marker_id: story.markers[0].id });
    expect(storyVideos(svc).picture(id).markers).toEqual([]);

    if (attached.video.audio === "pending") {
      await expect(call("mirli.export_video", { story_id: id })).rejects.toThrow(/sound isn't on the timeline.*without_original/);
      expect((await addSound(id, storyVideos(svc).picture(id).video!.id)).statusCode).toBe(201);
    }
    const made = data(await call("mirli.export_video", { story_id: id }));
    expect(made.path).toContain(join("exports", "videos", "Agent cut"));
    expect((await readBack(made.path)).packets).toHaveLength(50);
  });

  it("say what is wrong with a path", async () => {
    const id = newStory();
    await expect(call("mirli.attach_video", { story_id: id, path: "clip.mp4" })).rejects.toThrow("not a full path");
    await expect(call("mirli.attach_video", { story_id: id, path: fixture("nope.mp4") })).rejects.toThrow("not a file");
    await expect(call("mirli.get_video_frames", { story_id: id })).rejects.toThrow("no video");
  });

  it("ask the open studio for frames when ffmpeg can't help", async () => {
    const encode = await import("../src/audio/encode.js");
    const spy = vi.spyOn(encode, "detectFfmpeg").mockResolvedValue({ available: false } as never);
    try {
      const id = newStory();
      await storyVideos(svc).attachPath(id, SILENT);
      await expect(call("mirli.get_video_frames", { story_id: id })).rejects.toThrow("open in the studio");
      const queue = svc.stories.subscribe(id, { answers: true });
      const asked = call("mirli.get_video_frames", { story_id: id, times: [0.2, 99] });
      let event;
      do event = (await queue.next()).value;
      while (event.type !== "request");
      expect(event).toMatchObject({ op: "frames", payload: { times: [0.2, 0.96] } });
      svc.stories.answer(id, event.id, { ok: true, result: [{ at_s: 0.2, jpeg: Buffer.from("img").toString("base64") }] });
      expect(await asked).toMatchObject([
        { type: "text", text: "0.2 s" },
        { type: "image", mimeType: "image/jpeg", data: Buffer.from("img").toString("base64") },
      ]);
      svc.stories.unsubscribe(id, queue);
    } finally {
      spy.mockRestore();
    }
  });
});

/**
 * A story's video, its markers and the video export. See ../story-video.
 */

import type { Readable } from "node:stream";

import type { FastifyInstance } from "fastify";
import { z } from "zod";

import * as dsp from "../audio/dsp.js";
import { masterSettingsSchema } from "../schemas.js";
import type { MirliService } from "../service.js";
import { MAX_VIDEO_BYTES, MAX_VIDEO_S } from "../story-video/media.js";
import { AudioAlreadyInError, MAX_MARKERS, VideoTooLargeError, fileStem, storyVideos } from "../story-video/service.js";
import { disposition } from "./audiobook-export.js";
import { send } from "./files.js";
import { HttpError, strQuery } from "./helpers.js";
import { revealInFileManager } from "../file-manager.js";

type StoryParams = { Params: { story_id: string } };
type VideoParams = { Params: { story_id: string; video_id: string } };
type MarkerParams = { Params: { story_id: string; marker_id: string } };

/** 15 minutes of 48 kHz stereo 16-bit WAV is 173 MB. */
const MAX_AUDIO_BYTES = 256 * 1024 * 1024;

export const markerAtSchema = z.number().min(0).max(24 * 60 * 60);
export const markerNameSchema = z.string().trim().max(80);

const markerCreateSchema = z.object({
  /** Given when undo puts a marker back, so later undo steps still find it. */
  id: z.string().uuid().optional(),
  at_s: markerAtSchema,
  name: markerNameSchema.optional(),
});
const markersCreateSchema = z.object({ markers: z.array(markerCreateSchema).min(1).max(MAX_MARKERS) });
const markersDeleteSchema = z.object({ ids: z.array(z.string()).min(1).max(MAX_MARKERS) });
const markerPatchSchema = z
  .object({ at_s: markerAtSchema.optional(), name: markerNameSchema.min(1).optional() })
  .refine((p) => p.at_s !== undefined || p.name !== undefined, "Nothing to update");
const videoExportSchema = z.object({
  mastering: masterSettingsSchema.nullish(),
  region: z.object({ from_s: z.number().min(0), to_s: z.number().min(0) }).nullish(),
  /** Export although the video's own sound is not on the timeline yet. */
  without_original: z.boolean().optional(),
  /** Write a whole video to the exports folder, for good. */
  keep: z.boolean().optional(),
});

export function registerStoryVideo(app: FastifyInstance, svc: MirliService): void {
  const videos = storyVideos(svc);
  const requireStory = (id: string) => {
    if (svc.getStory(id) === null) throw new HttpError(404, "Story not found");
  };

  // Its own scope: here a video body is handed over as the stream it arrives
  // as, never buffered, which is also why the size is counted in the service
  // rather than by Fastify's bodyLimit.
  void app.register(async (scope) => {
    scope.addContentTypeParser(/^video\//, (_req, payload, done) => done(null, payload));
    scope.post<StoryParams>("/api/stories/:story_id/video", async (request, reply) => {
      requireStory(request.params.story_id);
      const body = request.body as Readable | undefined;
      if (!body || typeof body.pipe !== "function") throw new HttpError(400, "Expected a video file as the request body");
      const length = Number(request.headers["content-length"]);
      const name = strQuery((request.query as Record<string, string | undefined>).name) ?? "Video";
      try {
        const picture = await videos.attachStream(
          request.params.story_id, name, body, Number.isFinite(length) && length > 0 ? length : null,
        );
        return await reply.code(201).send(picture);
      } catch (exc) {
        if (exc instanceof VideoTooLargeError) {
          throw new HttpError(413, `Videos can be up to ${MAX_VIDEO_BYTES / 1024 ** 3} GB.`);
        }
        throw exc;
      }
    });
  });

  app.get<StoryParams>("/api/stories/:story_id/video", async (request) => {
    requireStory(request.params.story_id);
    return videos.picture(request.params.story_id);
  });

  app.delete<StoryParams>("/api/stories/:story_id/video", async (request, reply) => {
    requireStory(request.params.story_id);
    if (!videos.detach(request.params.story_id)) throw new HttpError(404, "This story has no video");
    return reply.code(204).send();
  });

  app.get<VideoParams>("/api/stories/:story_id/video/:video_id/file", async (request, reply) => {
    const file = videos.file(request.params.story_id, request.params.video_id);
    if (file === null) throw new HttpError(404, "Video not found");
    return send(reply, file.path, file.mime, request.params.video_id);
  });

  /** Puts back a video that was taken off or replaced, for undo. */
  app.post<VideoParams>("/api/stories/:story_id/video/:video_id/restore", async (request) => {
    const picture = videos.restore(request.params.story_id, request.params.video_id);
    if (picture === null) throw new HttpError(404, "Video not found");
    return picture;
  });

  /**
   * The video's own sound, decoded by the studio: a WAV that starts at the
   * picture's 0:00. `?none=1` with no audio says there was nothing to decode.
   */
  app.post<VideoParams>(
    "/api/stories/:story_id/video/:video_id/audio",
    { bodyLimit: MAX_AUDIO_BYTES },
    async (request, reply) => {
      const { story_id, video_id } = request.params;
      if (videos.file(story_id, video_id) === null) throw new HttpError(404, "Video not found");
      if (strQuery((request.query as Record<string, string | undefined>).none)) return videos.skipAudio(story_id, video_id);
      const body = request.body;
      if (!Buffer.isBuffer(body) || body.length === 0) throw new HttpError(400, "Expected a WAV file as the request body");
      let decoded;
      try {
        decoded = dsp.decodeWav(body);
      } catch {
        throw new HttpError(400, "That file isn't readable as a WAV.");
      }
      if ((decoded.audio[0]?.length ?? 0) / decoded.sampleRate > MAX_VIDEO_S + 60) {
        throw new HttpError(400, "That sound is longer than a video can be.");
      }
      try {
        return await reply.code(201).send(videos.addAudio(story_id, video_id, decoded.audio, decoded.sampleRate));
      } catch (exc) {
        if (exc instanceof AudioAlreadyInError) throw new HttpError(409, "The original sound is already in");
        throw exc;
      }
    },
  );

  /* --------------------------------------------------------------- markers */

  app.post<StoryParams>("/api/stories/:story_id/markers", async (request, reply) => {
    requireStory(request.params.story_id);
    const body = request.body ?? {};
    if (typeof body === "object" && "markers" in body) {
      const markers = videos.addMarkers(request.params.story_id, markersCreateSchema.parse(body).markers);
      return reply.code(201).send({ markers });
    }
    const [marker] = videos.addMarkers(request.params.story_id, [markerCreateSchema.parse(body)]);
    return reply.code(201).send(marker);
  });

  /** Several at once, for undoing several added at once. */
  app.post<StoryParams>("/api/stories/:story_id/markers/delete", async (request, reply) => {
    requireStory(request.params.story_id);
    videos.removeMarkers(request.params.story_id, markersDeleteSchema.parse(request.body ?? {}).ids);
    return reply.code(204).send();
  });

  app.patch<MarkerParams>("/api/stories/:story_id/markers/:marker_id", async (request) => {
    const patch = markerPatchSchema.parse(request.body ?? {});
    const marker = videos.updateMarker(request.params.story_id, request.params.marker_id, patch);
    if (marker === null) throw new HttpError(404, "Marker not found");
    return marker;
  });

  app.delete<MarkerParams>("/api/stories/:story_id/markers/:marker_id", async (request, reply) => {
    if (!videos.removeMarkers(request.params.story_id, [request.params.marker_id])) throw new HttpError(404, "Marker not found");
    return reply.code(204).send();
  });

  /* ---------------------------------------------------------------- export */

  app.post<StoryParams>("/api/stories/:story_id/video/export", async (request, reply) => {
    requireStory(request.params.story_id);
    const { mastering, region, without_original, keep } = videoExportSchema.parse(request.body ?? {});
    const job = videos.submitExport(request.params.story_id, {
      mastering: mastering ?? null,
      region: region ?? null,
      withoutOriginal: without_original,
      // A region's sound is only half of its file: nothing to keep.
      keep: keep && !region,
    });
    return reply.code(202).send({ job_id: job.id });
  });

  app.get<{ Params: { story_id: string; file: string } }>(
    "/api/stories/:story_id/video/exports/:file",
    async (request, reply) => {
      const { file, story_id } = request.params;
      const path = await videos.exportFile(file);
      if (path === null) throw new HttpError(404, "That export is gone. Export again.");
      const ext = file.slice(file.lastIndexOf("."));
      const mime = ext === ".zip" ? "application/zip" : ext === ".wav" ? "audio/wav" : ext === ".mov" ? "video/quicktime" : "video/mp4";
      return send(reply, path, mime, file, disposition(fileStem(svc.getStory(story_id)?.title ?? "") + (ext === ".zip" ? " stems" : "") + ext));
    },
  );

  app.post<{ Params: { story_id: string; file: string } }>(
    "/api/stories/:story_id/video/exports/:file/reveal",
    async (request, reply) => {
      const path = await videos.exportFile(request.params.file);
      if (path === null) throw new HttpError(404, "That export is gone. Export again.");
      await revealInFileManager(path);
      return reply.code(204).send();
    },
  );
}

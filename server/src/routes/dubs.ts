/**
 * Video dubbing. The page sends the video as it is, and its sound as a WAV;
 * see docs/DUBBING.md for the order the calls come in.
 */

import { createWriteStream } from "node:fs";
import { rename, rm } from "node:fs/promises";
import { Transform, type Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

import type { FastifyInstance } from "fastify";
import { z } from "zod";

import * as dsp from "../audio/dsp.js";
import { CAPTION_FORMATS } from "../captions.js";
import { dubs, MAX_DUB_S } from "../dub/service.js";
import type { MirliService } from "../service.js";
import { sendRange } from "./audiobook-listen.js";
import { enumQuery, HttpError, type RawQuery } from "./helpers.js";

/** Biggest video accepted. It is written straight to disk, never held in memory. */
const MAX_VIDEO_BYTES = 2 * 1024 * 1024 * 1024;

const VIDEO_TYPES: Record<string, string> = { "video/mp4": "mp4", "video/quicktime": "mov" };

const createSchema = z.object({
  name: z.string().trim().min(1).max(200),
  file_name: z.string().trim().min(1).max(300),
  mime: z.enum(["video/mp4", "video/quicktime"]),
  duration_s: z.number().positive().max(MAX_DUB_S, `Videos can be up to ${MAX_DUB_S / 60} minutes long.`),
});

const patchSchema = z
  .object({
    name: z.string().trim().min(1).max(200),
    /** A library voice, or null for the speaker's own. */
    voice_id: z.string().max(200).nullable(),
    /** The user says they may use the speaker's voice. */
    consent: z.boolean(),
  })
  .partial();

const lineSchema = z.object({ source: z.string().trim().min(1).max(2000), target: z.string().trim().max(2000) }).partial();

const linesSchema = z.object({ line_ids: z.array(z.string()).min(1).max(500).optional() }).nullish();

type DubParams = { Params: { id: string } };
type LineParams = { Params: { id: string; line_id: string } };

export function registerDubs(app: FastifyInstance, svc: MirliService): void {
  void app.register(async (scope) => {
    // No parseAs: the body stays a stream.
    for (const mime of Object.keys(VIDEO_TYPES)) {
      scope.addContentTypeParser(mime, (_req, payload, done) => done(null, payload));
    }
    routes(scope, svc);
  });
}

function routes(app: FastifyInstance, svc: MirliService): void {
  const s = dubs(svc);
  const requireDub = (id: string) => {
    const dub = s.store.get(id);
    if (!dub) throw new HttpError(404, "Dub not found");
    return dub;
  };

  app.get("/api/dubs/setup", async () => ({ max_duration_s: MAX_DUB_S, needs: await s.engine.requirements() }));

  app.get("/api/dubs", async () =>
    s.store.list().map((d) => ({
      id: d.id,
      name: d.name,
      created_at: d.created_at,
      duration_s: d.duration_s,
      lines: d.lines.length,
      spoken: d.lines.filter((l) => l.take).length,
    })),
  );

  app.post("/api/dubs", async (request, reply) => {
    const body = createSchema.parse(request.body);
    const dub = s.create({
      name: body.name,
      original_name: body.file_name,
      mime: body.mime,
      extension: VIDEO_TYPES[body.mime]!,
      duration_s: body.duration_s,
    });
    return reply.code(201).send(s.view(dub));
  });

  app.get<DubParams>("/api/dubs/:id", async (request) => s.view(requireDub(request.params.id)));

  app.patch<DubParams>("/api/dubs/:id", async (request) => {
    const body = patchSchema.parse(request.body);
    requireDub(request.params.id);
    if (body.voice_id) svc.voiceClipPath(body.voice_id);
    const dub = s.store.update(request.params.id, (d) => {
      if (body.name !== undefined) d.name = body.name;
      if (body.voice_id !== undefined) d.voice_id = body.voice_id;
      if (body.consent !== undefined) d.consent_at = body.consent ? new Date().toISOString() : null;
    });
    return s.view(dub!);
  });

  app.delete<DubParams>("/api/dubs/:id", async (request, reply) => {
    const dub = requireDub(request.params.id);
    for (let job = s.activeJob(dub.id); job; job = s.activeJob(dub.id)) {
      svc.jobs.cancel(job.id);
      if (job.status === "running") break;
    }
    s.store.remove(dub.id);
    return reply.code(204).send();
  });

  /* ---------------------------------------------------------------- files */

  app.put<DubParams>("/api/dubs/:id/video", { bodyLimit: MAX_VIDEO_BYTES }, async (request) => {
    const dub = requireDub(request.params.id);
    const type = (request.headers["content-type"] ?? "").split(";")[0]!.trim().toLowerCase();
    if (type !== dub.video.mime) throw new HttpError(415, `Expected ${dub.video.mime}`);
    const path = s.store.path(dub.id, dub.video.file);
    const part = `${path}.part`;
    let size = 0;
    const cap = new Transform({
      transform(chunk: Buffer, _enc, done) {
        size += chunk.length;
        if (size > MAX_VIDEO_BYTES) done(new HttpError(413, "This video is too large"));
        else done(null, chunk);
      },
    });
    try {
      await pipeline(request.body as Readable, cap, createWriteStream(part));
      if (size === 0) throw new HttpError(400, "The video is empty");
      await rename(part, path);
    } catch (exc) {
      await rm(part, { force: true }).catch(() => {});
      throw exc;
    }
    const saved = s.store.update(dub.id, (d) => {
      d.video.ready = true;
    });
    if (!saved) throw new HttpError(404, "Dub not found");
    return s.view(saved);
  });

  app.get<DubParams>("/api/dubs/:id/video", async (request, reply) => {
    const dub = requireDub(request.params.id);
    if (!dub.video.ready) throw new HttpError(404, "This dub has no video yet");
    return sendRange(request, reply, s.store.path(dub.id, dub.video.file), dub.video.mime);
  });

  app.put<DubParams>("/api/dubs/:id/audio", async (request) => {
    const dub = requireDub(request.params.id);
    if (!Buffer.isBuffer(request.body) || !request.body.length) throw new HttpError(400, "Send the sound as a WAV");
    if (!s.canSetAudio(dub)) throw new HttpError(409, "This dub is already made from its sound. Start a new one.");
    let clip;
    try {
      clip = dsp.decodeWav(request.body);
    } catch {
      throw new HttpError(400, "That file isn't readable as a WAV.");
    }
    return s.view(s.setAudio(dub, clip)!);
  });

  app.get<DubParams>("/api/dubs/:id/audio", async (request, reply) => {
    const dub = requireDub(request.params.id);
    if (!dub.audio_ready) throw new HttpError(404, "This dub has no sound yet");
    return sendRange(request, reply, s.audioPath(dub), "audio/wav");
  });

  app.get<DubParams>("/api/dubs/:id/mix", async (request, reply) =>
    sendRange(request, reply, s.mix(requireDub(request.params.id)).path, "audio/wav"),
  );

  app.get<DubParams>("/api/dubs/:id/subtitles", async (request, reply) => {
    const dub = requireDub(request.params.id);
    const raw = (request.query as Record<string, RawQuery>)["format"];
    const format = enumQuery(raw, "format", CAPTION_FORMATS) ?? "srt";
    return reply
      .header("Content-Type", format === "srt" ? "application/x-subrip; charset=utf-8" : "text/vtt; charset=utf-8")
      .send(s.subtitles(dub, format));
  });

  /* ---------------------------------------------------------------- lines */

  app.patch<LineParams>("/api/dubs/:id/lines/:line_id", async (request) => {
    const body = lineSchema.parse(request.body);
    if (!requireDub(request.params.id).lines.some((l) => l.id === request.params.line_id)) {
      throw new HttpError(404, "Line not found");
    }
    const dub = s.store.update(request.params.id, (d) => {
      const line = d.lines.find((l) => l.id === request.params.line_id)!;
      if (body.source !== undefined) line.source = body.source;
      if (body.target !== undefined) {
        line.target = body.target;
        // Typed by the user against the original as it is now.
        line.translated_from = line.source;
      }
    });
    return s.view(dub!);
  });

  app.get<LineParams>("/api/dubs/:id/lines/:line_id/audio", async (request, reply) => {
    const dub = requireDub(request.params.id);
    const take = dub.lines.find((l) => l.id === request.params.line_id)?.take;
    if (!take) throw new HttpError(404, "This line has not been spoken yet");
    return sendRange(request, reply, s.store.path(dub.id, take.file), "audio/wav");
  });

  /* ----------------------------------------------------------------- jobs */

  app.post<DubParams>("/api/dubs/:id/prepare", async (request, reply) =>
    reply.code(202).send({ job_id: s.submitPrepare(requireDub(request.params.id)).id }),
  );

  app.post<DubParams>("/api/dubs/:id/translate", async (request, reply) => {
    const body = linesSchema.parse(request.body);
    return reply.code(202).send({ job_id: s.submitTranslate(requireDub(request.params.id), body?.line_ids).id });
  });

  app.post<DubParams>("/api/dubs/:id/speak", async (request, reply) => {
    const body = linesSchema.parse(request.body);
    return reply.code(202).send({ job_id: s.submitSpeak(requireDub(request.params.id), body?.line_ids).id });
  });
}

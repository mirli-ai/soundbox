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

import { CAPTION_FORMATS } from "../captions.js";
import { INPUT_LANGUAGES, OUTPUT_LANGUAGES, TEXT_LANGUAGES } from "../dub/languages.js";
import { dubs, MAX_DUB_S, MAX_SPEAKERS } from "../dub/service.js";
import type { Dub } from "../dub/store.js";
import { joinSentences, parseSubtitles } from "../dub/subtitleFile.js";
import type { MirliService } from "../service.js";
import { sendRange } from "./audiobook-listen.js";
import { enumQuery, HttpError, type RawQuery } from "./helpers.js";

/** Biggest video accepted. It is written straight to disk, never held in memory. */
const MAX_VIDEO_BYTES = 2 * 1024 * 1024 * 1024;

/** Half an hour of 32-bit surround sound at 96 kHz would be more; the page sends 16-bit stereo. */
const MAX_AUDIO_BYTES = 1024 * 1024 * 1024;
const MAX_SUBTITLE_CHARS = 2_000_000;
const MAX_LINES = 3000;

const VIDEO_TYPES: Record<string, string> = { "video/mp4": "mp4", "video/quicktime": "mov" };

const inputSchema = z.enum(INPUT_LANGUAGES.map((l) => l.code) as [string, ...string[]]).nullable();
const outputSchema = z.enum(OUTPUT_LANGUAGES.map((l) => l.code) as [string, ...string[]]);
const outputsSchema = z.array(outputSchema).max(OUTPUT_LANGUAGES.length);

const createSchema = z.object({
  name: z.string().trim().min(1).max(200),
  file_name: z.string().trim().min(1).max(300),
  mime: z.enum(["video/mp4", "video/quicktime"]),
  duration_s: z.number().positive().max(MAX_DUB_S, `Videos can be up to ${MAX_DUB_S / 60} minutes long.`),
  /** What is spoken, or null to detect it. */
  source_language: inputSchema.default(null),
  languages: outputsSchema.min(1),
});

const subtitleSchema = z.object({
  /** The whole SRT or WebVTT file. */
  text: z.string().min(1).max(MAX_SUBTITLE_CHARS),
  language: z.enum(TEXT_LANGUAGES.map((l) => l.code) as [string, ...string[]]),
});

const fromSubtitlesSchema = subtitleSchema.extend({
  name: z.string().trim().min(1).max(200),
  file_name: z.string().trim().min(1).max(300),
  languages: outputsSchema.min(1),
});

const styleSchema = z.object({
  size: z.enum(["small", "medium", "large"]),
  position: z.enum(["bottom", "top"]),
  color: z.string().regex(/^#[0-9a-f]{6}$/i),
  background: z.enum(["outline", "box", "none"]),
  font: z.enum(["sans", "serif", "mono"]),
});

const patchSchema = z
  .object({
    name: z.string().trim().min(1).max(200),
    /** The user says they may use the voices in the video. */
    consent: z.boolean(),
    source_language: inputSchema,
    /** All of them, in order. One left out is deleted with its takes. */
    languages: outputsSchema,
    /** All of them. One without an id is new. */
    speakers: z
      .array(
        z.object({
          id: z.string().max(20).optional(),
          name: z.string().trim().min(1).max(80),
          /** A library voice, or null for the speaker's own. */
          voice_id: z.string().max(200).nullable(),
        }),
      )
      .min(1)
      .max(MAX_SPEAKERS),
    subtitle_style: styleSchema,
  })
  .partial();

const lineSchema = z.object({ source: z.string().trim().min(1).max(2000), speaker: z.string().max(20) }).partial();
const textSchema = z.object({ text: z.string().trim().max(2000) });

const whichSchema = z
  .object({
    languages: outputsSchema.min(1).optional(),
    line_ids: z.array(z.string()).min(1).max(MAX_LINES).optional(),
  })
  .nullish();

const prepareSchema = z.object({ restart: z.boolean().optional() }).nullish();

/** The lines of a subtitle file. */
function linesOf({ text, language }: z.infer<typeof subtitleSchema>) {
  const lines = joinSentences(parseSubtitles(text), language);
  if (!lines.length) throw new HttpError(400, "No subtitles were found in this file");
  if (lines.length > MAX_LINES) throw new HttpError(400, `Subtitle files can have up to ${MAX_LINES} lines`);
  return lines;
}

type DubParams = { Params: { id: string } };
type LineParams = { Params: { id: string; line_id: string } };
type LanguageParams = { Params: { id: string; code: string } };
type TextParams = { Params: { id: string; code: string; line_id: string } };

export function registerDubs(app: FastifyInstance, svc: MirliService): void {
  void app.register(async (scope) => {
    // No parseAs: the body stays a stream.
    for (const mime of [...Object.keys(VIDEO_TYPES), "audio/wav"]) {
      if (scope.hasContentTypeParser(mime)) scope.removeContentTypeParser(mime);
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

  /** A dub and one of its languages. */
  const requireLanguage = (id: string, code: string) => {
    const dub = requireDub(id);
    const language = Object.hasOwn(dub.languages, code) ? dub.languages[code] : undefined;
    if (!language) throw new HttpError(404, "This dub isn't in that language");
    return { dub, language };
  };

  app.get("/api/dubs/setup", async () => ({
    max_duration_s: MAX_DUB_S,
    max_speakers: MAX_SPEAKERS,
    needs: await s.engine.requirements(),
    inputs: INPUT_LANGUAGES.map(({ code, name, native, iso }) => ({ code, name, native, iso })),
    outputs: OUTPUT_LANGUAGES.map(({ code, name, native, iso, rtl, check }) => ({ code, name, native, iso, rtl, check })),
    text_languages: TEXT_LANGUAGES.map(({ code, name, native, iso, rtl }) => ({ code, name, native, iso, rtl })),
  }));

  app.get("/api/dubs", async () =>
    s.store.list().map((d) => ({
      id: d.id,
      name: d.name,
      created_at: d.created_at,
      duration_s: d.duration_s,
      lines: d.lines.length,
      has_video: d.video !== null,
      video_ready: d.video?.ready ?? false,
      languages: Object.entries(d.languages).map(([code, { lines }]) => ({
        code,
        spoken: d.lines.filter((l) => lines[l.id]?.take).length,
      })),
    })),
  );

  app.post("/api/dubs", async (request, reply) => {
    const body = createSchema.parse(request.body);
    const dub = s.create({
      name: body.name,
      video: { file: `video.${VIDEO_TYPES[body.mime]!}`, original_name: body.file_name, mime: body.mime, ready: false },
      duration_s: body.duration_s,
      source_choice: body.source_language,
      languages: [...new Set(body.languages)],
    });
    return reply.code(201).send(s.view(dub));
  });

  app.post("/api/dubs/from-subtitles", { bodyLimit: MAX_SUBTITLE_CHARS * 4 }, async (request, reply) => {
    const body = fromSubtitlesSchema.parse(request.body);
    const lines = linesOf(body);
    if (lines.some((l) => l.end_s > MAX_DUB_S)) throw new HttpError(400, `Subtitles can run up to ${MAX_DUB_S / 60} minutes`);
    const dub = s.create({ name: body.name, video: null, duration_s: 1, source_choice: null, languages: [...new Set(body.languages)] });
    return reply.code(201).send(s.view(s.useSubtitles(dub, lines, body.language)!));
  });

  app.put<DubParams>("/api/dubs/:id/subtitles", { bodyLimit: MAX_SUBTITLE_CHARS * 4 }, async (request) => {
    const body = subtitleSchema.parse(request.body);
    return s.view(s.useSubtitles(requireDub(request.params.id), linesOf(body), body.language)!);
  });

  app.get<DubParams>("/api/dubs/:id", async (request) => s.view(requireDub(request.params.id)));

  app.patch<DubParams>("/api/dubs/:id", async (request) => {
    const body = patchSchema.parse(request.body);
    const before = requireDub(request.params.id);
    // A voice deleted since it was chosen must not block other changes.
    const chosen = new Set(before.speakers.map((p) => p.voice_id));
    for (const { voice_id } of body.speakers ?? []) if (voice_id && !chosen.has(voice_id)) svc.voiceClipPath(voice_id);
    if (body.languages) s.setLanguages(request.params.id, [...new Set(body.languages)]);
    const dub = s.store.update(request.params.id, (d) => {
      if (body.name !== undefined) d.name = body.name;
      if (body.source_language !== undefined) d.source_choice = body.source_language;
      if (body.speakers) setSpeakers(d, body.speakers);
      if (body.subtitle_style) d.subtitle_style = body.subtitle_style;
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

  /** Write a body to disk as it arrives. */
  const receive = async (body: unknown, path: string, max: number, what: string): Promise<void> => {
    let size = 0;
    const cap = new Transform({
      transform(chunk: Buffer, _enc, done) {
        size += chunk.length;
        if (size > max) done(new HttpError(413, `This ${what} is too large`));
        else done(null, chunk);
      },
    });
    try {
      await pipeline(body as Readable, cap, createWriteStream(path));
      if (size === 0) throw new HttpError(400, `The ${what} is empty`);
    } catch (exc) {
      await rm(path, { force: true }).catch(() => {});
      throw exc;
    }
  };

  const requireVideo = (id: string) => {
    const dub = requireDub(id);
    if (!dub.video) throw new HttpError(404, "This dub has no video");
    return { dub, video: dub.video };
  };

  app.put<DubParams>("/api/dubs/:id/video", { bodyLimit: MAX_VIDEO_BYTES }, async (request) => {
    const { dub, video } = requireVideo(request.params.id);
    const type = (request.headers["content-type"] ?? "").split(";")[0]!.trim().toLowerCase();
    if (type !== video.mime) throw new HttpError(415, `Expected ${video.mime}`);
    const path = s.store.path(dub.id, video.file);
    const part = `${path}.part`;
    await receive(request.body, part, MAX_VIDEO_BYTES, "video");
    await rename(part, path);
    const saved = s.store.update(dub.id, (d) => {
      d.video!.ready = true;
    });
    if (!saved) throw new HttpError(404, "Dub not found");
    return s.view(saved);
  });

  app.get<DubParams>("/api/dubs/:id/video", async (request, reply) => {
    const { dub, video } = requireVideo(request.params.id);
    if (!video.ready) throw new HttpError(404, "This dub has no video yet");
    return sendRange(request, reply, s.store.path(dub.id, video.file), video.mime);
  });

  app.put<DubParams>("/api/dubs/:id/audio", { bodyLimit: MAX_AUDIO_BYTES }, async (request) => {
    const dub = requireDub(request.params.id);
    if (!(request.body as Partial<Readable> | null)?.pipe) throw new HttpError(400, "Send the sound as a WAV");
    if (!s.canSetAudio(dub)) throw new HttpError(409, "This dub is already made from its sound. Start a new one.");
    const part = s.store.path(dub.id, "audio.part");
    await receive(request.body, part, MAX_AUDIO_BYTES, "sound");
    try {
      return s.view(s.setAudio(dub, part)!);
    } finally {
      await rm(part, { force: true }).catch(() => {});
    }
  });

  app.get<DubParams>("/api/dubs/:id/audio", async (request, reply) => {
    const dub = requireDub(request.params.id);
    if (!dub.audio_ready) throw new HttpError(404, "This dub has no sound yet");
    return sendRange(request, reply, s.audioPath(dub), "audio/wav");
  });

  app.get<LanguageParams>("/api/dubs/:id/languages/:code/mix", async (request, reply) => {
    const { dub } = requireLanguage(request.params.id, request.params.code);
    return sendRange(request, reply, (await s.mix(dub, request.params.code)).path, "audio/wav");
  });

  app.get<LanguageParams>("/api/dubs/:id/languages/:code/subtitles", async (request, reply) => {
    const { dub } = requireLanguage(request.params.id, request.params.code);
    const raw = (request.query as Record<string, RawQuery>)["format"];
    const format = enumQuery(raw, "format", CAPTION_FORMATS) ?? "srt";
    return reply
      .header("Content-Type", format === "srt" ? "application/x-subrip; charset=utf-8" : "text/vtt; charset=utf-8")
      .send(s.subtitles(dub, request.params.code, format));
  });

  app.get<LanguageParams>("/api/dubs/:id/languages/:code/cues", async (request) => ({
    cues: s.cues(requireLanguage(request.params.id, request.params.code).dub, request.params.code),
  }));

  /* ---------------------------------------------------------------- lines */

  app.patch<LineParams>("/api/dubs/:id/lines/:line_id", async (request) => {
    const body = lineSchema.parse(request.body);
    const before = requireDub(request.params.id);
    if (!before.lines.some((l) => l.id === request.params.line_id)) throw new HttpError(404, "Line not found");
    if (body.speaker !== undefined && !before.speakers.some((p) => p.id === body.speaker)) {
      throw new HttpError(400, "That speaker isn't in this dub");
    }
    const dub = s.store.update(request.params.id, (d) => {
      const line = d.lines.find((l) => l.id === request.params.line_id)!;
      if (body.source !== undefined) line.source = body.source;
      if (body.speaker !== undefined) line.speaker = body.speaker;
    });
    return s.view(dub!);
  });

  app.patch<TextParams>("/api/dubs/:id/languages/:code/lines/:line_id", async (request) => {
    const { id, code, line_id } = request.params;
    const { text } = textSchema.parse(request.body);
    if (!requireLanguage(id, code).dub.lines.some((l) => l.id === line_id)) throw new HttpError(404, "Line not found");
    const dub = s.store.update(id, (d) => {
      const { lines } = d.languages[code]!;
      // Typed by the user against the original as it is now.
      const translated_from = d.lines.find((l) => l.id === line_id)!.source;
      lines[line_id] = { take: lines[line_id]?.take ?? null, text, translated_from };
    });
    return s.view(dub!);
  });

  app.get<TextParams>("/api/dubs/:id/languages/:code/lines/:line_id/audio", async (request, reply) => {
    const { dub, language } = requireLanguage(request.params.id, request.params.code);
    const take = language.lines[request.params.line_id]?.take;
    if (!take) throw new HttpError(404, "This line has not been spoken yet");
    return sendRange(request, reply, s.store.path(dub.id, take.file), "audio/wav");
  });

  /* ----------------------------------------------------------------- jobs */

  app.post<DubParams>("/api/dubs/:id/prepare", async (request, reply) => {
    const { restart } = prepareSchema.parse(request.body) ?? {};
    return reply.code(202).send({ job_id: s.submitPrepare(requireDub(request.params.id), restart).id });
  });

  app.post<DubParams>("/api/dubs/:id/translate", async (request, reply) => {
    const which = whichSchema.parse(request.body) ?? {};
    return reply.code(202).send({ job_id: s.submitTranslate(requireDub(request.params.id), which).id });
  });

  app.post<DubParams>("/api/dubs/:id/speak", async (request, reply) => {
    const which = whichSchema.parse(request.body) ?? {};
    return reply.code(202).send({ job_id: s.submitSpeak(requireDub(request.params.id), which).id });
  });
}

/** Replace the speakers. Lines of one that is gone go to the first. */
function setSpeakers(dub: Dub, next: { id?: string; name: string; voice_id: string | null }[]): void {
  const known = new Set(dub.speakers.map((p) => p.id));
  dub.speakers = next.map(({ id, name, voice_id }) => ({
    id: id && known.delete(id) ? id : `s${++dub.speakers_made}`,
    name,
    voice_id,
  }));
  const ids = new Set(dub.speakers.map((p) => p.id));
  for (const line of dub.lines) if (!ids.has(line.speaker)) line.speaker = dub.speakers[0]!.id;
}

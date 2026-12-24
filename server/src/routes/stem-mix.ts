/**
 * A sound's stems on its own page: save the balance as a new sound, or take
 * every stem away as one zip.
 */

import type { FastifyInstance } from "fastify";

import { stemMixSchema } from "../schemas.js";
import type { MirliService } from "../service.js";
import { fileSafe, zipStems } from "../stem-mix.js";
import { HttpError, listQuery } from "./helpers.js";

type IdParams = { Params: { sound_id: string } };

/** ASCII fallback plus RFC 5987 UTF-8 name for Content-Disposition. */
function disposition(name: string): string {
  const ascii = name.replace(/[^\x20-\x7e]|["\\]/g, "_");
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(name)}`;
}

export function registerStemMix(app: FastifyInstance, svc: MirliService): void {
  app.post<IdParams>("/api/sounds/:sound_id/stem-mix", async (request, reply) => {
    const { stems } = stemMixSchema.parse(request.body);
    const sound = svc.saveStemMix(request.params.sound_id, stems);
    if (sound === null) throw new HttpError(404, "Sound not found");
    return reply.code(201).send(sound);
  });

  app.get<IdParams>("/api/sounds/:sound_id/stems.zip", async (request, reply) => {
    const source = svc.getSound(request.params.sound_id);
    if (source === null) throw new HttpError(404, "Sound not found");
    const ids = [...new Set(listQuery((request.query as { ids?: string }).ids) ?? [])];
    if (ids.length === 0) throw new HttpError(400, "Name the stems to pack in 'ids'.");
    // Built first: once the zip is open, only sending it deletes it.
    const attachment = disposition(`${fileSafe(source.name, "sound")} stems.zip`);
    const { stream, size } = await zipStems(svc.stemFiles(source.id, ids), svc.config.paths.cache);
    return reply
      .header("Content-Type", "application/zip")
      .header("Content-Length", size)
      .header("Content-Disposition", attachment)
      .send(stream);
  });
}

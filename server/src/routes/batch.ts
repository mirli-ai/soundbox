/** The same changes to many sounds, or to a folder of files. See `../batch`. */

import type { FastifyInstance } from "fastify";

import { batchSchema, submitBatch } from "../batch/index.js";
import type { MirliService } from "../service.js";
import { NoSuchPreset } from "../soundExport/presets.js";
import { HttpError } from "./helpers.js";

export function registerBatch(app: FastifyInstance, svc: MirliService): void {
  app.post("/api/batch", async (request, reply) => {
    const body = batchSchema.parse(request.body);
    if (body.folder !== undefined && !svc.capabilities.filesystem) {
      throw new HttpError(403, "This server does not read files from its own disk.");
    }
    try {
      return reply.code(202).send(await submitBatch(svc, body));
    } catch (exc) {
      if (exc instanceof NoSuchPreset) throw new HttpError(404, "Preset not found");
      throw exc;
    }
  });
}

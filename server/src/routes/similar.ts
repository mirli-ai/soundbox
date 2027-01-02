import type { FastifyInstance } from "fastify";
import { z } from "zod";

import type { MirliService } from "../service.js";
import { HttpError } from "./helpers.js";

export const MAX_SIMILAR = 100;

const querySchema = z.object({
  limit: z.coerce.number().int().min(1).max(MAX_SIMILAR).default(20),
  related: z.enum(["true", "false"]).default("false"),
});

/** Sounds in the library most like this one. */
export function registerSimilar(app: FastifyInstance, svc: MirliService): void {
  app.get<{ Params: { sound_id: string } }>("/api/sounds/:sound_id/similar", async (request) => {
    const { limit, related } = querySchema.parse(request.query);
    const found = await svc.similar.find(request.params.sound_id, { limit, related: related === "true" });
    if (found === null) throw new HttpError(404, "Sound not found");
    return found;
  });
}

/**
 * Variation sets, and making variants of a sound for one. The work is in
 * `../variations`; exporting a set is `POST /api/sound-exports`.
 */

import type { FastifyInstance } from "fastify";
import { z } from "zod";

import type { MirliService } from "../service.js";
import { MAX_SET_SOUNDS, variationPlaybackSchema, type VariationSet } from "../variations/store.js";
import { makeVariants, variantRequestSchema } from "../variations/variants.js";
import { HttpError } from "./helpers.js";

type IdParams = { Params: { id: string } };

const name = z.string().trim().min(1).max(120);
const soundIds = z.array(z.string()).max(MAX_SET_SOUNDS);

const createSchema = variationPlaybackSchema.partial().extend({ name, sound_ids: soundIds.default([]) });
const patchSchema = variationPlaybackSchema
  .partial()
  .extend({ name: name.optional(), sound_ids: soundIds.optional() })
  .refine((p) => Object.values(p).some((v) => v !== undefined), { message: "Nothing to update" });
const addSchema = z.object({ sound_ids: soundIds.min(1) });

const variantsSchema = variantRequestSchema.and(
  z.object({
    /** Add the variants to this set, in place of a new one. */
    set_id: z.string().optional(),
  }),
);

const setOut = (svc: MirliService, set: VariationSet) => {
  const { sound_ids, ...rest } = set;
  return { ...rest, sounds: sound_ids.flatMap((id) => svc.getSound(id) ?? []) };
};

function mustExist(svc: MirliService, ids: string[]): void {
  const missing = ids.filter((id) => svc.db.getVisibleSound(id) === null);
  if (missing.length) throw new HttpError(404, `Sound not found: ${missing.join(", ")}`);
}

export function registerVariationSets(app: FastifyInstance, svc: MirliService): void {
  const find = (id: string): VariationSet => {
    const set = svc.db.variationSets.get(id);
    if (!set) throw new HttpError(404, "Set not found");
    return set;
  };

  app.get("/api/variation-sets", async () => svc.db.variationSets.list());

  app.post("/api/variation-sets", async (request, reply) => {
    const { name, sound_ids, ...playback } = createSchema.parse(request.body);
    mustExist(svc, sound_ids);
    return reply.code(201).send(setOut(svc, svc.db.variationSets.create(name, sound_ids, playback)));
  });

  app.get<IdParams>("/api/variation-sets/:id", async (request) => setOut(svc, find(request.params.id)));

  app.patch<IdParams>("/api/variation-sets/:id", async (request) => {
    const patch = patchSchema.parse(request.body);
    find(request.params.id);
    mustExist(svc, patch.sound_ids ?? []);
    return setOut(svc, svc.db.variationSets.update(request.params.id, patch)!);
  });

  app.post<IdParams>("/api/variation-sets/:id/sounds", async (request) => {
    const { sound_ids } = addSchema.parse(request.body);
    const set = find(request.params.id);
    mustExist(svc, sound_ids);
    return setOut(svc, svc.db.variationSets.add(set.id, sound_ids)!);
  });

  app.delete<IdParams>("/api/variation-sets/:id", async (request, reply) => {
    if (!svc.db.variationSets.delete(request.params.id)) throw new HttpError(404, "Set not found");
    return reply.code(204).send();
  });

  /** Variants of a sound, saved as new sounds and put in a set with it. */
  app.post<{ Params: { sound_id: string } }>("/api/sounds/:sound_id/variants", async (request, reply) => {
    const { set_id, ...req } = variantsSchema.parse(request.body ?? {});
    if (set_id !== undefined) find(set_id);
    const made = await makeVariants(svc, request.params.sound_id, req, set_id);
    if (!made) throw new HttpError(404, "Sound not found");
    return reply.code(201).send({ ...made, set: setOut(svc, made.set) });
  });
}

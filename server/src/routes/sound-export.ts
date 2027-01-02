/**
 * Export presets, and exporting library sounds with one. The work is in
 * `../soundExport`.
 */

import { randomUUID } from "node:crypto";
import { createReadStream, existsSync, mkdirSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";

import type { FastifyInstance, FastifyReply } from "fastify";
import { z } from "zod";

import { writeZip } from "../audiobook/export-zip.js";
import type { MirliService } from "../service.js";
import { MANIFEST_NAME, MAX_EXPORT_SOUNDS, exportSounds, findExport, listPresets, presetStore } from "../soundExport/index.js";
import { ENGINES, engineOfPreset } from "../soundExport/engines.js";
import { SOUND_MIME } from "../soundExport/encode.js";
import { NoSuchPreset, presetNameSchema, presetSettingsSchema } from "../soundExport/presets.js";
import { HttpError, strQuery } from "./helpers.js";
import { revealInFileManager } from "../file-manager.js";

type IdParams = { Params: { id: string } };

const namedPresetSchema = z.object({ name: presetNameSchema }).and(presetSettingsSchema);

const exportSchema = z
  .object({
    sound_ids: z.array(z.string()).min(1).max(MAX_EXPORT_SOUNDS).optional(),
    /** Export as this variation set: all of it, unless `sound_ids` picks some. */
    set_id: z.string().optional(),
    /** The engine to write a random-playback file for. By default the one the
     *  preset is for. */
    engine: z.enum(ENGINES).nullish(),
    preset_id: z.string().optional(),
    /** Settings for this export only, in place of a saved preset. */
    settings: presetSettingsSchema.optional(),
  })
  .refine((b) => (b.preset_id === undefined) !== (b.settings === undefined), {
    message: "Send either preset_id or settings",
  })
  .refine((b) => b.sound_ids !== undefined || b.set_id !== undefined, { message: "Send sound_ids or set_id" })
  .refine((b) => b.set_id !== undefined || !b.engine, { message: "engine needs set_id" });

function disposition(name: string): string {
  const ascii = name.replace(/[^\x20-\x7e]|["\\]/g, "_");
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(name)}`;
}

function sendFile(reply: FastifyReply, path: string, type: string, name: string): FastifyReply {
  return reply
    .header("Content-Type", type)
    .header("Content-Length", statSync(path).size)
    .header("Content-Disposition", disposition(name));
}

/** `NoSuchPreset` as the 404 it is. */
function orNotFound<T>(fn: () => T): T {
  try {
    return fn();
  } catch (exc) {
    if (exc instanceof NoSuchPreset) throw new HttpError(404, "Preset not found");
    throw exc;
  }
}

export function registerSoundExport(app: FastifyInstance, svc: MirliService): void {
  app.get("/api/export-presets", async () => listPresets(svc));

  app.post("/api/export-presets", async (request, reply) => {
    const { name, ...settings } = namedPresetSchema.parse(request.body);
    return reply.code(201).send(presetStore(svc).create(name, settings));
  });

  app.put<IdParams>("/api/export-presets/:id", async (request) => {
    const { name, ...settings } = namedPresetSchema.parse(request.body);
    return orNotFound(() => presetStore(svc).replace(request.params.id, name, settings));
  });

  app.delete<IdParams>("/api/export-presets/:id", async (request, reply) => {
    orNotFound(() => presetStore(svc).delete(request.params.id));
    return reply.code(204).send();
  });

  app.post("/api/sound-exports", async (request, reply) => {
    const body = exportSchema.parse(request.body);
    const set = body.set_id === undefined ? null : svc.db.variationSets.get(body.set_id);
    if (body.set_id !== undefined && !set) throw new HttpError(404, "Set not found");
    const soundIds = body.sound_ids ?? set!.sound_ids;
    if (soundIds.length === 0) throw new HttpError(400, "This set has no sounds.");
    const missing = soundIds.filter((id) => svc.db.getVisibleSound(id) === null);
    if (missing.length) throw new HttpError(404, `Sound not found: ${missing.join(", ")}`);
    const preset = body.settings ?? orNotFound(() => presetStore(svc).get(body.preset_id!));
    return reply.code(201).send(
      await exportSounds(
        svc,
        soundIds,
        preset,
        undefined,
        set ? { set, engine: body.engine === undefined ? engineOfPreset(body.preset_id) : body.engine } : undefined,
      ),
    );
  });

  /** The whole export as a zip, or with `?file=` one file out of it. */
  app.get<IdParams>("/api/sound-exports/:id/download", async (request, reply) => {
    const found = findExport(svc, request.params.id);
    if (!found) throw new HttpError(404, "Export not found");
    const file = strQuery((request.query as Record<string, string | undefined>).file);
    if (file !== null) {
      // Only names the manifest lists, which also rules out a path.
      const listed = found.manifest.sounds.some((s) => s.file === file);
      const path = join(found.folder, file);
      if (!listed || !existsSync(path)) throw new HttpError(404, "File not found");
      return sendFile(reply, path, SOUND_MIME[found.manifest.preset.format], file).send(createReadStream(path));
    }
    const names = [...found.manifest.sounds.map((s) => s.file), ...(found.manifest.helpers ?? []), MANIFEST_NAME];
    if (names.some((name) => !existsSync(join(found.folder, name)))) {
      throw new HttpError(409, "Some of this export's files are gone. Export again.");
    }
    mkdirSync(svc.config.paths.cache, { recursive: true });
    const zip = join(svc.config.paths.cache, `sound-export-${randomUUID()}.zip`);
    const discard = (): void => rmSync(zip, { force: true });
    try {
      await writeZip(
        zip,
        names.map((name) => ({ name: `${request.params.id}/${name}`, source: join(found.folder, name) })),
      );
    } catch (exc) {
      discard();
      throw exc;
    }
    const stream = createReadStream(zip);
    stream.on("close", discard);
    return sendFile(reply, zip, "application/zip", `${request.params.id}.zip`).send(stream);
  });

  app.post<IdParams>("/api/sound-exports/:id/reveal", async (request, reply) => {
    const found = findExport(svc, request.params.id);
    if (!found) throw new HttpError(404, "Export not found");
    await revealInFileManager(join(found.folder, MANIFEST_NAME));
    return reply.code(204).send();
  });
}

/**
 * Settings and log-tail routes.
 */

import type { FastifyInstance } from "fastify";

import { NULLABLE_SETTINGS, type SettingsData, checkSoundsDir } from "../config.js";
import { checkHubEndpoint } from "../models/hub.js";
import { settingsPatchSchema } from "../schemas.js";
import type { MirliService } from "../service.js";
import { intQuery } from "./helpers.js";

export function registerSettings(app: FastifyInstance, svc: MirliService): void {
  app.get("/api/settings", async () => svc.getSettings());

  /** What this server lets its user do. See capabilities.ts. */
  app.get("/api/capabilities", async () => svc.capabilities);

  app.patch("/api/settings", async (request) => {
    const parsed = settingsPatchSchema.parse(request.body ?? {});
    // `exclude_none=True` in the Python. The service keys its side effects off
    // `"x" in patch`, so an omitted field must not survive as an explicit null.
    const patch: Partial<SettingsData> = {};
    const locked = svc.capabilities.settings_locked;
    for (const [key, value] of Object.entries(parsed)) {
      if (value === undefined) continue;
      // A null is dropped like an omitted field, except where null is itself
      // the setting: `normalize_lufs: null` is "do not normalise".
      if (value === null && !NULLABLE_SETTINGS.includes(key as keyof SettingsData)) continue;
      // Names something on a host the user doesn't own: ignored, not refused,
      // so a client that sends every field still saves the rest.
      if (locked.includes(key)) continue;
      (patch as Record<string, unknown>)[key] = value;
    }
    // Checked here, before the service creates or moves anything there; ""
    // still means "back to the default".
    if (typeof patch.sounds_dir === "string" && patch.sounds_dir.trim()) {
      patch.sounds_dir = checkSoundsDir(patch.sounds_dir);
    }
    if (patch.hf_endpoint?.trim()) patch.hf_endpoint = checkHubEndpoint(patch.hf_endpoint, "settings");
    return svc.updateSettings(patch);
  });

  /** What the daily update check last learned, and whether it is on. */
  app.get("/api/update", async () => svc.updates.status());

  /** Ask now (the "Check now" button). Does nothing when the check is off. */
  app.post("/api/update/check", async () => svc.updates.check());

  /**
   * Tail of the persistent log file (see docs/INSTALL-TROUBLESHOOTING.md#find-the-server-log).
   *
   * A convenience for the app/MCP to show recent server activity without
   * shelling in — not a substitute for the log file itself, which is the thing
   * to `grep` for a full per-job trail.
   */
  app.get("/api/logs", async (request) => {
    const query = request.query as Record<string, string | string[] | undefined>;
    return { lines: svc.tailLog(intQuery(query.lines, "lines", 200, 1, 5000)) };
  });
}

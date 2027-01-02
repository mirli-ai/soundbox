/**
 * Whether a model can generate right now, in one place.
 *
 * Two callers need the same answer and used to disagree: the composer's
 * Generate button (disabled when the model isn't ready) and `submitWith` in
 * `use-generate-session`, which the Ctrl/Cmd+Enter hotkey, the assistant's
 * "Generate" and the studio's `generate_clip` all go through. The hotkey had
 * no check at all, so a model that wasn't ready queued a job that came
 * straight back as a `ModelError` — the disabled button was easy to route
 * around by pressing the shortcut it advertises.
 */

import { getText } from "@/i18n/app";
import { modelsText } from "@/i18n/en/app/models";
import { fmt } from "@/i18n/format";
import type { Model } from "@/lib/api";

/** Statuses that mean "not ready to generate" — the request would only reach
 *  the backend to bounce back as a `ModelError` toast. `downloading` and
 *  `error` are included; genuinely transient/unknown states are not (there
 *  are none today — every status is accounted for). */
export const NOT_READY: ReadonlySet<Model["status"]> = new Set([
  "not_installed",
  "needs_runtime",
  "incomplete",
  "downloading",
  "error",
]);

export function isNotReady(model: Model | undefined | null): boolean {
  return Boolean(model && NOT_READY.has(model.status));
}

/**
 * Why this model can't generate, as a sentence for a failed turn.
 *
 * The composer renders its own richer version of this with links to Models and
 * Settings; this is for the paths that have nowhere to put a Notice and would
 * otherwise fail silently or, worse, spend a job to be told the same thing.
 */
export function notReadyReason(model: Model): string {
  const t = getText(modelsText).notReady;
  switch (model.status) {
    case "not_installed":
      return fmt(t.notInstalled, { model: model.name });
    case "needs_runtime":
      if (model.runtime_outdated) {
        return model.min_runtime_version
          ? fmt(t.runtimeOutdated, { model: model.name, version: model.min_runtime_version })
          : fmt(t.runtimeOutdatedUnknown, { model: model.name });
      }
      return model.extras.length
        ? fmt(t.needsPackages, { model: model.name, packages: model.extras.join(", ") })
        : fmt(t.runtimeMissing, { model: model.name });
    case "downloading":
      return fmt(t.downloading, { model: model.name });
    case "incomplete":
      return fmt(t.incomplete, { model: model.name });
    case "error":
      return model.error || fmt(t.error, { model: model.name });
    default:
      return fmt(t.unknown, { model: model.name });
  }
}

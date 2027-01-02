import { getText } from "@/i18n/app";
import { requestsText } from "@/i18n/en/app/requests";
import { fmt } from "@/i18n/format";
import type { Model, Voice } from "./api";

/** Validate the selected voice against the model actually reading it. */
export function voiceReferenceError(
  voice: Voice | null | undefined,
  model: Pick<Model, "family"> | null | undefined,
): string | null {
  if (model?.family !== "fish_audio" || voice?.kind !== "clone") return null;
  const samples = voice.samples ?? [];
  const missing = samples.flatMap((s, i) => s.reference_text?.trim() ? [] : [i + 1]);
  if (samples.length && !missing.length) return null;
  const t = getText(requestsText);
  return fmt(missing.length ? t.transcriptNeededFor : t.transcriptNeeded, {
    name: voice.name,
    clips: missing.join(", "),
  });
}

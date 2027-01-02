/**
 * A sound's recipe: the settings that made it, as one line for a list row
 * and as a list of facts for the detail page, from one source so the two
 * never disagree about what counts.
 *
 * Only what was actually set is included. A sound made without a seed has
 * no "seed" in its recipe, rather than "seed —".
 */

import { getText } from "@/i18n/app";
import { soundText } from "@/i18n/en/app/sound";
import { fmt } from "@/i18n/format";
import { formatDuration } from "@/lib/format";
import type { Sound } from "@/lib/api";

type FactId = "model" | "length" | "seed" | "steps" | "cfg" | "lyrics" | "edit" | "by";

export interface RecipeFact {
  id: FactId;
  label: string;
  value: string;
}

function editLabel(edit: string): string {
  const t = getText(soundText).recipe;
  return { extend: t.extended, cover: t.covered, repaint: t.repainted }[edit] ?? edit;
}

/** The facts, in the order they are read: what made it, how long, then the
 *  sampler settings, then where it came from. */
export function recipeFacts(sound: Sound, modelName?: string | null): RecipeFact[] {
  const { facts: names, recipe: t } = getText(soundText);
  const facts: RecipeFact[] = [];
  facts.push({ id: "model", label: names.model, value: modelName ?? sound.model });
  if (sound.duration_s) facts.push({ id: "length", label: names.length, value: formatDuration(sound.duration_s) });
  if (sound.seed !== null && sound.seed !== undefined) {
    facts.push({ id: "seed", label: names.seed, value: String(sound.seed) });
  }
  if (sound.steps !== null && sound.steps !== undefined) {
    facts.push({ id: "steps", label: names.steps, value: String(sound.steps) });
  }
  if (sound.cfg !== null && sound.cfg !== undefined) {
    facts.push({ id: "cfg", label: names.cfg, value: String(sound.cfg) });
  }
  if (sound.lyrics?.trim()) facts.push({ id: "lyrics", label: getText(soundText).page.lyrics, value: t.sung });
  if (sound.edit && sound.parent_id) {
    facts.push({ id: "edit", label: t.edit, value: editLabel(sound.edit) });
  }
  if (sound.source === "mcp") facts.push({ id: "by", label: t.by, value: sound.client ?? names.anAgent });
  return facts;
}

/** "Stable Audio Open Small · 5.0s · seed 1000 · 8 steps · guidance 3". */
export function recipeLine(sound: Sound, modelName?: string | null): string {
  const t = getText(soundText).recipe;
  return recipeFacts(sound, modelName)
    .map(({ id, value }) => {
      switch (id) {
        case "model":
        case "length":
        case "edit":
          return value;
        case "seed":
          return fmt(t.seedValue, { value });
        case "steps":
          return fmt(t.stepsValue, { value });
        case "cfg":
          return fmt(t.guidanceValue, { value });
        case "lyrics":
          return t.withLyrics;
        case "by":
          return fmt(t.byValue, { value });
      }
    })
    .join(" · ");
}

/** The block "Copy recipe" puts on the clipboard: the prompt and every
 *  fact, one per line, so it pastes into a note, an issue or a chat and
 *  reads as what to type to get this again. */
export function recipeText(sound: Sound, modelName?: string | null): string {
  const { facts, recipe: t } = getText(soundText);
  const line = (label: string, value: string) => fmt(t.line, { label, value });
  const lines = [line(facts.prompt, sound.prompt)];
  if (sound.negative_prompt?.trim()) lines.push(line(facts.negativePrompt, sound.negative_prompt));
  for (const f of recipeFacts(sound, modelName)) lines.push(line(f.label, f.value));
  if (sound.lyrics?.trim()) lines.push("", t.lyricsHeading, sound.lyrics.trim());
  return lines.join("\n");
}

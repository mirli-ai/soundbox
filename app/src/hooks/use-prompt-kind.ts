import { useEffect, useMemo, useState } from "react";

import type { Model } from "@/lib/api";
import { isReady } from "@/components/voice-shared";
import { clampDuration, preferredModel, type ComposerSettings } from "@/lib/session-store";

/** What the studio's Prompt panel makes. */
export type PromptKind = "music" | "sfx";

const kindOf = (model: Model | undefined): PromptKind | null =>
  model?.category === "music" || model?.category === "sfx" ? model.category : null;

/**
 * Music or a sound effect: the studio's Prompt panel has a form and a list of
 * models for each. The kind is the model's own, so reusing an old take or
 * covering one brings its form with it. It is only kept apart from the model
 * for a kind that has none.
 */
export function usePromptKind({
  models,
  model,
  settings,
  patch,
}: {
  models: Model[] | undefined;
  model: Model | undefined;
  settings: ComposerSettings;
  patch: (patch: Partial<ComposerSettings>) => void;
}): { kind: PromptKind; setKind: (kind: PromptKind) => void; models: Model[] } {
  const current = kindOf(model);
  const [kind, keep] = useState<PromptKind>(current ?? "music");
  /** The model last used for each kind, to come back to. */
  const [last, setLast] = useState<Partial<Record<PromptKind, string>>>({});
  useEffect(() => {
    if (!current || !model) return;
    keep(current);
    setLast((l) => (l[current] === model.id ? l : { ...l, [current]: model.id }));
  }, [current, model]);

  const byKind = useMemo(() => {
    const list = (of: PromptKind): Model[] => {
      const all = (models ?? []).filter((m) => m.category === of);
      const ready = all.filter(isReady);
      // With none installed, all of them: the form then says what to install.
      return ready.length ? ready : all;
    };
    return { music: list("music"), sfx: list("sfx") };
  }, [models]);

  const setKind = (next: PromptKind): void => {
    keep(next);
    if (next === current) return;
    const to = byKind[next].find((m) => m.id === last[next]) ?? preferredModel(byKind[next]);
    if (!to) return;
    patch({
      modelId: to.id,
      duration: clampDuration(to.defaults.duration_s, to),
      steps: to.defaults.steps ?? null,
      cfg: to.defaults.cfg ?? null,
      // An edit belongs to the model that was going to make it.
      ...(settings.edit ? { edit: null, sourceSound: null, editOptions: {} } : {}),
    });
  };

  return { kind, setKind, models: byKind[kind] };
}

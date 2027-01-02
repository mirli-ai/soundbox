import { useEffect, useMemo, useRef, useState } from "react";

import type { Model } from "@/lib/api";
import { isReady } from "@/components/voice-shared";
import { composerBlocker, type ComposerBlocker } from "@/lib/composer-blocker";
import { clampDuration, preferredModel, useSessionStore, type ComposerSettings } from "@/lib/session-store";

/** What the studio's Prompt panel makes. */
export type PromptKind = "music" | "sfx";

const kindOf = (model: Model | undefined): PromptKind | null =>
  model?.category === "music" || model?.category === "sfx" ? model.category : null;

/** What belongs to one kind's form. */
type Words = Pick<ComposerSettings, "prompt" | "lyrics" | "trackName" | "tags" | "negativePrompt" | "seed" | "seedLocked">;
const wordsOf = (s: ComposerSettings): Words => ({
  prompt: s.prompt,
  lyrics: s.lyrics,
  trackName: s.trackName,
  tags: s.tags,
  negativePrompt: s.negativePrompt,
  seed: s.seed,
  seedLocked: s.seedLocked,
});

/**
 * Music or a sound effect: the studio's Prompt panel has a form and a list of
 * models for each. The kind is the model's own, so reusing an old take or
 * covering one brings its form with it. It is only kept apart from the model
 * for a kind that has none.
 */
export function usePromptKind({
  models,
  model,
  modelsLoading,
  settings,
  patch,
  blocker,
  shown,
}: {
  models: Model[] | undefined;
  model: Model | undefined;
  modelsLoading: boolean;
  settings: ComposerSettings;
  patch: (patch: Partial<ComposerSettings>) => void;
  blocker: ComposerBlocker | null;
  /** Whether the form is on screen. A form nobody sees picks no model. */
  shown: boolean;
}): {
  kind: PromptKind;
  setKind: (kind: PromptKind) => void;
  /** Switches to Music with a prompt worked out from the one it had. */
  setMusicPrompt: (change: (prompt: string) => string) => void;
  /** Lyrics written for Music after it was left, for when it is opened again. */
  keepLyrics: (lyrics: string) => void;
  models: Model[];
  /** The chosen model, when it makes this kind. */
  model: Model | undefined;
  blocker: ComposerBlocker | null;
} {
  const current = kindOf(model);
  const [kind, keep] = useState<PromptKind>(current ?? "music");
  /** The model last used for each kind, to come back to. */
  const [last, setLast] = useState<Partial<Record<PromptKind, string>>>({});
  /** What each kind's form last held. */
  const left = useRef<Partial<Record<PromptKind, Words>>>({});
  /** To fill in once the switch of model has cleared the form. */
  const back = useRef<{ modelId: string; words: Partial<ComposerSettings> } | null>(null);
  const seen = useRef<string | null>(null);

  const byKind = useMemo(() => {
    const list = (of: PromptKind): Model[] => {
      const all = (models ?? []).filter((m) => m.category === of);
      const ready = all.filter(isReady);
      // With none installed, all of them: the form then says what to install.
      return ready.length ? ready : all;
    };
    return { music: list("music"), sfx: list("sfx") };
  }, [models]);

  const pick = (next: PromptKind): Model | undefined => {
    const to = byKind[next].find((m) => m.id === last[next]) ?? preferredModel(byKind[next]);
    if (!to) return undefined;
    patch({
      modelId: to.id,
      duration: clampDuration(to.defaults.duration_s, to),
      steps: to.defaults.steps ?? null,
      cfg: to.defaults.cfg ?? null,
      // An edit belongs to the model that was going to make it.
      ...(settings.edit ? { edit: null, sourceSound: null, editOptions: {} } : {}),
    });
    return to;
  };

  useEffect(() => {
    if (current && model && seen.current !== model.id) {
      seen.current = model.id;
      keep(current);
      setLast((l) => (l[current] === model.id ? l : { ...l, [current]: model.id }));
      // After the session's own effect, which clears these for a new model.
      if (back.current?.modelId === model.id) patch(back.current.words);
      back.current = null;
      return;
    }
    // A voice's model, or none of this kind until one was installed. Not when
    // something else has just chosen one, such as a prompt being reused.
    const chosen = useSessionStore.getState().settings.modelId;
    if (!shown || !chosen || chosen !== settings.modelId || modelsLoading) return;
    if (current !== kind && byKind[kind].some(isReady)) pick(kind);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `pick` is new on every render
  }, [current, model, kind, byKind, settings.modelId, modelsLoading, shown]);

  // Kept as it is typed: covering a clip changes the model without `setKind`.
  useEffect(() => {
    if (current === kind) left.current[kind] = wordsOf(settings);
  }, [current, kind, settings]);

  const setKind = (next: PromptKind, words: Partial<ComposerSettings> = {}): void => {
    keep(next);
    if (next === current) return;
    const to = pick(next);
    if (!to) return;
    // A prompt typed under the wrong tab comes along to an empty one.
    const { prompt, ...own } = left.current[next] ?? { prompt: "" };
    back.current = { modelId: to.id, words: { ...own, ...(prompt.trim() ? { prompt } : {}), ...words } };
  };

  const setMusicPrompt = (change: (prompt: string) => string): void => {
    if (kind === "music") return patch({ prompt: change(settings.prompt) });
    setKind("music", { prompt: change(left.current.music?.prompt ?? "") });
  };

  const keepLyrics = (lyrics: string): void => {
    if (left.current.music) left.current.music = { ...left.current.music, lyrics };
  };

  return {
    kind,
    keepLyrics,
    setKind: (next) => setKind(next),
    setMusicPrompt,
    models: byKind[kind],
    model: current === kind ? model : undefined,
    blocker:
      current === kind
        ? blocker
        : composerBlocker({
            prompt: settings.prompt, modelId: "", model: undefined, modelsLoading,
            edit: null, duration: 0, loop: false, sourceDurationS: null,
          }),
  };
}

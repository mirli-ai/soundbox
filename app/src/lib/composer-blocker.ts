/**
 * Why Generate cannot run right now, as one sentence.
 *
 * The composer used to answer this twice: a `disabled` attribute on the
 * button (which says nothing) and an amber notice that only covered model
 * status. Everything that stops a submit now goes through this one function,
 * ordered most-fundamental first, so the composer shows a single reason with
 * the link that resolves it and the hotkey path refuses for the same reason.
 *
 * Returns null when a submit would go through.
 */

import { getText } from "@/i18n/app";
import { modelsText } from "@/i18n/en/app/models";
import { fmt } from "@/i18n/format";
import type { EditKind, Model } from "@/lib/api";
import { MIN_LOOP_S } from "@/lib/loops";
import { isNotReady, notReadyReason } from "@/lib/model-ready";

export interface ComposerBlocker {
  /** What stops the run and what to do about it. One sentence. */
  sentence: string;
  /** Where the fix lives, when it is a page rather than the prompt box. */
  link?: { to: string; label: string };
  /** The prompt box is the fix: the button focuses it instead of submitting. */
  focusPrompt?: boolean;
}

export function composerBlocker(input: {
  prompt: string;
  modelId: string;
  model: Model | undefined;
  modelsLoading: boolean;
  edit: EditKind | null;
  duration: number;
  loop: boolean;
  sourceDurationS: number | null;
}): ComposerBlocker | null {
  const t = getText(modelsText).blocker;
  const { prompt, modelId, model, modelsLoading, edit } = input;

  if (!modelId || !model) {
    if (modelsLoading) return { sentence: t.loadingModels };
    return {
      sentence: t.noModel,
      link: { to: "/models", label: t.noModelLink },
    };
  }

  switch (model.status) {
    case "not_installed":
      if (model.browser_bytes) return { sentence: t.browserNotLoaded };
      return {
        sentence: fmt(t.notInstalled, { model: model.name }),
        link: { to: "/models", label: t.notInstalledLink },
      };
    case "needs_runtime":
      if (model.runtime_outdated) {
        return {
          sentence: model.min_runtime_version
            ? fmt(t.runtimeOutdated, { model: model.name, version: model.min_runtime_version })
            : fmt(t.runtimeOutdatedUnknown, { model: model.name }),
          link: { to: "/models", label: t.runtimeOutdatedLink },
        };
      }
      return {
        sentence: model.extras.length
          ? fmt(t.needsPackages, { model: model.name, packages: model.extras.join(", ") })
          : fmt(t.runtimeMissing, { model: model.name }),
        link: { to: "/models", label: t.runtimeMissingLink },
      };
    case "downloading":
      if (model.browser_bytes) return { sentence: t.browserLoading };
      return {
        sentence: fmt(t.downloading, { model: model.name }),
        link: { to: "/models", label: t.downloadingLink },
      };
    case "incomplete":
      if (model.browser_bytes) return { sentence: t.browserPartial };
      return {
        sentence: fmt(t.incomplete, { model: model.name }),
        link: { to: "/models", label: t.incompleteLink },
      };
    case "error":
      if (model.browser_bytes) return { sentence: t.browserError };
      return {
        sentence:
          model.error || fmt(t.error, { model: model.name }),
        link: { to: "/models", label: t.openModels },
      };
    default:
      // A status this switch does not name yet (a new one added to the
      // model) still blocks if the shared ready-check says so, with its
      // sentence, rather than leaving the button live to fail as a turn.
      if (isNotReady(model)) {
        return { sentence: notReadyReason(model), link: { to: "/models", label: t.openModels } };
      }
      break;
  }

  if (edit) {
    if (!model.supports[edit]) {
      return {
        sentence: fmt(t.cannotEdit[edit], { model: model.name }),
        link: { to: "/models", label: t.cannotEditLink },
      };
    }
    if (edit === "extend") {
      const source = input.sourceDurationS ?? 0;
      if (input.duration <= source) {
        return {
          sentence: fmt(t.extendTooShort, { seconds: source.toFixed(1) }),
        };
      }
    }
  }

  if (input.loop && input.duration < MIN_LOOP_S) {
    return { sentence: fmt(t.loopTooShort, { seconds: MIN_LOOP_S }) };
  }

  if (!prompt.trim()) {
    return {
      sentence:
        model.task === "tts"
          ? t.emptySpeech
          : t.emptySound,
      focusPrompt: true,
    };
  }

  return null;
}

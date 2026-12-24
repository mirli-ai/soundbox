import { count } from "./telemetry";
import { create } from "zustand";
import type { Model } from "../../app/src/lib/api";

type ReviewedModel = Pick<Model, "id" | "name" | "family" | "license" | "browser_bytes" | "hf_repo"> & {
  task: Model["task"] | "image";
};

type Review = {
  model: ReviewedModel;
  finish: (accepted: boolean) => void;
};

export const useModelReview = create<{ current?: Review }>(() => ({}));

// Bump this when the agreement text or linked terms change independently of the catalogue.
const termsVersion = 1;
const sessionFallback = new Map<string, string>();
export function confirmModel(model: ReviewedModel): Promise<void> {
  const key = "mirli.web.terms." + model.id;
  const terms = JSON.stringify([termsVersion, model.task, model.family, model.hf_repo, model.license]);
  if (sessionFallback.get(key) === terms) return Promise.resolve();
  try {
    if (localStorage.getItem(key) === terms) return Promise.resolve();
  } catch { /* Storage may be disabled. Still allow review. */ }
  if (useModelReview.getState().current) return Promise.reject(new Error("Finish reviewing the current model first."));
  return new Promise<void>((resolve, reject) => {
    const review: Review = {
      model,
      finish(ok) {
        if (useModelReview.getState().current !== review) return;
        useModelReview.setState({ current: undefined });
        if (!ok) {
          count("model_terms", "cancelled", model.id);
          reject(new DOMException("Model review cancelled", "AbortError"));
          return;
        }
        try { localStorage.setItem(key, terms); }
        catch { sessionFallback.set(key, terms); }
        count("model_terms", "accepted", model.id);
        resolve();
      },
    };
    useModelReview.setState({ current: review });
    count("model_terms", "shown", model.id);
  });
}

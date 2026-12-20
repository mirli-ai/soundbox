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

// Only this page lifetime. Never send a consent record or a user identifier.
const accepted = new Set<string>();
export function confirmModel(model: ReviewedModel): Promise<void> {
  if (accepted.has(model.id)) return Promise.resolve();
  if (useModelReview.getState().current) return Promise.reject(new Error("Finish reviewing the current model first."));
  return new Promise<void>((resolve, reject) => {
    const review: Review = {
      model,
      finish(ok) {
        if (useModelReview.getState().current !== review) return;
        useModelReview.setState({ current: undefined });
        if (!ok) {
          reject(new DOMException("Model review cancelled", "AbortError"));
          return;
        }
        if (model.task !== "sep") accepted.add(model.id);
        resolve();
      },
    };
    useModelReview.setState({ current: review });
  });
}

/** Making music to fit a region marked on the studio's ruler. */

import type { Model } from "@/lib/api";
import { type ComposerSettings, MAX_EXTEND_TOTAL_S } from "@/lib/session-store";

/** A span marked on the ruler, in seconds. */
export interface Span {
  start: number;
  end: number;
}

/** The shortest region worth filling. */
export const FIT_MIN_S = 0.5;

/** The longest region a model can fill. One that can extend works in passes. */
export function longestFit(model: Model | undefined): number {
  return model?.supports.extend ? MAX_EXTEND_TOTAL_S : (model?.max_duration_s ?? 0);
}

export function canFit(settings: ComposerSettings, model: Model | undefined, region: Span | null): boolean {
  if (!region || settings.edit || model?.category !== "music" || model.browser_bytes) return false;
  const length = region.end - region.start;
  return length >= FIT_MIN_S && length <= longestFit(model);
}

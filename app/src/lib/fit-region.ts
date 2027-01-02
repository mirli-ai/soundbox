/** Making a sound to fit a region marked on the studio's ruler. */

import type { Model } from "@/lib/api";
import { type ComposerSettings, MAX_EXTEND_TOTAL_S } from "@/lib/session-store";

/** A span marked on the ruler, in seconds. */
export interface Span {
  start: number;
  end: number;
}

/** The region, and whether the next sound is made to fit it. */
export interface RegionFit {
  region: Span | null;
  on: boolean;
  onChange: (on: boolean) => void;
}

/** The shortest region worth filling. */
export const FIT_MIN_S = 0.5;

/** Whether a model can fit a length at all. Sound effects made on the server. */
export function fits(settings: ComposerSettings, model: Model | undefined): boolean {
  return model?.category === "sfx" && !model.browser_bytes && !settings.edit;
}

/** The longest region a model can fill. Music that can extend works in passes. */
export function longestFit(model: Model | undefined): number {
  return model?.category === "music" && model.supports.extend ? MAX_EXTEND_TOTAL_S : (model?.max_duration_s ?? 0);
}

export function canFit(settings: ComposerSettings, model: Model | undefined, region: Span | null): boolean {
  if (!region || !fits(settings, model)) return false;
  const length = region.end - region.start;
  return length >= FIT_MIN_S && length <= longestFit(model);
}

/** The length to ask for, or null when the next sound isn't made to fit. */
export function fitLength(settings: ComposerSettings, model: Model | undefined, fit: RegionFit | undefined): number | null {
  if (!fit?.on || !fit.region || !canFit(settings, model, fit.region)) return null;
  return Math.round((fit.region.end - fit.region.start) * 1000) / 1000;
}

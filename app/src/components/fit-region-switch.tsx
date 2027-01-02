import { useId } from "react";

import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { fmt } from "@/i18n/format";
import { useText } from "@/i18n/app";
import { createText } from "@/i18n/en/app/create";
import type { Model } from "@/lib/api";
import { canFit, FIT_MIN_S, fits, longestFit, type RegionFit, spanLength } from "@/lib/fit-region";
import { formatDuration } from "@/lib/format";
import type { ComposerSettings } from "@/lib/session-store";

/** "Fit to marked region", while one is marked and the model can. */
export function FitRegionSwitch({ fit, settings, model }: {
  fit: RegionFit;
  settings: ComposerSettings;
  model: Model | undefined;
}) {
  const t = useText(createText).music;
  const id = useId();
  const { region } = fit;
  if (!region || !fits(settings, model)) return null;
  const longest = longestFit(model);
  const length = spanLength(region);
  const possible = canFit(settings, model, region);
  return (
    <div className="flex items-center justify-between gap-3">
      <Label htmlFor={id} className="flex min-w-0 flex-col items-start gap-0.5">
        {t.fitRegion}
        <span className="text-muted-foreground text-xs font-normal tabular-nums">
          {length > longest
            ? fmt(t.fitLongest, { length: formatDuration(longest) })
            : length < FIT_MIN_S
              ? fmt(t.fitShortest, { seconds: FIT_MIN_S })
              : `${formatDuration(region.start)} – ${formatDuration(region.end)}`}
        </span>
      </Label>
      <Switch id={id} checked={possible && fit.on} disabled={!possible} onCheckedChange={fit.onChange} />
    </div>
  );
}

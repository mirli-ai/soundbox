/** Step 2 — will you sell what you make?
 *
 * Asked once here so it never has to be asked again per download. Roughly a
 * third of the catalog is non-commercial, and the difference between a model
 * you can ship and one you cannot is the single most consequential fact about
 * a pick — see `components/license-badge`. Answering "commercial" removes
 * those models from the recommendations entirely rather than ranking them
 * down: a wall is not a preference.
 *
 * Nothing is locked in by the answer. Every model stays installable from the
 * Models page, behind the same say-it-out-loud confirmation it has always
 * had. */

import { BriefcaseIcon, FlaskConicalIcon } from "@/lib/icons";

import { SelectCard } from "@/components/onboarding/select-card";
import type { Usage } from "@/lib/onboarding";
import { useText } from "@/i18n/app";
import { onboardingText } from "@/i18n/en/app/onboarding";

export function StepUsage({
  value,
  onChange,
}: {
  value: Usage;
  onChange: (next: Usage) => void;
}) {
  const t = useText(onboardingText).usage;
  return (
    <div className="space-y-4">
      <p className="text-muted-foreground text-sm leading-relaxed">
        {t.intro}
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <SelectCard
          selected={value === "personal"}
          onClick={() => onChange("personal")}
          icon={FlaskConicalIcon}
          label={t.personal}
          hint={t.personalHint}
        />
        <SelectCard
          selected={value === "commercial"}
          onClick={() => onChange("commercial")}
          icon={BriefcaseIcon}
          label={t.commercial}
          hint={t.commercialHint}
        />
      </div>
      <p className="text-muted-foreground text-xs">
        {t.note}
      </p>
    </div>
  );
}

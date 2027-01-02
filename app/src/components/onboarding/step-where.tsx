/** Step 0 — where should sounds be made?
 *
 * The fork between the two setups. "On this computer" is the full app: the
 * questions after this one pick models to download. "Elsewhere" is the simple
 * setup: nothing to download, renders go to a server you run, a hosted API
 * with your own key, or any other source a feature registered (see
 * lib/setup-options.ts). "On this computer" is preselected: GPU details come
 * only from nvidia-smi, so an Apple Silicon, AMD or Intel machine reports none
 * and that says nothing about whether it can run models. Each card says
 * "suggested" only on a positive sign; the choice stays the person's, and
 * Settings can switch it. */

import { CloudIcon, CpuIcon } from "@/lib/icons";

import { SelectCard } from "@/components/onboarding/select-card";
import type { HealthStatus, SetupMode } from "@/lib/api";
import { setupOptions } from "@/lib/setup-options";
import { appIntl, useText } from "@/i18n/app";
import { fmt } from "@/i18n/format";
import { onboardingText } from "@/i18n/en/app/onboarding";

/** Below this, the music and speech models people come for won't run well. */
const MIN_USEFUL_VRAM_MB = 6 * 1024;

/**
 * Mark "On this computer" as suggested when the server found an NVIDIA GPU with
 * enough memory, else suggest nothing. No GPU details is not a sign either
 * way: the server learns them only from nvidia-smi, so Apple, AMD and Intel
 * graphics report nothing (and a `device` of "cpu" means only "no nvidia-smi").
 */
export function suggestedSetup(health: HealthStatus | undefined): SetupMode | null {
  const vram = health?.vram_total_mb ?? null;
  return vram !== null && vram >= MIN_USEFUL_VRAM_MB ? "full" : null;
}

export function StepWhere({
  value,
  onChange,
  health,
}: {
  value: SetupMode;
  onChange: (next: SetupMode) => void;
  health: HealthStatus | undefined;
}) {
  const t = useText(onboardingText).where;
  const vramGb = health?.vram_total_mb ? Math.round(health.vram_total_mb / 1024) : null;
  const gpu = health?.gpu_name
    ? vramGb
      ? fmt(t.foundGpuWithMemory, { gpu: health.gpu_name, gb: vramGb })
      : fmt(t.foundGpu, { gpu: health.gpu_name })
    : "";
  const suggestion = suggestedSetup(health);
  const extra = setupOptions().map((o) => o.label);
  return (
    <div className="space-y-4">
      <p className="text-muted-foreground text-sm leading-relaxed">
        {t.intro}{" "}
        {gpu}
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <SelectCard
          selected={value === "full"}
          onClick={() => onChange("full")}
          icon={CpuIcon}
          label={suggestion === "full" ? t.hereSuggested : t.here}
          hint={t.hereHint}
        />
        <SelectCard
          selected={value === "simple"}
          onClick={() => onChange("simple")}
          icon={CloudIcon}
          label={suggestion === "simple" ? t.elsewhereSuggested : t.elsewhere}
          hint={
            extra.length
              ? fmt(t.elsewhereHintWith, {
                  option: new Intl.ListFormat(appIntl(), { type: "disjunction" }).format(extra),
                })
              : t.elsewhereHint
          }
        />
      </div>
      <p className="text-muted-foreground text-xs">{t.changeLater}</p>
    </div>
  );
}

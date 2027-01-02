/** Step 1 — what do you want to make?
 *
 * The only question in the wizard that has no sensible default, which is why
 * it is first and why Next stays disabled until it is answered: every later
 * step is a consequence of it. */

import { AudioLinesIcon, MicIcon, MusicIcon } from "@/lib/icons";

import { SelectCard } from "@/components/onboarding/select-card";
import { INTENTS, type Intent } from "@/lib/onboarding";
import { useText } from "@/i18n/app";
import { onboardingText } from "@/i18n/en/app/onboarding";

const ICON: Record<Intent, typeof AudioLinesIcon> = {
  sfx: AudioLinesIcon,
  music: MusicIcon,
  voice: MicIcon,
};

export function StepIntent({
  value,
  onChange,
}: {
  value: Intent[];
  onChange: (next: Intent[]) => void;
}) {
  const t = useText(onboardingText).intent;
  const toggle = (intent: Intent) =>
    onChange(
      value.includes(intent) ? value.filter((i) => i !== intent) : [...value, intent],
    );

  return (
    <div className="space-y-4">
      <p className="text-muted-foreground text-sm leading-relaxed">
        {t.intro}
      </p>
      <div className="grid gap-3 sm:grid-cols-3">
        {INTENTS.map((intent) => (
          <SelectCard
            key={intent}
            selected={value.includes(intent)}
            onClick={() => toggle(intent)}
            icon={ICON[intent]}
            label={t.labels[intent]}
            hint={t.hints[intent]}
          />
        ))}
      </div>
      <p className="text-muted-foreground text-xs">{t.many}</p>
    </div>
  );
}

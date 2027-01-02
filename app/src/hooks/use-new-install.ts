import { shouldOnboard } from "@/lib/onboarding";
import { useCapabilities, useModels, useSettings } from "@/lib/queries";
import { firstVisit } from "@/tours/store";

/**
 * Whether this is a Mirli nobody has used yet: the same test that opens the
 * setup window, or a first visit where there is no setup (a hosted Mirli).
 * Undefined until the server has answered, so nothing acts on a guess. It
 * turns false as soon as setup is finished or skipped.
 */
export function useNewInstall(): boolean | undefined {
  const can = useCapabilities().data;
  const settings = useSettings().data;
  const models = useModels().data;
  if (!can) return undefined;
  if (!can.setup_wizard) return firstVisit;
  if (!settings || !models) return undefined;
  return shouldOnboard(settings, models);
}

/**
 * The quality label on a sound's row, with Repair beside it when the fault is
 * one the server can mend: clipped peaks, or more clicks than a sharp attack
 * explains. The repaired sound is saved next to this one.
 */

import { toast } from "sonner";

import { useText } from "@/i18n/app";
import { soundText } from "@/i18n/en/app/sound";
import { fmt } from "@/i18n/format";
import { QualityBadge } from "@/components/quality-badge";
import { Button } from "@/components/ui/button";
import type { Sound, SoundQa } from "@/lib/api";
import { useDock } from "@/lib/dock";
import { useCan, useEditSound } from "@/lib/queries";
import { cn } from "@/lib/utils";

/** The check counts a click going in and coming out, so this is two of them
 *  and an attack to spare. */
const CLICKS_ALLOWED = 4;

const isClipped = (qa: SoundQa): boolean => qa.reasons.some((r) => /^(line \d+: )?clipped/.test(r));
const isClicky = (qa: SoundQa): boolean => qa.clicks > CLICKS_ALLOWED;

export function QualityRepair({ sound, className }: { sound: Sound; className?: string }) {
  const { actions, quality: t } = useText(soundText);
  const can = useCan();
  const edit = useEditSound();
  const openDock = useDock((s) => s.open);
  const { qa } = sound;
  if (!qa) return null;
  const clicky = qa.verdict !== "fail" && isClicky(qa);
  const repairable = !can.browser_only && (isClipped(qa) || isClicky(qa));
  if (qa.verdict !== "fail" && !repairable) return null;

  const repair = () =>
    edit.mutate(
      { id: sound.id, req: { op: "repair" } },
      {
        onSuccess: (made) =>
          toast.success(fmt(t.saved, { name: made.name }), {
            description: made.qa?.reasons.length ? made.qa.reasons.join("; ") : undefined,
            action: { label: actions.open, onClick: () => openDock({ kind: "sound", id: made.id }, { seed: made }) },
          }),
      },
    );

  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1.5 text-xs", className)}>
      {clicky ? (
        <span className="text-warn inline-flex items-center gap-1" title={qa.reasons.join("; ")}>
          <span className="sb-led size-1.5" aria-hidden="true" />
          {t.clicks}
        </span>
      ) : (
        <QualityBadge qa={qa} />
      )}
      {repairable && (
        <Button
          variant="link"
          size="xs"
          className="h-auto px-0"
          disabled={edit.isPending}
          onClick={repair}
          aria-label={fmt(t.repairSound, { name: sound.name })}
        >
          {t.repair}
        </Button>
      )}
    </span>
  );
}

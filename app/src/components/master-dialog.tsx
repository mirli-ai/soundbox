/**
 * Mastering a sound, and exporting a studio mix with or without a master.
 * Both ask the same two things: a character and a loudness level.
 */

import { useState } from "react";
import { Link } from "react-router-dom";

import { useText } from "@/i18n/app";
import { exportText } from "@/i18n/en/app/export";
import { sharedText } from "@/i18n/en/app/shared";
import { MasterCompare } from "@/components/master-compare";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { MasterSettings, Sound } from "@/lib/api";
import { Loader2Icon } from "@/lib/icons";
import { forgetMasterRun, useMasterRuns } from "@/lib/master-jobs";
import { MASTER_CHARACTERS, MASTER_LOUDNESS } from "@/lib/mastering";
import { useMasterSound, useSound } from "@/lib/queries";
import { cn } from "@/lib/utils";

const DEFAULTS: MasterSettings = { character: "balanced", loudness: "medium" };

function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
  disabled,
}: {
  label: string;
  options: { id: T; label: string; hint?: string }[];
  value: T;
  onChange: (id: T) => void;
  disabled?: boolean;
}) {
  return (
    <div className="space-y-1.5" role="group" aria-label={label}>
      <p className="text-xs font-medium">{label}</p>
      <div className="flex gap-2">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            aria-pressed={value === o.id}
            disabled={disabled}
            onClick={() => onChange(o.id)}
            className={cn(
              "border-border focus-visible:ring-ring/50 min-w-0 flex-1 rounded-lg border px-2.5 py-2 text-left outline-none transition-colors focus-visible:ring-3 disabled:opacity-50",
              value === o.id ? "border-primary/60 bg-primary/10" : "hover:bg-accent",
            )}
          >
            <span className="block text-sm">{o.label}</span>
            {o.hint && <span className="text-muted-foreground readout block text-[11px]">{o.hint}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}

const loudnessOptions = () =>
  MASTER_LOUDNESS.map((l) => ({
    id: l.id,
    label: l.label,
    hint: `−${Math.abs(l.target_lufs)} LUFS`,
  }));

export function MasterDialog({
  sound,
  open,
  onOpenChange,
}: {
  sound: Sound;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useText(exportText).master;
  const shared = useText(sharedText);
  // Kept outside the dialog, so reopening it mid-job shows the job.
  const run = useMasterRuns((s) => s.runs[sound.id]);
  const [settings, setSettings] = useState(run?.settings ?? DEFAULTS);
  const start = useMasterSound();
  const { data: master } = useSound(run?.masterId ?? null);
  const busy = start.isPending || run?.masterId === null;

  /** Another choice is another master, so the last one leaves the dialog. */
  const change = (patch: Partial<MasterSettings>) => {
    setSettings((s) => ({ ...s, ...patch }));
    forgetMasterRun(sound.id);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t.master}</DialogTitle>
          <DialogDescription className="truncate">{sound.name}</DialogDescription>
        </DialogHeader>
        <Choice
          label={t.character}
          options={MASTER_CHARACTERS}
          value={settings.character}
          onChange={(character) => change({ character })}
          disabled={busy}
        />
        <Choice
          label={t.loudness}
          options={loudnessOptions()}
          value={settings.loudness}
          onChange={(loudness) => change({ loudness })}
          disabled={busy}
        />
        {master && <MasterCompare sound={master} className="border-border border-t pt-4" />}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {busy || master ? shared.close : shared.cancel}
          </Button>
          {master ? (
            <Button asChild>
              <Link to={`/sounds/${master.id}`} onClick={() => onOpenChange(false)}>
                {t.open}
              </Link>
            </Button>
          ) : (
            <Button
              disabled={busy}
              onClick={() => start.mutate({ id: sound.id, settings })}
            >
              {busy && <Loader2Icon className="animate-spin" />}
              {busy ? t.mastering : t.master}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function StoryExportDialog({
  open,
  onOpenChange,
  onExport,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Null exports the mix as it is. */
  onExport: (mastering: MasterSettings | null) => void;
}) {
  const t = useText(exportText).master;
  const shared = useText(sharedText);
  const [character, setCharacter] = useState<MasterSettings["character"] | "none">("none");
  const [loudness, setLoudness] = useState(DEFAULTS.loudness);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>{t.export}</DialogTitle>
        </DialogHeader>
        <Choice
          label={t.master}
          options={[{ id: "none" as const, label: t.off }, ...MASTER_CHARACTERS]}
          value={character}
          onChange={setCharacter}
        />
        {character !== "none" && (
          <Choice label={t.loudness} options={loudnessOptions()} value={loudness} onChange={setLoudness} />
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {shared.cancel}
          </Button>
          <Button
            autoFocus
            onClick={() => {
              onOpenChange(false);
              onExport(character === "none" ? null : { character, loudness });
            }}
          >
            {t.export}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

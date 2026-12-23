/**
 * Mastering a sound, and exporting a studio mix with or without a master.
 * Both ask the same two things: a character and a loudness level.
 */

import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { toast } from "sonner";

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
import { useJobStream } from "@/hooks/use-job-stream";
import type { MasterSettings, Sound } from "@/lib/api";
import { Loader2Icon } from "@/lib/icons";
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

const LOUDNESS_OPTIONS = MASTER_LOUDNESS.map((l) => ({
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
  const [settings, setSettings] = useState(DEFAULTS);
  const [jobId, setJobId] = useState<string | null>(null);
  const [masterId, setMasterId] = useState<string | null>(null);
  const start = useMasterSound();
  const { job, active, error } = useJobStream(jobId);
  const { data: master } = useSound(masterId);
  const qc = useQueryClient();
  const busy = start.isPending || (active && !error);

  useEffect(() => {
    if (!job || job.id !== jobId) return;
    if (job.status === "done") {
      setMasterId(job.result?.sounds?.[0] ?? null);
      setJobId(null);
      void qc.invalidateQueries({ queryKey: ["sounds"] });
    } else if (job.status === "error" || job.status === "cancelled") {
      setJobId(null);
      if (job.status === "error") toast.error(job.error || "Mastering failed");
    }
  }, [job, jobId, qc]);

  /** Another choice is another master, so the last one leaves the dialog. */
  const change = (patch: Partial<MasterSettings>) => {
    setSettings((s) => ({ ...s, ...patch }));
    setMasterId(null);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Master</DialogTitle>
          <DialogDescription className="truncate">{sound.name}</DialogDescription>
        </DialogHeader>
        <Choice
          label="Character"
          options={MASTER_CHARACTERS}
          value={settings.character}
          onChange={(character) => change({ character })}
          disabled={busy}
        />
        <Choice
          label="Loudness"
          options={LOUDNESS_OPTIONS}
          value={settings.loudness}
          onChange={(loudness) => change({ loudness })}
          disabled={busy}
        />
        {master && <MasterCompare sound={master} className="border-border border-t pt-4" />}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {master ? "Close" : "Cancel"}
          </Button>
          {master ? (
            <Button asChild>
              <Link to={`/sounds/${master.id}`} onClick={() => onOpenChange(false)}>
                Open master
              </Link>
            </Button>
          ) : (
            <Button
              disabled={busy}
              onClick={() =>
                start.mutate({ id: sound.id, settings }, { onSuccess: ({ job_id }) => setJobId(job_id) })
              }
            >
              {busy && <Loader2Icon className="animate-spin" />}
              {busy ? "Mastering" : "Master"}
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
  const [character, setCharacter] = useState<MasterSettings["character"] | "none">("none");
  const [loudness, setLoudness] = useState(DEFAULTS.loudness);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>Export</DialogTitle>
        </DialogHeader>
        <Choice
          label="Master"
          options={[{ id: "none" as const, label: "Off" }, ...MASTER_CHARACTERS]}
          value={character}
          onChange={setCharacter}
        />
        {character !== "none" && (
          <Choice label="Loudness" options={LOUDNESS_OPTIONS} value={loudness} onChange={setLoudness} />
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            autoFocus
            onClick={() => {
              onOpenChange(false);
              onExport(character === "none" ? null : { character, loudness });
            }}
          >
            Export
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

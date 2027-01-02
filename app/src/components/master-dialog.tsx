/**
 * Mastering a sound, and exporting a studio mix with or without a master.
 * Both ask the same two things: a character and a loudness level.
 */

import { useEffect, useState } from "react";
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
import { formatDuration } from "@/lib/format";
import { Loader2Icon } from "@/lib/icons";
import { forgetMasterRun, useMasterRuns } from "@/lib/master-jobs";
import { MASTER_CHARACTERS, MASTER_LOUDNESS } from "@/lib/mastering";
import { useMasterSound, useSound } from "@/lib/queries";
import { useExportPresets, type ExportFormat } from "@/lib/sound-export";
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
  options: { id: T; label: string; hint?: string; disabled?: boolean }[];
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
            disabled={disabled || o.disabled}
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

export type ExportKind = "audio" | "video" | "region" | "stems";

const FILES: { id: ExportFormat; label: string }[] = [
  { id: "wav", label: "WAV" },
  { id: "mp3", label: "MP3" },
  { id: "ogg", label: "OGG" },
];

export function StoryExportDialog({
  open,
  onOpenChange,
  video = false,
  audio = true,
  region = null,
  originalSound = null,
  onExport,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The story has a video, so the picture can be exported too. */
  video?: boolean;
  /** Something on the timeline makes a sound. */
  audio?: boolean;
  /** The span marked on the ruler, offered as a part of the video. */
  region?: { start: number; end: number } | null;
  /** The video's own sound is not on the timeline: still coming, or this
   *  browser can't read it. */
  originalSound?: "reading" | "missing" | null;
  /** Null mastering exports the mix as it is. */
  onExport: (mastering: MasterSettings | null, what: ExportKind, file: ExportFormat) => void;
}) {
  const t = useText(exportText).master;
  const shared = useText(sharedText);
  const [what, setWhat] = useState<ExportKind>("video");
  const formats = [
    ...(video
      ? [
          { id: "video" as const, label: t.video },
          ...(region
            ? [
                {
                  id: "region" as const,
                  label: t.region,
                  hint: `${formatDuration(region.start)}–${formatDuration(region.end)}`,
                },
              ]
            : []),
        ]
      : []),
    ...(audio
      ? [
          { id: "audio" as const, label: t.audio },
          { id: "stems" as const, label: t.stems },
        ]
      : []),
  ];
  const [file, setFile] = useState<ExportFormat>("wav");
  const { data: presets, refetch } = useExportPresets();
  // ffmpeg may have been installed since this was last open.
  useEffect(() => {
    if (open) void refetch();
  }, [open, refetch]);
  // Whether this computer can write a format is on the presets that use it.
  const files = FILES.map((f) => {
    const missing = Boolean(presets?.find((p) => p.format === f.id)?.problem);
    return { ...f, disabled: missing, hint: missing ? t.needsFfmpeg : undefined };
  });
  const fileFormat = files.find((f) => f.id === file && !f.disabled)?.id ?? "wav";
  // The answer from last time may not be on offer any more.
  const chosen = formats.find((f) => f.id === what)?.id ?? formats[0]?.id ?? "audio";
  const [character, setCharacter] = useState<MasterSettings["character"] | "none">("none");
  const [loudness, setLoudness] = useState(DEFAULTS.loudness);
  const without = video && chosen !== "audio" ? originalSound : null;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>{t.export}</DialogTitle>
        </DialogHeader>
        {formats.length > 1 && (
          <Choice label={t.format} options={formats} value={chosen} onChange={setWhat} />
        )}
        {chosen === "audio" && <Choice label={t.file} options={files} value={fileFormat} onChange={setFile} />}
        {chosen !== "stems" && (
          <Choice
            label={t.master}
            options={[{ id: "none" as const, label: t.off }, ...MASTER_CHARACTERS]}
            value={character}
            onChange={setCharacter}
          />
        )}
        {chosen !== "stems" && character !== "none" && (
          <Choice label={t.loudness} options={loudnessOptions()} value={loudness} onChange={setLoudness} />
        )}
        {without && (
          <p role="status" className="text-muted-foreground flex items-center gap-1.5 text-xs">
            {without === "reading" ? (
              <>
                <Loader2Icon className="size-3 animate-spin" aria-hidden="true" />
                {t.readingSound}
              </>
            ) : (
              t.withoutOriginal
            )}
          </p>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {shared.cancel}
          </Button>
          <Button
            autoFocus
            disabled={without === "reading"}
            onClick={() => {
              onOpenChange(false);
              onExport(character === "none" || chosen === "stems" ? null : { character, loudness }, chosen, fileFormat);
            }}
          >
            {t.export}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Make variants of a sound: how many, and how far each may move. */

import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Slider } from "@/components/ui/slider";
import { count, useText } from "@/i18n/app";
import { libraryText } from "@/i18n/en/app/library";
import { fmt } from "@/i18n/format";
import { errorMessage, type Sound } from "@/lib/api";
import { DicesIcon, Loader2Icon } from "@/lib/icons";
import { useMakeVariants, type VariantRequest } from "@/lib/variation-sets";

/** A labelled slider with its value beside the label. */
export function AmountSlider({
  label,
  text,
  value,
  min = 0,
  max,
  step,
  onChange,
  onCommit,
}: {
  label: string;
  /** The value as shown, with its unit. */
  text: string;
  value: number;
  min?: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  onCommit?: (value: number) => void;
}) {
  return (
    <div className="grid gap-2">
      <div className="flex justify-between gap-3 text-sm">
        <span>{label}</span>
        <span className="readout text-muted-foreground">{text}</span>
      </div>
      <Slider
        aria-label={label}
        aria-valuetext={text}
        min={min}
        max={max}
        step={step}
        value={[value]}
        onValueChange={(v) => onChange(v[0]!)}
        onValueCommit={onCommit && ((v) => onCommit(v[0]!))}
      />
    </div>
  );
}

export function VariantsDialog({ sound, onClose }: { sound: Sound; onClose: () => void }) {
  const t = useText(libraryText).sets;
  const navigate = useNavigate();
  const make = useMakeVariants();
  const [req, setReq] = useState<VariantRequest>({ count: 4, pitch_semitones: 1, volume_db: 2, tone_db: 3 });
  const set = (patch: Partial<VariantRequest>) => setReq((r) => ({ ...r, ...patch }));
  const still = req.pitch_semitones === 0 && req.volume_db === 0 && req.tone_db === 0;

  const run = () =>
    make.mutate(
      { soundId: sound.id, req },
      {
        onSuccess: (made) => {
          onClose();
          navigate(`/library/sets/${made.set.id}`);
        },
      },
    );

  return (
    <Dialog open onOpenChange={(open) => !open && !make.isPending && onClose()}>
      <DialogContent className="grid-cols-[minmax(0,1fr)] sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{t.makeVariants}</DialogTitle>
          <DialogDescription className="truncate pr-6">{sound.name}</DialogDescription>
        </DialogHeader>
        <AmountSlider label={t.variants} text={String(req.count)} value={req.count} min={1} max={16} step={1} onChange={(v) => set({ count: v })} />
        <AmountSlider label={t.pitch} text={fmt(t.semitones, { amount: req.pitch_semitones })} value={req.pitch_semitones} max={6} step={0.5} onChange={(v) => set({ pitch_semitones: v })} />
        <AmountSlider label={t.volume} text={fmt(t.decibels, { amount: req.volume_db })} value={req.volume_db} max={12} step={0.5} onChange={(v) => set({ volume_db: v })} />
        <AmountSlider label={t.tone} text={fmt(t.decibels, { amount: req.tone_db })} value={req.tone_db} max={12} step={0.5} onChange={(v) => set({ tone_db: v })} />
        {make.isError && (
          <p role="alert" className="text-destructive break-words">
            {errorMessage(make.error)}
          </p>
        )}
        <DialogFooter>
          <Button disabled={still || make.isPending} onClick={run}>
            {make.isPending ? <Loader2Icon className="animate-spin" /> : <DicesIcon />}
            {count(t.makeCount, req.count)}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

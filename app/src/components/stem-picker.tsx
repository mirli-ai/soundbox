/**
 * Choosing which stems come out of a split.
 *
 * Splitting is a destructive-feeling action with a slow middle: a minute of
 * separation, then four new sounds whether or not you wanted four. Both
 * surfaces that can start one — the Library card and the studio timeline —
 * ask the same two questions here rather than each growing their own form,
 * because the answers mean the same thing in both places and the second one
 * is easy to get wrong: what happens to the stems you did *not* pick.
 *
 * The names offered are the usual four (`COMMON_STEM_NAMES`). What a
 * separator actually writes is up to its loader family, so a selection is
 * matched loosely on the server and anything it cannot find is reported
 * rather than silently dropped — see `server/src/stems.ts`.
 */

import { useEffect, useState } from "react";
import { CheckIcon, Loader2Icon } from "@/lib/icons";

import { useText } from "@/i18n/app";
import { exportText } from "@/i18n/en/app/export";
import { sharedText } from "@/i18n/en/app/shared";
import { fmt } from "@/i18n/format";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { InstrumentBadge } from "@/components/instrument-badge";
import { LoadingVerb } from "@/components/loading-verb";
import { COMMON_STEM_NAMES, type StemSelection } from "@/lib/api";
import { stemName } from "@/lib/stems";
import { cn } from "@/lib/utils";

export function StemPickerDialog({
  open,
  onOpenChange,
  title,
  description,
  stems = COMMON_STEM_NAMES,
  allowStereo = false,
  confirmLabel,
  busy = false,
  onConfirm,
  secondaryLabel,
  onSecondary,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  /** What the kept stems become on this surface — new library sounds, new
   *  lanes — which is the part that differs between callers. */
  description: string;
  stems?: string[];
  confirmLabel?: string;
  busy?: boolean;
  allowStereo?: boolean;
  onConfirm: (selection: StemSelection, stereo?: boolean) => void;
  /** A second way to finish with the same answers, for a surface with two
   *  destinations: the sound page splits into the library, or splits and
   *  lays the stems out in the studio. Shown only when both are given. */
  secondaryLabel?: string;
  onSecondary?: (selection: StemSelection) => void;
}) {
  const t = useText(exportText).stems;
  const shared = useText(sharedText);
  const [research, setResearch] = useState(false);
  const [rights, setRights] = useState(false);
  const stereo = allowStereo && !research;
  const [picked, setPicked] = useState<string[]>(stems);
  const [rest, setRest] = useState<"discard" | "merge">("discard");

  // Back to everything each time it opens: a picker that remembers last
  // time's choice would silently throw away three stems on the next split.
  useEffect(() => {
    if (open) {
      setResearch(false);
      setRights(false);
      setPicked(stems);
      setRest("discard");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={(o) => !busy && onOpenChange(o)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title ?? t.title}</DialogTitle>
          <DialogDescription>{stereo
            ? t.stereoAbout
            : description}</DialogDescription>
        </DialogHeader>

        {allowStereo && (
          <div className="flex flex-wrap gap-2">
            <Button variant={stereo ? "default" : "outline"} aria-pressed={stereo} disabled={busy} onClick={() => setResearch(false)}>{t.centerAndSides}</Button>
            <Button variant={research ? "default" : "outline"} aria-pressed={research} disabled={busy} onClick={() => setResearch(true)}>{t.researchOnly}</Button>
          </div>
        )}
        {stereo ? (
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" className="mt-0.5 size-4 shrink-0" checked={rights} disabled={busy} onChange={e => setRights(e.target.checked)} />
            {t.permission}
          </label>
        ) : <StemChoice
          stems={stems}
          picked={picked}
          onPicked={setPicked}
          rest={rest}
          onRest={setRest}
        />}

        <DialogFooter>
          <Button variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>
            {shared.cancel}
          </Button>
          {secondaryLabel && onSecondary && (
            <Button
              variant="outline"
              disabled={busy || picked.length === 0}
              onClick={() => onSecondary(toSelection(picked, rest, stems))}
            >
              {secondaryLabel}
            </Button>
          )}
          <Button
            disabled={busy || (stereo ? !rights : picked.length === 0)}
            onClick={() => onConfirm(toSelection(picked, rest, stems), stereo)}
          >
            {busy && <Loader2Icon className="animate-spin" />}
            {busy ? <LoadingVerb /> : (confirmLabel ?? t.split)}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Taking a sound to the Studio: whole on one track, or split first with a
 * lane per stem. One button on the Library row instead of "Split stems" and
 * "Open in Studio" side by side, because both answer "where do I work on
 * this", and the split-then-open path was otherwise buried in the ··· menu.
 *
 * Whole is the default, so Enter (or the Open button) does what the old
 * one-click button did. Without a separator model the stems option stays
 * visible and says what is missing, rather than disappearing.
 */
export function OpenInStudioDialog({
  open,
  onOpenChange,
  soundName,
  canSplit,
  busy = false,
  onOpen,
  onGetModel,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  soundName: string;
  /** False when no separator model is installed. */
  canSplit: boolean;
  busy?: boolean;
  /** `null` opens it whole; a selection splits first. */
  onOpen: (selection: StemSelection | null) => void;
  /** Where to send someone who picked stems without a separator model. */
  onGetModel: () => void;
}) {
  const t = useText(exportText).stems;
  const shared = useText(sharedText);
  const stems = COMMON_STEM_NAMES;
  const [mode, setMode] = useState<"whole" | "stems">("whole");
  const [picked, setPicked] = useState<string[]>(stems);
  const [rest, setRest] = useState<"discard" | "merge">("discard");

  useEffect(() => {
    if (open) {
      setMode("whole");
      setPicked(stems);
      setRest("discard");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const blocked = mode === "stems" && (!canSplit || picked.length === 0);
  const confirm = () => {
    if (busy || blocked) return;
    onOpen(mode === "whole" ? null : toSelection(picked, rest, stems));
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !busy && onOpenChange(o)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t.openInStudio}</DialogTitle>
          <DialogDescription>{fmt(t.opensOn, { name: soundName })}</DialogDescription>
        </DialogHeader>

        <div className="flex gap-2">
          <RestOption
            on={mode === "whole"}
            onClick={() => setMode("whole")}
            label={t.whole}
            hint={t.wholeHint}
          />
          <RestOption
            on={mode === "stems"}
            onClick={() => setMode("stems")}
            label={t.title}
            hint={t.splitHint}
          />
        </div>

        {mode === "stems" &&
          (canSplit ? (
            <StemChoice stems={stems} picked={picked} onPicked={setPicked} rest={rest} onRest={setRest} />
          ) : (
            <div className="text-muted-foreground flex items-center justify-between gap-3 text-sm">
              <span>{t.needsModel}</span>
              <Button size="sm" variant="outline" onClick={onGetModel}>
                {t.openModels}
              </Button>
            </div>
          ))}

        <DialogFooter>
          <Button variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>
            {shared.cancel}
          </Button>
          <Button autoFocus disabled={busy || blocked} onClick={confirm}>
            {busy && <Loader2Icon className="animate-spin" />}
            {busy ? <LoadingVerb /> : mode === "whole" ? t.open : t.splitAndOpen}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * A selection, as the API wants it.
 *
 * Everything picked is sent as "no choice at all" rather than as a list of
 * four names: a separator whose stems are called something else should still
 * hand back all of them, not nothing.
 */
export function toSelection(
  picked: string[],
  rest: "discard" | "merge",
  stems: string[] = COMMON_STEM_NAMES,
): StemSelection {
  return { keep: picked.length === stems.length ? [] : picked, rest };
}

/**
 * The two questions themselves, without the dialog around them.
 *
 * Shared so the composer can ask them inline — "split what this renders" is
 * the same choice as "split this clip", and a second set of chips that drifted
 * from these would be two vocabularies for one feature.
 */
export function StemChoice({
  stems = COMMON_STEM_NAMES,
  picked,
  onPicked,
  rest,
  onRest,
  className,
}: {
  stems?: string[];
  picked: string[];
  onPicked: (picked: string[]) => void;
  rest: "discard" | "merge";
  onRest: (rest: "discard" | "merge") => void;
  className?: string;
}) {
  const t = useText(exportText).stems;
  const all = picked.length === stems.length;
  const toggle = (name: string): void =>
    onPicked(picked.includes(name) ? picked.filter((n) => n !== name) : [...picked, name]);

  return (
    <div className={cn("space-y-3", className)}>
      <div className="grid grid-cols-2 gap-2">
        {stems.map((name) => {
          const on = picked.includes(name);
          return (
            <button
              key={name}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(name)}
              className={cn(
                "border-border flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-sm capitalize transition-colors",
                on ? "border-primary/60 bg-primary/10" : "hover:bg-accent",
              )}
            >
              <InstrumentBadge stemName={name} className="size-6 rounded" iconClassName="size-3.5" />
              <span className="flex-1 truncate">{stemName(name)}</span>
              {on && <CheckIcon className="text-primary size-3.5 shrink-0" />}
            </button>
          );
        })}
      </div>

      {/* Only a question when something was left behind. With everything
          picked there is no "rest" to have an opinion about. */}
      {!all && (
        <div className="space-y-1.5">
          <p className="text-xs font-medium">{t.notPicked}</p>
          <div className="flex gap-2">
            <RestOption
              on={rest === "discard"}
              onClick={() => onRest("discard")}
              label={t.scrap}
              hint={t.scrapHint}
            />
            <RestOption
              on={rest === "merge"}
              onClick={() => onRest("merge")}
              label={t.keepAsOne}
              hint={t.keepAsOneHint}
            />
          </div>
        </div>
      )}
    </div>
  );
}

function RestOption({
  on,
  onClick,
  label,
  hint,
}: {
  on: boolean;
  onClick: () => void;
  label: string;
  hint: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        "border-border flex-1 rounded-lg border px-2.5 py-2 text-left transition-colors",
        on ? "border-primary/60 bg-primary/10" : "hover:bg-accent",
      )}
    >
      <span className="block text-sm">{label}</span>
      <span className="text-muted-foreground block text-[11px] leading-snug">{hint}</span>
    </button>
  );
}

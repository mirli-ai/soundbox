/**
 * The one row that stands for a render that hasn't finished yet.
 *
 * Every surface that both lists sounds and can start one needs the same
 * thing: the sound you just asked for, sitting in the list it is about to
 * join, saying what stage it is at. The Music studio grew this first; the SFX
 * and Text to Speech pages need it for the same reason, and three hand-rolled
 * copies of a spinner-plus-phase row is how three pages end up disagreeing
 * about what "queued" looks like.
 *
 * `job` is the live stream for this row's job, or null. Null is not an error
 * state — a submission that has not been picked up yet, or one queued behind
 * another, has no stream of its own to read — so the row falls back to
 * "Queued" and a zero-width bar rather than showing nothing.
 */

import { LoaderCircleIcon } from "@/lib/icons";

import { getText, useText, wordsIntl } from "@/i18n/app";
import { libraryText } from "@/i18n/en/app/library";
import { sharedText } from "@/i18n/en/app/shared";
import { fmt, type Plural } from "@/i18n/format";
import { Button } from "@/components/ui/button";
import { LoadingVerb } from "@/components/loading-verb";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { formatDuration } from "@/lib/format";
import { isBusyPhase } from "@/lib/loading-verbs";
import type { Job } from "@/lib/api";

/** `Job.phase`, in the words a person would use. Shared so the Generate
 *  thread, the Music studio and the category lists all name a stage the same
 *  way. Unknown phases fall through to the raw value rather than to a blank. */
export const PHASE_LABEL: Record<string, string> = {
  get queued() {
    return getText(libraryText).pending.queued;
  },
  get loading() {
    return getText(libraryText).pending.loading;
  },
  get generating() {
    return getText(libraryText).pending.generating;
  },
  get encoding() {
    return getText(libraryText).pending.encoding;
  },
  get done() {
    return getText(libraryText).pending.done;
  },
};

export function ordinal(n: number): string {
  const forms = getText(libraryText).pending.ordinal;
  const form = new Intl.PluralRules(wordsIntl(), { type: "ordinal" }).select(n) as keyof Plural;
  return fmt(forms[form] ?? forms.other, { count: n });
}

export function PendingSoundRow({
  label,
  sublabel,
  job,
  onCancel,
  className,
}: {
  /** What was asked for — the prompt, or the script for a read. */
  label: string;
  /** Model name, usually. Omitted rather than guessed when unknown. */
  sublabel?: string;
  job?: Job | null;
  onCancel?: () => void;
  className?: string;
}) {
  const t = useText(libraryText).pending;
  const shared = useText(sharedText);
  const phase = job ? (PHASE_LABEL[job.phase] ?? job.phase) : t.queued;
  const percent = Math.round((job?.progress ?? 0) * 100);
  const cycling = isBusyPhase(job?.phase);
  return (
    <div
      className={cn(
        "border-border/60 bg-muted/40 animate-in fade-in-0 rounded-xl border px-3 py-2.5 duration-300",
        className,
      )}
      aria-busy="true"
    >
      <div className="flex items-center gap-3">
        <LoaderCircleIcon
          className="text-muted-foreground size-4 shrink-0 animate-spin"
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm">{label}</p>
          {sublabel && (
            <p className="text-muted-foreground truncate text-xs">{sublabel}</p>
          )}
        </div>
        <span className="text-muted-foreground shrink-0 text-xs tabular-nums">
          {job && job.progress > 0 ? (
            <>
              {/* A phone keeps the room for the sound's name. */}
              <span className="max-medium:hidden">{cycling ? <LoadingVerb /> : phase} · </span>
              {percent}%
            </>
          ) : cycling ? (
            <LoadingVerb />
          ) : (
            phase
          )}
        </span>
        {onCancel && (
          <Button
            variant="ghost"
            size="sm"
            className="text-muted-foreground -mr-1 shrink-0"
            onClick={onCancel}
          >
            {shared.cancel}
          </Button>
        )}
      </div>
      <Progress value={percent} aria-label={label} className="mt-2 h-1" />
      {job?.status === "queued" && job.queue_position != null && (
        <p className="text-muted-foreground mt-1.5 text-xs">
          {job.eta_s != null
            ? fmt(t.inQueueWait, { position: ordinal(job.queue_position), time: formatDuration(job.eta_s) })
            : fmt(t.inQueue, { position: ordinal(job.queue_position) })}
        </p>
      )}
    </div>
  );
}

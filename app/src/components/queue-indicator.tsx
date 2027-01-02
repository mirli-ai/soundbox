/**
 * What is generating, what is waiting, and how to take something out.
 *
 * The queue has always been real — `JobManager` serialises one worker, numbers
 * every waiting job and can cancel one that has not started — but nothing in
 * the app ever showed it. You could stack renders from the chat composer and
 * then have no way to see them, no way to know which was third, and no way to
 * drop the one you queued by mistake short of cancelling whatever happened to
 * be playing through `cancelCurrent`.
 *
 * It lives in the header rather than beside any one composer because a job
 * queued in the Music Builder is still running while you are reading the
 * Models page, and because an MCP agent's generations land in the same queue
 * as yours. One place, visible from everywhere, or it is not a queue — it is a
 * property of whichever screen you happened to submit from.
 *
 * Hidden entirely when nothing is in flight. A permanent "0 queued" chip is
 * furniture.
 */

import { useState } from "react";
import { Link } from "react-router-dom";

import { Loader2Icon, XIcon } from "@/lib/icons";

import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useCancelJob, useJobs } from "@/lib/queries";
import { cn } from "@/lib/utils";
import type { Job } from "@/lib/api";
import { count, getText, useText } from "@/i18n/app";
import { fmt } from "@/i18n/format";
import { shellText } from "@/i18n/en/app/shell";

/** Kinds that run on the generation worker — the ones that queue behind each
 *  other. A model download is not one: it does not compete for the worker, and
 *  listing it here would put "downloading Chatterbox" in a render queue. */
export const GENERATION_KINDS = new Set(["generate", "speak", "convert", "separate", "design", "clean", "batch", "dub"]);

/** A readable name for a job with nothing quotable in its request. */
function kindLabel(kind: string): string {
  const kinds: Record<string, string> = getText(shellText).queue.kinds;
  return kinds[kind] ?? kind;
}

function isActive(job: Job): boolean {
  return job.status === "queued" || job.status === "running";
}

/**
 * The prompt, or the closest thing this kind of job has to one.
 *
 * A row that just says "speak" tells you nothing about which of three waiting
 * reads it is, so each kind gets its own answer: a generation has a `prompt`,
 * a read has `lines` (first line's text, since that is what you would
 * recognise it by), and everything else falls back to whatever name it was
 * given.
 */
export function describeJob(job: Job): string {
  const req = job.request as Record<string, unknown>;
  const direct = req.prompt ?? req.name ?? (job.kind === "design" ? req.description : undefined);
  if (typeof direct === "string" && direct.trim()) return direct.trim();

  const lines = req.lines;
  if (Array.isArray(lines)) {
    const first = lines.find(
      (l): l is { text: string } =>
        typeof (l as { text?: unknown })?.text === "string" &&
        (l as { text: string }).text.trim().length > 0,
    );
    if (first) return first.text.trim();
  }
  return kindLabel(job.kind);
}

function QueueRow({ job, onLeave }: { job: Job; onLeave: () => void }) {
  const cancel = useCancelJob();
  const t = useText(shellText).queue;
  const running = job.status === "running";
  return (
    <li className="flex items-start gap-2 px-3 py-2">
      <span className="mt-0.5 shrink-0">
        {running ? (
          <Loader2Icon className="text-primary size-3.5 animate-spin" aria-hidden="true" />
        ) : (
          <span className="text-muted-foreground font-(family-name:--font-log) text-[11px] tabular-nums">
            {job.queue_position ?? ""}
          </span>
        )}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs" title={describeJob(job)}>
          {job.kind === "batch" ? (
            <Link to={`/library/batch?job=${job.id}`} className="hover:underline" onClick={onLeave}>
              {describeJob(job)}
            </Link>
          ) : (
            describeJob(job)
          )}
        </p>
        <p className="text-muted-foreground text-[11px]">
          {running
            ? `${Math.round((job.progress ?? 0) * 100)}%${job.message ? ` · ${job.message}` : ""}`
            : job.eta_s != null
              ? fmt(t.waitingEta, { seconds: Math.round(job.eta_s) })
              : t.waiting}
        </p>
      </div>
      <Button
        variant="ghost"
        size="icon-sm"
        className="size-6 shrink-0"
        disabled={cancel.isPending}
        // "Remove" for something that has not started, "Stop" for the one that
        // has: cancelling a queued job throws nothing away, and stopping a
        // render at 80% does.
        aria-label={fmt(running ? t.stop : t.remove, { name: describeJob(job) })}
        title={running ? t.stopHint : t.removeHint}
        onClick={() => cancel.mutate(job.id)}
      >
        <XIcon className="size-3.5" />
      </Button>
    </li>
  );
}

export function QueueIndicator({ className }: { className?: string }) {
  const { data: jobs } = useJobs();
  const t = useText(shellText).queue;
  const [open, setOpen] = useState(false);
  const active = (jobs ?? []).filter((j) => isActive(j) && GENERATION_KINDS.has(j.kind));
  if (!active.length) return null;

  const waiting = active.filter((j) => j.status === "queued").length;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className={cn("h-7 gap-1.5 px-2 text-xs", className)}
          aria-label={count(t.jobs, active.length)}
        >
          <Loader2Icon className="text-primary size-3.5 animate-spin" aria-hidden="true" />
          {waiting > 0 ? count(t.queued, waiting) : t.rendering}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="border-b px-3 py-2">
          <p className="text-sm font-medium">{t.title}</p>
          <p className="text-muted-foreground text-xs">
            {t.hint}
          </p>
        </div>
        <ul className="divide-border/60 max-h-80 divide-y overflow-y-auto">
          {active.map((job) => (
            <QueueRow key={job.id} job={job} onLeave={() => setOpen(false)} />
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

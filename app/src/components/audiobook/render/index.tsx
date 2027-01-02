/**
 * Render the book or one chapter. In the header it is one button: Render
 * opens a popover with what to render, the two options and the estimate, and
 * starts the run from there. While a run is going the button shows its
 * progress, and the popover holds pause, resume, cancel and the QC log.
 * Mounted by the book header.
 */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangleIcon, ClipboardListIcon, Loader2Icon, PauseIcon, PlayIcon, SquareIcon, WandSparklesIcon } from "@/lib/icons";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { count, getText, useText } from "@/i18n/app";
import { audiobookText } from "@/i18n/en/app/audiobook";
import { sharedText } from "@/i18n/en/app/shared";
import { fmt } from "@/i18n/format";
import { errorMessage } from "@/lib/api";
import { audiobookApi } from "@/lib/audiobook-api";
import { abk, useBook } from "@/lib/audiobook-queries";
import { qk } from "@/lib/queries";
import type { RenderScope } from "@/lib/audiobook-types";

import { formatDuration, voiceApi, type RenderRunView } from "./voice-api";

const BOOK = "__book__";
const ACTIVE = new Set(["queued", "running", "paused"]);

/** A going run's state: anything that is not waiting or paused is rendering. */
const stateOf = (run: RenderRunView) => (run.status === "paused" || run.status === "queued" ? run.status : "running");

export function RenderBar({ bookId }: { bookId: string }) {
  const t = useText(audiobookText).render;
  const qc = useQueryClient();
  const book = useBook(bookId);
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState(BOOK);
  const [overwrite, setOverwrite] = useState(false);
  const [asr, setAsr] = useState(false);
  const runsKey = ["audiobook-voice", "renders", bookId] as const;
  const runs = useQuery({ queryKey: runsKey, queryFn: () => voiceApi.listRenders(bookId) });
  const chapterId = target === BOOK ? null : target;
  const estimate = useQuery({
    queryKey: ["audiobook-voice", "estimate", bookId, chapterId, overwrite],
    queryFn: () => voiceApi.estimate(bookId, chapterId, overwrite),
    enabled: open,
  });

  // Live progress from the book's event stream.
  useEffect(
    () =>
      audiobookApi.subscribe(bookId, (e) => {
        if (e.type !== "render" || !e.run) return;
        const run = e.run as RenderRunView;
        qc.setQueryData<RenderRunView[]>(runsKey, (prev) => {
          const list = prev ?? [];
          const i = list.findIndex((r) => r.id === run.id);
          if (i === -1) return [run, ...list];
          const next = [...list];
          next[i] = { ...next[i], ...run };
          return next;
        });
        if (!ACTIVE.has(run.status)) {
          void qc.invalidateQueries({ queryKey: ["audiobook-voice", "estimate", bookId] });
          void qc.invalidateQueries({ queryKey: abk.allParagraphs(bookId) });
        }
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [bookId, qc],
  );

  const start = useMutation({
    mutationFn: () => {
      const scope: RenderScope = chapterId ? { kind: "chapter", chapter_id: chapterId } : { kind: "book" };
      return voiceApi.startRender(bookId, { scope, overwrite, asr_check: asr });
    },
    onSuccess: (run) => qc.setQueryData<RenderRunView[]>(runsKey, (p) => [run, ...(p ?? [])]),
    onError: (e) => toast.error(fmt(t.startFailed, { error: errorMessage(e) })),
  });
  const act = useMutation({
    mutationFn: ({ id, action }: { id: string; action: "pause" | "resume" | "cancel" }) => voiceApi.renderAction(bookId, id, action),
    onSuccess: (run) => qc.setQueryData<RenderRunView[]>(runsKey, (p) => (p ?? []).map((r) => (r.id === run.id ? run : r))),
    onError: (e) => toast.error(errorMessage(e)),
  });

  const latest = runs.data?.[0] ?? null;
  const active = latest && ACTIVE.has(latest.status) ? latest : null;
  const chapters = useMemo(() => [...(book.data?.chapters ?? [])].sort((a, b) => a.position - b.position), [book.data]);
  const est = estimate.data;
  const measured = est?.basis.every((b) => b.measured) ?? false;
  const handled = active ? active.done + active.failed + active.skipped : 0;
  // The job list stops polling when it sees nothing in flight, which is how it
  // looks before the first paragraph and between two.
  const activeId = active?.id;
  useEffect(() => {
    if (activeId) void qc.invalidateQueries({ queryKey: qk.jobs });
  }, [activeId, handled, qc]);
  const pct = active?.total ? Math.round((handled / active.total) * 100) : 0;
  const warn = !active && latest !== null && (latest.status === "failed" || latest.failed > 0);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        {active ? (
          <Button size="sm" variant="outline" data-tour="ab-render">
            <Loader2Icon className={active.status === "running" ? "animate-spin" : ""} />
            {t.statuses[stateOf(active)]} {pct}%
          </Button>
        ) : (
          <Button size="sm" data-tour="ab-render">
            {warn ? <AlertTriangleIcon /> : <WandSparklesIcon />}
            {t.render}
          </Button>
        )}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 gap-0 p-0">
        {active ? (
          <RunProgress run={active} pct={pct} onAction={(action) => act.mutate({ id: active.id, action })} busy={act.isPending} />
        ) : (
          <div className="space-y-4 p-4">
            <div className="space-y-1.5">
              <p className="text-muted-foreground text-xs">{t.what}</p>
              <Combobox
                aria-label={t.what}
                value={target}
                onChange={setTarget}
                searchPlaceholder={t.searchChapters}
                options={[
                  { value: BOOK, label: t.wholeBook, keywords: audiobookText.en.render.wholeBook },
                  ...chapters.map((c) => ({ value: c.id, label: c.title || t.untitledChapter, group: t.chapters })),
                ]}
              />
            </div>
            <div className="space-y-2">
              <label className="flex items-center justify-between gap-3 text-sm" title={t.overwriteHint}>
                {t.overwrite}
                <Switch size="sm" checked={overwrite} onCheckedChange={setOverwrite} />
              </label>
              {est?.asr_model ? (
                <label className="flex items-center justify-between gap-3 text-sm" title={t.checkWordsHint}>
                  {t.checkWords}
                  <Switch size="sm" checked={asr} onCheckedChange={setAsr} />
                </label>
              ) : null}
            </div>
            <p className="readout text-muted-foreground leading-relaxed" aria-live="polite">
              {estimate.isLoading ? (
                t.estimating
              ) : est ? (
                est.total.to_voice === 0 ? (
                  fmt(t.nothingToVoice, { audio: formatDuration(est.total.audio_s) })
                ) : (
                  count(measured ? t.estimate : t.estimateGuess, est.total.to_voice, {
                    audio: formatDuration(est.total.audio_s),
                    render: formatDuration(est.total.render_s),
                  })
                )
              ) : null}
            </p>
            {latest ? <LastRun run={latest} /> : null}
            <Button
              className="w-full"
              onClick={() => start.mutate(undefined, { onSuccess: () => setOpen(false) })}
              disabled={start.isPending || !est || est.total.to_voice === 0}
            >
              {start.isPending ? <Loader2Icon className="animate-spin" /> : <WandSparklesIcon />}
              {t.start}
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

function RunProgress({
  run,
  pct,
  onAction,
  busy,
}: {
  run: RenderRunView;
  pct: number;
  onAction: (a: "pause" | "resume" | "cancel") => void;
  busy: boolean;
}) {
  const t = useText(audiobookText).render;
  const handled = run.done + run.failed + run.skipped;
  return (
    <div className="space-y-3 p-4">
      <div className="flex items-center justify-between gap-2 text-sm font-medium">
        {t.statuses[stateOf(run)]}
        <span className="readout text-muted-foreground">{pct}%</span>
      </div>
      <Progress value={pct} className="h-1.5" aria-label={t.progress} />
      <p className="readout text-muted-foreground">
        {count(t.handled, run.total, { handled, voiced: run.done })}
        {run.skipped ? ` · ${count(t.skipped, run.skipped)}` : ""}
        {run.failed ? ` · ${count(t.failedQc, run.failed)}` : ""}
      </p>
      <div className="flex items-center gap-2">
        {run.status === "paused" ? (
          <Button size="sm" variant="outline" onClick={() => onAction("resume")} disabled={busy}>
            <PlayIcon />
            {t.resume}
          </Button>
        ) : (
          <Button size="sm" variant="outline" onClick={() => onAction("pause")} disabled={busy}>
            <PauseIcon />
            {t.pause}
          </Button>
        )}
        <Button size="sm" variant="ghost" onClick={() => onAction("cancel")} disabled={busy}>
          <SquareIcon />
          {getText(sharedText).cancel}
        </Button>
        <span className="flex-1" />
        <QcLog run={run} />
      </div>
    </div>
  );
}

function LastRun({ run }: { run: RenderRunView }) {
  const t = useText(audiobookText).render;
  if (run.status === "done" && !run.failed && !run.log.length) return null;
  return (
    <p className="text-muted-foreground flex flex-wrap items-center gap-1 text-xs">
      {run.status === "failed" ? <AlertTriangleIcon className="text-destructive size-3.5" /> : null}
      {t.lastRun[run.status as keyof typeof t.lastRun] ?? run.status}
      {run.failed ? count(t.lastRunFailedQc, run.failed) : ""}
      {run.error ? fmt(t.lastRunError, { error: run.error }) : ""}
      <QcLog run={run} />
    </p>
  );
}

function QcLog({ run }: { run: RenderRunView }) {
  const t = useText(audiobookText).render;
  if (!run.log.length) return null;
  const retries = run.log.filter((l) => l.outcome === "retry").length;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button size="xs" variant="ghost" aria-label={t.log}>
          <ClipboardListIcon />
          {count(t.retries, retries)}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-96 p-0">
        <div className="border-border/70 border-b px-3 py-2 text-sm font-medium">{t.checksTitle}</div>
        <ul className="max-h-80 overflow-y-auto p-2 text-xs">
          {run.log.slice().reverse().map((l, i) => (
            <li key={`${l.segment_id}-${l.attempt}-${i}`} className="border-border/50 border-b py-1.5 last:border-0">
              <span className={l.outcome === "failed" ? "text-destructive font-medium" : "font-medium"}>
                {l.outcome === "retry" ? fmt(t.retry, { number: l.attempt }) : l.outcome === "failed" ? t.keptBest : t.note}
              </span>
              {l.checks.length ? <span className="text-muted-foreground"> · {l.checks.map((c) => t.checks[c as keyof typeof t.checks] ?? c).join(", ")}</span> : null}
              <div className="text-muted-foreground">{l.message}</div>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

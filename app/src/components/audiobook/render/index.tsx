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
import { errorMessage } from "@/lib/api";
import { audiobookApi } from "@/lib/audiobook-api";
import { abk, useBook } from "@/lib/audiobook-queries";
import { qk } from "@/lib/queries";
import type { RenderScope } from "@/lib/audiobook-types";

import { formatDuration, voiceApi, type RenderRunView } from "./voice-api";

const BOOK = "__book__";
const ACTIVE = new Set(["queued", "running", "paused"]);
const CHECK_LABEL: Record<string, string> = {
  silence: "silence",
  clipping: "clipping",
  length: "length",
  words: "word check",
  error: "error",
};

export function RenderBar({ bookId }: { bookId: string }) {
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
    onError: (e) => toast.error(`Could not start the render: ${errorMessage(e)}`),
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
            {active.status === "paused" ? "Paused" : active.status === "queued" ? "Queued" : "Rendering"} {pct}%
          </Button>
        ) : (
          <Button size="sm" data-tour="ab-render">
            {warn ? <AlertTriangleIcon /> : <WandSparklesIcon />}
            Render
          </Button>
        )}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 gap-0 p-0">
        {active ? (
          <RunProgress run={active} pct={pct} onAction={(action) => act.mutate({ id: active.id, action })} busy={act.isPending} />
        ) : (
          <div className="space-y-4 p-4">
            <div className="space-y-1.5">
              <p className="text-muted-foreground text-xs">What to render</p>
              <Combobox
                aria-label="What to render"
                value={target}
                onChange={setTarget}
                searchPlaceholder="Search chapters"
                options={[
                  { value: BOOK, label: "Whole book" },
                  ...chapters.map((c) => ({ value: c.id, label: c.title || "Untitled chapter", group: "Chapters" })),
                ]}
              />
            </div>
            <div className="space-y-2">
              <label className="flex items-center justify-between gap-3 text-sm" title="Locked paragraphs are never touched">
                Re-voice paragraphs that have audio
                <Switch size="sm" checked={overwrite} onCheckedChange={setOverwrite} />
              </label>
              {est?.asr_model ? (
                <label className="flex items-center justify-between gap-3 text-sm" title="Slower: the models swap per paragraph.">
                  Check the words with speech recognition
                  <Switch size="sm" checked={asr} onCheckedChange={setAsr} />
                </label>
              ) : null}
            </div>
            <p className="readout text-muted-foreground leading-relaxed" aria-live="polite">
              {estimate.isLoading ? (
                "Estimating…"
              ) : est ? (
                est.total.to_voice === 0 ? (
                  `Nothing to voice · ${formatDuration(est.total.audio_s)} of audio`
                ) : (
                  <>
                    {est.total.to_voice} paragraph{est.total.to_voice === 1 ? "" : "s"} · about {formatDuration(est.total.audio_s)} of
                    audio · about {formatDuration(est.total.render_s)} to render
                    {measured ? "" : " (a first guess; it improves once some paragraphs are voiced)"}
                  </>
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
              Start render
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
  const handled = run.done + run.failed + run.skipped;
  return (
    <div className="space-y-3 p-4">
      <div className="flex items-center justify-between gap-2 text-sm font-medium">
        {run.status === "paused" ? "Paused" : run.status === "queued" ? "Queued" : "Rendering"}
        <span className="readout text-muted-foreground">{pct}%</span>
      </div>
      <Progress value={pct} className="h-1.5" aria-label="Render progress" />
      <p className="readout text-muted-foreground">
        {handled} of {run.total} paragraphs · {run.done} voiced
        {run.skipped ? ` · ${run.skipped} skipped` : ""}
        {run.failed ? ` · ${run.failed} failed QC` : ""}
      </p>
      <div className="flex items-center gap-2">
        {run.status === "paused" ? (
          <Button size="sm" variant="outline" onClick={() => onAction("resume")} disabled={busy}>
            <PlayIcon />
            Resume
          </Button>
        ) : (
          <Button size="sm" variant="outline" onClick={() => onAction("pause")} disabled={busy}>
            <PauseIcon />
            Pause
          </Button>
        )}
        <Button size="sm" variant="ghost" onClick={() => onAction("cancel")} disabled={busy}>
          <SquareIcon />
          Cancel
        </Button>
        <span className="flex-1" />
        <QcLog run={run} />
      </div>
    </div>
  );
}

function LastRun({ run }: { run: RenderRunView }) {
  if (run.status === "done" && !run.failed && !run.log.length) return null;
  return (
    <p className="text-muted-foreground flex flex-wrap items-center gap-1 text-xs">
      {run.status === "failed" ? <AlertTriangleIcon className="text-destructive size-3.5" /> : null}
      Last run {run.status === "done" ? "finished" : run.status}
      {run.failed ? `, ${run.failed} failed QC` : ""}
      {run.error ? `: ${run.error}` : ""}
      <QcLog run={run} />
    </p>
  );
}

function QcLog({ run }: { run: RenderRunView }) {
  if (!run.log.length) return null;
  const retries = run.log.filter((l) => l.outcome === "retry").length;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button size="xs" variant="ghost" aria-label="QC log">
          <ClipboardListIcon />
          {retries} retr{retries === 1 ? "y" : "ies"}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-96 p-0">
        <div className="border-border/70 border-b px-3 py-2 text-sm font-medium">Quality checks</div>
        <ul className="max-h-80 overflow-y-auto p-2 text-xs">
          {run.log.slice().reverse().map((l, i) => (
            <li key={`${l.segment_id}-${l.attempt}-${i}`} className="border-border/50 border-b py-1.5 last:border-0">
              <span className={l.outcome === "failed" ? "text-destructive font-medium" : "font-medium"}>
                {l.outcome === "retry" ? `Retry ${l.attempt}` : l.outcome === "failed" ? "Kept best of 3" : "Note"}
              </span>
              {l.checks.length ? <span className="text-muted-foreground"> · {l.checks.map((c) => CHECK_LABEL[c] ?? c).join(", ")}</span> : null}
              <div className="text-muted-foreground">{l.message}</div>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

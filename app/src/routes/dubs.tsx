/** Video dubbing: the dubs made so far, and a place to drop a new video. */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";

import { EmptyState } from "@/components/empty-state";
import { FailureCard } from "@/components/failure-card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useJobStream } from "@/hooks/use-job-stream";
import { errorMessage } from "@/lib/api";
import { dubApi, installNeed, videoType, type DubNeed } from "@/lib/dub-api";
import { formatClock } from "@/lib/format";
import { CheckIcon, DownloadIcon, Loader2Icon, Trash2Icon, UploadIcon } from "@/lib/icons";
import { cn } from "@/lib/utils";

const size = (bytes: number) => (bytes >= 1e9 ? `${(bytes / 1e9).toFixed(1)} GB` : `${Math.round(bytes / 1e6)} MB`);

function NeedRow({ need, jobId, onDone }: { need: DubNeed; jobId: string | null; onDone: () => void }) {
  const { job, active } = useJobStream(jobId);
  const done = job?.status === "done";
  useEffect(() => {
    if (done) onDone();
  }, [done, onDone]);
  return (
    <li className="space-y-1.5 py-2.5">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium">{need.name}</p>
          {need.model && (
            <p className="text-muted-foreground truncate text-xs">
              {[need.model.name, need.model.license, need.model.size_bytes && size(need.model.size_bytes)]
                .filter(Boolean)
                .join(" · ")}
            </p>
          )}
        </div>
        {need.ready && <CheckIcon className="text-ok size-4 shrink-0" aria-label="Installed" />}
      </div>
      {active && <Progress value={(job?.progress ?? 0) * 100} className="h-1" aria-label={`Installing ${need.name}`} />}
      {job?.status === "error" && <FailureCard compact failure={job.failure} error={job.error} />}
    </li>
  );
}

/** What dubbing still needs on this machine, and one button that fetches it. */
function Setup({ needs }: { needs: DubNeed[] }) {
  const qc = useQueryClient();
  const [jobs, setJobs] = useState<Record<string, string>>({});
  const refresh = useCallback(() => void qc.invalidateQueries({ queryKey: ["dubs", "setup"] }), [qc]);
  const missing = needs.filter((n) => !n.ready);
  const bytes = missing.reduce((n, m) => n + (m.model?.size_bytes ?? 0), 0);
  const install = useMutation({
    mutationFn: async () => {
      // One at a time: each model adds itself to the same settings list.
      for (const need of missing) {
        const { job_id } = await installNeed(need);
        setJobs((prev) => ({ ...prev, [need.key]: job_id }));
      }
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
  return (
    <section className="border-border space-y-2 border-t pt-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold">Needed for dubbing</h2>
        <Button size="sm" disabled={install.isPending} onClick={() => install.mutate()}>
          <DownloadIcon />
          {bytes > 0 ? `Install · ${size(bytes)}` : "Install"}
        </Button>
      </div>
      <ul className="divide-border divide-y">
        {needs.map((n) => (
          <NeedRow key={n.key} need={n} jobId={n.ready ? null : (jobs[n.key] ?? null)} onDone={refresh} />
        ))}
      </ul>
    </section>
  );
}

function DropVideo({ maxS, canRun }: { maxS: number; canRun: boolean }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const picker = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const add = useMutation({
    mutationFn: async (file: File) => {
      if (!videoType(file)) throw new Error("Use an MP4 or MOV video.");
      const { readVideo } = await import("@/lib/dub-video");
      const dub = await dubApi.create(file, await readVideo(file, maxS));
      if (canRun) await dubApi.prepare(dub.id);
      return dub;
    },
    onSuccess: (dub) => {
      void qc.invalidateQueries({ queryKey: ["dubs"] });
      navigate(`/dubs/${dub.id}`);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const take = (files: FileList | null) => {
    if (files?.[0] && !add.isPending) add.mutate(files[0]);
  };
  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        take(e.dataTransfer.files);
      }}
      className={cn(
        "border-border-strong flex flex-col items-center gap-3 rounded-lg border border-dashed px-6 py-10 text-center",
        over && "border-foreground bg-muted/40",
      )}
    >
      <input
        ref={picker}
        type="file"
        accept="video/mp4,video/quicktime,.mp4,.m4v,.mov"
        className="sr-only"
        tabIndex={-1}
        aria-label="Video"
        onChange={(e) => {
          take(e.target.files);
          e.target.value = "";
        }}
      />
      <Button size="lg" disabled={add.isPending} onClick={() => picker.current?.click()}>
        {add.isPending ? <Loader2Icon className="animate-spin" /> : <UploadIcon />}
        {add.isPending ? "Reading the video…" : "Add a video"}
      </Button>
      <p className="text-muted-foreground text-xs">
        English to Spanish (Spain) · one speaker · MP4 or MOV, up to {Math.round(maxS / 60)} min
      </p>
    </div>
  );
}

export function DubsPage() {
  const qc = useQueryClient();
  const setup = useQuery({ queryKey: ["dubs", "setup"], queryFn: () => dubApi.setup() });
  const list = useQuery({ queryKey: ["dubs", "list"], queryFn: () => dubApi.list() });
  const remove = useMutation({
    mutationFn: (id: string) => dubApi.remove(id),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["dubs", "list"] }),
    onError: (error) => toast.error(errorMessage(error)),
  });
  const missing = setup.data?.needs.some((n) => !n.ready) ?? false;

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      <h1 className="font-display text-4xl leading-none font-extrabold tracking-[0.01em] uppercase">Video dubbing</h1>
      {setup.isError ? (
        <FailureCard error={errorMessage(setup.error)} onRetry={() => void setup.refetch()} />
      ) : setup.data ? (
        <>
          <DropVideo maxS={setup.data.max_duration_s} canRun={!missing} />
          {missing && <Setup needs={setup.data.needs} />}
        </>
      ) : (
        <Skeleton className="h-36 w-full" />
      )}
      {list.isError ? (
        <FailureCard error={errorMessage(list.error)} onRetry={() => void list.refetch()} />
      ) : list.data?.length ? (
        <ul className="divide-border border-border divide-y border-t" aria-label="Dubs">
          {list.data.map((d) => (
            <li key={d.id} className="flex items-center gap-3 py-2">
              <Link to={`/dubs/${d.id}`} className="hover:bg-muted/50 min-w-0 flex-1 rounded-md px-2 py-1.5">
                <span className="block truncate text-sm font-medium">{d.name}</span>
                <span className="readout text-muted-foreground block">
                  {formatClock(d.duration_s)} · {d.spoken} of {d.lines} lines spoken
                </span>
              </Link>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Delete ${d.name}`}
                onClick={() => {
                  if (window.confirm(`Delete ${d.name}? Its lines and takes can't be brought back.`)) remove.mutate(d.id);
                }}
              >
                <Trash2Icon />
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        list.data && <EmptyState title="No dubs yet" size="sm" />
      )}
    </div>
  );
}

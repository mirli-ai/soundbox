import { webEvents } from "@/lib/web-events";
/**
 * What the Models page's rows and its docked details panel share: the kind a
 * model is filed under, its mark, its download job, and the one action worth
 * having on the row.
 */

import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ChevronDownIcon, DownloadIcon, EjectIcon, PlusIcon, WrenchIcon, ZapIcon } from "@/lib/icons";

import { getText, useText } from "@/i18n/app";
import { modelsText } from "@/i18n/en/app/models";
import { fmt } from "@/i18n/format";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { LicenseChip } from "@/components/license-badge";
import { Button } from "@/components/ui/button";
import { useJobStream } from "@/hooks/use-job-stream";
import type { AudioCppCatalogEntry, Capabilities, Job, Model } from "@/lib/api";
import { useModelDetailStore } from "@/lib/model-detail-store";
import { qk, useCan, useModelAction } from "@/lib/queries";
import { cn } from "@/lib/utils";

export type ModelKind = "sfx" | "music" | "speech" | "voice-change" | "separation" | "other";

export const KIND_ORDER: ModelKind[] = ["sfx", "music", "speech", "voice-change", "separation", "other"];

export function kindLabel(kind: ModelKind): string {
  const t = getText(modelsText);
  return kind === "other" ? t.kindOther : t.kinds[kind];
}

/** A model's kind, from what it does (`task`) before what it is filed as. A
 *  catalogue entry has no task, so its category stands in. */
export function modelKind(m: { category: Model["category"]; task?: Model["task"] }): ModelKind {
  if (m.task === "sep") return "separation";
  if (m.task === "vc") return "voice-change";
  if (m.task === "tts" || m.task === "asr" || m.task === "align") return "speech";
  switch (m.category) {
    case "sfx":
      return "sfx";
    case "music":
      return "music";
    case "voice":
      return "speech";
    case "utility":
      return "separation";
  }
  return "other";
}

/** Statuses whose weights are on this machine, whatever else is missing. */
export const ON_DISK = new Set<Model["status"]>(["installed", "loaded", "needs_runtime", "incomplete"]);

/**
 * The maker's initials on a tile. Not a logo: Mirli shows no vendor marks
 * (see the note at the top of `models-disclaimer.tsx`), because a mark reads
 * as the vendor's involvement and none of the makers publish their logos
 * under terms that cover use in someone else's app.
 */
export function ModelMark({ vendor, className }: { vendor: string; className?: string }) {
  const words = vendor
    .replace(/\(.*?\)/g, "")
    .split(/[\s/&,.-]+/)
    .filter((w) => /^[A-Za-z0-9]/.test(w));
  const initials =
    words.length >= 2 ? `${words[0]![0]}${words[1]![0]}` : (words[0] ?? vendor).slice(0, 2);
  return (
    <span
      className={cn(
        "bg-muted text-muted-foreground ring-border flex size-9 shrink-0 items-center justify-center rounded-lg font-display text-base leading-none font-extrabold tracking-[0.02em] uppercase ring-1 ring-inset",
        className,
      )}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}

/**
 * The model's download job: picks up a job the server already has running
 * (`active_job_id`, so a reload resumes watching it), streams its progress,
 * and on its end refetches the list and keeps a failure for the panel.
 */
export function useModelJob(model: Model): { job: Job | null; downloading: boolean; progressPct: number; busyLabel: string } {
  const t = useText(modelsText);
  const qc = useQueryClient();
  const jobId = useModelDetailStore((s) => s.jobs[model.id] ?? null);
  const setJob = useModelDetailStore((s) => s.setJob);
  const setFailure = useModelDetailStore((s) => s.setFailure);

  useEffect(() => {
    if (model.active_job_id && model.active_job_id !== jobId) setJob(model.id, model.active_job_id);
  }, [model.active_job_id, model.id, jobId, setJob]);

  const { job } = useJobStream(jobId);
  useEffect(() => {
    if (!job || job.id !== jobId) return;
    if (job.status === "done" || job.status === "error" || job.status === "cancelled") {
      if (job.status === "error") setFailure(model.id, job);
      setJob(model.id, null);
      void qc.invalidateQueries({ queryKey: ["models"] });
      // A first download installs the runtime on the way.
      void qc.invalidateQueries({ queryKey: qk.audiocppRuntime });
    }
  }, [job, jobId, model.id, qc, setJob, setFailure]);

  const downloading = model.status === "downloading" || Boolean(jobId && job?.status === "running");
  return {
    job,
    downloading,
    progressPct: Math.round((job?.progress ?? 0) * 100),
    /** A first download installs the audio.cpp runtime before the weights:
     *  its own slow step, not "downloading". */
    busyLabel: job?.phase === "installing" ? t.runtime.installing : t.downloadingWeights,
  };
}

/** Start or request a download. Non-commercial weights always take the
 *  acknowledgement detour, which lives in the details panel. */
export function useRequestDownload(model: Model) {
  const { download } = useModelAction();
  const open = useModelDetailStore((s) => s.open);
  const setJob = useModelDetailStore((s) => s.setJob);
  const setFailure = useModelDetailStore((s) => s.setFailure);
  const start = () => {
    setFailure(model.id, null);
    download.mutate(model.id, { onSuccess: (ref) => setJob(model.id, ref.job_id) });
  };
  const request = () => (model.license.commercial === "no" ? open(model.id, "download") : start());
  return { start, request, pending: download.isPending };
}

/** Whether a model has weights on this machine to download, load and delete. */
export function isDownloadable(model: Model): boolean {
  return model.downloadable ?? (model.provider ?? "local") === "local";
}

/** Which actions apply. A model that runs somewhere else (a custom endpoint,
 *  say) has nothing to fetch, load or delete here, and the server decides
 *  whether it allows downloads (download, repair, delete) and running models
 *  itself (load, unload). */
export function modelCan(model: Model, server: Pick<Capabilities, "downloads" | "local_models">) {
  const isEndpoint = !isDownloadable(model);
  const fetch = !isEndpoint && server.downloads;
  const run = !isEndpoint && server.local_models;
  return {
    isEndpoint,
    download: fetch && model.status === "not_installed",
    repair: fetch && model.status === "incomplete",
    load: run && (model.status === "installed" || model.status === "error"),
    unload: run && model.status === "loaded",
    remove: fetch && model.status !== "not_installed" && model.status !== "downloading",
  };
}

/** The one action worth having on the row: Repair, Download, Load or Unload. */
export function ModelPrimaryAction({
  model,
  downloading,
  size = "sm",
  className,
}: {
  model: Model;
  downloading: boolean;
  size?: "sm" | "default";
  className?: string;
}) {
  const t = useText(modelsText).actions;
  const { load, unload } = useModelAction();
  const dl = useRequestDownload(model);
  const can = modelCan(model, useCan());
  if (downloading) return null;
  if (can.repair && model.browser_bytes)
    return (
      <Button type="button" size={size} variant="outline" onClick={dl.request} disabled={dl.pending}
        aria-label={fmt(t.resumeNamed, { model: model.name })}>{t.resume}</Button>
    );
  if (can.repair)
    return (
      <Button size={size} variant="outline" className={className} onClick={dl.request} disabled={dl.pending} aria-label={fmt(t.repairNamed, { model: model.name })}>
        <WrenchIcon />
        {t.repair}
      </Button>
    );
  if (can.download && model.browser_bytes)
    return (
      <Button type="button" size={size} variant="outline" className={className} onClick={dl.request}
        disabled={dl.pending} aria-label={fmt(t.loadNamed, { model: model.name })} title={fmt(t.firstUseTitle, { size: browserModelSize(model.browser_bytes) })}>
        <ZapIcon /> {t.load}
      </Button>
    );
  if (can.download)
    return (
      <Button size={size} variant="outline" className={className} onClick={dl.request} disabled={dl.pending} aria-label={fmt(t.downloadNamed, { model: model.name })}>
        <DownloadIcon />
        {t.download}
      </Button>
    );
  if (can.load)
    return (
      <Button size={size} className={className} onClick={() => load.mutate(model.id)} disabled={load.isPending} aria-label={fmt(t.loadNamed, { model: model.name })}>
        <ZapIcon />
        {t.load}
      </Button>
    );
  if (can.unload)
    return (
      <Button size={size} variant="outline" className={className} onClick={() => unload.mutate(model.id)} disabled={unload.isPending} aria-label={fmt(t.unloadNamed, { model: model.name })}>
        <EjectIcon />
        {t.unload}
      </Button>
    );
  return null;
}

/** "Add" for a catalogue model that is not in the list yet. */
export function EnableAction({
  entry,
  onEnable,
  pending,
  className,
}: {
  entry: AudioCppCatalogEntry;
  onEnable: () => void;
  pending: boolean;
  className?: string;
}) {
  const t = useText(modelsText).actions;
  return (
    <Button size="sm" variant="outline" className={className} onClick={onEnable} disabled={pending} aria-label={fmt(t.addNamed, { model: entry.name })}>
      <PlusIcon />
      {t.add}
    </Button>
  );
}

export function browserModelSize(bytes: number) {
  return bytes < 1e9 ? Math.round(bytes / 1e6) + " MB" : (bytes / 1e9).toFixed(1) + " GB";
}

const BROWSER_UNLOADED: ReadonlySet<Model["status"]> = new Set(["not_installed", "incomplete", "downloading", "error"]);

/** A Mirli Web model whose weights are not in this browser yet. */
export function needsBrowserLoad(model: Model | undefined): model is Model & { browser_bytes: number } {
  return Boolean(model?.browser_bytes && BROWSER_UNLOADED.has(model.status));
}

/** Stands where Generate will be until the model is loaded, and says how much
 *  the browser is about to fetch. */
export function BrowserLoadButton({ model, size = "default", className }: {
  model: Model & { browser_bytes: number };
  size?: "sm" | "default";
  className?: string;
}) {
  const t = useText(modelsText).browserLoad;
  const dl = useRequestDownload(model);
  const { downloading, progressPct } = useModelJob(model);
  const label = downloading ? fmt(t.loading, { percent: progressPct })
    : model.status === "incomplete" ? t.resume
    : `${model.status === "error" ? t.retry : t.load} · ${browserModelSize(model.browser_bytes)}`;
  return (
    <Button type="button" size={size} className={className} onClick={dl.request} disabled={downloading || dl.pending}
      aria-busy={downloading} title={model.name}>
      <span className="truncate tabular-nums">{label}</span>
    </Button>
  );
}

/** Keep the active job subscribed even while the menu is closed. */
export function BrowserModelPicker({ id, models, model, onSelect }: {
  id: string;
  models: Model[];
  model: Model;
  onSelect: (id: string) => void;
}) {
  const t = useText(modelsText);
  const [open, setOpen] = useState(false);
  const { downloading, progressPct } = useModelJob(model);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" role="combobox" id={id}
          className="border-input bg-field hover:bg-muted focus-visible:ring-ring/50 flex h-9 w-full min-w-0 items-center gap-2 rounded-md border px-3 text-sm focus-visible:ring-3">
          <span className="text-muted-foreground text-xs">{t.picker.model}</span>
          <span className="flex-1 truncate text-left font-medium">{model.name}</span>
          {downloading ? <span role="status" className="readout">{progressPct}%</span>
            : model.status !== "loaded" && model.status !== "installed" && <span className="text-xs">{model.status === "incomplete" ? t.actions.resume : t.actions.load}</span>}
          <ChevronDownIcon className="text-muted-foreground size-4 shrink-0" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" aria-label={t.picker.choose}
        className="w-[max(var(--radix-popover-trigger-width),20rem)] max-w-[calc(100vw-2rem)] max-h-[var(--radix-popover-content-available-height)] overflow-y-auto space-y-1 p-1.5">
        {models.map(option => (
          <div key={option.id} className={cn("rounded-lg p-2", option.id === model.id && "bg-muted")}>
            <div className="flex items-center gap-2">
              <button type="button" className="min-w-0 flex-1 text-left text-sm hover:underline"
                aria-pressed={option.id === model.id} onClick={() => { webEvents.select?.(option.id, option.status); onSelect(option.id); setOpen(false); }}>
                <span className="block font-medium">{option.name}</span>
                <span className="text-muted-foreground text-xs">
                  {option.status === "loaded" ? t.picker.loaded : option.status === "installed" ? t.picker.cached :
                    option.status === "downloading" ? t.picker.loading : option.status === "incomplete" ? t.picker.partial : option.status === "error" ? t.picker.retry : t.picker.firstUse} · {browserModelSize(option.browser_bytes!)}
                </span>
              </button>
              {option.id === model.id && downloading ? <span role="status">{progressPct}%</span> :
                <div onClickCapture={() => { webEvents.select?.(option.id, option.status); if (option.status !== "loaded") onSelect(option.id); }}>
                  <ModelPrimaryAction model={option} downloading={option.status === "downloading"} />
                </div>}
            </div>
            {option.category === "sfx" && (
              <div className="mt-2 space-y-1">
                <LicenseChip explain license={option.license} />
                <p className="text-muted-foreground text-xs">{option.description}</p>
              </div>
            )}
            {option.error && <p role="alert" className="text-destructive mt-1 text-xs">{option.error}</p>}
          </div>
        ))}
        <a href="https://mirli.app/models/" className="text-muted-foreground hover:text-foreground block px-2 py-2 text-xs underline underline-offset-4" target="_blank" rel="noopener noreferrer">
          {t.picker.browseAll}
        </a>
      </PopoverContent>
    </Popover>
  );
}

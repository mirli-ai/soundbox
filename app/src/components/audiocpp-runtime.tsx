/**
 * The audio.cpp runtime: every local model runs on it, and the desktop build
 * does not ship it. A model's first download installs it on the way (the
 * server does that), and these are the places to install it on its own: a
 * notice at the top of Models while it is missing, the panel of a model whose
 * weights are on disk without it, and the engine line in Settings.
 *
 * All of them follow one job, the one the runtime status names
 * (`install_job_id`), so an install started anywhere, including by a model
 * download, shows its progress everywhere at once.
 *
 * The same button updates a managed runtime: the server installs the newest
 * release beside the current one and switches only once it starts, so the
 * old version keeps working if the update fails.
 */

import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { useText } from "@/i18n/app";
import { modelsText } from "@/i18n/en/app/models";
import { fmt, rich } from "@/i18n/format";
import { FailureCard } from "@/components/failure-card";
import { Notice } from "@/components/notice";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useJobStream } from "@/hooks/use-job-stream";
import { api, type Job } from "@/lib/api";
import { DownloadIcon, TriangleAlertIcon } from "@/lib/icons";
import { qk, useAudioCppEngineInstall, useCan, useModels } from "@/lib/queries";
import { cn } from "@/lib/utils";

const ENDED = new Set(["done", "error", "cancelled"]);

/**
 * The runtime's status and its install job. Polls only while it matters: the
 * runtime is missing and a model download is under way, since that download
 * installs it first and the status is how the page finds out.
 */
export function useAudioCppEngine() {
  const qc = useQueryClient();
  const { data: models } = useModels();
  const downloading = (models ?? []).some((m) => m.status === "downloading" || Boolean(m.active_job_id));
  const { data: runtime } = useQuery({
    queryKey: qk.audiocppRuntime,
    queryFn: () => api.getAudioCppRuntime(),
    refetchInterval: (q) =>
      q.state.data && !q.state.data.engine.installed && !q.state.data.install_job_id && downloading
        ? 2000
        : false,
  });
  const install = useAudioCppEngineInstall();
  const jobId = runtime?.install_job_id ?? null;
  const { job } = useJobStream(jobId);
  const [failed, setFailed] = useState<Job | null>(null);

  const current = job && job.id === jobId ? job : null;
  const own = (current?.request as { model?: unknown } | undefined)?.model === "audiocpp-engine";
  // The install is over when its job ends, or, for a model download that
  // installed the runtime on the way, when that job moves on to the weights.
  const pastInstall =
    current !== null &&
    (ENDED.has(current.status) || (!own && current.status === "running" && current.phase !== "installing"));

  useEffect(() => {
    if (!pastInstall || !current) return;
    // Only an install of its own fails here; a model download that failed
    // while installing reports it on that model's panel.
    setFailed(current.status === "error" && own ? current : null);
    void qc.invalidateQueries({ queryKey: qk.audiocppRuntime });
    void qc.invalidateQueries({ queryKey: qk.models });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per install, not per progress tick
  }, [pastInstall, current?.id, qc]);

  const installing = Boolean(jobId) && !pastInstall;
  return {
    runtime,
    /** Installed, counting an install that just finished before the status
     *  refetch says so, so nothing offers the button again in between. */
    installed:
      Boolean(runtime?.engine.installed) ||
      (pastInstall && current.status !== "error" && current.status !== "cancelled"),
    job: installing ? job : null,
    installing,
    progressPct: Math.round((installing ? (job?.progress ?? 0) : 0) * 100),
    /** Installed and managed, with a newer release out or models that need one. */
    updateWanted:
      Boolean(runtime?.engine.installed) &&
      runtime?.engine.source === "managed" &&
      (Boolean(runtime?.update_available) || (runtime?.outdated_models?.length ?? 0) > 0),
    failed,
    pending: install.isPending,
    start: () => {
      setFailed(null);
      install.mutate();
    },
    dismiss: () => setFailed(null),
  };
}

type AudioCppEngine = ReturnType<typeof useAudioCppEngine>;

/**
 * The Install runtime button, which becomes the install's progress while it
 * runs and a failure card if it fails. Without the `downloads` capability it
 * says who can install it instead.
 */
export function AudioCppRuntimeInstall({ className, update }: { className?: string; update?: boolean }) {
  return <InstallControl engine={useAudioCppEngine()} className={className} update={update} />;
}

function InstallControl({
  engine,
  className,
  buttonClassName,
  update,
}: {
  engine: AudioCppEngine;
  className?: string;
  buttonClassName?: string;
  /** Label it as an update of the runtime already there. */
  update?: boolean;
}) {
  const t = useText(modelsText).runtime;
  const busy = update ? t.updating : t.installing;
  const can = useCan();

  if (!can.downloads) {
    return (
      <p className={cn("text-muted-foreground text-xs", className)}>
        {t.downloadsOff}
      </p>
    );
  }

  return (
    <div className={cn("space-y-2", className)}>
      {engine.installing ? (
        <div className="space-y-1.5" role="status">
          <div className="text-muted-foreground flex items-center justify-between gap-3 text-xs">
            <span className="truncate">{engine.job?.message ?? busy}</span>
            <span className="readout">{engine.progressPct}%</span>
          </div>
          <Progress value={engine.progressPct} aria-label={busy} />
        </div>
      ) : (
        <div className={cn("flex", buttonClassName)}>
          <Button size="sm" variant="outline" onClick={engine.start} disabled={engine.pending}>
            <DownloadIcon />
            {update ? t.update : t.install}
          </Button>
        </div>
      )}
      {engine.failed && !engine.installing && (
        <FailureCard
          compact
          failure={engine.failed.failure}
          error={engine.failed.error ?? t.installFailed}
          context={busy}
          onRetry={engine.start}
          onDismiss={engine.dismiss}
        />
      )}
    </div>
  );
}

/**
 * Top of the Models page while the runtime is missing (or installing). Says
 * what it is and that a download takes care of it, so nobody has to press
 * this first, and offers it for anyone who wants it now.
 */
export function AudioCppRuntimeNotice() {
  const t = useText(modelsText).runtime;
  const can = useCan();
  const engine = useAudioCppEngine();
  const { runtime, installing, installed } = engine;
  if (!can.local_models || !runtime) return null;
  if (runtime.engine.installed && (engine.updateWanted || installing)) {
    return <AudioCppUpdateNotice engine={engine} />;
  }
  if (installed && !installing) return null;

  if (runtime.env_override) {
    return (
      <Notice>
        <TriangleAlertIcon className="text-warn mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
        <p className="leading-relaxed">
          {rich(
            t.badOverride,
            {
              env: (c) => <code className="text-foreground/80">{c}</code>,
              path: (c) => <code className="text-foreground/80 break-all">{c}</code>,
            },
            { path: runtime.env_override },
          )}
        </p>
      </Notice>
    );
  }

  return (
    // Sized by its own width, not the window's: the details panel can leave
    // the page a narrow column on a wide screen.
    <section
      id="audiocpp-runtime"
      aria-label={t.label}
      className="border-border bg-card @container rounded-xl border px-4 py-3"
    >
      <div className="flex flex-col gap-3 @lg:flex-row @lg:items-start">
        <div className="min-w-0 flex-1 space-y-0.5">
          <h2 className="text-sm font-medium">
            {installing ? t.installing : t.missing}
          </h2>
          <p className="text-muted-foreground text-xs leading-relaxed">
            {t.missingBody}
          </p>
        </div>
        <InstallControl engine={engine} className="@lg:w-64 @lg:shrink-0" buttonClassName="@lg:justify-end" />
      </div>
    </section>
  );
}

/**
 * Top of Models when a managed runtime has a newer release, or is too old for
 * a model already downloaded. The current version stays in use until the new
 * one has installed and started.
 */
function AudioCppUpdateNotice({ engine }: { engine: AudioCppEngine }) {
  const t = useText(modelsText).runtime;
  const { data: models } = useModels();
  const { runtime, installing } = engine;
  if (!runtime) return null;
  const current = runtime.engine.runtime_version ?? runtime.engine.version;
  const latest = runtime.latest_version?.replace(/^v/, "") ?? null;
  const needing = (runtime.outdated_models ?? [])
    .map((id) => models?.find((m) => m.id === id)?.name ?? id)
    .slice(0, 4);
  const more = (runtime.outdated_models?.length ?? 0) - needing.length;

  return (
    <section
      id="audiocpp-runtime"
      aria-label={t.updateLabel}
      className="border-border bg-card @container rounded-xl border px-4 py-3"
    >
      <div className="flex flex-col gap-3 @lg:flex-row @lg:items-start">
        <div className="min-w-0 flex-1 space-y-0.5">
          <h2 className="text-sm font-medium">
            {installing
              ? t.updating
              : latest
                ? fmt(t.available, { version: latest })
                : t.modelsNeedNewer}
          </h2>
          <p className="text-muted-foreground readout text-xs leading-relaxed">
            {current ? fmt(t.installedVersion, { version: current }) : null}
            {needing.length > 0 && (
              <>
                {current ? " · " : null}
                {more > 0
                  ? fmt(t.neededByMore, { models: needing.join(", "), count: more })
                  : fmt(t.neededBy, { models: needing.join(", ") })}
              </>
            )}
          </p>
        </div>
        <InstallControl engine={engine} update className="@lg:w-64 @lg:shrink-0" buttonClassName="@lg:justify-end" />
      </div>
    </section>
  );
}

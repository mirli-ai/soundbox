/**
 * A model's details in the docked panel (see detail-dock.tsx), so the Models
 * list stays live beside it and another row swaps what it shows.
 *
 * It holds everything the row has no room for: the description, the licence
 * and its source, gated-repo steps, failures, specs, the controls the model
 * accepts, the repo, the self-test, and the destructive actions. The two
 * confirmations (non-commercial download, delete weights) are one dialog
 * opened from here, so a row's Download can open the panel straight onto it.
 */

import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import {
  ActivityIcon,
  ExternalLinkIcon,
  KeyRoundIcon,
  MinusIcon,
  Trash2Icon,
  TriangleAlertIcon,
  XIcon,
} from "@/lib/icons";

import { appIntl, useText } from "@/i18n/app";
import { modelsText } from "@/i18n/en/app/models";
import { sharedText } from "@/i18n/en/app/shared";
import { fmt, rich } from "@/i18n/format";
import { DockFrame } from "@/components/dock-frame";
import { AudioCppRuntimeInstall } from "@/components/audiocpp-runtime";
import { FailureCard } from "@/components/failure-card";
import { LicenseChip, LicensePanel } from "@/components/license-badge";
import {
  EnableAction,
  kindLabel,
  ModelMark,
  ModelPrimaryAction,
  modelCan,
  modelKind,
  useModelJob,
  useRequestDownload,
} from "@/components/model-shared";
import { ModelStatusPill } from "@/components/model-status";
import { Notice } from "@/components/notice";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { api } from "@/lib/api";
import type { AudioCppCatalogEntry, Model, ModelSelfTest } from "@/lib/api";
import { formatHz, formatMb } from "@/lib/format";
import { repoFile } from "@/lib/marketing-links";
import { useDock } from "@/lib/dock";
import { useModelDetailStore } from "@/lib/model-detail-store";
import {
  useAudioCppCatalog,
  useCan,
  useModelAction,
  useModels,
  useSetAudioCppEnabled,
  useSettings,
} from "@/lib/queries";
import { cn } from "@/lib/utils";

export function ModelDetailPanel({ id: modelId }: { id: string }) {
  const t = useText(modelsText).detail;
  const close = useDock((s) => s.close);
  const clearConfirm = useModelDetailStore((s) => s.clearConfirm);
  const { data: models } = useModels();
  const { data: catalog } = useAudioCppCatalog();

  // Closing the panel, or moving to another model, drops what it was asking.
  useEffect(() => () => clearConfirm(modelId), [modelId, clearConfirm]);

  const model = models?.find((m) => m.id === modelId);
  const entry = catalog?.find((e) => e.id === modelId);
  if (!model && !entry) return null;

  const name = model?.name ?? entry!.name;
  const vendor = model?.vendor ?? entry!.vendor;
  const kind = kindLabel(modelKind(model ?? entry!));

  return (
    <DockFrame label={fmt(t.label, { model: name })} widthId="model-detail" itemKey={`model:${modelId}`}>
      <div className="border-border flex items-start gap-3 border-b px-4 pt-4 pb-3">
        <ModelMark vendor={vendor} />
        <div className="grid min-w-0 flex-1 gap-1">
          <h2 className="font-display truncate text-2xl leading-none font-extrabold tracking-[0.01em] uppercase">
            {name}
          </h2>
          <p className="readout text-muted-foreground truncate">
            {vendor} · {model?.family ? `${model.family} · ` : ""}
            {kind}
          </p>
        </div>
        <Button variant="ghost" size="icon-sm" aria-label={t.close} onClick={close}>
          <XIcon />
        </Button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {model ? (
          <ModelBody key={model.id} model={model} entry={entry} />
        ) : (
          <CatalogBody entry={entry!} catalog={catalog ?? []} />
        )}
      </div>
    </DockFrame>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h3 className="label-caps text-muted-foreground">{title}</h3>
      {children}
    </section>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-muted-foreground text-xs">{label}</dt>
      <dd className="readout truncate">{value}</dd>
    </div>
  );
}

/** A catalogue model nobody has added yet: what it is, and Add. */
function CatalogBody({ entry, catalog }: { entry: AudioCppCatalogEntry; catalog: AudioCppCatalogEntry[] }) {
  const all = useText(modelsText);
  const t = all.detail;
  const setEnabled = useSetAudioCppEnabled();
  return (
    <div className="space-y-5 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-muted-foreground text-xs">{all.notInList}</span>
        {!entry.verified && <UnverifiedTag />}
        <EnableAction
          entry={entry}
          className="ml-auto"
          pending={setEnabled.isPending}
          onEnable={() => setEnabled.mutate({ entry, enabled: true, catalog })}
        />
      </div>
      <p className="text-muted-foreground text-sm leading-relaxed">{entry.description}</p>
      <Section title={t.licence}>
        <LicensePanel license={entry.license} />
      </Section>
      <p className="text-muted-foreground text-xs leading-relaxed">
        {t.catalogNote}
      </p>
    </div>
  );
}

export function UnverifiedTag() {
  const t = useText(modelsText).detail;
  return (
    <span
      className="label-caps bg-warn/10 text-warn ring-warn/35 shrink-0 rounded-sm px-1.5 py-0.5 ring-1 ring-inset"
      title={t.unverifiedTitle}
    >
      {t.unverified}
    </span>
  );
}

function ModelBody({ model, entry }: { model: Model; entry?: AudioCppCatalogEntry }) {
  const all = useText(modelsText);
  const t = all.detail;
  const shared = useText(sharedText);
  const qc = useQueryClient();
  const { data: settings } = useSettings();
  const { data: catalog } = useAudioCppCatalog();
  const setEnabled = useSetAudioCppEnabled();
  const hfTokenSet = settings?.hf_token_set ?? false;
  const { remove, dismissFailure } = useModelAction();
  const confirm = useModelDetailStore((s) => (s.confirmFor === model.id ? s.confirm : null));
  const setConfirm = useModelDetailStore((s) => s.setConfirm);
  const lastFailure = useModelDetailStore((s) => s.failures[model.id] ?? null);
  const setFailure = useModelDetailStore((s) => s.setFailure);
  const { job, downloading, progressPct, busyLabel } = useModelJob(model);
  const dl = useRequestDownload(model);
  const can = modelCan(model, useCan());
  /** The failed download to show: the server's record of it, which survives a
   *  restart, or the job this page just watched fail on a server too old to
   *  keep one. */
  const downloadFailure = model.download_failure ?? lastFailure?.failure ?? null;
  const failedAt = model.download_failure ? new Date(model.download_failure.at) : null;
  const dismissDownloadFailure = () => {
    setFailure(model.id, null);
    if (model.download_failure) dismissFailure.mutate(model.id);
  };

  const [selfTest, setSelfTest] = useState<ModelSelfTest | null>(null);
  const [testing, setTesting] = useState(false);
  const runSelfTest = async () => {
    setTesting(true);
    setSelfTest(null);
    try {
      setSelfTest(await api.selfTestModel(model.id));
      void qc.invalidateQueries({ queryKey: ["models"] });
    } catch (exc) {
      setSelfTest({
        model: model.id,
        ok: false,
        device: t.unknownDevice,
        elapsed_s: 0,
        rendered_s: null,
        error: exc instanceof Error ? exc.message : t.selfTestNotStarted,
      });
    } finally {
      setTesting(false);
    }
  };

  /** Gate guidance stays up until the weights are here: a set token does not
   *  mean the licence was accepted, and that combination still 403s. */
  const needsGateSetup = model.status === "not_installed" || model.status === "error";
  /** An opt-in catalogue model that is only in the list because it was
   *  switched on, with nothing on disk: it can be taken back out. */
  const removable = entry && !entry.always_on && entry.enabled && !entry.on_disk;

  return (
    <div className="space-y-5 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <ModelStatusPill browser={Boolean(model.browser_bytes)} status={model.status} runtimeOutdated={model.runtime_outdated} />
        {entry && !entry.verified && <UnverifiedTag />}
        <div className="ml-auto flex gap-1.5">
          {(can.load || can.unload) && (model.task === "gen" || model.task === "tts") && (
            <Button size="sm" variant="ghost" onClick={() => void runSelfTest()} disabled={testing}>
              <ActivityIcon className={cn(testing && "animate-pulse")} />
              {testing ? t.testing : t.selfTest}
            </Button>
          )}
          <ModelPrimaryAction model={model} downloading={downloading} />
        </div>
      </div>

      {downloading && (
        <div className="space-y-1.5">
          <div className="text-muted-foreground flex items-center justify-between text-xs">
            <span className="truncate">{job?.message ?? busyLabel}</span>
            <span className="readout">{progressPct}%</span>
          </div>
          <Progress value={progressPct} aria-label={model.name} />
        </div>
      )}

      {selfTest && (
        <p
          className={cn(
            "rounded-lg px-3 py-2 text-xs leading-relaxed ring-1 ring-inset",
            selfTest.ok ? "bg-ok/10 ring-ok/30" : "bg-danger/10 ring-danger/30",
          )}
          role="status"
        >
          {selfTest.ok
            ? fmt(t.selfTestPassed, {
                rendered: selfTest.rendered_s?.toFixed(1) ?? "?",
                elapsed: selfTest.elapsed_s.toFixed(1),
                device: selfTest.device,
              })
            : selfTest.error != null
              ? fmt(t.selfTestFailed, { device: selfTest.device, error: selfTest.error })
              : fmt(t.selfTestFailedUnknown, { device: selfTest.device })}
        </p>
      )}

      {(downloadFailure || lastFailure) && !downloading && (
        <FailureCard
          compact
          failure={downloadFailure}
          error={lastFailure?.error ?? t.downloadFailed}
          context={
            failedAt && !Number.isNaN(failedAt.getTime())
              ? fmt(t.downloadingModelAt, {
                  model: model.name,
                  date: failedAt.toLocaleString(appIntl(), { dateStyle: "medium", timeStyle: "short" }),
                })
              : fmt(t.downloadingModel, { model: model.name })
          }
          onRetry={can.repair || can.download ? dl.start : undefined}
          retryLabel={model.status === "incomplete" ? all.actions.repair : undefined}
          onDismiss={dismissDownloadFailure}
        />
      )}
      {model.status === "error" && model.error && !lastFailure && !downloadFailure && (
        <FailureCard compact failure={model.failure} error={model.error} context={model.name} />
      )}

      {model.status === "incomplete" && (
        <Notice>
          <TriangleAlertIcon className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          <p className="leading-relaxed">
            {t.incomplete}
          </p>
        </Notice>
      )}

      {model.gated && needsGateSetup && (
        <Notice>
          <KeyRoundIcon className="text-warn mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          <div className="text-foreground/90 space-y-1.5 leading-relaxed">
            <p>
              {rich(t.gated, { em: (c) => <em>{c}</em> })}
            </p>
            <ol className="ml-4 list-decimal space-y-1">
              <li>
                {rich(
                  t.gatedAccept,
                  {
                    repo: (c) => (
                      <a
                        href={`https://huggingface.co/${model.hf_repo}`}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="font-medium underline underline-offset-4"
                      >
                        {c}
                      </a>
                    ),
                  },
                  { repo: model.hf_repo },
                )}
              </li>
              <li>
                {rich(hfTokenSet ? t.gatedTokenDone : t.gatedToken, {
                  settings: (c) => (
                    <Link to="/settings" className="font-medium underline underline-offset-4">
                      {c}
                    </Link>
                  ),
                })}
              </li>
            </ol>
          </div>
        </Notice>
      )}

      {model.status === "needs_runtime" && (
        <Notice>
          <TriangleAlertIcon className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          {model.auto_installable !== false && model.runtime_outdated ? (
            <div className="min-w-0 flex-1 space-y-2.5 leading-relaxed">
              <p>
                {model.min_runtime_version
                  ? fmt(t.needsNewerRuntime, { version: model.min_runtime_version })
                  : t.needsNewerRuntimeUnknown}
              </p>
              <AudioCppRuntimeInstall update />
            </div>
          ) : model.auto_installable !== false ? (
            <div className="min-w-0 flex-1 space-y-2.5 leading-relaxed">
              <p>
                {fmt(t.needsRuntime, { model: model.name })}
              </p>
              <AudioCppRuntimeInstall />
            </div>
          ) : (
            <div className="space-y-2 leading-relaxed">
              <p>
                {model.manual_install_reason ??
                  fmt(t.needsVirtualenv, { model: model.name })}
              </p>
              {model.install_command && (
                <code className="bg-muted/60 text-foreground/80 block overflow-x-auto rounded px-2 py-1 text-[11px]">
                  {model.install_command}
                </code>
              )}
              <p>
                {rich(t.setupGuide, {
                  guide: (c) => (
                    <a
                      href={repoFile("docs/MODELS.md")}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="text-foreground underline underline-offset-2"
                    >
                      {c}
                    </a>
                  ),
                })}
              </p>
            </div>
          )}
        </Notice>
      )}

      <p className="text-muted-foreground text-sm leading-relaxed">{model.description}</p>

      <Section title={t.licence}>
        <LicensePanel license={model.license} />
      </Section>

      <Section title={t.specs}>
        <dl className="space-y-1">
          <Fact label={t.vramEstimate} value={can.isEndpoint ? all.remote : formatMb(model.vram_estimate_mb)} />
          <Fact label={t.maxDuration} value={`${model.max_duration_s}s`} />
          <Fact label={t.sampleRate} value={can.isEndpoint ? "—" : formatHz(model.sample_rate)} />
          <Fact label={t.channels} value={model.channels === 2 ? t.stereo : t.mono} />
        </dl>
      </Section>

      {model.params.length > 0 && (
        <Section title={t.settings}>
          <ul className="flex flex-wrap gap-1.5">
            {model.params.map((p) => (
              <li key={p.name} title={p.info ?? undefined} className="bg-muted rounded-full px-2.5 py-0.5 text-xs">
                {p.label}
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title={t.files}>
        {can.isEndpoint ? (
          <p className="text-muted-foreground text-xs">{t.endpointNote}</p>
        ) : (
          <a
            href={`https://huggingface.co/${model.hf_repo}`}
            target="_blank"
            rel="noreferrer noopener"
            className="readout text-muted-foreground hover:text-foreground focus-visible:ring-ring inline-flex max-w-full items-center gap-1 rounded underline underline-offset-4 focus-visible:ring-2 focus-visible:outline-none"
          >
            <span className="truncate">{model.hf_repo}</span>
            <ExternalLinkIcon className="size-3 shrink-0" aria-hidden="true" />
          </a>
        )}
      </Section>

      {(can.remove || removable) && (
        <div className="border-border flex flex-wrap gap-2 border-t pt-4">
          {can.remove && (
            <Button variant="destructive" size="sm" onClick={() => useModelDetailStore.setState({ confirm: "delete", confirmFor: model.id })} disabled={remove.isPending}>
              <Trash2Icon />
              {t.deleteWeights}
            </Button>
          )}
          {removable && (
            <Button
              variant="outline"
              size="sm"
              disabled={setEnabled.isPending}
              onClick={() => setEnabled.mutate({ entry, enabled: false, catalog: catalog ?? [] })}
            >
              <MinusIcon />
              {t.removeFromList}
            </Button>
          )}
        </div>
      )}

      <Dialog open={confirm !== null} onOpenChange={(o) => !o && setConfirm(null)}>
        <DialogContent className="sm:max-w-md">
          {confirm === "download" ? (
            <>
              <DialogHeader>
                <DialogTitle>{t.nonCommercialTitle}</DialogTitle>
                <DialogDescription asChild>
                  <div className="space-y-2 text-sm">
                    <p>
                      {rich(
                        t.nonCommercialBody,
                        { license: (c) => <span className="text-foreground font-medium">{c}</span> },
                        { model: model.name, license: model.license.name },
                      )}
                    </p>
                    {model.license.note && <p>{model.license.note}</p>}
                    <LicenseChip license={model.license} />
                  </div>
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button variant="outline" onClick={() => setConfirm(null)}>
                  {shared.cancel}
                </Button>
                <Button
                  onClick={() => {
                    setConfirm(null);
                    dl.start();
                  }}
                >
                  {t.nonCommercialConfirm}
                </Button>
              </DialogFooter>
            </>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle>{t.deleteTitle}</DialogTitle>
                <DialogDescription>
                  {fmt(t.deleteBody, { model: model.name })}
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button variant="outline" onClick={() => setConfirm(null)}>
                  {shared.cancel}
                </Button>
                <Button
                  variant="destructive"
                  onClick={() => {
                    remove.mutate(model.id);
                    setConfirm(null);
                  }}
                >
                  {t.deleteWeights}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

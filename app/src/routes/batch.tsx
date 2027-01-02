/** The same changes to many sounds, or to a folder of files: choose them, and
 *  then a row for each as it is done. */

import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

import { PageHeading } from "@/components/page-heading";
import { EmptyState } from "@/components/empty-state";
import { FolderPickerDialog } from "@/components/folder-picker";
import { RichPicker } from "@/components/rich-picker";
import { PresetPicker } from "@/components/sound-export-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { useJobStream } from "@/hooks/use-job-stream";
import { count, useText } from "@/i18n/app";
import { exportText } from "@/i18n/en/app/export";
import { libraryText } from "@/i18n/en/app/library";
import { sharedText } from "@/i18n/en/app/shared";
import { fmt } from "@/i18n/format";
import { errorMessage } from "@/lib/api";
import { batchResult, useStartBatch, type BatchItem, type BatchRequest } from "@/lib/batch";
import { AlertTriangleIcon, CheckIcon, DownloadIcon, FolderOpenIcon, Loader2Icon, MinusIcon, XIcon } from "@/lib/icons";
import { useCan, useCancelJob } from "@/lib/queries";
import { soundExportApi, useExportPresets } from "@/lib/sound-export";

/** Where the library puts what was ticked there. */
export interface BatchState {
  sound_ids?: string[];
}

export function BatchPage() {
  const t = useText(libraryText).batch;
  const [params, setParams] = useSearchParams();
  const job = params.get("job");
  return (
    <div className="max-w-2xl space-y-5">
      <PageHeading title={t.title} />
      {job ? <Running key={job} id={job} /> : <Setup onStart={(id) => setParams({ job: id }, { replace: true })} />}
    </div>
  );
}

/* ---------------------------------------------------------------- choose */

const STEMS = ["all", "vocals", "vocalsAndRest"] as const;
type Stems = (typeof STEMS)[number];
const keepOf: Record<Stems, { keep: string[]; rest: "discard" | "merge" } | null> = {
  all: null,
  vocals: { keep: ["vocals"], rest: "discard" },
  vocalsAndRest: { keep: ["vocals"], rest: "merge" },
};

/** The server's range. */
const LUFS = { min: -40, max: -5 };
const MAX_SOUNDS = 500;

function Setup({ onStart }: { onStart: (job: string) => void }) {
  const t = useText(libraryText).batch;
  const shared = useText(sharedText);
  const can = useCan();
  const { state } = useLocation();
  const navigate = useNavigate();
  const [ids, setIds] = useState((state as BatchState | null)?.sound_ids ?? []);
  const [folder, setFolder] = useState("");
  const [browsing, setBrowsing] = useState(false);
  const [repair, setRepair] = useState(false);
  const [trim, setTrim] = useState(false);
  const [loudness, setLoudness] = useState(false);
  const [lufs, setLufs] = useState("-16");
  const [split, setSplit] = useState(false);
  const [stems, setStems] = useState<Stems>("all");
  const [save, setSave] = useState<"library" | "files">("library");
  const [presetId, setPresetId] = useState("godot");
  const presets = useExportPresets();
  const start = useStartBatch();

  if (!ids.length && !can.filesystem) {
    return (
      <EmptyState
        title={t.nothingPicked}
        action={
          <Button variant="outline" asChild>
            <Link to="/library">{t.library}</Link>
          </Button>
        }
      />
    );
  }

  const target = Number(lufs);
  const badLufs = loudness && !split && !(lufs.trim() && target >= LUFS.min && target <= LUFS.max);
  const steps = split || repair || trim || loudness;
  const preset = presets.data?.find((p) => p.id === presetId) ?? presets.data?.[0];
  const problem =
    start.error ? errorMessage(start.error) : ids.length > MAX_SOUNDS ? fmt(t.tooMany, { max: MAX_SOUNDS }) : badLufs ? fmt(t.loudnessRange, LUFS) : save === "files" ? (presets.isError ? errorMessage(presets.error) : preset?.problem) : null;
  const ready =
    (ids.length > 0 || folder.trim() !== "") && ids.length <= MAX_SOUNDS && !badLufs && (save === "files" ? Boolean(preset && !preset.problem) : steps);

  const run = (): void => {
    const body: BatchRequest = {
      ...(ids.length ? { sound_ids: ids } : { folder: folder.trim() }),
      repair: repair && !split,
      trim: trim && !split,
      loudness_lufs: loudness && !split ? target : null,
      split: split ? { stems: keepOf[stems] } : null,
      ...(save === "files" ? { save, preset_id: preset!.id } : { save }),
    };
    start.mutate(body, { onSuccess: (job) => onStart(job.id) });
  };
  /** A change clears what the last try said. */
  const set =
    <T,>(change: (value: T) => void) =>
    (value: T): void => {
      start.reset();
      change(value);
    };

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (ready && !start.isPending) run();
      }}
    >
      {ids.length ? (
        <div className="flex items-center gap-2">
          <span>{count(shared.sounds, ids.length)}</span>
          {can.filesystem && (
            <Button type="button" variant="ghost" size="sm" onClick={() => {
                set(setIds)([]);
                // Or a reload brings them back.
                navigate(".", { replace: true, state: null });
              }}
            >
              {t.useFolder}
            </Button>
          )}
        </div>
      ) : (
        <div className="grid gap-1.5">
          <Label htmlFor="batch-folder">{t.folder}</Label>
          <div className="flex gap-2">
            <Input id="batch-folder" value={folder} spellCheck={false} onChange={(e) => set(setFolder)(e.target.value)} />
            <Button type="button" variant="outline" onClick={() => setBrowsing(true)}>
              <FolderOpenIcon />
              {t.browse}
            </Button>
          </div>
          <FolderPickerDialog open={browsing} onOpenChange={setBrowsing} initialPath={folder} onSelect={set(setFolder)} />
        </div>
      )}

      <div className="divide-border border-border divide-y rounded-lg border">
        <Step label={t.repair} checked={repair && !split} disabled={split} onChange={set(setRepair)} />
        <Step label={t.trim} checked={trim && !split} disabled={split} onChange={set(setTrim)} />
        <Step label={t.loudness} checked={loudness && !split} disabled={split} onChange={set(setLoudness)}>
          <Input
            aria-label={t.targetLoudness}
            inputMode="decimal"
            className="w-20 text-right"
            aria-invalid={badLufs || undefined}
            value={lufs}
            onChange={(e) => set(setLufs)(e.target.value)}
          />
          <span className="text-muted-foreground text-sm">LUFS</span>
        </Step>
        <Step label={t.split} checked={split} onChange={set(setSplit)}>
          <div className="w-44">
            <Choice label={t.split} options={STEMS} textOf={(s) => t.stems[s]} value={stems} onChange={setStems} />
          </div>
        </Step>
      </div>

      <div className="grid items-end gap-3 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <span className="text-sm">{t.saveTo}</span>
          <Choice label={t.saveTo} options={["library", "files"] as const} textOf={(s) => t[s]} value={save} onChange={set(setSave)} />
        </div>
        {save === "files" &&
          !presets.isError &&
          (presets.data ? (
            <PresetPicker presets={presets.data} value={preset?.id ?? null} onChange={set(setPresetId)} />
          ) : (
            <Skeleton className="h-12 w-full" />
          ))}
      </div>

      {problem && (
        <p role="alert" className="text-destructive break-words">
          {problem}
        </p>
      )}

      <Button type="submit" disabled={!ready || start.isPending}>
        {start.isPending && <Loader2Icon className="animate-spin" />}
        {t.start}
      </Button>
    </form>
  );
}

function Step({
  label,
  checked,
  disabled,
  onChange,
  children,
}: {
  label: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (on: boolean) => void;
  /** Its setting, shown while it is on. */
  children?: ReactNode;
}) {
  return (
    <div className="flex min-h-14 flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2">
      <Label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 font-normal">
        <Switch checked={checked} disabled={disabled} onCheckedChange={onChange} />
        {label}
      </Label>
      {checked && children && <div className="flex items-center gap-2">{children}</div>}
    </div>
  );
}

function Choice<T extends string>({
  label,
  options,
  textOf,
  value,
  onChange,
}: {
  label: string;
  options: readonly T[];
  textOf: (value: T) => string;
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <RichPicker
      groups={[{ items: options.map((value) => ({ value })) }]}
      value={value}
      onChange={(_, o) => onChange(o.value)}
      keyOf={(o) => o.value}
      textOf={(o) => textOf(o.value)}
      renderItem={(o) => <span className="block truncate text-sm">{textOf(o.value)}</span>}
      placeholder={label}
      ariaLabel={label}
    />
  );
}

/* ------------------------------------------------------------------- run */

function Running({ id }: { id: string }) {
  const t = useText(libraryText).batch;
  const files = useText(exportText).dialog;
  const can = useCan();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { job, error, active } = useJobStream(id);
  const cancel = useCancelJob();
  // A split can go on until the song it is on is done.
  const stopping = cancel.isPending || cancel.isSuccess;
  const result = batchResult(job);
  const over = job !== null && !active;
  useEffect(() => {
    if (over) void qc.invalidateQueries({ queryKey: ["sounds"] });
  }, [over, qc]);

  const again = (
    <Button variant="outline" onClick={() => navigate("/library/batch")}>
      {t.another}
    </Button>
  );
  // Jobs are kept until Mirli restarts.
  if (error && !over) return <EmptyState tone="error" title={t.gone} action={again} />;
  if (!job) return <Skeleton className="h-40 w-full" />;
  if (job.status === "error") {
    return (
      <EmptyState tone="error" title={t.failed} action={again}>
        {job.error}
      </EmptyState>
    );
  }

  const items = result?.items ?? [];
  const tally = (status: BatchItem["status"]): number => items.filter((i) => i.status === status).length;
  const [failed, unchanged] = [tally("failed"), tally("unchanged")];
  const url = over && result?.export ? soundExportApi.downloadUrl(result.export.id) : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {/* Spoken at the end only, not at each of 500 files. */}
        <p role={over ? "status" : undefined} className="mr-auto">
          {over ? (
            [
              ...(job.status === "cancelled" ? [t.stopped] : []),
              count(t.done, tally("done")),
              ...(unchanged ? [count(t.unchangedCount, unchanged)] : []),
              ...(failed ? [count(t.failedCount, failed)] : []),
            ].join(" · ")
          ) : job.status === "queued" ? (
            t.waiting
          ) : (
            fmt(t.progress, { done: tally("done") + unchanged + failed, total: items.length })
          )}
        </p>
        {over ? (
          <>
            {again}
            {url && (
              <Button variant="outline" asChild>
                <a href={url} download>
                  <DownloadIcon />
                  {files.downloadZip}
                </a>
              </Button>
            )}
            {result?.export && can.reveal && (
              <Button
                onClick={() => void soundExportApi.reveal(result.export!.id).catch(() => toast.error(files.openFolderFailed))}
              >
                <FolderOpenIcon />
                {files.openFolder}
              </Button>
            )}
          </>
        ) : (
          <Button variant="outline" disabled={stopping} onClick={() => cancel.mutate(id)}>
            {stopping ? <Loader2Icon className="animate-spin" /> : <XIcon />}
            {stopping ? t.stopping : t.stop}
          </Button>
        )}
      </div>
      {!over && <Progress value={job.progress * 100} />}
      <ul aria-label={t.results} className="divide-border border-border divide-y rounded-lg border empty:hidden">
        {items.map((item, i) => (
          <Row key={i} item={item} over={over} />
        ))}
      </ul>
    </div>
  );
}

const ICONS: Record<BatchItem["status"], ReactNode> = {
  waiting: null,
  running: <Loader2Icon className="text-primary animate-spin" />,
  done: <CheckIcon className="text-primary" />,
  unchanged: <MinusIcon className="text-muted-foreground" />,
  failed: <AlertTriangleIcon className="text-destructive" />,
};

function Row({ item, over }: { item: BatchItem; over: boolean }) {
  const t = useText(libraryText).batch;
  const shared = useText(sharedText);
  const did = [
    ...(item.repaired ? [count(t.repairedCount, item.repaired)] : []),
    ...(item.trimmed_s ? [fmt(t.trimmed, { seconds: item.trimmed_s.toFixed(2) })] : []),
    ...(item.lufs === null ? [] : [`${item.lufs} LUFS`]),
    ...(item.files.length ? [item.files.join(", ")] : []),
    ...(item.sounds.length > 1 ? [count(shared.sounds, item.sounds.length)] : []),
  ].join(" · ");
  const detail = {
    waiting: over ? t.notDone : "",
    running: "",
    done: did,
    unchanged: t.unchanged,
    failed: item.error ?? "",
  }[item.status];
  // One result opens; several stems are on the page of the sound they're from.
  const to = item.status !== "done" || !item.sounds.length ? null : item.sounds.length === 1 || !item.sound_id ? item.sounds[0] : item.sound_id;
  return (
    <li className="flex items-start gap-3 px-3 py-2">
      <span className="mt-0.5 grid size-4 shrink-0 place-items-center [&_svg]:size-4">{ICONS[item.status]}</span>
      {item.status === "running" && <span className="sr-only">{t.rowRunning}</span>}
      {item.status === "done" && <span className="sr-only">{t.rowDone}</span>}
      <div className="min-w-0 flex-1">
        {to ? (
          <Link to={`/sounds/${to}`} className="block truncate text-sm font-medium hover:underline">
            {item.name}
          </Link>
        ) : (
          <span className="block truncate text-sm font-medium">{item.name}</span>
        )}
        {detail && (
          <span className={`block text-sm break-words ${item.status === "failed" ? "text-destructive" : "text-muted-foreground"}`}>
            {detail}
          </span>
        )}
      </div>
    </li>
  );
}

/** Video dubbing: the dubs made so far, and a place to drop a new video or a subtitle file. */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";

import { ConfirmDialog, type Confirmation } from "@/components/dub/confirm-dialog";
import { LanguagesSelect } from "@/components/dub/languages-select";
import { languageInfo, languageOption } from "@/components/dub/model";
import { useDubPrefs } from "@/components/dub/prefs";
import { isSubtitles, languageOfFile, readSubtitles, SUBTITLE_ACCEPT } from "@/components/dub/subtitle-file";
import { EmptyState } from "@/components/empty-state";
import { FailureCard } from "@/components/failure-card";
import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useJobStream } from "@/hooks/use-job-stream";
import { errorMessage } from "@/lib/api";
import { dubApi, dubMedia, installNeed, videoType, type Dub, type DubNeed, type DubSetup, type DubSummary } from "@/lib/dub-api";
import { formatClock } from "@/lib/format";
import { CaptionsIcon, CheckIcon, DownloadIcon, Loader2Icon, Trash2Icon, UploadIcon, XIcon } from "@/lib/icons";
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

/** Value of "find out what is spoken" in the language picker. */
const DETECT = "detect";

/** Choose the languages, then add the video. A subtitle file waits to be told its language. */
function AddDub({ setup, canRun }: { setup: DubSetup; canRun: boolean }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const picker = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [subtitles, setSubtitles] = useState<{ file: File; language: string | null } | null>(null);
  /** Of the video being read; null once it is being stored. */
  const [read, setRead] = useState<number | null>(null);
  const stop = useRef<AbortController | null>(null);
  const prefs = useDubPrefs();
  // What was remembered may no longer be offered.
  const from = setup.inputs.some((l) => l.code === prefs.from) ? prefs.from : null;
  const into = prefs.into.filter((code) => setup.outputs.some((l) => l.code === code));

  const open = (dub: Dub) => {
    void qc.invalidateQueries({ queryKey: ["dubs"] });
    navigate(`/dubs/${dub.id}`);
  };
  /** The dub is there by now, so one that can't start is still opened. */
  const start = async (dub: Dub) => {
    if (canRun) await dubApi.prepare(dub.id).catch((error: unknown) => toast.error(errorMessage(error)));
    return dub;
  };
  const add = useMutation({
    mutationFn: async (file: File) => {
      if (!videoType(file)) throw new Error("Use an MP4 or MOV video, or an SRT or VTT file.");
      if (!into.length) throw new Error("Choose a language to dub into.");
      const { signal } = (stop.current = new AbortController());
      setRead(0);
      const { readVideo } = await import("@/lib/dub-video");
      const sound = await readVideo(file, setup.max_duration_s, {
        signal,
        onProgress: (fraction) => setRead(Math.floor(fraction * 100)),
      });
      signal.throwIfAborted();
      setRead(null);
      return await start(await dubApi.create(file, sound, { languages: into, source_language: from }, signal));
    },
    onSuccess: open,
    onError: (error) => {
      if (!stop.current?.signal.aborted) toast.error(errorMessage(error));
    },
    onSettled: () => {
      stop.current = null;
      setRead(null);
    },
  });
  const voice = useMutation({
    mutationFn: async ({ file, language }: { file: File; language: string }) =>
      await start(
        await dubApi.createFromSubtitles({
          name: file.name.replace(/(\.[a-z]{2,3})?\.[^.]+$/i, "") || file.name,
          file_name: file.name,
          text: await readSubtitles(file, language),
          language,
          languages: into,
        }),
      ),
    onSuccess: open,
    onError: (error) => toast.error(errorMessage(error)),
  });
  const pending = add.isPending || voice.isPending;
  // Leaving the page before the video is stored stops it.
  useEffect(() => () => stop.current?.abort(), []);

  const take = (files: FileList | null) => {
    const file = files?.[0];
    if (!file || pending) return;
    if (!isSubtitles(file)) return add.mutate(file);
    const known = setup.text_languages.some((l) => l.code === prefs.from) ? prefs.from : null;
    setSubtitles({ file, language: languageOfFile(file.name, setup.text_languages) ?? known });
  };
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="min-w-0 space-y-1.5">
          <Label>From</Label>
          {subtitles ? (
            <Combobox
              aria-label="From"
              searchPlaceholder="Search languages"
              className="pointer-coarse:h-11"
              value={subtitles.language}
              disabled={pending}
              options={setup.text_languages.map(languageOption)}
              onChange={(language) => setSubtitles({ ...subtitles, language })}
            />
          ) : (
            <Combobox
              aria-label="From"
              searchPlaceholder="Search languages"
              className="pointer-coarse:h-11"
              value={from ?? DETECT}
              disabled={pending}
              options={[{ value: DETECT, label: "Detect" }, ...setup.inputs.map(languageOption)]}
              onChange={(code) => prefs.setFrom(code === DETECT ? null : code)}
            />
          )}
        </div>
        <div className="min-w-0 space-y-1.5">
          <Label htmlFor="dub-into">Into</Label>
          <LanguagesSelect
            id="dub-into"
            aria-label="Into"
            languages={setup.outputs}
            value={into}
            disabled={pending}
            onChange={prefs.setInto}
          />
        </div>
      </div>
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
          accept={`video/mp4,video/quicktime,.mp4,.m4v,.mov,${SUBTITLE_ACCEPT}`}
          className="sr-only"
          tabIndex={-1}
          aria-label="Video or subtitles"
          onChange={(e) => {
            take(e.target.files);
            e.target.value = "";
          }}
        />
        {subtitles ? (
          <>
            <div className="flex max-w-full items-center gap-2 text-sm">
              <CaptionsIcon className="size-4 shrink-0" aria-hidden="true" />
              <span className="min-w-0 truncate">{subtitles.file.name}</span>
              <Button
                variant="ghost"
                size="icon-sm"
                className="pointer-coarse:size-11"
                aria-label={`Remove ${subtitles.file.name}`}
                disabled={pending}
                onClick={() => setSubtitles(null)}
              >
                <XIcon />
              </Button>
            </div>
            <Button
              size="lg"
              disabled={pending || !into.length || !subtitles.language}
              onClick={() => voice.mutate({ file: subtitles.file, language: subtitles.language! })}
            >
              {voice.isPending && <Loader2Icon className="animate-spin" />}
              Dub these subtitles
            </Button>
          </>
        ) : (
          <>
            <Button size="lg" disabled={pending || !into.length} onClick={() => picker.current?.click()}>
              {add.isPending ? <Loader2Icon className="animate-spin" /> : <UploadIcon />}
              {!add.isPending ? "Add a video or subtitles" : read === null ? "Saving the video…" : "Reading the video…"}
            </Button>
            {read !== null ? (
              <div className="flex w-full max-w-xs items-center gap-3">
                <Progress value={read} className="h-1" aria-label="Reading the video" />
                <Button variant="ghost" size="sm" className="pointer-coarse:h-11" onClick={() => stop.current?.abort()}>
                  Cancel
                </Button>
              </div>
            ) : (
              <p className="text-muted-foreground text-xs">
                MP4, MOV, SRT or VTT, up to {Math.round(setup.max_duration_s / 60)} min
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/** Languages named on a dub's row; the rest are a number. */
const NAMED = 3;

function DubRow({ dub, setup, onDelete }: { dub: DubSummary; setup: DubSetup | undefined; onDelete: () => void }) {
  const named = dub.languages.slice(0, NAMED);
  return (
    <li className="flex items-center gap-3 py-2">
      <Link to={`/dubs/${dub.id}`} className="hover:bg-muted/50 flex min-w-0 flex-1 items-center gap-3 rounded-md px-2 py-1.5">
        {dub.video_ready ? (
          <video
            src={`${dubMedia.video(dub.id)}#t=1`}
            muted
            playsInline
            preload="metadata"
            tabIndex={-1}
            aria-hidden="true"
            className="bg-dusk pointer-events-none h-10 w-16 shrink-0 rounded-sm object-cover"
          />
        ) : (
          <span className="bg-muted text-muted-foreground flex h-10 w-16 shrink-0 items-center justify-center rounded-sm">
            {!dub.has_video && <CaptionsIcon className="size-4" aria-hidden="true" />}
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium">{dub.name}</span>
          <span className="readout text-muted-foreground flex flex-wrap items-center gap-x-1.5">
            <span>{formatClock(dub.duration_s)} ·</span>
            {dub.lines === 0 && <span>Not transcribed ·</span>}
            {named.map(({ code, spoken }, i) => (
              <span key={code} className="inline-flex items-center gap-1">
                {languageInfo(setup, code).name}
                {dub.lines > 0 &&
                  (spoken >= dub.lines ? (
                    <CheckIcon className="text-ok size-3.5" role="img" aria-label="Spoken" />
                  ) : (
                    ` ${spoken}/${dub.lines}`
                  ))}
                {i < named.length - 1 && " ·"}
              </span>
            ))}
            {dub.languages.length > NAMED && <span>+{dub.languages.length - NAMED}</span>}
          </span>
        </span>
      </Link>
      <Button variant="ghost" size="icon" className="pointer-coarse:size-11" aria-label={`Delete ${dub.name}`} onClick={onDelete}>
        <Trash2Icon />
      </Button>
    </li>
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
  const [ask, setAsk] = useState<Confirmation | null>(null);
  const missing = setup.data?.needs.some((n) => !n.ready) ?? false;

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      <h1 className="font-display text-4xl leading-none font-extrabold tracking-[0.01em] uppercase">Video dubbing</h1>
      {setup.isError ? (
        <FailureCard error={errorMessage(setup.error)} onRetry={() => void setup.refetch()} />
      ) : setup.data ? (
        <>
          <AddDub setup={setup.data} canRun={!missing} />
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
            <DubRow
              key={d.id}
              dub={d}
              setup={setup.data}
              onDelete={() =>
                setAsk({
                  title: `Delete ${d.name}?`,
                  description: d.has_video ? "Deletes the video, its lines and its takes." : "Deletes its lines and its takes.",
                  action: "Delete",
                  onConfirm: () => remove.mutate(d.id),
                })
              }
            />
          ))}
        </ul>
      ) : (
        list.data && <EmptyState title="No dubs yet" size="sm" />
      )}
      <ConfirmDialog ask={ask} onClose={() => setAsk(null)} />
    </div>
  );
}

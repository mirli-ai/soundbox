/**
 * Exporting a story to a file that downloads: its video, or its tracks as
 * stems. The whole video is written by the server, which
 * copies the picture untouched. A region starts between key frames, so the
 * server mixes its sound and this browser encodes its picture.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { JobResult } from "@/components/voice-shared";
import { useJobStream } from "@/hooks/use-job-stream";
import { getText, useText } from "@/i18n/app";
import { exportText } from "@/i18n/en/app/export";
import { timelineText } from "@/i18n/en/app/timeline";
import { api, type Job, type MasterSettings, type StoryVideo, type VideoExport } from "@/lib/api";
import { onServersComputer } from "@/lib/desktop";
import { formatBytes, formatDuration } from "@/lib/format";
import { AudioLinesIcon, DownloadIcon, FilmIcon, FolderOpenIcon, XIcon } from "@/lib/icons";
import { useCan } from "@/lib/queries";

export interface Region {
  start: number;
  end: number;
}

interface Finished {
  url: string;
  name: string;
  size_bytes: number;
  duration_s: number;
  /** Where it was written, when that is a folder on this computer. */
  path?: string;
  stems?: boolean;
}

export interface VideoExportRun {
  /** Something is being exported. */
  active: boolean;
  job: Job | null;
  error: string | null;
  /** Encoding the picture of a region, 0 to 1. */
  encoding: number | null;
  finished: Finished | null;
  start: (mastering: MasterSettings | null, region: Region | null) => void;
  startStems: () => void;
  dismiss: () => void;
}

const fileStem = (title: string): string => title.replace(/[\\/:*?"<>|]+/g, "").trim() || "video";

function download({ url, name }: Finished): void {
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export function useVideoExport(storyId: string, title: string, video: StoryVideo | null): VideoExportRun {
  const [jobId, setJobId] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [encoding, setEncoding] = useState<number | null>(null);
  const [finished, setFinished] = useState<Finished | null>(null);
  const stream = useJobStream(jobId);
  // On the same computer, the file goes straight to the exports folder.
  const keep = useCan().reveal && onServersComputer();
  /** What the running export is of: both can change while it runs. */
  const asked = useRef<{ region: Region | null; video: StoryVideo | null; title: string; kept: boolean } | null>(null);

  // A region's file lives in memory for as long as its row is up.
  const held = finished?.url.startsWith("blob:") ? finished.url : null;
  useEffect(() => (held ? () => URL.revokeObjectURL(held) : undefined), [held]);

  const start = (mastering: MasterSettings | null, region: Region | null): void => {
    if (!video) return;
    const kept = keep && !region;
    asked.current = { region, video, title, kept };
    follow(
      api.exportVideo(storyId, {
        mastering,
        region: region ? { from_s: region.start, to_s: region.end } : null,
        // The dialog said so.
        without_original: video.audio === "pending",
        keep: kept,
      }),
    );
  };
  const startStems = (): void => {
    asked.current = { region: null, video: null, title, kept: false };
    // The dialog said so.
    follow(api.exportStems(storyId, { without_original: video?.audio === "pending" }));
  };
  const follow = (request: Promise<{ job_id: string }>): void => {
    setFinished(null);
    setJobId(null);
    setStarting(true);
    request
      .then(
        ({ job_id }) => setJobId(job_id),
        (error: Error) => toast.error(error.message || getText(timelineText).videoExport.startFailed),
      )
      .finally(() => setStarting(false));
  };

  const done = stream.job?.status === "done" ? stream.job : null;
  const handled = useRef<string | null>(null);
  // Leaving the story stops the encoding: nobody is there to take the file.
  const encoder = useRef<AbortController | null>(null);
  useEffect(() => () => encoder.current?.abort(), []);
  const finish = useCallback((file: Finished): void => {
    setFinished(file);
    if (!file.path) download(file);
    const t = getText(timelineText).videoExport;
    toast.success(file.stems ? t.stemsExported : t.exported);
  }, []);
  useEffect(() => {
    const ask = asked.current;
    if (!done || !ask || handled.current === done.id) return;
    handled.current = done.id;
    const made = (done.result?.export ?? null) as VideoExport | null;
    const { region, video: picture } = ask;
    if (!region || !picture) {
      if (made) {
        const ext = made.file_name.slice(made.file_name.lastIndexOf("."));
        finish({
          url: made.url,
          name: ask.kept
            ? made.path.split(/[\\/]/).pop()!
            : `${fileStem(ask.title)}${made.kind === "stems" ? " stems" : ""}${ext}`,
          path: ask.kept ? made.path : undefined,
          size_bytes: made.size_bytes,
          duration_s: made.duration_s,
          stems: made.kind === "stems",
        });
      }
      return;
    }
    const { signal } = (encoder.current = new AbortController());
    setEncoding(0);
    void (async () => {
      try {
        const { exportRegion } = await import("@/lib/video-file");
        const end = Math.min(region.end, picture.duration_s);
        const blob = await exportRegion(
          picture.url,
          made?.url ?? null,
          { from_s: region.start, to_s: end },
          setEncoding,
          signal,
        );
        if (signal.aborted) return;
        finish({
          url: URL.createObjectURL(blob),
          name: `${fileStem(ask.title)} ${stamp(region.start)}-${stamp(end)}.mp4`,
          size_bytes: blob.size,
          duration_s: end - region.start,
        });
      } catch (error) {
        if (signal.aborted) return;
        toast.error(error instanceof Error ? error.message : getText(timelineText).videoExport.failed);
        setJobId(null);
      } finally {
        setEncoding(null);
      }
    })();
  }, [done, finish]);

  return {
    active: starting || stream.active || encoding !== null,
    job: stream.job,
    error: stream.error,
    encoding,
    finished,
    start,
    startStems,
    dismiss: () => {
      setJobId(null);
      setFinished(null);
    },
  };
}

/** A time that is safe in a file name on Windows: "1.05" for 1:05. */
const stamp = (seconds: number): string => formatDuration(seconds).replace(/:/g, ".");

/** The export's row under the studio's bar: progress, then the file. */
export function VideoExportRow({ run }: { run: VideoExportRun }) {
  const t = useText(exportText).master;
  const encoding = useText(timelineText).videoExport.encoding;
  if (run.finished) {
    const file = run.finished;
    const Icon = file.stems ? AudioLinesIcon : FilmIcon;
    return (
      <div className="border-border/60 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border px-3 py-2">
        <Icon className="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
        <div className="min-w-0 flex-1 basis-48">
          <p className="flex items-baseline gap-2 text-sm">
            <span className="truncate font-medium">{file.name}</span>
            <span className="readout text-muted-foreground shrink-0 text-xs">
              {formatDuration(file.duration_s)} · {formatBytes(file.size_bytes)}
            </span>
          </p>
          <p className="text-muted-foreground truncate text-xs" title={file.path}>
            {file.path ? file.path.slice(0, -file.name.length - 1) : t.downloads}
          </p>
        </div>
        <div className="ml-auto flex items-center gap-1">
          <Button variant="outline" size="sm" onClick={() => download(file)}>
            <DownloadIcon />
            {t.download}
          </Button>
          {file.path && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => void api.revealVideoExport(file.url).catch(() => toast.error(t.folderFailed))}
            >
              <FolderOpenIcon />
              {t.showFile}
            </Button>
          )}
          <Button variant="ghost" size="icon-sm" aria-label={t.dismiss} onClick={run.dismiss}>
            <XIcon />
          </Button>
        </div>
      </div>
    );
  }
  if (run.encoding !== null) {
    return (
      <div className="border-border/60 space-y-2.5 rounded-xl border px-3 py-3">
        <div className="flex items-center justify-between gap-3 text-sm">
          <span className="font-medium">{encoding}</span>
          <span className="text-muted-foreground readout shrink-0">{Math.round(run.encoding * 100)}%</span>
        </div>
        <Progress value={run.encoding * 100} className="transition-[width]" />
      </div>
    );
  }
  return run.job ? <JobResult job={run.job} /> : null;
}

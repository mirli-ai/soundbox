/**
 * The book's export dialog: format, layout, chapters and mastering; an ACX
 * check with per-chapter numbers and fix hints; credits and a retail sample;
 * and the export history with downloads.
 *
 * Rendered by core's book header (`editor/book-header.tsx`).
 */

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckIcon,
  DownloadIcon,
  FileAudioIcon,
  GaugeIcon,
  HistoryIcon,
  Loader2Icon,
  MicIcon,
  Trash2Icon,
  TriangleAlertIcon,
  XIcon,
} from "@/lib/icons";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { count, useText } from "@/i18n/app";
import { audiobookText } from "@/i18n/en/app/audiobook";
import { audiobookFilesText } from "@/i18n/en/app/audiobook-files";
import { fmt } from "@/i18n/format";
import { errorMessage } from "@/lib/api";
import type { BookDetail } from "@/lib/audiobook-api";
import { abk, useBook } from "@/lib/audiobook-queries";
import type {
  ChapterQc,
  ExportFormat,
  ExportRequest,
  MasteringPresetId,
  QcCheck,
} from "@/lib/audiobook-types";
import { formatBytes, formatDuration, formatRelative } from "@/lib/format";
import { cn } from "@/lib/utils";

import { exportApi, type BookExportRecord, type FfmpegInfo } from "./api";

export interface ExportDialogProps {
  bookId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const ek = {
  ffmpeg: ["audiobook-ffmpeg"] as const,
  exports: (bookId: string) => [...abk.book(bookId), "exports"] as const,
};

/** Shown in capitals, which is how every language writes them. */
const FORMATS: ExportFormat[] = ["mp3", "m4b", "flac", "wav"];

const PRESETS: MasteringPresetId[] = ["acx", "podcast", "none"];

const NEEDS: Record<ExportFormat, keyof FfmpegInfo["encoders"] | null> = {
  wav: null,
  mp3: "mp3",
  flac: "flac",
  m4b: "aac",
};

function canEncode(format: ExportFormat, info: FfmpegInfo | undefined): boolean {
  const need = NEEDS[format];
  if (need === null) return true;
  return !!info?.available && info.encoders[need];
}

function useFfmpeg(enabled: boolean) {
  return useQuery({ queryKey: ek.ffmpeg, queryFn: () => exportApi.ffmpeg(), enabled, staleTime: 60_000 });
}

function useExports(bookId: string, enabled: boolean) {
  return useQuery({
    queryKey: ek.exports(bookId),
    queryFn: () => exportApi.listExports(bookId),
    enabled,
    refetchInterval: (q) =>
      q.state.data?.some((e) => e.status === "queued" || e.status === "running") ? 1000 : false,
  });
}

export function ExportDialog({ bookId, open, onOpenChange }: ExportDialogProps) {
  const t = useText(audiobookFilesText).export;
  const book = useBook(open ? bookId : null);
  const ffmpeg = useFfmpeg(open);
  const [tab, setTab] = useState("export");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] flex-col gap-3 sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{t.title}</DialogTitle>
          <DialogDescription>
            {t.about}
          </DialogDescription>
        </DialogHeader>
        {ffmpeg.data && !ffmpeg.data.available ? <FfmpegWarning info={ffmpeg.data} /> : null}
        {!book.data ? (
          <div className="text-muted-foreground flex items-center gap-2 py-10 text-sm">
            <Loader2Icon className="size-4 animate-spin" aria-hidden="true" /> {t.loadingBook}
          </div>
        ) : (
          <Tabs value={tab} onValueChange={setTab} className="min-h-0 flex-1">
            <TabsList>
              <TabsTrigger value="export">
                <FileAudioIcon aria-hidden="true" /> {t.tabs.export}
              </TabsTrigger>
              <TabsTrigger value="check">
                <GaugeIcon aria-hidden="true" /> {t.tabs.check}
              </TabsTrigger>
              <TabsTrigger value="credits">
                <MicIcon aria-hidden="true" /> {t.tabs.credits}
              </TabsTrigger>
              <TabsTrigger value="history">
                <HistoryIcon aria-hidden="true" /> {t.tabs.history}
              </TabsTrigger>
            </TabsList>
            <div className="min-h-0 flex-1 overflow-y-auto pr-1">
              <TabsContent value="export">
                <ExportTab book={book.data} ffmpeg={ffmpeg.data} onStarted={() => setTab("history")} />
              </TabsContent>
              <TabsContent value="check">
                <CheckTab book={book.data} />
              </TabsContent>
              <TabsContent value="credits">
                <CreditsTab book={book.data} ffmpeg={ffmpeg.data} onSample={() => setTab("history")} />
              </TabsContent>
              <TabsContent value="history">
                <HistoryTab book={book.data} />
              </TabsContent>
            </div>
          </Tabs>
        )}
      </DialogContent>
    </Dialog>
  );
}

function FfmpegWarning({ info }: { info: FfmpegInfo }) {
  const t = useText(audiobookFilesText).export;
  const qc = useQueryClient();
  const recheck = useMutation({
    mutationFn: () => exportApi.ffmpeg(true),
    onSuccess: (data) => qc.setQueryData(ek.ffmpeg, data),
  });
  return (
    <div role="alert" className="border-warn/40 bg-warn/10 flex items-start gap-2 rounded-md border p-3 text-sm">
      <TriangleAlertIcon className="text-warn mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <div className="flex-1 space-y-1">
        <p className="font-medium">{t.ffmpegMissing}</p>
        <p className="text-muted-foreground">
          {info.message ?? t.ffmpegHint}
        </p>
      </div>
      <Button size="sm" variant="outline" onClick={() => recheck.mutate()} disabled={recheck.isPending}>
        {recheck.isPending ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : null}
        {t.checkAgain}
      </Button>
    </div>
  );
}

/* ---------------------------------------------------------------- export */

function ExportTab({
  book,
  ffmpeg,
  onStarted,
}: {
  book: BookDetail;
  ffmpeg: FfmpegInfo | undefined;
  onStarted: () => void;
}) {
  const t = useText(audiobookFilesText).export;
  const kinds = useText(audiobookText).kinds;
  const qc = useQueryClient();
  const [picked, setFormat] = useState<ExportFormat>("mp3");
  // Fall back to WAV when ffmpeg turns out to be missing.
  const format: ExportFormat = ffmpeg && !canEncode(picked, ffmpeg) ? "wav" : picked;
  const [bitrate, setBitrate] = useState(192);
  const [layout, setLayout] = useState<"files" | "single">("files");
  const [mastering, setMastering] = useState<MasteringPresetId>(book.settings.mastering);
  const [cover, setCover] = useState(true);
  const [transcripts, setTranscripts] = useState(false);
  const [beds, setBeds] = useState(true);
  const [selected, setSelected] = useState<Set<string>>(
    () => new Set(book.chapters.filter((c) => c.included).map((c) => c.id)),
  );

  const single = format === "m4b" || layout === "single";
  const start = useMutation({
    mutationFn: (req: ExportRequest) => exportApi.startExport(book.id, req),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ek.exports(book.id) });
      toast.success(t.started);
      onStarted();
    },
    onError: (err) => toast.error(t.startFailed, { description: errorMessage(err) }),
  });

  const chosen = book.chapters.filter((c) => selected.has(c.id));
  const bedsInfo = useQuery({
    queryKey: [...ek.exports(book.id), "beds", [...selected].sort().join(",")],
    queryFn: () => exportApi.bedsInfo(book.id, [...selected]),
    staleTime: 30_000,
  });
  const hasBeds = bedsInfo.data?.has_beds ?? true;
  const unvoiced = chosen.filter((c) => c.stats.voiced === 0);
  const duration = chosen.reduce((s, c) => s + c.stats.duration_s, 0);
  const formatHint = t.formatHints[format];
  const presetHint = t.presets[mastering]?.hint;

  const submit = () =>
    start.mutate({
      format,
      bitrate_kbps: format === "mp3" ? bitrate : undefined,
      layout: single ? "single" : "files",
      chapter_ids: [...selected],
      mastering,
      include_cover: cover,
      include_transcripts: transcripts,
      include_beds: beds && hasBeds,
    });

  return (
    <div className="grid gap-4 pt-2 md:grid-cols-[1fr_16rem]">
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="export-format">{t.format}</Label>
            <Select value={format} onValueChange={(v) => setFormat(v as ExportFormat)}>
              <SelectTrigger id="export-format" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FORMATS.map((f) => (
                  <SelectItem key={f} value={f} disabled={!canEncode(f, ffmpeg)}>
                    {canEncode(f, ffmpeg) ? f.toUpperCase() : fmt(t.needsFfmpeg, { format: f.toUpperCase() })}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-muted-foreground text-xs">{formatHint}</p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="export-preset">{t.mastering}</Label>
            <Select value={mastering} onValueChange={(v) => setMastering(v as MasteringPresetId)}>
              <SelectTrigger id="export-preset" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PRESETS.map((p) => (
                  <SelectItem key={p} value={p}>
                    {t.presets[p].label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-muted-foreground text-xs">{presetHint}</p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="export-layout">{t.files}</Label>
            <Select
              value={single ? "single" : "files"}
              onValueChange={(v) => setLayout(v as "files" | "single")}
              disabled={format === "m4b"}
            >
              <SelectTrigger id="export-layout" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="files">{t.filePerChapter}</SelectItem>
                <SelectItem value="single">{t.fileForBook}</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-muted-foreground text-xs">
              {format === "m4b"
                ? t.m4bHint
                : single
                  ? t.singleHint
                  : t.filesHint}
            </p>
          </div>
          {format === "mp3" ? (
            <div className="space-y-1.5">
              <Label htmlFor="export-bitrate">{t.bitrate}</Label>
              <Select value={String(bitrate)} onValueChange={(v) => setBitrate(Number(v))}>
                <SelectTrigger id="export-bitrate" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[128, 192, 256, 320].map((b) => (
                    <SelectItem key={b} value={String(b)}>
                      {b} kbps CBR{b === 192 ? " (ACX)" : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {bitrate < 192 ? <p className="text-warn text-xs">{t.bitrateLow}</p> : null}
            </div>
          ) : null}
        </div>

        <div className="space-y-2">
          <Toggle id="export-cover" checked={cover} onChange={setCover} disabled={format === "wav"}>
            {format === "wav" ? t.coverNotInWav : t.cover}
          </Toggle>
          <Toggle id="export-transcripts" checked={transcripts} onChange={setTranscripts}>
            {t.transcripts}
          </Toggle>
          <Toggle id="export-beds" checked={beds} onChange={setBeds} disabled={!hasBeds}>
            {hasBeds ? t.beds : t.bedsNone}
          </Toggle>
          {beds && bedsInfo.data?.warnings.length ? (
            <ul className="text-warn space-y-0.5 text-xs">
              {bedsInfo.data.warnings.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>{t.chapters}</Label>
          <div className="flex gap-1">
            <Button
              size="xs"
              variant="ghost"
              onClick={() => setSelected(new Set(book.chapters.filter((c) => c.included).map((c) => c.id)))}
            >
              {t.included}
            </Button>
            <Button size="xs" variant="ghost" onClick={() => setSelected(new Set(book.chapters.map((c) => c.id)))}>
              {t.all}
            </Button>
          </div>
        </div>
        <ul className="border-border max-h-64 space-y-0.5 overflow-y-auto rounded-md border p-1">
          {book.chapters.map((c) => (
            <li key={c.id}>
              <label className="hover:bg-muted flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-sm">
                <input
                  type="checkbox"
                  className="accent-primary size-3.5"
                  checked={selected.has(c.id)}
                  onChange={(e) => {
                    const next = new Set(selected);
                    if (e.target.checked) next.add(c.id);
                    else next.delete(c.id);
                    setSelected(next);
                  }}
                />
                <span className="min-w-0 flex-1 truncate">{c.title}</span>
                {c.kind !== "chapter" ? (
                  <span className="text-muted-foreground shrink-0 text-xs">{kinds[c.kind]}</span>
                ) : null}
                {c.stats.voiced === 0 ? <span className="text-warn shrink-0 text-xs">{t.silent}</span> : null}
              </label>
            </li>
          ))}
        </ul>
        <p className="text-muted-foreground text-xs">
          {count(t.chosen, chosen.length, { duration: formatDuration(duration) })}
        </p>
        {unvoiced.length ? (
          <p className="text-warn text-xs">
            {count(t.unvoiced, unvoiced.length)}
          </p>
        ) : null}
        <Button
          className="w-full"
          onClick={submit}
          disabled={start.isPending || chosen.length === 0 || !canEncode(format, ffmpeg)}
        >
          {start.isPending ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : <DownloadIcon aria-hidden="true" />}
          {fmt(t.exportFormat, { format: format.toUpperCase() })}
        </Button>
      </div>
    </div>
  );
}

function Toggle({
  id,
  checked,
  onChange,
  disabled,
  children,
}: {
  id: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-2">
      <Switch id={id} checked={checked && !disabled} onCheckedChange={onChange} disabled={disabled} size="sm" />
      <Label htmlFor={id} className={cn("font-normal", disabled && "text-muted-foreground")}>
        {children}
      </Label>
    </div>
  );
}

/* ----------------------------------------------------------------- check */

const fmtDb = (v: number) => (v <= -120 ? "−∞" : v.toFixed(1));

function CheckTab({ book }: { book: BookDetail }) {
  const t = useText(audiobookFilesText).export;
  const [mastering, setMastering] = useState<MasteringPresetId>(book.settings.mastering);
  const analyze = useMutation({
    mutationFn: () => exportApi.analyze(book.id, { mastering }),
    onError: (err) => toast.error(t.checkFailed, { description: errorMessage(err) }),
  });
  const titles = useMemo(() => new Map(book.chapters.map((c) => [c.id, c.title])), [book.chapters]);
  const rows = analyze.data;
  const passed = rows?.filter((r) => r.checks.every((c) => c.pass)).length ?? 0;

  return (
    <div className="space-y-3 pt-2">
      <div className="flex flex-wrap items-end gap-2">
        <div className="space-y-1.5">
          <Label htmlFor="check-preset">{t.checkWith}</Label>
          <Select value={mastering} onValueChange={(v) => setMastering(v as MasteringPresetId)}>
            <SelectTrigger id="check-preset" className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PRESETS.map((p) => (
                <SelectItem key={p} value={p}>
                  {t.presets[p].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button onClick={() => analyze.mutate()} disabled={analyze.isPending}>
          {analyze.isPending ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : <GaugeIcon aria-hidden="true" />}
          {t.runCheck}
        </Button>
        {rows ? (
          <p className={cn("ml-auto text-sm", passed === rows.length ? "text-ok" : "text-warn")}>
            {count(t.passed, rows.length, { passed })}
          </p>
        ) : null}
      </div>
      <p className="text-muted-foreground text-xs">
        {t.acxRules}
      </p>
      {rows ? (
        <div className="border-border overflow-x-auto rounded-md border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-muted-foreground text-left text-xs">
              <tr>
                <th className="px-2 py-1.5 font-medium">{t.columns.chapter}</th>
                <th className="px-2 py-1.5 text-right font-medium">RMS</th>
                <th className="px-2 py-1.5 text-right font-medium">{t.columns.peak}</th>
                <th className="px-2 py-1.5 text-right font-medium">{t.columns.floor}</th>
                <th className="px-2 py-1.5 text-right font-medium">{t.columns.head}</th>
                <th className="px-2 py-1.5 text-right font-medium">{t.columns.tail}</th>
                <th className="px-2 py-1.5 text-right font-medium">{t.columns.length}</th>
                <th className="px-2 py-1.5 font-medium">{t.columns.result}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <QcRow key={r.chapter_id} qc={r} title={titles.get(r.chapter_id) ?? r.chapter_id} />
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}

function QcRow({ qc, title }: { qc: ChapterQc; title: string }) {
  const t = useText(audiobookFilesText).export;
  const failed = qc.checks.filter((c) => !c.pass);
  const ok = failed.length === 0;
  const byId = new Map(qc.checks.map((c) => [c.id, c]));
  const cell = (id: string, text: string) => (
    <td
      className={cn(
        "px-2 py-1.5 text-right font-mono text-xs tabular-nums",
        byId.get(id)?.pass === false && "text-danger",
      )}
      title={byId.get(id)?.message}
    >
      {text}
    </td>
  );
  const noAudio = byId.has("audio");
  const r = qc.report;
  return (
    <>
      <tr className="border-border border-t">
        <td className="max-w-48 truncate px-2 py-1.5">{title}</td>
        {noAudio ? (
          <td colSpan={6} className="text-muted-foreground px-2 py-1.5 text-xs">
            {t.noAudio}
          </td>
        ) : (
          <>
            {cell(byId.has("loudness") ? "loudness" : "rms", byId.has("loudness") ? `${fmtDb(r.integrated_lufs)} LU` : fmtDb(r.rms_db))}
            {cell("peak", fmtDb(r.peak_dbfs))}
            {cell("noise_floor", fmtDb(r.noise_floor_db))}
            {cell("room_tone_head", `${r.head_silence_s.toFixed(2)}s`)}
            {cell("room_tone_tail", `${r.tail_silence_s.toFixed(2)}s`)}
            {cell("max_length", formatDuration(r.duration_s))}
          </>
        )}
        <td className="px-2 py-1.5">
          {ok ? (
            <span className="text-ok inline-flex items-center gap-1 text-xs font-medium">
              <CheckIcon className="size-3.5" aria-hidden="true" /> {t.pass}
            </span>
          ) : (
            <span className="text-danger inline-flex items-center gap-1 text-xs font-medium">
              <XIcon className="size-3.5" aria-hidden="true" /> {count(t.toFix, failed.length)}
            </span>
          )}
        </td>
      </tr>
      {failed.length ? (
        <tr>
          <td colSpan={8} className="px-2 pb-2">
            <ul className="bg-muted/40 space-y-1 rounded p-2 text-xs">
              {failed.map((c) => (
                <FixHint key={c.id} check={c} />
              ))}
            </ul>
          </td>
        </tr>
      ) : null}
    </>
  );
}

function FixHint({ check }: { check: QcCheck }) {
  const fixes: Record<string, string> = useText(audiobookFilesText).export.fixes;
  return (
    <li className="flex gap-1.5">
      <XIcon className="text-danger mt-0.5 size-3 shrink-0" aria-hidden="true" />
      <span>
        {check.message}
        {fixes[check.id] ? <span className="text-muted-foreground"> {fixes[check.id]}</span> : null}
      </span>
    </li>
  );
}

/* --------------------------------------------------------------- credits */

function CreditsTab({
  book,
  ffmpeg,
  onSample,
}: {
  book: BookDetail;
  ffmpeg: FfmpegInfo | undefined;
  onSample: () => void;
}) {
  const t = useText(audiobookFilesText).export;
  const qc = useQueryClient();
  const hasOpening = book.chapters.some((c) => c.kind === "opening_credits");
  const hasClosing = book.chapters.some((c) => c.kind === "closing_credits");
  const narrated = book.chapters.filter((c) => c.kind === "chapter" && c.stats.voiced > 0);
  const [sampleChapter, setSampleChapter] = useState<string>(narrated[0]?.id ?? "");
  const [sampleLength, setSampleLength] = useState(240);

  const credits = useMutation({
    mutationFn: (req: Parameters<typeof exportApi.credits>[1]) => exportApi.credits(book.id, req),
    onSuccess: (r) => {
      void qc.invalidateQueries({ queryKey: abk.book(book.id) });
      if (r.sample) {
        void qc.invalidateQueries({ queryKey: ek.exports(book.id) });
        toast.success(t.sampleStarted);
        onSample();
      } else toast.success(t.creditsAdded, { description: t.creditsAddedHint });
    },
    onError: (err) => toast.error(t.creditsFailed, { description: errorMessage(err) }),
  });

  return (
    <div className="space-y-5 pt-2">
      <section className="space-y-2">
        <h3 className="text-sm font-medium">{t.creditsTitle}</h3>
        <p className="text-muted-foreground text-xs">
          {book.narrator ? fmt(t.creditsAboutNamed, { name: book.narrator }) : t.creditsAbout}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            disabled={credits.isPending}
            onClick={() => credits.mutate({ opening: true, closing: true, replace: hasOpening || hasClosing })}
          >
            {hasOpening || hasClosing ? t.rewriteCredits : t.addCredits}
          </Button>
          {hasOpening || hasClosing ? (
            <p className="text-muted-foreground self-center text-xs">
              {hasOpening && hasClosing ? t.creditsIn.both : hasOpening ? t.creditsIn.opening : t.creditsIn.closing}
            </p>
          ) : null}
        </div>
      </section>

      <section className="space-y-2">
        <h3 className="text-sm font-medium">{t.sampleTitle}</h3>
        <p className="text-muted-foreground text-xs">
          {t.sampleAbout}
        </p>
        {narrated.length === 0 ? (
          <p className="text-warn text-xs">{t.voiceFirst}</p>
        ) : (
          <div className="flex flex-wrap items-end gap-2">
            <div className="space-y-1.5">
              <Label htmlFor="sample-chapter">{t.from}</Label>
              <Select value={sampleChapter} onValueChange={setSampleChapter}>
                <SelectTrigger id="sample-chapter" className="w-56">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {narrated.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sample-length">{t.length}</Label>
              <Select value={String(sampleLength)} onValueChange={(v) => setSampleLength(Number(v))}>
                <SelectTrigger id="sample-length" className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[60, 120, 180, 240, 290].map((s) => (
                    <SelectItem key={s} value={String(s)}>
                      {fmt(t.upTo, { duration: formatDuration(s) })}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button
              disabled={credits.isPending || !sampleChapter}
              onClick={() =>
                credits.mutate({
                  sample: {
                    chapter_id: sampleChapter,
                    target_s: sampleLength,
                    format: ffmpeg?.available && ffmpeg.encoders.mp3 ? "mp3" : "wav",
                  },
                })
              }
            >
              {t.makeSample}
            </Button>
          </div>
        )}
      </section>
    </div>
  );
}

/* --------------------------------------------------------------- history */

function HistoryTab({ book }: { book: BookDetail }) {
  const t = useText(audiobookFilesText).export;
  const qc = useQueryClient();
  const list = useExports(book.id, true);
  const remove = useMutation({
    mutationFn: (id: string) => exportApi.deleteExport(book.id, id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ek.exports(book.id) }),
    onError: (err) => toast.error(t.deleteFailed, { description: errorMessage(err) }),
  });

  if (list.isLoading) {
    return (
      <div className="text-muted-foreground flex items-center gap-2 py-6 text-sm">
        <Loader2Icon className="size-4 animate-spin" aria-hidden="true" /> {t.loading}
      </div>
    );
  }
  if (!list.data?.length) {
    return <p className="text-muted-foreground py-6 text-sm">{t.nothingYet}</p>;
  }
  return (
    <ul className="space-y-2 pt-2">
      {list.data.map((e) => (
        <HistoryRow key={e.id} record={e} onDelete={() => remove.mutate(e.id)} />
      ))}
    </ul>
  );
}

function HistoryRow({ record: e, onDelete }: { record: BookExportRecord; onDelete: () => void }) {
  const t = useText(audiobookFilesText).export;
  const url = e.status === "done" ? exportApi.downloadUrl(e.book_id, e.id) : null;
  const running = e.status === "queued" || e.status === "running";
  const failedChecks = e.qc.filter((q) => q.checks.some((c) => !c.pass)).length;
  const preset = t.presets[e.request.mastering]?.label ?? e.request.mastering;
  return (
    <li className="border-border space-y-1.5 rounded-md border p-3">
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium">
          {e.kind === "sample" ? t.sampleTitle : `${e.request.format.toUpperCase()}`}
          {e.kind === "book" ? (
            <span className="text-muted-foreground font-normal">
              {" "}
              · {e.request.layout === "single" ? t.oneFile : t.perChapter} · {preset}
              {e.request.bitrate_kbps ? ` · ${e.request.bitrate_kbps} kbps` : ""}
            </span>
          ) : null}
        </span>
        <span className="text-muted-foreground ml-auto text-xs">{formatRelative(e.created_at)}</span>
      </div>
      {running ? (
        <div className="space-y-1">
          <Progress value={Math.round(e.progress * 100)} />
          <p className="text-muted-foreground text-xs">{e.message ?? t.queued}</p>
        </div>
      ) : e.status === "failed" ? (
        <p className="text-danger text-xs">{e.error ?? t.failed}</p>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-muted-foreground truncate text-xs">
            {e.filename}
            {e.size_bytes ? ` · ${formatBytes(e.size_bytes)}` : ""}
          </span>
          {e.qc.length ? (
            <span className={cn("text-xs", failedChecks ? "text-warn" : "text-ok")}>
              {failedChecks ? count(t.outsideAcx, failedChecks) : t.passesAcx}
            </span>
          ) : null}
          <div className="ml-auto flex gap-1">
            {url ? (
              <Button size="sm" variant="outline" asChild>
                <a href={url} download={e.filename ?? undefined}>
                  <DownloadIcon aria-hidden="true" /> {t.download}
                </a>
              </Button>
            ) : (
              <Button size="sm" variant="outline" disabled title={t.downloadsOff}>
                <DownloadIcon aria-hidden="true" /> {t.download}
              </Button>
            )}
            <Button size="icon-sm" variant="ghost" onClick={onDelete} aria-label={t.deleteExport}>
              <Trash2Icon aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}
    </li>
  );
}

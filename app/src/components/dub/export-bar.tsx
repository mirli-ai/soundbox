/**
 * Saves the finished dub: the shown language, or every one that has sound. An
 * MP4, or the sound alone for a dub without a video.
 */

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { exportKey, languageInfo, type Mark, type Row } from "@/components/dub/model";
import { chooseFile, chooseFolder } from "@/components/dub/save-file";
import { SubtitleStyleFields } from "@/components/dub/subtitle-style";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { errorMessage } from "@/lib/api";
import { dubApi, dubMedia, type Dub, type DubLanguage, type SubtitleStyle } from "@/lib/dub-api";
import { saveBlob } from "@/lib/format";
import { CaptionsIcon, ChevronDownIcon, DownloadIcon, Loader2Icon } from "@/lib/icons";

/** The marks worth a look before exporting, as the count words them. */
const COUNTED: [Mark, string][] = [
  ["unclear", "unclear"],
  ["changed", "changed"],
  ["long", "too long"],
];

type Kind = "one" | "srt" | "all";

/** A file from the server into `to`, or as a Blob when there is nowhere to stream it. */
async function readInto(url: string, to: WritableStream<Uint8Array> | null, signal: AbortSignal): Promise<Blob | null> {
  const res = await fetch(url, { signal });
  if (!res.ok || !res.body) throw new Error("The dubbed sound could not be read.");
  if (!to) return await res.blob();
  await res.body.pipeTo(to, { preventClose: true, preventAbort: true, signal });
  return null;
}

export function ExportBar({
  dub,
  shown,
  rows,
  finished,
  busy,
  saved,
  style,
  onStyle,
  onStyling,
  onJump,
}: {
  dub: Dub;
  shown: DubLanguage | null;
  rows: Row[];
  /** Nothing is left to translate or speak in the shown language. */
  finished: boolean;
  /** A job or an export is running. */
  busy: boolean;
  /** Waits for every edit, and gives the dub with them in it. */
  saved: () => Promise<Dub>;
  style: SubtitleStyle;
  onStyle: (style: SubtitleStyle) => void;
  /** The style is being changed, so the subtitles should be in view. */
  onStyling: (open: boolean) => void;
  onJump: (lineId: string) => void;
}) {
  const qc = useQueryClient();
  const [burn, setBurn] = useState(false);
  const [step, setStep] = useState("");
  const [percent, setPercent] = useState(0);
  const stop = useRef<AbortController | null>(null);
  const picture = dub.video !== null;
  const format = picture ? "mp4" : "wav";
  const save = useMutation({
    mutationKey: exportKey(dub.id),
    mutationFn: async (kind: Kind) => {
      const now = await saved();
      const setup = await qc.ensureQueryData({ queryKey: ["dubs", "setup"], queryFn: () => dubApi.setup() });
      const fileName = (code: string, extension: string) =>
        `${now.name.replace(/[\\/:*?"<>|]+/g, "").trim() || "dub"} (${languageInfo(setup, code).name}).${extension}`;
      if (kind === "srt") {
        const text = await dubApi.subtitles(now.id, shown!.code);
        saveBlob(new Blob([text], { type: "text/plain;charset=utf-8" }), fileName(shown!.code, "srt"));
        return;
      }
      const wanted = now.languages.filter((l) => l.mix_version && (kind === "all" || l.code === shown?.code));
      if (!wanted.length) return;
      const save = await (kind === "all" ? chooseFolder() : chooseFile(fileName(wanted[0]!.code, format)));
      if (!save) return;
      const { signal } = (stop.current = new AbortController());
      const original = now.source_language ? languageInfo(setup, now.source_language) : null;
      const failed: string[] = [];
      let reason: unknown;
      for (const [i, language] of wanted.entries()) {
        const info = languageInfo(setup, language.code);
        setStep(kind === "all" ? `${info.name} · ${i + 1} of ${wanted.length}` : info.name);
        setPercent(0);
        try {
          await save(fileName(language.code, format), async (to) => {
            const mix = dubMedia.mix(now.id, language);
            if (!now.video) return await readInto(mix, to, signal);
            const { exportDub } = await import("@/lib/dub-video");
            return await exportDub(
              { video: dubMedia.video(now.id), dub: mix, original: dubMedia.original(now.id) },
              { dub: info, original },
              {
                to,
                signal,
                onProgress: (fraction) => setPercent(Math.floor(fraction * 100)),
                burn: burn
                  ? { cues: await dubApi.cues(now.id, language.code), style: now.subtitle_style, language: info }
                  : undefined,
              },
            );
          });
        } catch (error) {
          if (signal.aborted) return;
          failed.push(info.name);
          reason = error;
        }
      }
      if (failed.length) throw kind === "all" ? new Error(`Not exported: ${failed.join(", ")}. ${errorMessage(reason)}`) : reason;
    },
    onError: (error) => toast.error(errorMessage(error)),
    onSettled: () => {
      stop.current = null;
      setStep("");
    },
  });
  // Nothing on another page could show it, or cancel it.
  useEffect(
    () => () => {
      if (!stop.current) return;
      stop.current.abort();
      toast("Export stopped");
    },
    [],
  );

  const mixed = dub.languages.filter((l) => l.mix_version).length;
  const one = Boolean(shown?.mix_version);
  if (!one && mixed < 2 && !save.isPending) return null;
  const running = save.isPending ? save.variables : null;
  const counts = COUNTED.flatMap(([mark, word]) => {
    const marked = rows.filter((r) => r.marks.includes(mark));
    return marked.length ? [{ mark, label: `${marked.length} ${word}`, first: marked[0]!.line.id }] : [];
  });
  const locked = busy || save.isPending;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 pointer-coarse:[&>button]:h-11">
        {one && (
          <>
            <Button variant={finished ? "default" : "outline"} disabled={locked} onClick={() => save.mutate("one")}>
              {running === "one" ? <Loader2Icon className="animate-spin" /> : <DownloadIcon />}
              Export {format.toUpperCase()}
            </Button>
            <Button variant="outline" disabled={locked} onClick={() => save.mutate("srt")}>
              {running === "srt" ? <Loader2Icon className="animate-spin" /> : <CaptionsIcon />}
              Export SRT
            </Button>
          </>
        )}
        {mixed > 1 && (
          <Button variant="outline" disabled={locked} onClick={() => save.mutate("all")}>
            {running === "all" ? <Loader2Icon className="animate-spin" /> : <DownloadIcon />}
            Export all
          </Button>
        )}
        {one && counts.length > 0 && (
          <div className="text-warn flex flex-wrap items-center text-xs font-medium">
            {counts.map(({ mark, label, first }, i) => (
              <span key={mark} className="flex items-center">
                {i > 0 && <span aria-hidden="true">·</span>}
                <button
                  type="button"
                  className="focus-visible:ring-ring/50 rounded-sm px-1.5 py-1 underline-offset-4 outline-none hover:underline focus-visible:ring-2 pointer-coarse:py-3.5"
                  onClick={() => onJump(first)}
                >
                  {label}
                </button>
              </span>
            ))}
          </div>
        )}
      </div>
      {picture && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <div className="flex items-center gap-2">
            <Switch id="dub-burn" checked={burn} disabled={locked} onCheckedChange={setBurn} />
            <Label htmlFor="dub-burn">Burn in subtitles</Label>
          </div>
          <Popover onOpenChange={onStyling}>
            <PopoverTrigger asChild>
              <Button variant="ghost" size="sm" className="pointer-coarse:h-11" disabled={save.isPending}>
                Subtitle style
                <ChevronDownIcon />
              </Button>
            </PopoverTrigger>
            <PopoverContent>
              <SubtitleStyleFields value={style} onChange={onStyle} disabled={save.isPending} />
            </PopoverContent>
          </Popover>
        </div>
      )}
      {step && (
        <div className="space-y-1.5" aria-live="polite">
          <div className="flex items-center justify-between gap-3">
            <p className="text-muted-foreground text-xs">Exporting {step}</p>
            <Button variant="ghost" size="sm" className="pointer-coarse:h-11" onClick={() => stop.current?.abort()}>
              Cancel
            </Button>
          </div>
          <Progress value={percent} className="h-1" aria-label="Export" />
        </div>
      )}
    </div>
  );
}

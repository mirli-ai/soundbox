/** Saves the finished dub: the shown language, or every one that has sound. */

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { exportKey, languageInfo, type Mark, type Row } from "@/components/dub/model";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/api";
import { dubApi, dubMedia, type Dub, type DubLanguage } from "@/lib/dub-api";
import { saveBlob } from "@/lib/format";
import { CaptionsIcon, DownloadIcon, Loader2Icon } from "@/lib/icons";

/** The marks worth a look before exporting, as the count words them. */
const COUNTED: [Mark, string][] = [
  ["unclear", "unclear"],
  ["changed", "changed"],
  ["long", "too long"],
];

type Kind = "mp4" | "srt" | "all";

export function ExportBar({
  dub,
  shown,
  rows,
  finished,
  busy,
  saved,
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
  onJump: (lineId: string) => void;
}) {
  const qc = useQueryClient();
  const [step, setStep] = useState("");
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
      const { exportDub } = await import("@/lib/dub-video");
      const original = now.source_language ? languageInfo(setup, now.source_language) : null;
      const wanted = now.languages.filter((l) => l.mix_version && (kind === "all" || l.code === shown?.code));
      const failed: string[] = [];
      let reason: unknown;
      for (const [i, language] of wanted.entries()) {
        if (kind === "all") setStep(`${i + 1} of ${wanted.length}`);
        const info = languageInfo(setup, language.code);
        try {
          const file = await exportDub(
            { video: dubMedia.video(now.id), dub: dubMedia.mix(now.id, language), original: dubMedia.original(now.id) },
            { dub: info, original },
          );
          saveBlob(file, fileName(language.code, "mp4"));
        } catch (error) {
          failed.push(info.name);
          reason = error;
        }
      }
      if (failed.length) throw kind === "all" ? new Error(`Not exported: ${failed.join(", ")}. ${errorMessage(reason)}`) : reason;
    },
    onError: (error) => toast.error(errorMessage(error)),
    onSettled: () => setStep(""),
  });

  const mixed = dub.languages.filter((l) => l.mix_version).length;
  const one = Boolean(shown?.mix_version);
  if (!one && mixed < 2) return null;
  const running = save.isPending ? save.variables : null;
  const counts = COUNTED.flatMap(([mark, word]) => {
    const marked = rows.filter((r) => r.marks.includes(mark));
    return marked.length ? [{ mark, label: `${marked.length} ${word}`, first: marked[0]!.line.id }] : [];
  });
  return (
    <div className="flex flex-wrap items-center gap-2 pointer-coarse:[&>button]:h-11">
      {one && (
        <>
          <Button variant={finished ? "default" : "outline"} disabled={busy || save.isPending} onClick={() => save.mutate("mp4")}>
            {running === "mp4" ? <Loader2Icon className="animate-spin" /> : <DownloadIcon />}
            Export MP4
          </Button>
          <Button variant="outline" disabled={busy || save.isPending} onClick={() => save.mutate("srt")}>
            {running === "srt" ? <Loader2Icon className="animate-spin" /> : <CaptionsIcon />}
            Subtitles
          </Button>
        </>
      )}
      {mixed > 1 && (
        <Button variant="outline" disabled={busy || save.isPending} onClick={() => save.mutate("all")}>
          {running === "all" ? <Loader2Icon className="animate-spin" /> : <DownloadIcon />}
          {running === "all" ? `Exporting ${step}` : "Export all"}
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
  );
}

/**
 * Download or remove the sampled instruments the dry render can use.
 *
 * VSCO 2 Community Edition, eight sustained patches of 25-75 MB each. They are
 * never part of the install: a row's Download is the only thing that fetches
 * one, and until it is installed the Instrument menu does not offer it.
 */

import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { DownloadIcon, Trash2Icon } from "@/lib/icons";
import { toast } from "sonner";

import { getText, useText } from "@/i18n/app";
import { midiText } from "@/i18n/en/app/midi";
import { fmt } from "@/i18n/format";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { useJobStream } from "@/hooks/use-job-stream";
import type { InstrumentInfo } from "@/lib/api";
import { formatBytes } from "@/lib/format";
import {
  qk,
  useInstrumentDelete,
  useInstrumentDownload,
  useInstruments,
} from "@/lib/queries";
import { forgetInstrument } from "@/lib/sampler";

export function InstrumentSamplesDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useText(midiText).samples;
  const { data: instruments, error } = useInstruments();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t.title}</DialogTitle>
          <DialogDescription>{t.description}</DialogDescription>
        </DialogHeader>
        {error ? (
          <p className="text-destructive text-sm">{error.message}</p>
        ) : (
          <ul className="divide-border flex flex-col divide-y">
            {(instruments ?? []).map((instrument) => (
              <InstrumentRow key={instrument.id} instrument={instrument} />
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}

function InstrumentRow({ instrument }: { instrument: InstrumentInfo }) {
  const t = useText(midiText).samples;
  const qc = useQueryClient();
  const download = useInstrumentDownload();
  const remove = useInstrumentDelete();
  const [jobId, setJobId] = useState<string | null>(null);
  const { job, active } = useJobStream(jobId);

  useEffect(() => {
    if (!job) return;
    if (job.status === "done" || job.status === "error" || job.status === "cancelled") {
      const text = getText(midiText).samples;
      const name = { instrument: instrument.label };
      if (job.status === "error") toast.error(job.error ?? fmt(text.downloadFailed, name));
      if (job.status === "done") toast.success(fmt(text.installed, name));
      forgetInstrument(instrument.id);
      setJobId(null);
      void qc.invalidateQueries({ queryKey: qk.instruments });
    }
  }, [job, instrument.id, instrument.label, qc]);

  return (
    <li className="flex items-center gap-3 py-2">
      <div className="min-w-0 flex-1">
        <div className="text-sm font-medium">{instrument.label}</div>
        <div className="text-muted-foreground text-xs capitalize">
          {(t.families as Record<string, string>)[instrument.family] ?? instrument.family} · {formatBytes(instrument.size_bytes)}
        </div>
        {active && (
          <div className="mt-1 flex items-center gap-2">
            <Progress value={Math.round((job?.progress ?? 0) * 100)} className="h-1.5 max-w-40" />
            <span className="text-muted-foreground text-[0.7rem] tabular-nums">
              {job?.message ?? t.starting}
            </span>
          </div>
        )}
      </div>
      {instrument.installed ? (
        <Button
          size="sm"
          variant="ghost"
          disabled={remove.isPending}
          onClick={() => {
            forgetInstrument(instrument.id);
            remove.mutate(instrument.id);
          }}
          aria-label={fmt(t.removeNamed, { instrument: instrument.label })}
        >
          <Trash2Icon />
          {t.remove}
        </Button>
      ) : (
        <Button
          size="sm"
          variant="outline"
          disabled={active || download.isPending}
          onClick={() =>
            download.mutate(instrument.id, { onSuccess: (ref) => setJobId(ref.job_id) })
          }
        >
          <DownloadIcon />
          {active ? t.downloading : t.download}
        </Button>
      )}
    </li>
  );
}

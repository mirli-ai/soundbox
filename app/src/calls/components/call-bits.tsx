import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { VoiceCombobox } from "@/components/voice-filters";
import { useJobStream } from "@/hooks/use-job-stream";
import { formatBytes } from "@/lib/format";
import { useCan, useVoices } from "@/lib/queries";
import { cn } from "@/lib/utils";

import { calls } from "../live-client";
import { callKeys, useCallStatus, useCallVoices } from "../queries";

/** Small typed label, the Mirli field-notebook voice. */
export function LogLabel({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn("font-log text-xs text-muted-foreground", className)}>{children}</span>;
}

export const STATE_WORDS: Record<string, string> = {
  off: "ready to call", starting: "connecting", idle: "your turn", listening: "listening", thinking: "thinking",
  speaking: "speaking", error: "error", closed: "call ended",
};

/** Running the voice worker from a checkout, where Mirli has none of its own. */
const WORKER_GUIDE = "https://github.com/mirli-ai/soundbox/blob/main/live/README.md";

/** What to do when the live voice worker isn't running. */
export function WorkerDown() {
  const worker = useCallStatus().data?.worker;
  if (worker?.state === "needs_setup") return <CallsSetup bytes={worker.download_bytes} running={worker.setup_job} />;
  if (worker?.state === "unsupported") return <>Calls need Windows and an NVIDIA GPU.</>;
  return (
    <>
      Voice worker not running. Needs Windows, an NVIDIA GPU and a{" "}
      <a href={WORKER_GUIDE} target="_blank" rel="noreferrer noopener" className="underline hover:text-foreground">separate setup</a>.
    </>
  );
}

/** The bundled worker's one-time download: a button, then its progress. */
function CallsSetup({ bytes, running }: { bytes: number; running: string | null }) {
  const qc = useQueryClient();
  const can = useCan();
  const [started, setStarted] = useState<string | null>(null);
  const [refused, setRefused] = useState<string | null>(null);
  const { job, error, active } = useJobStream(running ?? started);
  const over = !!job && !active;
  // A setup found already running (another window, a reload) keeps its outcome on screen once it ends.
  useEffect(() => { if (running) setStarted(running); }, [running]);
  useEffect(() => {
    if (over) void qc.invalidateQueries({ queryKey: callKeys.status });
  }, [over, qc]);

  async function begin() {
    setRefused(null);
    try {
      setStarted((await calls.setup()).job_id);
    } catch (e) {
      setRefused((e as Error).message);
    }
  }

  if (active) {
    return (
      <span className="grid gap-2" data-testid="calls-setup-progress">
        <span>{job?.message || "Setting up calls"}</span>
        <Progress value={Math.round((job?.progress ?? 0) * 100)} aria-label="Calls setup" />
      </span>
    );
  }
  const failed = refused ?? error ?? (job?.status === "error" ? job.error : null);
  return (
    <span className="flex flex-wrap items-center gap-3">
      <Button size="sm" disabled={!can.downloads} onClick={() => void begin()} data-testid="calls-setup">Set up calls</Button>
      <span>{bytes ? `${formatBytes(bytes)} download` : "Download"}</span>
      {failed ? <span className="text-danger" role="alert">{failed}</span> : null}
    </span>
  );
}

/** The voices a call can use: the live worker's list (Mirli's saved voices). */
export function VoicePicker({ value, onChange, className }: { value: string; onChange: (id: string) => void; className?: string }) {
  const { data: voices } = useCallVoices();
  // The worker's list is ids and names; the library has the rest.
  const { data: library } = useVoices();
  const { known, options } = useMemo(() => {
    const ids = new Set((voices ?? []).map((v) => v.id));
    return {
      known: (library ?? []).filter((v) => ids.has(v.id)),
      options: [
        { value: "", label: "Default voice" },
        ...(voices ?? []).map((v) => ({ value: v.id, label: v.name })),
        // A voice picked but not in the list (just made, or the worker is down) still shows.
        ...(value && !ids.has(value) ? [{ value, label: "Saved voice" }] : []),
      ],
    };
  }, [voices, library, value]);
  return (
    <VoiceCombobox
      aria-label="Voice"
      voices={known}
      options={options}
      value={value}
      onChange={onChange}
      className={cn("w-48 rounded-full bg-card", className)}
    />
  );
}

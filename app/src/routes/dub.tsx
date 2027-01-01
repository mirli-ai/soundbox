/**
 * One dub: the video and the voice on the left, every line on the right.
 *
 * The video plays its own sound or the dub. The dub is a separate audio
 * element kept in step with the picture, so a redone line can be heard at
 * once; the MP4 is only put together on export (lib/dub-video.ts).
 */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";

import { EmptyState } from "@/components/empty-state";
import { FailureCard } from "@/components/failure-card";
import { VoiceCombobox } from "@/components/voice-filters";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useJobStream } from "@/hooks/use-job-stream";
import { errorMessage, type JobRef } from "@/lib/api";
import { dubApi, dubMedia, linesToSpeak, type Dub, type DubLine } from "@/lib/dub-api";
import { formatClock, saveBlob } from "@/lib/format";
import { CaptionsIcon, DownloadIcon, LanguagesIcon, Loader2Icon, PlayIcon, RefreshCwIcon } from "@/lib/icons";
import { qk, useCancelJob, useVoices } from "@/lib/queries";
import { createSaveQueue } from "@/lib/save-queue";
import { cn } from "@/lib/utils";

/** Value of "the speaker's own voice" in the voice picker. */
const OWN = "own";
/** Seconds the dub may drift from the picture before it is pulled back. */
const DRIFT_S = 0.12;

type Side = "original" | "dub";

interface PlayerHandle {
  /** Play from one time to another, then stop. */
  play: (fromS: number, toS: number) => void;
}

function Player({ dub, side, playerRef }: { dub: Dub; side: Side; playerRef: React.Ref<PlayerHandle> }) {
  const video = useRef<HTMLVideoElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const gain = useRef<{ ctx: AudioContext; node: GainNode } | null>(null);
  const stopAt = useRef<number | null>(null);
  const dubbed = side === "dub" && dub.mix_version !== null;

  // The video's own volume control has to work for both sounds, so the
  // original is silenced behind it and not with `muted`.
  const sync = useCallback(() => {
    const v = video.current;
    const a = audio.current;
    if (!v || !a) return;
    if (gain.current) gain.current.node.gain.value = dubbed ? 0 : 1;
    a.volume = v.volume;
    a.muted = v.muted;
    a.playbackRate = v.playbackRate;
    if (!dubbed || v.paused || v.seeking || v.ended) {
      a.pause();
      return;
    }
    if (Math.abs(a.currentTime - v.currentTime) > DRIFT_S) a.currentTime = v.currentTime;
    if (a.paused) void a.play().catch(() => {});
  }, [dubbed]);

  useEffect(sync, [sync, dub.mix_version]);
  useEffect(() => () => void gain.current?.ctx.close(), []);

  useImperativeHandle(playerRef, () => ({
    play: (fromS, toS) => {
      const v = video.current;
      if (!v) return;
      stopAt.current = toS;
      v.currentTime = fromS;
      void v.play().catch(() => {});
    },
  }), []);

  const onPlay = () => {
    const v = video.current;
    if (v && !gain.current) {
      const ctx = new AudioContext();
      const node = ctx.createGain();
      ctx.createMediaElementSource(v).connect(node).connect(ctx.destination);
      gain.current = { ctx, node };
    }
    void gain.current?.ctx.resume();
    sync();
  };

  // `timeupdate` comes four times a second: too coarse to stop on a word.
  useEffect(() => {
    const timer = window.setInterval(() => {
      const v = video.current;
      if (!v || v.paused || stopAt.current === null || v.seeking) return;
      if (v.currentTime >= stopAt.current) {
        stopAt.current = null;
        v.pause();
      }
    }, 30);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <>
      <video
        ref={video}
        src={dub.video.ready ? dubMedia.video(dub.id) : undefined}
        controls
        playsInline
        preload="metadata"
        className="bg-dusk max-h-[60vh] w-full rounded-lg"
        onPlay={onPlay}
        onPause={sync}
        onSeeking={sync}
        onSeeked={sync}
        onPlaying={sync}
        onWaiting={() => audio.current?.pause()}
        onRateChange={sync}
        onVolumeChange={sync}
        onTimeUpdate={sync}
        onEnded={sync}
      />
      <audio ref={audio} src={dub.mix_version ? dubMedia.mix(dub) : undefined} preload="auto" />
    </>
  );
}

/** A text box that saves when it is left. Give it `value` as its key, so a new value replaces the draft. */
function LineText({
  label,
  value,
  disabled,
  onSave,
  onDrop,
}: {
  label: string;
  value: string;
  disabled: boolean;
  onSave: (text: string) => void;
  /** The box is gone, and an edit that was never stored went with it. */
  onDrop: () => void;
}) {
  const [text, setText] = useState(value);
  // Not `value`: after a failed save, going back to the old text is a change too.
  const sent = useRef(value);
  const drop = useRef(onDrop);
  useEffect(() => {
    drop.current = onDrop;
  });
  useEffect(() => () => drop.current(), []);
  return (
    <Textarea
      aria-label={label}
      value={text}
      disabled={disabled}
      spellCheck={false}
      className="min-h-9"
      onChange={(e) => setText(e.target.value)}
      onBlur={() => {
        const next = text.trim();
        if (next === sent.current) return;
        sent.current = next;
        onSave(next);
      }}
    />
  );
}

function LineRow({
  line,
  busy,
  onPlay,
  onSave,
  onDrop,
  onTranslate,
  onSpeak,
  canSpeak,
}: {
  line: DubLine;
  busy: boolean;
  onPlay: () => void;
  onSave: (field: "source" | "target", text: string) => void;
  onDrop: (field: "source" | "target") => void;
  onTranslate: () => void;
  onSpeak: () => void;
  canSpeak: boolean;
}) {
  const at = formatClock(line.start_s, true);
  const marks = [
    line.take && line.take_stale && "Changed",
    line.take && !line.take_stale && line.take.problem && "Unclear",
    line.place?.long && "Too long",
  ].filter(Boolean);
  return (
    <li className="space-y-2 py-4">
      <div className="flex min-h-8 items-center gap-2">
        <span className="readout text-muted-foreground">{at}</span>
        {marks.map((m) => (
          <span
            key={String(m)}
            className="text-warn text-xs font-medium"
            title={m === "Unclear" && line.take?.heard ? `Heard: ${line.take.heard}` : undefined}
          >
            {m}
          </span>
        ))}
        <span className="flex-1" />
        {line.translation_stale && line.source && (
          <Button variant="ghost" size="sm" disabled={busy} onClick={onTranslate}>
            <LanguagesIcon />
            Translate
          </Button>
        )}
        <Button variant="ghost" size="icon" aria-label={`Play the line at ${at}`} onClick={onPlay}>
          <PlayIcon />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label={line.take ? `Redo the line at ${at}` : `Speak the line at ${at}`}
          title={line.take ? "Redo" : "Speak"}
          disabled={busy || !canSpeak || !line.target.trim()}
          onClick={onSpeak}
        >
          <RefreshCwIcon />
        </Button>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <LineText
          key={`en ${line.source}`}
          label={`English at ${at}`}
          value={line.source}
          disabled={busy}
          onSave={(text) => text && onSave("source", text)}
          onDrop={() => onDrop("source")}
        />
        <LineText
          key={`es ${line.target}`}
          label={`Spanish at ${at}`}
          value={line.target}
          disabled={busy}
          onSave={(text) => onSave("target", text)}
          onDrop={() => onDrop("target")}
        />
      </div>
    </li>
  );
}

export function DubPage() {
  const { id = "" } = useParams();
  const qc = useQueryClient();
  const key = useMemo(() => ["dubs", "one", id], [id]);
  const query = useQuery({
    queryKey: key,
    queryFn: () => dubApi.get(id),
    // Lines fill in while a job runs.
    refetchInterval: (q) => (q.state.data?.job_id ? 2000 : false),
  });
  const setup = useQuery({ queryKey: ["dubs", "setup"], queryFn: () => dubApi.setup() });
  const voices = useVoices();
  const cancel = useCancelJob();
  const [side, setSide] = useState<Side>("dub");
  const [started, setStarted] = useState<string | null>(null);
  const player = useRef<PlayerHandle>(null);
  const [saves] = useState(createSaveQueue);
  const dub = query.data;

  const running = dub?.job_id ?? null;
  // A job started before this page opened is followed too.
  const jobId = running ?? started;
  const { job, active } = useJobStream(jobId);
  const busy = Boolean(running) || active;
  const finished = job && !active ? job.status : null;
  useEffect(() => {
    if (finished) void qc.invalidateQueries({ queryKey: ["dubs"] });
  }, [finished, qc]);

  // The queue button only polls once it knows something is running.
  useEffect(() => {
    if (jobId) void qc.invalidateQueries({ queryKey: qk.jobs });
  }, [jobId, qc]);

  const put = (next: Dub) => qc.setQueryData(key, next);
  const fail = (error: unknown) => {
    toast.error(errorMessage(error));
    void query.refetch();
  };
  // Shown before the save counts as done, so what waits for it sees the result.
  const keep = (change: () => Promise<Dub>, key?: string) => saves.add(async () => void put(await change()), key);
  const saved = async () => {
    if (!(await saves.settled())) throw new Error("Your last change isn't saved. Try again.");
  };
  const update = useMutation({
    mutationFn: (patch: { voice_id?: string | null; consent?: boolean }) =>
      keep(() => dubApi.update(id, patch)),
    onError: fail,
  });
  const saveLine = useMutation({
    mutationFn: (v: { line: string; field: "source" | "target"; text: string }) =>
      keep(() => dubApi.updateLine(id, v.line, { [v.field]: v.text }), `${v.line} ${v.field}`),
    onError: fail,
  });
  const run = useMutation({
    // The click that starts a job also leaves the text box, which saves it.
    mutationFn: async (start: () => Promise<JobRef | null>) => {
      await saved();
      return await start();
    },
    onSuccess: (ref) => {
      if (!ref) return;
      setStarted(ref.job_id);
      void query.refetch();
    },
    onError: fail,
  });
  const save = useMutation({
    mutationFn: async (kind: "mp4" | "srt") => {
      await saved();
      const current = qc.getQueryData<Dub>(key) ?? dub!;
      const stem = `${current.name.replace(/[\\/:*?"<>|]+/g, "").trim() || "dub"} (Spanish)`;
      if (kind === "srt") {
        saveBlob(new Blob([await dubApi.subtitles(id)], { type: "text/plain;charset=utf-8" }), `${stem}.srt`);
        return;
      }
      const { exportDub } = await import("@/lib/dub-video");
      saveBlob(await exportDub(dubMedia.video(id), dubMedia.mix(current), dubMedia.original(id)), `${stem}.mp4`);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const cloned = useMemo(() => (voices.data ?? []).filter((v) => v.kind === "clone" && v.reference_file), [voices.data]);

  if (query.isError) {
    return (
      <EmptyState title={errorMessage(query.error)} tone="error" action={<Link to="/dubs" className="underline underline-offset-4">All dubs</Link>} />
    );
  }
  if (!dub) return <Skeleton className="h-96 w-full" />;

  const missing = setup.data?.needs.some((n) => !n.ready) ?? false;
  const ownVoice = dub.voice_id === null;
  const allowed = !ownVoice || Boolean(dub.consent_at);
  const pending = linesToSpeak(dub);
  const untranslated = dub.lines.filter((l) => l.translation_stale);
  const locked = busy || run.isPending;
  // An English line saved by this very click needs translating first.
  const speakAll = async () => {
    if (!qc.getQueryData<Dub>(key)?.lines.some((l) => l.translation_stale)) return await dubApi.speak(id);
    toast("Translate the changed lines first.");
    return null;
  };

  return (
    <div className="grid w-full items-start gap-x-8 gap-y-6 lg:grid-cols-2">
      <div className="space-y-4 lg:sticky lg:top-0">
        <h1 className="truncate text-lg font-semibold">{dub.name}</h1>
        <Player dub={dub} side={side} playerRef={player} />
        {dub.mix_version && (
          <Tabs value={side} onValueChange={(v) => setSide(v as Side)}>
            <TabsList className="w-full">
              <TabsTrigger value="original">Original</TabsTrigger>
              <TabsTrigger value="dub">Spanish</TabsTrigger>
            </TabsList>
          </Tabs>
        )}

        {dub.lines.length > 0 && (
          <div className="border-border space-y-4 border-t pt-4">
            <div className="space-y-1.5">
              <Label>Voice</Label>
              <VoiceCombobox
                aria-label="Voice"
                className="w-full"
                voices={cloned}
                value={dub.voice_id ?? OWN}
                disabled={locked}
                options={[
                  { value: OWN, label: "Speaker's own voice" },
                  ...cloned.map((v) => ({ value: v.id, label: v.name })),
                ]}
                onChange={(v) => update.mutate({ voice_id: v === OWN ? null : v })}
              />
            </div>
            {ownVoice && (
              <div className="flex items-center justify-between gap-4">
                <Label htmlFor="dub-consent">I have permission to use this voice</Label>
                <Switch
                  id="dub-consent"
                  checked={Boolean(dub.consent_at)}
                  disabled={locked}
                  onCheckedChange={(consent) => update.mutate({ consent })}
                />
              </div>
            )}
          </div>
        )}

        {busy ? (
          <div className="space-y-1.5" aria-live="polite">
            <div className="flex items-center justify-between gap-3">
              <p className="text-muted-foreground text-xs">{job?.message || "Waiting to start"}</p>
              {jobId && (
                <Button variant="ghost" size="sm" onClick={() => cancel.mutate(jobId)}>
                  Cancel
                </Button>
              )}
            </div>
            <Progress value={(job?.progress ?? 0) * 100} className="h-1" />
          </div>
        ) : missing ? (
          <Button size="lg" className="w-full" asChild>
            <Link to="/dubs">Install what dubbing needs</Link>
          </Button>
        ) : dub.lines.length === 0 ? (
          <Button size="lg" className="w-full" disabled={locked || !dub.audio_ready} onClick={() => run.mutate(() => dubApi.prepare(id))}>
            <LanguagesIcon />
            Transcribe and translate
          </Button>
        ) : untranslated.length > 0 ? (
          <Button size="lg" className="w-full" disabled={locked} onClick={() => run.mutate(() => dubApi.translate(id))}>
            <LanguagesIcon />
            {`Translate ${untranslated.length} ${untranslated.length === 1 ? "line" : "lines"}`}
          </Button>
        ) : (
          pending.length > 0 && (
            <Button size="lg" className="w-full" disabled={locked || !allowed} onClick={() => run.mutate(speakAll)}>
              {`Speak ${pending.length} ${pending.length === 1 ? "line" : "lines"}`}
            </Button>
          )
        )}
        {job?.status === "error" && !busy && <FailureCard compact failure={job.failure} error={job.error} />}

        {dub.mix_version && !busy && (
          <div className="flex flex-wrap gap-2">
            <Button
              variant={pending.length || untranslated.length ? "outline" : "default"}
              disabled={save.isPending}
              onClick={() => save.mutate("mp4")}
            >
              {save.isPending && save.variables === "mp4" ? <Loader2Icon className="animate-spin" /> : <DownloadIcon />}
              Export MP4
            </Button>
            <Button variant="outline" disabled={save.isPending} onClick={() => save.mutate("srt")}>
              <CaptionsIcon />
              Subtitles
            </Button>
          </div>
        )}
      </div>

      {dub.lines.length > 0 ? (
        <ul className={cn("divide-border min-w-0 divide-y", "max-lg:border-border max-lg:border-t")} aria-label="Lines">
          {dub.lines.map((line) => (
            <LineRow
              key={line.id}
              line={line}
              busy={locked}
              canSpeak={allowed && !missing}
              onPlay={() => {
                const place = side === "dub" ? line.place : null;
                player.current?.play(place?.start_s ?? line.start_s, place?.end_s ?? line.end_s);
              }}
              onSave={(field, text) => saveLine.mutate({ line: line.id, field, text })}
              onDrop={(field) => saves.discard(`${line.id} ${field}`)}
              onTranslate={() => run.mutate(() => dubApi.translate(id, [line.id]))}
              onSpeak={() => run.mutate(() => dubApi.speak(id, [line.id]))}
            />
          ))}
        </ul>
      ) : (
        !busy && <EmptyState title="No lines yet" size="sm" />
      )}
    </div>
  );
}

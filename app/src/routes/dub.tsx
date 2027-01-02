/**
 * One dub: the video, the voices and the next step on the left; every line on
 * the right, in one of the dub's languages at a time.
 *
 * The MP4 is only put together on export (lib/dub-video.ts).
 */

import { useIsMutating, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";

import { ConfirmDialog, type Confirmation } from "@/components/dub/confirm-dialog";
import { ExportBar } from "@/components/dub/export-bar";
import { LanguagesRow } from "@/components/dub/languages-row";
import { LineRow, type LineActions } from "@/components/dub/line-row";
import { exportKey, languageInfo, languageOption, lineCount, linesToTranslate, needsVoice, nextWork, rowsOf, timeLeft, voiceless, workLeft, type Work } from "@/components/dub/model";
import { createNowPlaying } from "@/components/dub/now-playing";
import { Player, type PlayerHandle } from "@/components/dub/player";
import { useDubPrefs } from "@/components/dub/prefs";
import { Speakers } from "@/components/dub/speakers";
import { readSubtitles } from "@/components/dub/subtitle-file";
import { UseSubtitles } from "@/components/dub/use-subtitles";
import { useLineEdits } from "@/components/dub/use-line-edits";
import { EmptyState } from "@/components/empty-state";
import { FailureCard } from "@/components/failure-card";
import { TogglePill } from "@/components/filter-pills";
import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { VoiceAvatar } from "@/components/voice-avatar";
import { useJobStream } from "@/hooks/use-job-stream";
import { errorMessage, type JobRef } from "@/lib/api";
import { dubApi, type Dub, type DubPatch, type SubtitleStyle } from "@/lib/dub-api";
import { AudioLinesIcon, CaptionsIcon, LanguagesIcon } from "@/lib/icons";
import { qk, useCancelJob, useVoices } from "@/lib/queries";
import { createSaveQueue } from "@/lib/save-queue";

/** Value of "find out what is spoken" in the language picker. */
const DETECT = "detect";

type Side = "original" | "dub";

/** Bring a line to the middle, and again once the rows around it have their real heights. */
function showLine(row: HTMLElement) {
  const center = () => row.scrollIntoView({ block: "center" });
  center();
  requestAnimationFrame(() => requestAnimationFrame(center));
}

/** A number that changes when the object does. */
const versions = new WeakMap<object, number>();
let lastVersion = 0;
function versionOf(value: object): number {
  const version = versions.get(value) ?? ++lastVersion;
  versions.set(value, version);
  return version;
}

export function DubPage() {
  const { id = "" } = useParams();
  // Everything the page holds belongs to one dub.
  return <DubEditor key={id} id={id} />;
}

function DubEditor({ id }: { id: string }) {
  const navigate = useNavigate();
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
  const [picked, setPicked] = useState<string | null>(null);
  const [started, setStarted] = useState<string | null>(null);
  const [ask, setAsk] = useState<Confirmation | null>(null);
  /** "Detect" was chosen after the lines were made: the first of those lines. New lines settle it. */
  const [redetectFrom, setRedetectFrom] = useState<string | null>(null);
  const player = useRef<PlayerHandle>(null);
  const list = useRef<HTMLUListElement>(null);
  const [playing] = useState(createNowPlaying);
  const [saves] = useState(createSaveQueue);
  const dub = query.data;

  const running = dub?.job_id ?? null;
  // A job this page didn't start is followed too, and remembered, so that how
  // it ended is still shown once the dub no longer names it.
  if (running && running !== started) setStarted(running);
  const jobId = running ?? started;
  const { job, active: following, error: lost } = useJobStream(jobId);
  // Jobs are forgotten when the server restarts; one it can't find isn't running.
  const active = following && !lost;
  const busy = Boolean(running) || active;
  const exporting = useIsMutating({ mutationKey: exportKey(id) }) > 0;
  const finished = job && !active ? job.status : null;
  useEffect(() => {
    if (finished) void qc.invalidateQueries({ queryKey: ["dubs"] });
  }, [finished, qc]);

  // The queue button only polls once it knows something is running.
  useEffect(() => {
    if (jobId) void qc.invalidateQueries({ queryKey: qk.jobs });
  }, [jobId, qc]);

  const current = () => qc.getQueryData<Dub>(key);
  const put = (next: Dub) => qc.setQueryData(key, next);
  const fail = (error: unknown) => {
    toast.error(errorMessage(error));
    void query.refetch();
  };
  // Shown before the save counts as done, so what waits for it sees the result.
  const keep = (change: () => Promise<Dub>) => saves.add(async () => void put(await change()));
  const edits = useLineEdits(dub, saves, { current, put, onError: fail });
  const saved = async () => {
    if (!(await saves.settled())) throw new Error("Your last change isn't saved. Try again.");
    return current()!;
  };
  const update = useMutation({
    // Worked out when its turn comes, from what the changes before it left.
    mutationFn: (patch: (now: Dub) => DubPatch) => keep(() => dubApi.update(id, patch(current()!))),
    onError: fail,
  });
  const setSpeaker = useMutation({
    mutationFn: (v: { line: string; speaker: string }) => keep(() => dubApi.updateLine(id, v.line, { speaker: v.speaker })),
    onError: fail,
  });
  const run = useMutation({
    // The click that starts a job also leaves the text box, which saves it.
    mutationFn: async (start: (now: Dub) => Promise<JobRef | null>) => await start(await saved()),
    onSuccess: (ref) => {
      if (!ref) return;
      setStarted(ref.job_id);
      void query.refetch();
    },
    onError: fail,
  });
  const remove = useMutation({
    mutationFn: () => dubApi.remove(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["dubs", "list"] });
      navigate("/dubs");
    },
    onError: fail,
  });

  /** The style as it is being changed, until the server has it. */
  const [style, setStyle] = useState<SubtitleStyle | null>(null);
  const nextStyle = useRef<SubtitleStyle | null>(null);
  const styleWaits = useRef(false);
  const changeStyle = (next: SubtitleStyle) => {
    setStyle(next);
    nextStyle.current = next;
    // Dragging through colours gives many: only the last one waiting is saved.
    if (styleWaits.current) return;
    styleWaits.current = true;
    let sent: SubtitleStyle | null = null;
    keep(() => {
      styleWaits.current = false;
      sent = nextStyle.current;
      return dubApi.update(id, { subtitle_style: sent! });
    })
      .catch(fail)
      .finally(() => {
        if (nextStyle.current === sent) setStyle(null);
      });
  };

  const shown = dub?.languages.find((l) => l.code === picked) ?? dub?.languages[0] ?? null;
  const rows = useMemo(() => (dub ? rowsOf(dub, shown) : []), [dub, shown]);
  const heard = (side === "dub" || !dub?.video) && shown?.mix_version ? shown : null;
  const spans = useMemo(
    () => rows.map(({ line, text }) => ({ ...((heard && text?.place) || line), id: line.id })),
    [rows, heard],
  );

  const prepare = (options?: { restart: boolean }) => run.mutate(() => dubApi.prepare(id, options));
  const translate = (languages: string[], line_ids?: string[]) =>
    run.mutate(() => dubApi.translate(id, { languages, line_ids }));
  const speak = (languages: string[], line_ids?: string[]) =>
    run.mutate(async (now) => {
      // A line saved by this very click needs translating first.
      const stale = now.languages
        .filter((l) => languages.includes(l.code))
        .flatMap(linesToTranslate)
        .some((t) => !line_ids || line_ids.includes(t.line_id));
      if (!stale) return await dubApi.speak(id, { languages, line_ids });
      toast(line_ids ? "Translate the changed line first." : "Translate the changed lines first.");
      return null;
    });

  const { subtitles, setSubtitles } = useDubPrefs();
  const [styling, setStyling] = useState(false);
  const captioned = dub?.video && shown && (subtitles || styling) ? shown : null;
  const cues = useQuery({
    queryKey: ["dubs", "cues", id, captioned?.code, captioned && versionOf(captioned)],
    queryFn: () => dubApi.cues(id, captioned!.code),
    enabled: captioned !== null,
    // While an edit's new ones load, the ones on screen stay; another language's don't.
    placeholderData: (before, query) => (query?.queryKey[3] === captioned?.code ? before : undefined),
    gcTime: 10_000,
  });

  const sourceCode = dub?.source_language;
  const targetCode = shown?.code;
  const source = useMemo(() => (sourceCode ? languageInfo(setup.data, sourceCode) : null), [setup.data, sourceCode]);
  const target = useMemo(() => (targetCode ? languageInfo(setup.data, targetCode) : null), [setup.data, targetCode]);
  const speakers = dub?.speakers;
  const speakerOptions = useMemo(
    () =>
      speakers && speakers.length > 1
        ? speakers.map((s) => {
            const voice = voices.data?.find((v) => v.id === s.voice_id);
            return {
              value: s.id,
              label: s.name,
              keywords: voice?.name,
              icon: voice && <VoiceAvatar voice={voice} className="size-5 shrink-0 rounded-full" />,
            };
          })
        : null,
    [speakers, voices.data],
  );

  // The rows get one object that never changes, and it asks for the latest.
  const latest = useRef<LineActions>(null);
  const [actions] = useState<LineActions>(() => ({
    play: (...args) => latest.current?.play(...args),
    setSpeaker: (...args) => latest.current?.setSpeaker(...args),
    translate: (...args) => latest.current?.translate(...args),
    speak: (...args) => latest.current?.speak(...args),
  }));
  useEffect(() => {
    latest.current = {
      play: (line) => {
        const at = spans.find((s) => s.id === line);
        if (at) player.current?.play(at.start_s, at.end_s);
      },
      setSpeaker: (line, speaker) => setSpeaker.mutate({ line, speaker }),
      translate: (line) => shown && translate([shown.code], [line]),
      speak: (line) => shown && speak([shown.code], [line]),
    };
  });

  // A refetch that fails leaves the lines, and any unsaved edit, on screen.
  if (query.isError && !dub) {
    return (
      <EmptyState title={errorMessage(query.error)} tone="error" action={<Link to="/dubs" className="underline underline-offset-4">All dubs</Link>} />
    );
  }
  if (!dub) return <Skeleton className="h-96 w-full" />;

  const info = (code: string) => languageInfo(setup.data, code);
  const missing = setup.data?.needs.some((n) => !n.ready) ?? false;
  const locked = busy || run.isPending || exporting;
  const work = workLeft(dub, shown);
  const left = [work.all, work.one].filter((w) => w !== null);
  const redetect = redetectFrom !== null && redetectFrom === dub.lines[0]?.id;
  const without = voiceless(dub);
  const fromFile = dub.origin === "subtitles";
  const rechosen = dub.source_choice === null ? redetect : dub.source_choice !== dub.source_language;

  const transcribeAgain = () =>
    setAsk({
      title: fromFile ? "Transcribe the video?" : "Transcribe again?",
      description: `Replaces ${lineCount(dub.lines.length)}, with every translation and take.`,
      action: fromFile ? "Transcribe" : "Transcribe again",
      onConfirm: () => prepare({ restart: true }),
    });
  const takeSubtitles = (file: File, language: string) => {
    const go = () =>
      run.mutate(async () => {
        put(await dubApi.addSubtitles(id, { text: await readSubtitles(file, language), language }));
        return missing ? null : await dubApi.prepare(id);
      });
    if (!dub.lines.length) return go();
    setAsk({
      title: "Use these subtitles?",
      description: `Replaces ${lineCount(dub.lines.length)}, with every translation and take.`,
      action: "Replace",
      onConfirm: go,
    });
  };

  const workLabel = ({ kind, codes, texts }: Work) => {
    const where =
      codes.length > 1 ? ` in ${codes.length} languages` : dub.languages.length > 1 ? ` in ${info(codes[0]!).name}` : "";
    return `${kind === "translate" ? "Translate" : "Speak"} ${lineCount(texts.length)}${where}`;
  };
  const addLanguage = (code: string) =>
    update.mutate((now) => ({ languages: [...now.languages.map((l) => l.code), code] }), { onSuccess: () => setPicked(code) });
  const removeLanguage = (code: string) => {
    const go = () => update.mutate((now) => ({ languages: now.languages.map((l) => l.code).filter((c) => c !== code) }));
    const language = dub.languages.find((l) => l.code === code);
    if (!language?.lines.some((l) => l.text || l.take)) return go();
    setAsk({
      title: `Remove ${info(code).name}?`,
      description: "Deletes its translation and takes.",
      action: "Remove",
      onConfirm: go,
    });
  };

  return (
    // One column on a phone, where the left side's parts join the page's own
    // flow so the video can stay in view down the whole list.
    <div className="flex w-full flex-col gap-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-8">
      {/* Scrolls by itself when many speakers make it taller than the window;
          the padding keeps that from cutting off focus rings. */}
      <div className="max-lg:contents lg:sticky lg:top-0 lg:-m-1 lg:max-h-(--panel-h) lg:space-y-4 lg:overflow-x-hidden lg:overflow-y-auto lg:p-1">
        <h1 className="truncate text-lg font-semibold">{dub.name}</h1>
        <Player
          ref={player}
          dub={dub}
          language={heard}
          spans={spans}
          playing={playing}
          subtitles={
            captioned && cues.data && target ? { cues: cues.data, style: style ?? dub.subtitle_style, language: target } : null
          }
          className="max-lg:bg-background max-lg:sticky max-lg:top-0 max-lg:z-10 max-lg:-my-2 max-lg:py-2"
        />
        {dub.video && dub.lines.length > 0 && target && (
          <div className="flex items-center gap-2 pointer-coarse:[&>button]:h-11">
            {shown?.mix_version && (
              <Tabs value={side} onValueChange={(v) => setSide(v as Side)} className="min-w-0 flex-1">
                <TabsList className="w-full">
                  <TabsTrigger value="original">Original</TabsTrigger>
                  <TabsTrigger value="dub">{target.name}</TabsTrigger>
                </TabsList>
              </Tabs>
            )}
            <TogglePill
              label="Subtitles"
              icon={<CaptionsIcon aria-hidden="true" />}
              pressed={subtitles}
              onToggle={() => setSubtitles(!subtitles)}
            />
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <Label>From</Label>
          {fromFile ? (
            <span className="text-sm">{source?.name}</span>
          ) : (
            <Combobox
              aria-label="From"
              searchPlaceholder="Search languages"
              className="w-52 pointer-coarse:h-11"
              value={dub.source_choice ?? DETECT}
              disabled={locked || !setup.data}
              options={[
                { value: DETECT, label: source && dub.source_choice === null && !redetect ? `Detect · ${source.name}` : "Detect" },
                ...(setup.data?.inputs ?? []).map(languageOption),
              ]}
              onChange={(code) => {
                const choice = code === DETECT ? null : code;
                if (choice === dub.source_choice) return;
                setRedetectFrom(choice === null ? (dub.lines[0]?.id ?? null) : null);
                update.mutate(() => ({ source_language: choice }));
              }}
            />
          )}
          {dub.video && dub.lines.length > 0 && (rechosen || fromFile) && !missing && (
            <Button variant="outline" className="pointer-coarse:h-11" disabled={locked} onClick={transcribeAgain}>
              {fromFile ? "Transcribe" : "Transcribe again"}
            </Button>
          )}
          {dub.video && setup.data && (
            <UseSubtitles
              languages={setup.data.text_languages}
              spoken={dub.source_language ?? dub.source_choice}
              disabled={locked}
              onFile={takeSubtitles}
            />
          )}
        </div>

        {dub.lines.length > 0 && (
          <Speakers
            dub={dub}
            voices={voices.data}
            max={setup.data?.max_speakers ?? dub.speakers.length}
            locked={locked}
            onChange={(change) => update.mutateAsync((now) => ({ speakers: change(now.speakers) }))}
            onRemove={(speaker) => {
              const go = () => update.mutate((now) => ({ speakers: now.speakers.filter((s) => s.id !== speaker.id) }));
              const theirs = dub.lines.filter((l) => l.speaker === speaker.id).length;
              if (!theirs) return go();
              setAsk({
                title: `Remove ${speaker.name}?`,
                description: `${lineCount(theirs)} will go to ${dub.speakers.find((s) => s.id !== speaker.id)!.name}.`,
                action: "Remove",
                onConfirm: go,
              });
            }}
            onConsent={(consent) => update.mutate(() => ({ consent }))}
          />
        )}

        {busy ? (
          <div className="space-y-1.5">
            {/* Just the step: the line and the time change every few seconds. */}
            <p className="sr-only" role="status">
              {job?.message?.split(":")[0]}
            </p>
            <div className="flex items-center justify-between gap-3">
              <p className="text-muted-foreground text-xs">
                {[job?.message || "Waiting to start", job?.status === "running" && timeLeft(job.eta_s)].filter(Boolean).join(" · ")}
              </p>
              {jobId && (
                <Button variant="ghost" size="sm" className="pointer-coarse:h-11" onClick={() => cancel.mutate(jobId)}>
                  Cancel
                </Button>
              )}
            </div>
            <Progress value={(job?.progress ?? 0) * 100} className="h-1" />
          </div>
        ) : dub.video && !dub.audio_ready ? (
          <EmptyState
            size="sm"
            title="No sound in this dub"
            action={
              <Button
                variant="destructive"
                disabled={remove.isPending}
                onClick={() =>
                  setAsk({
                    title: `Delete ${dub.name}?`,
                    description: "Deletes the video, its lines and its takes.",
                    action: "Delete",
                    onConfirm: () => remove.mutate(),
                  })
                }
              >
                Delete
              </Button>
            }
          />
        ) : missing ? (
          <Button size="lg" className="w-full" asChild>
            <Link to="/dubs">Install what dubbing needs</Link>
          </Button>
        ) : dub.lines.length === 0 && !dub.unfinished ? (
          <Button size="lg" className="w-full pointer-coarse:h-11" disabled={locked} onClick={() => prepare()}>
            <LanguagesIcon />
            Transcribe and translate
          </Button>
        ) : (
          (dub.unfinished || left.length > 0) && (
            <div className="space-y-2">
              {dub.unfinished && (
                <div className="flex items-center gap-3">
                  <Button size="lg" className="flex-1 pointer-coarse:h-11" disabled={locked} onClick={() => prepare()}>
                    <LanguagesIcon />
                    Continue
                  </Button>
                  <span className="readout text-muted-foreground">
                    {dub.unfinished.done} of {dub.unfinished.total}
                  </span>
                </div>
              )}
              {left.map((w, i) => (
                <Button
                  key={i}
                  size="lg"
                  variant={i === 0 && !dub.unfinished ? "default" : "outline"}
                  className="w-full pointer-coarse:h-11"
                  disabled={locked || (w.kind === "speak" && (dub.unfinished !== null || needsVoice(dub, w.texts.map((t) => t.line_id))))}
                  onClick={() => (w.kind === "translate" ? translate : speak)(w.codes)}
                >
                  {w.kind === "translate" ? <LanguagesIcon /> : <AudioLinesIcon />}
                  {workLabel(w)}
                </Button>
              ))}
            </div>
          )
        )}
        {job?.status === "error" && !busy && <FailureCard compact failure={job.failure} error={job.error} />}

        <ExportBar
          dub={dub}
          shown={shown}
          rows={rows}
          finished={!shown || nextWork([shown]) === null}
          busy={locked}
          saved={saved}
          style={style ?? dub.subtitle_style}
          onStyle={changeStyle}
          onStyling={setStyling}
          onJump={(lineId) => {
            playing.setFollow(false);
            const row = list.current?.querySelector<HTMLElement>(`[data-line="${CSS.escape(lineId)}"]`);
            if (!row) return;
            row.focus({ preventScroll: true, focusVisible: true });
            showLine(row);
          }}
        />
      </div>

      <div className="max-lg:border-border min-w-0 max-lg:border-t max-lg:pt-4">
        <LanguagesRow
          dub={dub}
          setup={setup.data}
          shown={shown}
          locked={locked || update.isPending}
          onShow={setPicked}
          onAdd={addLanguage}
          onRemove={removeLanguage}
        />
        {dub.lines.length > 0 ? (
          <ul ref={list} className="divide-border border-border mt-4 divide-y border-t" aria-label="Lines">
            {rows.map((row) => (
              <LineRow
                key={row.line.id}
                row={row}
                source={source}
                target={target}
                speakers={speakerOptions}
                edits={edits}
                playing={playing}
                busy={locked}
                canPlay={dub.video !== null || heard !== null}
                canSpeak={!missing && !dub.unfinished && !without.has(row.line.speaker)}
                actions={actions}
              />
            ))}
          </ul>
        ) : (
          !busy && (dub.audio_ready || !dub.video) && <EmptyState title="No lines yet" size="sm" className="mt-4" />
        )}
      </div>
      <ConfirmDialog ask={ask} onClose={() => setAsk(null)} />
    </div>
  );
}

/**
 * The recording booth: a guided session that gets the takes a good singing
 * voice needs, one exercise at a time.
 *
 * One surface carries the session: the pitch roll, with the line to sing,
 * your voice through it, and a keyboard edge lit by what you have sung so
 * far. The mic and your range are small controls on that surface rather
 * than panels beside it. Under it, the exercise in plain type, one round
 * record button, and the whole session as a thin timeline.
 *
 * Every take gets a report before you keep it (level, notes, how much was
 * singing), and kept takes go straight into the voice's training clips. The
 * per-note coverage is what the first real training run lacked
 * (mirli-voice-training/NOTES.md): 5.5 minutes of files, 142 s of singing,
 * almost none of it words up high.
 */

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { getText, useText } from "@/i18n/app";
import { singingText } from "@/i18n/en/app/singing";
import { fmt, rich } from "@/i18n/format";
import { LevelMeter } from "@/components/coach/coach-visuals";
import { BoothLayout, type BoothPanel } from "@/components/coach/booth-layout";
import { PitchRoll } from "@/components/coach/pitch-roll";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { api, errorMessage, type Voice } from "@/lib/api";
import { CoachEngine, clock, type RecordedTake } from "@/lib/coach-engine";
import { useCoachStore, useVoiceCoach } from "@/lib/coach-store";
import { useTakeReadings } from "@/lib/take-analysis";
import { RichPicker } from "@/components/rich-picker";
import { SoundOption } from "@/components/sound-option";
import { parseScript } from "@/lib/music-track";
import { alongGuide, lineAtTime, type AlongGuide } from "@/lib/along-guide";
import { detectKey, keyLabel, keyName, type Mode as KeyMode, type SongKey } from "@/lib/key-detect";
import {
  ChartNoAxesGanttIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  HeadphonesIcon,
  ListMusicIcon,
  MicIcon,
  PianoIcon,
  PlayIcon,
  RotateCcwIcon,
  ScrollTextIcon,
  SquareIcon,
} from "@/lib/icons";
import { qk, useSounds } from "@/lib/queries";
import { cn } from "@/lib/utils";
import {
  MIN_RANGE,
  VOICED_GOAL_S,
  buildSteps,
  coverage as sumCoverage,
  floatsToWav,
  foldSamples,
  noteName,
  reviewTake,
  takeIsUsable,
  thinBands,
  type CoachStep,
  type TakeFlag,
} from "@/lib/vocal-coach";
import { scrollBehavior } from "@/lib/scroll-behavior";

type Mode = "idle" | "running" | "review" | "saving";

/** E1 to C7, for the range pickers. */
const RANGE_NOTES = Array.from({ length: 61 }, (_, j) => 28 + j);

/** Where the booth puts its controls: the page's top bar and bottom dock. */
export type BoothSlots = { top: HTMLElement | null; dock: HTMLElement | null; nav: HTMLElement | null };

export function TakeCoach({
  voice,
  disabled,
  slots,
  extraPanels = [],
}: {
  voice: Voice;
  disabled: boolean;
  slots: BoothSlots;
  /** More panels for the booth, such as the voice's takes. */
  extraPanels?: BoothPanel[];
}) {
  const text = useText(singingText);
  const t = text.coach;
  const qc = useQueryClient();
  const engine = useMemo(() => new CoachEngine(), []);
  useEffect(() => () => engine.close(), [engine]);
  const micOn = useSyncExternalStore(
    useCallback((fn) => engine.subscribe(fn), [engine]),
    () => engine.micOn,
  );
  const auditioning = useSyncExternalStore(
    useCallback((fn) => engine.subscribe(fn), [engine]),
    () => engine.auditioning,
  );

  const coach = useVoiceCoach(voice.id);
  const phones = useCoachStore((s) => s.phones);
  const setPhones = useCoachStore((s) => s.setPhones);
  const setRange = useCoachStore((s) => s.setRange);
  const keepTake = useCoachStore((s) => s.keep);
  const skipStep = useCoachStore((s) => s.skip);
  const prune = useCoachStore((s) => s.prune);

  // Forget kept takes whose clip was deleted from the voice.
  const sampleKey = (voice.samples ?? []).map((s) => s.id).join(",");
  useEffect(() => {
    prune(voice.id, new Set(sampleKey ? sampleKey.split(",") : []));
  }, [prune, voice.id, sampleKey]);

  // `text`: the steps are written in the language of the moment.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const steps = useMemo(() => buildSteps(coach.low, coach.high), [coach.low, coach.high, text]);
  const firstOpen = steps.findIndex((s) => !coach.kept[s.id] && !coach.skipped.includes(s.id));
  const [idx, setIdx] = useState(Math.max(0, firstOpen));
  const step = steps[Math.min(idx, steps.length - 1)]!;
  const [mode, setMode] = useState<Mode>("idle");
  const [take, setTake] = useState<RecordedTake | null>(null);
  const [flags, setFlags] = useState<TakeFlag[]>([]);
  const [status, setStatus] = useState<string | null>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [backingId, setBackingId] = useState<string>("");
  const finding = useRef(false);

  const tracks = useSounds({ limit: 100, offset: 0 }, step.along === true);
  // Songs only: a separated stem (a child with no edit, e.g. "… (vocals)") is not a track to sing along with.
  const singable = (tracks.data?.items ?? []).filter((s) => s.duration_s >= 20 && !(s.parent_id && !s.edit));
  const backing = singable.find((s) => s.id === backingId) ?? null;

  // The track's key, so the roll can show which notes belong to the song.
  const [detected, setDetected] = useState<SongKey | null>(null);
  // Your correction wins over the guess, per track.
  const [keyOverride, setKeyOverride] = useState<Record<string, { tonic: number; mode: KeyMode }>>({});
  const [keyState, setKeyState] = useState<"idle" | "listening" | "unknown">("idle");
  const backingFile = step.along ? (backing?.file ?? null) : null;
  useEffect(() => {
    setDetected(null);
    if (!backingFile) {
      setKeyState("idle");
      return;
    }
    let live = true;
    setKeyState("listening");
    void detectKey(backingFile).then((k) => {
      if (!live) return;
      setDetected(k);
      setKeyState(k ? "idle" : "unknown");
    });
    return () => {
      live = false;
    };
  }, [backingFile]);
  const picked = backingFile ? keyOverride[backingFile] : undefined;
  const songKey: Pick<SongKey, "tonic" | "mode"> | null = picked ?? detected;

  // The sing-along track's melody and lyric timing (lib/along-guide.ts).
  const [guide, setGuide] = useState<AlongGuide | null>(null);
  const [guideStatus, setGuideStatus] = useState<string | null>(null);
  const alongLines = useMemo(() => (step.along && backing?.lyrics ? parseScript(backing.lyrics) : []), [step.along, backing?.lyrics]);
  const sungLines = alongLines.filter((l) => !l.isTag).length;
  useEffect(() => {
    setGuide(null);
    engine.setAlong(null);
    if (!step.along || !backing) {
      setGuideStatus(null);
      return;
    }
    let live = true;
    setGuideStatus(getText(singingText).along.gettingReady);
    alongGuide(backing, sungLines, coach.low, coach.high, (msg) => live && setGuideStatus(msg))
      .then((g) => {
        if (!live) return;
        engine.setAlong(g);
        setGuide(g);
        setGuideStatus(null);
      })
      .catch((err: unknown) => live && setGuideStatus(fmt(getText(singingText).along.noMelody, { error: errorMessage(err) })));
    return () => {
      live = false;
    };
  }, [engine, step.along, backing, sungLines, coach.low, coach.high]);

  useEffect(() => {
    if (mode === "idle") engine.preview(step);
  }, [engine, step, mode, micOn, guide]);

  // The current lyric line, from the track's own clock while it plays.
  const [line, setLine] = useState(-1);
  useEffect(() => {
    if (!guide) {
      setLine(-1);
      return;
    }
    const id = window.setInterval(() => {
      const t = engine.trackTime;
      setLine((prev) => {
        const next = t === null ? prev : lineAtTime(guide.lineStarts, t);
        return next === prev ? prev : next;
      });
    }, 120);
    return () => window.clearInterval(id);
  }, [engine, guide]);
  const lineEls = useRef(new Map<number, HTMLElement>());
  useEffect(() => {
    lineEls.current.get(line)?.scrollIntoView({ block: "center", behavior: scrollBehavior() });
  }, [line]);

  // Counts every take the voice has, not only the ones sung in this booth.
  const { stats } = useTakeReadings(voice);
  const cov = sumCoverage(stats);
  const voiced = stats.reduce((n, t) => n + t.voiced, 0);
  const thin = thinBands(cov, coach.low, coach.high);

  const turnOnMic = async (deviceId?: string) => {
    try {
      await engine.startMic(deviceId);
      const all = await navigator.mediaDevices.enumerateDevices();
      setDevices(all.filter((d) => d.kind === "audioinput"));
      setStatus(null);
    } catch (err) {
      setStatus(fmt(t.micFailed, { error: errorMessage(err) }));
    }
  };

  const select = (i: number) => {
    if (mode === "running" || mode === "saving") return;
    engine.stopListening();
    engine.stopAudition();
    setIdx(Math.max(0, Math.min(steps.length - 1, i)));
    setTake(null);
    setFlags([]);
    setMode("idle");
    setStatus(null);
  };

  const advance = () => {
    const next = steps.findIndex((s, i) => i > idx && !coach.kept[s.id] && !coach.skipped.includes(s.id));
    select(next >= 0 ? next : idx + 1);
  };

  const start = async () => {
    if (disabled || mode === "running" || mode === "saving") return;
    if (!micOn) {
      await turnOnMic();
      return;
    }
    if (step.along && !backing) {
      setStatus(t.pickTrackFirst);
      return;
    }
    engine.stopListening();
    setMode("running");
    setFlags([]);
    setStatus(null);
    const rec = await engine.record(step, { phones, backingUrl: backing?.file ?? null });
    if (!rec) {
      setMode("idle");
      return;
    }
    setTake(rec);
    setFlags(reviewTake(rec.stats, step));
    setMode("review");
  };

  const keep = async () => {
    if (!take || mode !== "review") return;
    engine.stopListening();
    setMode("saving");
    const before = new Set((voice.samples ?? []).map((s) => s.id));
    try {
      const updated = await api.addTrainingClip(voice.id, { file: floatsToWav(take.data, take.sampleRate) });
      const added = (updated.samples ?? []).find((s) => !before.has(s.id));
      const prev = coach.kept[step.id];
      if (prev) await api.deleteVoiceSample(voice.id, prev.sampleId).catch(() => {});
      if (added) keepTake(voice.id, step.id, { ...take.stats, sampleId: added.id, peaks: foldSamples(take.data) });
      void qc.invalidateQueries({ queryKey: qk.trainedVoices });
      setTake(null);
      setMode("idle");
      advance();
    } catch (err) {
      setMode("review");
      toast.error(t.keepFailed, { description: errorMessage(err) });
    }
  };

  const redo = () => {
    setTake(null);
    void start();
  };

  const skip = () => {
    if (mode === "running" || mode === "saving") return;
    skipStep(voice.id, step.id);
    advance();
  };

  const find = async (which: "low" | "high") => {
    if (!micOn || finding.current || mode === "running") return;
    finding.current = true;
    const m = await engine.find((n) =>
      setStatus(fmt(which === "low" ? t.holdLowest : t.holdHighest, { n })),
    );
    finding.current = false;
    if (m === null) {
      setStatus(t.noSteadyNote);
      return;
    }
    setStatus(fmt(t.gotNote, { note: noteName(m) }));
    if (which === "low") setRange(voice.id, m, Math.max(coach.high, m + MIN_RANGE));
    else setRange(voice.id, Math.min(coach.low, m - MIN_RANGE), m);
  };

  // Space starts or stops, Enter keeps, R redoes: hands stay off the mouse
  // while you sing.
  const audition = () => (engine.auditioning ? engine.stopAudition() : void engine.audition(step, backingFile));
  const keys = useRef({ start, keep, redo, audition, mode, stop: () => engine.stop() });
  useEffect(() => {
    keys.current = { start, keep, redo, audition, mode, stop: () => engine.stop() };
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement | null)?.closest("input, textarea, select, button, [role=combobox], [role=listbox]")) return;
      const k = keys.current;
      if (e.code === "Space") {
        e.preventDefault();
        if (k.mode === "running") k.stop();
        else if (k.mode === "idle") void k.start();
      } else if (e.key === "Enter" && k.mode === "review") {
        e.preventDefault();
        void k.keep();
      } else if ((e.key === "r" || e.key === "R") && k.mode === "review") {
        k.redo();
      } else if ((e.key === "l" || e.key === "L") && k.mode === "idle") {
        k.audition();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const kept = coach.kept[step.id];
  const usable = takeIsUsable(flags);
  const lyrics = backing?.lyrics ?? step.lyrics;

  const transport = (
    <Transport
      mode={mode}
      kept={Boolean(kept)}
      disabled={disabled}
      usable={usable}
      auditioning={auditioning}
      canAudition={Boolean(step.path) || Boolean(backingFile)}
      onAudition={audition}
      onStart={() => void start()}
      onStop={() => engine.stop()}
      onKeep={() => void keep()}
      onRedo={redo}
      onListen={() => take && engine.listen(take)}
      onPrev={() => select(idx - 1)}
      onNext={() => select(idx + 1)}
      atStart={idx === 0}
      atEnd={idx >= steps.length - 1}
    />
  );
  const hint =
    (disabled ? t.hints.training : status) ??
    (mode === "running"
      ? step.path
        ? t.hints.followLine
        : t.hints.recording
      : mode === "saving"
        ? t.keeping
        : mode === "review"
          ? usable
            ? t.hints.review
            : t.hints.unusable
          : kept
            ? t.hints.kept
            : step.path || backingFile
              ? t.hints.listenFirst
              : t.hints.record);

  const meters = (
    <div className="flex items-center gap-5">
      <MicControl
        engine={engine}
        micOn={micOn}
        devices={devices}
        phones={phones}
        onPhones={setPhones}
        onDevice={(id) => void turnOnMic(id)}
      />
      <Popover>
        <PopoverTrigger asChild>
          <button
            type="button"
            className="readout text-muted-foreground hover:text-foreground flex items-center gap-1.5"
            aria-label={t.yourRange}
          >
            <PianoIcon className="size-3.5" />
            {noteName(coach.low)}–{noteName(coach.high)}
          </button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-72 space-y-3 p-3">
          <p className="text-sm font-medium">{t.comfortableRange}</p>
          <div className="grid grid-cols-2 gap-2">
            {(["low", "high"] as const).map((which) => (
              <div key={which} className="space-y-1">
                <Label className="text-xs">{which === "low" ? t.lowest : t.highest}</Label>
                <Select
                  value={String(coach[which])}
                  onValueChange={(v) => {
                    const m = Number(v);
                    if (which === "low") setRange(voice.id, m, Math.max(coach.high, m + MIN_RANGE));
                    else setRange(voice.id, Math.min(coach.low, m - MIN_RANGE), m);
                  }}
                >
                  <SelectTrigger size="sm" className="w-full" aria-label={which === "low" ? t.lowestNote : t.highestNote}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {RANGE_NOTES.map((m) => (
                      <SelectItem key={m} value={String(m)}>
                        {noteName(m)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full"
                  disabled={!micOn || mode === "running"}
                  onClick={() => void find(which)}
                >
                  {t.singToFind}
                </Button>
              </div>
            ))}
          </div>
          <p className="text-muted-foreground text-xs">
            {t.rangeHint}
          </p>
        </PopoverContent>
      </Popover>
    </div>
  );

  const stage = (
    <>
      <PitchRoll
        engine={engine}
        low={coach.low}
        high={coach.high}
        coverage={cov}
        scale={songKey}
        className="absolute inset-0"
      />
      {/* The key, written on the roll where you look while singing. */}
      {songKey && (
        <span className="booth-panel pointer-events-none absolute top-3 left-14 rounded-full px-3 py-1 text-sm font-medium">
          {keyLabel(songKey.tonic, songKey.mode)}
        </span>
      )}
      {!micOn && !disabled && (
        // Not a curtain over the roll: the song's key and the guide stay
        // visible behind the button, so you can listen and look first.
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 [&>*]:pointer-events-auto">
          <Button size="lg" onClick={() => void turnOnMic()}>
            <MicIcon />
            {t.turnOnMic}
          </Button>
          <p className="text-muted-foreground max-w-xs text-center text-xs">
            {t.headphonesHelp}
          </p>
        </div>
      )}
    </>
  );

  const exercise = (
    <div className="flex h-full min-h-0 flex-col gap-3 overflow-y-auto p-4">
      <p className="label-caps text-muted-foreground">
        {rich(
          kept ? t.positionKept : t.position,
          { kept: (c) => <span className="text-ok">{c}</span> },
          { section: step.sectionName, index: idx + 1, total: steps.length, time: kept ? clock(kept.seconds) : "" },
        )}
      </p>
      <h2 className="font-heading text-2xl leading-tight font-semibold tracking-tight">{step.title}</h2>
      <p className="text-muted-foreground">{step.how}</p>
      {step.along && (
        <div className="space-y-1.5">
          <RichPicker
            ariaLabel={t.trackLabel}
            groups={[{ items: singable }]}
            value={backingId || null}
            onChange={(id) => setBackingId(id)}
            keyOf={(s) => s.id}
            textOf={(s) => `${s.name} ${s.model}`}
            renderItem={(s) => <SoundOption sound={s} />}
            placeholder={<span className="text-muted-foreground text-sm">{tracks.isLoading ? t.loading : t.pickTrack}</span>}
            searchPlaceholder={text.searchLibrary}
          />
          {!phones && <p className="text-warn text-xs">{t.bleed}</p>}
          {keyState === "listening" && <p className="readout text-muted-foreground">{t.findingKey}</p>}
          {backingFile && keyState !== "listening" && (
            <div className="space-y-1 pt-1">
              <div className="flex items-center gap-2">
                <span className="label-caps text-muted-foreground">{t.key}</span>
                <RichPicker
                  ariaLabel={t.trackKey}
                  className="w-44 py-1"
                  contentClassName="min-w-56"
                  groups={(["major", "minor"] as const).map((mode) => ({
                    label: text.keys.modes[mode],
                    items: Array.from({ length: 12 }, (_, t) => ({ tonic: t, mode })),
                  }))}
                  value={songKey ? `${songKey.tonic}:${songKey.mode}` : null}
                  onChange={(_, k) => setKeyOverride((o) => ({ ...o, [backingFile]: k }))}
                  keyOf={(k) => `${k.tonic}:${k.mode}`}
                  textOf={(k) => `${keyLabel(k.tonic, k.mode)} ${keyName(k.tonic, k.mode)}`}
                  renderItem={(k) => (
                    <span className="flex w-full items-center justify-between gap-2 text-sm">
                      {keyLabel(k.tonic, k.mode)}
                      {detected && detected.tonic === k.tonic && detected.mode === k.mode && (
                        <span className="readout text-muted-foreground">{t.heard}</span>
                      )}
                    </span>
                  )}
                  placeholder={<span className="text-muted-foreground text-sm">{t.key}</span>}
                  searchPlaceholder={t.searchKeys}
                />
                {!picked && detected && detected.margin < 0.05 && (
                  <span className="readout text-muted-foreground">{t.closeCall}</span>
                )}
              </div>
            </div>
          )}
        </div>
      )}
      {flags.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {flags.map((f) => (
            <li key={f.text} className="border-border flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs">
              <span
                className={cn(
                  "size-1.5 rounded-full",
                  f.kind === "ok" ? "bg-ok" : f.kind === "warn" ? "bg-warn" : "bg-danger",
                )}
              />
              {f.text}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-auto flex items-end justify-between gap-3 pt-2">
        <p
          className={cn("text-xs", mode === "review" && !usable ? "text-danger" : "text-muted-foreground")}
          aria-live="polite"
        >
          {hint}
        </p>
        <button
          type="button"
          onClick={skip}
          disabled={mode === "running" || mode === "saving"}
          className="text-muted-foreground hover:text-foreground shrink-0 text-xs disabled:opacity-40"
        >
          {t.skip}
        </button>
      </div>
    </div>
  );

  const words = (
    <div className="h-full overflow-y-auto px-5 py-4">
      {alongLines.length > 0 ? (
        <div className="space-y-1">
          {guideStatus && <p className="readout text-muted-foreground pb-2">{guideStatus}</p>}
          {alongLines.map((l, i) =>
            l.isTag ? (
              <p key={i} className="label-caps text-muted-foreground pt-3">
                {l.text.replace(/[[\]]/g, "")}
              </p>
            ) : (
              <p
                key={i}
                ref={(el) => {
                  if (el) lineEls.current.set(l.sungIndex, el);
                  else lineEls.current.delete(l.sungIndex);
                }}
                className={cn(
                  "text-lg leading-snug transition-colors duration-200",
                  !guide ? "text-foreground" : l.sungIndex === line ? "text-foreground font-semibold" : "text-muted-foreground",
                )}
              >
                {l.text}
              </p>
            ),
          )}
          {guide && (
            <p className="text-muted-foreground pt-4 text-xs">
              {t.linesFollow}
            </p>
          )}
        </div>
      ) : lyrics ? (
        <p className="text-lg leading-relaxed whitespace-pre-line">{lyrics}</p>
      ) : (
        <p className="text-muted-foreground text-sm">{t.noWords}</p>
      )}
    </div>
  );

  const session = (
    <div className="flex h-full min-h-0 flex-col justify-center gap-3 px-4 py-3">
      <SessionLine steps={steps} current={idx} kept={coach.kept} skipped={coach.skipped} onSelect={select} />
      <p className="readout text-muted-foreground" title={thin.length ? fmt(t.thin, { bands: thin.join(", ") }) : undefined}>
        {rich(
          voiced > 0 && thin.length > 0 ? t.sungThin : t.sung,
          { time: (c) => <span className="text-foreground tabular-nums">{c}</span> },
          { time: clock(voiced), goal: clock(VOICED_GOAL_S), bands: thin.join(", ") },
        )}
      </p>
    </div>
  );

  const panels: BoothPanel[] = [
    { id: "exercise", label: t.exercise, icon: ListMusicIcon, title: <PanelTitle>{t.exercise}</PanelTitle>, body: exercise, dock: "right", defaultWeight: 3 },
    { id: "lyrics", label: t.lyrics, icon: ScrollTextIcon, title: <PanelTitle>{t.lyrics}</PanelTitle>, body: words, dock: "right", defaultWeight: 2 },
    { id: "session", label: t.session, icon: ChartNoAxesGanttIcon, title: <PanelTitle>{t.session}</PanelTitle>, body: session, dock: "bottom" },
    ...extraPanels,
  ];

  return (
    <>
      {slots.top && createPortal(meters, slots.top)}
      {slots.dock && createPortal(transport, slots.dock)}
      {slots.nav &&
        createPortal(
          <ExerciseNav
            index={idx}
            total={steps.length}
            locked={mode === "running" || mode === "saving"}
            onPrev={() => select(idx - 1)}
            onNext={() => select(idx + 1)}
          />,
          slots.nav,
        )}
      <BoothLayout stage={stage} panels={panels} />
    </>
  );
}

function PanelTitle({ children }: { children: React.ReactNode }) {
  return <span className="text-sm font-medium">{children}</span>;
}

/** The transport, in the dock: listen first, then a plain red record.
 *  While a take runs it is one stop button; after it, redo, listen, keep. */
function Transport(p: {
  mode: Mode;
  kept: boolean;
  disabled: boolean;
  usable: boolean;
  auditioning: boolean;
  canAudition: boolean;
  onAudition: () => void;
  onStart: () => void;
  onStop: () => void;
  onKeep: () => void;
  onRedo: () => void;
  onListen: () => void;
  onPrev: () => void;
  onNext: () => void;
  atStart: boolean;
  atEnd: boolean;
}) {
  const t = useText(singingText).coach;
  const round = "flex size-10 items-center justify-center rounded-full transition-colors disabled:opacity-35";
  if (p.mode === "running") {
    return (
      <button
        type="button"
        onClick={p.onStop}
        aria-label={t.stop}
        title={t.stopSpace}
        className="border-foreground/25 flex size-12 items-center justify-center rounded-full border-2 active:scale-95"
      >
        <span className="size-4 rounded-[3px] bg-[#e5372a]" />
      </button>
    );
  }
  if (p.mode === "review" || p.mode === "saving") {
    const saving = p.mode === "saving";
    return (
      <div className="flex items-center gap-2">
        <Button variant="ghost" onClick={p.onRedo} disabled={saving} title={t.redoR}>
          <RotateCcwIcon />
          {t.redo}
        </Button>
        <Button variant="ghost" onClick={p.onListen} disabled={saving} title={t.listenBack}>
          <PlayIcon />
          {t.listen}
        </Button>
        <Button onClick={p.onKeep} disabled={saving || !p.usable} title={t.keepEnter}>
          <CheckIcon />
          {saving ? t.keeping : t.keep}
        </Button>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        className={cn(round, "bg-foreground/8 hover:bg-foreground/14")}
        aria-label={p.auditioning ? t.stopListening : t.listenFirst}
        title={p.auditioning ? t.stopL : t.listenFirstL}
        onClick={p.onAudition}
        disabled={!p.canAudition}
      >
        {p.auditioning ? <SquareIcon className="size-4" /> : <PlayIcon className="size-4" />}
      </button>
      <button
        type="button"
        onClick={p.onStart}
        disabled={p.disabled}
        aria-label={p.kept ? t.recordAgain : t.record}
        title={t.recordSpace}
        className="border-foreground/25 flex size-12 items-center justify-center rounded-full border-2 transition-transform active:scale-95 disabled:opacity-35"
      >
        <span className="size-8 rounded-full bg-[#e5372a]" />
      </button>
    </div>
  );
}

/** Which exercise: back, where you are, next. Beside the transport, not in it. */
function ExerciseNav(p: { index: number; total: number; locked: boolean; onPrev: () => void; onNext: () => void }) {
  const t = useText(singingText).coach;
  const btn = "text-muted-foreground hover:text-foreground flex size-8 items-center justify-center rounded-full disabled:opacity-35";
  return (
    <div className="flex items-center gap-1">
      <button type="button" className={btn} aria-label={t.previous} onClick={p.onPrev} disabled={p.index === 0 || p.locked}>
        <ChevronLeftIcon className="size-4" />
      </button>
      <span className="readout text-muted-foreground tabular-nums">
        {fmt(t.nOfTotal, { index: p.index + 1, total: p.total })}
      </span>
      <button type="button" className={btn} aria-label={t.next} onClick={p.onNext} disabled={p.index >= p.total - 1 || p.locked}>
        <ChevronRightIcon className="size-4" />
      </button>
    </div>
  );
}

/** The mic as one line on the booth: its level, and a menu for the rest. */
function MicControl({
  engine,
  micOn,
  devices,
  phones,
  onPhones,
  onDevice,
}: {
  engine: CoachEngine;
  micOn: boolean;
  devices: MediaDeviceInfo[];
  phones: boolean;
  onPhones: (on: boolean) => void;
  onDevice: (id: string) => void;
}) {
  const t = useText(singingText).coach;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button type="button" className="text-muted-foreground hover:text-foreground flex w-56 items-center gap-2" aria-label={t.micSettings}>
          {phones ? <HeadphonesIcon className="size-3.5 shrink-0" /> : <MicIcon className="size-3.5 shrink-0" />}
          <LevelMeter engine={engine} className="flex-1" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80 space-y-3 p-3">
        {micOn && devices.length > 1 && (
          <Select value={engine.deviceId ?? undefined} onValueChange={onDevice}>
            <SelectTrigger className="w-full" size="sm" aria-label={t.microphone}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {devices.map((d, i) => (
                <SelectItem key={d.deviceId} value={d.deviceId}>
                  {d.label || fmt(t.microphoneN, { n: i + 1 })}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        <div className="flex items-start justify-between gap-3">
          <div>
            <Label htmlFor="coach-phones">{t.headphonesOn}</Label>
            <p className="text-muted-foreground mt-0.5 text-xs">
              {phones ? t.phonesOn : t.phonesOff}
            </p>
          </div>
          <Switch id="coach-phones" checked={phones} onCheckedChange={onPhones} />
        </div>
        <p className="text-muted-foreground text-xs">
          {t.micHint}
        </p>
      </PopoverContent>
    </Popover>
  );
}

/** The whole session as one thin line: a tick per exercise, grouped by
 *  section, lit when kept. Click to jump. */
function SessionLine({
  steps,
  current,
  kept,
  skipped,
  onSelect,
}: {
  steps: CoachStep[];
  current: number;
  kept: Record<string, unknown>;
  skipped: string[];
  onSelect: (i: number) => void;
}) {
  const t = useText(singingText).coach;
  const groups: { name: string; items: { s: CoachStep; i: number }[] }[] = [];
  steps.forEach((s, i) => {
    const last = groups[groups.length - 1];
    if (last && last.name === s.sectionName) last.items.push({ s, i });
    else groups.push({ name: s.sectionName, items: [{ s, i }] });
  });
  return (
    <nav aria-label={t.session} className="flex min-w-0 flex-1 gap-3 overflow-x-auto">
      {groups.map((g) => {
        const done = g.items.filter(({ s }) => kept[s.id]).length;
        return (
          <div key={g.name} className="min-w-20 space-y-1.5" style={{ flex: `${g.items.length} 1 0` }}>
            <div className="flex h-5 items-end gap-0.5">
              {g.items.map(({ s, i }) => (
                <button
                  key={s.id}
                  type="button"
                  title={s.title}
                  aria-label={s.title}
                  aria-current={i === current ? "step" : undefined}
                  onClick={() => onSelect(i)}
                  className={cn(
                    "h-2 min-w-1.5 flex-1 rounded-full transition-all hover:h-3",
                    kept[s.id] ? "bg-signal" : skipped.includes(s.id) ? "bg-muted/50" : "bg-muted-foreground/30",
                    i === current && (kept[s.id] ? "h-4" : "bg-foreground h-4"),
                  )}
                />
              ))}
            </div>
            <p className="label-caps text-muted-foreground truncate">
              {g.name} <span className="tabular-nums">{done}/{g.items.length}</span>
            </p>
          </div>
        );
      })}
    </nav>
  );
}

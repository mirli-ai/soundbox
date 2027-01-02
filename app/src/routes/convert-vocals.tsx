/**
 * Convert vocals: sing a recorded vocal again in another voice.
 *
 * One column, top to bottom, in the order the decisions are made: the vocal
 * going in, what to strip from it first, the voice it comes out in, how high
 * and how hard, then the takes. Nothing is nested in a panel of its own; the
 * sections are separated by hairlines, like the rest of the app.
 *
 * The engine is the existing convert job (POST /api/convert) with the singing
 * models: Seed-VC's singing route sings in any cloned voice, RVC sings in a
 * voice trained from recordings or one of its own. Which voices exist, and
 * which model renders each, is lib/convert-voices.ts; this page only shows
 * them. Several conversions can run at once: each take is its own job, listed
 * the moment it starts.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import {
  ArrowUpRightIcon,
  AudioLinesIcon,
  DownloadIcon,
  LibraryIcon,
  Loader2Icon,
  MicIcon,
  MicVocalIcon,
  MinusIcon,
  PlusIcon,
  RotateCcwIcon,
  SquareIcon,
  StarIcon,
  Trash2Icon,
  UploadIcon,
  XIcon,
} from "@/lib/icons";

import { EmptyState } from "@/components/empty-state";
import { RichPicker } from "@/components/rich-picker";
import { voiceCentre, voiceGenre } from "@/routes/singing-voice-page";
import { SoundOption } from "@/components/sound-option";
import { PanelPair } from "@/components/panel-pair";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { FailureCard } from "@/components/failure-card";
import { VoiceAvatar } from "@/components/voice-avatar";
import { VoiceFilterBar } from "@/components/voice-filters";
import { matchesFacets, voiceSearchText, type AttributeFilter } from "@/lib/voice-attributes";
import { WaveformPlayer } from "@/components/waveform-player";
import { useJobStream } from "@/hooks/use-job-stream";
import { useRecorder } from "@/hooks/use-recorder";
import { api, type Model, type Sound } from "@/lib/api";
import { AUDIO_ACCEPT, stemOf, toWav } from "@/lib/audio-file";
import { useConvertPrefs, type ConvertOutput } from "@/lib/convert-store";
import {
  allVoices,
  convertRequest,
  defaultStrength,
  singingCandidates,
  singingModels,

} from "@/lib/convert-voices";
import { downloadSound, formatClock, formatDuration } from "@/lib/format";
import {
  useConvertVoice,
  useDeleteSound,
  useModels,
  useSound,
  useSounds,
  useUpdateSound,
  useTrainedVoices,
  useVoices,
} from "@/lib/queries";
import { cn } from "@/lib/utils";
import { useQueryClient } from "@tanstack/react-query";

/** The longest vocal the singing models are catalogued for (seconds). */
const MAX_VOCAL_S = 420;
/** An octave each way covers every key change a song needs. */
const SEMITONE_RANGE = 12;

/* ------------------------------------------------------------------ layout */


/* ------------------------------------------------------------------- vocal */

/**
 * The vocal going in: a file, a fresh take, or something already in the
 * library. Uploads and takes become library sounds first, because the
 * conversion job reads its source from the library like every other edit.
 */
function VocalInput({
  sound,
  onSound,
}: {
  sound: Sound | null;
  onSound: (sound: Sound | null) => void;
}) {
  const qc = useQueryClient();
  const recorder = useRecorder();
  const fileInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const recent = useSounds({ limit: 50, offset: 0 });

  const take = async (blob: Blob, name: string, filename?: string) => {
    setBusy(true);
    try {
      const wav = await toWav(blob, filename);
      const added = await api.uploadSound(name, wav, filename ? "import" : "recording");
      void qc.invalidateQueries({ queryKey: ["sounds"] });
      onSound(added);
    } catch (exc) {
      toast.error(exc instanceof Error ? exc.message : "Could not read that audio.");
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (recorder.state === "recorded" && recorder.blob) {
      const blob = recorder.blob;
      recorder.reset();
      void take(blob, `Vocal take ${new Date().toLocaleTimeString()}`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recorder.state, recorder.blob]);

  if (sound) {
    const tooLong = sound.duration_s > MAX_VOCAL_S;
    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-3">
          <p className="min-w-0 truncate text-sm font-medium">{sound.name}</p>
          <Button variant="ghost" size="sm" onClick={() => onSound(null)}>
            <XIcon />
            Change
          </Button>
        </div>
        <WaveformPlayer sound={sound} compact />
        {tooLong && (
          <p className="text-warn text-sm">
            This is {formatDuration(sound.duration_s)} long; the singing models take up to{" "}
            {formatDuration(MAX_VOCAL_S)}. Trim it first.
          </p>
        )}
      </div>
    );
  }

  const items = (recent.data?.items ?? []).filter((s) => s.duration_s <= MAX_VOCAL_S);

  return (
    <div className="space-y-3">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const f = e.dataTransfer.files[0];
          if (f && !busy) void take(f, stemOf(f.name), f.name);
        }}
        className={cn(
          "flex flex-col items-center gap-3 rounded-lg border border-dashed px-4 py-6 text-center",
          dragging ? "border-foreground bg-muted" : "border-border-strong",
        )}
      >
        <input
          ref={fileInput}
          type="file"
          accept={AUDIO_ACCEPT}
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void take(f, stemOf(f.name), f.name);
            e.target.value = "";
          }}
        />
        {recorder.state === "recording" ? (
          <div className="w-full max-w-sm space-y-3">
            <p className="readout flex items-center justify-center gap-2 text-sm">
              <span aria-hidden className="bg-signal size-2 rounded-full" />
              {formatClock(recorder.seconds)}
            </p>
            <span className="bg-muted block h-0.5 w-full overflow-hidden" role="meter" aria-label="Input level">
              <span
                className="bg-signal block h-full transition-[width] duration-75"
                style={{ width: `${Math.round(recorder.level * 100)}%` }}
              />
            </span>
            <Button variant="outline" onClick={recorder.stop}>
              <SquareIcon />
              Stop
            </Button>
          </div>
        ) : busy ? (
          <p className="text-muted-foreground flex items-center gap-2 text-sm">
            <Loader2Icon className="size-4 animate-spin" />
            Reading the audio…
          </p>
        ) : (
          <>
            <p className="text-sm">
              Drop a vocal
            </p>
            <p className="label-caps text-muted-foreground">
              wav · mp3 · flac · ogg · m4a · up to {MAX_VOCAL_S / 60} min
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button variant="outline" onClick={() => fileInput.current?.click()}>
                <UploadIcon />
                Upload
              </Button>
              <Button variant="outline" onClick={() => void recorder.start()}>
                <MicIcon />
                Record
              </Button>
            </div>
          </>
        )}
        {recorder.error && <p className="text-destructive text-xs">{recorder.error}</p>}
      </div>

      {items.length > 0 && (
        <RichPicker
          ariaLabel="A sound from your library"
          groups={[{ items }]}
          value={null}
          onChange={(_, s) => onSound(s)}
          keyOf={(s) => s.id}
          textOf={(s) => `${s.name} ${s.model}`}
          renderItem={(s) => <SoundOption sound={s} />}
          placeholder={
            <span className="text-muted-foreground flex items-center gap-2 text-sm">
              <LibraryIcon className="size-4" />
              From your library
            </span>
          }
          searchPlaceholder="Search your library"
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------- voice */




/* ---------------------------------------------------------------- settings */

function SemitoneControl({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const clamp = (n: number) => Math.max(-SEMITONE_RANGE, Math.min(SEMITONE_RANGE, n));
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <Label htmlFor="cv-semitones">Pitch</Label>
        <span className="readout text-sm tabular-nums" aria-live="polite">
          {value > 0 ? "+" : ""}
          {value} {Math.abs(value) === 1 ? "semitone" : "semitones"}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="icon" aria-label="Down a semitone" onClick={() => onChange(clamp(value - 1))}>
          <MinusIcon />
        </Button>
        <Slider
          id="cv-semitones"
          min={-SEMITONE_RANGE}
          max={SEMITONE_RANGE}
          step={1}
          value={[value]}
          onValueChange={([n]) => onChange(n)}
          aria-label="Pitch shift in semitones"
          className="flex-1"
        />
        <Button variant="outline" size="icon" aria-label="Up a semitone" onClick={() => onChange(clamp(value + 1))}>
          <PlusIcon />
        </Button>
      </div>
      <p className="text-muted-foreground text-xs">
        12 = one octave
      </p>
    </div>
  );
}

function StrengthControl({
  model,
  value,
  onChange,
}: {
  model: Model;
  value: number | null;
  onChange: (n: number | null) => void;
}) {
  const knob = model.vc_controls?.strength;
  if (!knob) return null;
  const fallback = defaultStrength(model) ?? 0.5;
  const shown = value ?? fallback;
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <Label htmlFor="cv-strength">Strength</Label>
        <span className="flex items-center gap-2">
          <span className="readout text-sm tabular-nums">{Math.round(shown * 100)}%</span>
          {value !== null && (
            <Button variant="ghost" size="sm" onClick={() => onChange(null)}>
              <RotateCcwIcon />
              Default
            </Button>
          )}
        </span>
      </div>
      <Slider
        id="cv-strength"
        min={0}
        max={100}
        step={5}
        value={[Math.round(shown * 100)]}
        onValueChange={([n]) => onChange(n / 100)}
        aria-label="Conversion strength"
        aria-valuetext={`${Math.round(shown * 100)}%`}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ output */

function OutputRow({ output }: { output: ConvertOutput }) {
  const setOutputSound = useConvertPrefs((s) => s.setOutputSound);
  const removeOutput = useConvertPrefs((s) => s.removeOutput);
  // Follow the job only until there is a sound; after that the sound is the
  // record, and the job may be long gone from the server's memory.
  const { job, error } = useJobStream(output.soundId ? null : output.jobId);
  const finished = job?.status === "done" ? (job.result?.sounds?.[0] ?? null) : null;
  useEffect(() => {
    if (finished) setOutputSound(output.jobId, finished);
  }, [finished, output.jobId, setOutputSound]);

  const soundId = output.soundId ?? finished;
  const sound = useSound(soundId);
  const update = useUpdateSound();
  const remove = useDeleteSound();
  const [downloading, setDownloading] = useState(false);

  let body: React.ReactNode;
  if (soundId) {
    if (sound.isLoading) body = <Skeleton className="h-8 w-full" />;
    else if (!sound.data) body = <p className="text-muted-foreground text-sm">This take was deleted.</p>;
    else body = <WaveformPlayer sound={sound.data} compact />;
  } else if (job?.status === "error") {
    body = <FailureCard compact failure={job.failure} error={job.error ?? "The conversion failed."} />;
  } else if (job?.status === "cancelled") {
    body = <p className="text-muted-foreground text-sm">Cancelled.</p>;
  } else if (error && !job) {
    body = <p className="text-muted-foreground text-sm">Lost track of this one: {error}</p>;
  } else {
    body = (
      <div className="space-y-1.5">
        <p className="text-muted-foreground text-xs">{job?.message || "Waiting to start"}</p>
        <Progress value={(job?.progress ?? 0) * 100} className="h-1" />
      </div>
    );
  }

  const running = !soundId && (!job || !["done", "error", "cancelled"].includes(job.status));
  const s = sound.data;

  return (
    <li className="space-y-2 py-3">
      <div className="flex items-center gap-2">
        {running && <span aria-hidden className="bg-signal size-1.5 shrink-0 rounded-full" />}
        <p className="min-w-0 flex-1 truncate text-sm font-medium">{s?.name ?? output.label}</p>
        {s && (
          <>
            <Button
              variant="ghost"
              size="icon"
              aria-label={s.favorite ? "Unstar" : "Star in the library"}
              aria-pressed={s.favorite}
              onClick={() => update.mutate({ id: s.id, patch: { favorite: !s.favorite } })}
            >
              <StarIcon className={cn(s.favorite && "fill-foreground text-foreground")} />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Download"
              disabled={downloading}
              onClick={async () => {
                setDownloading(true);
                try {
                  await downloadSound(s.file, s.name, "wav");
                } catch {
                  toast.error("Download failed");
                } finally {
                  setDownloading(false);
                }
              }}
            >
              <DownloadIcon />
            </Button>
            <Button variant="ghost" size="icon" asChild aria-label="Open in the library">
              <Link to={`/sounds/${s.id}`}>
                <ArrowUpRightIcon />
              </Link>
            </Button>
          </>
        )}
        <Button
          variant="ghost"
          size="icon"
          aria-label={s ? "Delete this take" : "Remove from the list"}
          disabled={running}
          onClick={() => {
            if (s) remove(s, { onDone: () => removeOutput(output.jobId) });
            else removeOutput(output.jobId);
          }}
        >
          {s ? <Trash2Icon /> : <XIcon />}
        </Button>
      </div>
      {body}
    </li>
  );
}

/* -------------------------------------------------------------------- page */

function PanelTitle({ name, note }: { name: string; note: string }) {
  return (
    <span className="flex items-baseline gap-2">
      <span className="text-sm font-medium">{name}</span>
      <span className="readout text-muted-foreground">{note}</span>
    </span>
  );
}

export function ConvertVocalsPage() {
  const models = useModels();
  const voices = useVoices();
  const trained = useTrainedVoices();
  const convert = useConvertVoice();
  const prefs = useConvertPrefs();
  const [sound, setSound] = useState<Sound | null>(null);
  const [attributes, setAttributes] = useState<AttributeFilter>({});

  const allModels = useMemo(() => models.data ?? [], [models.data]);
  const favorites = useMemo(() => new Set(prefs.favorites), [prefs.favorites]);
  const groups = useMemo(
    () => allVoices(allModels, [...(trained.data ?? []), ...(voices.data ?? [])], favorites),
    [allModels, voices.data, trained.data, favorites],
  );
  const flat = groups.flatMap((g) => g.voices);
  const voice = flat.find((v) => v.key === prefs.voiceKey) ?? flat[0] ?? null;
  const separator = allModels.find(
    (m) => m.task === "sep" && (m.status === "installed" || m.status === "loaded"),
  );
  const ready = singingModels(allModels);

  if (models.isLoading || voices.isLoading) {
    return (
      <div className="mx-auto w-full max-w-2xl space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  const submit = () => {
    if (!sound || !voice) return;
    const req = convertRequest(voice, sound.id, {
      semitones: prefs.semitones,
      strength: prefs.strength,
      isolateVocals: prefs.isolateVocals && Boolean(separator),
      autoOctave: prefs.autoOctave,
    });
    const shift = req.auto_octave
      ? ", octave matched"
      : req.semitones
        ? `, ${req.semitones > 0 ? "+" : ""}${req.semitones} ${Math.abs(req.semitones) === 1 ? "semitone" : "semitones"}`
        : "";
    convert.mutate(req, {
      onSuccess: (ref) =>
        prefs.addOutput({
          jobId: ref.job_id,
          label: `${sound.name} in ${voice.label}${shift}`,
          startedAt: new Date().toISOString(),
        }),
    });
  };

  const tooLong = (sound?.duration_s ?? 0) > MAX_VOCAL_S;

  const advanced =
    voice &&
    (voice.model.vc_controls?.semitones_option || voice.model.vc_controls?.strength || voice.source === "trained");

  return (
    // Full-bleed (App.tsx): no page panel around this. The two panels sit on
    // the ground like the Studio's, the breadcrumb is in the bar above, and a
    // line of what happens here sits in the space between.
    <div className="flex min-h-0 w-full flex-1 flex-col gap-2 expanded:pr-2 expanded:pb-2">
      <h1 className="sr-only">Convert vocals</h1>

      <PanelPair
        layoutKey="convert-vocals"
        panels={[
          // In: the vocal you have.
          {
            id: "in",
            label: "In",
            icon: AudioLinesIcon,
            title: <PanelTitle name="In" note="the vocal you have" />,
            body: (
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
          <VocalInput sound={sound} onSound={setSound} />
          <div className="border-border flex items-start justify-between gap-4 border-t pt-4">
            <div>
              <Label htmlFor="cv-isolate">It has music behind it</Label>
              <p className="text-muted-foreground text-xs">
                {!separator && "Needs a stem-separation model. "}
                {!separator && (
                  <Link to="/models" className="text-foreground underline underline-offset-4">
                    Get one from Models
                  </Link>
                )}
              </p>
            </div>
            <Switch
              id="cv-isolate"
              checked={prefs.isolateVocals && Boolean(separator)}
              disabled={!separator}
              onCheckedChange={prefs.setIsolateVocals}
            />
          </div>
          </div>
            ),
          },

          // Out: the same vocal, in a voice you pick.
          {
            id: "out",
            label: "Out",
            icon: MicVocalIcon,
            title: <PanelTitle name="Out" note="sung by" />,
            body: (
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
          {ready.length === 0 ? (
            <EmptyState title="No singing model installed" size="sm">
              {singingCandidates(allModels).length
                ? `Install ${singingCandidates(allModels).map((m) => m.name).join(" or ")} from Models.`
                : "Enable Seed-VC singing or RVC in Models, then download it."}{" "}
              <Link to="/models" className="text-foreground underline underline-offset-4">
                Open Models
              </Link>
            </EmptyState>
          ) : groups.length === 0 ? (
            <EmptyState title="No voices yet" size="sm">
              Clone a voice in the{" "}
              <Link to="/voice/lab" className="text-foreground underline underline-offset-4">
                Voice Lab
              </Link>
              , or{" "}
              <Link to="/voice/singing" className="text-foreground underline underline-offset-4">
                train a singing voice
              </Link>
              , and it can sing here.
            </EmptyState>
          ) : (
            <RichPicker
              ariaLabel="Voice"
              groups={groups.map(({ source, voices: vs }) => ({ label: source.title, items: vs }))}
              value={voice?.key ?? null}
              onChange={(key) => prefs.setVoiceKey(key)}
              keyOf={(v) => v.key}
              textOf={(v) => `${v.label} ${v.model.name} ${voiceSearchText(v.voice ?? {})}`}
              toolbar={
                <VoiceFilterBar
                  voices={flat.flatMap((v) => (v.voice ? [v.voice] : []))}
                  filter={attributes}
                  onChange={setAttributes}
                  className="border-border border-b p-2"
                />
              }
              shows={(v) => matchesFacets(v.voice ?? {}, attributes)}
              renderItem={(v) => (
                <span className="flex min-w-0 flex-1 items-center gap-3">
                  {v.voice ? (
                    <VoiceAvatar voice={v.voice} className="size-9 rounded-lg" />
                  ) : (
                    <span className="bg-muted flex size-9 shrink-0 items-center justify-center rounded-lg">
                      <MicVocalIcon className="size-4" />
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{v.label}</span>
                    <span className="readout text-muted-foreground block truncate">{v.model.name}</span>
                  </span>
                </span>
              )}
              renderValue={(v) => (
                <span className="flex min-w-0 flex-1 items-center gap-4">
                  {v.voice ? (
                    <VoiceAvatar voice={v.voice} className="size-16 rounded-2xl" />
                  ) : (
                    <span className="bg-muted flex size-16 shrink-0 items-center justify-center rounded-2xl">
                      <MicVocalIcon className="size-6" />
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="font-heading block truncate text-lg font-semibold">{v.label}</span>
                    <span className="readout text-muted-foreground block truncate">
                      {v.voice && v.voice.kind === "trained"
                        ? [voiceGenre(v.voice), voiceCentre(v.voice)].filter(Boolean).join(" · ") || v.model.name
                        : v.model.name}
                    </span>
                  </span>
                  <span className="text-muted-foreground shrink-0 text-sm">Switch</span>
                </span>
              )}
              placeholder={<span className="text-muted-foreground text-sm">Pick a voice</span>}
              searchPlaceholder="Search voices"
              className="p-3"
            />
          )}

          {voice && advanced && (
            <div className="border-border space-y-5 border-t pt-4">
              <p className="label-caps text-muted-foreground">Settings</p>
              {voice.source === "trained" && (
                <div className="flex items-center justify-between gap-4">
                  <Label htmlFor="cv-auto-octave">Match the voice&apos;s octave</Label>
                  <Switch id="cv-auto-octave" checked={prefs.autoOctave} onCheckedChange={prefs.setAutoOctave} />
                </div>
              )}
              {voice.model.vc_controls?.semitones_option && !(voice.source === "trained" && prefs.autoOctave) && (
                <SemitoneControl value={prefs.semitones} onChange={prefs.setSemitones} />
              )}
              <StrengthControl model={voice.model} value={prefs.strength} onChange={prefs.setStrength} />
            </div>
          )}

          <Button className="w-full" size="lg" disabled={!sound || !voice || tooLong || convert.isPending} onClick={submit}>
            <MicVocalIcon />
            {convert.isPending ? "Starting…" : !sound ? "Add a vocal" : !voice ? "Pick a voice" : `Sing it as ${voice.label}`}
          </Button>

          {prefs.outputs.length > 0 && (
            <ul className="divide-border border-border divide-y border-t">
              {prefs.outputs.map((o) => (
                <OutputRow key={o.jobId} output={o} />
              ))}
            </ul>
          )}
          </div>
            ),
          },
        ]}
      />
    </div>
  );
}

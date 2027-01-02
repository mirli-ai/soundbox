/**
 * Two ways from a picture to its music: markers on the video's cuts, and
 * tempos whose beats land on the markers.
 */

import { useEffect, useMemo, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Progress } from "@/components/ui/progress";
import { Slider } from "@/components/ui/slider";
import { MAX_MARKERS, type StoryMarker, type StoryVideo } from "@/lib/api";
import { lruSet } from "@/lib/filmstrip";
import { GaugeIcon, ScissorsIcon } from "@/lib/icons";
import { findTempos, type TempoFit } from "@/lib/marker-tempo";
import { findCuts, type FrameChange } from "@/lib/scene-cuts";
import { cn } from "@/lib/utils";
import { scanVideo } from "@/lib/video-scan";

/** "1:04.20" */
function timecode(at_s: number): string {
  const hundredths = Math.round(at_s * 100);
  const s = Math.floor(hundredths / 100);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}.${String(hundredths % 100).padStart(2, "0")}`;
}

/* ------------------------------------------------------------------- cuts */

export function FindCuts({
  video,
  markers,
  disabled,
  onAdd,
}: {
  video: StoryVideo;
  markers: StoryMarker[];
  disabled?: boolean;
  onAdd: (times: number[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const scan = useScan(video, open);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          className="text-muted-foreground"
          aria-label="Find cuts"
          title="Find cuts"
          disabled={disabled}
        >
          <ScissorsIcon />
        </Button>
      </PopoverTrigger>
      <PopoverContent side="bottom" align="end" className="flex w-80 flex-col gap-3">
        <Cuts
          key={video.id}
          video={video}
          scan={scan}
          markers={markers}
          onAdd={(times) => {
            onAdd(times);
            setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}

interface Scan {
  changes: FrameChange[] | null;
  progress: number;
  problem: string | null;
}

/** Read a video's frames once `wanted`, and carry on if the popover closes. */
function useScan(video: StoryVideo, wanted: boolean): Scan {
  const [scan, setScan] = useState<Scan & { videoId: string }>({ videoId: "", changes: null, progress: 0, problem: null });
  const job = useRef<{ videoId: string; stop: AbortController } | null>(null);
  useEffect(() => {
    if (job.current && job.current.videoId !== video.id) {
      // Replaced, whether or not this is open.
      job.current.stop.abort();
      job.current = null;
    }
    if (!wanted || job.current) return;
    const stop = new AbortController();
    job.current = { videoId: video.id, stop };
    const show = (now: Partial<Scan>): void => {
      if (!stop.signal.aborted) setScan({ videoId: video.id, changes: null, progress: 0, problem: null, ...now });
    };
    show({});
    void (async () => {
      try {
        show({ changes: await scanVideo(video, (progress) => show({ progress }), stop.signal) });
      } catch (error) {
        show({ problem: error instanceof Error ? error.message : "Could not read the video" });
        // Opening it again tries again.
        if (job.current?.stop === stop) job.current = null;
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per video
  }, [wanted, video.id, video.url]);
  useEffect(
    () => () => {
      job.current?.stop.abort();
      job.current = null;
    },
    [],
  );
  return scan.videoId === video.id ? scan : { changes: null, progress: 0, problem: null };
}

function Cuts({
  video,
  scan: { changes, progress, problem },
  markers,
  onAdd,
}: {
  video: StoryVideo;
  scan: Scan;
  markers: StoryMarker[];
  onAdd: (times: number[]) => void;
}) {
  const [sensitivity, setSensitivity] = useState(50);
  const [left, setLeft] = useState<ReadonlySet<number>>(new Set());

  const cuts = useMemo(() => {
    // Half a frame: the moment is already marked.
    const near = 0.5 / (video.fps ?? 25);
    return changes
      ? findCuts(changes, sensitivity).filter((at) => !markers.some((m) => Math.abs(m.at_s - at) <= near))
      : [];
  }, [changes, sensitivity, markers, video.fps]);
  const chosen = cuts.filter((at) => !left.has(at));
  const room = MAX_MARKERS - markers.length;

  if (problem) return <p className="text-muted-foreground text-sm">{problem}</p>;
  if (!changes) {
    return (
      <div className="flex items-center gap-2 text-xs">
        <span className="text-muted-foreground">Reading frames</span>
        <Progress value={progress * 100} className="flex-1 transition-[width]" />
        <span className="readout text-muted-foreground">{Math.round(progress * 100)}%</span>
      </div>
    );
  }
  return (
    <>
      <div className="flex items-center gap-3">
        <Label htmlFor="cut-sensitivity" className="text-xs">
          Sensitivity
        </Label>
        <Slider
          id="cut-sensitivity"
          aria-label="Sensitivity"
          min={0}
          max={100}
          step={5}
          value={[sensitivity]}
          onValueChange={([v]) => setSensitivity(v ?? 50)}
        />
      </div>
      {cuts.length === 0 ? (
        <p className="text-muted-foreground py-4 text-center text-sm">No new cuts</p>
      ) : (
        <CutStills
          video={video}
          cuts={cuts}
          left={left}
          onToggle={(at) =>
            setLeft((was) => {
              const next = new Set(was);
              if (!next.delete(at)) next.add(at);
              return next;
            })
          }
        />
      )}
      {chosen.length > room && (
        <p className="text-muted-foreground text-xs">
          {chosen.length} cuts, room for {room} markers
        </p>
      )}
      <Button size="sm" disabled={chosen.length === 0 || chosen.length > room} onClick={() => onAdd(chosen)}>
        {chosen.length === 1 ? "Add 1 marker" : `Add ${chosen.length} markers`}
      </Button>
    </>
  );
}

/** The first frame of each shot. Click one to leave it out. */
function CutStills({
  video,
  cuts,
  left,
  onToggle,
}: {
  video: StoryVideo;
  cuts: number[];
  left: ReadonlySet<number>;
  onToggle: (at: number) => void;
}) {
  const stills = useRef(new Map<number, string>());
  const [, redraw] = useState(0);
  useEffect(() => {
    const held = stills.current;
    return () => {
      for (const url of held.values()) URL.revokeObjectURL(url);
      held.clear();
    };
  }, []);
  const wanted = cuts.join(",");
  useEffect(() => {
    const stop = new AbortController();
    // A moment's rest first, for a slider on the move.
    const timer = window.setTimeout(() => {
      const times = wanted.split(",").map(Number).filter((at) => !stills.current.has(at));
      if (times.length === 0) return;
      void (async () => {
        try {
          const { videoStills } = await import("@/lib/video-file");
          for await (const still of videoStills(video.url, times, { width: 144 }, stop.signal)) {
            if (stop.signal.aborted) return;
            lruSet(stills.current, still.at_s, URL.createObjectURL(still.jpeg), 500, (url) => URL.revokeObjectURL(url));
            redraw((n) => n + 1);
          }
        } catch {
          // The times are still there to choose by.
        }
      })();
    }, 200);
    return () => {
      stop.abort();
      window.clearTimeout(timer);
    };
  }, [wanted, video.url]);

  return (
    <div className="grid max-h-64 grid-cols-4 gap-1.5 overflow-y-auto p-0.5" role="group" aria-label="Cuts">
      {cuts.map((at) => {
        const on = !left.has(at);
        const url = stills.current.get(at);
        return (
          <button
            key={at}
            type="button"
            aria-pressed={on}
            aria-label={`Cut at ${timecode(at)}`}
            className={cn(
              "focus-visible:ring-ring/50 flex min-w-0 flex-col gap-0.5 rounded-md outline-none focus-visible:ring-3",
              !on && "opacity-35",
            )}
            onClick={() => onToggle(at)}
          >
            <span className="bg-muted aspect-video w-full overflow-hidden rounded-md">
              {url && <img src={url} alt="" draggable={false} className="size-full object-cover" />}
            </span>
            <span className="text-muted-foreground text-[11px] tabular-nums">{timecode(at)}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ tempo */

const FROM_START = "start";

/** A miss in the video's frames, or in milliseconds without one. */
function miss(seconds: number, fps: number | null): string {
  if (!fps) return `${Math.round(seconds * 1000)} ms`;
  const frames = Math.round(seconds * fps * 10) / 10;
  return `${frames} ${Math.abs(frames) === 1 ? "frame" : "frames"}`;
}

export function FindTempo({
  markers,
  fps,
  onPreview,
  onUse,
}: {
  markers: StoryMarker[];
  fps: number | null;
  /** Show the beats of a tempo on the timeline, or none. */
  onPreview: (beats: { bpm: number; start_s: number } | null) => void;
  onUse: (bpm: number, start_s: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const [start, setStart] = useState(FROM_START);
  const [beats, setBeats] = useState<1 | 4>(1);
  const [range, setRange] = useState<[number, number]>([60, 160]);
  const [picked, setPicked] = useState<number | null>(null);

  const first = markers.find((m) => m.id === start) ?? null;
  const start_s = first?.at_s ?? 0;
  const after = useMemo(() => markers.filter((m) => m.at_s > start_s + 0.001), [markers, start_s]);
  const fits = useMemo(
    () => (open ? findTempos(after.map((m) => m.at_s), { start_s, from: range[0], to: range[1], beats }) : []),
    [open, after, start_s, range, beats],
  );
  const shown: TempoFit | null = fits.find((f) => f.bpm === picked) ?? fits[0] ?? null;
  const bpm = shown?.bpm ?? null;

  const preview = useRef(onPreview);
  preview.current = onPreview;
  useEffect(() => {
    preview.current(open && bpm ? { bpm, start_s } : null);
  }, [open, bpm, start_s]);
  useEffect(() => () => preview.current(null), []);

  const onLandKey = (e: React.KeyboardEvent<HTMLElement>): void => {
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return;
    e.preventDefault();
    setBeats(beats === 1 ? 4 : 1);
    e.currentTarget.querySelector<HTMLElement>('[aria-checked="false"]')?.focus();
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          className="relative size-4 pointer-coarse:after:absolute pointer-coarse:after:-top-1 pointer-coarse:after:-right-0.5 pointer-coarse:after:-bottom-1 pointer-coarse:after:-left-6"
          aria-label="Find a tempo that lands on the markers"
          title="Find a tempo"
        >
          <GaugeIcon className="size-3" />
        </Button>
      </PopoverTrigger>
      <PopoverContent side="bottom" className="flex w-80 flex-col gap-3">
        <div className="flex flex-col gap-1">
          <Label className="text-xs">Music starts at</Label>
          <Combobox
            aria-label="Music starts at"
            value={first ? start : FROM_START}
            onChange={setStart}
            searchPlaceholder="Search markers"
            options={[
              { value: FROM_START, label: "The beginning", hint: timecode(0) },
              ...markers.map((m) => ({ value: m.id, label: m.name, hint: timecode(m.at_s) })),
            ]}
          />
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-medium">Land on</span>
          <div className="bg-muted grid grid-cols-2 rounded-md p-0.5" role="radiogroup" aria-label="Land on" onKeyDown={onLandKey}>
            {([1, 4] as const).map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={beats === n}
                tabIndex={beats === n ? 0 : -1}
                className={cn(
                  "focus-visible:ring-ring/50 rounded px-2.5 py-1 text-xs outline-none focus-visible:ring-2",
                  beats === n ? "bg-background shadow-xs" : "text-muted-foreground",
                )}
                onClick={() => setBeats(n)}
              >
                {n === 1 ? "Any beat" : "Bars of 4"}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs font-medium">BPM</span>
          <Slider
            aria-label="Tempo range"
            min={40}
            max={200}
            step={5}
            minStepsBetweenThumbs={2}
            value={range}
            onValueChange={([from, to]) => setRange([from ?? 60, to ?? 160])}
          />
          <span className="readout text-muted-foreground shrink-0 text-xs">
            {range[0]}–{range[1]}
          </span>
        </div>
        {shown === null ? (
          <p className="text-muted-foreground py-2 text-center text-sm">No markers after the start</p>
        ) : (
          <>
            <ul className="flex flex-col gap-0.5" aria-label="Tempos">
              {fits.map((fit) => (
                <li key={fit.bpm}>
                  <button
                    type="button"
                    aria-pressed={fit.bpm === shown.bpm}
                    className={cn(
                      "hover:bg-accent focus-visible:ring-ring/50 flex w-full items-baseline gap-2 rounded-md px-2 py-1 text-left text-sm outline-none focus-visible:ring-2",
                      fit.bpm === shown.bpm && "bg-accent",
                    )}
                    onClick={() => setPicked(fit.bpm)}
                  >
                    <span className="w-16 font-medium tabular-nums">{fit.bpm} BPM</span>
                    <span className="text-muted-foreground ml-auto text-xs tabular-nums">
                      {miss(fit.mean_s, fps)} off, {miss(fit.worst_s, fps)} at most
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <ul className="border-border/60 max-h-32 overflow-y-auto border-t pt-2 text-xs" aria-label="Each marker">
              {after.map((m, i) => (
                <li key={m.id} className="flex gap-2 px-2 py-0.5">
                  <span className="truncate">{m.name}</span>
                  <span className="text-muted-foreground ml-auto shrink-0 tabular-nums">
                    {Math.abs(shown.misses[i]!) < 0.0005
                      ? "on it"
                      : `${miss(Math.abs(shown.misses[i]!), fps)} ${shown.misses[i]! < 0 ? "early" : "late"}`}
                  </span>
                </li>
              ))}
            </ul>
            <Button
              size="sm"
              onClick={() => {
                onUse(shown.bpm, start_s);
                setOpen(false);
              }}
            >
              Use {shown.bpm} BPM in the prompt
            </Button>
          </>
        )}
      </PopoverContent>
    </Popover>
  );
}

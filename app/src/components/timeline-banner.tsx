/**
 * Lightweight studio timeline for prerendered pages. By default the download
 * page loops the studio demo. A player can supply real tracks and a clock
 * without mounting the editor or its backend and recording dependencies.
 */

import { memo, useEffect, useMemo, useRef } from "react";

import { laneColor } from "@/lib/lanes";
import { cn } from "@/lib/utils";
import { WindowChrome } from "@/components/window-chrome";
import { useMessages } from "@/i18n/context";
import {
  LOOP_S,
  STUDIO_CLIPS as CLIPS,
  STUDIO_LANES as LANES,
  STUDIO_MIN_LABEL_S as MIN_LABEL_S,
  studioPeaksFor as peaksFor,
  type StudioClip,
} from "@/lib/studio-scene";

/** Where the playhead parks when motion is suppressed. Chosen to sit inside
 *  several clips at once, so a still frame still shows the thing lighting up
 *  rather than an empty ruler with a line on it. */
const STILL_T = 0.46;

type Clip = StudioClip | (Omit<StudioClip, "shape"> & { peaks: readonly number[] });

interface Playback {
  duration: number;
  position: number;
  tracks: readonly { label: string; peaks: readonly number[] }[];
  solo: number | null;
  onSolo: (lane: number) => void;
  onSeek: (seconds: number) => void;
  seekLabel: string;
}

const ClipBlock = memo(function ClipBlock({ clip, duration }: { clip: Clip; duration: number }) {
  const peaks = "peaks" in clip ? clip.peaks : peaksFor(clip);
  const left = (clip.startS / duration) * 100;
  const width = (clip.durationS / duration) * 100;

  return (
    <div
      data-clip={clip.id}
      className={cn(
        "group/clip absolute inset-y-1 overflow-hidden rounded-md border",
        // The lit state is driven by `data-active`, which the rAF loop below
        // toggles as the playhead crosses. Transitions rather than a hard
        // switch: a clip that snaps on reads as a rendering glitch, one that
        // rises reads as it being played.
        "transition-[background-color,border-color,box-shadow] duration-150",
      )}
      style={{
        left: `${left}%`,
        width: `${width}%`,
        borderColor: laneColor(clip.lane, 0.45),
        backgroundColor: laneColor(clip.lane, 0.14),
      }}
    >
      {/* The waveform. `preserveAspectRatio="none"` lets one path stretch to
          whatever width the clip ends up at, so the bars stay put relative to
          the audio rather than to the pixel grid. */}
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox={`0 0 ${peaks.length} 100`}
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {peaks.map((peak, i) => (
          <rect
            key={i}
            x={i + 0.15}
            y={50 - peak * 46}
            width={0.7}
            height={peak * 92}
            rx={0.3}
            fill={laneColor(clip.lane, 0.85)}
          />
        ))}
      </svg>

      {/* The prompt that made it — but only where the clip is wide enough to
          hold one. A short clip truncates to "boo…", and three of those in a
          row read as broken placeholder text rather than as three footsteps.
          Hidden on the narrowest screens for the same reason: below `sm` even
          the long clips are too short to hold a word. */}
      {clip.label && clip.durationS >= MIN_LABEL_S && (
        <span
          className={cn(
            "text-foreground/90 absolute inset-x-0 top-0 hidden truncate px-1 py-px",
            "text-[10px] leading-tight font-medium sm:block",
            // A title strip rather than text floating on the waveform, which
            // is how a clip is named on any real desk — and the only way a
            // 10px label stays readable over its own peaks.
            "bg-background/55",
          )}
        >
          {clip.label}
        </span>
      )}
    </div>
  );
});

export function TimelineBanner({ className, playback }: { className?: string; playback?: Playback }) {
  const duration = playback?.duration ?? LOOP_S;
  const tracks = playback?.tracks;
  const lanes = tracks?.map(track => track.label) ?? LANES;
  const clips = useMemo<Clip[]>(() => tracks?.map(({ label, peaks }, lane) => ({
    id: label, label: "", lane, startS: 0, durationS: duration, peaks,
  })) ?? CLIPS, [duration, tracks]);
  const interactive = !!playback;
  const Row = interactive ? "button" : "div";
  const rootRef = useRef<HTMLDivElement>(null);
  const t = useMessages().download.timeline;

  useEffect(() => {
    const root = rootRef.current;
    if (!root || interactive) return;

    const clipEls = new Map<string, HTMLElement>();
    for (const el of root.querySelectorAll<HTMLElement>("[data-clip]")) {
      clipEls.set(el.dataset.clip!, el);
    }

    /** Paint one moment: the playhead's position, and which clips it is over. */
    const paint = (t: number) => {
      root.style.setProperty("--t", `${(t * 100).toFixed(3)}%`);
      const now = t * LOOP_S;
      for (const clip of CLIPS) {
        const el = clipEls.get(clip.id);
        if (!el) continue;
        const active = now >= clip.startS && now < clip.startS + clip.durationS;
        // Only touch the DOM on a change. Nine clips at 60fps is not a
        // performance problem, but an attribute write per clip per frame
        // invalidates style on all of them for no reason.
        if ((el.dataset.active === "true") !== active) {
          el.dataset.active = String(active);
          el.style.backgroundColor = laneColor(clip.lane, active ? 0.3 : 0.14);
          el.style.borderColor = laneColor(clip.lane, active ? 0.9 : 0.45);
          el.style.boxShadow = active ? `0 0 0 1px ${laneColor(clip.lane, 0.5)}` : "none";
        }
      }
    };

    const motionOk = window.matchMedia("(prefers-reduced-motion: no-preference)");

    let frame = 0;
    let startedAt = 0;

    const tick = (now: number) => {
      if (!startedAt) startedAt = now;
      paint((((now - startedAt) / 1000) % LOOP_S) / LOOP_S);
      frame = requestAnimationFrame(tick);
    };

    const run = () => {
      cancelAnimationFrame(frame);
      if (motionOk.matches) {
        startedAt = 0;
        frame = requestAnimationFrame(tick);
      } else {
        // Not a frozen animation — a composed still. The playhead sits where
        // the arrangement is busiest and the clips under it are lit, so the
        // picture still explains itself.
        paint(STILL_T);
      }
    };

    run();
    motionOk.addEventListener("change", run);
    return () => {
      cancelAnimationFrame(frame);
      motionOk.removeEventListener("change", run);
    };
  }, [interactive]);

  return (
    <div
      ref={rootRef}
      className={cn(
        "border-border/60 bg-card/40 relative overflow-hidden rounded-xl border shadow-sm",
        // The playhead's position lives in a custom property so the rAF loop
        // writes one string per frame instead of re-rendering React.
        "[--t:0%]",
        className,
      )}
      role={playback ? "group" : "img"}
      aria-label={playback?.seekLabel ?? t.label}
    >
      {!playback && <WindowChrome label={t.window} />}

      <div className="relative flex">
        <div
          className={cn("border-border/60 shrink-0 border-r", playback ? "w-20" : "w-16 sm:w-24")}
          aria-hidden={!playback}
        >
          <div className="border-border/40 h-5 border-b" />
          {lanes.map((name, lane) => (
            <Row
              key={name}
              type={playback ? "button" : undefined}
              aria-pressed={playback ? playback.solo === lane : undefined}
              onClick={playback ? () => playback.onSolo(lane) : undefined}
              className={cn(
                "border-border/40 flex h-11 w-full items-center gap-1.5 border-b px-2 last:border-b-0 sm:h-12",
                playback && "hover:bg-muted aria-pressed:bg-accent cursor-pointer",
              )}
            >
              <span
                className="size-1.5 shrink-0 rounded-full"
                style={{ backgroundColor: laneColor(lane, 0.9) }}
              />
              <span className={cn("truncate font-medium", playback ? "text-xs" : "text-muted-foreground text-[10px] sm:text-[11px]")}>
                {name}
              </span>
            </Row>
          ))}
        </div>

        {/* The tracks. */}
        <div className="focus-within:ring-ring relative min-w-0 flex-1 focus-within:ring-2 focus-within:ring-inset">
          {/* Keep six labelled divisions at either scale. */}
          <div className="border-border/40 relative h-5 border-b" aria-hidden="true">
            {Array.from({ length: duration + 1 }, (_, s) => (
              <div
                key={s}
                className="absolute top-0 bottom-0"
                style={{ left: `${(s / duration) * 100}%` }}
              >
                <span className="bg-border/70 absolute top-0 bottom-0 w-px" />
                {s % Math.ceil(duration / 6) === 0 && s < duration && (
                  <span className="text-muted-foreground absolute top-0.5 left-1 text-[9px] tabular-nums">
                    {s}s
                  </span>
                )}
              </div>
            ))}
          </div>

          {lanes.map((name, lane) => (
            <div
              key={name}
              className="border-border/40 relative h-11 border-b transition-opacity last:border-b-0 sm:h-12"
              style={{ opacity: playback?.solo != null && playback.solo !== lane ? 0.3 : 1 }}
            >
              {/* Lane tint, so an empty stretch still reads as belonging to
                  this instrument rather than as background. */}
              <div
                className="pointer-events-none absolute inset-0"
                style={{ backgroundColor: laneColor(lane, 0.04) }}
                aria-hidden="true"
              />
              {clips.filter((c) => c.lane === lane).map((clip) => (
                <ClipBlock key={clip.id} clip={clip} duration={duration} />
              ))}
            </div>
          ))}

          {playback && (
            <input
              aria-label={playback.seekLabel}
              type="range"
              min={0}
              max={duration}
              step={0.05}
              value={playback.position}
              onChange={e => playback.onSeek(e.target.valueAsNumber)}
              className="absolute inset-0 z-10 m-0 size-full cursor-crosshair appearance-none opacity-0 [&::-webkit-slider-thumb]:w-px [&::-webkit-slider-thumb]:appearance-none"
            />
          )}

          {/* The playhead, spanning the ruler and every lane. */}
          <div
            className="pointer-events-none absolute inset-y-0 z-10 w-0.5"
            style={{
              left: playback ? `min(calc(100% - 2px), ${100 * playback.position / duration}%)` : "var(--t)",
              backgroundColor: "var(--signal)",
            }}
            aria-hidden="true"
          >
            <span
              className="absolute -top-px -left-[2.5px] size-[7px] rounded-full"
              style={{ backgroundColor: "var(--signal)" }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

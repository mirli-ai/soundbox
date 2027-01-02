/**
 * The small instruments around the coach: the input meter, the keyboard of
 * what you have sung, the dataset strip, the epoch grid, and the panel shell
 * they sit in.
 *
 * Every colour is a theme token. The one bright colour is `signal`: it marks
 * your voice (the meter, the sung keys, the takes) and nothing else, so the
 * eye can find "me" on any of them.
 */

import { useEffect, useRef } from "react";

import { getText, useText } from "@/i18n/app";
import { singingText } from "@/i18n/en/app/singing";
import { fmt } from "@/i18n/format";
import type { CoachEngine } from "@/lib/coach-engine";
import { cn } from "@/lib/utils";
import { isBlackKey, noteName } from "@/lib/vocal-coach";

/** Input level, -60 to 0 dBFS, with a held peak that turns red at clipping. */
export function LevelMeter({ engine, className }: { engine: CoachEngine; className?: string }) {
  const t = useText(singingText).visuals;
  const bar = useRef<HTMLDivElement>(null);
  const hold = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let raf = 0;
    const pct = (p: number) => Math.max(0, Math.min(100, ((20 * Math.log10(Math.max(p, 1e-5)) + 60) / 60) * 100));
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const { peak, peakHold } = engine.live;
      const clip = peakHold > 0.98;
      if (bar.current) bar.current.style.width = `${pct(peak)}%`;
      if (hold.current) {
        hold.current.style.left = `${pct(peakHold)}%`;
        hold.current.dataset.clip = String(clip);
      }
      if (label.current) {
        const t = getText(singingText).visuals;
        const db = 20 * Math.log10(Math.max(peakHold, 1e-5));
        label.current.textContent = !engine.micOn ? t.micOff : clip ? t.clip : db < -59 ? "—" : `${db.toFixed(0)} dB`;
        label.current.dataset.clip = String(clip);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [engine]);
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div className="bg-muted relative h-2 flex-1 overflow-hidden rounded-full">
        {/* The green-to-red zones, faint, so a level reads at a glance. */}
        <div className="bg-ok/15 absolute inset-y-0 left-[50%] w-[40%]" />
        <div className="bg-danger/20 absolute inset-y-0 right-0 w-[10%]" />
        <div ref={bar} className="bg-signal absolute inset-y-0 left-0 w-0 rounded-full transition-[width] duration-75" />
        <div ref={hold} className="bg-foreground data-[clip=true]:bg-danger absolute inset-y-0 w-0.5" />
      </div>
      <span ref={label} className="readout text-muted-foreground data-[clip=true]:text-danger w-12 text-right whitespace-nowrap tabular-nums">
        {t.micOff}
      </span>
    </div>
  );
}

/**
 * A piano keyboard across your range, each key lit from the bottom by how
 * many seconds you have sung on it. Black keys sit over the white ones as
 * on a real keyboard, so the layout reads at a glance.
 */
export function CoverageKeys({
  coverage,
  low,
  high,
  marker,
  className,
}: {
  /** Voiced seconds per MIDI note. */
  coverage: Record<number, number>;
  low: number;
  high: number;
  /** A note to mark on the keys: the trained voice's centre. */
  marker?: number | null;
  className?: string;
}) {
  const t = useText(singingText).visuals;
  // Start and end on white keys, so the board has clean edges.
  let lo = Math.min(low, high) - 3;
  let hi = Math.max(low, high) + 3;
  while (isBlackKey(lo)) lo--;
  while (isBlackKey(hi)) hi++;
  const keys = Array.from({ length: hi - lo + 1 }, (_, j) => lo + j);
  const whites = keys.filter((m) => !isBlackKey(m));
  const w = 100 / whites.length;
  const max = Math.max(4, ...Object.values(coverage));
  const mark = marker === undefined || marker === null ? null : Math.round(marker);

  const fill = (m: number) => {
    const s = coverage[m] ?? 0;
    return s
      ? { height: `${Math.round(15 + 85 * Math.min(1, s / max))}%`, opacity: 0.45 + 0.55 * Math.min(1, s / max) }
      : null;
  };
  const title = (m: number) => {
    const s = coverage[m] ?? 0;
    return s ? fmt(t.keySung, { note: noteName(m), seconds: s.toFixed(1) }) : fmt(t.keyNotSung, { note: noteName(m) });
  };

  return (
    <div className={cn("space-y-1.5", className)}>
      <div
        className="relative h-20 select-none"
        role="img"
        aria-label={fmt(t.perNote, { low: noteName(lo), high: noteName(hi) })}
      >
        {whites.map((m, i) => {
          const f = fill(m);
          return (
            <div
              key={m}
              title={title(m)}
              className={cn(
                "bg-muted dark:bg-muted-foreground/25 border-background absolute inset-y-0 overflow-hidden rounded-b-md border-r",
                (m < low || m > high) && "opacity-45",
              )}
              style={{ left: `${i * w}%`, width: `${w}%` }}
            >
              {f && <div className="bg-signal absolute inset-x-0 bottom-0" style={f} />}
              {mark === m && <div className="bg-foreground absolute inset-x-1 bottom-1 h-1 rounded-full" />}
            </div>
          );
        })}
        {keys.map((m) => {
          if (!isBlackKey(m)) return null;
          const before = whites.filter((x) => x < m).length;
          const f = fill(m);
          return (
            <div
              key={m}
              title={title(m)}
              className={cn(
                "bg-foreground dark:bg-background ring-background absolute top-0 h-[60%] overflow-hidden rounded-b-sm ring-1",
                (m < low || m > high) && "opacity-60",
              )}
              style={{ left: `${(before - 0.32) * w}%`, width: `${w * 0.64}%` }}
            >
              {f && <div className="bg-signal absolute inset-x-0 bottom-0" style={f} />}
              {mark === m && <div className="bg-background dark:bg-foreground absolute inset-x-0.5 bottom-0.5 h-1 rounded-full" />}
            </div>
          );
        })}
      </div>
      <div className="readout text-muted-foreground relative h-4">
        {whites.map((m, i) =>
          m % 12 === 0 || m === low || m === high ? (
            <span
              key={m}
              className={cn("absolute -translate-x-1/2", (m === low || m === high) && "text-foreground")}
              style={{ left: `${(i + 0.5) * w}%` }}
            >
              {noteName(m)}
            </span>
          ) : null,
        )}
      </div>
    </div>
  );
}

/**
 * The training set at a glance: one block per take, as wide as it is long,
 * the sung part of it in signal; ticks at the 1-minute floor and the
 * 10-minute "plenty".
 */
export function DatasetStrip({
  takes,
  goalS = 600,
  minS = 60,
  className,
}: {
  takes: { id: string; seconds: number; voiced: number | null }[];
  goalS?: number;
  minS?: number;
  className?: string;
}) {
  const text = useText(singingText);
  const total = takes.reduce((n, t) => n + t.seconds, 0);
  const span = Math.max(goalS, total);
  return (
    <div className={cn("space-y-1", className)}>
      <div className="bg-muted relative flex h-5 overflow-hidden rounded-md">
        {takes.map((t) => (
          <div
            key={t.id}
            className="border-card relative h-full border-r-2 last:border-r-0"
            style={{ width: `${(t.seconds / span) * 100}%` }}
            title={
              t.voiced !== null
                ? fmt(text.visuals.takeSung, { seconds: Math.round(t.seconds), sung: Math.round(t.voiced) })
                : fmt(text.visuals.take, { seconds: Math.round(t.seconds) })
            }
          >
            <div className="bg-signal/30 absolute inset-0" />
            {t.voiced !== null && (
              <div
                className="bg-signal absolute inset-y-0 left-0"
                style={{ width: `${Math.min(100, (t.voiced / Math.max(0.1, t.seconds)) * 100)}%` }}
              />
            )}
          </div>
        ))}
        <div className="bg-foreground/50 absolute inset-y-0 w-px" style={{ left: `${(minS / span) * 100}%` }} />
        <div className="bg-foreground/50 absolute inset-y-0 w-px" style={{ left: `${(goalS / span) * 100}%` }} />
      </div>
      <div className="readout text-muted-foreground relative h-4">
        <span className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${(minS / span) * 100}%` }}>
          {fmt(text.minutes, { n: 1 })}
        </span>
        <span className="absolute -translate-x-full whitespace-nowrap" style={{ left: `${(goalS / span) * 100}%` }}>
          {fmt(text.minutes, { n: 10 })}
        </span>
      </div>
    </div>
  );
}

/** Training as a grid of epochs, filling in as they finish. */
export function EpochGrid({ epochs, done, className }: { epochs: number; done: number; className?: string }) {
  const t = useText(singingText).visuals;
  // One cell per epoch reads best up to ~200; past that each cell is several.
  const cells = Math.min(200, epochs);
  const per = epochs / cells;
  const lit = Math.floor(done / per);
  return (
    <div
      className={cn("grid gap-0.5", className)}
      style={{ gridTemplateColumns: "repeat(25, minmax(0, 1fr))" }}
      role="img"
      aria-label={fmt(t.epoch, { done, total: epochs })}
    >
      {Array.from({ length: cells }, (_, i) => (
        <div
          key={i}
          className={cn(
            "aspect-square rounded-[2px]",
            i < lit ? "bg-signal" : i === lit ? "bg-signal/50 animate-pulse" : "bg-muted",
          )}
        />
      ))}
    </div>
  );
}

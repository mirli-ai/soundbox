/**
 * The booth's panels around the pitch roll: three docks (left, right and
 * bottom) that you arrange the way you sing.
 *
 * The roll is the stage and always takes the middle. Every other panel is an
 * artifact like the Studio's (components/artifact-stack.tsx): it collapses to
 * its header, closes, and shares its dock's height with the panels above and
 * below it. On top of that, a panel moves: pick its header up and drop it on
 * another dock (lyrics on the left because you read better there, the
 * session along the bottom or beside the roll). The dividers between the
 * docks and the roll resize them.
 *
 * The arrangement is how you like to work, not part of the voice, so it is
 * remembered in this browser, like the Studio's canvas.
 */

import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

import { useText } from "@/i18n/app";
import { sharedText } from "@/i18n/en/app/shared";
import { singingText } from "@/i18n/en/app/singing";
import { fmt } from "@/i18n/format";
import { ArtifactStack, type Artifact } from "@/components/artifact-stack";
import { cn } from "@/lib/utils";

export type Dock = "left" | "right" | "bottom";

export interface BoothPanel extends Artifact {
  /** Where it goes until you move it. */
  dock: Dock;
}

interface Arrangement {
  docks: Record<string, Dock>;
  /** Pixels: the side docks' widths and the bottom dock's height. */
  left: number;
  right: number;
  bottom: number;
}

const KEY = "mirli.booth-layout";
const DEFAULTS = { left: 320, right: 380, bottom: 150 };
const MIN = { side: 240, bottom: 96, stage: 320 };
const DRAG_PX = 5;

function load(): Arrangement {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<Arrangement>;
      return { docks: p.docks ?? {}, left: p.left ?? DEFAULTS.left, right: p.right ?? DEFAULTS.right, bottom: p.bottom ?? DEFAULTS.bottom };
    }
  } catch {
    /* blocked or unreadable: the default arrangement */
  }
  return { docks: {}, ...DEFAULTS };
}

/** Forget the arrangement: the Panels menu's "Reset the layout". */
export function resetBoothLayout(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* nothing to forget */
  }
  window.dispatchEvent(new Event(KEY));
}

/** The booth's surface: the app's solid panel, with soft corners. */
export const GLASS = "booth-panel squircle";

export function BoothLayout({ stage, panels }: { stage: ReactNode; panels: BoothPanel[] }) {
  const t = useText(singingText).layout;
  const shared = useText(sharedText);
  const [arr, setArr] = useState<Arrangement>(load);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(arr));
    } catch {
      /* the arrangement lasts the session */
    }
  }, [arr]);
  useEffect(() => {
    const onReset = () => setArr({ docks: {}, ...DEFAULTS });
    window.addEventListener(KEY, onReset);
    return () => window.removeEventListener(KEY, onReset);
  }, []);

  const dockOf = (p: BoothPanel): Dock => arr.docks[p.id] ?? p.dock;
  const inDock = (d: Dock) => panels.filter((p) => dockOf(p) === d);

  // Picking a panel up: past a few pixels it is a move, and the docks show
  // where it can land.
  const root = useRef<HTMLDivElement>(null);
  const [moving, setMoving] = useState<{ id: string; label: string; x: number; y: number; over: Dock | null } | null>(null);
  const dockAt = (x: number, y: number): Dock | null => {
    const el = root.current;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    if (y > r.bottom - Math.max(arr.bottom, 140)) return "bottom";
    if (x < r.left + r.width * 0.3) return "left";
    if (x > r.right - r.width * 0.3) return "right";
    return null;
  };
  const pickUp = (id: string, e: React.PointerEvent<HTMLElement>) => {
    const panel = panels.find((p) => p.id === id);
    if (!panel) return;
    const sx = e.clientX;
    const sy = e.clientY;
    let started = false;
    const move = (ev: PointerEvent) => {
      if (!started && Math.hypot(ev.clientX - sx, ev.clientY - sy) < DRAG_PX) return;
      started = true;
      setMoving({ id, label: panel.label, x: ev.clientX, y: ev.clientY, over: dockAt(ev.clientX, ev.clientY) });
    };
    const up = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      setMoving(null);
      if (!started) return;
      const to = dockAt(ev.clientX, ev.clientY);
      if (to && to !== dockOf(panel)) setArr((a) => ({ ...a, docks: { ...a.docks, [id]: to } }));
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  // The dividers.
  const resize = (which: Dock) => (e: React.PointerEvent<HTMLElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const el = root.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const start = { x: e.clientX, y: e.clientY, v: arr[which] };
    const move = (ev: PointerEvent) => {
      setArr((a) => {
        if (which === "bottom") {
          const v = Math.max(MIN.bottom, Math.min(r.height - 200, start.v - (ev.clientY - start.y)));
          return { ...a, bottom: v };
        }
        const d = which === "left" ? ev.clientX - start.x : start.x - ev.clientX;
        const other = which === "left" ? a.right : a.left;
        const v = Math.max(MIN.side, Math.min(r.width - other - MIN.stage, start.v + d));
        return { ...a, [which]: v };
      });
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  const nudge = (which: Dock) => (e: React.KeyboardEvent) => {
    const grow = which === "left" ? "ArrowRight" : which === "right" ? "ArrowLeft" : "ArrowUp";
    const shrink = which === "left" ? "ArrowLeft" : which === "right" ? "ArrowRight" : "ArrowDown";
    if (e.key !== grow && e.key !== shrink) return;
    e.preventDefault();
    setArr((a) => ({ ...a, [which]: Math.max(which === "bottom" ? MIN.bottom : MIN.side, a[which] + (e.key === grow ? 24 : -24)) }));
  };

  const left = inDock("left");
  const right = inDock("right");
  const bottom = inDock("bottom");
  const stack = (list: BoothPanel[], className?: string) => (
    <ArtifactStack
      key={list.map((p) => p.id).join(",")}
      artifacts={list}
      className={cn("h-full", className)}
      panelClassName={GLASS}
      onPickUp={pickUp}
    />
  );
  const divider = (which: Dock) => (
    <div
      role="separator"
      aria-orientation={which === "bottom" ? "horizontal" : "vertical"}
      aria-label={t.resize[which]}
      tabIndex={0}
      onPointerDown={resize(which)}
      onKeyDown={nudge(which)}
      // As in Logic for iPad: a double press puts the divider back.
      onDoubleClick={() => setArr((a) => ({ ...a, [which]: DEFAULTS[which] }))}
      title={shared.resizePanelsHint}
      className={cn(
        "group flex shrink-0 touch-none items-center justify-center outline-none",
        which === "bottom" ? "h-2 cursor-row-resize" : "w-2 cursor-col-resize",
      )}
    >
      <span
        className={cn(
          "bg-foreground/0 group-hover:bg-foreground/25 group-focus-visible:bg-signal group-active:bg-signal rounded-full transition-colors",
          which === "bottom" ? "h-1 w-12" : "h-12 w-1",
        )}
      />
    </div>
  );

  return (
    <div ref={root} className="relative flex h-full min-h-0 flex-col p-2 pt-0">
      <div className="flex min-h-0 flex-1">
        {left.length > 0 && (
          <>
            <div className="min-h-0 shrink-0" style={{ width: arr.left }}>
              {stack(left)}
            </div>
            {divider("left")}
          </>
        )}
        <div className={cn(GLASS, "relative min-h-0 min-w-0 flex-1 overflow-hidden")}>{stage}</div>
        {right.length > 0 && (
          <>
            {divider("right")}
            <div className="min-h-0 shrink-0" style={{ width: arr.right }}>
              {stack(right)}
            </div>
          </>
        )}
      </div>
      {bottom.length > 0 && (
        <>
          {divider("bottom")}
          <div className="min-h-0 shrink-0" style={{ height: arr.bottom }}>
            {/* Side by side along the bottom, each a stack of its own. */}
            <div className="flex h-full gap-2">
              {bottom.map((p) => (
                <div key={p.id} className="min-w-0 flex-1">
                  {stack([p])}
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {moving && (
        <div className="pointer-events-none absolute inset-2 top-0 z-10">
          {(["left", "right", "bottom"] as const).map((d) => (
            <div
              key={d}
              className={cn(
                "squircle absolute flex items-center justify-center border-2 border-dashed transition-colors",
                d === "left" && "inset-y-0 left-0 w-[30%]",
                d === "right" && "inset-y-0 right-0 w-[30%]",
                d === "bottom" && "inset-x-0 bottom-0 h-36",
                moving.over === d ? "border-signal bg-signal/10" : "border-foreground/15 bg-background/20",
              )}
            >
              {moving.over === d && (
                <span className="booth-panel squircle px-3 py-1.5 text-sm">
                  {fmt(t.lands[d], { panel: moving.label })}
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

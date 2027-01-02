/**
 * Two artifact panels side by side on the ground, for a page that is a
 * before-and-after (Convert vocals: In, Out).
 *
 * Each panel is the Studio's own artifact (components/artifact-stack.tsx),
 * so it has the same header and chrome. The divider between them resizes
 * them (double-click puts it back); the split is remembered per page in this
 * browser. They stay in order: In on the left, Out on the right. Below `lg`
 * they stack, In over Out.
 */

import { getText } from "@/i18n/app";
import { sharedText } from "@/i18n/en/app/shared";
import { useEffect, useRef, useState } from "react";

import { ArtifactStack, type Artifact } from "@/components/artifact-stack";
import { cn } from "@/lib/utils";

interface Saved {
  /** The left panel's share of the width, 0..1. */
  split: number;
  order: string[];
}

const MIN = 0.28;

function load(key: string, ids: string[]): Saved {
  try {
    const raw = localStorage.getItem(`mirli.panel-pair.${key}`);
    if (raw) {
      const s = JSON.parse(raw) as Partial<Saved>;
      const order = s.order && s.order.length === ids.length && ids.every((id) => s.order!.includes(id)) ? s.order : ids;
      return { split: Math.min(1 - MIN, Math.max(MIN, s.split ?? 0.5)), order };
    }
  } catch {
    /* the default */
  }
  return { split: 0.5, order: ids };
}

export function PanelPair({ panels, layoutKey, className }: { panels: [Artifact, Artifact]; layoutKey: string; className?: string }) {
  const [saved, setSaved] = useState<Saved>(() => load(layoutKey, panels.map((p) => p.id)));
  useEffect(() => {
    try {
      localStorage.setItem(`mirli.panel-pair.${layoutKey}`, JSON.stringify(saved));
    } catch {
      /* lasts the session */
    }
  }, [layoutKey, saved]);

  const root = useRef<HTMLDivElement>(null);
  const ordered = panels;

  const resize = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const el = root.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const move = (ev: PointerEvent) =>
      setSaved((s) => ({ ...s, split: Math.min(1 - MIN, Math.max(MIN, (ev.clientX - r.left) / r.width)) }));
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  return (
    <div ref={root} className={cn("relative flex min-h-0 flex-1 flex-col gap-2 lg:flex-row lg:gap-0", className)}>
      {ordered.map((p, i) => (
        <div key={p.id} className="contents">
          {i === 1 && (
            <div
              role="separator"
              aria-orientation="vertical"
              aria-label={getText(sharedText).resizePanels}
              tabIndex={0}
              title={getText(sharedText).resizePanelsHint}
              onPointerDown={resize}
              onDoubleClick={() => setSaved((s) => ({ ...s, split: 0.5 }))}
              onKeyDown={(e) => {
                if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
                e.preventDefault();
                const by = e.key === "ArrowLeft" ? -0.03 : 0.03;
                setSaved((s) => ({ ...s, split: Math.min(1 - MIN, Math.max(MIN, s.split + by)) }));
              }}
              className="group hidden w-2 shrink-0 cursor-col-resize touch-none items-center justify-center outline-none lg:flex"
            >
              <span className="group-hover:bg-foreground/25 group-focus-visible:bg-signal group-active:bg-signal h-12 w-1 rounded-full transition-colors" />
            </div>
          )}
          <div
            className="min-h-0 min-w-0 max-lg:flex-1"
            style={{ flex: `${i === 0 ? saved.split : 1 - saved.split} 1 0%` }}
          >
            <ArtifactStack artifacts={[{ ...p, pinned: true }]} className="h-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

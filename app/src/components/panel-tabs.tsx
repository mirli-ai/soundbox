/**
 * The tabs the studio's panels get in a page too narrow to put them side by
 * side: one in front, at full width. Only the strip. The panels stay where
 * they are in the layout, hidden, so a window crossing the line keeps what
 * plays, records or is half-written in them.
 */

import { useEffect, useRef } from "react";

import type { Artifact } from "@/components/artifact-stack";
import { Button } from "@/components/ui/button";
import { useText } from "@/i18n/app";
import { createText } from "@/i18n/en/app/create";
import { fmt } from "@/i18n/format";
import { ExternalLinkIcon, XIcon } from "@/lib/icons";
import type { PopOutAt } from "@/lib/popout";
import { cn } from "@/lib/utils";

/** Panels whose title is controls rather than the name on their tab. */
export const TITLE_IS_CONTROLS = new Set(["devices", "roll", "sample"]);

export function PanelTabs({
  artifacts,
  front,
  onFront,
  onPopOut,
}: {
  artifacts: Artifact[];
  front: string | null;
  onFront: (id: string) => void;
  onPopOut: (id: string, at: PopOutAt) => void;
}) {
  const t = useText(createText).stack;
  const strip = useRef<HTMLDivElement>(null);
  const shown = artifacts.find((a) => a.id === front);
  // Panels also come forward from shortcuts and the chat.
  useEffect(() => {
    strip.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [front]);
  const onKey = (e: React.KeyboardEvent<HTMLElement>): void => {
    // Space presses the tab rather than playing the story.
    if (e.key === " ") e.stopPropagation();
    const at = artifacts.findIndex((a) => a.id === front);
    const to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: -1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const next = artifacts[(to + artifacts.length) % artifacts.length]!;
    onFront(next.id);
    e.currentTarget.querySelector<HTMLElement>(`[data-panel="${next.id}"]`)?.focus();
  };
  return (
    <div className="border-border/60 flex shrink-0 items-center border-b px-1.5 py-1">
      <div
        ref={strip}
        role="tablist"
        aria-label={t.panels}
        className="flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto"
        onKeyDown={onKey}
      >
        {artifacts.map((a) => (
          <Button
            key={a.id}
            role="tab"
            data-panel={a.id}
            aria-selected={a === shown}
            tabIndex={a === shown ? 0 : -1}
            variant="ghost"
            className={cn(
              "h-10 shrink-0 gap-1.5 rounded-md px-3 text-sm",
              a === shown ? "bg-muted text-foreground" : "text-muted-foreground",
            )}
            onClick={() => onFront(a.id)}
          >
            {a.icon && <a.icon aria-hidden="true" />}
            {a.label}
          </Button>
        ))}
      </div>
      {shown && (
        <Button
          variant="ghost"
          size="icon-sm"
          // A phone has no windows to open.
          className="text-muted-foreground max-medium:hidden"
          aria-label={fmt(t.popOut, { panel: shown.label })}
          title={t.popOutTitle}
          onClick={() => onPopOut(shown.id, { width: 640, height: 640 })}
        >
          <ExternalLinkIcon />
        </Button>
      )}
      {shown?.onClose && (
        <Button
          variant="ghost"
          size="icon-sm"
          className="text-muted-foreground"
          aria-label={fmt(t.close, { panel: shown.label })}
          onClick={shown.onClose}
        >
          <XIcon />
        </Button>
      )}
    </div>
  );
}

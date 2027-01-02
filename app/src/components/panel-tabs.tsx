/**
 * The studio's panels one at a time, for a page too narrow to put them side
 * by side: a tab each, and the one in front at full width.
 *
 * Every open panel stays mounted behind its tab, as a folded one does in
 * `ArtifactStack`, so the story keeps playing and a half-written prompt stays
 * written while you look at another.
 */

import type { Artifact } from "@/components/artifact-stack";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Panels whose title is controls rather than its name again. */
const TITLE_IS_CONTROLS = new Set(["devices", "roll", "sample"]);

export function PanelTabs({
  artifacts,
  front,
  onFront,
}: {
  artifacts: Artifact[];
  front: string;
  onFront: (id: string) => void;
}) {
  const shown = artifacts.find((a) => a.id === front) ?? artifacts.find((a) => a.id === "timeline") ?? artifacts[0];
  return (
    <div className="border-border bg-card flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border">
      <div
        role="tablist"
        aria-label="Panels"
        className="border-border/60 flex shrink-0 items-center gap-0.5 overflow-x-auto border-b px-1.5 py-1"
      >
        {artifacts.map((a) => (
          <Button
            key={a.id}
            role="tab"
            id={`panel-tab-${a.id}`}
            aria-selected={a === shown}
            aria-controls={`panel-${a.id}`}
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
      {artifacts.map((a) => (
        <section
          key={a.id}
          role="tabpanel"
          id={`panel-${a.id}`}
          aria-labelledby={`panel-tab-${a.id}`}
          className={cn("min-h-0 flex-1 flex-col", a === shown ? "flex" : "hidden")}
        >
          {(a.trailing || TITLE_IS_CONTROLS.has(a.id)) && (
            <div className="border-border/60 flex shrink-0 items-center gap-2 overflow-x-auto border-b px-2 py-1">
              {TITLE_IS_CONTROLS.has(a.id) && a.title}
              {a.trailing}
            </div>
          )}
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">{a.body}</div>
        </section>
      ))}
    </div>
  );
}

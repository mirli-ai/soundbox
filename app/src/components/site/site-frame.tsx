/** Shared page surface for the public site and its media collections. */
import { useEffect, useRef, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";

export function SitePanelSurface({ as: Tag = "div", className, children }: {
  as?: "header" | "div";
  className?: string;
  children: ReactNode;
}) {
  return (
    <Tag className={cn("bg-background text-foreground min-w-0 md:rounded-xl md:ring-1 md:ring-border", className)}>
      {children}
    </Tag>
  );
}

/** On larger screens the viewport panel scrolls above the player dock.
 * Mobile and content-sized panels use document scrolling. */
export function SitePanel({
  children,
  className,
  fit = "viewport",
}: {
  children: ReactNode;
  className?: string;
  fit?: "viewport" | "content";
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const { pathname, hash } = useLocation();
  // A new page starts at its top (or at its anchor), as a document would; the
  // browser only does that for the window, not for a panel that scrolls.
  useEffect(() => {
    const el = scroller.current;
    if (!el || fit !== "viewport") return;
    const target = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
    if (target) target.scrollIntoView();
    else el.scrollTop = 0;
  }, [pathname, hash, fit]);

  return (
    <SitePanelSurface
      className={cn(
        fit === "content"
          ? "md:min-h-[calc(100svh-var(--site-chrome,4.5rem)-var(--site-dock,0px))]"
          : "md:flex md:h-[calc(100svh-var(--site-chrome,4.5rem)-var(--site-dock,0px))] md:flex-col md:overflow-hidden",
        className,
      )}
    >
      {fit === "content" ? children : (
        <div
          ref={scroller}
          className="min-w-0 md:relative md:min-h-0 md:flex-1 md:overflow-y-auto md:overscroll-contain md:[--stage-top:0px] md:[--stage-h:calc(100svh-var(--site-chrome,4.5rem)-var(--site-dock,0px))]"
        >
          {children}
        </div>
      )}
    </SitePanelSurface>
  );
}

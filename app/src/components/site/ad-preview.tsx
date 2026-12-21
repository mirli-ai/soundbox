import { useEffect, useRef, useState } from "react";
import "./ad-preview.css";

// Only explicit review links request the flag. No ad network or tracking.
export function useAdPreview() {
  const [placement, setPlacement] = useState<"rail" | "preview" | null>(null);
  useEffect(() => {
    const mode = new URLSearchParams(window.location.search).get("ads");
    if (mode !== "rail" && mode !== "preview") return;
    if (import.meta.env.DEV) {
      setPlacement(mode);
      return;
    }
    const controller = new AbortController();
    void fetch("/api/ad-preview/", { signal: controller.signal, referrerPolicy: "no-referrer" })
      .then(response => response.ok ? response.json() : null)
      .then(data => { if (data?.enabled === true) setPlacement(mode); })
      .catch(() => {});
    return () => controller.abort();
  }, []);
  return placement;
}

export function AdPreview({ variant = "panel" }: { variant?: "panel" | "rail" | "banner" }) {
  const slot = useRef<HTMLElement>(null);
  useEffect(() => {
    if (variant !== "banner") return;
    const frame = requestAnimationFrame(() => slot.current?.scrollIntoView({ block: "start", behavior: "instant" }));
    return () => cancelAnimationFrame(frame);
  }, [variant]);
  return (
    <aside ref={slot} id="ad-preview" aria-label="Sample advertisement" className={`ad-preview ad-${variant}`}>
      <div className="ad-label text-muted-foreground mb-1.5 text-center text-xs">Advertisement</div>
      <div className="ad-creative">
        <strong>◉ Grooveform</strong>
        <div>
          <div className="ad-headline">Warm up your mix.</div>
          <div className="mt-1 text-xs">Analog tape &amp; vinyl effects</div>
        </div>
        <div className="ad-vinyl" aria-hidden="true" />
      </div>
    </aside>
  );
}

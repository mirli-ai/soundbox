import { useEffect, useRef, useState } from "react";
import "./ad-preview.css";

const publisher = "ca-pub-7859572258705767";
const slots = { banner: "2339506579", rail: "9058480674", catalogue: "9046872382", splitter: "1625190701" };
const production = typeof location !== "undefined" && location.hostname === "mirli.app" && import.meta.env.PROD;

export function useAdPreview() {
  const [placement, setPlacement] = useState<"rail" | "preview" | null>(null);
  useEffect(() => {
    const mode = new URLSearchParams(window.location.search).get("ads");
    if (production && (navigator.doNotTrack === "1" || ("globalPrivacyControl" in navigator && navigator.globalPrivacyControl))) return;
    if (!production && mode !== "rail" && mode !== "preview") return;
    const placement = mode === "rail" ? "rail" : "preview";
    if (import.meta.env.DEV) {
      setPlacement(placement);
      return;
    }
    const controller = new AbortController();
    void fetch("/api/ad-preview/", { signal: controller.signal, referrerPolicy: "no-referrer" })
      .then(response => response.ok ? response.json() : null)
      .then(data => {
        if (controller.signal.aborted || data?.enabled !== true) return;
        if (!production) setPlacement(placement);
        else if (data.live === true) {
          // One site placement per view. Only use the sidebar on roomy desktops.
          setPlacement(matchMedia("(min-width: 1024px) and (min-height: 920px) and (pointer: fine)").matches ? "rail" : "preview");
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);
  return placement;
}

function GoogleUnit({ unit }: { unit: keyof typeof slots }) {
  const ref = useRef<HTMLModElement>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(e => e.isIntersecting) || !node.isConnected || !node.offsetWidth || node.dataset.requested) return;
      observer.disconnect();
      node.dataset.requested = "true";
      if (!document.getElementById("mirli-adsense")) {
        const script = document.createElement("script");
        script.id = "mirli-adsense";
        script.async = true;
        script.crossOrigin = "anonymous";
        script.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + publisher;
        document.head.appendChild(script);
      }
      const ads = window as Window & { adsbygoogle?: { push: (opts: object) => unknown } };
      try {
        (ads.adsbygoogle ??= new Array<object>()).push({});
      } catch {
        node.dataset.adStatus = "unfilled";
      }
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return <ins ref={ref} className="adsbygoogle" style={{ display: "block" }}
    data-ad-client={publisher} data-ad-slot={slots[unit]}
    data-ad-format={unit === "catalogue" || unit === "rail" ? "rectangle" : "horizontal"}
    data-full-width-responsive="false" />;
}

export function AdPreview({ variant = "panel", splitter = false }: { variant?: "panel" | "rail" | "banner"; splitter?: boolean }) {
  const slot = useRef<HTMLElement>(null);
  useEffect(() => {
    if (production || variant !== "banner") return;
    const frame = requestAnimationFrame(() => slot.current?.scrollIntoView({ block: "start", behavior: "instant" }));
    return () => cancelAnimationFrame(frame);
  }, [variant]);
  if (production) return (
    <aside aria-label="Advertisement" className={`ad-preview ad-${variant}`}>
      <div className="ad-label text-muted-foreground mb-2 flex justify-between text-xs">
        Advertisement <a className="underline" href="/ad-privacy.html" target="_blank" rel="noreferrer">Ad privacy</a>
      </div>
      <GoogleUnit unit={variant === "panel" ? (splitter ? "splitter" : "catalogue") : variant} />
    </aside>
  );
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

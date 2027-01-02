/**
 * The coach's piano roll: the line to sing scrolling in from the right, your
 * voice as a trace through it, and a keyboard down the left edge.
 *
 * The keyboard is also the coverage map: each key glows with how many
 * seconds you have sung on that note across every kept take. So the thing
 * you look at while singing is also where you see what the voice still
 * lacks, with no second chart to read.
 *
 * Drawn on a canvas every frame from `CoachEngine.live`, never through React
 * state. Colours are the theme's own tokens, read from the document, so it
 * follows light and dark; your voice is `--signal`, the target `--ok`.
 */

import { useEffect, useRef } from "react";

import { useText } from "@/i18n/app";
import { singingText } from "@/i18n/en/app/singing";
import type { CoachEngine, Segment } from "@/lib/coach-engine";
import { inScale, type SongKey } from "@/lib/key-detect";
import { cn } from "@/lib/utils";
import { isBlackKey, noteName } from "@/lib/vocal-coach";

interface Palette {
  card: string;
  lane: string;
  line: string;
  label: string;
  signal: string;
  fg: string;
  ok: string;
}

function readPalette(el: Element): Palette {
  const css = getComputedStyle(el);
  const v = (n: string) => css.getPropertyValue(n).trim();
  return {
    card: v("--card"),
    lane: v("--muted"),
    line: v("--border"),
    label: v("--muted-foreground"),
    signal: v("--signal"),
    fg: v("--foreground"),
    ok: v("--ok"),
  };
}

const MONO = "'JetBrains Mono Variable', ui-monospace, monospace";
/** Width of the keyboard edge, in CSS pixels. */
const KEYS = 46;

export function PitchRoll({
  engine,
  low,
  high,
  coverage,
  scale,
  className,
}: {
  engine: CoachEngine;
  low: number;
  high: number;
  /** Voiced seconds per MIDI note, lit on the keyboard edge. */
  coverage?: Record<number, number>;
  /** The key of the track you're singing along with: its scale's lanes stay
   *  clear, the rest go dark, and every tonic gets a line and a label. */
  scale?: Pick<SongKey, "tonic" | "mode"> | null;
  className?: string;
}) {
  const t = useText(singingText).visuals;
  const canvas = useRef<HTMLCanvasElement>(null);
  const note = useRef<HTMLDivElement>(null);
  const cents = useRef<HTMLDivElement>(null);
  const banner = useRef<HTMLDivElement>(null);
  const cov = useRef(coverage);
  const key = useRef(scale ?? null);
  useEffect(() => {
    cov.current = coverage;
    key.current = scale ?? null;
  }, [coverage, scale]);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const g = el.getContext("2d");
    if (!g) return;
    let raf = 0;
    let palette = readPalette(el);
    // A theme switch changes the tokens under us; next-themes writes it on <html>.
    const mo = new MutationObserver(() => (palette = readPalette(el)));
    mo.observe(document.documentElement, { attributes: true });

    const draw = () => {
      raf = requestAnimationFrame(draw);
      const live = engine.live;
      const now = engine.now();
      const dpr = window.devicePixelRatio || 1;
      const W = el.clientWidth;
      const H = el.clientHeight;
      if (el.width !== Math.round(W * dpr) || el.height !== Math.round(H * dpr)) {
        el.width = Math.round(W * dpr);
        el.height = Math.round(H * dpr);
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const C = palette;

      let tMin = Infinity;
      let tMax = -Infinity;
      for (const s of live.targets) {
        for (const m of s.glide ? s.pts.map((p) => p.m) : [s.m]) {
          tMin = Math.min(tMin, m);
          tMax = Math.max(tMax, m);
        }
      }
      const lo = Math.floor(Math.min(low, tMin)) - 2;
      const hi = Math.ceil(Math.max(high, tMax)) + 2;
      const rows = hi - lo + 1;
      const rowH = H / rows;
      const y = (m: number) => H - (m - lo + 0.5) * rowH;
      const nowX = KEYS + (W - KEYS) * 0.62;
      const pps = (nowX - KEYS) / 5;
      const x = (t: number) => nowX + (t - now) * pps;

      g.clearRect(0, 0, W, H);
      // Lanes: black-key rows a shade darker, a hairline at every C. With a
      // song's key, the notes outside its scale go dark instead, and each
      // tonic gets a thin amber line: home, wherever you are in the range.
      const k = key.current;
      for (let m = lo; m <= hi; m++) {
        const off = k ? !inScale(m, k) : isBlackKey(m);
        if (off) {
          g.globalAlpha = k ? 0.75 : 0.35;
          g.fillStyle = C.lane;
          g.fillRect(KEYS, y(m) - rowH / 2, W - KEYS, rowH);
          g.globalAlpha = 1;
        }
        if (k && (((m - k.tonic) % 12) + 12) % 12 === 0) {
          g.globalAlpha = 0.55;
          g.fillStyle = C.signal;
          g.fillRect(KEYS, y(m) - 0.5, W - KEYS, 1);
          g.globalAlpha = 1;
        } else if (!k && m % 12 === 0) {
          g.globalAlpha = 0.7;
          g.fillStyle = C.line;
          g.fillRect(KEYS, y(m) + rowH / 2 - 0.5, W - KEYS, 1);
          g.globalAlpha = 1;
        }
      }
      // Your range, faintly, behind everything.
      g.fillStyle = C.signal;
      g.globalAlpha = 0.04;
      g.fillRect(KEYS, y(high) - rowH / 2, W - KEYS, y(low) - y(high) + rowH);
      g.globalAlpha = 1;

      for (const s of live.targets) drawSegment(g, s, x, y, rowH, C, W);

      g.fillStyle = C.label;
      g.globalAlpha = 0.45;
      g.fillRect(nowX, 0, 1, H);
      g.globalAlpha = 1;

      // You.
      g.strokeStyle = C.signal;
      g.lineWidth = 3;
      g.lineJoin = "round";
      g.lineCap = "round";
      g.shadowColor = C.signal;
      g.shadowBlur = 8;
      g.beginPath();
      let prev: { t: number } | null = null;
      for (const h of live.history) {
        if (h.m === null || h.m < lo - 1 || h.m > hi + 1 || x(h.t) < KEYS) {
          prev = null;
          continue;
        }
        const px = x(h.t);
        const py = y(h.m);
        if (prev && h.t - prev.t < 0.1) g.lineTo(px, py);
        else g.moveTo(px, py);
        prev = h;
      }
      g.stroke();
      const last = live.history[live.history.length - 1];
      const singing = last && last.m !== null && now - last.t < 0.2 ? last.m : null;
      if (singing !== null) {
        g.fillStyle = C.signal;
        g.beginPath();
        g.arc(nowX, y(singing), 6, 0, Math.PI * 2);
        g.fill();
      }
      g.shadowBlur = 0;

      // The keyboard edge: coverage on every key, the one you're on outlined.
      const covMap = cov.current ?? {};
      const max = Math.max(4, ...Object.values(covMap));
      for (let m = lo; m <= hi; m++) {
        const top = y(m) - rowH / 2;
        const black = isBlackKey(m);
        const w = black ? KEYS - 16 : KEYS - 2;
        // Neutral in both themes: the muted text colour, faint for white
        // keys and stronger for the shorter black ones.
        g.fillStyle = C.label;
        g.globalAlpha = black ? 0.32 : 0.12;
        g.fillRect(0, top + 0.5, w, rowH - 1);
        g.globalAlpha = 1;
        const s = covMap[m] ?? 0;
        if (s > 0) {
          const f = Math.min(1, s / max);
          g.fillStyle = C.signal;
          g.globalAlpha = 0.3 + 0.7 * f;
          g.fillRect(0, top + 0.5, w * (0.3 + 0.7 * f), rowH - 1);
          g.globalAlpha = 1;
        }
        if (singing !== null && Math.round(singing) === m) {
          g.strokeStyle = C.fg;
          g.lineWidth = 1.5;
          g.strokeRect(0.75, top + 0.75, KEYS - 3.5, rowH - 1.5);
        }
        const tonic = k !== null && (((m - k.tonic) % 12) + 12) % 12 === 0;
        if (k && !inScale(m, k)) {
          // Out of the song's key: dim the key itself too.
          g.fillStyle = C.lane;
          g.globalAlpha = 0.7;
          g.fillRect(0, top + 0.5, w, rowH - 1);
          g.globalAlpha = 1;
        }
        if ((k ? tonic : m % 12 === 0) || m === low || m === high) {
          g.fillStyle = tonic ? C.signal : s > 0 ? C.fg : C.label;
          g.font = `${Math.min(10, Math.max(8, rowH * 0.7))}px ${MONO}`;
          g.textBaseline = "middle";
          g.textAlign = "right";
          g.fillText(noteName(m), KEYS - 6, y(m));
          g.textAlign = "left";
        }
      }

      if (note.current && cents.current) {
        if (singing === null) {
          note.current.textContent = "";
          cents.current.textContent = " ";
        } else {
          const n = Math.round(singing);
          const c = Math.round((singing - n) * 100);
          note.current.textContent = noteName(n);
          cents.current.textContent = `${c >= 0 ? "+" : ""}${c} cents`;
        }
      }
      if (banner.current) {
        const b = live.banner?.(now) ?? null;
        banner.current.hidden = !b;
        if (b) {
          banner.current.textContent = b.label;
          banner.current.dataset.sing = b.sing ? "true" : "false";
        }
      }
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      mo.disconnect();
    };
  }, [engine, low, high]);

  return (
    <div className={cn("bg-field relative overflow-hidden", className)}>
      <canvas
        ref={canvas}
        className="absolute inset-0 size-full"
        aria-label={t.roll}
      />
      <div
        ref={banner}
        hidden
        className="bg-card/90 text-foreground data-[sing=true]:bg-signal absolute top-4 left-1/2 -translate-x-1/2 rounded-full px-4 py-1.5 text-sm font-semibold tracking-wide shadow-sm backdrop-blur data-[sing=true]:text-black"
      />
      <div className="pointer-events-none absolute top-4 right-5 text-right">
        <div ref={note} className="font-display text-foreground min-h-14 text-6xl leading-none font-extrabold tabular-nums" />
        <div ref={cents} className="readout text-muted-foreground mt-1">
          {" "}
        </div>
      </div>
    </div>
  );
}

function drawSegment(
  g: CanvasRenderingContext2D,
  s: Segment,
  x: (t: number) => number,
  y: (m: number) => number,
  rowH: number,
  C: Palette,
  W: number,
) {
  const sing = s.kind === "sing";
  g.save();
  g.beginPath();
  g.rect(KEYS, 0, W - KEYS, 100_000);
  g.clip();
  if (s.glide) {
    const path = () => {
      g.beginPath();
      s.pts.forEach((p, i) => (i ? g.lineTo(x(p.t), y(p.m)) : g.moveTo(x(p.t), y(p.m))));
    };
    g.lineCap = "round";
    g.lineJoin = "round";
    g.strokeStyle = sing ? C.ok : C.label;
    g.globalAlpha = sing ? 0.28 : 0.16;
    g.lineWidth = Math.max(8, rowH * 0.9);
    path();
    g.stroke();
    g.globalAlpha = sing ? 0.9 : 0.35;
    g.lineWidth = 1.5;
    path();
    g.stroke();
  } else {
    const x0 = x(s.t0);
    const x1 = x(s.t1);
    if (x1 >= KEYS && x0 <= W) {
      const h = rowH * 0.84;
      const top = y(s.m) - h / 2;
      g.fillStyle = sing ? C.ok : C.label;
      g.globalAlpha = sing ? 0.28 : 0.16;
      g.beginPath();
      g.roundRect(x0, top, x1 - x0, h, Math.min(6, h / 2));
      g.fill();
      if (sing) {
        g.globalAlpha = 0.9;
        g.strokeStyle = C.ok;
        g.lineWidth = 1.5;
        g.stroke();
      }
    }
  }
  g.restore();
}

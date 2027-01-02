/**
 * The subtitle on screen, drawn over the player's picture by the same code
 * that burns it into an export. Put it next to the `<video>`, in the same
 * positioned parent.
 */

import { useEffect, useRef, type RefObject } from "react";

import type { SubtitleCue, SubtitleStyle } from "@/lib/dub-api";
import { cueAt, drawCue, type SubtitleLanguage } from "@/lib/subtitle-burn";

/** The height of the browser's own controls, which a low subtitle moves above while they show. Measured in Chrome 156. */
const CONTROLS_PX = 64;
/** How long browsers leave them up after the pointer stops. */
const CONTROLS_MS = 3000;

interface Props {
  videoRef: RefObject<HTMLVideoElement | null>;
  cues: SubtitleCue[];
  style: SubtitleStyle;
  language: SubtitleLanguage;
}

export function SubtitleOverlay({ videoRef, cues, style, language }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ cues, style, language });
  const refresh = useRef<() => void>(null);

  useEffect(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!video || !canvas || !ctx) return;
    let drawn = "";
    let placed = "";
    let frame = 0;
    let movedAt = -Infinity;
    let hide = 0;

    const update = () => {
      const { cues, style, language } = latest.current;
      const { videoWidth, videoHeight } = video;
      const cue = videoWidth ? cueAt(cues, video.currentTime) : null;
      const full = document.fullscreenElement === video;
      const box = full
        ? { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight }
        : { left: video.offsetLeft, top: video.offsetTop, width: video.clientWidth, height: video.clientHeight };
      // object-fit: contain
      const scale = videoWidth ? Math.min(box.width / videoWidth, box.height / videoHeight) : 0;
      const width = videoWidth * scale;
      const height = videoHeight * scale;
      const left = box.left + (box.width - width) / 2;
      const top = box.top + (box.height - height) / 2;
      const controls = video.controls && (video.paused || performance.now() - movedAt < CONTROLS_MS);
      // A subtitle already sits at least 5% above the picture's edge.
      const lift = controls && style.position === "bottom" ? Math.max(0, CONTROLS_PX - (box.height - height) / 2 - height * 0.05) : 0;

      const place = `${left} ${top} ${width} ${height} ${lift}`;
      if (place !== placed) {
        placed = place;
        Object.assign(canvas.style, {
          left: `${left}px`,
          top: `${top}px`,
          width: `${width}px`,
          height: `${height}px`,
          transform: `translateY(${-Math.min(lift, height / 2)}px)`,
        });
      }
      const wide = Math.round(width * devicePixelRatio);
      const high = Math.round(height * devicePixelRatio);
      const want = cue && wide && high ? JSON.stringify([wide, high, cue.text, style, language]) : "";
      if (want === drawn) return;
      drawn = want;
      if (canvas.width !== wide) canvas.width = wide;
      if (canvas.height !== high) canvas.height = high;
      ctx.clearRect(0, 0, wide, high);
      if (cue && want) drawCue(ctx, wide, high, cue.text, style, language);
    };
    refresh.current = update;

    const loop = () => {
      update();
      frame = video.paused ? 0 : requestAnimationFrame(loop);
    };
    const play = () => {
      cancelAnimationFrame(frame);
      loop();
    };
    const moved = () => {
      movedAt = performance.now();
      window.clearTimeout(hide);
      hide = window.setTimeout(update, CONTROLS_MS);
      update();
    };
    const left = () => {
      movedAt = -Infinity;
      update();
    };
    // The browser's full screen button shows the video alone. A popover opened
    // after it goes on top; where that isn't possible there is no subtitle.
    const fullscreen = () => {
      if (document.fullscreenElement === video && "showPopover" in canvas) {
        canvas.popover = "manual";
        canvas.showPopover();
      } else {
        canvas.popover = null;
      }
      update();
    };

    const events = ["loadedmetadata", "resize", "seeking", "seeked", "timeupdate", "pause", "emptied"] as const;
    for (const name of events) video.addEventListener(name, update);
    video.addEventListener("play", play);
    video.addEventListener("pointermove", moved);
    video.addEventListener("pointerdown", moved);
    video.addEventListener("pointerleave", left);
    document.addEventListener("fullscreenchange", fullscreen);
    // Zooming the page changes devicePixelRatio, and fires this.
    window.addEventListener("resize", update);
    const sizes = new ResizeObserver(update);
    sizes.observe(video);
    if (video.parentElement) sizes.observe(video.parentElement);
    fullscreen();
    play();
    return () => {
      refresh.current = null;
      cancelAnimationFrame(frame);
      window.clearTimeout(hide);
      for (const name of events) video.removeEventListener(name, update);
      video.removeEventListener("play", play);
      video.removeEventListener("pointermove", moved);
      video.removeEventListener("pointerdown", moved);
      video.removeEventListener("pointerleave", left);
      document.removeEventListener("fullscreenchange", fullscreen);
      window.removeEventListener("resize", update);
      sizes.disconnect();
    };
  }, [videoRef]);

  useEffect(() => {
    latest.current = { cues, style, language };
    refresh.current?.();
  });

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-auto m-0 max-w-none overflow-hidden border-0 bg-transparent p-0"
    />
  );
}

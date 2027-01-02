/**
 * The two rows a story with a picture has above its lanes: the video as a
 * strip of stills, and the markers.
 */

import { useEffect, useMemo, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { FindTempo } from "@/components/video-cues";
import { useText } from "@/i18n/app";
import { timelineText } from "@/i18n/en/app/timeline";
import { fmt } from "@/i18n/format";
import type { StoryMarker, StoryVideo } from "@/lib/api";
import { FilmIcon, FlagIcon, PlusIcon, Trash2Icon } from "@/lib/icons";
import { lruSet, lruTouch, stillTimes } from "@/lib/filmstrip";
import { cn } from "@/lib/utils";

export const FILMSTRIP_HEIGHT = 48;
export const MARKER_ROW_HEIGHT = 20;

/** Stills kept in memory. A screen shows about thirty. */
const KEEP = 400;

/** Which part of the scrolled timeline is on screen, in content pixels. */
function useVisibleSpan(scroller: React.RefObject<HTMLElement | null>, gutter: number): [number, number] {
  const [span, setSpan] = useState<[number, number]>([0, 0]);
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const read = (): void => setSpan([el.scrollLeft, el.scrollLeft + el.clientWidth - gutter]);
    read();
    el.addEventListener("scroll", read, { passive: true });
    const resized = new ResizeObserver(read);
    resized.observe(el);
    return () => {
      el.removeEventListener("scroll", read);
      resized.disconnect();
    };
  }, [scroller, gutter]);
  return span;
}

export function Filmstrip({
  video,
  pxPerSecond,
  gutter,
  scroller,
  readOnly,
  onRemove,
  ...scrub
}: {
  video: StoryVideo;
  pxPerSecond: number;
  gutter: number;
  scroller: React.RefObject<HTMLElement | null>;
  readOnly: boolean;
  onRemove: () => void;
  onPointerDown: (event: React.PointerEvent<HTMLDivElement>) => void;
  onPointerMove: (event: React.PointerEvent<HTMLDivElement>) => void;
  onPointerUp: (event: React.PointerEvent<HTMLDivElement>) => void;
}) {
  const t = useText(timelineText).video;
  const [from, to] = useVisibleSpan(scroller, gutter);
  const tile = Math.min(240, Math.max(20, Math.round((FILMSTRIP_HEIGHT * video.width) / video.height) || 85));
  const tiles = useMemo(
    () => stillTimes({ from, to, tile, pxPerSecond, durationS: video.duration_s }),
    [from, to, tile, pxPerSecond, video.duration_s],
  );

  /** Object URLs by time. Rebuilt with the component, which is keyed by video. */
  const stills = useRef(new Map<number, string>());
  const [, redraw] = useState(0);
  useEffect(() => {
    const held = stills.current;
    return () => {
      for (const url of held.values()) URL.revokeObjectURL(url);
      held.clear();
    };
  }, []);

  // Everything on screen, not just what is missing: that list shrinks with
  // each still, and the reader would start over every time.
  const shown = tiles.map((t) => t.at_s).join(",");
  useEffect(() => {
    const onScreen = shown ? shown.split(",").map(Number) : [];
    // What is on screen outlives what was scrolled past.
    lruTouch(stills.current, onScreen);
    const times = onScreen.filter((at) => !stills.current.has(at));
    if (times.length === 0) return;
    const stop = new AbortController();
    // A moment's rest first: a fling or a zoom passes dozens of spans that
    // nobody looks at.
    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          const { videoStills } = await import("@/lib/video-file");
          // Twice the height, for screens with two pixels to the pixel.
          for await (const still of videoStills(video.url, times, { height: FILMSTRIP_HEIGHT * 2 }, stop.signal)) {
            if (stop.signal.aborted) return;
            lruSet(stills.current, still.at_s, URL.createObjectURL(still.jpeg), KEEP, (url) => URL.revokeObjectURL(url));
            redraw((n) => n + 1);
          }
        } catch {
          // No stills: the strip stays plain and everything else still works.
        }
      })();
    }, 80);
    return () => {
      stop.abort();
      window.clearTimeout(timer);
    };
  }, [shown, video.url]);

  return (
    <div className="border-border/60 flex border-b" style={{ height: FILMSTRIP_HEIGHT }}>
      <div
        className="bg-card border-border group/film sticky left-0 z-20 flex shrink-0 items-center gap-1.5 border-r px-2"
        style={{ width: gutter }}
      >
        <FilmIcon className="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
        <span className="min-w-0 flex-1 truncate text-xs" title={video.name}>
          {video.name}
        </span>
        <Button
          variant="ghost"
          size="icon-sm"
          className="size-5 opacity-0 group-hover/film:opacity-100 focus-visible:opacity-100 no-hover:opacity-100"
          aria-label={t.removeVideo}
          disabled={readOnly}
          onClick={onRemove}
        >
          <Trash2Icon className="size-3" />
        </Button>
      </div>
      <div
        className="relative min-w-0 flex-1 cursor-ew-resize touch-none overflow-hidden select-none"
        {...scrub}
        onPointerCancel={scrub.onPointerUp}
      >
        <div
          className="bg-muted absolute inset-y-0 left-0 overflow-hidden rounded-r-sm"
          style={{ width: video.duration_s * pxPerSecond }}
          aria-hidden="true"
        >
          {tiles.map((t) => {
            const url = stills.current.get(t.at_s);
            return (
              url && (
                <img
                  key={t.left}
                  src={url}
                  alt=""
                  draggable={false}
                  className="pointer-events-none absolute top-0 h-full max-w-none object-cover"
                  style={{ left: t.left, width: tile }}
                />
              )
            );
          })}
        </div>
      </div>
    </div>
  );
}

/** Past this a press on a marker is a drag. */
const DRAG_PX = 3;

export function MarkerRow({
  markers,
  fps,
  durationS,
  pxPerSecond,
  gutter,
  readOnly,
  snap,
  onSeek,
  onAdd,
  onMove,
  onRename,
  onRemove,
  onTempo,
  naming,
  onNaming,
}: {
  markers: StoryMarker[];
  /** The video's frame rate, when there is one. */
  fps: number | null;
  durationS: number;
  pxPerSecond: number;
  gutter: number;
  readOnly: boolean;
  /** Line a dragged marker up with whatever is near. */
  snap: (at: number, markerId: string) => number;
  onSeek: (at: number) => void;
  /** Null adds one at the playhead. */
  onAdd: (at: number | null) => void;
  onMove: (id: string, at: number) => void;
  onRename: (id: string, name: string) => void;
  onRemove: (id: string) => void;
  /** Write music at this tempo. Without it none is offered. */
  onTempo?: (bpm: number, start_s: number) => void;
  /** The marker whose name is being typed. */
  naming: string | null;
  onNaming: (id: string | null) => void;
}) {
  const [beat, setBeat] = useState<{ bpm: number; start_s: number } | null>(null);
  const t = useText(timelineText).markers;
  const drag = useRef<{ id: string; pointerId: number; x: number; from: number; at: number; moved: boolean } | null>(null);
  const [dragging, setDragging] = useState<{ id: string; at: number } | null>(null);

  const finish = (e: React.PointerEvent, marker: StoryMarker): void => {
    const held = drag.current;
    if (!held || held.pointerId !== e.pointerId) return;
    drag.current = null;
    setDragging(null);
    if (e.type === "pointercancel") return;
    if (!held.moved) onSeek(marker.at_s);
    else if (held.at !== marker.at_s) onMove(marker.id, held.at);
  };

  return (
    <div className="border-border/60 flex border-b" style={{ height: MARKER_ROW_HEIGHT }}>
      <div
        className="bg-card border-border sticky left-0 z-20 flex shrink-0 items-center gap-1.5 border-r px-2"
        style={{ width: gutter }}
      >
        <FlagIcon className="text-muted-foreground size-3.5 shrink-0" aria-hidden="true" />
        <span className="text-muted-foreground min-w-0 flex-1 truncate text-[11px]">{t.title}</span>
        {onTempo && markers.length > 0 && (
          <FindTempo markers={markers} fps={fps} onPreview={setBeat} onUse={onTempo} />
        )}
        <Button
          variant="ghost"
          size="icon-sm"
          // Its touch area stops short of Find a tempo's.
          className="size-4 pointer-coarse:after:-left-0.5!"
          aria-label={t.add}
          disabled={readOnly}
          onClick={() => onAdd(null)}
        >
          <PlusIcon className="size-3" />
        </Button>
      </div>
      <div
        className="relative min-w-0 flex-1"
        onDoubleClick={(e) => {
          if (readOnly || e.target !== e.currentTarget) return;
          onAdd(Math.max(0, (e.clientX - e.currentTarget.getBoundingClientRect().left) / pxPerSecond));
        }}
      >
        {beat && (
          <div
            className="text-primary/60 pointer-events-none absolute inset-y-0"
            style={{
              left: beat.start_s * pxPerSecond,
              width: Math.max(0, durationS - beat.start_s) * pxPerSecond,
              backgroundImage: "linear-gradient(to right, currentColor 1px, transparent 1px)",
              backgroundSize: `${(60 / beat.bpm) * pxPerSecond}px 100%`,
            }}
            aria-hidden="true"
          />
        )}
        {markers.map((marker) => {
          const at = dragging?.id === marker.id ? dragging.at : marker.at_s;
          return (
            <div
              key={marker.id}
              className="group/marker absolute inset-y-0 flex items-center"
              style={{ left: at * pxPerSecond }}
            >
              <span className="bg-foreground/60 h-full w-px shrink-0" aria-hidden="true" />
              {naming === marker.id ? (
                <input
                  autoFocus
                  aria-label={t.name}
                  defaultValue={marker.name}
                  maxLength={80}
                  className="bg-background border-input h-4 w-28 rounded-r border px-1 text-[11px] outline-none"
                  onFocus={(e) => e.currentTarget.select()}
                  onBlur={(e) => {
                    onNaming(null);
                    const name = e.currentTarget.value.trim();
                    if (name && name !== marker.name) onRename(marker.id, name);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") e.currentTarget.blur();
                    if (e.key === "Escape") {
                      e.currentTarget.value = marker.name;
                      e.currentTarget.blur();
                    }
                  }}
                />
              ) : (
                <button
                  type="button"
                  title={marker.name}
                  className={cn(
                    "bg-secondary text-secondary-foreground hover:bg-accent focus-visible:ring-ring/50 h-4 max-w-32 touch-none truncate rounded-r px-1 text-[11px] leading-4 outline-none select-none focus-visible:ring-2",
                    !readOnly && "cursor-grab active:cursor-grabbing",
                  )}
                  onPointerDown={(e) => {
                    if (e.button !== 0) return;
                    e.stopPropagation();
                    try {
                      e.currentTarget.setPointerCapture(e.pointerId);
                    } catch {
                      /* already released */
                    }
                    drag.current = { id: marker.id, pointerId: e.pointerId, x: e.clientX, from: marker.at_s, at: marker.at_s, moved: false };
                  }}
                  onPointerMove={(e) => {
                    const held = drag.current;
                    if (!held || held.pointerId !== e.pointerId || readOnly) return;
                    if (!held.moved && Math.abs(e.clientX - held.x) < DRAG_PX) return;
                    held.moved = true;
                    const raw = Math.max(0, held.from + (e.clientX - held.x) / pxPerSecond);
                    held.at = e.altKey ? Math.round(raw * 1000) / 1000 : snap(raw, marker.id);
                    setDragging({ id: marker.id, at: held.at });
                  }}
                  onPointerUp={(e) => finish(e, marker)}
                  onPointerCancel={(e) => finish(e, marker)}
                  onDoubleClick={() => !readOnly && onNaming(marker.id)}
                  onKeyDown={(e) => {
                    if (readOnly) return;
                    if (e.key === "Enter" || e.key === "F2") {
                      e.preventDefault();
                      onNaming(marker.id);
                    }
                    if (e.key === "Delete" || e.key === "Backspace") {
                      e.preventDefault();
                      // The timeline deletes the selected clip on this key.
                      e.stopPropagation();
                      e.nativeEvent.stopImmediatePropagation();
                      onRemove(marker.id);
                    }
                  }}
                >
                  {marker.name}
                </button>
              )}
              {!readOnly && naming !== marker.id && (
                <button
                  type="button"
                  aria-label={fmt(t.deleteNamed, { name: marker.name })}
                  title={t.delete}
                  className="text-muted-foreground hover:text-foreground hidden h-4 items-center px-0.5 group-hover/marker:flex no-hover:flex"
                  onClick={() => onRemove(marker.id)}
                >
                  <Trash2Icon className="size-3" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

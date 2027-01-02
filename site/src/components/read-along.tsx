/**
 * A scene from a book, read by a narrator and a voice for each character, laid
 * out the way audiobook pages show a sample (ElevenLabs' /audiobooks puts a
 * cover panel beside a page of text with a player pill on it): the book and
 * its cast on a dusk panel, the page beside it. While it plays, the line being
 * read is in full ink with a beak-yellow underline, the lines still to come
 * are muted, and the cast list marks who has the line. Click any line to jump
 * to it.
 *
 * It claims playback through `player-store` like `SamplePlay`, so starting it
 * pauses every other player on the page and the other way round. The file is
 * not fetched until the first press.
 *
 * "Open the reader" hands the scene to the app's full-screen reader
 * (`carol-reader.tsx`) at the same moment, and closing the reader hands the
 * position back here, paused.
 */

import { Maximize2Icon, PauseIcon, PlayIcon } from "@/lib/icons";
import { useEffect, useId, useRef, useState } from "react";

import { EXAMPLES } from "@/content/examples";
import { assetUrl } from "@/lib/asset-url";
import { useListenPlayer } from "@/lib/listen-player-store";
import { usePlayerStore } from "@/lib/player-store";
import { scrollBehavior } from "@/lib/scroll-behavior";
import { cn } from "@/lib/utils";

import {
  CAROL_CUES,
  CAROL_DURATION,
  CAROL_VOICES,
  type Speaker,
} from "../landers/read-along-carol";
import { CAROL_BOOK_ID, CarolReader, openCarolReader } from "./carol-reader";

const EXAMPLE = EXAMPLES["audiobook-carol"];
const SPEAKERS = Object.keys(CAROL_VOICES) as Speaker[];
const PARAGRAPHS = Array.from(new Set(CAROL_CUES.map((c) => c.p))).map((p) =>
  CAROL_CUES.map((c, i) => ({ ...c, i })).filter((c) => c.p === p),
);
const DURATION = CAROL_DURATION;

function activeCue(t: number): number {
  for (let i = CAROL_CUES.length - 1; i >= 0; i--)
    if (t >= CAROL_CUES[i].start - 0.05) return i;
  return -1;
}

function clock(t: number): string {
  const s = Math.max(0, Math.floor(t));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function ReadAlong({
  className,
  id,
}: {
  className?: string;
  id?: string;
}) {
  const storeId = `read-along-${useId()}`;
  const audio = useRef<HTMLAudioElement | null>(null);
  const page = useRef<HTMLDivElement | null>(null);
  const frame = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [failed, setFailed] = useState(false);
  const playingId = usePlayerStore((s) => s.playingId);

  useEffect(() => {
    if (playingId !== storeId && audio.current && !audio.current.paused)
      audio.current.pause();
  }, [playingId, storeId]);

  useEffect(() => {
    return () => {
      cancelAnimationFrame(frame.current);
      audio.current?.pause();
      usePlayerStore.getState().stop(storeId);
    };
  }, [storeId]);

  // The reader closing: pick the scene up where it left off, paused.
  useEffect(() => {
    let last = 0;
    return useListenPlayer.subscribe((s, prev) => {
      if (s.manifest?.book.id === CAROL_BOOK_ID) last = s.position;
      if (prev.manifest?.book.id === CAROL_BOOK_ID && !s.manifest) {
        const el = element();
        el.currentTime = last;
        setTime(last);
      }
    });
    // element() only creates the audio once; this subscribes for the page's life.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tick = () => {
    const el = audio.current;
    if (!el) return;
    setTime(el.currentTime);
    if (!el.paused) frame.current = requestAnimationFrame(tick);
  };

  const element = () => {
    let el = audio.current;
    if (el) return el;
    el = new Audio(assetUrl(EXAMPLE.file));
    el.preload = "auto";
    el.addEventListener("play", () => {
      setPlaying(true);
      frame.current = requestAnimationFrame(tick);
    });
    el.addEventListener("pause", () => {
      setPlaying(false);
      cancelAnimationFrame(frame.current);
    });
    el.addEventListener("ended", () => {
      setPlaying(false);
      setTime(0);
      if (page.current) page.current.scrollTop = 0;
      usePlayerStore.getState().stop(storeId);
    });
    el.addEventListener("error", () => setFailed(true));
    audio.current = el;
    return el;
  };

  const start = (el: HTMLAudioElement) => {
    usePlayerStore.getState().play(storeId);
    void el.play().catch(() => setFailed(true));
  };

  const toggle = () => {
    const el = element();
    if (el.paused) start(el);
    else {
      el.pause();
      usePlayerStore.getState().stop(storeId);
    }
  };

  const seek = (t: number) => {
    const el = element();
    el.currentTime = t;
    setTime(t);
    if (el.paused) start(el);
  };

  const openReader = () => {
    audio.current?.pause();
    usePlayerStore.getState().stop(storeId);
    openCarolReader(time > 0 && time < DURATION ? time : 0);
  };

  const started = playing || time > 0;
  const current = started ? activeCue(time) : -1;
  const speaking =
    current >= 0 && time <= CAROL_CUES[current].end + 0.15
      ? CAROL_CUES[current].who
      : null;

  // Keep the line being read in view inside the page panel, without moving
  // the window: scroll the panel itself, never `scrollIntoView`.
  useEffect(() => {
    const box = page.current;
    if (!box || current < 0) return;
    const line = box.querySelector<HTMLElement>(`[data-cue="${current}"]`);
    if (!line) return;
    box.scrollTo({
      top: Math.max(0, line.offsetTop - box.clientHeight / 3),
      behavior: scrollBehavior(),
    });
  }, [current]);

  return (
    <figure id={id} className={cn("scroll-mt-20", className)}>
      <div className="grid gap-2 lg:grid-cols-2">
        {/* ---------------------------------------------------- the book */}
        <div className="flex min-h-[22rem] bg-[#0e0e0d] ring-1 ring-white/10 ring-inset flex-col justify-between rounded-md p-6 text-[#f1ece0] sm:p-8 lg:h-[30rem]">
          <p className="label-caps flex items-center gap-2 text-[#a9a797]">
            <span
              aria-hidden="true"
              className="bg-signal size-2 rounded-full"
            />
            Sample · three voices
          </p>

          <div className="py-8">
            <p className="font-display text-6xl leading-[0.88] font-extrabold uppercase sm:text-7xl">
              A Christmas
              <br />
              Carol
            </p>
            <div aria-hidden="true" className="bg-signal mt-5 h-0.5 w-12" />
            <p className="readout mt-4 text-sm text-[#a9a797]">
              Charles Dickens · Stave I
            </p>
          </div>

          <ul aria-label="Cast" className="space-y-2.5">
            {SPEAKERS.map((s) => (
              <li
                key={s}
                className={cn(
                  "flex items-center gap-3 text-sm transition-colors",
                  speaking === s ? "text-[#f1ece0]" : "text-[#a9a797]",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "size-2 rounded-full transition-colors",
                    speaking === s ? "bg-signal" : "bg-[#4a4a44]",
                  )}
                />
                <span className="font-medium">{CAROL_VOICES[s]}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* ---------------------------------------------------- the page */}
        <div className="bg-card border-border relative h-[30rem] overflow-hidden rounded-md border">
          <button
            type="button"
            onClick={openReader}
            className="bg-background/90 border-border text-muted-foreground hover:text-foreground focus-visible:ring-ring absolute top-3 right-3 z-10 flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium backdrop-blur transition-colors focus-visible:ring-2 focus-visible:outline-none"
          >
            <Maximize2Icon className="size-3.5" aria-hidden="true" />
            Open the reader
          </button>
          <div
            ref={page}
            className="relative h-full overflow-y-auto px-6 pt-8 pb-28 sm:px-10"
          >
            <p className="label-caps text-muted-foreground">Stave I</p>
            <p className="mt-1 text-2xl font-semibold tracking-tight">
              Marley’s Ghost
            </p>
            <blockquote className="mt-6 space-y-4 text-[0.95rem] leading-relaxed">
              {PARAGRAPHS.map((para) => (
                <p key={para[0].p}>
                  {para.map((c, k) => {
                    const state = !started
                      ? "idle"
                      : c.i === current
                        ? "now"
                        : c.i < current
                          ? "past"
                          : "next";
                    return (
                      <span key={c.i}>
                        {k > 0 ? " " : null}
                        <span
                          // A span, not a <button>: buttons wrap as one box, and a
                          // line of the book has to flow with the text around it.
                          role="button"
                          tabIndex={0}
                          data-cue={c.i}
                          onClick={() => seek(c.start)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              seek(c.start);
                            }
                          }}
                          className={cn(
                            "cursor-pointer rounded-xs underline-offset-4 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2",
                            state === "now" &&
                              "text-foreground decoration-signal underline decoration-2",
                            (state === "past" || state === "idle") &&
                              "text-foreground",
                            state === "next" &&
                              "text-muted-foreground hover:text-foreground",
                          )}
                        >
                          {c.text}
                        </span>
                      </span>
                    );
                  })}
                </p>
              ))}
            </blockquote>
          </div>

          {/* The player pill, floating on the foot of the page. */}
          <div
            aria-hidden="true"
            className="from-card pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t to-transparent"
          />
          <div className="absolute inset-x-0 bottom-5 flex justify-center px-4">
            <div className="bg-background border-border flex w-full max-w-sm items-center gap-3 rounded-full border py-1.5 pr-4 pl-1.5">
              <button
                type="button"
                onClick={toggle}
                aria-label={`${playing ? "Pause" : "Play"}: ${EXAMPLE.title}`}
                aria-pressed={playing}
                className="bg-foreground text-background focus-visible:ring-ring flex size-9 shrink-0 items-center justify-center rounded-full transition-opacity hover:opacity-85 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
              >
                {playing ? (
                  <PauseIcon className="size-4" aria-hidden="true" />
                ) : (
                  <PlayIcon
                    className="size-4 translate-x-px"
                    aria-hidden="true"
                  />
                )}
              </button>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium">
                  {failed
                    ? "Could not load the recording"
                    : speaking
                      ? CAROL_VOICES[speaking]
                      : "Play the scene"}
                </p>
                <div
                  className="bg-border relative mt-1.5 h-0.5 rounded-full"
                  aria-hidden="true"
                >
                  <div
                    className="bg-signal absolute inset-y-0 left-0 rounded-full"
                    style={{ width: `${(time / DURATION) * 100}%` }}
                  />
                </div>
              </div>
              <span className="readout text-muted-foreground text-xs tabular-nums">
                {clock(time)} / {clock(DURATION)}
              </span>
            </div>
          </div>
        </div>
      </div>
      <CarolReader />
      <figcaption className="text-muted-foreground mt-3 text-xs leading-relaxed">
        AI voices (VoxCPM2) and sound (Stable Audio), made in Mirli.
      </figcaption>
    </figure>
  );
}

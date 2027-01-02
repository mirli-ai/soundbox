import { webEvents } from "@/lib/web-events";
/**
 * The app's bottom player, laid out like a music app's: the sound on the
 * left, transport and a timeline in the middle, close on the right. It sits
 * on the shell's ground under the floating panels (see `App.tsx`).
 *
 * It drives a plain `<audio>` element rather than a WaveSurfer instance. The
 * dock is one thin line, not a waveform, and owning the element directly is
 * what makes scrubbing seamless: the drag writes `currentTime` on every
 * pointer move while playback carries on, and the bar is redrawn each frame
 * from the element, not from the 4 Hz `timeupdate`.
 *
 * Opened by a Library row's title or tile (`sound-card.tsx`). The shared
 * `playingId` keeps it and any inline waveform from both being audible:
 * claiming playback here pauses them, and another player claiming it pauses
 * this one.
 */

import { useSidebar } from "@/components/ui/sidebar";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  DownloadIcon,
  ExpandIcon,
  ListEndIcon,
  Maximize2Icon,
  MoreHorizontalIcon,
  PauseIcon,
  PlayIcon,
  Repeat1Icon,
  SkipBackIcon,
  SkipForwardIcon,
  StarIcon,
  XIcon,
} from "@/lib/icons";
import { Link } from "react-router-dom";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { SoundTileArt } from "@/components/sound-card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { downloadSound, formatDuration } from "@/lib/format";
import { useDock } from "@/lib/dock";
import { useSettings, useSound, useUpdateSound } from "@/lib/queries";
import type { Sound } from "@/lib/api";
import { usePlayerStore } from "@/lib/player-store";
import { usePlaybackPrefs } from "@/lib/playback-prefs";
import { applySink, useOutputStore } from "@/lib/audio-output";
import { useGaplessLoop } from "@/lib/gapless-loop";
import { cn } from "@/lib/utils";
import { getText, useText } from "@/i18n/app";
import { fmt } from "@/i18n/format";
import { shellText } from "@/i18n/en/app/shell";

/** m:ss for the dock's clock, which needs a steady width while it counts. */
function clock(s: number): string {
  if (!Number.isFinite(s) || s < 0) s = 0;
  const m = Math.floor(s / 60);
  return `${m}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
}

export function NowPlayingBar() {
  const text = useText(shellText).player;
  const { state: sidebarState } = useSidebar();
  const sound = usePlayerStore((s) => s.sound);
  const setSound = usePlayerStore((s) => s.setSound);
  const queue = usePlayerStore((s) => s.queue);
  const playingId = usePlayerStore((s) => s.playingId);
  const claim = usePlayerStore((s) => s.play);
  const release = usePlayerStore((s) => s.stop);
  const sinkId = useOutputStore((s) => s.sinkId);
  const setPosition = usePlayerStore((s) => s.setPosition);
  const seekRequest = usePlayerStore((s) => s.seekRequest);
  const { autoplay, repeat, setAutoplay, setRepeat } = usePlaybackPrefs();

  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const dragging = useRef(false);
  const [showRemaining, setShowRemaining] = useState(false);

  const index = sound ? queue.findIndex((s) => s.id === sound.id) : -1;
  const prev = index > 0 ? queue[index - 1] : null;
  const next = index >= 0 && index < queue.length - 1 ? queue[index + 1] : null;

  const open = useCallback(
    (s: typeof sound) => {
      if (!s) return;
      claim(s.id);
      setSound(s);
    },
    [claim, setSound],
  );

  // The player holds the sound as it was when it was opened; its loop may have
  // been set or cleared since.
  const { data: saved } = useSound(sound && !sound.preview ? sound.id : null);
  const gapless = useGaplessLoop(audioRef, saved ?? sound, repeat, sinkId);
  const now = (a: HTMLAudioElement) => gapless.current?.position() ?? a.currentTime;
  const seekTo = (a: HTMLAudioElement, t: number) => {
    a.currentTime = t;
    gapless.current?.seek(t);
  };

  // A new sound: load it and start. The element is kept across sounds.
  useEffect(() => {
    const a = audioRef.current;
    if (!a || !sound) return;
    setTime(0);
    setDuration(sound.duration_s || 0);
    a.src = sound.file;
    claim(sound.id);
    void applySink(a, sinkId).then(() => a.play().catch(() => setPlaying(false)));
    // sinkId is applied by its own effect below; it must not reload the sound.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sound?.id]);

  useEffect(() => {
    const a = audioRef.current;
    if (a) void applySink(a, sinkId);
  }, [sinkId]);

  // A row's waveform asked to play from a point: jump there and play. Runs
  // after the load effect above, so a new sound is already on the element;
  // before its metadata arrives, the jump waits for it.
  useEffect(() => {
    const a = audioRef.current;
    if (!a || !sound || !seekRequest || seekRequest.id !== sound.id) return;
    const go = () => {
      seekTo(a, seekRequest.t);
      setTime(seekRequest.t);
      setPosition(seekRequest.t);
      claim(sound.id);
      void a.play().catch(() => setPlaying(false));
    };
    if (a.readyState >= 1) go();
    else a.addEventListener("loadedmetadata", go, { once: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a new request is the trigger
  }, [seekRequest]);

  // Another player took over: pause, keep the position.
  useEffect(() => {
    if (sound && playingId !== sound.id) audioRef.current?.pause();
  }, [playingId, sound]);

  // Redraw the clock and bar every frame while playing, so the bar moves
  // smoothly instead of in timeupdate's quarter-second steps.
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    const tick = () => {
      const a = audioRef.current;
      if (a && !dragging.current) {
        const t = now(a);
        setTime(t);
        setPosition(t);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const toggle = () => {
    const a = audioRef.current;
    if (!a || !sound) return;
    if (a.paused) {
      claim(sound.id);
      void a.play().catch(() => setPlaying(false));
    } else a.pause();
  };

  /* ------------------------------------------------------------ scrubbing */
  const seekFromPointer = (el: HTMLElement, clientX: number) => {
    const a = audioRef.current;
    if (!el || !a || !duration) return;
    const r = el.getBoundingClientRect();
    const t = Math.min(1, Math.max(0, (clientX - r.left) / r.width)) * duration;
    setTime(t);
    // Written live: playback carries on from wherever the pointer is.
    seekTo(a, t);
    setPosition(t);
  };

  /** The time under the pointer, shown above the bar. Written straight to
   *  the DOM of whichever scrubber the pointer is over: it changes on every
   *  pointer event and nothing else here reads it. */
  const showHover = (el: HTMLElement, clientX: number) => {
    const tip = el.querySelector<HTMLElement>("[data-scrub-tip]");
    const ghost = el.querySelector<HTMLElement>("[data-scrub-ghost]");
    if (!tip || !duration) return;
    const r = el.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
    tip.textContent = clock(ratio * duration);
    tip.style.left = `${ratio * 100}%`;
    tip.style.opacity = "1";
    if (ghost) ghost.style.width = `${ratio * 100}%`;
  };
  const hideHover = (el: HTMLElement) => {
    const tip = el.querySelector<HTMLElement>("[data-scrub-tip]");
    const ghost = el.querySelector<HTMLElement>("[data-scrub-ghost]");
    if (tip) tip.style.opacity = "0";
    if (ghost) ghost.style.width = "0";
  };

  if (!sound) return null;
  const pct = duration ? Math.min(100, (time / duration) * 100) : 0;
  const scrubber = (cls: string) => (
    <div
      role="slider"
      tabIndex={0}
      aria-label={text.position}
      aria-valuemin={0}
      aria-valuemax={Math.round(duration)}
      aria-valuenow={Math.round(time)}
      aria-valuetext={fmt(text.timeOf, { time: clock(time), total: clock(duration) })}
      className={cn("group/scrub focus-visible:ring-ring/50 flex cursor-pointer touch-none items-center rounded outline-none focus-visible:ring-2", cls)}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        dragging.current = true;
        seekFromPointer(e.currentTarget, e.clientX);
      }}
      onPointerMove={(e) => {
        if (dragging.current) seekFromPointer(e.currentTarget, e.clientX);
        if (e.pointerType !== "touch" || dragging.current) showHover(e.currentTarget, e.clientX);
      }}
      onPointerLeave={(e) => hideHover(e.currentTarget)}
      onPointerUp={(e) => {
        dragging.current = false;
        e.currentTarget.releasePointerCapture(e.pointerId);
        if (e.pointerType === "touch") hideHover(e.currentTarget);
      }}
      onPointerCancel={(e) => {
        dragging.current = false;
        hideHover(e.currentTarget);
      }}
      onKeyDown={(e) => {
        const a = audioRef.current;
        if (!a) return;
        const step = e.shiftKey ? 15 : 5;
        if (e.key === "ArrowRight") seekTo(a, Math.min(duration, now(a) + step));
        else if (e.key === "ArrowLeft") seekTo(a, Math.max(0, now(a) - step));
        else if (e.key === "Home") seekTo(a, 0);
        else if (e.key === "End") seekTo(a, Math.max(0, duration - 0.05));
        else return;
        e.preventDefault();
        setTime(now(a));
      }}
    >
      <span className="bg-border relative h-1 w-full overflow-hidden rounded-full transition-[height] duration-(--duration-fast) group-hover/scrub:h-1.5">
        {/* Where a click would land: the track lit up to the pointer. */}
        <span data-scrub-ghost aria-hidden="true" className="bg-foreground/25 absolute inset-y-0 left-0 w-0" />
        <span className="bg-foreground absolute inset-y-0 left-0" style={{ width: `${pct}%` }} />
      </span>
      <span
        data-scrub-tip
        aria-hidden="true"
        className="readout bg-popover text-popover-foreground ring-border pointer-events-none absolute bottom-full mb-1.5 -translate-x-1/2 rounded-sm px-1.5 py-0.5 text-[11px] whitespace-nowrap tabular-nums opacity-0 shadow-sm ring-1 transition-opacity duration-(--duration-fast)"
      />
      {/* The playhead: the beak, the one yellow on screen. */}
      <span
        aria-hidden="true"
        className={cn(
          "bg-signal absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full transition-transform",
          "scale-75 group-hover/scrub:scale-100",
        )}
        style={{ left: `${pct}%` }}
      />
    </div>
  );

  return (
    <div
      role="region"
      aria-label={text.nowPlaying}
      className={cn(
        "bg-sidebar expanded:bg-transparent fixed right-0 left-(--rail-w,0px) bottom-(--tabbar-h,0px) z-40 grid h-(--dock-h,80px) grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 expanded:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,1fr)] expanded:pr-2",
        // Its edges line up with the panels above: left with the first
        // panel (just past the sidebar), right with their 8px margin.
        sidebarState === "collapsed" ? "expanded:pl-[calc(var(--sidebar-width-icon)+1rem)]" : "expanded:pl-(--sidebar-width)",
      )}
    >
      <audio
        ref={audioRef}
        preload="auto"
        // Repeat: the element loops on its own, so "ended" never fires.
        loop={repeat}
        onPlay={() => { setPlaying(true); if (sound) webEvents.play?.(sound); }}
        onPause={() => { setPlaying(false); if (sound.preview) release(sound.id); }}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || sound.duration_s || 0)}
        onEnded={() => {
          setPlaying(false);
          release(sound.id);
          // A sound plays once and stops, unless Autoplay is on.
          if (autoplay && next) open(next);
        }}
      />

      {/* Narrow windows have no room for the centre column; the timeline runs
          along the dock's top edge instead, with a taller hit area than it
          looks. */}
      {scrubber("absolute inset-x-0 -top-2 h-4 expanded:hidden")}

      {/* The sound */}
      <div className="flex min-w-0 items-center gap-3">
        <span
          aria-hidden="true"
          className="bg-muted text-foreground/55 ring-border flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-sm ring-1 ring-inset"
        >
          <SoundTileArt sound={sound} />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{sound.name}</p>
          <p className="readout text-muted-foreground truncate">
            {sound.seed != null ? `${fmt(text.number, { seed: sound.seed })} · ` : ""}
            {formatDuration(duration)}
          </p>
        </div>
        {!sound.preview && <PlayerMenu sound={sound} />}
      </div>

      {/* Transport and timeline */}
      <div className="flex min-w-0 flex-col items-center gap-1.5 max-expanded:order-last max-expanded:hidden">
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={text.autoplay}
            aria-pressed={autoplay}
            title={autoplay ? text.autoplayOn : text.autoplayOff}
            className={cn(autoplay ? "text-foreground bg-accent" : "text-muted-foreground")}
            onClick={() => setAutoplay(!autoplay)}
          >
            <ListEndIcon />
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label={text.previous} disabled={!prev} onClick={() => open(prev)}>
            <SkipBackIcon />
          </Button>
          <Button
            size="icon"
            className="relative rounded-full"
            aria-label={playing ? text.pause : text.play}
            onClick={toggle}
          >
            {playing ? <PauseIcon /> : <PlayIcon />}
            {playing && (
              <span aria-hidden="true" className="bg-signal ring-sidebar absolute -top-0.5 -right-0.5 size-2 rounded-full ring-2" />
            )}
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label={text.next} disabled={!next} onClick={() => open(next)}>
            <SkipForwardIcon />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={text.repeat}
            aria-pressed={repeat}
            title={repeat ? text.repeatOn : text.repeatOff}
            className={cn(repeat ? "text-foreground bg-accent" : "text-muted-foreground")}
            onClick={() => setRepeat(!repeat)}
          >
            <Repeat1Icon />
          </Button>
        </div>
        <div className="flex w-full items-center gap-2">
          <span className="readout text-muted-foreground w-10 text-right tabular-nums">{clock(time)}</span>
          {scrubber("relative h-4 flex-1")}
          {/* Total, or what is left: a click switches between them. */}
          <button
            type="button"
            onClick={() => setShowRemaining((v) => !v)}
            aria-label={showRemaining ? text.showTotal : text.showRemaining}
            title={showRemaining ? text.remaining : text.total}
            className="readout text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 min-w-10 rounded text-left whitespace-nowrap tabular-nums outline-none focus-visible:ring-2"
          >
            {showRemaining ? `-${clock(Math.max(0, duration - time))}` : clock(duration)}
          </button>
        </div>
      </div>

      {/* Close; on narrow windows the play button lives here instead. */}
      <div className="flex items-center justify-end gap-1">
        <Button size="icon-sm" className="rounded-full expanded:hidden" aria-label={playing ? text.pause : text.play} onClick={toggle}>
          {playing ? <PauseIcon /> : <PlayIcon />}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={text.close}
          onClick={() => {
            audioRef.current?.pause();
            release(sound.id);
            setSound(null);
          }}
        >
          <XIcon />
        </Button>
      </div>
    </div>
  );
}

/**
 * The playing sound's menu, beside its title in the player: what you most
 * often want to do with what you are hearing, without finding its row.
 */
function PlayerMenu({ sound }: { sound: Sound }) {
  const text = useText(shellText).player;
  const openDock = useDock((s) => s.open);
  const openDetails = (s: Sound) => openDock({ kind: "sound", id: s.id }, { seed: s });
  const setSound = usePlayerStore((s) => s.setSound);
  const update = useUpdateSound();
  const { data: settings } = useSettings();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={fmt(text.moreActions, { name: sound.name })}>
          <MoreHorizontalIcon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" side="top" className="w-48">
        <DropdownMenuItem onClick={() => openDetails(sound)}>
          <Maximize2Icon />
          {text.details}
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to={`/sounds/${sound.id}`}>
            <ExpandIcon />
            {text.openPage}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() =>
            update.mutate(
              { id: sound.id, patch: { favorite: !sound.favorite } },
              { onSuccess: () => setSound({ ...sound, favorite: !sound.favorite }) },
            )
          }
        >
          <StarIcon className={sound.favorite ? "fill-current" : ""} />
          {sound.favorite ? text.unfavourite : text.favourite}
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => {
            downloadSound(sound.file, sound.name, settings?.output_format).catch((e: unknown) =>
              toast.error(getText(shellText).player.downloadFailed, {
                description: e instanceof Error ? e.message : undefined,
              }),
            );
          }}
        >
          <DownloadIcon />
          {text.download}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

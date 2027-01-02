/**
 * A split sound's stems as a small desk: one row each with volume, mute and
 * solo, one transport over all of them, and the balance saved as a new sound.
 *
 * Deliberately not an arrangement: stems share the source clip's length and
 * all start at 0, so there is nothing to place. That is the studio's job, and
 * "Open stems in Studio" takes these levels along.
 *
 * The levels are the caller's state, because the studio button that needs them
 * sits outside this component. Key it by the stems, so a new split starts
 * with a new player.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

import { getText, useText } from "@/i18n/app";
import { exportText } from "@/i18n/en/app/export";
import { fmt } from "@/i18n/format";
import { InstrumentBadge } from "@/components/instrument-badge";
import { foldPeaks } from "@/components/peak-glyph";
import { Button } from "@/components/ui/button";
import type { Sound, StemLevel } from "@/lib/api";
import { useOutputStore } from "@/lib/audio-output";
import { formatClock, saveBlob } from "@/lib/format";
import { DownloadIcon, Loader2Icon, PauseIcon, PlayIcon, SaveIcon } from "@/lib/icons";
import { usePlayerStore } from "@/lib/player-store";
import { useDownloadStems, useSaveStemMix } from "@/lib/queries";
import { StemPlayer } from "@/lib/stem-player";
import {
  FADER_MAX_DB,
  FADER_MIN_DB,
  levelOf,
  stemGains,
  stemLabel,
  stemName,
  toStemLevels,
  type StemLevels,
} from "@/lib/stems";
import { cn } from "@/lib/utils";

const BARS = 120;

/** The stem's waveform, the played part in the accent. How far that reaches is
 *  the `--played` variable on the mixer, so playback redraws no rows. */
function StemWave({ sound, share, onSeek }: { sound: Sound; share: number; onSeek: (at: number) => void }) {
  const path = useMemo(
    () =>
      foldPeaks(sound.peaks, BARS)
        .map((h, i) => `M${i * 3 + 1} ${50 - h * 46}V${50 + h * 46}`)
        .join(""),
    [sound.peaks],
  );
  const bars = (className: string, style?: React.CSSProperties) => (
    <svg
      viewBox={`0 0 ${BARS * 3} 100`}
      preserveAspectRatio="none"
      className={cn("absolute inset-y-0 left-0 h-full", className)}
      style={{ width: `${share * 100}%` }}
    >
      <path d={path} stroke="currentColor" strokeWidth={2} vectorEffect="non-scaling-stroke" style={style} />
    </svg>
  );
  return (
    <div
      aria-hidden="true"
      className="relative h-7 min-w-0 flex-1 basis-40 cursor-pointer"
      onPointerDown={(e) => {
        const box = e.currentTarget.getBoundingClientRect();
        onSeek(Math.min(1, Math.max(0, (e.clientX - box.left) / box.width)));
      }}
    >
      {bars("text-wave")}
      <div className="absolute inset-0" style={{ clipPath: "inset(0 calc(100% - var(--played, 0%)) 0 0)" }}>
        {bars("text-primary")}
      </div>
      <span className="bg-signal absolute inset-y-0 w-0.5" style={{ left: "var(--played, 0%)" }} />
    </div>
  );
}

function StemRow({
  sound,
  share,
  level,
  audible,
  onChange,
  onSeek,
}: {
  sound: Sound;
  /** This stem's length as a part of the longest one's. */
  share: number;
  level: Omit<StemLevel, "sound_id">;
  audible: boolean;
  onChange: (patch: Partial<StemLevel>) => void;
  onSeek: (at: number) => void;
}) {
  const t = useText(exportText).mixer;
  const label = stemLabel(sound);
  const name = stemName(label);
  return (
    <li className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
      <div className={cn("flex items-center gap-2", !audible && "opacity-50")}>
        {/* Drawn, not generated: see `instrument-icons.ts`. */}
        <InstrumentBadge stemName={label} className="size-6 rounded" iconClassName="size-3.5" />
        <span className="text-muted-foreground w-14 truncate text-xs font-medium capitalize" title={name}>
          {name}
        </span>
      </div>
      <div className="flex items-center gap-1">
        <Button
          type="button"
          variant={level.muted ? "secondary" : "ghost"}
          size="icon-sm"
          className="text-xs font-semibold"
          aria-label={level.muted ? fmt(t.unmute, { name }) : fmt(t.mute, { name })}
          aria-pressed={level.muted}
          onClick={() => onChange({ muted: !level.muted })}
        >
          {t.muteLetter}
        </Button>
        <Button
          type="button"
          variant={level.soloed ? "secondary" : "ghost"}
          size="icon-sm"
          className={cn("text-xs font-semibold", level.soloed && "text-primary")}
          aria-label={level.soloed ? fmt(t.unsolo, { name }) : fmt(t.solo, { name })}
          aria-pressed={level.soloed}
          onClick={() => onChange({ soloed: !level.soloed })}
        >
          {t.soloLetter}
        </Button>
        {/* The studio lane's fader: same control, same range. */}
        <input
          type="range"
          min={FADER_MIN_DB}
          max={FADER_MAX_DB}
          step={1}
          value={level.gain_db}
          aria-label={fmt(t.volume, { name })}
          aria-valuetext={`${level.gain_db} dB`}
          className="accent-primary h-1 w-24 cursor-pointer"
          onChange={(e) => onChange({ gain_db: Number(e.target.value) })}
          onDoubleClick={() => onChange({ gain_db: 0 })}
        />
        <span className="readout text-muted-foreground w-12 text-right text-xs whitespace-nowrap tabular-nums">
          {level.gain_db > 0 ? "+" : ""}
          {level.gain_db} dB
        </span>
      </div>
      <div className={cn("flex min-w-0 flex-1 basis-40", !audible && "opacity-40")}>
        <StemWave sound={sound} share={share} onSeek={onSeek} />
      </div>
    </li>
  );
}

export function StemMixer({
  source,
  stems,
  levels,
  onLevelsChange,
  canSave,
  className,
}: {
  source: Sound;
  stems: Sound[];
  levels: StemLevels;
  onLevelsChange: (levels: StemLevels) => void;
  /** Saving and packing are the server's work, which the browser-only build
   *  does without. */
  canSave: boolean;
  className?: string;
}) {
  const t = useText(exportText).mixer;
  const playerId = `stem-mixer:${source.id}`;
  const claimedBy = usePlayerStore((s) => s.playingId);
  const sinkId = useOutputStore((s) => s.sinkId);
  const navigate = useNavigate();
  const save = useSaveStemMix();
  const pack = useDownloadStems();

  const rootRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<StemPlayer | null>(null);
  const [status, setStatus] = useState<"stopped" | "loading" | "playing">("stopped");
  const [seconds, setSeconds] = useState(0);

  const duration = Math.max(...stems.map((s) => s.duration_s));
  const balance = useMemo(() => toStemLevels(stems, levels), [stems, levels]);
  const gains = useMemo(() => stemGains(balance), [balance]);
  const silent = [...gains.values()].every((g) => g === 0);

  const draw = useCallback(() => {
    const at = playerRef.current?.position ?? 0;
    rootRef.current?.style.setProperty("--played", `${duration ? Math.min(100, (at / duration) * 100) : 0}%`);
    setSeconds(Math.floor(at));
  }, [duration]);

  const player = useCallback((): StemPlayer => {
    playerRef.current ??= new StemPlayer(stems, gains, () => {
      setStatus("stopped");
      usePlayerStore.getState().stop(playerId);
      draw();
    });
    return playerRef.current;
  }, [stems, gains, playerId, draw]);

  useEffect(() => playerRef.current?.setGains(gains), [gains]);
  useEffect(() => void playerRef.current?.setSink(sinkId), [sinkId]);

  useEffect(
    () => () => {
      playerRef.current?.close();
      playerRef.current = null;
      usePlayerStore.getState().stop(playerId);
    },
    [playerId],
  );

  // Another player took over: one thing is audible at a time.
  useEffect(() => {
    if (claimedBy === playerId || status === "stopped") return;
    playerRef.current?.pause();
    setStatus("stopped");
  }, [claimedBy, playerId, status]);

  useEffect(() => {
    if (status !== "playing") return;
    let frame = requestAnimationFrame(function tick() {
      draw();
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [status, draw]);

  const toggle = async () => {
    const p = player();
    if (status !== "stopped") {
      p.pause();
      setStatus("stopped");
      usePlayerStore.getState().stop(playerId);
      return;
    }
    p.resume();
    usePlayerStore.getState().play(playerId);
    setStatus("loading");
    try {
      await Promise.all([p.load(), p.setSink(sinkId)]);
    } catch {
      if (playerRef.current !== p) return;
      setStatus("stopped");
      usePlayerStore.getState().stop(playerId);
      toast.error(getText(exportText).mixer.loadFailed);
      return;
    }
    // Stopped, left, or something else started while they were decoding.
    if (playerRef.current !== p || usePlayerStore.getState().playingId !== playerId) return;
    p.play();
    setStatus("playing");
  };

  const seek = (at: number) => {
    player().seek(at * duration);
    draw();
  };

  return (
    <div ref={rootRef} className={cn("bg-muted/30 rounded-lg p-2.5", className)}>
      <div className="mb-2.5 flex flex-wrap items-center gap-2">
        <Button
          type="button"
          size="icon-sm"
          onClick={() => void toggle()}
          aria-label={status === "stopped" ? t.play : t.pause}
          className="shrink-0 rounded-full"
        >
          {status === "loading" ? (
            <Loader2Icon className="animate-spin" />
          ) : status === "playing" ? (
            <PauseIcon />
          ) : (
            <PlayIcon className="ml-0.5" />
          )}
        </Button>
        <span className="text-muted-foreground font-(family-name:--font-log) text-xs tabular-nums">
          {formatClock(seconds)} / {formatClock(duration)}
        </span>
        {canSave && (
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={pack.isPending}
              onClick={() =>
                pack.mutate(
                  { soundId: source.id, stemIds: stems.map((s) => s.id) },
                  { onSuccess: (zip) => saveBlob(zip, `${source.name} stems.zip`) },
                )
              }
            >
              {pack.isPending ? <Loader2Icon className="animate-spin" /> : <DownloadIcon />}
              {t.download}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={silent || save.isPending}
              onClick={() =>
                save.mutate(
                  { soundId: source.id, stems: balance },
                  {
                    onSuccess: (mix) =>
                      toast.success(t.saved, {
                        action: { label: t.open, onClick: () => navigate(`/sounds/${mix.id}`) },
                      }),
                  },
                )
              }
            >
              {save.isPending ? <Loader2Icon className="animate-spin" /> : <SaveIcon />}
              {t.save}
            </Button>
          </div>
        )}
      </div>
      <ul className="space-y-2" aria-label={t.list}>
        {stems.map((s) => (
          <StemRow
            key={s.id}
            sound={s}
            share={duration ? s.duration_s / duration : 1}
            level={levelOf(levels, s.id)}
            audible={(gains.get(s.id) ?? 0) > 0}
            onChange={(patch) =>
              onLevelsChange({ ...levels, [s.id]: { ...levelOf(levels, s.id), ...patch } })
            }
            onSeek={seek}
          />
        ))}
      </ul>
    </div>
  );
}

/**
 * A master beside its original: one transport, a switch between the two at
 * matched loudness, and the master's readings.
 */

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { getText, useText } from "@/i18n/app";
import { exportText } from "@/i18n/en/app/export";
import { PeakScrubber } from "@/components/peak-scrubber";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Sound, SoundMastering } from "@/lib/api";
import { formatClock } from "@/lib/format";
import { Loader2Icon, PauseIcon, PlayIcon } from "@/lib/icons";
import { type CompareSide, ComparePlayer, formatLevel, matchedGains } from "@/lib/mastering";
import { usePlayerStore } from "@/lib/player-store";
import { useSound } from "@/lib/queries";
import { cn } from "@/lib/utils";

/** The three numbers a release is checked by. */
function masterReadings(m: SoundMastering): { label: string; value: string }[] {
  const t = getText(exportText).master;
  return [
    { label: t.integrated, value: formatLevel(m.lufs, "LUFS") },
    { label: t.truePeak, value: formatLevel(m.true_peak_db, "dBTP") },
    { label: t.loudnessRange, value: m.loudness_range === null ? "—" : formatLevel(m.loudness_range, "LU") },
  ];
}

export function MasterCompare({ sound, className }: { sound: Sound; className?: string }) {
  const { data: original } = useSound(sound.mastering ? (sound.parent_id ?? null) : null);
  if (!sound.mastering) return null;
  return (
    <div className={cn("space-y-3", className)}>
      {original && <Transport key={sound.id} sound={sound} mastering={sound.mastering} original={original} />}
      <dl className="grid grid-cols-3 gap-3">
        {masterReadings(sound.mastering).map(({ label, value }) => (
          <div key={label} className="min-w-0">
            <dt className="text-muted-foreground text-xs">{label}</dt>
            <dd className="readout text-sm tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function Transport({ sound, mastering, original }: { sound: Sound; mastering: SoundMastering; original: Sound }) {
  const t = useText(exportText).master;
  const [side, setSide] = useState<CompareSide>("master");
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [time, setTime] = useState(0);
  const player = useRef<ComparePlayer | null>(null);
  const playerId = `compare:${sound.id}`;
  const claim = usePlayerStore((s) => s.play);
  const release = usePlayerStore((s) => s.stop);
  const playingId = usePlayerStore((s) => s.playingId);

  useEffect(
    () => () => {
      player.current?.dispose();
      player.current = null;
      release(playerId);
    },
    [playerId, release],
  );

  const pause = () => {
    player.current?.pause();
    setPlaying(false);
  };

  // Something else started playing: one sound at a time, app-wide.
  useEffect(() => {
    if (playing && playingId !== playerId) pause();
  }, [playing, playingId, playerId]);

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    const tick = () => {
      setTime(player.current?.position ?? 0);
      frame = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  /** Made on the first press, since an audio context wants a user gesture. */
  const engine = () =>
    (player.current ??= new ComparePlayer(
      { original: original.file, master: sound.file },
      matchedGains(mastering),
      () => {
        setPlaying(false);
        setTime(0);
        release(playerId);
      },
    ));

  const toggle = async () => {
    if (playing) {
      pause();
      release(playerId);
      return;
    }
    const p = engine();
    p.select(side);
    claim(playerId);
    setLoading(true);
    try {
      await p.play();
      if (player.current === p) setPlaying(p.playing);
    } catch (error) {
      release(playerId);
      toast.error(error instanceof Error ? error.message : t.playFailed);
    } finally {
      setLoading(false);
    }
  };

  const choose = (next: CompareSide) => {
    setSide(next);
    player.current?.select(next);
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button
        size="icon"
        aria-label={playing ? t.pauseComparison : t.playComparison}
        disabled={loading}
        onClick={() => void toggle()}
      >
        {loading ? <Loader2Icon className="animate-spin" /> : playing ? <PauseIcon /> : <PlayIcon />}
      </Button>
      <Tabs value={side} onValueChange={(v) => choose(v as CompareSide)}>
        <TabsList aria-label={t.compareMatched} title={t.matched}>
          <TabsTrigger value="original">{t.original}</TabsTrigger>
          <TabsTrigger value="master">{t.mastered}</TabsTrigger>
        </TabsList>
      </Tabs>
      <PeakScrubber
        peaks={side === "master" ? sound.peaks : original.peaks}
        durationS={sound.duration_s}
        currentTime={time}
        onSeek={(at) => {
          engine().seek(at);
          setTime(at);
        }}
        className="h-9 min-w-32 flex-1"
        label={t.seek}
      />
      <span className="readout text-muted-foreground text-xs tabular-nums">
        {formatClock(time)} / {formatClock(sound.duration_s)}
      </span>
    </div>
  );
}

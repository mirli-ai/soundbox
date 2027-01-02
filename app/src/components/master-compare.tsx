/**
 * A master beside its original: one transport, a switch between the two at
 * matched loudness, and the master's readings.
 */

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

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
  return [
    { label: "Integrated", value: formatLevel(m.lufs, "LUFS") },
    { label: "True peak", value: formatLevel(m.true_peak_db, "dBTP") },
    { label: "Loudness range", value: m.loudness_range === null ? "—" : formatLevel(m.loudness_range, "LU") },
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
      toast.error(error instanceof Error ? error.message : "That audio could not be played.");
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
        aria-label={playing ? "Pause comparison" : "Play comparison"}
        disabled={loading}
        onClick={() => void toggle()}
      >
        {loading ? <Loader2Icon className="animate-spin" /> : playing ? <PauseIcon /> : <PlayIcon />}
      </Button>
      <Tabs value={side} onValueChange={(v) => choose(v as CompareSide)}>
        <TabsList aria-label="Compare at matched loudness" title="Matched loudness">
          <TabsTrigger value="original">Original</TabsTrigger>
          <TabsTrigger value="master">Master</TabsTrigger>
        </TabsList>
      </Tabs>
      <PeakScrubber
        peaks={side === "master" ? sound.peaks : original.peaks}
        durationS={sound.duration_s}
        currentTime={time}
        onSeek={(t) => {
          engine().seek(t);
          setTime(t);
        }}
        className="h-9 min-w-32 flex-1"
        label="Seek comparison"
      />
      <span className="readout text-muted-foreground text-xs tabular-nums">
        {formatClock(time)} / {formatClock(sound.duration_s)}
      </span>
    </div>
  );
}

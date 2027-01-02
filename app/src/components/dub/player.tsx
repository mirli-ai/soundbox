/**
 * The video, with its own sound or a dub. The dub is a separate audio element
 * kept in step with the picture, so a redone line can be heard at once.
 */

import { useCallback, useEffect, useImperativeHandle, useRef } from "react";

import type { NowPlaying } from "@/components/dub/now-playing";
import { dubMedia, type Dub, type DubLanguage } from "@/lib/dub-api";

/** Seconds the dub may drift from the picture before it is pulled back. */
const DRIFT_S = 0.12;

export interface PlayerHandle {
  /** Play from one time to another, then stop. */
  play: (fromS: number, toS: number) => void;
}

/** When a line is heard. */
export interface Span {
  id: string;
  start_s: number;
  end_s: number;
}

export function Player({
  dub,
  language,
  spans,
  playing,
  className,
  ref,
}: {
  dub: Dub;
  /** The dub to hear; null for the video's own sound. */
  language: DubLanguage | null;
  spans: Span[];
  playing: NowPlaying;
  className?: string;
  ref: React.Ref<PlayerHandle>;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const gain = useRef<{ ctx: AudioContext; node: GainNode } | null>(null);
  /** Where the line being played on its own ends. Pausing or seeking by hand drops it. */
  const stopAt = useRef<number | null>(null);
  const jumping = useRef(false);
  const src = language?.mix_version ? dubMedia.mix(dub.id, language) : undefined;
  const dubbed = src !== undefined;

  // The video's own volume control has to work for both sounds, so the
  // original is silenced behind it and not with `muted`.
  const sync = useCallback(() => {
    const v = video.current;
    const a = audio.current;
    if (!v || !a) return;
    if (gain.current) gain.current.node.gain.value = dubbed ? 0 : 1;
    a.volume = v.volume;
    a.muted = v.muted;
    a.playbackRate = v.playbackRate;
    if (!dubbed || v.paused || v.seeking || v.ended) {
      a.pause();
      return;
    }
    if (Math.abs(a.currentTime - v.currentTime) > DRIFT_S) a.currentTime = v.currentTime;
    if (a.paused) void a.play().catch(() => {});
  }, [dubbed]);

  useEffect(sync, [sync, src]);
  useEffect(() => () => void gain.current?.ctx.close(), []);

  useImperativeHandle(ref, () => ({
    play: (fromS, toS) => {
      const v = video.current;
      if (!v) return;
      stopAt.current = toS;
      jumping.current = true;
      v.currentTime = fromS;
      void v.play().catch(() => {});
    },
  }), []);

  const onPlay = () => {
    const v = video.current;
    if (v && !gain.current) {
      const ctx = new AudioContext();
      const node = ctx.createGain();
      ctx.createMediaElementSource(v).connect(node).connect(ctx.destination);
      gain.current = { ctx, node };
    }
    void gain.current?.ctx.resume();
    playing.setFollow(true);
    sync();
  };

  // `timeupdate` comes four times a second: too coarse to stop on a word.
  useEffect(() => {
    const timer = window.setInterval(() => {
      const v = video.current;
      if (!v || v.paused) {
        playing.set(null);
        return;
      }
      if (v.seeking) return;
      if (stopAt.current !== null && v.currentTime >= stopAt.current) {
        stopAt.current = null;
        v.pause();
      }
      const at = v.currentTime;
      playing.set(spans.findLast((s) => s.start_s <= at && at < s.end_s)?.id ?? null);
    }, 30);
    return () => window.clearInterval(timer);
  }, [spans, playing]);
  useEffect(() => () => playing.set(null), [playing]);

  // Scrolling by hand takes over from the playing line until the next play.
  useEffect(() => {
    const release = () => playing.setFollow(false);
    window.addEventListener("wheel", release, { passive: true });
    window.addEventListener("touchmove", release, { passive: true });
    return () => {
      window.removeEventListener("wheel", release);
      window.removeEventListener("touchmove", release);
    };
  }, [playing]);

  return (
    <div className={className}>
      <video
        ref={video}
        src={dub.video.ready ? dubMedia.video(dub.id) : undefined}
        controls
        playsInline
        preload="metadata"
        className="bg-dusk max-h-[26svh] w-full rounded-lg lg:max-h-[45vh]"
        onPlay={onPlay}
        onPause={() => {
          stopAt.current = null;
          sync();
        }}
        onSeeking={() => {
          if (!jumping.current) stopAt.current = null;
          sync();
        }}
        onSeeked={() => {
          jumping.current = false;
          sync();
        }}
        onPlaying={sync}
        onWaiting={() => audio.current?.pause()}
        onRateChange={sync}
        onVolumeChange={sync}
        onTimeUpdate={sync}
        onEnded={sync}
      />
      <audio ref={audio} src={src} preload="auto" />
    </div>
  );
}

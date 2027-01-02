import { useMemo, type ReactNode } from "react";
import { MusicCover } from "@/components/music-cover";
import { clock, SiteScrubber, type SiteAudio } from "@/components/site/site-tracks";
import type { MusicTrack } from "@/content/music/types";
import { assetUrl } from "@/lib/asset-url";
import "./record.css";

export function RecordStage({ track, spinning, children }: {
  track: MusicTrack;
  spinning: boolean;
  children: ReactNode;
}) {
  return (
    <header className="record-stage dark" data-playing={spinning}>
      <img className="record-light" src={assetUrl(track.cover)} alt="" fetchPriority="high" />
      <div className="record-sleeve" aria-hidden="true">
        <div className="record-disc" />
        <MusicCover key={track.slug} track={track} className="relative size-full rounded-md object-cover shadow-xl" />
      </div>
      <div className="record-info">{children}</div>
    </header>
  );
}

// The waveform mirrors the existing dock: one audio element, one playhead.
export function RecordControls({ audio, peaks, children }: {
  audio: SiteAudio;
  peaks?: number[];
  children: ReactNode;
}) {
  const bars = useMemo(() => {
    if (!peaks?.length) return null;
    const count = Math.min(peaks.length, 96);
    const step = peaks.length / count;
    return Array.from({ length: count }, (_, i) => {
      const slice = peaks.slice(Math.floor(i * step), Math.floor((i + 1) * step));
      // A compressed master has peaks clustered near 1. Show the variation
      // between groups instead of flattening them to their loudest sample.
      const mean = slice.reduce((sum, value) => sum + value, 0) / slice.length;
      const height = Math.max(2, Math.min(40, mean ** 4 * 40));
      return `M${i * 4 + 2},${20 - height / 2}v${height}`;
    }).join("");
  }, [peaks]);
  const progress = audio.duration ? audio.time / audio.duration : 0;
  return (
    <div className="record-controls">
      {children}
      <div className="relative min-w-0 flex-1">
        {bars && peaks && (
          <svg aria-hidden="true" className="absolute inset-0 size-full" viewBox={`0 0 ${Math.min(96, peaks.length) * 4} 40`}
            preserveAspectRatio="none" strokeWidth="2.4">
            <path d={bars} stroke="#ffffff85" />
            <path d={bars} stroke="var(--signal)" style={{ clipPath: `inset(0 ${100 - progress * 100}% 0 0)` }} />
          </svg>
        )}
        <SiteScrubber audio={audio} className={bars ? "h-10 [&>span:first-child]:invisible" : "h-10"} />
      </div>
      <span className="font-mono text-xs tabular-nums">
        {clock(audio.time)} <span className="opacity-70">/ {clock(audio.duration)}</span>
      </span>
    </div>
  );
}

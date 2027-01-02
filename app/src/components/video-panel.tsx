/**
 * The story's picture, in step with the timeline. Click it to play.
 */

import { useEffect, useRef, useState } from "react";

import { EmptyState } from "@/components/empty-state";
import { FindCuts } from "@/components/video-cues";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { VIDEO_ACCEPT, describeVideo } from "@/hooks/use-story-video";
import type { StoryMarker, StoryVideo } from "@/lib/api";
import { FilmIcon, Loader2Icon, Trash2Icon, UploadIcon } from "@/lib/icons";
import { followStory } from "@/lib/story-clock";
import { cn } from "@/lib/utils";

/** A button that opens the file picker. */
export function ChooseVideo({
  onFile,
  disabled,
  compact,
}: {
  onFile: (file: File) => void;
  disabled?: boolean;
  /** An icon that replaces the video, for the panel's header. */
  compact?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={input}
        type="file"
        accept={VIDEO_ACCEPT}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) onFile(file);
        }}
      />
      {compact ? (
        <Button
          variant="ghost"
          size="icon-sm"
          className="text-muted-foreground"
          aria-label="Replace the video"
          title="Replace"
          disabled={disabled}
          onClick={() => input.current?.click()}
        >
          <UploadIcon />
        </Button>
      ) : (
        <Button variant="outline" size="sm" disabled={disabled} onClick={() => input.current?.click()}>
          <UploadIcon />
          Choose a video
        </Button>
      )}
    </>
  );
}

export function VideoPanelTools({
  video,
  markers,
  onMarkCuts,
  onFile,
  onRemove,
  disabled,
}: {
  video: StoryVideo;
  markers: StoryMarker[];
  onMarkCuts: (times: number[]) => void;
  onFile: (file: File) => void;
  onRemove: () => void;
  disabled?: boolean;
}) {
  return (
    <div className="ml-auto flex items-center">
      <FindCuts video={video} markers={markers} disabled={disabled} onAdd={onMarkCuts} />
      <ChooseVideo compact onFile={onFile} disabled={disabled} />
      <Button
        variant="ghost"
        size="icon-sm"
        className="text-muted-foreground"
        aria-label="Remove the video"
        title="Remove"
        disabled={disabled}
        onClick={onRemove}
      >
        <Trash2Icon />
      </Button>
    </div>
  );
}

export function VideoPanel({
  video,
  uploading,
  unpacking,
  readOnly,
  onFile,
  onTogglePlay,
}: {
  video: StoryVideo | null;
  uploading: number | null;
  unpacking: boolean;
  readOnly: boolean;
  onFile: (file: File) => void;
  onTogglePlay: () => void;
}) {
  const [over, setOver] = useState(false);
  const locked = readOnly || uploading !== null;

  return (
    <div
      className={cn(
        "flex min-h-0 flex-1 flex-col gap-2 p-2",
        over && "bg-primary/10 ring-primary/50 rounded-lg ring-1 ring-inset",
      )}
      onDragOver={(e) => {
        if (!e.dataTransfer.types.includes("Files")) return;
        // Even when locked: a file the page doesn't take is opened by the
        // browser in its place.
        e.preventDefault();
        e.dataTransfer.dropEffect = locked ? "none" : "copy";
        setOver(!locked);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false);
      }}
      onDrop={(e) => {
        const file = e.dataTransfer.files[0];
        setOver(false);
        if (!file) return;
        e.preventDefault();
        if (!locked) onFile(file);
      }}
    >
      {video ? (
        <Picture key={video.id} video={video} onTogglePlay={onTogglePlay} />
      ) : (
        uploading === null && (
          <EmptyState
            size="sm"
            icon={FilmIcon}
            title="No video"
            className="min-h-0 flex-1 justify-center"
            action={<ChooseVideo onFile={onFile} disabled={readOnly} />}
          >
            MP4, MOV, WebM or MKV, up to 15 minutes
          </EmptyState>
        )
      )}
      {uploading !== null && (
        <div className="flex shrink-0 items-center gap-2 px-1 text-xs">
          <span className="text-muted-foreground">Adding video</span>
          <Progress value={uploading * 100} className="flex-1 transition-[width]" />
          <span className="readout text-muted-foreground">{Math.round(uploading * 100)}%</span>
        </div>
      )}
      {video && uploading === null && (
        <p
          title={video.name}
          className="text-muted-foreground flex shrink-0 items-center gap-1.5 truncate px-1 font-(family-name:--font-log) text-[11px] tabular-nums"
        >
          {describeVideo(video)}
          {unpacking && (
            <>
              <Loader2Icon className="size-3 animate-spin" aria-hidden="true" />
              Reading sound
            </>
          )}
        </p>
      )}
    </div>
  );
}

function Picture({ video, onTogglePlay }: { video: StoryVideo; onTogglePlay: () => void }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [broken, setBroken] = useState(false);
  useEffect(() => (ref.current ? followStory(ref.current) : undefined), []);

  return (
    <button
      type="button"
      aria-label="Play or stop"
      className="bg-muted focus-visible:ring-ring/50 relative min-h-0 flex-1 overflow-hidden rounded-lg outline-none focus-visible:ring-3"
      onClick={onTogglePlay}
    >
      {/* Always muted: the video's own sound is a clip on the timeline. */}
      <video
        ref={ref}
        src={video.url}
        muted
        playsInline
        preload="auto"
        disablePictureInPicture
        className="absolute inset-0 size-full object-contain"
        onError={() => setBroken(true)}
      />
      {broken && (
        <span className="text-muted-foreground absolute inset-0 flex items-center justify-center p-4 text-sm">
          This browser can't play this video
        </span>
      )}
    </button>
  );
}

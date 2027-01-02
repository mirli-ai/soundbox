/**
 * Lowering a track under speech: the button on its strip, and the curve on
 * its lane.
 */

import { useMemo } from "react";

import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { useText } from "@/i18n/app";
import { timelineText } from "@/i18n/en/app/timeline";
import { fmt } from "@/i18n/format";
import type { TrackDuck, TrackPatch } from "@/lib/api";
import { DEFAULT_TRACK_DUCK, DUCK_BLOCK_S, bends } from "@/lib/duck";
import { MicIcon } from "@/lib/icons";
import { laneColor } from "@/lib/lanes";
import { cn } from "@/lib/utils";

export interface SpeechLane {
  lane: number;
  name: string;
  on: boolean;
}

const DIALS: {
  key: keyof TrackDuck;
  label: "lowerBy" | "hold" | "ignoreBelow";
  /** One of the texts above, for its value. */
  unit: "decibels" | "seconds";
  min: number;
  max: number;
  step: number;
  show: (value: number) => string;
}[] = [
  { key: "depth_db", label: "lowerBy", unit: "decibels", min: 1, max: 30, step: 1, show: String },
  { key: "hold_ms", label: "hold", unit: "seconds", min: 0, max: 2000, step: 100, show: (v) => (v / 1000).toFixed(1) },
  { key: "threshold_db", label: "ignoreBelow", unit: "decibels", min: -70, max: -15, step: 1, show: String },
];

export function TrackDuckButton({
  lane,
  duck,
  others,
  readOnly,
  onTrack,
}: {
  lane: number;
  duck: TrackDuck | null;
  /** The tracks it could be lowered under. */
  others: SpeechLane[];
  readOnly: boolean;
  onTrack: (trackIndex: number, patch: TrackPatch) => void;
}) {
  const t = useText(timelineText).duck;
  const shown = duck ?? DEFAULT_TRACK_DUCK;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant={duck ? "secondary" : "ghost"}
          size="icon-sm"
          className={cn("size-5", duck && "text-primary")}
          aria-label={fmt(t.lowerTrack, { n: lane })}
          title={t.title}
          disabled={readOnly}
        >
          <MicIcon className="size-3" />
        </Button>
      </PopoverTrigger>
      <PopoverContent side="bottom" className="flex flex-col gap-3">
        <label className="flex items-center justify-between gap-3 text-sm font-medium">
          {t.title}
          <Switch
            checked={duck !== null}
            onCheckedChange={(on) => onTrack(lane, { duck: on ? DEFAULT_TRACK_DUCK : null })}
          />
        </label>
        {duck && (
          <>
            {DIALS.map((dial) => (
              <div key={dial.key} className="flex flex-col gap-1.5">
                <div className="flex justify-between text-xs">
                  <span>{t[dial.label]}</span>
                  <span className="readout text-muted-foreground">{fmt(t[dial.unit], { n: dial.show(shown[dial.key]) })}</span>
                </div>
                <Slider
                  aria-label={t[dial.label]}
                  min={dial.min}
                  max={dial.max}
                  step={dial.step}
                  value={[shown[dial.key]]}
                  onValueChange={([value]) => onTrack(lane, { duck: { ...shown, [dial.key]: value } })}
                />
              </div>
            ))}
            <fieldset className="flex flex-col gap-1.5">
              <legend className="mb-1.5 text-xs">{t.speechTracks}</legend>
              {others.length === 0 && <p className="text-muted-foreground text-xs">{t.noOthers}</p>}
              {others.map((other) => (
                <label key={other.lane} className="flex min-w-0 items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="accent-primary size-4 shrink-0"
                    checked={other.on}
                    onChange={(e) => onTrack(other.lane, { speech: e.target.checked })}
                  />
                  <span
                    className="size-2.5 shrink-0 rounded-sm"
                    style={{ background: laneColor(other.lane, 0.85) }}
                    aria-hidden="true"
                  />
                  <span className="truncate">{other.name}</span>
                </label>
              ))}
            </fieldset>
          </>
        )}
      </PopoverContent>
    </Popover>
  );
}

/** The level a lowered track plays at, along its lane: the top edge is its
 *  own level, the bottom 30 dB below. */
export function DuckCurve({ env, pxPerSecond, height }: { env: Float32Array; pxPerSecond: number; height: number }) {
  const points = useMemo(() => bends(env), [env]);
  const y = (db: number): number => 3 + (Math.min(30, -db) / 30) * (height - 6);
  return (
    <svg
      className="text-foreground pointer-events-none absolute inset-y-0 left-0 z-[5] overflow-visible"
      width={Math.max(1, env.length * DUCK_BLOCK_S * pxPerSecond)}
      height={height}
      aria-hidden="true"
      data-duck-curve=""
    >
      <polyline
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinejoin="round"
        points={points.map((p) => `${(p.at_s * pxPerSecond).toFixed(1)},${y(p.gain_db).toFixed(1)}`).join(" ")}
      />
    </svg>
  );
}

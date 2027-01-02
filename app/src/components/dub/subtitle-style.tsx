/** How subtitles look: size, place, font, background and colour. */

import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { SubtitleStyle } from "@/lib/dub-api";
import { cn } from "@/lib/utils";

type Choice = Exclude<keyof SubtitleStyle, "color">;

const CHOICES: { [K in Choice]: { label: string; options: [SubtitleStyle[K], string][] } } = {
  size: { label: "Size", options: [["small", "Small"], ["medium", "Medium"], ["large", "Large"]] },
  position: { label: "Position", options: [["bottom", "Bottom"], ["top", "Top"]] },
  font: { label: "Font", options: [["sans", "Sans"], ["serif", "Serif"], ["mono", "Mono"]] },
  background: { label: "Background", options: [["outline", "Outline"], ["box", "Box"], ["none", "None"]] },
};

/** The four colours British broadcast subtitles use to tell speakers apart. */
const COLORS: [string, string][] = [
  ["#ffffff", "White"],
  ["#ffff00", "Yellow"],
  ["#00ffff", "Cyan"],
  ["#00ff00", "Green"],
];

const SWATCH =
  "focus-visible:ring-ring/50 size-7 shrink-0 rounded-md border border-border-strong/60 outline-none focus-visible:ring-3 disabled:opacity-50 pointer-coarse:size-11";
const CHOSEN = "ring-foreground ring-offset-background ring-2 ring-offset-2";

export function SubtitleStyleFields({
  value,
  onChange,
  disabled,
}: {
  value: SubtitleStyle;
  onChange: (style: SubtitleStyle) => void;
  disabled?: boolean;
}) {
  const color = value.color.toLowerCase();
  const custom = !COLORS.some(([hex]) => hex === color);
  return (
    <div className="flex flex-wrap gap-x-5 gap-y-3">
      {(Object.keys(CHOICES) as Choice[]).map((key) => (
        <div key={key} className="space-y-1.5">
          <Label asChild>
            <span>{CHOICES[key].label}</span>
          </Label>
          <Tabs value={value[key]} onValueChange={(next) => onChange({ ...value, [key]: next })}>
            <TabsList aria-label={CHOICES[key].label} className="pointer-coarse:h-11!">
              {CHOICES[key].options.map(([id, label]) => (
                <TabsTrigger key={id} value={id} disabled={disabled}>
                  {label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>
      ))}
      <div className="space-y-1.5" role="group" aria-label="Color">
        <Label asChild>
          <span>Color</span>
        </Label>
        <div className="flex h-8 items-center gap-2 pointer-coarse:h-11">
          {COLORS.map(([hex, name]) => (
            <button
              key={hex}
              type="button"
              aria-label={name}
              title={name}
              aria-pressed={hex === color}
              disabled={disabled}
              onClick={() => onChange({ ...value, color: hex })}
              className={cn(SWATCH, hex === color && CHOSEN)}
              style={{ backgroundColor: hex }}
            />
          ))}
          <input
            type="color"
            aria-label="Custom color"
            title="Custom"
            value={color}
            disabled={disabled}
            onChange={(e) => onChange({ ...value, color: e.target.value })}
            className={cn(SWATCH, "bg-field cursor-pointer p-1", custom && CHOSEN)}
          />
        </div>
      </div>
    </div>
  );
}

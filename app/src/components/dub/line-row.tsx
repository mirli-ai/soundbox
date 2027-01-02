/** One line: when it is said, the original, and its text in the shown language. */

import { memo, useEffect, useRef, useState } from "react";

import { langTag, MARKS, type LanguageInfo, type Row } from "@/components/dub/model";
import { useIsPlaying, type NowPlaying } from "@/components/dub/now-playing";
import type { LineEdits } from "@/components/dub/use-line-edits";
import { Button } from "@/components/ui/button";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import { Textarea } from "@/components/ui/textarea";
import { formatClock } from "@/lib/format";
import { AudioLinesIcon, LanguagesIcon, PlayIcon, RotateCcwIcon } from "@/lib/icons";

/** The longest line the server takes. */
const MAX_CHARS = 2000;

/** A text box that saves when it is left. */
function LineText({
  value,
  pending,
  required = false,
  onSave,
  ...props
}: {
  value: string;
  /** An edit on its way to replacing `value`, or one that couldn't be saved. */
  pending: () => string | undefined;
  /** Left empty, it goes back to what it was. */
  required?: boolean;
  onSave: (text: string) => void;
} & Pick<React.ComponentProps<"textarea">, "aria-label" | "lang" | "dir" | "disabled">) {
  const [text, setText] = useState(() => pending() ?? value);
  const [typing, setTyping] = useState(false);
  const [seen, setSeen] = useState(value);
  // A new stored value is shown, but never over what is being typed.
  if (value !== seen) {
    setSeen(value);
    if (!typing) setText(pending() ?? value);
  }
  return (
    <Textarea
      {...props}
      value={text}
      spellCheck={false}
      maxLength={MAX_CHARS}
      className="min-h-9 pointer-coarse:min-h-11"
      onChange={(e) => {
        setTyping(true);
        setText(e.target.value);
      }}
      onBlur={() => {
        setTyping(false);
        const last = pending() ?? value;
        const next = text.trim();
        if (next === last) return;
        if (!next && required) setText(last);
        else onSave(next);
      }}
    />
  );
}

export interface LineActions {
  play(lineId: string): void;
  setSpeaker(lineId: string, speaker: string): void;
  translate(lineId: string): void;
  speak(lineId: string): void;
}

interface LineRowProps {
  row: Row;
  /** Null until it is known. */
  source: LanguageInfo | null;
  target: LanguageInfo | null;
  /** Who can say it; null when there is only one. */
  speakers: ComboboxOption[] | null;
  edits: LineEdits;
  playing: NowPlaying;
  busy: boolean;
  canPlay: boolean;
  canSpeak: boolean;
  actions: LineActions;
}

/** Rows are worked out again with every save; only what is in them counts. */
const sameRow = (a: Row, b: Row) => a.line === b.line && a.text === b.text && a.marks.join() === b.marks.join();

/** Only draws again when something in it changed: there can be hundreds. */
export const LineRow = memo(Line, ({ row: a, ...before }, { row: b, ...after }) => {
  const keys = Object.keys(after) as (keyof typeof after)[];
  return sameRow(a, b) && keys.every((key) => before[key] === after[key]);
});

function Line({
  row: { line, text, marks },
  source,
  target,
  speakers,
  edits,
  playing,
  busy,
  canPlay,
  canSpeak,
  actions,
}: LineRowProps) {
  const item = useRef<HTMLLIElement>(null);
  const isPlaying = useIsPlaying(playing, line.id);
  useEffect(() => {
    if (!isPlaying || !playing.follows()) return;
    if (document.activeElement?.matches("textarea, input")) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    item.current?.scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" });
  }, [isPlaying, playing]);

  const at = formatClock(line.start_s, true);
  const dir = target?.rtl ? "rtl" : undefined;
  return (
    <li
      ref={item}
      data-line={line.id}
      tabIndex={-1}
      aria-current={isPlaying || undefined}
      className="aria-current:before:bg-signal focus-visible:ring-ring/50 relative scroll-mt-[calc(26svh+1.5rem)] scroll-mb-[calc(var(--tabbar-h,0px)+var(--dock-h,0px)+0.5rem)] rounded-sm outline-none before:absolute before:inset-y-3 before:-left-3 before:w-0.5 focus-visible:ring-2 lg:scroll-mt-4"
    >
      {/* Rows out of view aren't laid out. Inside the row, and with room at
          the sides, because this cuts off what hangs over: the playing mark
          and focus rings. */}
      <div className="-mx-1 space-y-2 px-1 py-4 [contain-intrinsic-size:auto_6.5rem] [content-visibility:auto]">
        <div className="flex min-h-8 flex-wrap items-center gap-x-2 gap-y-1">
          <span className="readout text-muted-foreground">{at}</span>
          {speakers && (
            <Combobox
              aria-label={`Speaker at ${at}`}
              searchPlaceholder="Search speakers"
              className="h-7 w-32 pointer-coarse:h-11"
              value={line.speaker}
              options={speakers}
              disabled={busy}
              onChange={(id) => id !== line.speaker && actions.setSpeaker(line.id, id)}
            />
          )}
          {marks.map((m) => (
            <span key={m} className="text-warn text-xs font-medium">
              {MARKS[m]}
            </span>
          ))}
          <div className="ml-auto flex items-center gap-1">
            {text?.translation_stale && (
              <Button variant="ghost" size="sm" className="pointer-coarse:h-11" aria-label={`Translate the line at ${at}`} disabled={busy} onClick={() => actions.translate(line.id)}>
                <LanguagesIcon />
                Translate
              </Button>
            )}
            <Button variant="ghost" size="icon-sm" className="pointer-coarse:size-11" aria-label={`Play the line at ${at}`} title="Play" disabled={!canPlay} onClick={() => actions.play(line.id)}>
              <PlayIcon />
            </Button>
            {text && (
              <Button
                variant="ghost"
                size="sm"
                className="pointer-coarse:h-11"
                aria-label={`${text.take ? "Redo" : "Speak"} the line at ${at}`}
                disabled={busy || !canSpeak || !text.text.trim()}
                onClick={() => actions.speak(line.id)}
              >
                {text.take ? <RotateCcwIcon /> : <AudioLinesIcon />}
                {text.take ? "Redo" : "Speak"}
              </Button>
            )}
          </div>
        </div>
        <div className="grid items-start gap-2 sm:grid-cols-2">
          <LineText
            aria-label={`${source?.name ?? "Original"} at ${at}`}
            lang={source ? langTag(source.code) : undefined}
            dir="auto"
            value={line.source}
            pending={() => edits.pending(line.id, null, line.source)}
            required
            disabled={busy}
            onSave={(next) => edits.save(line.id, null, next)}
          />
          {text && target && (
            <div className="min-w-0 space-y-1.5">
              <LineText
                key={target.code}
                aria-label={`${target.name} at ${at}`}
                lang={langTag(target.code)}
                dir={dir}
                value={text.text}
                pending={() => edits.pending(line.id, target.code, text.text)}
                disabled={busy}
                onSave={(next) => edits.save(line.id, target.code, next)}
              />
              {marks.includes("unclear") && typeof text.take?.heard === "string" && (
                <p className="text-muted-foreground flex gap-1.5 text-xs">
                  <span className="shrink-0">Heard:</span>
                  {text.take.heard.trim() ? (
                    <span lang={langTag(target.code)} dir={dir} className="min-w-0 flex-1 break-words">
                      {text.take.heard}
                    </span>
                  ) : (
                    "nothing"
                  )}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </li>
  );
}

/**
 * Puts a performance tag ("[laugh]", "[pause]") into a line at the cursor.
 *
 * Every tag is listed, and the ones the line's model cannot perform are
 * greyed out with "Not supported": the server would take them out of the read.
 */

import { useRef, type RefObject } from "react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useText } from "@/i18n/app";
import { voicesText } from "@/i18n/en/app/voices";
import { fmt } from "@/i18n/format";
import { BracketsIcon } from "@/lib/icons";
import { insertTag, PAUSES, SOUND_TAGS, STYLE_TAGS, type PerformanceTag } from "@/lib/speech-tags";
import { cn } from "@/lib/utils";

export interface SpeechTagMenuProps {
  area: RefObject<HTMLTextAreaElement | null>;
  value: string;
  onInsert: (next: string) => void;
  /** `performance_tags` of the model that reads the line. */
  supported: readonly string[] | undefined;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  className?: string;
}

export function SpeechTagMenu({ area, value, onInsert, supported, onOpenChange, disabled, className }: SpeechTagMenuProps) {
  const t = useText(voicesText).tags;
  const caret = useRef<number | null>(null);

  const insert = (tag: string): void => {
    const el = area.current;
    const next = insertTag(value, el?.selectionStart ?? value.length, el?.selectionEnd ?? value.length, tag);
    caret.current = next.caret;
    onInsert(next.text);
  };

  const item = (tag: string, label: string) => {
    const can = tag === "normal"
      ? STYLE_TAGS.some((s) => supported?.includes(s))
      : supported?.includes(tag.startsWith("pause") ? "pause" : tag) ?? false;
    return (
      <DropdownMenuItem key={tag} disabled={!can} onSelect={() => insert(tag)}>
        {label}
        {!can && <DropdownMenuShortcut className="tracking-normal">{t.notSupported}</DropdownMenuShortcut>}
      </DropdownMenuItem>
    );
  };

  return (
    <DropdownMenu onOpenChange={onOpenChange}>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={t.insert}
          title={t.insert}
          disabled={disabled}
          className={cn("size-6", className)}
          // Before the line loses its focus. Only for the click that opens it.
          onPointerDown={(e) => {
            if (e.button === 0 && !e.ctrlKey) onOpenChange?.(true);
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <BracketsIcon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="max-h-80 w-52"
        onClick={(e) => e.stopPropagation()}
        onCloseAutoFocus={(e) => {
          const el = area.current;
          if (!el) return;
          e.preventDefault();
          el.focus();
          const at = caret.current;
          caret.current = null;
          if (at !== null) el.setSelectionRange(at, at);
        }}
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t.pause}</DropdownMenuLabel>
          {PAUSES.map((s) => item(`pause ${s}s`, fmt(t.seconds, { count: s })))}
        </DropdownMenuGroup>
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t.sounds}</DropdownMenuLabel>
          {SOUND_TAGS.map((tag) => item(tag, t.names[tag]))}
        </DropdownMenuGroup>
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t.styles}</DropdownMenuLabel>
          {STYLE_TAGS.map((tag) => item(tag, t.names[tag]))}
          {item("normal", t.names.normal)}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Names the tags in a line that its model cannot perform. */
export function UnsupportedTags({ tags, className }: { tags: readonly PerformanceTag[]; className?: string }) {
  const t = useText(voicesText).tags;
  if (!tags.length) return null;
  return (
    <p className={cn("text-warn text-xs", className)}>
      {fmt(t.unsupported, { tags: tags.map((tag) => t.names[tag]).join(", ") })}
    </p>
  );
}

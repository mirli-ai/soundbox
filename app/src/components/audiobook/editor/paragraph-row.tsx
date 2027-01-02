/**
 * One paragraph in the editor: its voice chip, its text (double-click or
 * Enter to edit), its state as one quiet word, and play / generate / takes
 * on hover. The grip drags it to a new place; the menu locks, splits, merges,
 * inserts and deletes.
 */

import { memo, useEffect, useRef, useState } from "react";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  GripVerticalIcon,
  HeadingIcon,
  Loader2Icon,
  LockIcon,
  MergeIcon,
  MoreHorizontalIcon,
  PauseIcon,
  PlayIcon,
  PlusIcon,
  ScissorsIcon,
  SparklesIcon,
  TimerIcon,
  Trash2Icon,
  UnlockIcon,
} from "@/lib/icons";

import { TakesPopover } from "@/components/audiobook/takes";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Textarea } from "@/components/ui/textarea";
import { SpeechTagMenu, UnsupportedTags } from "@/components/speech-tag-menu";
import type { Model } from "@/lib/api";
import { getText, useText } from "@/i18n/app";
import { audiobookEditorText } from "@/i18n/en/app/audiobook-editor";
import { sharedText } from "@/i18n/en/app/shared";
import { fmt } from "@/i18n/format";
import type { Paragraph, ParagraphStatus } from "@/lib/audiobook-api";
import type { Character } from "@/lib/audiobook-types";
import { formatDuration } from "@/lib/format";
import { unsupportedTags } from "@/lib/speech-tags";
import { cn } from "@/lib/utils";

import { NARRATOR_COLOR, castColor } from "./cast-colors";
import { CharacterChip } from "./character-chip";

const STATUS_CLASS: Record<ParagraphStatus, string> = {
  unvoiced: "text-muted-foreground",
  voiced: "text-ok",
  stale: "text-warn",
  locked: "text-muted-foreground",
};

/** A paragraph's state as one typewritten word. Colour is kept for the two
 *  states that mean something happened: voiced, and stale (needs redoing). */
export function StatusBadge({ status }: { status: ParagraphStatus }) {
  const t = useText(audiobookEditorText).row;
  return (
    <span className={cn("readout inline-flex items-center gap-1", STATUS_CLASS[status])}>
      {status === "locked" && <LockIcon className="size-3" />}
      {t.statusesInline[status]}
    </span>
  );
}

/** Everything a row can ask the chapter to do. One stable object, so rows
 *  re-render only when their own paragraph or state changes. */
export interface RowActions {
  select: (id: string) => void;
  check: (id: string, range: boolean) => void;
  edit: (id: string | null) => void;
  commit: (id: string, text: string) => void;
  /** Save `text` (if it changed), then split it at `at`. */
  split: (id: string, text: string, at: number) => void;
  mergeNext: (id: string) => void;
  insertAfter: (id: string, kind: "line" | "pause") => void;
  remove: (id: string) => void;
  play: (paragraph: Paragraph) => void;
  lock: (paragraph: Paragraph) => void;
  generate: (paragraph: Paragraph) => void;
  cast: (id: string, characterId: string | null) => void;
  dragStart: (id: string) => void;
  dragOver: (id: string, after: boolean) => void;
  drop: () => void;
  dragEnd: () => void;
  /** Move a paragraph up (-1) or down (1): the keyboard alternative to drag. */
  move: (id: string, by: -1 | 1) => void;
  /** The model that reads a paragraph: it decides which tags work. */
  reader?: (paragraph: Paragraph) => Model | undefined;
  /** Extra controls for a row, from other features (notes). */
  extra?: (paragraph: Paragraph) => React.ReactNode;
}

export interface ParagraphRowProps {
  bookId: string;
  paragraph: Paragraph;
  index: number;
  isLast: boolean;
  character: Character | null;
  characters: Character[];
  selected: boolean;
  checked: boolean;
  editing: boolean;
  playing: boolean;
  generating: boolean;
  dragging: boolean;
  /** Where a dragged paragraph would land relative to this one. */
  dropEdge: "before" | "after" | null;
  highlight: RegExp | null;
  /** Whether any paragraph is selected; with none, the first row takes Tab. */
  anySelected?: boolean;
  actions: RowActions;
}

function Highlighted({ text, pattern }: { text: string; pattern: RegExp | null }) {
  if (!pattern) return <>{text}</>;
  const parts: React.ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(pattern)) {
    if (m.index === undefined || m[0].length === 0) continue;
    parts.push(text.slice(last, m.index));
    parts.push(
      <mark key={m.index} className="bg-primary/25 text-foreground rounded-sm">
        {m[0]}
      </mark>,
    );
    last = m.index + m[0].length;
  }
  parts.push(text.slice(last));
  return <>{parts}</>;
}

/** The text box while editing. Mounted fresh per edit, so it starts from
 *  the paragraph's current text. Blur or Ctrl/Cmd+Enter saves; Escape
 *  cancels; Alt+Enter splits at the cursor. */
function EditBox({
  text,
  reader,
  onDone,
  onSplit,
}: {
  text: string;
  reader: Model | undefined;
  onDone: (text: string | null) => void;
  onSplit: (text: string, at: number) => void;
}) {
  const t = useText(audiobookEditorText).row;
  const [draft, setDraft] = useState(text);
  const splitting = useRef(false);
  const area = useRef<HTMLTextAreaElement>(null);
  /** Opening the tag menu takes the focus, and is not the end of the edit. */
  const inMenu = useRef(false);
  return (
    <div
      className="relative"
      onBlur={(e) => {
        // Going to the tag button, or into its menu, is not leaving.
        if (!splitting.current && !inMenu.current && !e.currentTarget.contains(e.relatedTarget)) onDone(draft);
      }}
    >
    <Textarea
      ref={area}
      autoFocus
      value={draft}
      aria-label={t.text}
      aria-description={t.textHint}
      onClick={(e) => e.stopPropagation()}
      onChange={(e) => setDraft(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          onDone(null);
        } else if (e.key === "Enter" && e.altKey) {
          e.preventDefault();
          splitting.current = true;
          onSplit(draft, e.currentTarget.selectionStart);
        } else if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
          e.preventDefault();
          onDone(draft);
        }
      }}
      className="min-h-16 pr-9 text-[0.95rem] leading-relaxed"
    />
      <SpeechTagMenu
        area={area}
        value={draft}
        onInsert={setDraft}
        supported={reader?.performance_tags}
        onOpenChange={(open) => {
          inMenu.current = open;
        }}
        className="absolute top-1.5 right-1.5"
      />
      <UnsupportedTags tags={unsupportedTags(draft, reader?.performance_tags, reader?.family)} className="mt-1" />
    </div>
  );
}

function RowMenu({ p, isLast, actions }: { p: Paragraph; isLast: boolean; actions: RowActions }) {
  const all = useText(audiobookEditorText);
  const t = all.row;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="icon-xs" variant="ghost" aria-label={t.moreActions}>
          <MoreHorizontalIcon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        {p.kind === "line" && (
          <>
            <DropdownMenuItem onSelect={() => actions.lock(p)}>
              {p.locked ? <UnlockIcon /> : <LockIcon />}
              {p.locked ? all.unlock : all.lock}
              <DropdownMenuShortcut>L</DropdownMenuShortcut>
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={p.locked}
              onSelect={() => {
                actions.select(p.id);
                actions.edit(p.id);
              }}
            >
              <ScissorsIcon />
              {t.splitAtCursor}
              <DropdownMenuShortcut>Alt+Enter</DropdownMenuShortcut>
            </DropdownMenuItem>
            <DropdownMenuItem disabled={p.locked || isLast} onSelect={() => actions.mergeNext(p.id)}>
              <MergeIcon />
              {all.mergeNext}
              <DropdownMenuShortcut>M</DropdownMenuShortcut>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
          </>
        )}
        <DropdownMenuItem onSelect={() => actions.move(p.id, -1)}>
          <ArrowUpIcon />
          {all.moveUp}
          <DropdownMenuShortcut>Alt+↑</DropdownMenuShortcut>
        </DropdownMenuItem>
        <DropdownMenuItem disabled={isLast} onSelect={() => actions.move(p.id, 1)}>
          <ArrowDownIcon />
          {all.moveDown}
          <DropdownMenuShortcut>Alt+↓</DropdownMenuShortcut>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => actions.insertAfter(p.id, "line")}>
          <PlusIcon />
          {t.paragraphAfter}
          <DropdownMenuShortcut>Shift+Enter</DropdownMenuShortcut>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => actions.insertAfter(p.id, "pause")}>
          <TimerIcon />
          {all.pauseAfter}
          <DropdownMenuShortcut>P</DropdownMenuShortcut>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" disabled={p.locked} onSelect={() => actions.remove(p.id)}>
          <Trash2Icon />
          {getText(sharedText).delete}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function Grip({ id, actions }: { id: string; actions: RowActions }) {
  const t = useText(audiobookEditorText).row;
  return (
    <span
      draggable
      aria-hidden="true"
      title={t.dragHint}
      onClick={(e) => e.stopPropagation()}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", id);
        const row = (e.currentTarget as HTMLElement).closest("[data-paragraph-id]");
        if (row) e.dataTransfer.setDragImage(row, 16, 16);
        actions.dragStart(id);
      }}
      onDragEnd={actions.dragEnd}
      className="text-muted-foreground/50 hover:text-muted-foreground cursor-grab opacity-0 group-hover:opacity-100 active:cursor-grabbing"
    >
      <GripVerticalIcon className="size-3.5" />
    </span>
  );
}

export const ParagraphRow = memo(function ParagraphRow({
  bookId,
  paragraph: p,
  index,
  isLast,
  character,
  characters,
  selected,
  checked,
  editing,
  playing,
  generating,
  dragging,
  dropEdge,
  highlight,
  anySelected = false,
  actions,
}: ParagraphRowProps) {
  const all = useText(audiobookEditorText);
  const t = all.row;
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!selected || !ref.current) return;
    ref.current.scrollIntoView({ block: "nearest" });
    // Focus follows the selection while focus is in the list (j/k), so a
    // screen reader reads the new paragraph.
    const list = ref.current.closest("[role=list]");
    const active = document.activeElement;
    if (list && active && list.contains(active) && !ref.current.contains(active)) {
      ref.current.focus({ preventScroll: true });
    }
  }, [selected]);

  const focusProps = {
    tabIndex: selected || (index === 0 && !anySelected) ? 0 : -1,
    "aria-current": selected ? ("true" as const) : undefined,
    onFocus: (e: React.FocusEvent) => {
      if (e.target === e.currentTarget && !selected) actions.select(p.id);
    },
  };

  const dnd = {
    onDragOver: (e: React.DragEvent) => {
      e.preventDefault();
      const box = e.currentTarget.getBoundingClientRect();
      actions.dragOver(p.id, e.clientY > box.top + box.height / 2);
    },
    onDrop: (e: React.DragEvent) => {
      e.preventDefault();
      actions.drop();
    },
  };
  const edge = dropEdge && (
    <span
      aria-hidden="true"
      className={cn(
        "bg-primary pointer-events-none absolute right-2 left-2 h-0.5 rounded-full",
        dropEdge === "before" ? "-top-px" : "-bottom-px",
      )}
    />
  );

  if (p.kind === "pause") {
    return (
      <div
        ref={ref}
        data-paragraph-id={p.id}
        role="listitem"
        aria-label={
          p.duration_s
            ? fmt(t.pauseLabel, { number: index + 1, seconds: p.duration_s.toFixed(1) })
            : fmt(t.pauseLabelEmpty, { number: index + 1 })
        }
        {...focusProps}
        onClick={() => actions.select(p.id)}
        {...dnd}
        className={cn(
          "group text-muted-foreground focus-visible:ring-ring/50 relative outline-none focus-visible:ring-2 mx-2 flex items-center gap-2 rounded-md py-1 pr-2 pl-3 text-xs",
          selected && "bg-accent",
          dragging && "opacity-40",
        )}
      >
        {edge}
        <Grip id={p.id} actions={actions} />
        <span className="bg-border h-px flex-1" />
        <TimerIcon className="size-3" />
        {p.duration_s ? fmt(t.pauseLength, { seconds: p.duration_s.toFixed(1) }) : t.pause}
        <span className="bg-border h-px flex-1" />
        <span onClick={(e) => e.stopPropagation()} className="opacity-0 group-hover:opacity-100">
          <RowMenu p={p} isLast={isLast} actions={actions} />
        </span>
      </div>
    );
  }

  const color = character?.color ?? NARRATOR_COLOR;

  return (
    <div
      ref={ref}
      data-paragraph-id={p.id}
      role="listitem"
      {...focusProps}
      onClick={() => actions.select(p.id)}
      {...dnd}
      className={cn(
        "group focus-visible:ring-ring/50 relative mx-3 flex gap-2 rounded-xl py-3 pr-2 pl-2 outline-none transition-colors focus-visible:ring-2",
        selected ? "bg-accent/60" : "hover:bg-accent/25",
        checked && "bg-primary/8",
        playing && "bg-primary/10",
        dragging && "opacity-40",
      )}
    >
      {edge}
      {/* What a screen reader hears first on this row. */}
      <span className="sr-only">
        {fmt(p.is_heading ? t.labelHeading : t.label, {
          number: index + 1,
          name: character?.name ?? all.narrator,
          status:
            p.locked && p.status !== "locked"
              ? fmt(t.andLocked, { status: t.statuses[p.status] })
              : t.statuses[p.status],
        })}
      </span>
      {/* The voice's colour, as a rail, so a page of dialogue reads at a glance. */}
      <span
        aria-hidden="true"
        className="absolute top-2 bottom-2 left-0 w-0.5 rounded-full"
        style={{ background: castColor(color, character ? 0.9 : 0.35) }}
      />
      <div className="flex shrink-0 items-start pt-0.5">
        <Grip id={p.id} actions={actions} />
      </div>
      <div className="flex w-6 shrink-0 flex-col items-center gap-1 pt-0.5">
        <input
          type="checkbox"
          aria-label={fmt(t.select, { number: index + 1 })}
          checked={checked}
          // Shift-click picks a range; don't let it select text too.
          onMouseDown={(e) => {
            if (e.shiftKey) e.preventDefault();
          }}
          onClick={(e) => {
            e.stopPropagation();
            actions.check(p.id, e.shiftKey);
          }}
          onChange={() => {}}
          className={cn(
            "accent-primary size-3.5 cursor-pointer",
            !checked && "opacity-0 group-hover:opacity-100 focus-visible:opacity-100",
          )}
        />
        <span className="text-muted-foreground text-[0.65rem] tabular-nums">{index + 1}</span>
      </div>

      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <CharacterChip
            character={character}
            characters={characters}
            onChange={(id) => actions.cast(p.id, id)}
          />
          {p.is_heading && (
            <span className="text-muted-foreground inline-flex" title={all.chapterHeading}>
              <HeadingIcon className="size-3.5" aria-hidden="true" />
            </span>
          )}
          {/* A voiced paragraph says so with its length; only the states that
              need something from you are spelled out. */}
          {p.status === "voiced" && p.sound && p.duration_s ? (
            <span className="readout text-muted-foreground">{formatDuration(p.duration_s)}</span>
          ) : (
            <StatusBadge status={p.status} />
          )}
          {actions.extra?.(p)}
        </div>
        {editing ? (
          <EditBox
            text={p.text}
            reader={actions.reader?.(p)}
            onDone={(text) => {
              if (text !== null && text !== p.text) actions.commit(p.id, text);
              actions.edit(null);
            }}
            onSplit={(text, at) => {
              actions.edit(null);
              actions.split(p.id, text, at);
            }}
          />
        ) : (
          <p
            onDoubleClick={() => !p.locked && actions.edit(p.id)}
            className={cn(
              "text-[0.95rem] leading-relaxed break-words whitespace-pre-wrap",
              p.is_heading && "font-heading text-base font-semibold",
              !p.text && "text-muted-foreground italic",
              p.locked && "text-foreground/85",
            )}
          >
            {p.text ? <Highlighted text={p.text} pattern={highlight} /> : t.empty}
          </p>
        )}
      </div>

      <div
        className={cn(
          "flex shrink-0 items-start gap-0.5 transition-opacity",
          selected || playing || generating ? "opacity-100" : "opacity-0 group-hover:opacity-100 focus-within:opacity-100",
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <Button
          size="icon-xs"
          variant="ghost"
          aria-label={playing ? t.stop : t.play}
          title={p.sound ? t.playHint : t.notVoiced}
          disabled={!p.sound && !playing}
          onClick={() => actions.play(p)}
        >
          {playing ? <PauseIcon /> : <PlayIcon />}
        </Button>
        <Button
          size="icon-xs"
          variant="ghost"
          aria-label={p.sound ? t.regenerate : t.generate}
          title={p.locked ? t.unlockFirst : t.generateHint}
          disabled={p.locked || generating || !p.text.trim()}
          onClick={() => actions.generate(p)}
        >
          {generating ? <Loader2Icon className="animate-spin" /> : <SparklesIcon />}
        </Button>
        <TakesPopover bookId={bookId} segmentId={p.id} />
        <RowMenu p={p} isLast={isLast} actions={actions} />
      </div>
    </div>
  );
});

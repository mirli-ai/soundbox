/**
 * The editor's top bar, one row: cover, title and author on the left; on the
 * right one button for the book-wide voice settings (narrator, cast mode and
 * pacing, in a popover), find, a "more" menu (details, versions, cover),
 * Export, and Render as the one primary action. The title and author are
 * edited where they're shown. Export and Render come from their areas.
 */

import { memo, useRef, useState } from "react";
import {
  DownloadIcon,
  HistoryIcon,
  ImageIcon,
  InfoIcon,
  MicIcon,
  MoreHorizontalIcon,
  SearchIcon,
  SparklesIcon,
} from "@/lib/icons";

import { ExportDialog } from "@/components/audiobook/export";
import { RenderBar } from "@/components/audiobook/render";
import { BookCover } from "@/components/audiobook/shelf/book-cover";
import { Button } from "@/components/ui/button";
import { VoiceCombobox } from "@/components/voice-filters";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { InlineEdit } from "@/components/ui/inline-edit";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { bookProgress, type BookDetail, type BookPatch } from "@/lib/audiobook-api";
import { useUpdateBook, useUploadCover } from "@/lib/audiobook-queries";
import type { PacingSettings } from "@/lib/audiobook-types";
import { formatDuration } from "@/lib/format";
import { cn } from "@/lib/utils";
import { audiobookEditorTour } from "@/tours/audiobook-editor";
import { runTour } from "@/tours/run";

import { NO_VOICE, useTts, voiceOptions } from "./use-tts";
import { VersionsDialog } from "./versions-dialog";

const PACING_FIELDS: { key: keyof PacingSettings; label: string; hint: string; max: number }[] = [
  { key: "paragraph_gap_s", label: "Between paragraphs", hint: "Silence after each paragraph.", max: 5 },
  { key: "heading_gap_s", label: "After a heading", hint: "Extra pause after a chapter title.", max: 10 },
  { key: "head_room_tone_s", label: "Room tone at start", hint: "ACX asks for 0.5–1 s.", max: 5 },
  { key: "tail_room_tone_s", label: "Room tone at end", hint: "ACX asks for 1–5 s.", max: 10 },
  { key: "scene_break_s", label: "Scene break", hint: "Pause at a scene break (* * *) on import.", max: 30 },
];

function DetailsDialog({
  book,
  open,
  onOpenChange,
}: {
  book: BookDetail;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const update = useUpdateBook(book.id);
  const [draft, setDraft] = useState<BookPatch>({});
  const value = <K extends keyof BookPatch>(k: K) => (k in draft ? draft[k] : book[k as keyof BookDetail]);
  const text = (k: keyof BookPatch, label: string, opts: { area?: boolean; placeholder?: string } = {}) => {
    const v = value(k);
    const str = Array.isArray(v) ? v.join(", ") : v == null ? "" : String(v);
    const set = (s: string) =>
      setDraft((d) => ({
        ...d,
        [k]:
          k === "genres"
            ? s.split(",").map((g) => g.trim()).filter(Boolean)
            : k === "series_index"
              ? s === "" ? null : Number(s)
              : s === "" && k !== "title" ? null : s,
      }));
    return (
      <div className={cn("space-y-1.5", opts.area && "col-span-2")}>
        <Label htmlFor={`book-${k}`} className="text-xs">
          {label}
        </Label>
        {opts.area ? (
          <Textarea id={`book-${k}`} value={str} rows={4} onChange={(e) => set(e.target.value)} />
        ) : (
          <Input id={`book-${k}`} value={str} placeholder={opts.placeholder} onChange={(e) => set(e.target.value)} />
        )}
      </div>
    );
  };
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) setDraft({});
        onOpenChange(o);
      }}
    >
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Book details</DialogTitle>
          <DialogDescription>Used in credits, file metadata and the listening shelf.</DialogDescription>
        </DialogHeader>
        <div className="grid max-h-[60vh] grid-cols-2 gap-3 overflow-y-auto pr-1">
          {text("title", "Title")}
          {text("subtitle", "Subtitle")}
          {text("author", "Author")}
          {text("narrator", "Narrated by")}
          {text("series", "Series")}
          {text("series_index", "Number in series")}
          {text("genres", "Genres", { placeholder: "Mystery, Coastal" })}
          {text("language", "Language", { placeholder: "en" })}
          {text("publisher", "Publisher")}
          {text("publication_date", "Published", { placeholder: "2026-11-20" })}
          {text("isbn", "ISBN")}
          {text("description", "Description", { area: true })}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            disabled={Object.keys(draft).length === 0 || update.isPending || draft.title === ""}
            onClick={() =>
              update.mutate(draft, {
                onSuccess: () => {
                  setDraft({});
                  onOpenChange(false);
                },
              })
            }
          >
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function BookHeaderView({
  book,
  findOpen,
  onToggleFind,
  onRestored,
}: {
  book: BookDetail;
  findOpen: boolean;
  onToggleFind: () => void;
  /** A version was restored. */
  onRestored: () => void;
}) {
  const update = useUpdateBook(book.id);
  const cover = useUploadCover(book.id);
  const tts = useTts();
  const file = useRef<HTMLInputElement>(null);
  const [details, setDetails] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [versions, setVersions] = useState(false);
  const pct = bookProgress(book);
  const settings = book.settings;
  const setSettings = (patch: BookPatch["settings"]) => update.mutate({ settings: patch });
  const narrator = tts.allVoices.find((v) => v.id === settings.narrator_voice_id) ?? null;

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
      <button
        type="button"
        className="group relative w-9 shrink-0"
        onClick={() => file.current?.click()}
        aria-label="Change cover"
        title="Change cover"
      >
        <BookCover book={book} size="sm" />
        <span className="bg-background/70 absolute inset-0 hidden items-center justify-center rounded-md group-hover:flex">
          <ImageIcon className="size-4" />
        </span>
        <input
          ref={file}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) cover.mutate(f);
            e.target.value = "";
          }}
        />
      </button>
      <div className="min-w-0 flex-1 basis-56">
        <InlineEdit
          as="h1"
          value={book.title}
          label="Title"
          onCommit={(title) => update.mutateAsync({ title })}
          className="font-heading truncate text-lg leading-tight font-semibold"
        />
        <p className="text-muted-foreground flex min-w-0 items-baseline truncate text-xs">
          <InlineEdit
            value={book.author ?? ""}
            label="Author"
            placeholder="Add author"
            allowEmpty
            onCommit={(author) => update.mutateAsync({ author: author || null })}
            className="min-w-0 shrink truncate"
          />
          <span className="shrink-0 whitespace-pre">
            {" "}· {book.stats.chapters} chapters · {pct}% voiced
            {book.stats.stale ? ` · ${book.stats.stale} stale` : ""}
            {book.stats.duration_s > 0 ? ` · ${formatDuration(book.stats.duration_s)}` : ""}
          </span>
        </p>
      </div>

      {/* One primary action (Render). Everything book-wide that is set once
          lives in the Voices popover; the rarely used actions are under ⋯. */}
      <div className="flex items-center gap-1.5">
        <Popover>
          <PopoverTrigger asChild>
            <Button
              size="sm"
              variant="ghost"
              className="max-w-64"
              title="Narrator, cast and pacing for the whole book"
              data-tour="ab-voices"
            >
              <MicIcon />
              <span className="truncate">
                {narrator?.name ?? (settings.narrator_voice_id ? "Voice not installed" : "No narrator")} · {settings.cast_mode === "multi" ? "multi cast" : "single cast"}
              </span>
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-80 space-y-4 p-4">
            <div className="space-y-1.5">
              <p className="text-muted-foreground text-xs">Narrator</p>
              {/* The model comes with the voice: a voice reads on the model it was made on. */}
              <VoiceCombobox
                voices={tts.allVoices}
                aria-label="Narrator voice"
                value={settings.narrator_voice_id ?? NO_VOICE}
                onChange={(v) => setSettings({ narrator_voice_id: v === NO_VOICE ? null : v })}
                searchPlaceholder="Search voices and models"
                options={voiceOptions(tts.allVoices, tts.allModels, {
                  none: "No narrator voice",
                  current: settings.narrator_voice_id,
                })}
              />
            </div>
            <div className="space-y-1.5">
              <p className="text-muted-foreground text-xs">Cast</p>
              <div className="bg-muted grid grid-cols-2 rounded-md p-0.5" role="radiogroup" aria-label="Cast">
                {(["single", "multi"] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    role="radio"
                    aria-checked={settings.cast_mode === mode}
                    onClick={() => setSettings({ cast_mode: mode })}
                    className={cn(
                      "rounded-sm px-2 py-1 text-sm transition-colors",
                      settings.cast_mode === mode ? "bg-card text-foreground" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {mode === "single" ? "Single" : "Multi"}
                  </button>
                ))}
              </div>
              <p className="text-muted-foreground text-xs">
                {settings.cast_mode === "single" ? "The narrator reads everything." : "Each character reads in their own voice."}
              </p>
            </div>
            <div className="border-border/60 space-y-2 border-t pt-4">
              <p className="text-muted-foreground text-xs">Pacing, in seconds</p>
              {PACING_FIELDS.map((f) => (
                <div key={f.key} className="grid grid-cols-[1fr_4.5rem] items-center gap-3">
                  <Label htmlFor={`pace-${f.key}`} className="text-sm font-normal" title={f.hint}>
                    {f.label}
                  </Label>
                  <Input
                    id={`pace-${f.key}`}
                    type="number"
                    min={0}
                    max={f.max}
                    step={0.25}
                    defaultValue={settings.pacing[f.key] ?? (f.key === "scene_break_s" ? 2 : 0)}
                    className="readout h-7 text-right"
                    onBlur={(e) => {
                      const n = Math.min(f.max, Math.max(0, Number(e.target.value)));
                      if (!Number.isNaN(n) && n !== settings.pacing[f.key]) {
                        setSettings({ pacing: { [f.key]: n } });
                      }
                    }}
                  />
                </div>
              ))}
            </div>
          </PopoverContent>
        </Popover>
        <Button
          size="icon-sm"
          variant={findOpen ? "secondary" : "ghost"}
          aria-label="Find and replace"
          aria-pressed={findOpen}
          title="Find and replace (Ctrl+F)"
          onClick={onToggleFind}
        >
          <SearchIcon />
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="icon-sm" variant="ghost" aria-label="More for this book" title="More">
              <MoreHorizontalIcon />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => setDetails(true)}>
              <InfoIcon />
              Book details
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setVersions(true)}>
              <HistoryIcon />
              Versions
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => file.current?.click()}>
              <ImageIcon />
              Change cover
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => void runTour(audiobookEditorTour)}>
              <SparklesIcon />
              Take the tour
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <Button size="sm" variant="outline" onClick={() => setExporting(true)} data-tour="ab-export">
          <DownloadIcon />
          Export
        </Button>
        <RenderBar bookId={book.id} />
      </div>
      <DetailsDialog book={book} open={details} onOpenChange={setDetails} />
      <ExportDialog bookId={book.id} open={exporting} onOpenChange={setExporting} />
      <VersionsDialog bookId={book.id} open={versions} onOpenChange={setVersions} onRestored={onRestored} />
    </div>
  );
}

/** Memoised: the editor re-renders on every paragraph selection. */
export const BookHeader = memo(BookHeaderView);

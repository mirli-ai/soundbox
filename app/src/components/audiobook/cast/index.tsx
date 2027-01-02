/**
 * The cast: narrator and characters, each with a voice. Detect speakers,
 * suggest voices, preview a voice on a real line from the book, merge
 * characters, and replace a voice across the book. Mounted by core's
 * inspector as the Cast tab.
 *
 * Laid out as a plain list: one row per part with a searchable voice picker
 * under the name. What you do now and then (suggest voices, replace a voice,
 * merge, delete) is in a "more" menu on the section or the row, so the list
 * itself is names and voices.
 */

import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Loader2Icon,
  MergeIcon,
  MoreHorizontalIcon,
  PauseIcon,
  PlayIcon,
  PlusIcon,
  RepeatIcon,
  ScanSearchIcon,
  Trash2Icon,
  WandSparklesIcon,
} from "@/lib/icons";
import { useState } from "react";
import { toast } from "sonner";

import { CastDot } from "@/components/audiobook/editor/character-chip";
import { PanelField, PanelSection } from "@/components/audiobook/editor/panel-section";
import { NO_VOICE, useTts, voiceOptions } from "@/components/audiobook/editor/use-tts";
import { useClipPlayer } from "@/components/audiobook/render/use-clip";
import { voiceApi } from "@/components/audiobook/render/voice-api";
import { Button } from "@/components/ui/button";
import { VoiceCombobox } from "@/components/voice-filters";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { errorMessage } from "@/lib/api";
import { abk, useBook, useUpdateBook } from "@/lib/audiobook-queries";
import type { Character } from "@/lib/audiobook-types";

export function CastPanel({ bookId }: { bookId: string }) {
  const book = useBook(bookId);
  const qc = useQueryClient();
  const { voices, allVoices, allModels } = useTts();
  const player = useClipPlayer();
  const updateBook = useUpdateBook(bookId);
  const [split, setSplit] = useState(false);
  const [adding, setAdding] = useState("");
  const [replacing, setReplacing] = useState(false);
  const [replaceFrom, setReplaceFrom] = useState<string | null>(null);
  const [replaceTo, setReplaceTo] = useState<string | null>(null);

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: abk.book(bookId) });
    void qc.invalidateQueries({ queryKey: abk.allParagraphs(bookId) });
  };
  const onError = (what: string) => (e: unknown) => toast.error(`${what}: ${errorMessage(e)}`);

  const detect = useMutation({
    mutationFn: () => voiceApi.detect(bookId, { split_dialogue: split }),
    onSuccess: (r) => {
      refresh();
      const parts = [
        `${r.characters.length} character${r.characters.length === 1 ? "" : "s"}`,
        `${r.cast} paragraph${r.cast === 1 ? "" : "s"} cast`,
        r.split ? `${r.split} split out` : null,
        r.voices_applied ? `${r.voices_applied} voice${r.voices_applied === 1 ? "" : "s"} suggested` : null,
      ].filter(Boolean);
      toast.success(`Found ${parts.join(", ")}.`, { description: r.notes.join(" ") || undefined });
    },
    onError: onError("Detection failed"),
  });
  const suggest = useMutation({
    mutationFn: () => voiceApi.suggestVoices(bookId, true),
    onSuccess: (r) => {
      refresh();
      toast.success(r.applied ? `Suggested voices for ${r.applied} character${r.applied === 1 ? "" : "s"}.` : "Every character already has a voice.");
    },
    onError: onError("Could not suggest voices"),
  });
  const update = useMutation({
    mutationFn: ({ id, fields }: { id: string; fields: Partial<Character> }) => voiceApi.updateCharacter(bookId, id, fields),
    onSuccess: refresh,
    onError: onError("Could not update the character"),
  });
  const remove = useMutation({
    mutationFn: (id: string) => voiceApi.deleteCharacter(bookId, id),
    onSuccess: refresh,
    onError: onError("Could not delete the character"),
  });
  const create = useMutation({
    mutationFn: (name: string) => voiceApi.createCharacter(bookId, { name }),
    onSuccess: () => {
      setAdding("");
      refresh();
    },
    onError: onError("Could not add the character"),
  });
  const merge = useMutation({
    mutationFn: ({ into, from }: { into: string; from: string }) => voiceApi.merge(bookId, into, [from]),
    onSuccess: (c) => {
      refresh();
      toast.success(`Merged into ${c.name}.`);
    },
    onError: onError("Could not merge"),
  });
  const replace = useMutation({
    mutationFn: () => voiceApi.replaceVoice(bookId, replaceFrom!, replaceTo!),
    onSuccess: (r) => {
      refresh();
      setReplacing(false);
      setReplaceFrom(null);
      setReplaceTo(null);
      const n = r.characters + (r.narrator ? 1 : 0);
      toast.success(n ? `Replaced on ${n} part${n === 1 ? "" : "s"}. Voiced paragraphs are marked stale.` : "No part used that voice.");
    },
    onError: onError("Could not replace the voice"),
  });

  if (!book.data) return null;
  const data = book.data;
  const characters = data.characters;
  const voiceName = (id: string | null) => allVoices.find((v) => v.id === id)?.name ?? null;
  const usedVoices = [...new Set([data.settings.narrator_voice_id, ...characters.map((c) => c.voice_id)].filter((v): v is string => Boolean(v)))];
  const single = data.settings.cast_mode === "single";

  const voicePicker = (value: string | null, onChange: (id: string | null) => void, label: string, none: string) => (
    <VoiceCombobox
      voices={voices}
      aria-label={label}
      className="min-w-0 flex-1"
      value={value ?? NO_VOICE}
      onChange={(v) => onChange(v === NO_VOICE ? null : v)}
      searchPlaceholder="Search voices and models"
      options={voiceOptions(voices, allModels, { none, current: value, currentName: voiceName(value) })}
    />
  );

  const previewButton = (key: string, characterId: string | null, voiceId: string | null) => (
    <Button
      size="icon-sm"
      variant="ghost"
      aria-label="Preview on a line from the book"
      title="Preview on a line from the book"
      disabled={!voiceId && !data.settings.narrator_voice_id}
      onClick={() => player.playJob(key, voiceApi.preview(bookId, characterId, voiceId))}
    >
      {player.active === key ? player.loading ? <Loader2Icon className="animate-spin" /> : <PauseIcon /> : <PlayIcon />}
    </Button>
  );

  return (
    <div>
      <PanelSection title="Narrator">
        <div className="flex items-center gap-1.5">
          {voicePicker(
            data.settings.narrator_voice_id,
            (id) => updateBook.mutate({ settings: { narrator_voice_id: id } }),
            "Narrator voice",
            "No voice",
          )}
          {previewButton("narrator", null, data.settings.narrator_voice_id)}
        </div>
      </PanelSection>

      <PanelSection
        title={`Characters${characters.length ? ` · ${characters.length}` : ""}`}
        action={
          <div className="flex items-center gap-0.5">
            <Button size="xs" variant="ghost" onClick={() => detect.mutate()} disabled={detect.isPending}>
              {detect.isPending ? <Loader2Icon className="animate-spin" /> : <ScanSearchIcon />}
              Detect
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="icon-xs" variant="ghost" aria-label="More for the cast" title="More">
                  <MoreHorizontalIcon />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64">
                <DropdownMenuItem onSelect={() => suggest.mutate()} disabled={suggest.isPending || characters.length === 0}>
                  <WandSparklesIcon />
                  Suggest voices
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setReplacing(true)} disabled={usedVoices.length === 0}>
                  <RepeatIcon />
                  Replace a voice…
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuCheckboxItem checked={split} onCheckedChange={(v) => setSplit(v === true)} onSelect={(e) => e.preventDefault()}>
                  Detect splits dialogue into its own paragraphs
                </DropdownMenuCheckboxItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        }
      >
        {single && characters.length > 0 ? (
          <p className="text-muted-foreground text-xs">Single cast is on, so the narrator reads every part.</p>
        ) : null}
        {characters.length === 0 ? (
          <p className="text-muted-foreground text-sm">No characters yet. Detect them from the text, or add one below.</p>
        ) : (
          <ul className="divide-border/60 -my-1 divide-y">
            {characters.map((c) => (
              <li key={c.id} className="space-y-1.5 py-3">
                <div className="flex items-center gap-2">
                  <CastDot color={c.color} />
                  <span className="min-w-0 flex-1 truncate text-sm font-medium" title={c.aliases.length ? `Also: ${c.aliases.join(", ")}` : undefined}>
                    {c.name}
                    {c.aliases.length ? <span className="text-muted-foreground ml-1.5 text-xs font-normal">{c.aliases.join(", ")}</span> : null}
                  </span>
                  {previewButton(c.id, c.id, c.voice_id)}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button size="icon-sm" variant="ghost" aria-label={`More for ${c.name}`} title="More">
                        <MoreHorizontalIcon />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {characters.length > 1 ? (
                        <DropdownMenuSub>
                          <DropdownMenuSubTrigger>
                            <MergeIcon />
                            Merge into
                          </DropdownMenuSubTrigger>
                          <DropdownMenuSubContent>
                            {characters
                              .filter((o) => o.id !== c.id)
                              .map((o) => (
                                <DropdownMenuItem key={o.id} onSelect={() => merge.mutate({ into: o.id, from: c.id })}>
                                  <CastDot color={o.color} />
                                  {o.name}
                                </DropdownMenuItem>
                              ))}
                          </DropdownMenuSubContent>
                        </DropdownMenuSub>
                      ) : null}
                      <DropdownMenuItem variant="destructive" onSelect={() => remove.mutate(c.id)} title="Their paragraphs go back to the narrator">
                        <Trash2Icon />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                {voicePicker(c.voice_id, (id) => update.mutate({ id: c.id, fields: { voice_id: id } }), `${c.name} voice`, "Narrator's voice")}
                <input
                  className="text-muted-foreground placeholder:text-muted-foreground/70 focus:text-foreground w-full bg-transparent text-xs outline-none"
                  aria-label={`${c.name} description`}
                  placeholder="Describe them: age, accent, temperament"
                  defaultValue={c.description ?? ""}
                  onBlur={(e) => {
                    const v = e.target.value.trim() || null;
                    if (v !== c.description) update.mutate({ id: c.id, fields: { description: v } });
                  }}
                  onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
                />
              </li>
            ))}
          </ul>
        )}
        <form
          className="text-muted-foreground focus-within:text-foreground flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (adding.trim()) create.mutate(adding.trim());
          }}
        >
          <PlusIcon className="size-4 shrink-0" aria-hidden="true" />
          <input
            className="placeholder:text-muted-foreground h-7 min-w-0 flex-1 bg-transparent text-sm outline-none"
            placeholder="Add a character"
            value={adding}
            onChange={(e) => setAdding(e.target.value)}
            aria-label="New character name"
          />
          {adding.trim() ? (
            <Button size="xs" variant="ghost" type="submit" disabled={create.isPending}>
              Add
            </Button>
          ) : null}
        </form>
      </PanelSection>

      <Dialog open={replacing} onOpenChange={setReplacing}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Replace a voice</DialogTitle>
            <DialogDescription>
              Every part that uses the first voice gets the second. Paragraphs already voiced are marked stale.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <PanelField label="Replace">
              <VoiceCombobox
                voices={allVoices.filter((v) => usedVoices.includes(v.id))}
                aria-label="Voice to replace"
                value={replaceFrom}
                onChange={setReplaceFrom}
                placeholder="A voice in this book"
                searchPlaceholder="Search voices"
                options={usedVoices.map((id) => ({ value: id, label: voiceName(id) ?? id }))}
              />
            </PanelField>
            <PanelField label="With">
              <VoiceCombobox
                voices={voices}
                aria-label="Replacement voice"
                value={replaceTo}
                onChange={setReplaceTo}
                placeholder="Any voice"
                searchPlaceholder="Search voices and models"
                options={voiceOptions(voices, allModels)}
              />
            </PanelField>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReplacing(false)}>
              Cancel
            </Button>
            <Button disabled={!replaceFrom || !replaceTo || replaceFrom === replaceTo || replace.isPending} onClick={() => replace.mutate()}>
              Replace
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

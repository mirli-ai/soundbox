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
import { count, getText, useText } from "@/i18n/app";
import { audiobookText } from "@/i18n/en/app/audiobook";
import { sharedText } from "@/i18n/en/app/shared";
import { fmt } from "@/i18n/format";
import { errorMessage } from "@/lib/api";
import { abk, useBook, useUpdateBook } from "@/lib/audiobook-queries";
import type { Character } from "@/lib/audiobook-types";

export function CastPanel({ bookId }: { bookId: string }) {
  const t = useText(audiobookText).cast;
  const shared = useText(sharedText);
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
  const onError =
    (
      what:
        | "detectFailed"
        | "suggestFailed"
        | "updateFailed"
        | "deleteFailed"
        | "addFailed"
        | "mergeFailed"
        | "replaceFailed",
    ) =>
    (e: unknown) =>
      toast.error(fmt(getText(audiobookText).cast[what], { error: errorMessage(e) }));

  const detect = useMutation({
    mutationFn: () => voiceApi.detect(bookId, { split_dialogue: split }),
    onSuccess: (r) => {
      refresh();
      const parts = [
        count(t.foundCharacters, r.characters.length),
        count(t.foundCast, r.cast),
        r.split ? count(t.foundSplit, r.split) : null,
        r.voices_applied ? count(t.foundVoices, r.voices_applied) : null,
      ].filter(Boolean);
      toast.success(fmt(t.found, { parts: parts.join(t.separator) }), { description: r.notes.join(" ") || undefined });
    },
    onError: onError("detectFailed"),
  });
  const suggest = useMutation({
    mutationFn: () => voiceApi.suggestVoices(bookId, true),
    onSuccess: (r) => {
      refresh();
      toast.success(r.applied ? count(t.suggested, r.applied) : t.nothingToSuggest);
    },
    onError: onError("suggestFailed"),
  });
  const update = useMutation({
    mutationFn: ({ id, fields }: { id: string; fields: Partial<Character> }) => voiceApi.updateCharacter(bookId, id, fields),
    onSuccess: refresh,
    onError: onError("updateFailed"),
  });
  const remove = useMutation({
    mutationFn: (id: string) => voiceApi.deleteCharacter(bookId, id),
    onSuccess: refresh,
    onError: onError("deleteFailed"),
  });
  const create = useMutation({
    mutationFn: (name: string) => voiceApi.createCharacter(bookId, { name }),
    onSuccess: () => {
      setAdding("");
      refresh();
    },
    onError: onError("addFailed"),
  });
  const merge = useMutation({
    mutationFn: ({ into, from }: { into: string; from: string }) => voiceApi.merge(bookId, into, [from]),
    onSuccess: (c) => {
      refresh();
      toast.success(fmt(t.merged, { name: c.name }));
    },
    onError: onError("mergeFailed"),
  });
  const replace = useMutation({
    mutationFn: () => voiceApi.replaceVoice(bookId, replaceFrom!, replaceTo!),
    onSuccess: (r) => {
      refresh();
      setReplacing(false);
      setReplaceFrom(null);
      setReplaceTo(null);
      const n = r.characters + (r.narrator ? 1 : 0);
      toast.success(n ? count(t.replaced, n) : t.nothingReplaced);
    },
    onError: onError("replaceFailed"),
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
      searchPlaceholder={t.searchVoicesAndModels}
      options={voiceOptions(voices, allModels, { none, current: value, currentName: voiceName(value) })}
    />
  );

  const previewButton = (key: string, characterId: string | null, voiceId: string | null) => (
    <Button
      size="icon-sm"
      variant="ghost"
      aria-label={t.previewLine}
      title={t.previewLine}
      disabled={!voiceId && !data.settings.narrator_voice_id}
      onClick={() => player.playJob(key, voiceApi.preview(bookId, characterId, voiceId))}
    >
      {player.active === key ? player.loading ? <Loader2Icon className="animate-spin" /> : <PauseIcon /> : <PlayIcon />}
    </Button>
  );

  return (
    <div>
      <PanelSection title={t.narrator}>
        <div className="flex items-center gap-1.5">
          {voicePicker(
            data.settings.narrator_voice_id,
            (id) => updateBook.mutate({ settings: { narrator_voice_id: id } }),
            t.narratorVoice,
            t.noVoice,
          )}
          {previewButton("narrator", null, data.settings.narrator_voice_id)}
        </div>
      </PanelSection>

      <PanelSection
        title={characters.length ? fmt(t.charactersCount, { count: characters.length }) : t.characters}
        action={
          <div className="flex items-center gap-0.5">
            <Button size="xs" variant="ghost" onClick={() => detect.mutate()} disabled={detect.isPending}>
              {detect.isPending ? <Loader2Icon className="animate-spin" /> : <ScanSearchIcon />}
              {t.detect}
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="icon-xs" variant="ghost" aria-label={t.moreForCast} title={t.more}>
                  <MoreHorizontalIcon />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64">
                <DropdownMenuItem onSelect={() => suggest.mutate()} disabled={suggest.isPending || characters.length === 0}>
                  <WandSparklesIcon />
                  {t.suggestVoices}
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setReplacing(true)} disabled={usedVoices.length === 0}>
                  <RepeatIcon />
                  {t.replaceVoiceChoose}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuCheckboxItem checked={split} onCheckedChange={(v) => setSplit(v === true)} onSelect={(e) => e.preventDefault()}>
                  {t.splitDialogue}
                </DropdownMenuCheckboxItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        }
      >
        {single && characters.length > 0 ? (
          <p className="text-muted-foreground text-xs">{t.singleCast}</p>
        ) : null}
        {characters.length === 0 ? (
          <p className="text-muted-foreground text-sm">{t.empty}</p>
        ) : (
          <ul className="divide-border/60 -my-1 divide-y">
            {characters.map((c) => (
              <li key={c.id} className="space-y-1.5 py-3">
                <div className="flex items-center gap-2">
                  <CastDot color={c.color} />
                  <span className="min-w-0 flex-1 truncate text-sm font-medium" title={c.aliases.length ? fmt(t.also, { names: c.aliases.join(", ") }) : undefined}>
                    {c.name}
                    {c.aliases.length ? <span className="text-muted-foreground ml-1.5 text-xs font-normal">{c.aliases.join(", ")}</span> : null}
                  </span>
                  {previewButton(c.id, c.id, c.voice_id)}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button size="icon-sm" variant="ghost" aria-label={fmt(t.moreFor, { name: c.name })} title={t.more}>
                        <MoreHorizontalIcon />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {characters.length > 1 ? (
                        <DropdownMenuSub>
                          <DropdownMenuSubTrigger>
                            <MergeIcon />
                            {t.mergeInto}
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
                      <DropdownMenuItem variant="destructive" onSelect={() => remove.mutate(c.id)} title={t.deleteHint}>
                        <Trash2Icon />
                        {shared.delete}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                {voicePicker(c.voice_id, (id) => update.mutate({ id: c.id, fields: { voice_id: id } }), fmt(t.voiceOf, { name: c.name }), t.narratorsVoice)}
                <input
                  className="text-muted-foreground placeholder:text-muted-foreground/70 focus:text-foreground w-full bg-transparent text-xs outline-none"
                  aria-label={fmt(t.descriptionOf, { name: c.name })}
                  placeholder={t.describe}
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
            placeholder={t.addCharacter}
            value={adding}
            onChange={(e) => setAdding(e.target.value)}
            aria-label={t.newName}
          />
          {adding.trim() ? (
            <Button size="xs" variant="ghost" type="submit" disabled={create.isPending}>
              {t.add}
            </Button>
          ) : null}
        </form>
      </PanelSection>

      <Dialog open={replacing} onOpenChange={setReplacing}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t.replaceVoice}</DialogTitle>
            <DialogDescription>
              {t.replaceAbout}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <PanelField label={t.replace}>
              <VoiceCombobox
                voices={allVoices.filter((v) => usedVoices.includes(v.id))}
                aria-label={t.voiceToReplace}
                value={replaceFrom}
                onChange={setReplaceFrom}
                placeholder={t.aVoiceInBook}
                searchPlaceholder={t.searchVoices}
                options={usedVoices.map((id) => ({ value: id, label: voiceName(id) ?? id }))}
              />
            </PanelField>
            <PanelField label={t.with}>
              <VoiceCombobox
                voices={voices}
                aria-label={t.replacement}
                value={replaceTo}
                onChange={setReplaceTo}
                placeholder={t.anyVoice}
                searchPlaceholder={t.searchVoicesAndModels}
                options={voiceOptions(voices, allModels)}
              />
            </PanelField>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReplacing(false)}>
              {shared.cancel}
            </Button>
            <Button disabled={!replaceFrom || !replaceTo || replaceFrom === replaceTo || replace.isPending} onClick={() => replace.mutate()}>
              {t.replaceButton}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

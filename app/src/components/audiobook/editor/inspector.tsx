/**
 * The editor's right column. With a paragraph selected: who reads it, its
 * lock and heading, its delivery, and (folded away) a model override. With
 * nothing selected: the chapter, its stats on one line, and its beds. The
 * cast and pronunciation panels from the voice area sit in their own tabs.
 * Every tab is built from `PanelSection`, so the column has one left edge
 * and hairlines between sections. "Open in timeline" is on the chapter
 * toolbar, so it is not repeated here.
 */

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { LockIcon, UnlockIcon } from "@/lib/icons";

import { BedsPanel } from "@/components/audiobook/beds";
import { CastPanel } from "@/components/audiobook/cast";
import { PronunciationPanel } from "@/components/audiobook/pronounce";
import { DeliveryControls } from "@/components/delivery-controls";
import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api, errorMessage } from "@/lib/api";
import {
  CHAPTER_KIND_LABELS,
  type BookDetail,
  type ChapterWithStats,
  type Paragraph,
} from "@/lib/audiobook-api";
import { abk, useUpdateChapter, useUpdateParagraph } from "@/lib/audiobook-queries";
import type { ChapterKind } from "@/lib/audiobook-types";
import { formatDuration } from "@/lib/format";
import { useStory } from "@/lib/queries";
import { toast } from "sonner";

import { characterById } from "./cast-colors";
import { CastDot } from "./character-chip";
import { PanelField, PanelRow, PanelSection } from "./panel-section";
import { StatusBadge } from "./paragraph-row";
import type { BookOps } from "./use-book-ops";
import { resolveModel, useTts } from "./use-tts";

const VOICE_MODEL = "__voice__";
const NARRATOR = "__narrator__";

function ParagraphInspector({
  book,
  chapter,
  paragraph,
  number,
  ops,
}: {
  book: BookDetail;
  chapter: ChapterWithStats;
  paragraph: Paragraph;
  /** 1-based, among the chapter's paragraphs (beds on other tracks aren't counted). */
  number: number;
  ops: BookOps;
}) {
  const qc = useQueryClient();
  const tts = useTts();
  const story = useStory(chapter.story_id);
  const update = useUpdateParagraph(book.id, chapter.id);
  const character = characterById(book.characters, paragraph.character_id);
  const modelId = resolveModel({
    paragraphModel: paragraph.model_id,
    characterModel: character?.model_id ?? null,
    multiCast: book.settings.cast_mode === "multi",
    bookModel: book.settings.model_id,
    voiceId: paragraph.voice_id,
    voices: tts.allVoices,
    models: tts.models,
  });
  const model = tts.models.find((m) => m.id === modelId);
  const voice = tts.allVoices.find((v) => v.id === paragraph.voice_id);

  const delivery = useMutation({
    mutationFn: (options: Record<string, string>) =>
      api.updateSegment(chapter.story_id, paragraph.id, { request_options: options }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: abk.paragraphs(book.id, chapter.id) }),
    onError: (err) => toast.error("Could not save the delivery", { description: errorMessage(err) }),
  });

  return (
    <div>
      <PanelSection title={`Paragraph ${number}`} action={<StatusBadge status={paragraph.status} />}>
        <PanelField
          label="Read by"
          hint={
            <>
              {voice?.name ?? "No voice set"}
              {modelId ? ` · ${model?.name ?? `${modelId}, which is not installed`}` : " · no text-to-speech model is installed"}
              {book.settings.cast_mode === "single" && character ? " · single cast, so the narrator reads it" : ""}
            </>
          }
        >
          <Combobox
            aria-label="Read by"
            value={paragraph.character_id ?? NARRATOR}
            onChange={(v) => void ops.cast([paragraph], v === NARRATOR ? null : v)}
            searchPlaceholder="Search the cast"
            options={[
              { value: NARRATOR, label: "Narrator", icon: <CastDot color={0} /> },
              ...book.characters.map((c) => ({
                value: c.id,
                label: c.name,
                icon: <CastDot color={c.color} />,
                keywords: c.aliases.join(" "),
              })),
            ]}
          />
        </PanelField>
        <div>
          <PanelRow>
            Locked
            <Switch checked={paragraph.locked} onCheckedChange={(locked) => void ops.setLocked([paragraph], locked)} />
          </PanelRow>
          <PanelRow>
            Chapter heading
            <Switch
              checked={paragraph.is_heading}
              onCheckedChange={(is_heading) => update.mutate({ id: paragraph.id, patch: { is_heading } })}
            />
          </PanelRow>
        </div>
      </PanelSection>

      <PanelSection title="Delivery">
        {model ? (
          <DeliveryControls
            params={model.params}
            value={paragraph.request_options}
            inherited={story.data?.request_options ?? {}}
            inheritedFrom="book"
            disabled={paragraph.locked || delivery.isPending}
            onChange={(next) => delivery.mutate(next)}
          />
        ) : (
          <p className="text-muted-foreground text-sm">Install a text-to-speech model to set how this paragraph is read.</p>
        )}
        {/* A voice reads on the model it was made on; overriding that is rare,
            so it folds away. */}
        <details className="group" open={paragraph.model_id ? true : undefined}>
          <summary className="text-muted-foreground hover:text-foreground cursor-pointer text-xs select-none">
            Model{paragraph.model_id ? " · overridden" : ""}
          </summary>
          <div className="mt-2">
            <PanelField
              label="Model for this paragraph"
              hint={
                paragraph.model_id
                  ? "A cloned voice may not sound like itself on another model."
                  : "Change this only for a line the voice's model gets wrong."
              }
            >
              <Combobox
                aria-label="Model for this paragraph"
                value={paragraph.model_id ?? VOICE_MODEL}
                onChange={(v) => update.mutate({ id: paragraph.id, patch: { model_id: v === VOICE_MODEL ? null : v } })}
                searchPlaceholder="Search models"
                options={[
                  { value: VOICE_MODEL, label: "The voice's own model" },
                  ...tts.models.map((m) => ({ value: m.id, label: m.name })),
                ]}
              />
            </PanelField>
          </div>
        </details>
      </PanelSection>
    </div>
  );
}

function ChapterInspector({ book, chapter }: { book: BookDetail; chapter: ChapterWithStats }) {
  const update = useUpdateChapter(book.id);
  const s = chapter.stats;
  const kinds = Object.keys(CHAPTER_KIND_LABELS) as ChapterKind[];
  return (
    <div>
      <PanelSection>
        <h3 className="truncate text-sm font-medium">{chapter.title}</h3>
        {/* One line of readouts, not a grid of tiles. */}
        <p className="readout text-muted-foreground leading-relaxed">
          {s.voiced}/{s.paragraphs} voiced
          {s.locked ? ` · ${s.locked} locked` : ""}
          {s.duration_s > 0 ? ` · ${formatDuration(s.duration_s)}` : ""} · {s.characters.toLocaleString()} characters
        </p>
        <PanelField label="Kind">
          <Combobox
            aria-label="Chapter kind"
            value={chapter.kind}
            onChange={(kind) => update.mutate({ id: chapter.id, patch: { kind: kind as ChapterKind } })}
            searchPlaceholder="Search kinds"
            options={kinds.map((k) => ({ value: k, label: CHAPTER_KIND_LABELS[k] }))}
          />
        </PanelField>
        <PanelRow>
          Include in render and export
          <Switch checked={chapter.included} onCheckedChange={(included) => update.mutate({ id: chapter.id, patch: { included } })} />
        </PanelRow>
      </PanelSection>
      <BedsPanel bookId={book.id} chapterId={chapter.id} />
    </div>
  );
}

export function Inspector({
  book,
  chapter,
  paragraph,
  paragraphNumber,
  selectedCount,
  onLockSelection,
  ops,
}: {
  book: BookDetail;
  chapter: ChapterWithStats | null;
  paragraph: Paragraph | null;
  selectedCount: number;
  onLockSelection: (locked: boolean) => void;
  ops: BookOps;
  paragraphNumber: number;
}) {
  return (
    <Tabs defaultValue="inspect" className="flex min-h-0 flex-1 flex-col gap-0">
      <TabsList className="mx-4 mt-3 w-auto">
        <TabsTrigger value="inspect" data-tour="ab-tab-inspect">
          Inspect
        </TabsTrigger>
        <TabsTrigger value="cast" data-tour="ab-tab-cast">
          Cast
        </TabsTrigger>
        <TabsTrigger value="pronounce" data-tour="ab-tab-pronounce">
          Pronounce
        </TabsTrigger>
      </TabsList>
      <TabsContent value="inspect" className="min-h-0 flex-1 overflow-y-auto">
        {selectedCount > 1 ? (
          <div className="space-y-3 p-4">
            <h3 className="text-sm font-medium">{selectedCount} paragraphs selected</h3>
            <p className="text-muted-foreground text-sm">
              Use the bar above the paragraphs to assign a character, or lock them all.
            </p>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => onLockSelection(true)}>
                <LockIcon />
                Lock
              </Button>
              <Button size="sm" variant="outline" onClick={() => onLockSelection(false)}>
                <UnlockIcon />
                Unlock
              </Button>
            </div>
          </div>
        ) : paragraph && chapter ? (
          <ParagraphInspector
            book={book}
            chapter={chapter}
            paragraph={paragraph}
            number={paragraphNumber}
            ops={ops}
          />
        ) : chapter ? (
          <ChapterInspector book={book} chapter={chapter} />
        ) : null}
      </TabsContent>
      <TabsContent value="cast" className="min-h-0 flex-1 overflow-y-auto">
        <CastPanel bookId={book.id} />
        <SlotPlaceholder>Characters and their voices appear here.</SlotPlaceholder>
      </TabsContent>
      <TabsContent value="pronounce" className="min-h-0 flex-1 overflow-y-auto">
        <PronunciationPanel bookId={book.id} />
        <SlotPlaceholder>The pronunciation dictionary appears here.</SlotPlaceholder>
      </TabsContent>
    </Tabs>
  );
}

/** Shown under a slot, and hidden by CSS once the slot renders anything. */
function SlotPlaceholder({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-muted-foreground p-4 text-sm [&:not(:only-child)]:hidden">
      {children}
    </p>
  );
}

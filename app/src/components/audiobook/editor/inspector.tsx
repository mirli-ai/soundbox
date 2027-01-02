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
import { count, useText } from "@/i18n/app";
import { audiobookText } from "@/i18n/en/app/audiobook";
import { audiobookEditorText } from "@/i18n/en/app/audiobook-editor";
import { fmt } from "@/i18n/format";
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
  const all = useText(audiobookEditorText);
  const t = all.inspector;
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
    onError: (err) => toast.error(t.deliveryFailed, { description: errorMessage(err) }),
  });

  return (
    <div>
      <PanelSection title={fmt(t.paragraph, { number })} action={<StatusBadge status={paragraph.status} />}>
        <PanelField
          label={all.readBy}
          hint={
            <>
              {voice?.name ?? t.noVoice}
              {modelId ? ` · ${model?.name ?? fmt(t.modelNotInstalled, { model: modelId })}` : ` · ${t.noModel}`}
              {book.settings.cast_mode === "single" && character ? ` · ${t.singleCast}` : ""}
            </>
          }
        >
          <Combobox
            aria-label={all.readBy}
            value={paragraph.character_id ?? NARRATOR}
            onChange={(v) => void ops.cast([paragraph], v === NARRATOR ? null : v)}
            searchPlaceholder={t.searchCast}
            options={[
              { value: NARRATOR, label: all.narrator, icon: <CastDot color={0} />, keywords: audiobookEditorText.en.narrator },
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
            {t.locked}
            <Switch checked={paragraph.locked} onCheckedChange={(locked) => void ops.setLocked([paragraph], locked)} />
          </PanelRow>
          <PanelRow>
            {all.chapterHeading}
            <Switch
              checked={paragraph.is_heading}
              onCheckedChange={(is_heading) => update.mutate({ id: paragraph.id, patch: { is_heading } })}
            />
          </PanelRow>
        </div>
      </PanelSection>

      <PanelSection title={t.delivery}>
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
          <p className="text-muted-foreground text-sm">{t.deliveryNoModel}</p>
        )}
        {/* A voice reads on the model it was made on; overriding that is rare,
            so it folds away. */}
        <details className="group" open={paragraph.model_id ? true : undefined}>
          <summary className="text-muted-foreground hover:text-foreground cursor-pointer text-xs select-none">
            {paragraph.model_id ? t.modelOverridden : t.model}
          </summary>
          <div className="mt-2">
            <PanelField
              label={t.modelForParagraph}
              hint={
                paragraph.model_id
                  ? t.overriddenHint
                  : t.modelHint
              }
            >
              <Combobox
                aria-label={t.modelForParagraph}
                value={paragraph.model_id ?? VOICE_MODEL}
                onChange={(v) => update.mutate({ id: paragraph.id, patch: { model_id: v === VOICE_MODEL ? null : v } })}
                searchPlaceholder={t.searchModels}
                options={[
                  { value: VOICE_MODEL, label: t.voicesOwnModel },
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
  const t = useText(audiobookEditorText).inspector;
  const kindNames = useText(audiobookText).kinds;
  const update = useUpdateChapter(book.id);
  const s = chapter.stats;
  const kinds = Object.keys(CHAPTER_KIND_LABELS) as ChapterKind[];
  return (
    <div>
      <PanelSection>
        <h3 className="truncate text-sm font-medium">{chapter.title}</h3>
        {/* One line of readouts, not a grid of tiles. */}
        <p className="readout text-muted-foreground leading-relaxed">
          {count(t.voiced, s.paragraphs, { voiced: s.voiced })}
          {s.locked ? ` · ${count(t.lockedCount, s.locked)}` : ""}
          {s.duration_s > 0 ? ` · ${formatDuration(s.duration_s)}` : ""} · {count(t.characters, s.characters)}
        </p>
        <PanelField label={t.kind}>
          <Combobox
            aria-label={t.chapterKind}
            value={chapter.kind}
            onChange={(kind) => update.mutate({ id: chapter.id, patch: { kind: kind as ChapterKind } })}
            searchPlaceholder={t.searchKinds}
            options={kinds.map((k) => ({ value: k, label: kindNames[k], keywords: CHAPTER_KIND_LABELS[k] }))}
          />
        </PanelField>
        <PanelRow>
          {t.include}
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
  const all = useText(audiobookEditorText);
  const t = all.inspector;
  return (
    <Tabs defaultValue="inspect" className="flex min-h-0 flex-1 flex-col gap-0">
      <TabsList className="mx-4 mt-3 w-auto">
        <TabsTrigger value="inspect" data-tour="ab-tab-inspect">
          {t.tabs.inspect}
        </TabsTrigger>
        <TabsTrigger value="cast" data-tour="ab-tab-cast">
          {t.tabs.cast}
        </TabsTrigger>
        <TabsTrigger value="pronounce" data-tour="ab-tab-pronounce">
          {t.tabs.pronounce}
        </TabsTrigger>
      </TabsList>
      <TabsContent value="inspect" className="min-h-0 flex-1 overflow-y-auto">
        {selectedCount > 1 ? (
          <div className="space-y-3 p-4">
            <h3 className="text-sm font-medium">{count(t.selected, selectedCount)}</h3>
            <p className="text-muted-foreground text-sm">
              {t.selectedHint}
            </p>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => onLockSelection(true)}>
                <LockIcon />
                {all.lock}
              </Button>
              <Button size="sm" variant="outline" onClick={() => onLockSelection(false)}>
                <UnlockIcon />
                {all.unlock}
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
        <SlotPlaceholder>{t.castPlaceholder}</SlotPlaceholder>
      </TabsContent>
      <TabsContent value="pronounce" className="min-h-0 flex-1 overflow-y-auto">
        <PronunciationPanel bookId={book.id} />
        <SlotPlaceholder>{t.pronouncePlaceholder}</SlotPlaceholder>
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

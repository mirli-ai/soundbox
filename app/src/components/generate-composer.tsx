/**
 * The Generate composer — pinned to the bottom of the session, and the anchor
 * of the whole page.
 *
 * Everything that used to be a labelled field in a right-hand column lives here
 * as a compact pill: a trigger that states the *current value* ("5.0s", "100
 * steps", "seed locked"), opening a popover with the actual control. The value
 * being on the trigger is the point — you can read the whole request off one
 * row without opening anything.
 *
 * Two rules survive from the old form and must keep surviving:
 *   1. A pill for a parameter the selected model does not support is not
 *      rendered at all. Showing an input whose value the backend discards is
 *      worse than showing nothing.
 *   2. The model picker states the licence, in the picker and on the composer,
 *      because "can I ship this?" is the most consequential fact about a model
 *      and it must not be a click away.
 *
 * Rule 1 is also what lets a text-to-speech model live here. On a "tts" model
 * the box stops being a description of a sound and becomes the words to speak,
 * so its placeholder says so; Duration and Variations disappear entirely
 * (/api/speak takes neither — a read is as long as its script), a voice picker
 * appears, and everything else the model genuinely supports stays exactly where
 * it was. Nothing is greyed out and nothing is relabelled to mean two things.
 */

import { BrowserLoadButton, BrowserModelPicker, needsBrowserLoad } from "@/components/model-shared";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpIcon,
  ClockIcon,
  CpuIcon,
  DicesIcon,
  FolderIcon,
  GaugeIcon,
  LayersIcon,
  ChevronDownIcon,
  LockIcon,
  LockOpenIcon,
  BanIcon,
  MicIcon,
  SlidersHorizontalIcon,
  SparklesIcon,
  SquareIcon,
  TagIcon,
  Undo2Icon,
  UserRoundIcon,
  RepeatIcon,
} from "@/lib/icons";

import { Button } from "@/components/ui/button";
import { LoadingVerb } from "@/components/loading-verb";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

import { ModelStatusPill } from "@/components/model-status";
import { focusPrompt } from "@/lib/focus-prompt";
import { FitRegionSwitch } from "@/components/fit-region-switch";
import { type RegionFit, fitLength } from "@/lib/fit-region";
import { LicenseChip } from "@/components/license-badge";
import { SpeechTagMenu, UnsupportedTags } from "@/components/speech-tag-menu";
import { unsupportedTags } from "@/lib/speech-tags";
import { VoiceAvatar } from "@/components/voice-avatar";
import { VoiceFilterBar } from "@/components/voice-filters";
import { matchesFacets, type AttributeFilter } from "@/lib/voice-attributes";
import { PHASE_LABEL } from "@/components/pending-sound-row";
import { formatDuration } from "@/lib/format";
import type { Job, Model, Project, Voice } from "@/lib/api";
import { BlockerNote } from "@/components/blocker-note";
import type { ComposerBlocker } from "@/lib/composer-blocker";
import { NOT_READY } from "@/lib/model-ready";
import { canLoop } from "@/lib/loops";
import { clampDuration, type ComposerSettings } from "@/lib/session-store";
import { cn } from "@/lib/utils";
import { NewProjectRow } from "@/components/new-project-row";
import { useText } from "@/i18n/app";
import { createText } from "@/i18n/en/app/create";
import { fmt, rich } from "@/i18n/format";

/* ------------------------------------------------------------------ pills */

/**
 * Spreads `...rest` onto a real <button>, which is what lets it be used as
 * `<PopoverTrigger asChild>` — Radix's Slot clones this element and needs its
 * props (aria-expanded, onClick, ref) to land on something focusable.
 */
function Pill({
  icon: Icon,
  named,
  leading,
  label,
  value,
  active,
  ariaLabel,
  className,
  ...rest
}: {
  icon: React.ComponentType<{ className?: string }>;
  /** Rendered in the icon's place when the pill has something more specific
   *  to show than its category glyph — the chosen voice's avatar, where the
   *  generic person icon would say only "this pill is about voices". The icon
   *  stays the fallback, so a pill with nothing picked is unchanged. */
  leading?: React.ReactNode;
  label: string;
  value: string;
  active?: boolean;
  /** Show the setting's name too, when its value alone says too little. */
  named?: boolean;
  ariaLabel: string;
} & React.ComponentProps<"button">) {
  const t = useText(createText).composer;
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      aria-label={ariaLabel}
      className={cn(
        "text-muted-foreground hover:text-foreground h-7 shrink-0 rounded-full px-2.5 font-normal",
        active && "text-foreground bg-muted",
        className,
      )}
      {...rest}
    >
      {leading ?? <Icon className="size-3.5 shrink-0" aria-hidden="true" />}
      <span className="sr-only" data-named={named || undefined}>{fmt(t.pill, { label })} </span>
      <span className="tabular-nums">{value}</span>
    </Button>
  );
}

/** Popover section heading — a Label without a control to point at. */
function PopHeading({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-foreground mb-2 text-xs font-semibold tracking-tight">{children}</p>
  );
}

/** Fixed display order for the model picker's category tabs. A category
 *  only gets a tab when at least one reported model actually has it —
 *  "Utility" (stem separation etc.) stays hidden unless the backend exposes
 *  one, same as any other category would if the catalog shrank to nothing. */
const CATEGORY_ORDER: Model["category"][] = ["sfx", "music", "voice", "utility"];

/* --------------------------------------------------------------- composer */

interface ComposerProps {
  settings: ComposerSettings;
  onChange: (patch: Partial<ComposerSettings>) => void;
  models: Model[] | undefined;
  modelsLoading: boolean;
  model: Model | undefined;
  running: boolean;
  /** The last-submitted job while it is in flight, so the button can name
   *  its stage and the card edge can show its progress. Null when idle. */
  job: Job | null;
  /** The one reason a submit would not go through, or null. Rendered as a
   *  sentence with a link above the controls — never as a bare disabled
   *  button, which says that something is wrong and nothing about what. */
  blocker: ComposerBlocker | null;
  onSubmit: () => void;
  /**
   * Laid out for the Create panel: a tall prompt field, the settings as a
   * two-column grid of labelled fields, and a full-width Generate pinned to
   * the panel's foot. The default is the one-line bar the phone layout and
   * the Generate page use.
   */
  panel?: boolean;
  /** The kind of sound the page makes: what the box asks for with no model. */
  kind?: Model["category"];
  /** Part of a page with its own keys, such as the studio: it doesn't take the
   *  focus, and Ctrl+Enter isn't offered. */
  embedded?: boolean;
  /** The button's word, where a take does more than land in the library. */
  submitLabel?: string;
  /** Offer to make the sound fit a region marked on the timeline. */
  fit?: RegionFit;
  onCancel: () => void;
  /** Estimated wall time for this request, or null when we genuinely do not
   *  know. Never guessed — see `estimateDurationS` in the Generate route. */
  estimateS: number | null;
  estimateNote: string | null;
  /** For the project picker — same list `app-sidebar.tsx` shows. */
  projects?: Project[];
  /** The project the current session is filed in (or will be, once it
   *  exists), or null for "no project". */
  projectId?: string | null;
  /** Omit to hide the picker, where a take already has a place to go. */
  onChangeProject?: (id: string | null) => void;
  /** Saved voices this model can actually be driven with — already filtered
   *  by the session hook, since the builtin/clone rule is a backend constraint
   *  rather than a presentation choice. Empty for a non-tts model. */
  voices: Voice[];
  /** The chosen voice, or null for the model's own default. */
  voiceId: string | null;
  onChangeVoice: (id: string | null) => void;
  /** Local prompt-assistant affordance — a no-op shape (enabled: false) when
   *  the assistant is off, so the composer never has to check anywhere else. */
  enhance: {
    enabled: boolean;
    pending: boolean;
    error: string | null;
    variations: string[];
    canUndo: boolean;
    run: (n?: number) => void;
    apply: (text: string) => void;
    undo: () => void;
  };
  /** Writes a full lyric sheet into the Lyrics box — a different skill from
   *  `enhance` above (structure tags, syllable-balanced lines), not the same
   *  rewrite applied to a different field. */
  lyricsAssist: {
    enabled: boolean;
    pending: boolean;
    error: string | null;
    write: () => void;
  };
}

export function GenerateComposer({
  panel = false,
  kind,
  embedded = false,
  submitLabel,
  fit,
  settings,
  onChange,
  models,
  modelsLoading,
  model,
  running,
  job,
  blocker,
  onSubmit,
  onCancel,
  estimateS,
  estimateNote,
  projects,
  projectId = null,
  onChangeProject,
  voices,
  voiceId,
  onChangeVoice,
  enhance,
  lyricsAssist,
}: ComposerProps) {
  const t = useText(createText).composer;
  const [modelsOpen, setModelsOpen] = useState(false);
  const [projectsOpen, setProjectsOpen] = useState(false);
  const [voicesOpen, setVoicesOpen] = useState(false);
  const [tagDraft, setTagDraft] = useState("");
  const [variationsOpen, setVariationsOpen] = useState(false);

  /** A read, not a generation. Drives the wording and which pills exist. */
  const isTts = model ? model.task === "tts" : kind === "voice";
  const promptRef = useRef<HTMLTextAreaElement>(null);
  const isSynth = model?.id === "mirli-synth-fx";
  const stableAudio = isSynth ? models?.find(m => m.id === "webgpu-stable-audio-open-small") : undefined;

  /** Categories with at least one model, in the fixed display order. */
  const availableCategories = useMemo(() => {
    const present = new Set((models ?? []).map((m) => m.category));
    return CATEGORY_ORDER.filter((c) => present.has(c));
  }, [models]);

  const [activeCategory, setActiveCategory] = useState<Model["category"]>(
    model?.category ?? "sfx",
  );

  // Resyncs the tab to the selected model's category when the selection
  // changes from elsewhere (a replayed turn, a deep link) — but only then,
  // as an effect keyed on the model's id rather than every render. Folding
  // this into effectiveCategory below instead made model.category win on
  // every render, which made the tabs themselves unclickable: a click set
  // activeCategory, but the controlled Tabs' value snapped right back to
  // model.category before the next paint.
  useEffect(() => {
    if (model) setActiveCategory(model.category);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only the model's identity should retrigger this, not every field on it
  }, [model?.id]);

  const effectiveCategory = useMemo<Model["category"]>(() => {
    if (availableCategories.includes(activeCategory)) return activeCategory;
    return availableCategories[0] ?? "sfx";
  }, [activeCategory, availableCategories]);

  const modelsInCategory = useMemo(
    () => (models ?? []).filter((m) => m.category === effectiveCategory),
    [models, effectiveCategory],
  );

  const tagLabel = settings.tags.length ? `${settings.tags.length}` : t.none;

  const commitTags = (raw: string) =>
    onChange({
      tags: raw
        .split(/[,，]/)
        .map((t) => t.trim())
        .filter(Boolean),
    });

  const durationMax = model?.max_duration_s ?? 30;
  /** The region's length, when the sound is made to fit it. */
  const fitS = fitLength(settings, model, fit);
  const duration = (fitS ?? settings.duration).toFixed(1);

  /** Model id → name, for the voice rows' subtitles. */
  const modelNames = useMemo(
    () => new Map((models ?? []).map((m) => [m.id, m.name])),
    [models],
  );

  const modelLabel = useMemo(() => {
    if (model) return model.name;
    if (modelsLoading) return t.loading;
    return t.noModel;
  }, [model, modelsLoading, t]);

  /* --------------------------------------------------------- button */

  /** What the Generate button says. Idle: the verb. Running: the stage of
   *  the last-submitted job, with its percentage once the model is actually
   *  rendering — the same words `PendingSoundRow` uses for the same job, so
   *  the button and the row above it never disagree about what is going on.
   *  The button keeps a fixed width so none of these changes shifts the
   *  pills beside it. */
  const verb = submitLabel ?? (isTts ? t.speak : t.generate);
  const stageLabel = (() => {
    if (!running) return verb;
    if (!job) return t.queued;
    const base = PHASE_LABEL[job.phase] ?? job.phase;
    if (job.phase === "generating" && job.progress > 0) {
      return `${base} ${Math.round(job.progress * 100)}%`;
    }
    return base;
  })();

  /** 0–100 for the strip along the card's bottom edge; null while the job is
   *  queued or has reported nothing yet, which renders an indeterminate pulse
   *  rather than an empty bar pretending to be at zero. */
  const stripPercent =
    running && job && job.status === "running" && job.progress > 0
      ? Math.min(100, Math.round(job.progress * 100))
      : null;

  /** The button's click when blocked: focus the box when the box is the fix,
   *  otherwise nothing — the sentence above already says where to go. */
  const handleSubmit = () => {
    if (blocker) {
      if (blocker.focusPrompt) focusPrompt();
      return;
    }
    onSubmit();
  };

  /* ------------------------------------------------------------- voices */

  /** Resolved once: the trigger's label, its aria-label and its avatar are
   *  three views of the same lookup. */
  const defaultVoice = model?.browser_bytes && isTts
    ? voices.find(v => v.model_id === model.id && (!model.voice_ids.length || v.id === model.voice_ids[0]))
    : undefined;
  const chosenVoice = voices.find((v) => v.id === voiceId) ?? defaultVoice;
  const [voiceFilter, setVoiceFilter] = useState<AttributeFilter>({});

  /** The voice list, as the popover body the top-left trigger opens on a
   *  text-to-speech model. Each row names the model the voice speaks
   *  through, because picking the voice is what picks it — the subtitle is
   *  the only place that consequence is visible now the model has no control
   *  of its own here. */
  const voicePicker = (
    <PopoverContent className="w-72 p-1.5">
      <PopHeading>
        <span className="px-1.5">{t.voice}</span>
      </PopHeading>
      <VoiceFilterBar voices={voices} filter={voiceFilter} onChange={setVoiceFilter} className="mb-1.5 px-1.5" />
      <ul className="max-h-72 space-y-0.5 overflow-y-auto">
        {/* A cloning-only family (Chatterbox, Fish Audio, IndexTTS2, …) has
            no default voice behind this option — offering it just forwards a
            request audio.cpp is guaranteed to reject. */}
        {!defaultVoice && !model?.requires_voice_reference && (
          <li>
            <button
              type="button"
              aria-current={voiceId === null}
              onClick={() => {
                onChangeVoice(null);
                setVoicesOpen(false);
              }}
              className={cn(
                "hover:bg-muted focus-visible:ring-ring/50 w-full rounded-lg px-2 py-1.5 text-left text-sm outline-none focus-visible:ring-3",
                voiceId === null && "bg-muted font-medium",
              )}
            >
              <span className="block">{t.modelDefault}</span>
              {model && (
                <span className="text-muted-foreground block truncate text-xs">
                  {model.name}
                </span>
              )}
            </button>
          </li>
        )}
        {voices.filter((v) => matchesFacets(v, voiceFilter)).map((v) => (
          <li key={v.id}>
            <button
              type="button"
              aria-current={v.id === chosenVoice?.id}
              onClick={() => {
                onChangeVoice(v.id);
                setVoicesOpen(false);
              }}
              className={cn(
                "hover:bg-muted focus-visible:ring-ring/50 flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm outline-none focus-visible:ring-3",
                v.id === chosenVoice?.id && "bg-muted font-medium",
              )}
            >
              <VoiceAvatar voice={v} className="size-6 shrink-0 rounded-full" />
              <span className="min-w-0 flex-1">
                <span className="block truncate">{v.name}</span>
                <span className="text-muted-foreground block truncate text-xs font-normal">
                  {modelNames.get(v.model_id ?? "") ?? t.anyModel}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <p className="text-muted-foreground mt-1.5 px-1.5 text-xs leading-relaxed">
        {model?.browser_bytes ? t.voicePicksModel : voices.length === 0
          ? model?.requires_voice_reference
            ? t.voiceNeeded
            : t.noVoices
          : t.voiceCarriesModel}
      </p>
    </PopoverContent>
  );

  return (
    <div
      className={cn(
        panel
          ? cn("relative flex flex-col gap-3", embedded ? "flex-1" : "min-h-full")
          : "bg-card ring-foreground/10 relative rounded-2xl p-2 shadow-lg ring-1 focus-within:ring-ring/40 transition-shadow",
      )}
    >
      {model?.browser_bytes && models && (
        <BrowserModelPicker id="composer-model" models={models} model={model} onSelect={id => {
          if (id === model.id) return;
          if (isTts) onChangeVoice(null);
          onChange({ modelId: id });
        }} />
      )}
      {isSynth && (
        <p id="synth-scope" className="text-muted-foreground px-1 text-xs leading-relaxed">
          {stableAudio
            ? rich(t.synthSwitch, {
                switch: (c) => (
                  <button type="button" className="text-foreground underline underline-offset-2"
                    onClick={() => onChange({ modelId: stableAudio.id })}>
                    {c}
                  </button>
                ),
              })
            : t.synthOnly}
        </p>
      )}
      {/* One textarea for both tasks, relabelled — not two. It carries the
          autofocus, the Ctrl/Cmd+Enter hint and the id that "reuse these
          settings" focuses, and a second copy would have to keep all of that
          in sync for no gain. */}
      <Label htmlFor="prompt" className="sr-only">
        {isTts ? t.script : t.prompt}
      </Label>
      <div className={cn("relative", panel && "bg-field ring-border focus-within:ring-ring/40 rounded-lg ring-1")}>
        <Textarea
          id="prompt"
          ref={promptRef}
          value={settings.prompt}
          onChange={(e) => onChange({ prompt: e.target.value })}
          placeholder={
            isTts
              ? t.scriptPlaceholder
              : isSynth
                ? t.synthPlaceholder
                : (model?.category ?? kind) === "music"
                  ? t.musicPlaceholder
                  : t.promptPlaceholder
          }
          rows={2}
          autoFocus={!embedded}
          aria-describedby={[isSynth && "synth-scope", !embedded && "composer-hint"].filter(Boolean).join(" ") || undefined}
          className={cn(
            "max-h-44 min-h-[3.25rem] resize-none overflow-y-auto border-transparent bg-transparent px-2.5 pt-10 pb-2 text-base leading-relaxed shadow-none placeholder:text-muted-foreground focus-visible:border-transparent focus-visible:ring-0 dark:bg-transparent",
            enhance.enabled && !isTts && "pr-16",
            isTts && "pr-10",
            panel && "min-h-44 max-h-80",
          )}
        />
        {isTts && !model?.browser_bytes && (
          <UnsupportedTags
            tags={unsupportedTags(settings.prompt, model?.performance_tags, model?.family)}
            className="px-2.5 pb-1.5"
          />
        )}

        {/* --------------------------------------------- model / voice */}
        {/* Pinned to the textarea's own top-left corner — whatever this slot
            holds is the first thing you set, so it reads first, opposite the
            enhance control.

            On a text-to-speech model the thing you set is the *voice*, not
            the model: every voice names the model it speaks through (see
            `AddVoiceDialog`), so picking "Ada" picks her family too and a
            second control for it would only let you put the two out of
            step. The model picker takes this slot everywhere else. */}
        <div className="absolute top-1.5 left-1.5">
        {isTts ? (
          <Popover open={voicesOpen} onOpenChange={setVoicesOpen}>
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label={
                  chosenVoice
                    ? fmt(t.voiceNamed, { name: chosenVoice.name })
                    : t.voiceDefault
                }
                className="text-foreground hover:bg-muted h-7 max-w-[14rem] shrink-0 rounded-full px-2.5 font-medium"
              >
                {chosenVoice ? (
                  <VoiceAvatar voice={chosenVoice} className="size-4 shrink-0 rounded-full" />
                ) : (
                  <UserRoundIcon className="size-3.5 shrink-0" aria-hidden="true" />
                )}
                <span className="truncate">{chosenVoice?.name ?? t.defaultVoice}</span>
              </Button>
            </PopoverTrigger>
            {voicePicker}
          </Popover>
        ) : model?.browser_bytes ? null : modelsLoading && !model ? (
          <Skeleton className="h-7 w-40 shrink-0 rounded-full" />
        ) : (
          <Popover open={modelsOpen} onOpenChange={setModelsOpen}>
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label={fmt(t.modelNamed, { name: modelLabel })}
                className="text-foreground hover:bg-muted h-7 max-w-[12rem] shrink-0 rounded-full px-2.5 font-medium"
              >
                <CpuIcon className="size-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{modelLabel}</span>
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[min(24rem,calc(100vw-1.5rem))] p-1.5">
              <PopHeading>
                <span className="px-1.5">{t.model}</span>
              </PopHeading>
              {!models?.length ? (
                <p className="text-muted-foreground px-1.5 pb-1.5 text-sm">
                  {t.noModels}
                </p>
              ) : (
                <>
                  {availableCategories.length > 1 && (
                    <Tabs
                      value={effectiveCategory}
                      onValueChange={(v) => setActiveCategory(v as Model["category"])}
                      className="mb-1.5 px-1.5"
                    >
                      <TabsList className="w-full">
                        {availableCategories.map((c) => (
                          <TabsTrigger key={c} value={c}>
                            {t.categories[c]}
                          </TabsTrigger>
                        ))}
                      </TabsList>
                    </Tabs>
                  )}
                  {modelsInCategory.length === 0 ? (
                    <p className="text-muted-foreground px-1.5 pb-1.5 text-sm">
                      {t.noModelsIn[effectiveCategory]}
                    </p>
                  ) : (
                <ul className="max-h-80 space-y-0.5 overflow-y-auto">
                  {modelsInCategory.map((e) => (
                    <li
                      key={e.id}
                      className={cn("hover:bg-muted relative rounded-lg px-2 py-2", e.id === settings.modelId && "bg-muted")}
                    >
                      {/* The button covers the row; the licence badge sits over it. */}
                      <button
                        type="button"
                        aria-current={e.id === settings.modelId}
                        onClick={() => {
                          onChange({ modelId: e.id });
                          setModelsOpen(false);
                        }}
                        className="focus-visible:after:ring-ring/50 w-full text-left outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-3"
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <span className={cn("truncate text-sm font-medium", NOT_READY.has(e.status) && "text-muted-foreground")}>
                            {e.name}
                          </span>
                          <ModelStatusPill browser={Boolean(e.browser_bytes)} status={e.status} runtimeOutdated={e.runtime_outdated} className="ml-auto shrink-0" />
                        </span>
                      </button>
                      <span className="mt-1 flex flex-wrap items-center gap-1.5">
                        <LicenseChip explain license={e.license} />
                        <span className="text-muted-foreground text-xs tabular-nums">
                          {fmt(t.maxSeconds, { seconds: e.max_duration_s })}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
                  )}
                </>
              )}
            </PopoverContent>
          </Popover>
        )}
        </div>

        {isTts && model && !model.browser_bytes && (
          <SpeechTagMenu
            area={promptRef}
            value={settings.prompt}
            onInsert={(prompt) => onChange({ prompt })}
            supported={model?.performance_tags}
            className="absolute top-2 right-2"
          />
        )}

        {/* ---------------------------------------------------- enhance */}
        {/* A script to speak isn't a description to rewrite, so this is
            hidden entirely for a tts model — same rule Duration/Variations
            follow. Pinned to the textarea's own top-right corner so it reads
            as acting on the text right under it, not as another composer
            control. */}
        {enhance.enabled && !isTts && (
          <div className="absolute top-1.5 right-1.5 flex shrink-0 items-center">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label={t.rewrite}
                  disabled={!settings.prompt.trim() || enhance.pending}
                  onClick={() => enhance.run(1)}
                  className="text-muted-foreground hover:text-foreground h-7 shrink-0 rounded-full px-2 font-normal"
                >
                  <SparklesIcon
                    className={cn("size-3.5", enhance.pending && "animate-pulse")}
                    aria-hidden="true"
                  />
                </Button>
              </TooltipTrigger>
              <TooltipContent>{t.rewrite}</TooltipContent>
            </Tooltip>
            <Popover
              open={variationsOpen}
              onOpenChange={(open) => {
                setVariationsOpen(open);
                if (open) enhance.run(3);
              }}
            >
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label={t.showVariations}
                  disabled={!settings.prompt.trim()}
                  className="text-muted-foreground hover:text-foreground h-7 w-6 shrink-0 rounded-full px-0 font-normal"
                >
                  <ChevronDownIcon className="size-3.5" aria-hidden="true" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[min(24rem,calc(100vw-1.5rem))] p-1.5">
                <PopHeading>
                  <span className="px-1.5">{t.promptVariations}</span>
                </PopHeading>
                {enhance.pending ? (
                  <p className="text-muted-foreground px-1.5 pb-1.5 text-sm">
                    <LoadingVerb />
                  </p>
                ) : enhance.error ? (
                  <p className="text-muted-foreground px-1.5 pb-1.5 text-sm">{enhance.error}</p>
                ) : enhance.variations.length === 0 ? (
                  <p className="text-muted-foreground px-1.5 pb-1.5 text-sm">{t.noVariations}</p>
                ) : (
                  <ul className="space-y-0.5">
                    {enhance.variations.map((v, i) => (
                      <li key={i}>
                        <button
                          type="button"
                          onClick={() => {
                            enhance.apply(v);
                            setVariationsOpen(false);
                          }}
                          className="hover:bg-muted w-full rounded-md px-2 py-1.5 text-left text-sm"
                        >
                          {v}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </PopoverContent>
            </Popover>
            {enhance.canUndo && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-label={t.restorePrompt}
                    onClick={enhance.undo}
                    className="text-muted-foreground hover:text-foreground h-7 shrink-0 rounded-full px-2 font-normal"
                  >
                    <Undo2Icon className="size-3.5" aria-hidden="true" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{t.restorePrompt}</TooltipContent>
              </Tooltip>
            )}
          </div>
        )}
      </div>


      {/* ----------------------------------------------------------- blocker */}
      {/* One reason, one sentence, one link — above the controls so it reads
          before the button it explains. Never a bare disabled button: that
          says something is wrong and nothing about what. Hidden while a job
          runs, when the stage label already has the floor. */}
      {blocker && !running && !(needsBrowserLoad(model) && model.status !== "error") && (
        <BlockerNote blocker={blocker} className="mx-1 mt-0.5 mb-1" />
      )}

      {/* ---------------------------------------------------------- controls */}
      <div className={cn(panel ? "flex flex-1 flex-col gap-3" : "mt-1 flex items-center gap-2 px-0.5 max-sm:flex-wrap max-sm:justify-end")}>
        {/* Below `sm` the pills take the full width and wrap, with Generate on
            the row under them: in one scrolling row beside it, every setting
            after the first was out of sight. */}
        <div
          className={cn(
            panel
              ? // Each pill becomes a labelled field: the label the bar keeps for
                // screen readers is shown, the value under it.
                "grid grid-cols-2 gap-1.5 [&_button]:h-auto [&_button]:w-full [&_button]:flex-wrap [&_button]:justify-start [&_button]:rounded-md [&_button]:border [&_button]:border-border [&_button]:bg-field [&_button]:px-2.5 [&_button]:py-1.5 [&_button]:text-foreground [&_button_.sr-only]:not-sr-only [&_button_.sr-only]:label-caps [&_button_.sr-only]:basis-full [&_button_.sr-only]:text-left [&_button_.sr-only]:text-muted-foreground [&_button>svg:first-child]:hidden"
              : "flex min-w-0 flex-1 flex-wrap items-center gap-1 py-0.5 max-sm:basis-full sm:gap-y-1.5 [&_[data-named]]:not-sr-only",
          )}
        >
        {/* ------------------------------------------------------ project */}
        {onChangeProject && (() => {
          const project = projects?.find((p) => p.id === projectId);
          const label = project ? project.name : t.noProject;
          return (
            <Popover open={projectsOpen} onOpenChange={setProjectsOpen}>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label={
                    project
                      ? fmt(t.projectNamed, { name: project.name })
                      : t.projectNone
                  }
                  className={cn(
                    "text-muted-foreground hover:text-foreground h-7 max-w-[10rem] shrink-0 rounded-full px-2.5 font-normal",
                    project && "text-foreground bg-muted",
                  )}
                >
                  <FolderIcon className="size-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{label}</span>
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-64 p-1.5">
                <PopHeading>
                  <span className="px-1.5">{t.project}</span>
                </PopHeading>
                <ul className="max-h-72 space-y-0.5 overflow-y-auto">
                  <li>
                    <button
                      type="button"
                      aria-current={projectId === null}
                      onClick={() => {
                        onChangeProject(null);
                        setProjectsOpen(false);
                      }}
                      className={cn(
                        "hover:bg-muted focus-visible:ring-ring/50 w-full rounded-lg px-2 py-1.5 text-left text-sm outline-none focus-visible:ring-3",
                        projectId === null && "bg-muted font-medium",
                      )}
                    >
                      {t.noProject}
                    </button>
                  </li>
                  {(projects ?? []).map((p) => (
                    <li key={p.id}>
                      <button
                        type="button"
                        aria-current={p.id === projectId}
                        onClick={() => {
                          onChangeProject(p.id);
                          setProjectsOpen(false);
                        }}
                        className={cn(
                          "hover:bg-muted focus-visible:ring-ring/50 flex w-full items-center gap-1.5 rounded-lg px-2 py-1.5 text-left text-sm outline-none focus-visible:ring-3",
                          p.id === projectId && "bg-muted font-medium",
                        )}
                      >
                        <span className="truncate">{p.name}</span>
                      </button>
                    </li>
                  ))}
                </ul>
                <p className="text-muted-foreground mt-1.5 px-1.5 text-xs leading-relaxed">
                  {t.projectHint}
                </p>
                <NewProjectRow
                  onCreated={(p) => {
                    onChangeProject(p.id);
                    setProjectsOpen(false);
                  }}
                />
              </PopoverContent>
            </Popover>
          );
        })()}

        {/* Duration and Variations exist for generation only: a read is as long
            as its script, and /api/speak renders one take. A pill whose value
            the backend discards is worse than no pill (rule 1). */}
        {!isTts && (
          <>
        {/* ----------------------------------------------------- duration */}
        <Popover>
          <PopoverTrigger asChild>
              <Pill
                icon={ClockIcon}
                label={t.duration}
                value={`${duration}s`}
                ariaLabel={fmt(t.durationNamed, { seconds: duration })}
              />
            </PopoverTrigger>
          <PopoverContent>
            <PopHeading>{t.duration}</PopHeading>
            <div className="flex items-baseline justify-between">
              <span className="text-muted-foreground text-xs">
                {fmt(t.maxOnModel, { seconds: durationMax })}
              </span>
              <span className="font-(family-name:--font-log) text-xs tabular-nums">
                {duration}s
              </span>
            </div>
            <Slider
              className="mt-2.5"
              min={0.5}
              max={durationMax}
              step={0.5}
              disabled={fitS !== null}
              value={[fitS ?? settings.duration]}
              onValueChange={([v]) => onChange({ duration: clampDuration(v, model) })}
              aria-label={t.durationSeconds}
            />
          </PopoverContent>
        </Popover>

        {/* --------------------------------------------------- variations */}
        <Popover>
          <PopoverTrigger asChild>
              <Pill
                icon={LayersIcon}
                label={t.variations}
                value={`${settings.variations}×`}
                active={settings.variations > 1}
                ariaLabel={fmt(t.variationsNamed, { number: settings.variations })}
              />
            </PopoverTrigger>
          <PopoverContent className="w-56">
            <PopHeading>{t.variations}</PopHeading>
            <div className="flex gap-1.5" role="group" aria-label={t.variations}>
              {[1, 2, 3, 4].map((n) => (
                <Button
                  key={n}
                  type="button"
                  variant={settings.variations === n ? "secondary" : "outline"}
                  size="sm"
                  aria-pressed={settings.variations === n}
                  onClick={() => onChange({ variations: n })}
                  className="w-10"
                >
                  {n}
                </Button>
              ))}
            </div>
            <p className="text-muted-foreground mt-2 text-xs leading-relaxed">
              {t.variationsHint}
            </p>
          </PopoverContent>
        </Popover>

        {/* --------------------------------------------------------- loop */}
        {canLoop(settings, model) && fitS === null && (
          <Pill
            icon={RepeatIcon}
            label={t.loop}
            value={settings.loop ? t.seamlessLoop : t.noLoop}
            active={settings.loop}
            aria-pressed={settings.loop}
            ariaLabel={t.seamlessLoop}
            onClick={() => onChange({ loop: !settings.loop })}
          />
        )}
          </>
        )}

        {/* --------------------------------------------------------- seed */}
        {model?.supports.seed && (
          <Popover>
            <PopoverTrigger asChild>
              <Pill
                  icon={settings.seedLocked ? LockIcon : DicesIcon}
                  label={t.seed}
                  named
                  value={
                    settings.seedLocked && settings.seed !== null
                      ? String(settings.seed)
                      : t.random
                  }
                  active={settings.seedLocked}
                  ariaLabel={
                    settings.seedLocked && settings.seed !== null
                      ? fmt(t.seedLocked, { seed: settings.seed })
                      : t.seedRandom
                  }
                />
            </PopoverTrigger>
            <PopoverContent>
              <PopHeading>{t.seed}</PopHeading>
              <div className="flex items-center gap-1.5">
                <Input
                  id="seed"
                  inputMode="numeric"
                  value={
                    settings.seedLocked && settings.seed !== null ? String(settings.seed) : ""
                  }
                  placeholder={t.seedPlaceholder}
                  aria-label={t.seed}
                  disabled={!settings.seedLocked}
                  onChange={(e) => {
                    const n = Number(e.target.value.replace(/\D/g, ""));
                    onChange({ seed: Number.isFinite(n) ? n : null });
                  }}
                  className="font-mono"
                />
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="outline"
                      size="icon"
                      aria-label={t.randomiseSeed}
                      onClick={() =>
                        onChange({
                          seed: Math.floor(Math.random() * 1_000_000),
                          seedLocked: true,
                        })
                      }
                    >
                      <DicesIcon />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>{t.randomiseSeed}</TooltipContent>
                </Tooltip>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant={settings.seedLocked ? "secondary" : "outline"}
                      size="icon"
                      aria-label={
                        settings.seedLocked ? t.unlockSeed : t.lockSeed
                      }
                      aria-pressed={settings.seedLocked}
                      onClick={() =>
                        onChange({
                          seedLocked: !settings.seedLocked,
                          seed:
                            !settings.seedLocked && settings.seed === null
                              ? Math.floor(Math.random() * 1_000_000)
                              : settings.seed,
                        })
                      }
                    >
                      {settings.seedLocked ? <LockIcon /> : <LockOpenIcon />}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    {settings.seedLocked ? t.seedLockedHint : t.seedUnlockedHint}
                  </TooltipContent>
                </Tooltip>
              </div>
            </PopoverContent>
          </Popover>
        )}

        {/* -------------------------------------------------------- steps */}
        {model?.supports.steps && (
          <Popover>
            <PopoverTrigger asChild>
              <Pill
                  icon={SlidersHorizontalIcon}
                  label={t.steps}
                  value={fmt(t.stepsValue, { steps: settings.steps ?? model.defaults.steps ?? 8 })}
                  ariaLabel={fmt(t.stepsNamed, { steps: settings.steps ?? model.defaults.steps ?? 8 })}
                />
            </PopoverTrigger>
            <PopoverContent>
              <PopHeading>{t.samplingSteps}</PopHeading>
              <Input
                inputMode="numeric"
                aria-label={t.samplingSteps}
                value={settings.steps ?? ""}
                placeholder={String(model.defaults.steps ?? 8)}
                onChange={(e) => {
                  const raw = e.target.value.replace(/\D/g, "");
                  onChange({ steps: raw === "" ? null : Number(raw) });
                }}
                className="font-mono"
              />
              <p className="text-muted-foreground mt-2 text-xs leading-relaxed">
                {fmt(t.stepsHint, { steps: model.defaults.steps ?? 8 })}
              </p>
            </PopoverContent>
          </Popover>
        )}

        {/* ---------------------------------------------------------- cfg */}
        {model?.supports.cfg && (
          <Popover>
            <PopoverTrigger asChild>
              <Pill
                  icon={GaugeIcon}
                  label={t.cfg}
                  named
                  value={String(settings.cfg ?? model.defaults.cfg ?? 3)}
                  ariaLabel={fmt(t.cfgNamed, { cfg: settings.cfg ?? model.defaults.cfg ?? 3 })}
                />
            </PopoverTrigger>
            <PopoverContent>
              <PopHeading>{t.cfg}</PopHeading>
              <Input
                inputMode="decimal"
                aria-label={t.cfg}
                value={settings.cfg ?? ""}
                placeholder={String(model.defaults.cfg ?? 3)}
                max={model.max_cfg ?? undefined}
                onChange={(e) => {
                  const raw = e.target.value.replace(/[^\d.]/g, "");
                  onChange({ cfg: raw === "" ? null : Number(raw) });
                }}
                // Clamped on blur rather than per keystroke: typing "3.5" with a
                // ceiling of 3 would otherwise be rewritten to "3" the instant
                // "3" is typed, and the trailing ".5" would land on a clamped
                // value. Waiting for blur keeps typing predictable while still
                // guaranteeing the request never leaves with a value the model
                // will refuse.
                onBlur={() => {
                  const max = model.max_cfg;
                  if (max != null && settings.cfg != null && settings.cfg > max) {
                    onChange({ cfg: max });
                  }
                }}
                className="font-mono"
              />
              <p className="text-muted-foreground mt-2 text-xs leading-relaxed">
                {t.cfgHint}
              </p>
              {model.max_cfg != null && (
                <p
                  className={cn(
                    "mt-1.5 text-xs leading-relaxed",
                    (settings.cfg ?? model.defaults.cfg ?? 0) > model.max_cfg
                      ? "text-warn"
                      : "text-muted-foreground",
                  )}
                >
                  {fmt(t.cfgLimit, {
                    model: model.name,
                    cfg: model.defaults.cfg ?? 1,
                    max: model.max_cfg,
                  })}
                </p>
              )}
            </PopoverContent>
          </Popover>
        )}

        {/* ---------------------------------------------- negative prompt */}
        {model?.supports.negative_prompt && (
          <Popover>
            <PopoverTrigger asChild>
              <Pill
                  icon={BanIcon}
                  label={t.negativePrompt}
                  named
                  value={settings.negativePrompt.trim() ? t.avoiding : t.none}
                  active={Boolean(settings.negativePrompt.trim())}
                  ariaLabel={
                    settings.negativePrompt.trim()
                      ? fmt(t.negativeNamed, { prompt: settings.negativePrompt })
                      : t.negativeNone
                  }
                />
            </PopoverTrigger>
            <PopoverContent>
              <PopHeading>{t.negativePrompt}</PopHeading>
              <Input
                aria-label={t.negativePrompt}
                value={settings.negativePrompt}
                placeholder={t.negativePlaceholder}
                onChange={(e) => onChange({ negativePrompt: e.target.value })}
              />
              <p className="text-muted-foreground mt-2 text-xs leading-relaxed">
                {t.negativeHint}
              </p>
            </PopoverContent>
          </Popover>
        )}

        {/* ---------------------------------------------------- lyrics */}
        {model?.supports.lyrics && (
          <Popover>
            <PopoverTrigger asChild>
              <Pill
                  icon={MicIcon}
                  label={t.lyrics}
                  value={settings.lyrics.trim() ? t.vocal : t.instrumental}
                  active={Boolean(settings.lyrics.trim())}
                  ariaLabel={
                    settings.lyrics.trim()
                      ? fmt(t.lyricsNamed, { lyrics: settings.lyrics })
                      : t.lyricsNone
                  }
                />
            </PopoverTrigger>
            <PopoverContent>
              <div className="mb-2 flex items-center justify-between gap-2">
                <PopHeading>{t.lyrics}</PopHeading>
                {lyricsAssist.enabled && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        aria-label={t.writeSheet}
                        disabled={
                          (!settings.lyrics.trim() && !settings.prompt.trim()) ||
                          lyricsAssist.pending
                        }
                        onClick={() => lyricsAssist.write()}
                        className="text-muted-foreground hover:text-foreground h-6 shrink-0 gap-1 rounded-full px-2 text-xs font-normal"
                      >
                        <SparklesIcon
                          className={cn("size-3", lyricsAssist.pending && "animate-pulse")}
                          aria-hidden="true"
                        />
                        {lyricsAssist.pending ? <LoadingVerb /> : t.writeLyrics}
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      {t.writeLyricsHint}
                    </TooltipContent>
                  </Tooltip>
                )}
              </div>
              <Textarea
                aria-label={t.lyrics}
                value={settings.lyrics}
                placeholder={t.lyricsPlaceholder}
                rows={5}
                onChange={(e) => onChange({ lyrics: e.target.value })}
              />
              {lyricsAssist.error && (
                <p className="text-muted-foreground mt-1.5 text-xs">{lyricsAssist.error}</p>
              )}
              <Label className="mt-3 block text-xs">{t.trackNameOptional}</Label>
              <Input
                aria-label={t.trackName}
                value={settings.trackName}
                placeholder={t.trackNamePlaceholder}
                className="mt-1"
                onChange={(e) => onChange({ trackName: e.target.value })}
              />
              <p className="text-muted-foreground mt-2 text-xs leading-relaxed">
                {fmt(t.lyricsHint, { model: model.name })}
              </p>
            </PopoverContent>
          </Popover>
        )}

        </div>

        {fit && <FitRegionSwitch fit={fit} settings={settings} model={model} />}

        {/* -------------------------------------------- estimate + submit */}
        <div
          className={cn(
            panel
              ? cn(
                  "sticky bottom-0 z-10 mt-auto flex items-center gap-2 pt-2 pb-3 [&>button:last-child]:h-10 [&>button:last-child]:flex-1 [&>button:last-child]:justify-center [&>button:last-child]:text-sm",
                  embedded ? "bg-card" : "bg-background",
                )
              : "flex shrink-0 items-center gap-2 pl-1",
          )}
        >
          {!running && estimateS !== null && (
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="text-muted-foreground cursor-default font-(family-name:--font-log) text-xs tabular-nums">
                  ~{formatDuration(estimateS)}
                </span>
              </TooltipTrigger>
              <TooltipContent className="max-w-64">
                {estimateNote ?? t.estimate}
              </TooltipContent>
            </Tooltip>
          )}
          {/* Cancel affords stopping the last-submitted job, but no longer
              replaces Submit — several turns can be in flight together now,
              so hiding Submit behind "running" is exactly what used to make
              a second Generate click silently do nothing. Its square is
              always reserved and merely invisible when idle, so the row does
              not jump by 36px every time a job starts or ends. */}
          <Button
            type="button"
            variant="secondary"
            size="icon"
            onClick={onCancel}
            aria-label={t.cancelJob}
            aria-hidden={!running}
            tabIndex={running ? 0 : -1}
            disabled={!running}
            className={cn("rounded-full", !running && (panel ? "hidden" : "invisible"))}
          >
            <SquareIcon />
          </Button>
          {needsBrowserLoad(model) && !running ? (
            <BrowserLoadButton model={model} size="sm" className="h-8 rounded-full text-xs shadow-sm" />
          ) : (
            <Button
              type="button"
              size="sm"
              onClick={handleSubmit}
              aria-disabled={Boolean(blocker)}
              aria-busy={running}
              aria-label={
                running
                  ? fmt(isTts ? t.speakAgain : t.generateAgain, { stage: stageLabel })
                  : blocker
                    ? fmt(isTts ? t.speakUnavailable : t.generateUnavailable, { reason: blocker.sentence })
                    : verb
              }
              className={cn(
                "h-8 w-36 justify-start gap-1.5 overflow-hidden rounded-full pr-3 pl-2.5 text-xs shadow-sm transition-[transform,opacity]",
                blocker
                  ? "cursor-default opacity-50 hover:bg-primary active:scale-100"
                  : "hover:scale-[1.03] active:scale-95",
              )}
            >
              {running ? (
                <span
                  className="bg-primary-foreground/80 size-2 shrink-0 animate-pulse rounded-full motion-reduce:animate-none"
                  aria-hidden="true"
                />
              ) : (
                <ArrowUpIcon className="size-4 shrink-0" aria-hidden="true" />
              )}
              <span className="truncate text-left tabular-nums">{stageLabel}</span>
            </Button>
          )}
        </div>
      </div>

      {/* -------------------------------------------------------- tags */}
      {/* Under the entire card — prompt, model, and the rest of the controls
          all sit above it — as its own inline row rather than tucked
          anywhere inside the composer's active area. */}
      <div className={cn("flex items-center justify-between gap-2 [&_[data-named]]:not-sr-only", panel ? "order-first -mb-1" : "mt-1.5 border-t border-border/60 px-1 pt-1.5")}>
        <div className="flex min-w-0 flex-wrap items-center gap-1">
          {settings.tags.map((t) => (
            <span
              key={t}
              className="bg-muted text-muted-foreground rounded-full px-2 py-0.5 text-xs"
            >
              {t}
            </span>
          ))}
        </div>
        <Popover
          onOpenChange={(open) => {
            if (open) setTagDraft(settings.tags.join(", "));
            else commitTags(tagDraft);
          }}
        >
          <PopoverTrigger asChild>
            <Pill
              icon={TagIcon}
              label={t.tags}
              named
              value={tagLabel}
              active={settings.tags.length > 0}
              ariaLabel={
                settings.tags.length
                  ? fmt(t.tagsNamed, { tags: settings.tags.join(", ") })
                  : t.tagsNone
              }
              className="shrink-0"
            />
          </PopoverTrigger>
          <PopoverContent>
            <PopHeading>{t.tags}</PopHeading>
            <Input
              aria-label={t.tagsLabel}
              value={tagDraft}
              placeholder={t.tagsPlaceholder}
              onChange={(e) => setTagDraft(e.target.value)}
              onBlur={() => commitTags(tagDraft)}
            />
            <p className="text-muted-foreground mt-2 text-xs leading-relaxed">
              {t.tagsHint}
            </p>
          </PopoverContent>
        </Popover>
      </div>

      {/* ------------------------------------------------------ progress */}
      {/* A 2px strip along the card's bottom edge while a job runs. Known
          progress fills it; an unknown stage (queued, loading) pulses the
          whole strip rather than parking a bar at zero. */}
      {running && (
        <div
          className="bg-muted absolute inset-x-0 bottom-0 h-0.5 overflow-hidden rounded-b-2xl"
          role="progressbar"
          aria-label={t.progress}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={stripPercent ?? undefined}
          aria-valuetext={stripPercent === null ? stageLabel : `${stripPercent}%`}
        >
          <div
            className={cn(
              "bg-primary h-full",
              stripPercent === null
                ? "w-full animate-pulse motion-reduce:animate-none"
                : "transition-[width] duration-300",
            )}
            style={stripPercent === null ? undefined : { width: `${stripPercent}%` }}
          />
        </div>
      )}

      {!embedded && (
        <p id="composer-hint" className="sr-only">
          {isTts
            ? t.speakHint
            : t.generateHint}
        </p>
      )}
    </div>
  );
}

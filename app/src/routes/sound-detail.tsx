/**
 * `/sounds/:id` — one sound's page.
 *
 * Laid out the way a song page is on the services people already know (the
 * sources and what was taken from each are in `docs/sound-page/DESIGN.md`):
 *
 *   hero         cover on the left; a type label, the title, a one-line
 *                "who · when · how long" and the prompt on the right
 *   actions      one row under the hero: a filled Play first, then the few
 *                things you do most, each named, and a ··· menu for the rest
 *   timeline     the waveform editor (`SoundEditor`)
 *   body         stems, lyrics and versions in the main column; the details
 *                ("credits") in a card beside them
 *
 * Splitting and the studio are the two things this page exists to hand a
 * sound on to, so neither is hidden: **Open in Studio** puts the sound on a
 * track in one click, **Split into stems** asks which stems and can open them
 * in the studio in the same step, and once stems exist their section carries
 * its own "Open stems in Studio".
 */

import { appIntl, count, getText, useText } from "@/i18n/app";
import { sharedText } from "@/i18n/en/app/shared";
import { libraryText } from "@/i18n/en/app/library";
import { soundText } from "@/i18n/en/app/sound";
import { fmt, rich } from "@/i18n/format";
import { prefillFromSound, usePrefillStore } from "@/lib/generate-store";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import {
  AudioWaveformIcon,
  CheckIcon,
  ChevronRightIcon,
  CopyIcon,
  DownloadIcon,
  FolderIcon,
  FolderOpenIcon,
  ImageIcon,
  Loader2Icon,
  MicIcon,
  MoreHorizontalIcon,
  PencilIcon,
  RotateCcwIcon,
  ScanSearchIcon,
  ScissorsIcon,
  SlidersHorizontalIcon,
  StarIcon,
  Trash2Icon,
  WandSparklesIcon,
} from "@/lib/icons";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { InlineEdit } from "@/components/ui/inline-edit";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { LicenseChip } from "@/components/license-badge";
import { PeakGlyph } from "@/components/peak-glyph";
import { SoundTileArt } from "@/components/sound-card";
import { MasterCompare } from "@/components/master-compare";
import { CleanDialog } from "@/components/clean-dialog";
import { MasterDialog } from "@/components/master-dialog";
import { SoundEditor, type SoundEditorHandle } from "@/components/sound-editor";
import { StemMixer } from "@/components/stem-mixer";
import { StemPickerDialog } from "@/components/stem-picker";
import { useVoice } from "@/components/voice-avatar";
import { useJobStream } from "@/hooks/use-job-stream";
import {
  downloadSound,
  formatBytes,
  formatClock,
  formatDuration,
  formatHz,
  formatRelative,
} from "@/lib/format";
import { formatLoop } from "@/lib/loops";
import {
  useCan,
  useDeleteSound,
  useImageStatus,
  useModels,
  useProjects,
  useRevealSound,
  useSeparateSound,
  useSettings,
  useSound,
  useSoundArtwork,
  useSounds,
  useStoryFromSound,
  useUpdateSound,
} from "@/lib/queries";
import { recipeText } from "@/lib/recipe";
import { currentStems, isStemOf, separatorIds, toStemLevels, type StemLevels } from "@/lib/stems";
import { SiteCollectionHeader } from "@/components/site/site-tracks";
import { cn } from "@/lib/utils";
import { canCleanSound } from "@/lib/api";
import type { Model, Sound, StemSelection } from "@/lib/api";
import { characterLabel, loudnessLabel } from "@/lib/mastering";
import { scrollBehavior } from "@/lib/scroll-behavior";

/* ------------------------------------------------------------------ parts */

/** What kind of thing this is, for the small label above the title. A sound
 *  made from another says so instead (`stemOf`, `versionOf`). */
function kindLabel(sound: Sound, model: Model | undefined): string {
  const { kinds } = getText(soundText).page;
  if (model?.task === "tts" || sound.voice_id) return kinds.speech;
  if (model?.category === "music") return sound.lyrics?.trim() ? kinds.song : kinds.music;
  if (model?.category === "sfx") return kinds.soundEffect;
  return kinds.sound;
}

/** The cover: generated art, or the voice's avatar for a read, or the sound's
 *  own envelope drawn large — never a blank square. */
function CoverArt({ sound }: { sound: Sound }) {
  const [failed, setFailed] = useState(false);
  const voice = useVoice(sound.voice_id);
  const art = sound.artwork ?? voice?.artwork ?? null;
  return art && !failed ? (
    <img src={art} alt="" onError={() => setFailed(true)} className="size-full object-cover" />
  ) : (
    <span className="text-foreground/55 flex size-full items-center justify-center">
      <PeakGlyph peaks={sound.peaks} bars={21} className="h-2/5 w-auto" />
    </span>
  );
}

/** The prompt under the title: clamped to two lines until asked for, with a
 *  copy button, because it is the thing people come back to this page for. */
function PromptLine({ prompt }: { prompt: string }) {
  const t = useText(soundText).page;
  const [open, setOpen] = useState(false);
  const [clamped, setClamped] = useState(false);
  const [copied, setCopied] = useState(false);
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || open) return;
    const measure = () => setClamped(el.scrollHeight > el.clientHeight + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [prompt, open]);
  if (!prompt.trim()) return null;
  return (
    <div className="mt-3 max-w-2xl">
      <div className="flex items-start gap-1">
        <p
          ref={ref}
          className={cn("text-muted-foreground min-w-0 text-sm leading-relaxed", !open && "line-clamp-2")}
        >
          {prompt}
        </p>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={t.copyPrompt}
              className="text-muted-foreground -mt-0.5 shrink-0"
              onClick={() => {
                void navigator.clipboard.writeText(prompt).then(() => {
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 1500);
                });
              }}
            >
              {copied ? <CheckIcon /> : <CopyIcon />}
            </Button>
          </TooltipTrigger>
          <TooltipContent>{copied ? t.copied : t.copyPrompt}</TooltipContent>
        </Tooltip>
      </div>
      {(clamped || open) && (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 mt-0.5 rounded text-xs underline-offset-4 outline-none hover:underline focus-visible:ring-2"
        >
          {open ? t.showLess : t.showFullPrompt}
        </button>
      )}
    </div>
  );
}

/** Lyrics as written: one column, line breaks kept, section tags in brackets
 *  set apart as the small labels they are. */
function Lyrics({ text }: { text: string }) {
  const t = useText(soundText).page;
  const [copied, setCopied] = useState(false);
  const blocks = text.trim().split(/\n\s*\n/);
  return (
    <section aria-labelledby="lyrics">
      <div className="flex items-center justify-between gap-2">
        <h2 id="lyrics" className="font-heading text-lg font-semibold tracking-tight">
          {t.lyrics}
        </h2>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={t.copyLyrics}
              className="text-muted-foreground"
              onClick={() => {
                void navigator.clipboard.writeText(text).then(() => {
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 1500);
                });
              }}
            >
              {copied ? <CheckIcon /> : <CopyIcon />}
            </Button>
          </TooltipTrigger>
          <TooltipContent>{copied ? t.copied : t.copyLyrics}</TooltipContent>
        </Tooltip>
      </div>
      <div className="mt-3 space-y-5">
        {blocks.map((block, i) => (
          <p key={i} className="text-base leading-7">
            {block.split("\n").map((line, j) => {
              const tag = /^\s*\[[^\]]+\]\s*$/.test(line);
              return (
                <span key={j} className={cn("block", tag && "label-caps text-muted-foreground")}>
                  {line}
                </span>
              );
            })}
          </p>
        ))}
      </div>
    </section>
  );
}

/** One group of the details card: a heading and its label / value rows. */
function FactGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="label-caps text-muted-foreground">{title}</h3>
      <dl className="mt-1">{children}</dl>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: React.ReactNode }) {
  if (value === null || value === undefined || value === "") return null;
  return (
    <div className="border-border/60 flex items-baseline justify-between gap-4 border-b py-1.5 text-sm last:border-0">
      <dt className="text-muted-foreground shrink-0">{label}</dt>
      <dd className="min-w-0 text-right font-medium break-words tabular-nums">{value}</dd>
    </div>
  );
}

function ParentLink({ parentId }: { parentId: string }) {
  const { data: parent } = useSound(parentId);
  if (!parent) return null;
  return (
    <Link
      to={`/sounds/${parent.id}`}
      className="text-foreground font-medium underline-offset-4 hover:underline"
    >
      {parent.name}
    </Link>
  );
}

/** A derived sound as a row that opens its own page. */
function VersionRow({ sound }: { sound: Sound }) {
  const { edits } = useText(soundText).page;
  return (
    <li>
      <Link
        to={`/sounds/${sound.id}`}
        className="hover:bg-muted/60 focus-visible:ring-ring/50 flex items-center gap-3 rounded-md px-2 py-1.5 outline-none focus-visible:ring-2"
      >
        <span
          aria-hidden="true"
          className="bg-muted text-foreground/55 ring-border flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-sm ring-1 ring-inset"
        >
          <SoundTileArt sound={sound} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium">{sound.name}</span>
          <span className="readout text-muted-foreground block truncate">
            {sound.edit ? `${edits[sound.edit] ?? sound.edit} · ` : ""}
            {formatRelative(sound.created_at)}
          </span>
        </span>
        <span className="readout text-muted-foreground tabular-nums">{formatClock(sound.duration_s)}</span>
        <ChevronRightIcon className="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
      </Link>
    </li>
  );
}

/* ------------------------------------------------------------------- page */

/** A split or a studio hand-off in flight. A plain split stays on this page;
 *  the other two end in a story to go to. */
/** How many stems and versions the page asks for. More than anyone has made
 *  from one sound so far; past it the page says some are not shown. */
const CHILD_LIMIT = 200;

interface Work {
  jobId: string;
  kind: "split" | "split-open" | "open";
}

/**
 * Keyed by the sound. A Version row or the parent link leads to another
 * `/sounds/:id` on the same route, and the router keeps the component mounted
 * across that, so without the key a split still running, an open dialog or a
 * half-typed name would carry over and act on the sound you moved to.
 */
export function SoundDetailPage() {
  const { id } = useParams();
  return <SoundDetail key={id} />;
}

function SoundDetail() {
  const { actions, facts, page: t } = useText(soundText);
  const shared = useText(sharedText);
  const { id } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: sound, isLoading, isError } = useSound(id ?? null);
  const { data: parent } = useSound(sound?.parent_id ?? null);
  const { data: models } = useModels();
  const { data: projects } = useProjects();
  const { data: settings } = useSettings();
  const { data: children } = useSounds({ parent_id: id ?? "", limit: CHILD_LIMIT }, Boolean(id));
  const update = useUpdateSound();
  const artwork = useSoundArtwork();
  const imageReady = useImageStatus().data?.ready ?? false;
  const remove = useDeleteSound();
  const reveal = useRevealSound();
  const can = useCan();
  const separate = useSeparateSound();
  const openInStudio = useStoryFromSound();

  const editorRef = useRef<SoundEditorHandle>(null);
  const stemsRef = useRef<HTMLElement>(null);
  /** The name is being edited in place (click it, or Rename in the menu). */
  const [renaming, setRenaming] = useState(false);
  /** Set by the Rename item: the name turns into a field once the menu has
   *  closed and let go of focus (the same handoff as `sound-card.tsx`). */
  const renameAfterMenu = useRef(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [cleanOpen, setCleanOpen] = useState(false);
  const [masterOpen, setMasterOpen] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [work, setWork] = useState<Work | null>(null);
  const { job } = useJobStream(work?.jobId ?? null);

  // Separation is only offered when something can actually do it; without a
  // separator installed, "open in the studio" still works, just as one track.
  const sepModel = models?.find((m) => m.task === "sep");
  const sepIds = useMemo(() => separatorIds(models), [models]);
  // A sound's children are its stems and its edits. A stem is what a
  // separator wrote; everything else derived from this sound is a version,
  // and so is a stem a later split replaced.
  const stems = useMemo(
    () => currentStems((children?.items ?? []).filter((s) => isStemOf(s, sound?.model, sepIds))),
    [children, sepIds, sound?.model],
  );
  const versions = useMemo(
    () => (children?.items ?? []).filter((s) => !stems.includes(s)),
    [children, stems],
  );
  const [levels, setLevels] = useState<StemLevels>({});

  // The split or hand-off finishing: go to the studio, or show the stems.
  useEffect(() => {
    if (!work || !job || job.id !== work.jobId) return;
    if (job.status === "done") {
      setWork(null);
      setPickerOpen(false);
      void qc.invalidateQueries({ queryKey: ["sounds"] });
      const storyId = job.result?.story_id;
      if (work.kind !== "split" && storyId) {
        // Clips on lanes with nothing written: the Music Builder's shape, and
        // what the server files it as.
        navigate(`/studio/music/${storyId}`);
        return;
      }
      const n = job.result?.sounds?.length ?? 0;
      toast.success(n ? count(actions.splitDone, n) : actions.stemsReady, {
        action: can.browser_only ? undefined : { label: actions.openInStudio, onClick: () => startOpen(true) },
      });
      // Past the next paint, so the section the stems land in exists.
      window.setTimeout(
        () => stemsRef.current?.scrollIntoView({ behavior: scrollBehavior(), block: "nearest" }),
        300,
      );
    } else if (job.status === "error" || job.status === "cancelled") {
      setWork(null);
      toast.error(
        job.error ||
          (work.kind === "split" ? actions.splitFailed : actions.studioFailed),
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the job is the trigger
  }, [job, work]);

  /** Put this sound in the studio: whole on one track, or (with `asStems`)
   *  a lane per stem. Stems already on the page go as they are, with their
   *  volume, mute and solo, unless `selection` asks for a split of its own. */
  function startOpen(asStems: boolean, selection: StemSelection | null = null) {
    if (!id) return;
    const mixed = asStems && !selection && stems.length ? toStemLevels(stems, levels) : null;
    openInStudio.mutate(
      { soundId: id, separate: asStems, stems: selection, levels: mixed },
      { onSuccess: ({ job_id }) => setWork({ jobId: job_id, kind: asStems ? "split-open" : "open" }) },
    );
  }

  function startSplit(selection: StemSelection, stereo = false) {
    if (!sepModel || !id) return;
    separate.mutate(
      { modelId: stereo ? "mirli-stereo" : sepModel.id, sourceSoundId: id, stems: stereo ? null : selection },
      { onSuccess: ({ job_id }) => setWork({ jobId: job_id, kind: "split" }) },
    );
  }

  if (!id) return <Navigate to="/library" replace />;
  if (isError) return <Navigate to="/library" replace />;

  if (isLoading || !sound) {
    return (
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end">
          <Skeleton className="size-36 rounded-md sm:size-48 lg:size-56" />
          <div className="flex-1 space-y-3">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-12 w-2/3" />
            <Skeleton className="h-4 w-1/2" />
          </div>
        </div>
        <Skeleton className="mt-8 h-56 w-full" />
      </div>
    );
  }

  const model = models?.find((e) => e.id === sound.model);
  const modelName = model?.name ?? sound.model;
  const currentProject = projects?.find((p) => p.id === sound.effective_project_id);
  const isStem = sound.parent_id != null && isStemOf(sound, parent?.model, sepIds);
  // A derived sound — a stem, a split half, an edit — has already been
  // taken apart as far as it goes, so it only ever opens whole.
  const splittable = Boolean(sepModel) && sound.parent_id == null && sound.model !== "mirli-stereo";
  // Stems are a music idea. A door slam can still be split, but the offer
  // moves into the menu instead of sitting beside Play.
  const splitUpFront = splittable && (can.browser_only || model === undefined || model.category === "music");
  const busy = work !== null || separate.isPending || openInStudio.isPending;
  const percent = job && work && job.id === work.jobId ? Math.round(job.progress * 100) : 0;

  const reuse = () => {
    if (can.browser_only) {
      usePrefillStore.getState().setPrefill(prefillFromSound(sound));
      navigate("/library/" + (model?.category === "voice" ? "speech" : model?.category ?? "music"));
      return;
    }
    navigate("/chat", {
      state: {
        reuse: {
          model: sound.model,
          prompt: sound.prompt,
          negative_prompt: sound.negative_prompt,
          duration_s: sound.duration_s,
          seed: sound.seed,
          steps: sound.steps,
          cfg: sound.cfg,
        },
      },
    });
  };

  const download = async () => {
    setDownloading(true);
    try {
      const delivered = await downloadSound(sound.file, sound.name, settings?.output_format);
      if (settings?.output_format === "mp3" && delivered === "wav") {
        toast.info(actions.downloadedAsWav, {
          description: actions.downloadedAsWavHint,
        });
      }
    } catch (e) {
      toast.error(actions.downloadFailed, { description: e instanceof Error ? e.message : undefined });
    } finally {
      setDownloading(false);
    }
  };

  const hasLyrics = Boolean(sound.lyrics?.trim());
  // A split that ends in the studio shows its progress here too, unless the
  // stems are already on the page and only the hand-off is left.
  const splitting =
    work?.kind === "split" || (work?.kind === "split-open" && stems.length === 0);
  const hiddenChildren = Math.max(0, (children?.total ?? 0) - (children?.items.length ?? 0));
  const hasMain = hasLyrics || stems.length > 0 || versions.length > 0 || splitting;
  const created = new Date(sound.created_at);

  const details = (
    <section aria-labelledby="details" className="bg-card ring-border/70 rounded-xl p-5 ring-1">
      <div className="flex items-center justify-between gap-2">
        <h2 id="details" className="font-heading text-lg font-semibold tracking-tight">
          {actions.details}
        </h2>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            void navigator.clipboard
              .writeText(recipeText(sound, modelName))
              .then(() => toast.success(facts.recipeCopied));
          }}
        >
          <CopyIcon />
          {facts.copyRecipe}
        </Button>
      </div>
      <div className={cn("mt-4 grid gap-x-8 gap-y-5", !hasMain && "sm:grid-cols-2 lg:grid-cols-3")}>
        <FactGroup title={facts.madeWith}>
          <Fact label={facts.model} value={modelName} />
          <Fact label={facts.seed} value={sound.seed} />
          <Fact label={facts.steps} value={sound.steps} />
          <Fact label={facts.cfgScale} value={sound.cfg} />
          <Fact label={facts.negativePrompt} value={sound.negative_prompt} />
          {sound.parent_id && (
            <Fact label={facts.madeFrom} value={<ParentLink parentId={sound.parent_id} />} />
          )}
        </FactGroup>
        <FactGroup title={facts.audio}>
          <Fact label={facts.length} value={formatDuration(sound.duration_s)} />
          <Fact label={facts.loop} value={formatLoop(sound.loop_points)} />
          <Fact
            label={facts.format}
            value={fmt(sound.channels === 2 ? facts.stereo : facts.mono, { rate: formatHz(sound.sample_rate) })}
          />
          <Fact label={facts.fileSize} value={formatBytes(sound.size_bytes)} />
        </FactGroup>
        <FactGroup title={facts.filed}>
          <Fact
            label={facts.created}
            value={created.toLocaleString(appIntl(), { dateStyle: "medium", timeStyle: "short" })}
          />
          <Fact
            label={facts.madeBy}
            value={
              sound.source === "mcp"
                ? (sound.client ?? facts.anAgent)
                : sound.source === "api"
                  ? facts.theApi
                  : facts.youInTheApp
            }
          />
          <Fact label={facts.project} value={currentProject?.name ?? facts.noProject} />
          {model?.license && <Fact label={facts.licence} value={<LicenseChip explain license={model.license} />} />}
        </FactGroup>
      </div>
    </section>
  );

  return (
    <div className="mx-auto max-w-5xl pb-8">
      {/* Hero: cover left, words right and bottom-aligned with it. On a
          phone the cover goes on top and the words run under it. */}
      {/* The same head as a voice's page and a music track's: cover, kicker,
          title, the log line, the prompt, then the actions. Play is the
          waveform player's, below. */}
      <SiteCollectionHeader
        tile={<CoverArt sound={sound} />}
        kicker={
          sound.parent_id
            ? rich(isStem ? t.stemOf : t.versionOf, { parent: () => <ParentLink parentId={sound.parent_id!} /> })
            : kindLabel(sound, model)
        }
        title={
          <InlineEdit
            value={sound.name}
            label={actions.soundName}
            editing={renaming}
            onEditingChange={setRenaming}
            onCommit={(name) => update.mutateAsync({ id: sound.id, patch: { name } })}
          />
        }
        log={
          <>
            {modelName} · <span title={created.toLocaleString(appIntl())}>{formatRelative(sound.created_at)}</span> ·{" "}
            <span className="tabular-nums">{formatClock(sound.duration_s)}</span>
            {sound.source === "mcp" && <> · {sound.client ?? actions.agent}</>}
          </>
        }
        lede={
          <>
          <PromptLine prompt={sound.prompt} />
          {sound.tags.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {sound.tags.map((tag) => (
                <Badge key={tag} variant="outline">
                  {tag}
                </Badge>
              ))}
            </div>
          )}
          </>
        }
      >
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon-lg"
              aria-label={sound.favorite ? actions.removeFavourite : actions.addFavourite}
              aria-pressed={sound.favorite}
              onClick={() => update.mutate({ id: sound.id, patch: { favorite: !sound.favorite } })}
            >
              <StarIcon className={cn("size-5", sound.favorite && "fill-signal text-signal")} />
            </Button>
          </TooltipTrigger>
          <TooltipContent>{sound.favorite ? t.favourited : t.favourite}</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon-lg"
              aria-label={fmt(t.downloadSound, { name: sound.name })}
              disabled={downloading}
              onClick={() => void download()}
            >
              {downloading ? (
                <Loader2Icon className="size-5 animate-spin" />
              ) : (
                <DownloadIcon className="size-5" />
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent>{actions.download}</TooltipContent>
        </Tooltip>

        <span aria-hidden="true" className="bg-border mx-1 hidden h-6 w-px sm:block" />

        {!can.browser_only && <><Button variant="outline" size="lg" disabled={busy} onClick={() => startOpen(false)}>
          {work?.kind === "open" ? <Loader2Icon className="animate-spin" /> : <SlidersHorizontalIcon />}
          {actions.openInStudio}
        </Button></>}
        {splitUpFront && (
          <Button variant="outline" size="lg" disabled={busy} onClick={() => setPickerOpen(true)}>
            {work && work.kind !== "open" ? <Loader2Icon className="animate-spin" /> : <ScissorsIcon />}
            {stems.length ? t.splitAgain : t.splitIntoStems}
          </Button>
        )}

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-lg" aria-label={fmt(t.moreOptions, { name: sound.name })}>
              <MoreHorizontalIcon className="size-5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="start"
            className="w-56"
            onCloseAutoFocus={(e) => {
              if (!renameAfterMenu.current) return;
              renameAfterMenu.current = false;
              e.preventDefault();
              setRenaming(true);
            }}
          >
            {(!can.browser_only || model?.task !== "sep") && <DropdownMenuItem onClick={reuse}>
              <RotateCcwIcon />
              {actions.reusePrompt}
            </DropdownMenuItem>}
            {!can.browser_only && canCleanSound(model) && (
              <DropdownMenuItem onClick={() => setCleanOpen(true)}>
                <WandSparklesIcon />
                {actions.clean}
              </DropdownMenuItem>
            )}
            {!can.browser_only && <><DropdownMenuItem onClick={() => navigate(`/voice/new/clone?from=${sound.id}`)}>
              <MicIcon />
              {actions.makeVoice}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setMasterOpen(true)}>
              <AudioWaveformIcon />
              {actions.master}
            </DropdownMenuItem></>}
            {!can.browser_only && (
              <DropdownMenuItem asChild>
                <Link to={`/sounds/${sound.id}/similar`}>
                  <ScanSearchIcon />
                  {actions.findSimilar}
                </Link>
              </DropdownMenuItem>
            )}
            {splittable && !splitUpFront && (
              <DropdownMenuItem disabled={busy} onClick={() => setPickerOpen(true)}>
                <ScissorsIcon />
                {actions.splitIntoStemsChoose}
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => (renameAfterMenu.current = true)}>
              <PencilIcon />
              {shared.rename}
            </DropdownMenuItem>
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <FolderIcon />
                {currentProject ? t.moveToProject : actions.addToProject}
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent className="max-h-72 w-56 overflow-y-auto">
                <DropdownMenuItem
                  onClick={() => update.mutate({ id: sound.id, patch: { project_id: null } })}
                >
                  <span className="flex-1">{actions.noProject}</span>
                  {!currentProject && <CheckIcon />}
                </DropdownMenuItem>
                {(projects ?? []).map((p) => (
                  <DropdownMenuItem
                    key={p.id}
                    onClick={() => update.mutate({ id: sound.id, patch: { project_id: p.id } })}
                  >
                    <span className="min-w-0 flex-1 truncate">{p.name}</span>
                    {p.id === sound.effective_project_id && <CheckIcon />}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuSubContent>
            </DropdownMenuSub>
            {/* Offered only when artwork is set up: `ready` is the server's own
                verdict on whether a render could succeed. */}
            {imageReady && (
              <DropdownMenuItem disabled={artwork.isPending} onClick={() => artwork.mutate(sound.id)}>
                <ImageIcon />
                {sound.artwork ? actions.redrawCover : actions.drawCover}
              </DropdownMenuItem>
            )}
            {can.reveal && (
              <DropdownMenuItem onClick={() => reveal.mutate(sound.id)}>
                <FolderOpenIcon />
                {getText(libraryText).card.openInFileManager[can.file_manager ?? "other"]}
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              onClick={() => {
                // No "Are you sure?": it goes at once and the toast offers Undo.
                const id = sound.id;
                remove(sound, { onUndo: () => navigate(`/sounds/${encodeURIComponent(id)}`) });
                navigate("/library");
              }}
            >
              <Trash2Icon />
              {shared.delete}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SiteCollectionHeader>

      {/* The timeline: waveform you select on, plus the tools that act on it.
          Every tool writes a new derived clip (see parent_id) rather than
          overwriting this one. The hero's Play drives this transport. */}
      <section
        aria-label={t.timeline}
        className="bg-card ring-border/70 mt-6 rounded-xl p-4 ring-1 sm:p-5"
      >
        <SoundEditor
          key={sound.id}
          ref={editorRef}
          sound={sound}
          waveHeight={144}
        />
      </section>

      {sound.mastering && (
        <section
          aria-labelledby="master"
          className="bg-card ring-border/70 mt-4 rounded-xl p-4 ring-1 sm:p-5"
        >
          <h2 id="master" className="font-heading text-lg font-semibold tracking-tight">
            {fmt(t.masterTitle, {
              character: characterLabel(sound.mastering.character),
              loudness: loudnessLabel(sound.mastering.loudness),
            })}
          </h2>
          <MasterCompare sound={sound} className="mt-3" />
        </section>
      )}
      {cleanOpen && <CleanDialog sound={sound} onClose={() => setCleanOpen(false)} />}
      {masterOpen && <MasterDialog sound={sound} open onOpenChange={setMasterOpen} />}

      <div className={cn("mt-8 grid gap-8", hasMain && "lg:grid-cols-[minmax(0,1fr)_21rem]")}>
        {hasMain && (
          <div className="min-w-0 space-y-10">
            {(stems.length > 0 || splitting) && (
              <section ref={stemsRef} aria-labelledby="stems" className="scroll-mt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 id="stems" className="font-heading text-lg font-semibold tracking-tight">
                    {t.stems}
                  </h2>
                  {!can.browser_only && stems.length > 0 && (
                    <Button disabled={busy} onClick={() => startOpen(true)}>
                      {work?.kind === "split-open" ? (
                        <Loader2Icon className="animate-spin" />
                      ) : (
                        <SlidersHorizontalIcon />
                      )}
                      {t.openStemsInStudio}
                    </Button>
                  )}
                </div>
                {splitting && (
                  <div className="bg-muted/40 mt-3 rounded-lg p-3">
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="inline-flex items-center gap-2">
                        <Loader2Icon className="size-4 animate-spin" aria-hidden="true" />
                        {work?.kind === "split-open"
                          ? t.splittingThenOpening
                          : t.splitting}
                      </span>
                      <span className="readout text-muted-foreground tabular-nums">{percent}%</span>
                    </div>
                    <Progress value={percent} className="mt-2 h-1" />
                  </div>
                )}
                {stems.length > 0 && (
                  <StemMixer
                    key={stems.map((s) => s.id).join()}
                    source={sound}
                    stems={stems}
                    levels={levels}
                    onLevelsChange={setLevels}
                    canSave={!can.browser_only}
                    className="mt-3"
                  />
                )}
              </section>
            )}

            {hasLyrics && <Lyrics text={sound.lyrics!} />}

            {versions.length > 0 && (
              <section aria-labelledby="versions">
                <h2 id="versions" className="font-heading text-lg font-semibold tracking-tight">
                  {t.versions}
                </h2>
                <p className="text-muted-foreground text-sm">
                  {t.versionsAbout}
                </p>
                <ul className="mt-2">
                  {versions.map((v) => (
                    <VersionRow key={v.id} sound={v} />
                  ))}
                </ul>
                {hiddenChildren > 0 && (
                  <p className="text-muted-foreground mt-2 text-sm">
                    {count(t.hiddenVersions, hiddenChildren, { shown: children?.items.length ?? 0 })}
                  </p>
                )}
              </section>
            )}
          </div>
        )}
        <div className="min-w-0 lg:sticky lg:top-4 lg:self-start">{details}</div>
      </div>

      {sepModel && (
        <StemPickerDialog
          open={pickerOpen}
          onOpenChange={setPickerOpen}
          busy={busy}
          description={can.browser_only ? sepModel.description : fmt(t.splitAbout, { name: sound.name })}
          confirmLabel={t.split}
          allowStereo={can.browser_only && sound.channels === 2}
          onConfirm={(selection, stereo) => {
            // A plain split shows its progress on the page, where the stems
            // will land, so the dialog gets out of the way.
            setPickerOpen(false);
            startSplit(selection, stereo);
          }}
          secondaryLabel={can.browser_only ? undefined : t.splitAndOpen}
          onSecondary={(selection) => {
            // The same: progress on the page, then the studio opens.
            setPickerOpen(false);
            startOpen(true, selection);
          }}
        />
      )}
    </div>
  );
}

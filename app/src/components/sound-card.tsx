import { webEvents } from "@/lib/web-events";
/** One saved sound: rename, play, tag, favourite, download, reuse, delete. */

import { useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AudioLinesIcon,
  AudioWaveformIcon,
  BotIcon,
  DownloadIcon,
  ExpandIcon,
  FileAudioIcon,
  RepeatIcon,
  FolderIcon,
  FolderOpenIcon,
  Maximize2Icon,
  ImageIcon,
  MicIcon,
  MoreHorizontalIcon,
  DicesIcon,
  LayersIcon,
  PencilIcon,
  PlayIcon,
  ScrollTextIcon,
  SendIcon,
  RotateCcwIcon,
  ScanSearchIcon,
  ScissorsIcon,
  SlidersHorizontalIcon,
  StarIcon,
  Trash2Icon,
  UserRoundIcon,
  WandSparklesIcon,
} from "@/lib/icons";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

import { count, useText } from "@/i18n/app";
import { libraryText } from "@/i18n/en/app/library";
import { sharedText } from "@/i18n/en/app/shared";
import { soundText } from "@/i18n/en/app/sound";
import { fmt } from "@/i18n/format";
import { QualityRepair } from "@/components/quality-repair";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { InlineEdit, isRenameKey } from "@/components/ui/inline-edit";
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
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useKeepRow } from "@/components/long-list";
import { CleanDialog } from "@/components/clean-dialog";
import { MasterDialog } from "@/components/master-dialog";
import { AddToSetDialog } from "@/components/add-to-set-dialog";
import { SoundExportDialog } from "@/components/sound-export-dialog";
import { VariantsDialog } from "@/components/variants-dialog";
import { OpenInStudioDialog, StemPickerDialog } from "@/components/stem-picker";
import { stockPortrait } from "@/lib/stock-voices";
import { useVoice } from "@/components/voice-avatar";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { PeakGlyph } from "@/components/peak-glyph";
import { NewProjectRow } from "@/components/new-project-row";
import { WaveformPlayer } from "@/components/waveform-player";
import { downloadSound, formatBytes, formatDuration, formatRelative } from "@/lib/format";
import { LicenseChip } from "@/components/license-badge";
import {
  useStories,
  useDeleteSound,
  useModels,
  useProjects,
  useRevealSound,
  useSeparateSound,
  useStoryFromSound,
  useSettings,
  useUpdateSound,
  useCan,
  useImageStatus,
  useSoundArtwork,
} from "@/lib/queries";
import { api, canCleanSound } from "@/lib/api";
import { usePlayerStore } from "@/lib/player-store";
import { MAX_VARIANT_SOURCE_S } from "@/lib/variation-sets";
import { useDock } from "@/lib/dock";
import { instrumentIcon } from "@/lib/instrument-icons";
import { recipeLine } from "@/lib/recipe";
import { cn } from "@/lib/utils";
import type { EditKind, Sound, StemSelection } from "@/lib/api";

interface SoundCardProps {
  sound: Sound;
  /** Display name of the model, if known. Falls back to the raw id. */
  modelName?: string;
  onReuse?: (sound: Sound) => void;
  /**
   * Quiet table-style row instead of a card: no border, no shadow, a divider
   * and a hover highlight. Used inside a Generate turn, where the prompt is
   * already stated by the turn itself and a stack of cards reads as noise.
   * The Library keeps the card, which is why this is a prop rather than a
   * change to the default.
   */
  dense?: boolean;
  /**
   * One line of a tracklist: number, tile, subject and log line, licence,
   * model, length, actions. No inline waveform; the row plays in the bottom
   * player, and the playing row is marked with the beak's 2px line. The
   * Library uses it; `dense` stays for the Generate turn.
   */
  track?: boolean;
  /** Offer "Extend" / "Cover" on this sound. The surface that has a
   *  composer to put the edit into (the Music studio) passes this; the menu
   *  only shows each entry when some generation model can run it. */
  onEdit?: (kind: EditKind, sound: Sound) => void;
  /** A track row in a list being selected from: the tile is a checkbox, and a
   *  click anywhere on the row ticks it. */
  selection?: { selected: boolean; onToggle: () => void };
  /** At the end of a track row, before the ··· menu. */
  extraAction?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

/** How recent a sound has to be, when its row first mounts, to count as one
 *  that has just arrived rather than one the page is merely listing. */
const FRESH_MS = 20_000;

function BrowserArtworkAction({ sound }: { sound: Sound }) {
  const t = useText(soundText).actions;
  const artwork = useSoundArtwork();
  const status = useImageStatus();
  if (!status.data?.ready) return null;
  return <DropdownMenuItem disabled={artwork.isPending} onClick={() => artwork.mutate(sound.id)}>
    <ImageIcon />{sound.artwork ? t.redrawCover : t.drawCover}
  </DropdownMenuItem>;
}

export function SoundCard({
  sound,
  modelName,
  onReuse,
  dense,
  track,
  onEdit,
  selection,
  extraAction,
  className,
  style,
}: SoundCardProps) {
  const t = useText(soundText).actions;
  const card = useText(libraryText).card;
  const shared = useText(sharedText);
  /** The name is being edited in place (Rename in the ··· menu, or F2). */
  const [renaming, setRenaming] = useState(false);
  /** Set by the Rename item: once the menu has closed (and let go of
   *  focus), the name turns into a field. */
  const renameAfterMenu = useRef(false);
  // Made in the last few seconds: this row is a generation landing, and gets
  // the arrival treatment once (see `.sb-arrive` in index.css). Read at mount
  // only, so a re-render later never replays it.
  const [fresh] = useState(() => Date.now() - Date.parse(sound.created_at) < FRESH_MS);

  const update = useUpdateSound();
  const remove = useDeleteSound();
  const reveal = useRevealSound();
  const can = useCan();
  const { data: settings } = useSettings();
  const [downloading, setDownloading] = useState(false);
  const { data: projects } = useProjects();
  const { data: models } = useModels();
  const separate = useSeparateSound();
  const openInStudio = useStoryFromSound();
  const { data: stories } = useStories(20);
  /** Drop this sound onto a story's timeline, after whatever is already
   *  there, and say where it went. */
  const addToStory = (storyId: string, title: string) => {
    api
      .createSegment(storyId, { sound_id: sound.id, text: "" })
      .then(() => {
        void qc.invalidateQueries({ queryKey: ["stories"] });
        void qc.invalidateQueries({ queryKey: ["story", storyId] });
        const story = stories?.find((st) => st.id === storyId);
        toast.success(fmt(card.addedTo, { title }), {
          action: story
            ? { label: t.open, onClick: () => navigate(`/studio/${story.builder}/${storyId}`) }
            : undefined,
        });
      })
      .catch((exc: unknown) => {
        toast.error(exc instanceof Error ? exc.message : fmt(card.addFailed, { title }));
      });
  };
  const playSound = usePlayerStore((s) => s.play);
  const setNowPlaying = usePlayerStore((s) => s.setSound);
  const playing = usePlayerStore((s) => s.sound?.id === sound.id);
  const openDock = useDock((s) => s.open);
  const openDetails = (s: Sound) => openDock({ kind: "sound", id: s.id }, { seed: s });
  const [opening, setOpening] = useState(false);
  const navigate = useNavigate();
  const [separating, setSeparating] = useState(false);
  /** The library split's stem picker, and the Studio dialog (whole, or split
   *  onto lanes). */
  const [stemPicker, setStemPicker] = useState(false);
  const [studioDialog, setStudioDialog] = useState(false);
  const [cleanDialog, setCleanDialog] = useState(false);
  const [masterDialog, setMasterDialog] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [setDialog, setSetDialog] = useState<"variants" | "add" | null>(null);
  const qc = useQueryClient();
  // First available stem-separation model, if any — sep models aren't
  // model-per-sound configurable from here, so "split into stems" always
  // uses whichever one the catalog offers.
  const sepModel = models?.find((e) => e.task === "sep");
  // A derived sound — a stem, a split half, an edit — has already been
  // taken apart as far as it goes, so it only ever opens whole.
  const splittable = Boolean(sepModel) && sound.parent_id == null && sound.model !== "mirli-stereo";
  const canExtend = Boolean(onEdit) && Boolean(models?.some((m) => m.task === "gen" && m.supports.extend));
  const canCover = Boolean(onEdit) && Boolean(models?.some((m) => m.task === "gen" && m.supports.cover));
  const [projectMenuOpen, setProjectMenuOpen] = useState(false);
  useKeepRow(
    sound.id,
    renaming || downloading || opening || separating || stemPicker || studioDialog || cleanDialog || masterDialog || exporting || setDialog !== null || projectMenuOpen,
  );
  /** The ··· menu, controlled so a right-click on a track row can open it. */
  const [moreOpen, setMoreOpen] = useState(false);
  const currentProject = projects?.find((p) => p.id === sound.effective_project_id);
  // An override (sound.project_id set directly) reads the same as an
  // inherited filing — "what project is this in" — but only the override
  // can be cleared back to "unfiled" rather than falling back to the
  // session's project, so the two states get worded differently below.
  const isOverride = sound.project_id != null;

  const startRename = () => setRenaming(true);
  /** F2 on the name renames it, as in a file list. */
  const onNameKey = (e: KeyboardEvent) => {
    if (!isRenameKey(e)) return;
    e.preventDefault();
    startRename();
  };
  /** The name, editable in place, around however this layout shows it. */
  const editableName = (show: (name: string) => ReactNode, className: string) => (
    <InlineEdit
      value={sound.name}
      onCommit={(name) => update.mutateAsync({ id: sound.id, patch: { name } })}
      label={t.soundName}
      as="div"
      className={className}
      activate="manual"
      editing={renaming}
      onEditingChange={setRenaming}
    >
      {show}
    </InlineEdit>
  );

  /** Play this sound in the fixed bottom player — a click on the title or
   *  the cover tile means "play it and keep it on screen", not "play it
   *  inline here and lose it the moment I scroll away". The row's own
   *  compact waveform still has its own local play button for a quick
   *  in-place preview. */
  const playInBar = () => {
    playSound(sound.id);
    setNowPlaying(sound);
  };

  // The fixed bottom player is a list-view idiom — "play it and keep it on
  // screen while I browse elsewhere". On the Generate/Console chat pages
  // (`dense`), the sound is already on screen as part of the conversation,
  // so title/cover stay inert there; the row's own inline waveform still has
  // its own play button for that case.
  const nameControl = editableName(
    (name) =>
      dense ? (
        <span className="max-w-full truncate text-sm font-medium">{name}</span>
      ) : (
        <button
          type="button"
          onClick={playInBar}
          onKeyDown={onNameKey}
          className="focus-visible:ring-ring/50 max-w-full rounded text-left outline-none focus-visible:ring-3"
          aria-label={fmt(card.play, { name })}
          aria-keyshortcuts="F2"
        >
          <span className="hover:text-primary truncate text-sm font-medium underline-offset-4 hover:underline">
            {name}
          </span>
        </button>
      ),
    "max-w-full text-sm font-medium",
  );

  /** "Split into stems…" (into the library) is in the ··· menu even before a
   *  separator model is installed: without one, it says what is missing and
   *  where to get it. The row's Studio dialog does the same for its stems
   *  option. */
  const splitStems = () => {
    if (sepModel) {
      setStemPicker(true);
      return;
    }
    toast(card.separatorNeeded, {
      description: card.separatorHint,
      action: { label: card.openModels, onClick: () => navigate("/models") },
    });
  };

  /** Open this sound on a fresh studio timeline, whole or split into a lane
   *  per stem, and go there once the server has laid it out. */
  const openStudio = (stems: StemSelection | null) => {
    setOpening(true);
    openInStudio.mutate(
      stems ? { soundId: sound.id, separate: true, stems } : { soundId: sound.id, separate: false },
      {
        onSuccess: ({ job_id }) => {
          const stop = api.subscribeJob(job_id, (job) => {
            if (job.status === "done") {
              stop();
              setOpening(false);
              setStudioDialog(false);
              void qc.invalidateQueries({ queryKey: ["sounds"] });
              const storyId = job.result?.story_id as string | undefined;
              // Stems on lanes with nothing written is the Music Builder's
              // shape, and what the server files it as; a whole sound too.
              if (storyId) navigate(`/studio/music/${storyId}`);
            } else if (job.status === "error" || job.status === "cancelled") {
              stop();
              setOpening(false);
              toast.error(job.error || t.studioFailed);
            }
          });
        },
        onError: () => setOpening(false),
      },
    );
  };

  /** A derived sound (a stem, an edit) has nothing left to split, so it opens
   *  whole straight away; anything else asks whole or stems. */
  const startStudio = () => {
    if (sound.parent_id != null) openStudio(null);
    else setStudioDialog(true);
  };

  const studioDialogEl = sound.parent_id == null && (
    <OpenInStudioDialog
      open={studioDialog}
      onOpenChange={setStudioDialog}
      soundName={sound.name}
      canSplit={splittable}
      busy={opening}
      onOpen={openStudio}
      onGetModel={() => {
        setStudioDialog(false);
        navigate("/models");
      }}
    />
  );

  const exportDialogEl = (
    <>
      {exporting && <SoundExportDialog sounds={[sound]} onClose={() => setExporting(false)} />}
      {setDialog === "variants" && <VariantsDialog sound={sound} onClose={() => setSetDialog(null)} />}
      {setDialog === "add" && <AddToSetDialog sounds={[sound]} onClose={() => setSetDialog(null)} />}
    </>
  );

  /** The library split: each stem kept becomes its own sound. */
  const stemDialog = sepModel && (
    <StemPickerDialog
      open={stemPicker}
      onOpenChange={setStemPicker}
      busy={separating}
      description={can.browser_only ? sepModel.description : fmt(card.splitAbout, { name: sound.name })}
      allowStereo={can.browser_only && sound.channels === 2}
      onConfirm={(stems, stereo) => {
        setSeparating(true);
        separate.mutate(
          { modelId: stereo ? "mirli-stereo" : sepModel.id, sourceSoundId: sound.id, stems: stereo ? null : stems },
          {
            onSuccess: ({ job_id }) => {
              const stop = api.subscribeJob(job_id, (job) => {
                if (job.status === "done") {
                  stop();
                  setSeparating(false);
                  setStemPicker(false);
                  void qc.invalidateQueries({ queryKey: ["sounds"] });
                  const n = (job.result?.sounds as string[] | undefined)?.length ?? 0;
                  toast.success(n ? count(t.splitDone, n) : t.stemsReady);
                } else if (job.status === "error" || job.status === "cancelled") {
                  stop();
                  setSeparating(false);
                  toast.error(job.error || t.splitFailed);
                }
              });
            },
            onError: () => setSeparating(false),
          },
        );
      }}
    />
  );

  const stats = (
    <span className="readout flex items-center gap-2">
      {sound.seed !== null && sound.seed !== undefined && (
        <span title={card.seed}>{fmt(card.seedValue, { seed: sound.seed })}</span>
      )}
      <span>{formatBytes(sound.size_bytes)}</span>
      <span>{formatRelative(sound.created_at)}</span>
    </span>
  );

  /** Who asked for this — only worth a badge for MCP, since that's the case
   *  a human wouldn't otherwise be able to tell from looking at the sound. */
  const sourceBadge =
    sound.source === "mcp" ? (
      <Tooltip>
        <TooltipTrigger asChild>
          <Badge variant="outline" className="gap-1 font-normal">
            <BotIcon className="size-3" aria-hidden="true" />
            {sound.client ?? t.agent}
          </Badge>
        </TooltipTrigger>
        <TooltipContent>{card.byAgent}</TooltipContent>
      </Tooltip>
    ) : null;

  /** Move-to-project and the kebab. Shared by every layout so the track
   *  row cannot drift from the card on what a sound can do. */
  const actions = (
    <>
          <Popover open={projectMenuOpen} onOpenChange={setProjectMenuOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={
                  currentProject
                    ? fmt(card.inProjectMove, { project: currentProject.name })
                    : t.addToProject
                }
                aria-pressed={Boolean(currentProject)}
                title={currentProject ? fmt(card.inProject, { project: currentProject.name }) : t.addToProject}
              >
                <FolderIcon className={cn(currentProject && "text-foreground")} />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-56 p-1.5">
              <p className="text-foreground mb-2 px-1.5 text-xs font-semibold tracking-tight">
                {card.project}
              </p>
              <ul className="max-h-64 space-y-0.5 overflow-y-auto">
                <li>
                  <button
                    type="button"
                    aria-current={!currentProject}
                    onClick={() => {
                      update.mutate({ id: sound.id, patch: { project_id: null } });
                      setProjectMenuOpen(false);
                    }}
                    className={cn(
                      "hover:bg-muted focus-visible:ring-ring/50 w-full rounded-lg px-2 py-1.5 text-left text-sm outline-none focus-visible:ring-3",
                      !currentProject && "bg-muted font-medium",
                    )}
                  >
                    {t.noProject}
                  </button>
                </li>
                {(projects ?? []).map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      aria-current={p.id === sound.effective_project_id}
                      onClick={() => {
                        update.mutate({ id: sound.id, patch: { project_id: p.id } });
                        setProjectMenuOpen(false);
                      }}
                      className={cn(
                        "hover:bg-muted focus-visible:ring-ring/50 w-full rounded-lg px-2 py-1.5 text-left text-sm outline-none focus-visible:ring-3",
                        p.id === sound.effective_project_id && "bg-muted font-medium",
                      )}
                    >
                      <span className="truncate">{p.name}</span>
                    </button>
                  </li>
                ))}
              </ul>
              {!isOverride && currentProject && (
                <p className="text-muted-foreground mt-1.5 px-1.5 text-xs leading-relaxed">
                  {card.inherited}
                </p>
              )}
              <NewProjectRow
                onCreated={(p) => {
                  update.mutate({ id: sound.id, patch: { project_id: p.id } });
                  setProjectMenuOpen(false);
                }}
              />
            </PopoverContent>
          </Popover>

          {/* Everything less frequent — open, favourite, studio, split,
              delete — folds behind one kebab instead of five more icons
              fighting the waveform for width. */}
          <DropdownMenu open={moreOpen} onOpenChange={setMoreOpen}>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label={fmt(card.moreActions, { name: sound.name })}>
                <MoreHorizontalIcon />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="w-64"
              onCloseAutoFocus={(e) => {
                if (!renameAfterMenu.current) return;
                renameAfterMenu.current = false;
                e.preventDefault();
                startRename();
              }}
            >
              {/* What you make from a sound comes first: split it, take it
                  to the Studio, extend it. Housekeeping follows. */}
              {(!can.browser_only || splittable) && <DropdownMenuItem disabled={separating} onClick={splitStems}>
                <ScissorsIcon />
                {t.splitIntoStemsChoose}
              </DropdownMenuItem>}
              {!can.browser_only && <><DropdownMenuItem disabled={opening} onClick={startStudio}>
                <SlidersHorizontalIcon />
                {sound.parent_id == null ? card.openInStudioChoose : t.openInStudio}
              </DropdownMenuItem></>}
              {!can.browser_only && (
                <DropdownMenuItem onClick={() => setMasterDialog(true)}>
                  <AudioWaveformIcon />
                  {t.master}
                </DropdownMenuItem>
              )}
              {!can.browser_only && sound.duration_s <= MAX_VARIANT_SOURCE_S && (
                <DropdownMenuItem onSelect={() => setSetDialog("variants")}>
                  <DicesIcon />
                  {card.makeVariants}
                </DropdownMenuItem>
              )}
              {canExtend && (
                <DropdownMenuItem onClick={() => onEdit!("extend", sound)}>
                  <ExpandIcon />
                  {card.extendTrack}
                </DropdownMenuItem>
              )}
              {canCover && (
                <DropdownMenuItem onClick={() => onEdit!("cover", sound)}>
                  <RepeatIcon />
                  {card.coverTrack}
                </DropdownMenuItem>
              )}
              {!can.browser_only && canCleanSound(models?.find((m) => m.id === sound.model)) && (
                <DropdownMenuItem onClick={() => setCleanDialog(true)}>
                  <WandSparklesIcon />
                  {t.clean}
                </DropdownMenuItem>
              )}
              {!can.browser_only && <><DropdownMenuItem onClick={() => navigate(`/voice/new/clone?from=${sound.id}`)}>
                <MicIcon />
                {t.makeVoice}
              </DropdownMenuItem></>}
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => openDetails(sound)}>
                <Maximize2Icon />
                {t.details}
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to={`/sounds/${sound.id}`}>
                  <ExpandIcon />
                  {card.fullPage}
                </Link>
              </DropdownMenuItem>
              {!can.browser_only && (
                <DropdownMenuItem asChild>
                  <Link to={`/sounds/${sound.id}/similar`}>
                    <ScanSearchIcon />
                    {t.findSimilar}
                  </Link>
                </DropdownMenuItem>
              )}
              {can.browser_only && <BrowserArtworkAction sound={sound} />}
              {webEvents.share && sound.prompt.trim() && sound.model !== "browser-htdemucs" && (
                <DropdownMenuItem onSelect={() => webEvents.share?.(sound)}>
                  <SendIcon /> {card.sharePrompt}
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onClick={() => (renameAfterMenu.current = true)}>
                <PencilIcon />
                {shared.rename}
                <span className="text-muted-foreground ml-auto text-xs">F2</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => update.mutate({ id: sound.id, patch: { favorite: !sound.favorite } })}
              >
                <StarIcon className={cn(sound.favorite && "fill-foreground text-foreground")} />
                {sound.favorite ? t.removeFavourite : t.addFavourite}
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={downloading}
                onClick={async () => {
                  setDownloading(true);
                  try {
                    const delivered = await downloadSound(
                      sound.file,
                      sound.name,
                      settings?.output_format,
                    );
                    if (settings?.output_format === "mp3" && delivered === "wav") {
                      toast.info(t.downloadedAsWav, {
                        description: t.downloadedAsWavHint,
                      });
                    }
                  } catch (e) {
                    toast.error(t.downloadFailed, { description: e instanceof Error ? e.message : undefined });
                  } finally {
                    setDownloading(false);
                  }
                }}
              >
                <DownloadIcon />
                {t.download}
              </DropdownMenuItem>
              {!can.browser_only && (
                <DropdownMenuItem onSelect={() => setExporting(true)}>
                  <FileAudioIcon />
                  {card.export}
                </DropdownMenuItem>
              )}
              {!can.browser_only && (
                <DropdownMenuItem onSelect={() => setSetDialog("add")}>
                  <LayersIcon />
                  {card.addToSet}
                </DropdownMenuItem>
              )}
              {can.reveal && (
                <DropdownMenuItem onClick={() => reveal.mutate(sound.id)}>
                  <FolderOpenIcon />
                  {card.openInFileManager[can.file_manager ?? "other"]}
                </DropdownMenuItem>
              )}
              {(stories ?? []).length > 0 && (
                <DropdownMenuSub>
                  <DropdownMenuSubTrigger>
                    <SendIcon />
                    {card.addToStory}
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent className="w-56">
                    {(stories ?? []).slice(0, 6).map((story) => (
                      <DropdownMenuItem
                        key={story.id}
                        onClick={() => addToStory(story.id, story.title)}
                      >
                        <ScrollTextIcon />
                        <span className="truncate">{story.title}</span>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuSubContent>
                </DropdownMenuSub>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onClick={() => remove(sound)}>
                <Trash2Icon />
                {shared.delete}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          {cleanDialog && <CleanDialog sound={sound} onClose={() => setCleanDialog(false)} />}
          {masterDialog && <MasterDialog sound={sound} open onOpenChange={setMasterDialog} />}
    </>
  );

  /** What people come to the Library to do with a sound, as
   *  labelled buttons on the row itself rather than three levels into the
   *  ··· menu. Labels show when the row is wide enough; narrower, the icon
   *  stays with a tooltip. */
  const quickAction = (
    key: string,
    label: string,
    icon: ReactNode,
    onClick: () => void,
    disabled = false,
  ) => (
    <Tooltip key={key}>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          disabled={disabled}
          onClick={onClick}
          aria-label={fmt(card.actionOn, { action: label, name: sound.name })}
          className="text-muted-foreground hover:text-foreground h-9 gap-1.5 px-2.5 text-sm @4xl:px-3"
        >
          {icon}
          <span className="hidden @4xl:inline">{label}</span>
        </Button>
      </TooltipTrigger>
      <TooltipContent className="@4xl:hidden">{label}</TooltipContent>
    </Tooltip>
  );
  const splitAction = can.browser_only && splittable && quickAction("split", card.splitStems, <ScissorsIcon />, splitStems, separating);
  const quickActions = (
    <>
      {!can.browser_only && quickAction("studio", t.openInStudio, <SlidersHorizontalIcon />, startStudio, opening)}
      {canExtend && quickAction("extend", card.extend, <ExpandIcon />, () => onEdit!("extend", sound))}
    </>
  );

  /* ---------------------------------------------------------------- row */
  /* One row: a generated cover tile, name/model/tags, the waveform, and a
   *  compact action rail. Shared by the dense (Generate-turn) rendering and
   *  the Library's own row below it — the only difference between the two
   *  is the outer wrapper, a plain divider versus a `Card`. */
  const row = (
    <>
        {/* The square where album art goes. Three cases, best first: real
            generated cover art if this track has any; the instrument's own
            icon if this is a stem, which is a fact we know without generating
            anything; and otherwise the gradient tile that reads as "no art"
            rather than imitating one. In list view, clicking it plays the
            sound in the fixed bottom player, same as the title next to it
            (see the `dense` note on `nameControl` above). */}
        {dense ? (
          <div
            aria-hidden="true"
            className="order-1 flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted text-foreground/55 ring-1 ring-inset ring-border"
          >
            <SoundTileArt sound={sound} />
          </div>
        ) : (
          <button
            type="button"
            onClick={playInBar}
            aria-label={fmt(card.play, { name: sound.name })}
            className="focus-visible:ring-ring/50 order-1 flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted text-foreground/55 ring-1 ring-inset ring-border outline-none focus-visible:ring-3"
          >
            <SoundTileArt sound={sound} />
          </button>
        )}

        <div className="order-2 min-w-0 flex-1 basis-full sm:basis-48">
          {nameControl}
          {/* The recipe line: the model and the settings that made this, so a
              row can be told from its neighbour that was the same prompt with
              another seed. Tags follow, as before. */}
          <p
            className="text-muted-foreground mt-0.5 flex min-w-0 items-center gap-1 truncate text-xs"
            title={recipeLine(sound, modelName)}
          >
            <QualityRepair sound={sound} className="mr-1" />
            <UserRoundIcon className="size-3 shrink-0" aria-hidden="true" />
            <span className="truncate">{recipeLine(sound, modelName)}</span>
            {sound.tags.length > 0 && (
              <>
                <span aria-hidden="true">|</span>
                <span className="truncate">{sound.tags.join(", ")}</span>
              </>
            )}
          </p>
          {sourceBadge && <div className="mt-1">{sourceBadge}</div>}
        </div>

        <WaveformPlayer
          sound={sound}
          compact
          className="order-4 min-w-0 basis-full sm:order-3 sm:flex-[2] sm:basis-0"
        />

        <div className="order-3 ml-auto flex shrink-0 items-center gap-1 sm:order-4 sm:ml-0">
          <span className="text-muted-foreground hidden text-xs lg:inline-flex">{stats}</span>

          {onReuse && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={card.reuseInGenerate}
                  onClick={() => onReuse(sound)}
                >
                  <RotateCcwIcon />
                </Button>
              </TooltipTrigger>
              <TooltipContent>{t.reusePrompt}</TooltipContent>
            </Tooltip>
          )}

          {splitAction}
          {actions}
        </div>
    </>
  );


  /* ---------------------------------------------------------------- track */
  if (track) {
    const license = models?.find((m) => m.id === sound.model)?.license;
    const log = [
      sound.source === "mcp" ? fmt(card.byClient, { client: sound.client ?? t.agent }) : null,
      formatRelative(sound.created_at),
      formatBytes(sound.size_bytes),
      ...sound.tags,
    ]
      .filter(Boolean)
      .join(" · ");
    return (
      <li
        data-sound-row
        onContextMenu={(e) => {
          // Right-click opens the row's ··· menu, as a context menu would.
          if ((e.target as Element).closest("input, textarea, [role=menu]")) return;
          e.preventDefault();
          setMoreOpen(true);
        }}
        onClick={(e) => {
          // Buttons and menus inside the row do their own thing.
          if ((e.target as Element).closest("button, a, input, label, [role=menu], [role=dialog]")) return;
          if (selection) return selection.onToggle();
          // A click on the row plays it in the bottom player; the title and
          // the ··· menus open details.
          playInBar();
        }}
        className={cn(
          "relative grid cursor-pointer grid-cols-[3.25rem_minmax(0,1fr)_auto] items-center gap-x-4 rounded-lg px-3 py-2.5 transition-colors duration-(--duration-fast) hover:bg-muted/60",
          // Narrow to wide: length, then model, then licence join the row.
          // The labelled actions take width first, so the model column waits
          // until the name still has room beside them.
          "@3xl:grid-cols-[3.25rem_minmax(0,1fr)_4rem_auto]",
          "@6xl:grid-cols-[3.25rem_minmax(0,1fr)_9rem_4rem_auto]",
          "@7xl:grid-cols-[3.25rem_minmax(0,1fr)_8.5rem_9rem_4rem_auto]",
          playing &&
            "bg-muted/60 before:bg-signal before:absolute before:inset-y-2 before:left-0 before:w-0.5 before:rounded-full",
          fresh && "sb-arrive",
          className,
        )}
        style={style}
      >
        {selection ? (
          <label className="flex size-13 cursor-pointer items-center justify-center">
            <input
              type="checkbox"
              className="accent-primary size-4"
              aria-label={fmt(card.select, { name: sound.name })}
              checked={selection.selected}
              onChange={selection.onToggle}
            />
          </label>
        ) : <button
          type="button"
          onClick={playInBar}
          aria-label={fmt(card.play, { name: sound.name })}
          className="group/tile focus-visible:ring-ring/50 bg-muted text-foreground/55 ring-border relative flex size-13 items-center justify-center overflow-hidden rounded-md ring-1 ring-inset outline-none focus-visible:ring-3"
        >
          <SoundTileArt sound={sound} />
          {/* On hover (or focus) the tile says what a click does: a play
              button over a dimmed tile. */}
          <span
            aria-hidden="true"
            className="bg-background/70 text-foreground absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-(--duration-fast) group-hover/tile:opacity-100 group-focus-visible/tile:opacity-100"
          >
            <PlayIcon className="size-5 fill-current" />
          </span>
        </button>}
        <div className="min-w-0">
          {editableName(
            (name) => (
              <button
                type="button"
                onClick={() => openDetails(sound)}
                onKeyDown={onNameKey}
                aria-label={fmt(card.detailsFor, { name })}
                aria-keyshortcuts="F2"
                title={t.details}
                className="focus-visible:ring-ring/50 block max-w-full truncate rounded text-left text-base font-medium outline-none hover:underline focus-visible:ring-3"
              >
                {name}
              </button>
            ),
            "text-base font-medium",
          )}
          <p className="text-muted-foreground mt-0.5 truncate text-sm" title={log}>
            <QualityRepair sound={sound} className="mr-2 align-middle" />
            {/* The model rides here until the row is wide enough for its own
                column. */}
            <span className="@6xl:hidden">{modelName ?? sound.model} · </span>
            {log}
          </p>
        </div>
        <span className="hidden min-w-0 @7xl:block">{license && <LicenseChip license={license} />}</span>
        <span className="text-muted-foreground hidden truncate text-sm @6xl:block" title={recipeLine(sound, modelName)}>
          {modelName ?? sound.model}
        </span>
        <span className="text-muted-foreground hidden text-right text-sm tabular-nums @3xl:block">
          {formatDuration(sound.duration_s)}
        </span>
        <div className="flex items-center gap-0.5">
          {/* On a phone-width list the name needs the room; the same three
              actions head the ··· menu. */}
          {splitAction}
          <span className="hidden @xl:contents">{quickActions}</span>
          {extraAction}
          {actions}
        </div>
        {stemDialog}
        {studioDialogEl}
        {exportDialogEl}
      </li>
    );
  }

  if (dense) {
    return (
      <div
        className={cn(
          "border-border/60 flex flex-wrap items-center gap-x-4 gap-y-2 border-b px-2 py-2.5 transition-colors last:border-b-0 hover:bg-muted/40",
          fresh && "sb-arrive",
          className,
        )}
        style={style}
      >
        {row}
        {stemDialog}
        {studioDialogEl}
        {exportDialogEl}
      </div>
    );
  }

  /* ------------------------------------------------------------------ row (Library) */
  return (
    <Card
      className={cn(
        "flex-row flex-wrap items-center gap-x-4 gap-y-2 rounded-lg p-2.5 transition-[background-color,box-shadow] duration-(--duration-fast) hover:bg-muted/30 hover:ring-border-strong/40",
        fresh && "sb-arrive",
        className,
      )}
      style={style}
    >
      {row}
      {stemDialog}
      {studioDialogEl}
      {exportDialogEl}
    </Card>
  );
}

/**
 * What goes inside a sound's 44px tile.
 *
 * Split out because the dense and card layouts wrap it in different elements
 * (a div and a play button) and duplicating the three-way choice between them
 * is how the two drift apart.
 *
 * The stem case leans on `instrumentIcon`'s `matched` flag rather than on
 * "the name ends in brackets": non-destructive edits also produce names like
 * "Kick (trim)", and giving those a random instrument icon would be worse than
 * giving them none.
 */
export function SoundTileArt({ sound }: { sound: Sound }) {
  const [failed, setFailed] = useState(false);
  const stem = instrumentIcon(stemSuffix(sound.name) ?? "");
  // A spoken sound has no cover of its own, but the voice that read it may
  // have an avatar — one shared query, so a page of rows costs one fetch.
  // The voice may since have been deleted, in which case this finds nothing
  // and the row falls through to the icon like any other art-less sound.
  // Unconditionally, not folded into the `??` chain below: short-circuiting
  // past it would make the hook conditional on the sound having its own cover.
  const voice = useVoice(sound.voice_id);
  const art = sound.artwork ?? voice?.artwork ?? stockPortrait(voice?.voice_id) ?? null;

  if (art && !failed) {
    return (
      <img
        src={art}
        alt=""
        loading="lazy"
        onError={() => setFailed(true)}
        className="size-full object-cover"
      />
    );
  }
  if (stem.matched) {
    const { Icon } = stem;
    return <Icon className="text-foreground/70 size-5" aria-hidden="true" />;
  }
  if (sound.peaks?.length) return <PeakGlyph peaks={sound.peaks} />;
  return <AudioLinesIcon className="text-foreground/70 size-5" aria-hidden="true" />;
}

/** The "(vocals)" out of "Cold Corner (vocals)", or null. */
function stemSuffix(name: string): string | null {
  const m = /\(([^()]+)\)\s*$/.exec(name);
  return m ? m[1]! : null;
}

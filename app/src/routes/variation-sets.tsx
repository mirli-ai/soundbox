/** Every variation set, and one opened: its takes, how they play, and Export. */

import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";

import { EmptyState } from "@/components/empty-state";
import { LibraryKindChips, ShelfTile } from "@/components/library-shelves";
import { RichPicker } from "@/components/rich-picker";
import { SoundCard } from "@/components/sound-card";
import { SoundExportDialog } from "@/components/sound-export-dialog";
import { Button } from "@/components/ui/button";
import { InlineEdit } from "@/components/ui/inline-edit";
import { Skeleton } from "@/components/ui/skeleton";
import { AmountSlider } from "@/components/variants-dialog";
import { count, useText } from "@/i18n/app";
import { libraryText } from "@/i18n/en/app/library";
import { sharedText } from "@/i18n/en/app/shared";
import { shellText } from "@/i18n/en/app/shell";
import { fmt } from "@/i18n/format";
import { errorMessage } from "@/lib/api";
import { DownloadIcon, LayersIcon, PlayIcon, Trash2Icon, XIcon } from "@/lib/icons";
import { useModels } from "@/lib/queries";
import { nextTake, playTake } from "@/lib/variation-player";
import {
  useDeleteSet,
  useUpdateSet,
  useVariationSet,
  useVariationSets,
  VARIATION_MODES,
  type VariationSet,
} from "@/lib/variation-sets";

function LibraryButton() {
  const { pages } = useText(shellText);
  return (
    <Button variant="outline" asChild>
      <Link to="/library">{pages.library}</Link>
    </Button>
  );
}

export function VariationSetsPage() {
  const t = useText(libraryText).sets;
  const navigate = useNavigate();
  const { data: sets, isError, error } = useVariationSets();
  const remove = useDeleteSet();
  return (
    <div className="space-y-5">
      <h1 className="font-heading text-3xl font-semibold tracking-tight">{t.title}</h1>
      <LibraryKindChips value="sets" onChange={(kind) => navigate(kind === "all" ? "/library" : `/library?kind=${kind}`)} />
      {isError ? (
        <EmptyState tone="error" title={t.loadFailed}>
          {errorMessage(error)}
        </EmptyState>
      ) : !sets ? (
        <Skeleton className="h-36 w-full" />
      ) : sets.length === 0 ? (
        <EmptyState icon={LayersIcon} title={t.empty} action={<LibraryButton />} />
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-4">
          {sets.map((s) => (
            <div key={s.id} className="group relative">
              <ShelfTile name={s.name} count={s.sound_ids.length} to={`/library/sets/${s.id}`} />
              <Button
                variant="secondary"
                size="icon-sm"
                aria-label={fmt(t.delete, { name: s.name })}
                className="absolute top-1.5 right-1.5 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 no-hover:opacity-100"
                onClick={() => remove(s, { description: t.soundsStay })}
              >
                <Trash2Icon />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function VariationSetPage() {
  const { id = "" } = useParams();
  const t = useText(libraryText).sets;
  const { data: set, isError, error } = useVariationSet(id);
  if (isError) {
    return (
      <EmptyState tone="error" title={t.loadFailed}>
        {errorMessage(error)}
      </EmptyState>
    );
  }
  // Keyed, so one set's sliders and last take never carry into the next.
  return set ? <OpenSet key={set.id} set={set} /> : <Skeleton className="h-64 w-full" />;
}

function OpenSet({ set }: { set: VariationSet }) {
  const t = useText(libraryText).sets;
  const shared = useText(sharedText);
  const navigate = useNavigate();
  const { data: models } = useModels();
  const update = useUpdateSet(set.id);
  const remove = useDeleteSet();
  const [pitch, setPitch] = useState(set.pitch_semitones);
  const [volume, setVolume] = useState(set.volume_db);
  const [exporting, setExporting] = useState(false);
  const [playing, setPlaying] = useState<string | null>(null);
  const last = useRef(-1);

  useEffect(() => setPitch(set.pitch_semitones), [set.pitch_semitones]);
  useEffect(() => setVolume(set.volume_db), [set.volume_db]);

  const { sounds } = set;
  const play = () => {
    last.current = nextTake(set.mode, sounds.length, last.current);
    const take = sounds[last.current]!;
    setPlaying(take.id);
    playTake(take.file, { mode: set.mode, pitch_semitones: pitch, volume_db: volume }).catch((e) =>
      toast.error(t.playFailed, { description: errorMessage(e) }),
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <InlineEdit
            value={set.name}
            onCommit={(name) => update.mutateAsync({ name })}
            label={t.setName}
            as="h1"
            className="font-heading text-3xl font-semibold tracking-tight"
          />
          <p className="text-muted-foreground mt-1">{count(shared.sounds, sounds.length)}</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="ghost"
            size="icon"
            aria-label={fmt(t.delete, { name: set.name })}
            onClick={() => {
              remove(set, { description: t.soundsStay });
              navigate("/library/sets");
            }}
          >
            <Trash2Icon />
          </Button>
          <Button variant="outline" disabled={!sounds.length} onClick={() => setExporting(true)}>
            <DownloadIcon />
            {t.export}
          </Button>
          <Button disabled={!sounds.length} onClick={play}>
            <PlayIcon />
            {t.playNext}
          </Button>
        </div>
      </div>

      <div className="grid max-w-3xl items-start gap-5 sm:grid-cols-3">
        <div className="grid gap-1.5">
          <span className="text-sm">{t.order}</span>
          <RichPicker
            groups={[{ items: VARIATION_MODES.map((mode) => ({ mode })) }]}
            value={set.mode}
            onChange={(_, o) => update.mutate({ mode: o.mode })}
            keyOf={(o) => o.mode}
            textOf={(o) => t.modes[o.mode]}
            renderItem={(o) => <span className="block truncate text-sm">{t.modes[o.mode]}</span>}
            placeholder={t.order}
            ariaLabel={t.order}
          />
        </div>
        <AmountSlider
          label={t.randomPitch}
          text={fmt(t.semitones, { amount: pitch })}
          value={pitch}
          max={6}
          step={0.5}
          onChange={setPitch}
          onCommit={(v) => update.mutate({ pitch_semitones: v })}
        />
        <AmountSlider
          label={t.randomVolume}
          text={fmt(t.decibels, { amount: volume })}
          value={volume}
          max={12}
          step={0.5}
          onChange={setVolume}
          onCommit={(v) => update.mutate({ volume_db: v })}
        />
      </div>

      {sounds.length === 0 ? (
        <EmptyState icon={LayersIcon} title={t.emptySet} action={<LibraryButton />} />
      ) : (
        <ul aria-label={t.takes} className="@container -mx-2 grid gap-px">
          {sounds.map((sound) => (
            <SoundCard
              key={sound.id}
              track
              sound={sound}
              modelName={models?.find((m) => m.id === sound.model)?.name}
              className={playing === sound.id ? "bg-muted/60" : undefined}
              extraAction={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={fmt(t.removeFromSet, { name: sound.name })}
                  title={t.remove}
                  onClick={() => update.mutate({ sound_ids: sounds.filter((s) => s.id !== sound.id).map((s) => s.id) })}
                >
                  <XIcon />
                </Button>
              }
            />
          ))}
        </ul>
      )}

      {exporting && <SoundExportDialog sounds={sounds} set={set} onClose={() => setExporting(false)} />}
    </div>
  );
}

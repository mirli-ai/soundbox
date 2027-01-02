/** `/sounds/:id/similar`: the sounds in the library most like one of them. */

import { useState } from "react";
import { useParams } from "react-router-dom";

import { EmptyState } from "@/components/empty-state";
import { SoundCard } from "@/components/sound-card";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { count, useText } from "@/i18n/app";
import { libraryText } from "@/i18n/en/app/library";
import { errorMessage, type Sound } from "@/lib/api";
import { ScanSearchIcon } from "@/lib/icons";
import { useModels, useSound } from "@/lib/queries";
import { useSimilarSounds } from "@/lib/similar";

export function SimilarSoundsPage() {
  const { id = "" } = useParams();
  // Keyed: one sound's results never show under the next.
  return <Similar key={id} id={id} />;
}

function Similar({ id }: { id: string }) {
  const t = useText(libraryText).similar;
  const [related, setRelated] = useState(false);
  const { data: source } = useSound(id);
  const { data: models } = useModels();
  const { data: found, isError, error } = useSimilarSounds(id, related);
  const row = (sound: Sound) => (
    <SoundCard key={sound.id} track sound={sound} modelName={models?.find((m) => m.id === sound.model)?.name} />
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">{t.title}</h1>
        <label className="flex items-center gap-2 text-sm">
          <Switch checked={related} onCheckedChange={setRelated} />
          {t.includeVersions}
        </label>
      </div>
      {source && <ul className="border-border @container -mx-2 border-b pb-3">{row(source)}</ul>}
      <p role="status" className="text-muted-foreground text-sm empty:hidden">
        {found?.pending ? count(t.pending, found.pending) : null}
      </p>
      {isError ? (
        <EmptyState tone="error" title={t.loadFailed}>
          {errorMessage(error)}
        </EmptyState>
      ) : !found ? (
        <Skeleton className="h-36 w-full" />
      ) : !found.comparable ? (
        <EmptyState icon={ScanSearchIcon} title={t.notComparable}>
          {t.notComparableHint}
        </EmptyState>
      ) : found.items.length ? (
        <ul aria-label={t.title} className="@container -mx-2 grid gap-px">
          {found.items.map((i) => row(i.sound))}
        </ul>
      ) : found.pending ? (
        <Skeleton className="h-36 w-full" />
      ) : (
        <EmptyState icon={ScanSearchIcon} title={t.empty} />
      )}
    </div>
  );
}

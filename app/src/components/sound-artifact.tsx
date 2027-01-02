/**
 * The selected clip's sample details, as a panel in the studio's stack.
 *
 * The same material as `/sounds/:id` — the waveform editor, the stems, and the
 * generation provenance — without leaving the arrangement to see it. Going to
 * the detail page in another tab to check what seed made a line, then coming
 * back to the timeline, is the trip this exists to remove.
 *
 * It reuses `SoundEditor` rather than drawing a second, smaller waveform:
 * every tool in it is non-destructive and writes a new derived clip, which is
 * exactly as true here as it is on the detail page. The provenance is laid out
 * two-up instead of as a full-width list, because a panel is wider than it is
 * tall and a single column of twelve facts would need scrolling that a grid
 * does not.
 */

import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ExternalLinkIcon } from "@/lib/icons";

import { useText } from "@/i18n/app";
import { soundText } from "@/i18n/en/app/sound";
import { fmt } from "@/i18n/format";
import { MasterCompare } from "@/components/master-compare";
import { SoundEditor } from "@/components/sound-editor";
import { StemMixer } from "@/components/stem-mixer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatBytes, formatDuration, formatHz, formatRelative } from "@/lib/format";
import { useCan, useModels, useSounds } from "@/lib/queries";
import { currentStems, isStemOf, separatorIds, type StemLevels } from "@/lib/stems";
import { formatLoop } from "@/lib/loops";
import type { Sound } from "@/lib/api";

function Fact({ label, value }: { label: string; value: React.ReactNode }) {
  if (value === null || value === undefined || value === "") return null;
  return (
    <div className="border-border/60 flex items-baseline justify-between gap-3 border-b py-1.5 text-xs last:border-0">
      <dt className="text-muted-foreground shrink-0">{label}</dt>
      <dd className="min-w-0 truncate text-right font-medium tabular-nums">{value}</dd>
    </div>
  );
}

function Stems({ sound }: { sound: Sound }) {
  const { data: models } = useModels();
  const { data: children } = useSounds({ parent_id: sound.id, limit: 64 });
  const can = useCan();
  const [levels, setLevels] = useState<StemLevels>({});
  const stems = useMemo(() => {
    const separators = separatorIds(models);
    return currentStems((children?.items ?? []).filter((s) => isStemOf(s, sound.model, separators)));
  }, [children, models]);
  if (stems.length === 0) return null;
  return (
    <StemMixer
      key={stems.map((s) => s.id).join()}
      source={sound}
      stems={stems}
      levels={levels}
      onLevelsChange={setLevels}
      canSave={!can.browser_only}
      className="mt-3"
    />
  );
}

export function SoundArtifact({ sound }: { sound: Sound | null }) {
  const { actions, facts, panel: t } = useText(soundText);
  const { data: models } = useModels();

  if (sound === null) {
    return (
      <div className="text-muted-foreground flex flex-1 items-center justify-center p-6 text-center text-sm">
        {t.nothingSelected}
      </div>
    );
  }

  const modelName = models?.find((m) => m.id === sound.model)?.name ?? sound.model;

  return (
    <div className="min-h-0 flex-1 overflow-y-auto p-3">
      {/* Keyed on the clip: the editor holds a WaveSurfer instance and a
          selection, and both belong to the sound that was on screen when they
          were made. */}
      <SoundEditor key={sound.id} sound={sound} />

      <MasterCompare sound={sound} className="mt-3" />

      <Stems key={`stems-${sound.id}`} sound={sound} />

      <div className="mt-4 flex items-center gap-2">
        <h3 className="text-sm font-medium">{t.generationDetails}</h3>
        {modelName && (
          <Badge variant="secondary" className="text-[11px] font-normal">
            {modelName}
          </Badge>
        )}
        <Button variant="ghost" size="sm" className="ml-auto h-7 gap-1 text-xs" asChild>
          <Link to={`/sounds/${sound.id}`}>
            {t.fullPage}
            <ExternalLinkIcon className="size-3" />
          </Link>
        </Button>
      </div>

      <dl className="mt-1 grid gap-x-6 sm:grid-cols-2">
        <Fact label={facts.prompt} value={sound.prompt} />
        <Fact label={facts.negative} value={sound.negative_prompt} />
        <Fact label={facts.seed} value={sound.seed} />
        <Fact label={facts.steps} value={sound.steps} />
        <Fact label={facts.cfg} value={sound.cfg} />
        <Fact label={facts.duration} value={formatDuration(sound.duration_s)} />
        <Fact label={facts.loop} value={formatLoop(sound.loop_points)} />
        <Fact
          label={facts.sampleRate}
          value={fmt(sound.channels === 2 ? facts.stereo : facts.mono, { rate: formatHz(sound.sample_rate) })}
        />
        <Fact label={facts.file} value={formatBytes(sound.size_bytes)} />
        <Fact label={facts.created} value={formatRelative(sound.created_at)} />
        <Fact
          label={facts.source}
          value={sound.source === "mcp" ? (sound.client ?? actions.agent) : (facts.sources[sound.source] ?? sound.source)}
        />
      </dl>
    </div>
  );
}

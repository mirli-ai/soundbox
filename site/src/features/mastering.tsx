/**
 * `/music/mastering`: one mix and its three masters, switched while they play.
 * Renders in `public/features/mastering/`, recorded in
 * `public/features/renders.json`.
 */

import { useMemo, useState } from "react";

import { useMessages } from "@/i18n/context";
import { assetUrl } from "@/lib/asset-url";

import { Choice, FeaturePage, LayerTransport } from "./page";
import { useLayers, type Layer } from "./use-layers";

const VERSIONS = ["original", "warm", "balanced", "bright"] as const;
type Version = (typeof VERSIONS)[number];

const LAYERS: Layer[] = VERSIONS.map((id) => ({ id, url: assetUrl(`/features/mastering/${id}.mp3`), durationS: 18 }));

export function MasteringPage() {
  const t = useMessages().features.mastering;
  const [version, setVersion] = useState<Version>("original");
  const gains = useMemo(() => ({ [version]: 1 }), [version]);
  const audio = useLayers(t.demo.song, LAYERS, gains, version);

  return (
    <FeaturePage
      path="/music/mastering"
      copy={t}
      docs="/docs/library-editing#master-a-song"
      links={[
        { to: "/music/stems", label: t.links.stems },
        { to: "/music", label: t.links.music },
      ]}
    >
      <div className="border-border rounded-md border p-4">
        <LayerTransport audio={audio} label={t.demo.song} />
        <Choice
          label={t.demo.version}
          options={VERSIONS.map((id) => ({ id, label: t.versions[id].name }))}
          value={version}
          onChange={setVersion}
        />
        <p className="text-muted-foreground mt-3 text-sm" aria-live="polite">
          {t.versions[version].does}
        </p>
      </div>
      <p className="text-muted-foreground mt-3 text-sm">{t.note}</p>
    </FeaturePage>
  );
}

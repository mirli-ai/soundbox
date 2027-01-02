/** Who speaks in the video, and the voice each is dubbed in. */

import { useMemo } from "react";
import { Link } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { InlineEdit } from "@/components/ui/inline-edit";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { VoiceCombobox } from "@/components/voice-filters";
import type { Voice } from "@/lib/api";
import type { Dub, DubPatch, DubSpeaker } from "@/lib/dub-api";
import { PlusIcon, XIcon } from "@/lib/icons";

/** Value of "the speaker's own voice" in the voice picker. */
const OWN = "own";

export type ChangeSpeakers = (change: (speakers: DubSpeaker[]) => NonNullable<DubPatch["speakers"]>) => Promise<unknown>;

/** The lowest "Speaker N" nobody has. */
function freeName(speakers: DubSpeaker[]): string {
  let n = 1;
  while (speakers.some((s) => s.name === `Speaker ${n}`)) n++;
  return `Speaker ${n}`;
}

export function Speakers({
  dub,
  voices,
  max,
  locked,
  onChange,
  onRemove,
  onConsent,
}: {
  dub: Dub;
  /** Undefined until they have loaded. */
  voices: Voice[] | undefined;
  max: number;
  locked: boolean;
  onChange: ChangeSpeakers;
  onRemove: (speaker: DubSpeaker) => void;
  onConsent: (consent: boolean) => void;
}) {
  const cloned = useMemo(() => (voices ?? []).filter((v) => v.kind === "clone" && v.reference_file), [voices]);
  /** Without a video there is nobody to copy. */
  const copies = dub.video !== null;
  const options = useMemo(
    () => [
      ...(copies ? [{ value: OWN, label: "Speaker's own voice" }] : []),
      ...cloned.map((v) => ({ value: v.id, label: v.name })),
    ],
    [cloned, copies],
  );
  const several = dub.speakers.length > 1;
  const own = dub.speakers.filter((s) => s.voice_id === null).length;
  const edit = (id: string, patch: Partial<DubSpeaker>) =>
    onChange((speakers) => speakers.map((s) => (s.id === id ? { ...s, ...patch } : s)));

  return (
    <div className="border-border space-y-4 border-t pt-4">
      <div className="space-y-1.5">
        <div className="flex min-h-7 items-center justify-between gap-2">
          <Label>{several ? "Speakers" : "Voice"}</Label>
          {dub.speakers.length < max && (
            <Button
              variant="ghost"
              size="sm"
              className="pointer-coarse:h-11"
              disabled={locked}
              onClick={() => void onChange((speakers) => [...speakers, { name: freeName(speakers), voice_id: null }])}
            >
              <PlusIcon />
              Add speaker
            </Button>
          )}
        </div>
        <ul className="space-y-2" aria-label="Speakers">
          {dub.speakers.map((s) => (
            <li key={s.id} className="flex items-center gap-2">
              {several && (
                <InlineEdit
                  value={s.name}
                  label="Speaker name"
                  className="w-20 shrink-0 truncate sm:w-28 text-sm"
                  onCommit={(name) => edit(s.id, { name })}
                />
              )}
              <VoiceCombobox
                aria-label={several ? `Voice of ${s.name}` : "Voice"}
                className="min-w-0 flex-1 pointer-coarse:h-11"
                voices={cloned}
                value={s.voice_id ?? (copies ? OWN : null)}
                placeholder="Choose a voice"
                disabled={locked}
                options={options}
                onChange={(v) => void edit(s.id, { voice_id: v === OWN ? null : v })}
              />
              {several && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="pointer-coarse:size-11"
                  aria-label={`Remove ${s.name}`}
                  disabled={locked}
                  onClick={() => onRemove(s)}
                >
                  <XIcon />
                </Button>
              )}
            </li>
          ))}
        </ul>
        {!copies && voices && cloned.length === 0 && (
          <Link to="/voice/new/clone" className="text-sm underline underline-offset-4">
            Clone a voice
          </Link>
        )}
      </div>
      {copies && own > 0 && (
        <div className="flex items-center justify-between gap-4">
          <Label htmlFor="dub-consent" className="leading-snug">
            {own > 1 ? "I have permission to use these voices" : "I have permission to use this voice"}
          </Label>
          <Switch id="dub-consent" checked={Boolean(dub.consent_at)} disabled={locked} onCheckedChange={onConsent} />
        </div>
      )}
    </div>
  );
}

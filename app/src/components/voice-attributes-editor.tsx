/** A voice's attributes and tags in its details panel. Each saves when set. */

import { useState } from "react";

import { getText, useText } from "@/i18n/app";
import { voicesText } from "@/i18n/en/app/voices";

import { FilterChip } from "@/components/filter-pills";
import { Combobox } from "@/components/ui/combobox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Voice, VoiceAttributes } from "@/lib/api";
import { useUpdateVoice } from "@/lib/queries";
import {
  ATTRIBUTES,
  ATTRIBUTE_VALUES,
  VOICE_LANGUAGES,
  attributeLabel,
  englishLabel,
  type AttributeKey,
} from "@/lib/voice-attributes";

const UNSET = "";
const MAX_TAGS = 20;

function choices(key: Exclude<AttributeKey, "accent">, current: string | null) {
  const values: string[] =
    key === "language"
      ? [...new Set([...VOICE_LANGUAGES, ...(current ? [current] : [])])].sort((a, b) =>
          attributeLabel(key, a).localeCompare(attributeLabel(key, b)),
        )
      : [...ATTRIBUTE_VALUES[key]];
  return [
    { value: UNSET, label: getText(voicesText).attributes.notSet },
    ...values.map((v) => ({ value: v, label: attributeLabel(key, v), keywords: `${v} ${englishLabel(key, v)}` })),
  ];
}

export function VoiceAttributesEditor({ voice }: { voice: Voice }) {
  const t = useText(voicesText).attributes;
  const update = useUpdateVoice();
  const attributes = voice.attributes;
  const tags = voice.tags ?? [];
  const [accent, setAccent] = useState(attributes?.accent ?? "");
  const [tag, setTag] = useState("");

  const set = (patch: Partial<VoiceAttributes>) => update.mutate({ id: voice.id, patch: { attributes: patch } });
  const setTags = (next: string[]) => update.mutate({ id: voice.id, patch: { tags: next } });
  const saveAccent = () => {
    const next = accent.trim() || null;
    if (next !== (attributes?.accent ?? null)) set({ accent: next });
  };
  const addTag = () => {
    const next = tag.trim();
    setTag("");
    if (next && !tags.some((t) => t.toLowerCase() === next.toLowerCase())) setTags([...tags, next]);
  };

  return (
    <div className="grid gap-3">
      <div className="grid grid-cols-2 gap-x-2 gap-y-3">
        {ATTRIBUTES.map(({ key, label }) => (
          <div key={key} className="grid min-w-0 gap-1">
            {key === "accent" ? (
              <>
                <Label htmlFor={`voice-accent-${voice.id}`} className="text-muted-foreground text-xs leading-none">
                  {label}
                </Label>
                <Input
                  id={`voice-accent-${voice.id}`}
                  className="h-8"
                  value={accent}
                  maxLength={60}
                  placeholder={t.notSet}
                  onChange={(e) => setAccent(e.target.value)}
                  onBlur={saveAccent}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") saveAccent();
                  }}
                />
              </>
            ) : (
              <>
                <span className="text-muted-foreground text-xs leading-none font-medium">{label}</span>
                <Combobox
                  aria-label={label}
                  value={attributes?.[key] ?? UNSET}
                  options={choices(key, attributes?.[key] ?? null)}
                  onChange={(v) => set({ [key]: v || null })}
                />
              </>
            )}
          </div>
        ))}
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor={`voice-tag-${voice.id}`} className="text-muted-foreground text-xs leading-none">
          {t.tags}
        </Label>
        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {tags.map((t) => (
              <FilterChip key={t} label={t} onClear={() => setTags(tags.filter((x) => x !== t))} />
            ))}
          </div>
        )}
        {tags.length < MAX_TAGS && (
          <Input
            id={`voice-tag-${voice.id}`}
            className="h-8"
            value={tag}
            maxLength={40}
            placeholder={t.addTag}
            onChange={(e) => setTag(e.target.value)}
            onBlur={addTag}
            onKeyDown={(e) => {
              if (e.key === "Enter") addTag();
            }}
          />
        )}
      </div>
    </div>
  );
}

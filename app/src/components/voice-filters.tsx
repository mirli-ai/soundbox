/**
 * Filtering voices by attribute, the same way everywhere: one pill per
 * attribute that some voice has set, each value with its count. The Voice Lab
 * shows the pills in its filter row; a picker shows them under its search.
 */

import { useMemo, useState } from "react";

import { useText } from "@/i18n/app";
import { voicesText } from "@/i18n/en/app/voices";

import { FilterMenu } from "@/components/filter-pills";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import { VoiceAvatar } from "@/components/voice-avatar";
import type { Voice } from "@/lib/api";
import {
  attributeFacets,
  matchesFacets,
  voiceSearchText,
  type AttributeFilter,
  type Tagged,
} from "@/lib/voice-attributes";
import { cn } from "@/lib/utils";

/** The pills alone, for a row that has other filters in it. */
export function VoiceFilterMenus({
  voices,
  filter,
  onChange,
  compact,
}: {
  voices: Tagged[];
  filter: AttributeFilter;
  onChange: (next: AttributeFilter) => void;
  compact?: boolean;
}) {
  useText(voicesText); // attributeFacets reads its labels
  const facets = attributeFacets(voices, filter);
  return facets.map((f) => (
    <FilterMenu
      key={f.key}
      label={f.label}
      compact={compact}
      value={filter[f.key] ?? null}
      valueLabel={f.options.find((o) => o.value === filter[f.key])?.label}
      anyLabel={f.any}
      options={f.options.map((o) => ({ value: o.value, label: o.label, hint: String(o.count) }))}
      onChange={(v) => onChange({ ...filter, [f.key]: v ?? undefined })}
    />
  ));
}

/** The pills as a picker's toolbar, or nothing when no voice has attributes. */
export function VoiceFilterBar({
  className,
  ...props
}: {
  voices: Tagged[];
  filter: AttributeFilter;
  onChange: (next: AttributeFilter) => void;
  className?: string;
}) {
  const t = useText(voicesText);
  if (!props.voices.some((v) => Object.values(v.attributes ?? {}).some(Boolean))) return null;
  return (
    <div role="group" aria-label={t.picker.filters} className={cn("flex flex-wrap gap-1", className)}>
      <VoiceFilterMenus {...props} compact />
    </div>
  );
}

/** A searchable voice picker with the attribute pills. An option whose value
 *  isn't one of `voices` ("No voice") is always offered. */
export function VoiceCombobox({
  voices,
  options,
  ...props
}: {
  voices: (Tagged & { id: string; name?: string; kind?: Voice["kind"] })[];
  options: ComboboxOption[];
} & Omit<React.ComponentProps<typeof Combobox>, "options" | "toolbar" | "shows">) {
  const t = useText(voicesText);
  const [filter, setFilter] = useState<AttributeFilter>({});
  const byId = useMemo(() => new Map(voices.map((v) => [v.id, v])), [voices]);
  const searchable = useMemo(
    () =>
      options.map((o) => {
        const voice = byId.get(o.value);
        if (!voice) return o;
        return {
          ...o,
          keywords: `${o.keywords ?? ""} ${voiceSearchText(voice)}`,
          icon:
            o.icon ??
            (voice.kind ? <VoiceAvatar voice={voice as Voice} className="size-5 shrink-0 rounded-full" /> : undefined),
        };
      }),
    // `t`: the search text has the labels in the current language.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [options, byId, t],
  );
  return (
    <Combobox
      searchPlaceholder={t.picker.search}
      {...props}
      options={searchable}
      toolbar={<VoiceFilterBar voices={voices} filter={filter} onChange={setFilter} className="border-border/60 border-b p-2" />}
      shows={(value) => {
        const voice = byId.get(value);
        return !voice || matchesFacets(voice, filter);
      }}
    />
  );
}

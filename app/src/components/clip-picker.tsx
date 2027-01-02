/**
 * The timeline's "+": a sound out of the library, at the playhead. What the
 * library doesn't have yet is one row below it: import it, generate it, or
 * write it as a line.
 */

import { useDeferredValue, useState, type ReactNode } from "react";

import { RichPicker } from "@/components/rich-picker";
import { SoundOption } from "@/components/sound-option";
import { Button } from "@/components/ui/button";
import { useText } from "@/i18n/app";
import { createText } from "@/i18n/en/app/create";
import { fmt } from "@/i18n/format";
import type { Sound } from "@/lib/api";
import { MicIcon, PlusIcon, SparklesIcon, UploadIcon } from "@/lib/icons";
import { useSounds } from "@/lib/queries";

export function ClipPicker({
  disabled,
  onPick,
  onImport,
  onGenerate,
  onVoiceLine,
  trigger,
}: {
  disabled: boolean;
  onPick: (sound: Sound) => void;
  onImport: () => void;
  onGenerate?: () => void;
  onVoiceLine: () => void;
  /** What opens it; the toolbar's + by default. */
  trigger?: ReactNode;
}) {
  const t = useText(createText).clips;
  const [query, setQuery] = useState("");
  const q = useDeferredValue(query.trim());
  // Asked of the server: the library is longer than one page.
  const sounds = useSounds({ limit: 60, q: q || undefined });
  const items = sounds.data?.items ?? [];
  const total = sounds.data?.total ?? 0;
  const more = [
    { label: t.import, icon: UploadIcon, run: onImport },
    ...(onGenerate ? [{ label: t.generate, icon: SparklesIcon, run: onGenerate }] : []),
    { label: t.voiceLine, icon: MicIcon, run: onVoiceLine },
  ];
  return (
    <RichPicker
      ariaLabel={t.sounds}
      groups={[{ items, label: total > items.length ? fmt(t.shown, { shown: items.length, total }) : undefined }]}
      value={null}
      onChange={(_, sound) => onPick(sound)}
      keyOf={(s) => s.id}
      textOf={(s) => s.name}
      renderItem={(s) => <SoundOption sound={s} />}
      placeholder={null}
      searchPlaceholder={t.search}
      empty={
        sounds.isLoading ? t.loading : sounds.isError ? t.loadFailed : q ? undefined : t.none
      }
      contentClassName="w-80"
      onSearch={setQuery}
      trigger={trigger ?? (
        <Button
          variant="ghost"
          size="icon-sm"
          disabled={disabled}
          aria-label={t.add}
          title={t.add}
        >
          <PlusIcon />
        </Button>
      )}
      footer={(close) => (
        <div
          className="border-border flex gap-1 border-t p-1"
          // Space presses the button rather than playing the story.
          onKeyDown={(e) => e.key === " " && e.stopPropagation()}
        >
          {more.map(({ label, icon: Icon, run }) => (
            <Button
              key={label}
              variant="ghost"
              size="sm"
              className="flex-1"
              onClick={() => {
                close();
                run();
              }}
            >
              <Icon />
              {label}
            </Button>
          ))}
        </div>
      )}
    />
  );
}

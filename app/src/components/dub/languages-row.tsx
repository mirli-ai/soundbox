/** The dub's languages: which one is shown, how far each is, add and remove. */

import { languageInfo, languageOption, languageState } from "@/components/dub/model";
import { TogglePill } from "@/components/filter-pills";
import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import type { Dub, DubLanguage, DubSetup } from "@/lib/dub-api";
import { CheckIcon, Trash2Icon } from "@/lib/icons";

/** More languages than this are a searchable list and not a row of pills. */
const MOST_PILLS = 8;

export function LanguagesRow({
  dub,
  setup,
  shown,
  locked,
  onShow,
  onAdd,
  onRemove,
}: {
  dub: Dub;
  setup: DubSetup | undefined;
  shown: DubLanguage | null;
  /** Nothing can be added or removed now. */
  locked: boolean;
  onShow: (code: string) => void;
  onAdd: (code: string) => void;
  onRemove: (code: string) => void;
}) {
  const nameOf = (code: string) => languageInfo(setup, code).name;
  const free = (setup?.outputs ?? []).filter((o) => !dub.languages.some((l) => l.code === o.code));
  const states = dub.languages.map((l) => ({ code: l.code, name: nameOf(l.code), ...languageState(l) }));
  return (
    <div className="flex flex-wrap items-center gap-2">
      {states.length > MOST_PILLS ? (
        <Combobox
          aria-label="Language"
          searchPlaceholder="Search languages"
          className="w-56 pointer-coarse:h-11"
          value={shown?.code ?? null}
          options={states.map(({ code, name, label, done }) => ({
            value: code,
            label: name,
            hint: done ? "Done" : (label ?? undefined),
            keywords: setup?.outputs.find((o) => o.code === code)?.native,
          }))}
          onChange={onShow}
        />
      ) : (
        <div role="group" aria-label="Languages" className="contents pointer-coarse:[&>button]:h-11">
          {states.map(({ code, name, label, done }) => (
            <TogglePill
              key={code}
              pressed={code === shown?.code}
              onToggle={() => onShow(code)}
              icon={done ? <CheckIcon role="img" aria-label="Done" /> : null}
              label={label ? `${name} · ${label}` : name}
            />
          ))}
        </div>
      )}
      <div className="flex items-center gap-1">
        {free.length > 0 && (
          <Combobox
            aria-label="Add language"
            placeholder="Add language"
            searchPlaceholder="Search languages"
            className="w-40 pointer-coarse:h-11"
            value={null}
            disabled={locked}
            options={free.map(languageOption)}
            onChange={onAdd}
          />
        )}
        {shown && dub.languages.length > 1 && (
          <Button
            variant="ghost"
            size="icon"
            className="pointer-coarse:size-11"
            aria-label={`Remove ${nameOf(shown.code)}`}
            title={`Remove ${nameOf(shown.code)}`}
            disabled={locked}
            onClick={() => onRemove(shown.code)}
          >
            <Trash2Icon />
          </Button>
        )}
      </div>
    </div>
  );
}

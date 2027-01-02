/** Choose several languages. The same list and keys as `Combobox`, but it stays open. */

import { useEffect, useId, useMemo, useRef, useState } from "react";

import { languageOption } from "@/components/dub/model";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { DubOutputLanguage } from "@/lib/dub-api";
import { CheckIcon, ChevronDownIcon, SearchIcon } from "@/lib/icons";
import { cn } from "@/lib/utils";

/** Names on the closed field; the rest are a number. */
const NAMED = 2;

export function LanguagesSelect({
  id: fieldId,
  languages,
  value,
  onChange,
  disabled,
  "aria-label": ariaLabel,
}: {
  id?: string;
  languages: DubOutputLanguage[];
  value: string[];
  onChange: (codes: string[]) => void;
  disabled?: boolean;
  "aria-label": string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  const id = useId();

  const options = useMemo(() => languages.map(languageOption), [languages]);
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = options.filter((o) => {
    const text = `${o.label} ${o.hint ?? ""} ${o.keywords ?? ""}`.toLowerCase();
    return words.every((w) => text.includes(w));
  });
  const names = value.flatMap((code) => options.find((o) => o.value === code)?.label ?? []);
  const label = names.length
    ? names.slice(0, NAMED).join(", ") + (names.length > NAMED ? ` +${names.length - NAMED}` : "")
    : "Choose…";

  useEffect(() => {
    list.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  const toggle = (code: string | undefined) => {
    if (code) onChange(value.includes(code) ? value.filter((c) => c !== code) : [...value, code]);
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") setActive((a) => Math.min(shown.length - 1, a + 1));
    else if (e.key === "ArrowUp") setActive((a) => Math.max(0, a - 1));
    else if (e.key === "Enter") toggle(shown[active]?.value);
    else return;
    e.preventDefault();
  };

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setQuery("");
        setActive(0);
      }}
    >
      <PopoverTrigger asChild disabled={disabled}>
        <button
          id={fieldId}
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          aria-label={`${ariaLabel}: ${names.join(", ") || "none"}`}
          className="border-input bg-field hover:border-border-strong/70 focus-visible:border-ring focus-visible:ring-ring/50 flex h-8 w-full min-w-0 pointer-coarse:h-11 items-center gap-2 rounded-md border pr-2 pl-2.5 text-left text-sm transition-colors outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span className={cn("min-w-0 flex-1 truncate", !names.length && "text-muted-foreground")}>{label}</span>
          <ChevronDownIcon className="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-(--radix-popover-trigger-width) min-w-64 gap-0 p-0">
        <div className="border-border/60 flex items-center gap-2 border-b px-2.5">
          <SearchIcon className="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
            placeholder="Search languages"
            aria-label="Search languages"
            aria-controls={`${id}-list`}
            aria-activedescendant={shown.length ? `${id}-${active}` : undefined}
            className="placeholder:text-muted-foreground h-9 min-w-0 flex-1 bg-transparent text-sm outline-none"
          />
        </div>
        <div
          ref={list}
          id={`${id}-list`}
          role="listbox"
          aria-multiselectable="true"
          aria-label={ariaLabel}
          className="max-h-72 overflow-y-auto p-1"
        >
          {shown.length === 0 && <p className="text-muted-foreground px-2 py-6 text-center text-sm">Nothing matches</p>}
          {shown.map((o, i) => {
            const selected = value.includes(o.value);
            return (
              <div
                key={o.value}
                id={`${id}-${i}`}
                role="option"
                data-index={i}
                aria-selected={selected}
                onMouseMove={() => setActive(i)}
                onClick={() => toggle(o.value)}
                className={cn(
                  "flex cursor-default items-center gap-2 rounded-md px-2 py-1.5 text-sm select-none",
                  i === active && "bg-accent text-accent-foreground",
                )}
              >
                <span className="min-w-0 flex-1 truncate">{o.label}</span>
                {o.hint && <span className="text-muted-foreground shrink-0 truncate text-xs">{o.hint}</span>}
                <CheckIcon className={cn("size-4 shrink-0", selected ? "opacity-100" : "opacity-0")} aria-hidden="true" />
              </div>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}

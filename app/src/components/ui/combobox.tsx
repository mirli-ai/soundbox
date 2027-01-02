/**
 * A select you can type into: the trigger looks like `SelectTrigger`, and
 * opening it gives a search field over the list. Type to filter (by label,
 * group, hint and any keywords), ↑/↓ to move, Enter to pick, Esc to close.
 * For long lists (voices, models, characters); a short fixed list is still a
 * plain `Select`.
 */

import { useText } from "@/i18n/app";
import { sharedText } from "@/i18n/en/app/shared";
import { CheckIcon, ChevronDownIcon, SearchIcon } from "@/lib/icons";
import { useEffect, useId, useMemo, useRef, useState } from "react";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { homeIndex } from "@/lib/picker";
import { cn } from "@/lib/utils";

export interface ComboboxOption {
  value: string;
  label: string;
  /** Shown in the list beside the label, muted (a model name, a count). */
  hint?: string;
  /** Leading mark in the list and the trigger (a cast dot). */
  icon?: React.ReactNode;
  /** Options with the same group are listed together under its name. */
  group?: string;
  /** Extra words the search matches. */
  keywords?: string;
  disabled?: boolean;
}

function matches(o: ComboboxOption, q: string): boolean {
  if (!q) return true;
  const hay = `${o.label} ${o.hint ?? ""} ${o.group ?? ""} ${o.keywords ?? ""}`.toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => hay.includes(word));
}

export function Combobox({
  value,
  onChange,
  options,
  placeholder,
  searchPlaceholder,
  empty,
  className,
  disabled,
  toolbar,
  shows,
  "aria-label": ariaLabel,
}: {
  value: string | null;
  onChange: (value: string) => void;
  options: ComboboxOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  empty?: string;
  className?: string;
  disabled?: boolean;
  /** Between the search field and the list: filters. */
  toolbar?: React.ReactNode;
  /** Whether those filters let an option through. The chosen one still
   *  shows on the trigger. */
  shows?: (value: string) => boolean;
  "aria-label"?: string;
}) {
  const t = useText(sharedText);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const list = useRef<HTMLDivElement | null>(null);
  const id = useId();
  const selected = options.find((o) => o.value === value) ?? null;

  const shown = useMemo(
    () => options.filter((o) => matches(o, query) && (shows?.(o.value) ?? true)),
    [options, query, shows],
  );
  // Grouped in first-seen order, so the caller's order holds inside a group.
  const groups = useMemo(() => {
    const out: { name: string | undefined; items: { o: ComboboxOption; i: number }[] }[] = [];
    shown.forEach((o, i) => {
      let g = out.find((x) => x.name === o.group);
      if (!g) out.push((g = { name: o.group, items: [] }));
      g.items.push({ o, i });
    });
    return out;
  }, [shown]);
  const flat = groups.flatMap((g) => g.items);

  useEffect(() => {
    if (open) setQuery("");
  }, [open]);

  // `active` indexes `shown`, so it starts over whenever that list changes:
  // on open, on typing and on a filter.
  const shownKey = JSON.stringify(shown.map((o) => o.value));
  const home = homeIndex(shown.map((o) => o.value), value, query);
  useEffect(() => setActive(home), [open, shownKey, home]);

  useEffect(() => {
    list.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  const pick = (o: ComboboxOption | undefined) => {
    if (!o || o.disabled) return;
    onChange(o.value);
    setOpen(false);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(flat.length - 1, a + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      pick(flat.find((x) => x.i === active)?.o);
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild disabled={disabled}>
        <button
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          aria-label={ariaLabel}
          className={cn(
            "border-input bg-field hover:border-border-strong/70 focus-visible:border-ring focus-visible:ring-ring/50 flex h-8 w-full min-w-0 items-center gap-2 rounded-md border pr-2 pl-2.5 text-left text-sm transition-colors outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50",
            className,
          )}
        >
          {selected?.icon}
          <span className={cn("min-w-0 flex-1 truncate", !selected && "text-muted-foreground")}>
            {selected?.label ?? placeholder ?? t.choose}
          </span>
          {selected?.hint ? (
            <span className="text-muted-foreground hidden shrink-0 truncate text-xs sm:inline">{selected.hint}</span>
          ) : null}
          <ChevronDownIcon className="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-(--radix-popover-trigger-width) min-w-64 gap-0 p-0"
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          (e.currentTarget as HTMLElement).querySelector("input")?.focus();
        }}
      >
        <div className="border-border/60 flex items-center gap-2 border-b px-2.5">
          <SearchIcon className="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={onKey}
            placeholder={searchPlaceholder ?? t.search}
            aria-label={searchPlaceholder ?? t.search}
            aria-controls={`${id}-list`}
            aria-activedescendant={flat.length ? `${id}-${active}` : undefined}
            className="placeholder:text-muted-foreground h-9 min-w-0 flex-1 bg-transparent text-sm outline-none"
          />
        </div>
        {toolbar}
        <div ref={list} id={`${id}-list`} role="listbox" aria-label={ariaLabel} className="max-h-72 overflow-y-auto p-1">
          {flat.length === 0 ? (
            <p className="text-muted-foreground px-2 py-6 text-center text-sm">{empty ?? t.nothingMatches}</p>
          ) : (
            groups.map((g) => (
              <div key={g.name ?? ""} role="group" aria-label={g.name}>
                {g.name ? <p className="label-caps text-muted-foreground px-2 pt-2 pb-1">{g.name}</p> : null}
                {g.items.map(({ o, i }) => (
                  <div
                    key={o.value}
                    id={`${id}-${i}`}
                    role="option"
                    data-index={i}
                    aria-selected={o.value === value}
                    aria-disabled={o.disabled || undefined}
                    onMouseMove={() => setActive(i)}
                    onClick={() => pick(o)}
                    className={cn(
                      "flex cursor-default items-center gap-2 rounded-md px-2 py-1.5 text-sm select-none",
                      i === active && "bg-accent text-accent-foreground",
                      o.disabled && "opacity-50",
                    )}
                  >
                    {o.icon}
                    <span className="min-w-0 flex-1 truncate">{o.label}</span>
                    {o.hint ? <span className="text-muted-foreground shrink-0 truncate text-xs">{o.hint}</span> : null}
                    <CheckIcon
                      className={cn("size-4 shrink-0", o.value === value ? "opacity-100" : "opacity-0")}
                      aria-hidden="true"
                    />
                  </div>
                ))}
              </div>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

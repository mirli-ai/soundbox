/**
 * The app's dropdown: a searchable list whose options look like the things
 * they pick. A voice shows its avatar; a sound shows its library row. Every
 * picker in the app uses this rather than a bare text select.
 *
 * Built on the popover, without a command-menu dependency, for the same
 * reason as the command palette (components/command-palette.tsx): what it
 * needs over a list is a filter and arrow keys.
 */

import { useText } from "@/i18n/app";
import { sharedText } from "@/i18n/en/app/shared";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ChevronDownIcon, SearchIcon } from "@/lib/icons";
import { homeIndex } from "@/lib/picker";
import { cn } from "@/lib/utils";

export interface PickerGroup<T> {
  label?: string;
  items: T[];
}

export function RichPicker<T>({
  groups,
  value,
  onChange,
  keyOf,
  textOf,
  renderItem,
  renderValue,
  placeholder,
  searchPlaceholder,
  empty,
  ariaLabel,
  className,
  contentClassName,
  toolbar,
  shows,
}: {
  groups: PickerGroup<T>[];
  value: string | null;
  onChange: (key: string, item: T) => void;
  keyOf: (item: T) => string;
  /** What the search matches against. */
  textOf: (item: T) => string;
  renderItem: (item: T, selected: boolean) => ReactNode;
  /** The closed trigger; the item itself by default. */
  renderValue?: (item: T) => ReactNode;
  placeholder: ReactNode;
  searchPlaceholder?: string;
  empty?: string;
  ariaLabel: string;
  className?: string;
  contentClassName?: string;
  /** Between the search field and the list: filters. */
  toolbar?: ReactNode;
  /** Whether those filters let an item through. The chosen one still shows
   *  on the trigger. */
  shows?: (item: T) => boolean;
}) {
  const t = useText(sharedText);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const list = useRef<HTMLDivElement>(null);

  const all = groups.flatMap((g) => g.items);
  const current = all.find((i) => keyOf(i) === value) ?? null;
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return groups
      .map((g) => ({ ...g, items: g.items.filter((i) => (!q || textOf(i).toLowerCase().includes(q)) && (shows?.(i) ?? true)) }))
      .filter((g) => g.items.length > 0);
  }, [groups, query, textOf, shows]);
  const flat = filtered.flatMap((g) => g.items);

  useEffect(() => {
    if (open) setQuery("");
  }, [open]);
  // `active` indexes `flat`, so it starts over whenever that list changes:
  // on open, on typing and on a filter.
  const flatKeys = flat.map(keyOf);
  const flatKey = JSON.stringify(flatKeys);
  const home = homeIndex(flatKeys, value, query);
  useEffect(() => setActive(home), [open, flatKey, home]);
  useEffect(() => {
    list.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  const choose = (item: T) => {
    onChange(keyOf(item), item);
    setOpen(false);
  };

  // Where each group's rows start in the flat, keyboard-walked list.
  const starts = filtered.map((_, gi) => filtered.slice(0, gi).reduce((sum, g) => sum + g.items.length, 0));
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={ariaLabel}
          aria-haspopup="listbox"
          className={cn(
            "border-input bg-field hover:border-border-strong/70 flex w-full min-w-0 items-center gap-2 rounded-md border px-2 py-1.5 text-left transition-colors",
            className,
          )}
        >
          <span className="min-w-0 flex-1">{current ? (renderValue ?? ((i: T) => renderItem(i, false)))(current) : placeholder}</span>
          <ChevronDownIcon className="text-muted-foreground size-4 shrink-0" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className={cn("w-(--radix-popover-trigger-width) min-w-72 p-0", contentClassName)}
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <div className="border-border flex items-center gap-2 border-b px-3">
          <SearchIcon className="text-muted-foreground size-4 shrink-0" />
          <Input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={searchPlaceholder ?? t.search}
            aria-label={searchPlaceholder ?? t.search}
            className="h-10 border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActive((a) => Math.min(flat.length - 1, a + 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActive((a) => Math.max(0, a - 1));
              } else if (e.key === "Enter") {
                e.preventDefault();
                const item = flat[active];
                if (item) choose(item);
              }
            }}
          />
        </div>
        {toolbar}
        <div ref={list} role="listbox" aria-label={ariaLabel} className="max-h-80 overflow-y-auto p-1">
          {flat.length === 0 && <p className="text-muted-foreground px-3 py-6 text-center text-sm">{empty ?? t.nothingMatches}</p>}
          {filtered.map((g, gi) => (
            <div key={g.label ?? gi}>
              {g.label && <p className="label-caps text-muted-foreground px-2 pt-2 pb-1">{g.label}</p>}
              {g.items.map((item, ii) => {
                const i = starts[gi] + ii;
                const selected = keyOf(item) === value;
                return (
                  <button
                    key={keyOf(item)}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    data-index={i}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => choose(item)}
                    className={cn("flex w-full items-center rounded-md px-2 py-1.5 text-left", i === active && "bg-muted")}
                  >
                    {renderItem(item, selected)}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

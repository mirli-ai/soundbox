/**
 * The filter row's pills: a dropdown pill that names its choice once one is
 * made ("Model · Kokoro"), a toggle pill that is filled when on, and a chip
 * whose × clears one chosen value. The Library and the Voice Lab share them so
 * a filter looks the same on every page that has one.
 */

import { getText } from "@/i18n/app";
import { sharedText } from "@/i18n/en/app/shared";
import { fmt } from "@/i18n/format";
import type { ComponentProps, ReactNode } from "react";
import { ArrowUpDownIcon, ChevronDownIcon, SlidersHorizontalIcon, XIcon } from "@/lib/icons";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const PILL =
  "focus-visible:ring-ring/50 inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium outline-none transition-colors focus-visible:ring-3 [&_svg]:size-3.5";
/** For a picker's popover, where a row of full pills would not fit. */
const PILL_COMPACT = "h-7 gap-1 px-2.5 text-xs [&_svg]:size-3";
const PILL_OFF = "border-border text-muted-foreground hover:text-foreground hover:bg-muted";
const PILL_ON = "bg-primary text-primary-foreground border-primary";

/** A filter with a list of values, as a pill that opens a menu. */
export function FilterMenu({
  label,
  value,
  valueLabel,
  anyLabel,
  options,
  onChange,
  compact,
}: {
  label: string;
  value: string | null;
  valueLabel?: string;
  anyLabel: string;
  options: { value: string; label: string; hint?: string }[];
  onChange: (v: string | null) => void;
  compact?: boolean;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className={cn(PILL, compact && PILL_COMPACT, value ? PILL_ON : PILL_OFF)}
          aria-label={value
              ? fmt(getText(sharedText).changeFilter, { label, value: valueLabel ?? value })
              : fmt(getText(sharedText).filterBy, { label: label.toLowerCase() })}
        >
          {label}
          {value && <span className="max-w-32 truncate font-normal opacity-80">· {valueLabel ?? value}</span>}
          <ChevronDownIcon aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="max-h-80 w-56 overflow-y-auto">
        <DropdownMenuRadioGroup value={value ?? ""} onValueChange={(v) => onChange(v || null)}>
          <DropdownMenuRadioItem value="">{anyLabel}</DropdownMenuRadioItem>
          {options.map((o) => (
            <DropdownMenuRadioItem key={o.value} value={o.value}>
              <span className="truncate">{o.label}</span>
              {o.hint && <span className="readout text-muted-foreground ml-auto pl-2">{o.hint}</span>}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** A sort order, as a pill that always names the current one. Unlike a
 *  filter it is never "off", so it stays outlined whatever is chosen. */
export function SortMenu<T extends string>({
  value,
  options,
  onChange,
  compact,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  /** Only the icon, for a row with no room. The button keeps its full name. */
  compact?: boolean;
}) {
  const current = options.find((o) => o.value === value)?.label ?? value;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" className={cn(PILL, PILL_OFF)} aria-label={fmt(getText(sharedText).changeSort, { current })}>
          <ArrowUpDownIcon aria-hidden="true" />
          {!compact && <span className="text-foreground">{current}</span>}
          <ChevronDownIcon aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuRadioGroup value={value} onValueChange={(v) => onChange(v as T)}>
          {options.map((o) => (
            <DropdownMenuRadioItem key={o.value} value={o.value}>
              {o.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** One button for a whole row of filters, where a phone has no room for them.
 *  It is filled, with their number, while any is on. */
export function FilterButton({
  label,
  count,
  countLabel,
  ...props
}: {
  label: string;
  count: number;
  /** What a screen reader says for the number. */
  countLabel: string;
} & ComponentProps<"button">) {
  return (
    <button type="button" className={cn(PILL, count > 0 ? PILL_ON : PILL_OFF)} {...props}>
      <SlidersHorizontalIcon aria-hidden="true" />
      {label}
      {count > 0 && (
        <>
          <span className="readout" aria-hidden="true">{count}</span>
          <span className="sr-only">{countLabel}</span>
        </>
      )}
    </button>
  );
}

/** An on/off filter, as a pill that is filled when on. */
export function TogglePill({
  pressed,
  onToggle,
  icon,
  label,
}: {
  pressed: boolean;
  onToggle: () => void;
  icon: ReactNode;
  label: string;
}) {
  return (
    <button type="button" aria-pressed={pressed} onClick={onToggle} className={cn(PILL, pressed ? PILL_ON : PILL_OFF)}>
      {icon}
      {label}
    </button>
  );
}

/** Pick one of a few, as a row of pills. Pressing the chosen one clears it. */
export function ChoicePills<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T | undefined;
  options: { value: T; label: string }[];
  onChange: (v: T | undefined) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(value === o.value ? undefined : o.value)}
          className={cn(PILL, value === o.value ? PILL_ON : PILL_OFF)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** One chosen filter value, as a chip whose × clears only it. */
export function FilterChip({ label, onClear }: { label: string; onClear: () => void }) {
  return (
    <span className="bg-muted text-foreground inline-flex h-9 max-w-full items-center gap-1 rounded-full pr-1 pl-3 text-sm">
      <span className="truncate" title={label}>{label}</span>
      <button
        type="button"
        onClick={onClear}
        aria-label={fmt(getText(sharedText).clearNamed, { label })}
        className="text-muted-foreground hover:text-foreground hover:bg-background/60 shrink-0 rounded-full p-0.5"
      >
        <XIcon className="size-3" />
      </button>
    </span>
  );
}

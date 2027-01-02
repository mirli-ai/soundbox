/**
 * The rows of a list that can run to thousands, for inside a <ul>. Rows are
 * grouped, and only the groups near the screen are drawn; the others are a
 * blank of the same height, so the scrollbar and the page's place hold still.
 *
 * Every row sits in one flat array under its own key, so a row that changes
 * group, when a sound arrives above it, keeps its open menu or half-typed name.
 * A row in the middle of something (`useKeepRow`) is drawn wherever it is.
 */
import { Fragment, createContext, useContext, useEffect, useEffectEvent, useMemo, useRef, useState, type ReactElement, type ReactNode } from "react";

const KeptRows = createContext<Map<string, number> | null>(null);

/** Keep this row's state while `busy`, however far it is scrolled away. */
export function useKeepRow(id: string, busy: boolean): void {
  const kept = useContext(KeptRows);
  useEffect(() => {
    if (!busy || !kept) return;
    kept.set(id, (kept.get(id) ?? 0) + 1);
    return () => {
      const left = kept.get(id)! - 1;
      if (left) kept.set(id, left);
      else kept.delete(id);
    };
  }, [kept, id, busy]);
}

/** A row, its place in the list, and how far down the window its top is. */
export type RowPlace = { id: string; index: number; top: number };

const GROUP = 50;
/** How far past the screen rows are drawn, so a scroll finds them there. */
const AHEAD_PX = 1500;

export function LongList<T extends { id: string }>({
  items,
  rowHeight,
  onEnd,
  start,
  onPlace,
  onNear,
  children,
}: {
  items: T[];
  /** A row's usual height, gap included. A group's true height replaces it once drawn. */
  rowHeight: number;
  /** Called when the end comes near, if there is more to load. */
  onEnd?: () => void;
  /** Open with this row where it was, or the nearest if it is gone. Read once, when the list appears. */
  start?: RowPlace;
  /** Called when scrolling pauses, with the first row in the window. */
  onPlace?: (place: RowPlace) => void;
  /** Called with the places of the rows drawn, as [first, last] of each group. */
  onNear?: (drawn: [number, number][]) => void;
  children: (item: T, index: number) => ReactNode;
}) {
  const groups = Math.ceil(items.length / GROUP);
  /** The mark that starts each group, and one after the last. */
  const marks = useRef(new Map<number, HTMLLIElement>());
  const [{ startIndex, startTop }] = useState(() => {
    const found = start ? items.findIndex((item) => item.id === start.id) : -1;
    return { startIndex: start && found < 0 ? Math.min(start.index, items.length - 1) : found, startTop: start?.top ?? 0 };
  });
  const [near, setNear] = useState<ReadonlySet<number>>(() => new Set([Math.max(0, Math.floor(startIndex / GROUP))]));
  const [kept] = useState(() => new Map<string, number>());
  const [measured, setMeasured] = useState<ReadonlyMap<number, { count: number; height: number }>>(() => new Map());

  // Worked out for every drawing: a sound arriving above can move a busy row
  // into a group that is a blank.
  const busy = new Set(kept.size ? items.flatMap((item, i) => (kept.has(item.id) ? [Math.floor(i / GROUP)] : [])) : []);

  const onSeen = useEffectEvent((entries: IntersectionObserverEntry[]) => {
    const now = new Set(near);
    const heights = new Map(measured);
    for (const entry of entries) {
      const g = Number((entry.target as HTMLElement).dataset.group);
      const start = marks.current.get(g);
      const end = marks.current.get(g + 1);
      if (entry.isIntersecting) now.add(g);
      else if (now.has(g) && start && end && !busy.has(g) && !holdsFocus(start, end)) {
        // Measured while its rows are still there.
        heights.set(g, { count: countIn(items.length, g), height: end.offsetTop - start.offsetTop });
        now.delete(g);
      }
    }
    setNear(now);
    setMeasured(heights);
  });
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => onSeen(entries));
    for (const [g, mark] of marks.current) if (g < groups) observer.observe(mark.firstElementChild!);
    return () => observer.disconnect();
  }, [groups]);

  const end = useEffectEvent(() => onEnd?.());
  const atEnd = near.has(groups - 1) && onEnd !== undefined;
  useEffect(() => {
    if (atEnd) end();
  }, [atEnd, items.length]);

  const tellNear = useEffectEvent(() => onNear?.([...near].map((g) => [g * GROUP, (g + 1) * GROUP - 1])));
  useEffect(() => tellNear(), [near]);

  const goToStart = useEffectEvent(() => {
    const row = startIndex >= 0 && rowAt(marks.current.get(Math.floor(startIndex / GROUP)), startIndex % GROUP);
    if (!row) return;
    // The page scrolls in its panel on a wide window, and in the window on a narrow one.
    for (const box of [document.querySelector('[data-slot="sidebar-inset"]'), window]) box?.scrollBy(0, row.getBoundingClientRect().top - startTop);
  });
  // After every effect of this page change, one of which scrolls to the top.
  useEffect(() => queueMicrotask(() => goToStart()), []);

  const tellPlace = useEffectEvent(() => {
    for (const g of [...near].sort((a, b) => a - b)) {
      const next = marks.current.get(g + 1);
      if (!next || next.getBoundingClientRect().top < 0) continue;
      for (let i = 0; i < countIn(items.length, g); i++) {
        const top = rowAt(marks.current.get(g), i)?.getBoundingClientRect().top;
        if (top !== undefined && top >= 0) return onPlace?.({ id: items[g * GROUP + i]!.id, index: g * GROUP + i, top });
      }
    }
  });
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onScroll = () => {
      clearTimeout(timer);
      timer = setTimeout(() => tellPlace(), 100);
    };
    document.addEventListener("scroll", onScroll, { capture: true, passive: true });
    return () => {
      clearTimeout(timer);
      document.removeEventListener("scroll", onScroll, { capture: true });
    };
  }, []);

  // One element per row for as long as the list stays the same, so that
  // drawing another group doesn't draw the rows already there again.
  const row = useMemo(() => {
    const made = new Map<number, ReactElement>();
    return (i: number) => {
      const had = made.get(i);
      if (had) return had;
      const element = <Fragment key={items[i]!.id}>{children(items[i]!, i)}</Fragment>;
      made.set(i, element);
      return element;
    };
  }, [items, children]);

  const mark = (g: number, reach?: number) => (
    // Takes no room: it gives back the list's 1px gap.
    <li
      key={`group ${g}`}
      aria-hidden="true"
      className="pointer-events-none relative -mb-px h-0"
      ref={(el) => {
        if (el) marks.current.set(g, el);
        return () => void marks.current.delete(g);
      }}
    >
      {reach !== undefined && (
        <div data-group={g} className="absolute w-px" style={{ top: -AHEAD_PX, height: AHEAD_PX + reach }} />
      )}
    </li>
  );

  const rows: ReactNode[] = [];
  for (let g = 0; g < groups; g++) {
    const first = g * GROUP;
    const count = countIn(items.length, g);
    const known = measured.get(g);
    const height = known?.count === count ? known.height : count * rowHeight;
    // It looks past its rows only as far as there are more, or it would make the page longer.
    rows.push(mark(g, height + Math.min(AHEAD_PX, (items.length - first - count) * rowHeight)));
    if (near.has(g) || busy.has(g)) for (let i = first; i < first + count; i++) rows.push(row(i));
    else rows.push(<li key={`blank ${g}`} aria-hidden="true" style={{ height: height - 1 }} />);
  }
  rows.push(mark(groups));
  return <KeptRows value={kept}>{rows}</KeptRows>;
}

/** The nth row after a group's mark. */
function rowAt(mark: Element | undefined, n: number): Element | null {
  let row = mark?.nextElementSibling ?? null;
  for (let i = 0; i < n && row; i++) row = row.nextElementSibling;
  return row;
}

const countIn = (total: number, group: number) => Math.min(GROUP, total - group * GROUP);

function holdsFocus(start: Element, end: Element): boolean {
  const focused = document.activeElement;
  if (!focused) return false;
  const after = (a: Element, b: Element) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
  return after(start, focused) && after(focused, end);
}

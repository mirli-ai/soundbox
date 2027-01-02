/**
 * The rows of a list that can run to thousands, for inside a <ul>. Rows are
 * grouped, and only the groups near the screen are drawn; the others are a
 * blank of the same height, so the scrollbar and the page's place hold still.
 *
 * Every row sits in one flat array under its own key, so a row that changes
 * group, when a sound arrives above it, keeps its open menu or half-typed name.
 */
import { Fragment, useEffect, useEffectEvent, useMemo, useRef, useState, type ReactElement, type ReactNode } from "react";

const GROUP = 50;
/** How far past the screen rows are drawn, so a scroll finds them there. */
const AHEAD_PX = 1500;

export function LongList<T extends { id: string }>({
  items,
  rowHeight,
  onEnd,
  children,
}: {
  items: T[];
  /** A row's usual height, gap included. A group's true height replaces it once drawn. */
  rowHeight: number;
  /** Called when the end comes near, if there is more to load. */
  onEnd?: () => void;
  children: (item: T, index: number) => ReactNode;
}) {
  const groups = Math.ceil(items.length / GROUP);
  /** The mark that starts each group, and one after the last. */
  const marks = useRef(new Map<number, HTMLLIElement>());
  const [near, setNear] = useState<ReadonlySet<number>>(() => new Set([0]));
  const [measured, setMeasured] = useState<ReadonlyMap<number, { count: number; height: number }>>(() => new Map());

  const onSeen = useEffectEvent((entries: IntersectionObserverEntry[]) => {
    const now = new Set(near);
    const heights = new Map(measured);
    for (const entry of entries) {
      const g = Number((entry.target as HTMLElement).dataset.group);
      const start = marks.current.get(g);
      const end = marks.current.get(g + 1);
      if (entry.isIntersecting) now.add(g);
      else if (now.has(g) && start && end && !holdsFocus(start, end)) {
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
    const from = g * GROUP;
    const count = countIn(items.length, g);
    const known = measured.get(g);
    const height = known?.count === count ? known.height : count * rowHeight;
    // It looks past its rows only as far as there are more, or it would make the page longer.
    rows.push(mark(g, height + Math.min(AHEAD_PX, (items.length - from - count) * rowHeight)));
    if (near.has(g)) for (let i = from; i < from + count; i++) rows.push(row(i));
    else rows.push(<li key={`blank ${g}`} aria-hidden="true" style={{ height: height - 1 }} />);
  }
  rows.push(mark(groups));
  return rows;
}

const countIn = (total: number, group: number) => Math.min(GROUP, total - group * GROUP);

function holdsFocus(start: Element, end: Element): boolean {
  const focused = document.activeElement;
  if (!focused) return false;
  const after = (a: Element, b: Element) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
  return after(start, focused) && after(focused, end);
}

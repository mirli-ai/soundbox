/**
 * The rows of a list that can run to thousands, for inside a <ul>. Rows are
 * grouped, and only the groups near the screen are drawn; the others are a
 * blank of the same height, so the scrollbar and the page's place hold still.
 */
import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react";

const GROUP = 50;
/** How far past the screen rows are drawn, so a scroll finds them there. */
const AHEAD_PX = 1500;

export function LongList<T>({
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
  return Array.from({ length: groups }, (_, g) => {
    const from = g * GROUP;
    const rows = items.slice(from, from + GROUP);
    return (
      <Group
        key={g}
        count={rows.length}
        after={items.length - from - rows.length}
        rowHeight={rowHeight}
        drawnFirst={g === 0}
        onNear={g === groups - 1 ? onEnd : undefined}
      >
        {() => rows.map((item, i) => children(item, from + i))}
      </Group>
    );
  });
}

function Group({
  count,
  after,
  rowHeight,
  drawnFirst,
  onNear,
  children,
}: {
  count: number;
  /** Rows below this group: how far its mark may reach without adding to the page. */
  after: number;
  rowHeight: number;
  drawnFirst: boolean;
  onNear?: () => void;
  children: () => ReactNode;
}) {
  const start = useRef<HTMLLIElement>(null);
  const mark = useRef<HTMLDivElement>(null);
  const end = useRef<HTMLLIElement>(null);
  const [near, setNear] = useState(drawnFirst);
  const [height, setHeight] = useState<number | null>(null);
  const tall = height ?? count * rowHeight;

  const onSeen = useEffectEvent((seen: boolean) => {
    // Measured while the rows are still there. A row with the focus keeps them.
    if (!seen && near) {
      if (holdsFocus(start.current!, end.current!)) return;
      setHeight(end.current!.offsetTop - start.current!.offsetTop);
    }
    setNear(seen);
  });
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => onSeen(entries.at(-1)!.isIntersecting));
    observer.observe(mark.current!);
    return () => observer.disconnect();
  }, []);

  const reach = useEffectEvent(() => onNear?.());
  const asks = near && onNear !== undefined;
  useEffect(() => {
    if (asks) reach();
  }, [asks, count]);

  return (
    <>
      {/* The marks take no room: each gives back the list's 1px gap. */}
      <li ref={start} aria-hidden="true" className="pointer-events-none relative -mb-px h-0">
        <div
          ref={mark}
          className="absolute w-px"
          style={{ top: -AHEAD_PX, height: AHEAD_PX + tall + Math.min(AHEAD_PX, after * rowHeight) }}
        />
      </li>
      {near ? children() : <li aria-hidden="true" style={{ height: tall - 1 }} />}
      <li ref={end} aria-hidden="true" className="-mb-px h-0" />
    </>
  );
}

function holdsFocus(start: Element, end: Element): boolean {
  const focused = document.activeElement;
  if (!focused) return false;
  const after = (a: Element, b: Element) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
  return after(start, focused) && after(focused, end);
}

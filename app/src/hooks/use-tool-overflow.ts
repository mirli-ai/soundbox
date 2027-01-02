import { useLayoutEffect, useState } from "react";

/** The space between two tools, `gap-1`. */
const GAP = 4;

/**
 * How many of a toolbar's tools there is room for, the rest going in a menu.
 * `bar` is what the toolbar fills and `fixed` the part that always shows.
 * Each tool is as wide as `fixed`'s first button, which grows on a touch
 * screen. `extra` is what sits beside the tools once all of them fit.
 */
export function useToolOverflow(
  bar: HTMLElement | null,
  fixed: HTMLElement | null,
  count: number,
  extra: number,
): number {
  const [room, setRoom] = useState(count);
  useLayoutEffect(() => {
    if (!bar || !fixed) return;
    const measure = (): void => {
      const tool = (fixed.querySelector("button")?.offsetWidth ?? 28) + GAP;
      const { paddingLeft, paddingRight } = getComputedStyle(bar);
      const free = bar.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight) - fixed.offsetWidth - GAP;
      // The menu's own button takes the place of one tool.
      setRoom(free >= count * tool + extra ? count : Math.max(0, Math.min(count, Math.floor(free / tool)) - 1));
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(bar);
    watch.observe(fixed);
    return () => watch.disconnect();
  }, [bar, fixed, count, extra]);
  return room;
}

import { useEffect, useState } from "react";

/** Whether an element is narrower than `px`, and the ref to put on it. By the
 *  element, not the window: a sidebar or a dock takes from the same width. */
export function useNarrow(px: number): [boolean, (el: HTMLElement | null) => void] {
  const [el, setEl] = useState<HTMLElement | null>(null);
  const [narrow, setNarrow] = useState(() => window.innerWidth < px);
  useEffect(() => {
    if (!el) return;
    const read = (): void => setNarrow(el.clientWidth < px);
    read();
    const resized = new ResizeObserver(read);
    resized.observe(el);
    return () => resized.disconnect();
  }, [el, px]);
  return [narrow, setEl];
}

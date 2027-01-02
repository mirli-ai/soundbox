import { useCallback, useRef } from "react";

/** Where the focus last came from. An `autoFocus` field inside a dialog takes
 *  the focus as the dialog mounts, so by then it is too late to ask. */
let cameFrom: EventTarget | null = null;
if (typeof document !== "undefined") {
  document.addEventListener("focusin", (event) => {
    cameFrom = event.relatedTarget;
  });
}

/** What opened a dialog: the focused element, or the button behind the menu or
 *  popover it sits in, since those close and take their own items with them. */
function openerOf(el: Element | null): HTMLElement | null {
  const popup = el?.closest('[role="menu"], [data-slot="popover-content"]');
  const trigger = popup?.getAttribute("aria-labelledby");
  const found = trigger ? document.getElementById(trigger) : el;
  return found instanceof HTMLElement && found !== document.body ? found : null;
}

/**
 * Give the focus back to whatever had it when a dialog opened.
 *
 * Radix does this for a dialog with a `DialogTrigger`. Most of ours are opened
 * by state from a button somewhere else, and for those it leaves the focus on
 * the page itself, so a keyboard user starts again from the top.
 *
 * Spread the result onto the dialog's content.
 */
export function useReturnFocus(onCloseAutoFocus: ((event: Event) => void) | undefined) {
  const opener = useRef<HTMLElement | null>(null);
  // Not `onOpenAutoFocus`: Radix skips it when a field inside already has the
  // focus.
  const ref = useCallback((dialog: HTMLElement | null) => {
    if (!dialog) return;
    const active = document.activeElement;
    opener.current = openerOf(dialog.contains(active) && cameFrom instanceof Element ? cameFrom : active);
  }, []);
  return {
    ref,
    onCloseAutoFocus: (event: Event) => {
      onCloseAutoFocus?.(event);
      if (event.defaultPrevented || !opener.current?.isConnected) return;
      // Something else may have taken the focus since it closed: leave it there.
      const active = document.activeElement;
      const closing = event.target instanceof Node && event.target.contains(active);
      if (active && active !== document.body && !closing) return;
      event.preventDefault();
      opener.current.focus();
    },
  };
}

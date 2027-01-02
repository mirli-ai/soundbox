import { useEffect } from "react";

/** Name the page in the tab, the window list and the screen reader's first
 *  words. Nothing is set while the name is still loading. */
export function useDocumentTitle(name: string | undefined) {
  useEffect(() => {
    if (!name) return;
    document.title = name === "Mirli" ? name : `${name} · Mirli`;
  }, [name]);
}

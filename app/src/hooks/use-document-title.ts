import { useEffect } from "react";

/** Name the page in the tab, the window list and the screen reader's first
 *  words. */
export function useDocumentTitle(name: string) {
  useEffect(() => {
    document.title = name === "Mirli" ? name : `${name} · Mirli`;
  }, [name]);
}

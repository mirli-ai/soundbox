import { useEffect, useRef, useState } from "react";
import { useHref, useLocation } from "react-router-dom";

const TEXT_BOX = 'input:not([type="checkbox"], [type="radio"], [type="button"]), textarea';

/**
 * A search box and its filters, kept in the query string so Back, a reload and
 * a shared link all bring the search back.
 *
 * Text is written to the address when the visitor leaves the box, which
 * includes clicking a result. A filter is written at once. It goes through
 * `history`, not the router: a router navigation scrolls the page to the top,
 * drops the `#section` and loads the page's data again. Writing at every pause
 * would also count each half-typed word as a page view.
 *
 * `keys` has to be the same array on every render.
 */
export function useUrlQuery<K extends string>(keys: readonly K[]) {
  type Values = Partial<Record<K, string>>;
  const location = useLocation();
  // With the site's base path, which the router leaves out of `location`.
  const here = useHref(location.pathname);
  const [values, setValues] = useState<Values>({});
  // The prerendered page has the full list, so the first render has to as well.
  const [ready, setReady] = useState(false);
  // The query string as this page last read or wrote it.
  const synced = useRef<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.toString() === synced.current) return;
    synced.current = params.toString();
    const start: Values = {};
    for (const key of keys) {
      const value = params.get(key);
      if (value) start[key] = value;
    }
    setValues(start);
    setReady(true);
  }, [location, keys]);

  useEffect(() => {
    if (!ready) return;
    const write = () => {
      // Back has already changed the address by the time the box loses focus.
      if (window.location.pathname !== here) return;
      const params = new URLSearchParams(window.location.search);
      const before = params.toString();
      for (const key of keys) {
        const value = values[key];
        if (value) params.set(key, value);
        else params.delete(key);
      }
      const after = params.toString();
      if (after === before) return;
      synced.current = after;
      const { pathname, hash } = window.location;
      window.history.replaceState(window.history.state, "", `${pathname}${after && `?${after}`}${hash}`);
    };
    if (!document.activeElement?.matches(TEXT_BOX)) write();
    // A tap on a link can leave the focus in the box, so links count as leaving it.
    const onClick = (event: MouseEvent) => {
      const link = event.target instanceof Element && event.target.closest("a");
      if (!link) return;
      write();
      // The router hasn't heard of the search, so it takes a link to this page
      // for the address it is on and replaces that entry. It gets a copy to
      // replace, so Back returns to the search. Stopping the click instead would
      // leave the menu the link is in open. A language link loads the page afresh.
      const plain = event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
      if (!plain || link.target || link.hreflang || link.origin !== window.location.origin) return;
      if (link.pathname !== here || link.search || link.hash || !window.location.search) return;
      // With a search or a #section of its own, the router adds the entry itself.
      if (location.search || location.hash) return;
      const { state } = window.history;
      window.history.pushState({ ...state, idx: (state?.idx ?? 0) + 1 }, "", window.location.href);
    };
    document.addEventListener("focusout", write);
    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("focusout", write);
      document.removeEventListener("click", onClick, true);
    };
  }, [ready, values, location, here, keys]);

  return {
    values,
    change: (next: Values) => setValues((v) => ({ ...v, ...next })),
    clear: () => setValues({}),
  };
}

const TEXT = ["q"] as const;

/** One search box, as `?q=`. */
export function useUrlText(): [string, (text: string) => void] {
  const { values, change } = useUrlQuery(TEXT);
  return [values.q ?? "", (q) => change({ q })];
}

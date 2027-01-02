import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";

/**
 * A search box and its filters, kept in the query string so Back, a reload and
 * a shared link all bring the search back. The values are copied to the
 * address a moment after the last change: the router is too slow to hold the
 * box's text itself, and drops letters typed quickly.
 *
 * `keys` has to be the same array on every render.
 */
export function useUrlQuery<K extends string>(keys: readonly K[]) {
  type Values = Partial<Record<K, string>>;
  const [params, setParams] = useSearchParams();
  const [values, setValues] = useState<Values>({});
  // The prerendered page has the full list, so the first render has to as well.
  const [ready, setReady] = useState(false);
  // The query string as this page last read or wrote it.
  const synced = useRef<string | null>(null);
  useEffect(() => {
    if (params.toString() === synced.current) return;
    synced.current = params.toString();
    const start: Values = {};
    for (const key of keys) {
      const value = params.get(key);
      if (value) start[key] = value;
    }
    setValues(start);
    setReady(true);
  }, [params, keys]);

  useEffect(() => {
    if (!ready) return;
    const next = new URLSearchParams(params);
    for (const key of keys) {
      const value = values[key];
      if (value) next.set(key, value);
      else next.delete(key);
    }
    if (next.toString() === params.toString()) return;
    const timer = setTimeout(() => {
      synced.current = next.toString();
      setParams(next, { replace: true, preventScrollReset: true });
    }, 200);
    return () => clearTimeout(timer);
  }, [ready, values, params, setParams, keys]);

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

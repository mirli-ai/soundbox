/**
 * Walkthrough state for this browser. Like `ui-prefs`, it is per browser and
 * not a server setting, so it lives in localStorage.
 *
 * - `seen`: tours that were started (finished or closed part-way: either way
 *   they are not new any more).
 * - `offered`: tours the app has already pointed out once, so an offer is
 *   never repeated.
 * - `lastVersion`: the Mirli version the What's new dialog last opened for,
 *   so it opens once per new version.
 * - `pending`: a tour started from another page, waiting for its page to
 *   open. Not saved: a reload drops it.
 */

import { create } from "zustand";

const KEY = "mirli.tours";

interface Saved {
  seen: string[];
  offered: string[];
  lastVersion: string | null;
}

interface TourState extends Saved {
  pending: string | null;
  markSeen: (id: string) => void;
  markOffered: (ids: string[]) => void;
  setLastVersion: (v: string) => void;
  setPending: (id: string | null) => void;
}

const strings = (x: unknown) => (Array.isArray(x) ? x.filter((v): v is string => typeof v === "string") : []);

function load(): Saved {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Saved>;
    return {
      seen: strings(raw.seen),
      offered: strings(raw.offered),
      lastVersion: typeof raw.lastVersion === "string" ? raw.lastVersion : null,
    };
  } catch {
    return { seen: [], offered: [], lastVersion: null };
  }
}

function save(s: Saved): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ seen: s.seen, offered: s.offered, lastVersion: s.lastVersion }));
  } catch {
    /* private window, or storage blocked: it lasts the session */
  }
}

/** Nothing was saved in this browser before this page load. */
export const firstVisit = (() => {
  try {
    return localStorage.getItem(KEY) === null;
  } catch {
    return false;
  }
})();

export const useTourStore = create<TourState>((set, get) => ({
  ...load(),
  pending: null,
  markSeen: (id) => {
    if (get().seen.includes(id)) return;
    set({ seen: [...get().seen, id] });
    save(get());
  },
  markOffered: (ids) => {
    const add = ids.filter((id) => !get().offered.includes(id));
    if (!add.length) return;
    set({ offered: [...get().offered, ...add] });
    save(get());
  },
  setLastVersion: (v) => {
    set({ lastVersion: v });
    save(get());
  },
  setPending: (id) => set({ pending: id }),
}));

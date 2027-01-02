/** The languages last chosen for a new dub. Remembered in this browser. */

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

interface DubPrefs {
  /** Null detects it. */
  from: string | null;
  into: string[];
  setFrom: (from: string | null) => void;
  setInto: (into: string[]) => void;
}

export const useDubPrefs = create<DubPrefs>()(
  persist(
    (set) => ({
      from: null,
      into: ["es"],
      setFrom: (from) => set({ from }),
      setInto: (into) => set({ into }),
    }),
    {
      name: "mirli.dubs",
      // localStorage can be missing or throw (private windows, blocked storage).
      storage: createJSONStorage(() => {
        try {
          return window.localStorage;
        } catch {
          return { getItem: () => null, setItem: () => {}, removeItem: () => {} };
        }
      }),
      partialize: (s) => ({ from: s.from, into: s.into }),
    },
  ),
);

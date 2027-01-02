/** The languages last chosen for a new dub, and how the player was left. Remembered in this browser. */

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

interface DubPrefs {
  /** Null detects it. */
  from: string | null;
  into: string[];
  /** Subtitles over the player. */
  subtitles: boolean;
  setFrom: (from: string | null) => void;
  setInto: (into: string[]) => void;
  setSubtitles: (subtitles: boolean) => void;
}

export const useDubPrefs = create<DubPrefs>()(
  persist(
    (set) => ({
      from: null,
      into: ["es"],
      subtitles: false,
      setFrom: (from) => set({ from }),
      setInto: (into) => set({ into }),
      setSubtitles: (subtitles) => set({ subtitles }),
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
      partialize: (s) => ({ from: s.from, into: s.into, subtitles: s.subtitles }),
    },
  ),
);

/**
 * One global "who is playing" store. Every waveform player watches `playingId`
 * and pauses itself the moment another sound takes over, so only one sound is
 * ever audible.
 *
 * `sound` is a second, coarser piece of state: the sound bound to the fixed
 * player at the bottom of the app (`NowPlayingBar`). Setting it is how a
 * Library row says "play this and keep it visible while I scroll away" — the
 * bar is a distinct player instance from whatever inline waveform triggered
 * it, so it needs the whole `Sound`, not just an id, to render on its own.
 */

import { create } from "zustand";
import type { Sound } from "@/lib/api";

/** Catalogue previews play in the same dock but have no editable library record. */
export type PlayerSound = Sound & { preview?: boolean };

interface PlayerState {
  playingId: string | null;
  /** The sound the fixed bottom player is showing, or null when it's closed. */
  sound: PlayerSound | null;
  /** Claim playback for `id`. Every other player pauses. */
  play: (id: string) => void;
  /** Release playback if `id` currently owns it (omit to always release). */
  stop: (id?: string) => void;
  /** Open (or close, with null) the fixed bottom player on this sound. */
  setSound: (sound: PlayerSound | null) => void;
  /** The list the bottom player steps through with previous / next: the
   *  Library sets it to whatever it is showing. */
  queue: PlayerSound[];
  setQueue: (queue: PlayerSound[]) => void;
  /** Where the bottom player is, in seconds, for rows that draw progress. */
  position: number;
  setPosition: (t: number) => void;
  /** A request for the bottom player to jump to `t` (and play). `n` makes a
   *  repeat request for the same time a new one. */
  seekRequest: { id: string; t: number; n: number } | null;
  /** Open `sound` in the bottom player, playing from `t` seconds. */
  playAt: (sound: PlayerSound, t: number) => void;
}

export const usePlayerStore = create<PlayerState>((set) => ({
  playingId: null,
  sound: null,
  play: (id) => set({ playingId: id }),
  stop: (id) =>
    set((s) => (id === undefined || s.playingId === id ? { playingId: null } : s)),
  setSound: (sound) => set({ sound }),
  queue: [],
  setQueue: (queue) => set({ queue }),
  position: 0,
  setPosition: (position) => set({ position }),
  seekRequest: null,
  playAt: (sound, t) =>
    set((s) => ({
      sound,
      playingId: sound.id,
      seekRequest: { id: sound.id, t, n: (s.seekRequest?.n ?? 0) + 1 },
    })),
}));

/**
 * Which line is being spoken. Outside React's state, so the player can write
 * it many times a second and only the two rows that change draw again.
 */

import { useSyncExternalStore } from "react";

export interface NowPlaying {
  get(): string | null;
  set(lineId: string | null): void;
  subscribe(onChange: () => void): () => void;
  /** Whether the list should keep the spoken line in view. Off once the user scrolls. */
  follows(): boolean;
  setFollow(follow: boolean): void;
}

export function createNowPlaying(): NowPlaying {
  let now: string | null = null;
  let follow = false;
  const listeners = new Set<() => void>();
  return {
    follows: () => follow,
    setFollow(next) {
      follow = next;
    },
    get: () => now,
    set(lineId) {
      if (lineId === now) return;
      now = lineId;
      for (const listener of listeners) listener();
    },
    subscribe(onChange) {
      listeners.add(onChange);
      return () => void listeners.delete(onChange);
    },
  };
}

export const useIsPlaying = (playing: NowPlaying, lineId: string) =>
  useSyncExternalStore(playing.subscribe, () => playing.get() === lineId);

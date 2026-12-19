/**
 * The player behind `SamplePlay`, the round button beside a prompt on the
 * marketing pages: the file, whether it is sounding, and how far along it is.
 * (The hero cards use the site's docked player instead; see `hero-clips.tsx`.)
 *
 * `failed` means the file itself did not load (the element's `error` event).
 * A rejected `play()` is not that: it is usually a pause that landed before
 * the file was ready (`AbortError`, e.g. another player took over), so it just
 * puts the player back to stopped.
 */

import { useEffect, useId, useRef, useState } from "react";

import { EXAMPLES, type Example, type ExampleId } from "@/content/examples";
import { assetUrl } from "@/lib/asset-url";
import { usePlayerStore } from "@/lib/player-store";

export const KIND_WORD = { sfx: "Sound effect", music: "Music", voice: "Voice" } as const;

/** The models the examples were made on, as people know them. */
export const MODEL_NAMES: Record<string, string> = {
  "audiocpp-stable-audio-3-sfx": "Stable Audio 3.0 SFX",
  "audiocpp-stable-audio-3-small-music": "Stable Audio 3.0 Small Music",
  "audiocpp-ace-step": "ACE-Step 1.5 Turbo",
  "audiocpp-ace-step-xl-turbo": "ACE-Step 1.5 XL Turbo",
  "audiocpp-chatterbox": "Chatterbox",
  "audiocpp-chatterbox-turbo": "Chatterbox Turbo",
  "audiocpp-kokoro": "Kokoro",
  "audiocpp-voxcpm2": "VoxCPM2",
};

export function useExamplePlayer(id: ExampleId) {
  const example: Example = EXAMPLES[id];
  // One owner per player, not per sound: the same render can sit twice on a page.
  const storeId = `example-${useId()}`;
  const audio = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [failed, setFailed] = useState(false);

  // Another player took over: stop. Subscribed rather than read in render, so
  // two presses inside one React batch still pause the first sound.
  useEffect(
    () =>
      usePlayerStore.subscribe((s) => {
        const el = audio.current;
        if (s.playingId !== storeId && el && !el.paused) el.pause();
      }),
    [storeId],
  );

  // Leaving the page must not leave a sound running.
  useEffect(() => {
    return () => {
      audio.current?.pause();
      usePlayerStore.getState().stop(storeId);
    };
  }, [storeId]);

  const element = () => {
    // A file that errored gets a fresh element on the next try.
    if (audio.current && !audio.current.error) return audio.current;
    const el = new Audio(assetUrl(example.file));
    el.preload = "auto";
    el.addEventListener("play", () => setPlaying(true));
    el.addEventListener("pause", () => setPlaying(false));
    el.addEventListener("ended", () => {
      setPlaying(false);
      setProgress(0);
      usePlayerStore.getState().stop(storeId);
    });
    el.addEventListener("timeupdate", () => {
      if (el.duration > 0) setProgress(el.currentTime / el.duration);
    });
    el.addEventListener("error", () => {
      setFailed(true);
      setPlaying(false);
      usePlayerStore.getState().stop(storeId);
    });
    audio.current = el;
    return el;
  };

  const toggle = () => {
    const el = element();
    if (!el.paused) {
      el.pause();
      usePlayerStore.getState().stop(storeId);
      return;
    }
    setFailed(false);
    usePlayerStore.getState().play(storeId);
    el.play().catch(() => {
      usePlayerStore.getState().stop(storeId);
      setPlaying(false);
    });
  };

  return { example, playing, progress, failed, toggle };
}

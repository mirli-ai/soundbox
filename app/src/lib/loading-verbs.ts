/**
 * Quizzy wait-words, the way a chat model names what it is doing.
 *
 * Real phase names ("Generating", "Loading model") are accurate and dull.
 * These are invented gerunds — music-adjacent, slightly wrong — so a long
 * render has something to read besides a spinner. They do not describe the
 * work. They just keep the wait company.
 */

import { useEffect, useState } from "react";

import { useText } from "@/i18n/app";
import { loadingText } from "@/i18n/en/app/loading";

const TICK_MS = 2400;

/** Wraps around whichever language's list is showing. */
function pickStart(): number {
  return Math.floor(Math.random() * loadingText.en.verbs.length);
}

/** A verb that changes while `active` is true. Frozen when it is not. */
export function useLoadingVerb(active = true): string {
  const { verbs } = useText(loadingText);
  const [index, setIndex] = useState(pickStart);
  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => {
      setIndex((i) => i + 1);
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, [active]);
  return verbs[index % verbs.length]!;
}

/** Phases that are a wait, not a queue. Queued stays "Queued". */
export function isBusyPhase(phase: string | null | undefined): boolean {
  return phase === "loading" || phase === "generating" || phase === "encoding";
}

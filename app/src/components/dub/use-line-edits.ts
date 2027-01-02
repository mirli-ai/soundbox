/**
 * Edits to the lines' text, from leaving the box until the server has them.
 * One whose save failed stays here, so it is still on screen after the page
 * has shown another language, and the queue tries it again.
 */

import { useEffect, useRef, useState } from "react";

import { dubApi, type Dub } from "@/lib/dub-api";
import type { SaveQueue } from "@/lib/save-queue";

const FIRST_RETRY_MS = 3_000;
const MAX_RETRY_MS = 60_000;

interface Edit {
  text: string;
  /** What was stored when it was typed. */
  from: string;
  failed: boolean;
}

/** The original, when `code` is null. */
function storedText(dub: Dub, lineId: string, code: string | null): string | undefined {
  if (code === null) return dub.lines.find((l) => l.id === lineId)?.source;
  return dub.languages.find((l) => l.code === code)?.lines.find((t) => t.line_id === lineId)?.text;
}

/** The same object on every draw, so a row that has it need not draw again. */
export interface LineEdits {
  /** The edit to show in place of the stored `value`, if there is one. */
  pending(lineId: string, code: string | null, value: string): string | undefined;
  save(lineId: string, code: string | null, text: string): void;
}

export function useLineEdits(
  dub: Dub | undefined,
  saves: SaveQueue,
  { current, put, onError }: { current: () => Dub | undefined; put: (dub: Dub) => void; onError: (error: unknown) => void },
): LineEdits {
  const [edits] = useState(() => new Map<string, Edit & { lineId: string; code: string | null }>());

  // The text was replaced under a failed edit, or its line is gone: the edit goes too.
  useEffect(() => {
    if (!dub) return;
    for (const [key, edit] of edits) {
      if (!edit.failed || storedText(dub, edit.lineId, edit.code) === edit.from) continue;
      edits.delete(key);
      saves.discard(key);
    }
  }, [dub, edits, saves]);

  // The server may only be restarting: try again by itself, less and less often.
  const [retry] = useState(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const later = (wait: number) => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        void saves.settled().then((ok) => {
          if (!ok && timer !== undefined) later(Math.min(wait * 2, MAX_RETRY_MS));
        });
      }, wait);
    };
    return {
      start: () => later(FIRST_RETRY_MS),
      stop: () => {
        clearTimeout(timer);
        timer = undefined;
      },
    };
  });
  useEffect(() => retry.stop, [retry]);

  const host = useRef({ current, put, onError });
  useEffect(() => {
    host.current = { current, put, onError };
  });

  const keyOf = (lineId: string, code: string | null) => `${lineId} ${code ?? "source"}`;
  const [lineEdits] = useState<LineEdits>(() => ({
    pending: (lineId, code, value) => {
      const edit = edits.get(keyOf(lineId, code));
      return edit?.from === value ? edit.text : undefined;
    },
    save: (lineId, code, text) => {
      const now = host.current.current();
      if (!now) return;
      const key = keyOf(lineId, code);
      const edit = { lineId, code, text, from: storedText(now, lineId, code) ?? "", failed: false };
      edits.set(key, edit);
      saves
        .add(async () => {
          const next = await (code === null
            ? dubApi.updateLine(now.id, lineId, { source: text })
            : dubApi.updateText(now.id, code, lineId, text));
          const last = edits.get(key);
          if (last === edit) edits.delete(key);
          // A newer edit is waiting: it now replaces this one.
          else if (last) last.from = text;
          host.current.put(next);
        }, key)
        .catch((error: unknown) => {
          edit.failed = true;
          retry.start();
          host.current.onError(error);
        });
    },
  }));
  return lineEdits;
}

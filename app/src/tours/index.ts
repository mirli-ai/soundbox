/**
 * Every walkthrough, newest first. To add one for a new feature:
 *
 *   1. put `data-tour="…"` on the elements it points at,
 *   2. write its words in `i18n/en/app/tours.ts` and its steps in a file
 *      beside this one (see `types.ts`),
 *   3. add it to the top of this list.
 *
 * It then shows in What's new (the sidebar footer) and is offered once, the
 * first time someone lands on a page it can run on.
 */

import { audiobookAssistantTour } from "./audiobook-assistant";
import { audiobookBedsTour } from "./audiobook-beds";
import { audiobookEditorTour } from "./audiobook-editor";
import { audiobookExportTour } from "./audiobook-export";
import { audiobookImportTour } from "./audiobook-import";
import { callsTour } from "./calls";
import { describeVoiceTour } from "./describe-voice";
import { listenExploreTour, listenPlayerTour, listenShelfTour } from "./listen";
import { manySoundsTour } from "./many-sounds";
import { qualityCheckTour } from "./quality-check";
import { studioVideoTour } from "./studio-video";
import { trashTour } from "./trash";
import type { Tour } from "./types";

import { CALLS_ENABLED } from "@/lib/features";

/** Newest first; within a version, in the order you would use them. */
export const TOURS: Tour[] = [
  studioVideoTour,
  describeVoiceTour,
  manySoundsTour,
  ...(CALLS_ENABLED ? [callsTour] : []),
  audiobookImportTour,
  audiobookEditorTour,
  audiobookBedsTour,
  audiobookAssistantTour,
  audiobookExportTour,
  listenShelfTour,
  listenPlayerTour,
  listenExploreTour,
  qualityCheckTour,
  trashTour,
];

export function tourById(id: string): Tour | undefined {
  return TOURS.find((t) => t.id === id);
}

export type { Tour, TourStep } from "./types";

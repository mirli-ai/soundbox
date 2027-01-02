/** The editor's assistant: it proposes steps, you accept them. */

import { getText } from "@/i18n/app";
import { toursText } from "@/i18n/en/app/tours";

import { isBookEditor, recentBookEditor } from "./start";
import type { Tour, TourStep } from "./types";

export const audiobookAssistantTour: Tour = {
  id: "audiobook-assistant",
  get title() { return getText(toursText).audiobookAssistant.title; },
  get summary() { return getText(toursText).audiobookAssistant.summary; },
  since: "0.8.0",
  at: isBookEditor,
  start: recentBookEditor,
  get needs() { return getText(toursText).audiobookAssistant.needs; },
  get steps(): TourStep[] {
    const t = getText(toursText).audiobookAssistant.steps;
    return [
      { target: "ab-side-assistant", ...t.sideAssistant, side: "left" },
      { target: "assist-input", click: "ab-side-assistant", ...t.input, side: "left" },
      { ...t.overview },
      { ...t.undo },
    ];
  },
};

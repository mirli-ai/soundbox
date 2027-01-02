/** Music, ambience and effects under a chapter. */

import { getText } from "@/i18n/app";
import { toursText } from "@/i18n/en/app/tours";

import { isBookEditor, recentBookEditor } from "./start";
import type { Tour, TourStep } from "./types";

export const audiobookBedsTour: Tour = {
  id: "audiobook-beds",
  get title() { return getText(toursText).audiobookBeds.title; },
  get summary() { return getText(toursText).audiobookBeds.summary; },
  since: "0.8.0",
  at: isBookEditor,
  start: recentBookEditor,
  get needs() { return getText(toursText).audiobookBeds.needs; },
  get steps(): TourStep[] {
    const t = getText(toursText).audiobookBeds.steps;
    return [
      { target: "ab-beds", click: ["ab-side-inspector", "ab-tab-inspect"], ...t.beds, side: "left" },
      { target: "ab-beds-add", ...t.bedsAdd, side: "left" },
      { target: "ab-soundscape", ...t.soundscape, side: "left" },
      { target: "ab-timeline", ...t.timeline, side: "top" },
      { target: "ab-export", ...t.export, side: "bottom" },
    ];
  },
};

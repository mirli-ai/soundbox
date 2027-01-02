/** The studio with a video: adding it, markers and the export. */

import { getText } from "@/i18n/app";
import { toursText } from "@/i18n/en/app/tours";

import { isStudioStory, recentStory } from "./start";
import type { Tour, TourStep } from "./types";

const text = () => getText(toursText).studioVideo;

export const studioVideoTour: Tour = {
  id: "studio-video",
  get title() { return text().title; },
  get summary() { return text().summary; },
  since: "Unreleased",
  at: isStudioStory,
  start: recentStory,
  get needs() { return text().needs; },
  get steps(): TourStep[] {
    const t = text().steps;
    return [
      { target: "studio-timeline", ...t.add, side: "top" },
      { target: "studio-marker", ...t.marker, side: "top" },
      { target: "studio-export", ...t.export, side: "bottom" },
    ];
  },
};

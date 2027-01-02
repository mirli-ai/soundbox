/** Export and the ACX check. Its steps sit on the Export button: the dialog itself is modal. */

import { getText } from "@/i18n/app";
import { toursText } from "@/i18n/en/app/tours";

import { isBookEditor, recentBookEditor } from "./start";
import type { Tour, TourStep } from "./types";

export const audiobookExportTour: Tour = {
  id: "audiobook-export",
  get title() { return getText(toursText).audiobookExport.title; },
  get summary() { return getText(toursText).audiobookExport.summary; },
  since: "0.8.0",
  at: isBookEditor,
  start: recentBookEditor,
  get needs() { return getText(toursText).audiobookExport.needs; },
  get steps(): TourStep[] {
    const t = getText(toursText).audiobookExport.steps;
    return [
      { target: "ab-export", ...t.export, side: "bottom" },
      { target: "ab-export", ...t.acxPreset, side: "bottom" },
      { target: "ab-export", ...t.acxCheck, side: "bottom" },
      { target: "ab-export", ...t.extras, side: "bottom" },
    ];
  },
};

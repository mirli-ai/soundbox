/** Getting a book in: a manuscript, a web page, pasted text or a classic. */

import { getText } from "@/i18n/app";
import { toursText } from "@/i18n/en/app/tours";

import type { Tour, TourStep } from "./types";

export const audiobookImportTour: Tour = {
  id: "audiobook-import",
  get title() { return getText(toursText).audiobookImport.title; },
  get summary() { return getText(toursText).audiobookImport.summary; },
  since: "0.8.0",
  at: (pathname) => pathname === "/audiobooks",
  start: "/audiobooks",
  get needs() { return getText(toursText).audiobookImport.needs; },
  get steps(): TourStep[] {
    const t = getText(toursText).audiobookImport.steps;
    return [
      { target: "abs-import", ...t.import, side: "bottom" },
      { ...t.overview },
      { target: "abs-classics", ...t.classics, side: "bottom" },
      { target: "abs-filters", ...t.filters, side: "bottom" },
    ];
  },
};

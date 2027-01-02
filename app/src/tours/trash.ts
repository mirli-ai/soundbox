/** Undo toasts and the trash. */

import { getText } from "@/i18n/app";
import { toursText } from "@/i18n/en/app/tours";

import type { Tour, TourStep } from "./types";

const text = () => getText(toursText).trash;

export const trashTour: Tour = {
  id: "trash",
  get title() { return text().title; },
  get summary() { return text().summary; },
  since: "0.8.0",
  at: (pathname) => pathname === "/trash",
  start: "/trash",
  get needs() { return text().needs; },
  get steps(): TourStep[] {
    const t = text().steps;
    return [
      { ...t.undo },
      { target: "trash-header", ...t.header, side: "bottom" },
      { target: "trash-list", ...t.list, side: "top" },
      { target: "trash-actions", ...t.actions, side: "left" },
    ];
  },
};

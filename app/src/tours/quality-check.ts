/** The automatic check on every render. */

import { getText } from "@/i18n/app";
import { toursText } from "@/i18n/en/app/tours";

import type { Tour, TourStep } from "./types";

const text = () => getText(toursText).qualityCheck;

export const qualityCheckTour: Tour = {
  id: "quality-check",
  get title() { return text().title; },
  get summary() { return text().summary; },
  since: "0.8.0",
  at: (pathname) => pathname === "/library",
  start: "/library",
  get needs() { return text().needs; },
  get steps(): TourStep[] {
    const t = text().steps;
    return [
      { target: "lib-header", ...t.checked, side: "bottom" },
      { target: "qa-badge", ...t.badge, side: "bottom" },
      { target: "lib-sounds", ...t.quiet, side: "top" },
      { ...t.speech },
    ];
  },
};

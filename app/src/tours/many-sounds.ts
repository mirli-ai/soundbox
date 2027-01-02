/** The Library: selecting, batch and variation sets. */

import { getText } from "@/i18n/app";
import { toursText } from "@/i18n/en/app/tours";

import type { Tour, TourStep } from "./types";

const text = () => getText(toursText).manySounds;

export const manySoundsTour: Tour = {
  id: "many-sounds",
  get title() { return text().title; },
  get summary() { return text().summary; },
  since: "Unreleased",
  at: (pathname) => pathname === "/library",
  start: "/library",
  get needs() { return text().needs; },
  get steps(): TourStep[] {
    const t = text().steps;
    return [
      { target: "lib-select", ...t.select, side: "bottom" },
      { target: "lib-batch", ...t.batch, side: "bottom" },
      { target: "lib-sets", ...t.sets, side: "bottom" },
    ];
  },
};

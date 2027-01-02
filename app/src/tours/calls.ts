/** Calls: the hub, where you pick who to talk to. */

import { getText } from "@/i18n/app";
import { toursText } from "@/i18n/en/app/tours";

import type { Tour, TourStep } from "./types";

export const callsTour: Tour = {
  id: "calls",
  get title() { return getText(toursText).calls.title; },
  get summary() { return getText(toursText).calls.summary; },
  since: "0.11.0",
  at: (pathname) => pathname === "/calls",
  start: "/calls",
  get needs() { return getText(toursText).calls.needs; },
  get steps(): TourStep[] {
    const t = getText(toursText).calls.steps;
    return [
      { target: "calls-status", ...t.status, side: "bottom" },
      { target: "calls-characters", ...t.characters, side: "top" },
      { target: "calls-new", ...t.new, side: "bottom" },
    ];
  },
};

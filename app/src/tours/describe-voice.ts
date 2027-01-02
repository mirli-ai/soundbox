/** Making a voice from a written description. */

import { getText } from "@/i18n/app";
import { toursText } from "@/i18n/en/app/tours";

import type { Tour, TourStep } from "./types";

const text = () => getText(toursText).describeVoice;

export const describeVoiceTour: Tour = {
  id: "describe-voice",
  get title() { return text().title; },
  get summary() { return text().summary; },
  since: "Unreleased",
  at: (pathname) => pathname === "/voice/new/describe",
  start: "/voice/new/describe",
  get needs() { return text().needs; },
  get steps(): TourStep[] {
    const t = text().steps;
    return [
      { target: "voice-description", ...t.description, side: "bottom" },
      { target: "voice-line", ...t.line, side: "bottom" },
      { target: "voice-generate", ...t.generate, side: "top" },
    ];
  },
};

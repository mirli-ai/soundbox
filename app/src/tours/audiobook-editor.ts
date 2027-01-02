/** The audiobook editor, in the order you use it: text, voices, render, export. */

import { getText } from "@/i18n/app";
import { toursText } from "@/i18n/en/app/tours";

import { isBookEditor, recentBookEditor } from "./start";
import type { Tour, TourStep } from "./types";

export const audiobookEditorTour: Tour = {
  id: "audiobook-editor",
  get title() { return getText(toursText).audiobookEditor.title; },
  get summary() { return getText(toursText).audiobookEditor.summary; },
  since: "0.8.0",
  at: isBookEditor,
  start: recentBookEditor,
  get needs() { return getText(toursText).audiobookEditor.needs; },
  get steps(): TourStep[] {
    const t = getText(toursText).audiobookEditor.steps;
    return [
      { target: "ab-chapters", ...t.chapters, side: "right" },
      { target: "ab-paragraphs", ...t.paragraphs, side: "right" },
      { target: "ab-voices", ...t.voices, side: "bottom" },
      { target: "ab-inspector", click: ["ab-side-inspector", "ab-tab-cast"], ...t.cast, side: "left" },
      { target: "ab-inspector", click: ["ab-side-inspector", "ab-tab-pronounce"], ...t.pronounce, side: "left" },
      { target: "ab-render", ...t.render, side: "bottom" },
      { target: "ab-timeline", ...t.timeline, side: "top" },
      { target: "ab-export", ...t.export, side: "bottom" },
    ];
  },
};

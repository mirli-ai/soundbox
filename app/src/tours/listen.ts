/** Listen: the shelf, a book's page and the player. */

import { getText } from "@/i18n/app";
import { toursText } from "@/i18n/en/app/tours";

import { recentListenBook } from "./start";
import type { Tour, TourStep } from "./types";

export const listenShelfTour: Tour = {
  id: "listen-shelf",
  get title() { return getText(toursText).listenShelf.title; },
  get summary() { return getText(toursText).listenShelf.summary; },
  since: "0.8.0",
  at: (pathname) => pathname === "/listen",
  start: "/listen",
  get needs() { return getText(toursText).listenShelf.needs; },
  get steps(): TourStep[] {
    const t = getText(toursText).listenShelf.steps;
    return [
      { target: "ln-tabs", ...t.tabs, side: "bottom" },
      { target: "ln-filters", ...t.filters, side: "bottom" },
      { target: "ln-shelves", ...t.shelves, side: "top" },
      { target: "ln-mini", ...t.mini, side: "top" },
    ];
  },
};

export const listenPlayerTour: Tour = {
  id: "listen-player",
  get title() { return getText(toursText).listenPlayer.title; },
  get summary() { return getText(toursText).listenPlayer.summary; },
  since: "0.8.0",
  at: (pathname) => /^\/listen\/[^/]+$/.test(pathname) && pathname !== "/listen/explore",
  start: recentListenBook,
  get needs() { return getText(toursText).listenPlayer.needs; },
  get steps(): TourStep[] {
    const t = getText(toursText).listenPlayer.steps;
    return [
      { target: "lb-listen", ...t.listen, side: "bottom" },
      { target: "lb-preview", ...t.preview, side: "bottom" },
      { target: "lb-toc", ...t.toc, side: "top" },
      { target: "lb-bookmarks", ...t.bookmarks, side: "top" },
      { ...t.overview },
    ];
  },
};

export const listenExploreTour: Tour = {
  id: "listen-explore",
  get title() { return getText(toursText).listenExplore.title; },
  get summary() { return getText(toursText).listenExplore.summary; },
  since: "0.8.0",
  at: (pathname) => pathname === "/listen/explore",
  start: "/listen/explore",
  get needs() { return getText(toursText).listenExplore.needs; },
  get steps(): TourStep[] {
    const t = getText(toursText).listenExplore.steps;
    return [
      { target: "ex-header", ...t.header, side: "bottom" },
      { target: "ex-top", ...t.top, side: "bottom" },
      { target: "ex-add", ...t.add, side: "left" },
      { target: "ex-collections", ...t.collections, side: "top" },
    ];
  },
};

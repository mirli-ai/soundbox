/**
 * Runs a tour with Driver.js (MIT, https://driverjs.com). This is the only
 * file that knows the library: tours are data (`types.ts`), so swapping the
 * library means rewriting this file and the few `.mirli-tour` rules in
 * index.css, nothing else.
 *
 * The library is loaded on first use, so it costs nothing until someone
 * starts a tour.
 */

import { toast } from "sonner";

import { useTourStore } from "./store";
import type { Tour, TourStep } from "./types";
import { getText } from "@/i18n/app";
import { sharedText } from "@/i18n/en/app/shared";
import { toursText } from "@/i18n/en/app/tours";

/** The element with this name that is drawn, not one in a panel that is behind another. */
const el = (name: string) =>
  [...document.querySelectorAll<HTMLElement>(`[data-tour="${name}"]`)].find((e) => e.getClientRects().length > 0) ?? null;

const tick = (ms: number) => new Promise((r) => window.setTimeout(r, ms));

/** Wait up to `ms` for an element to be on the page. */
async function waitFor(name: string, ms = 600): Promise<HTMLElement | null> {
  for (let t = 0; t <= ms; t += 60) {
    const found = el(name);
    if (found) return found;
    await tick(60);
  }
  return null;
}

/**
 * Click the tabs (or similar) the step's target sits behind, in order, each
 * unless it is already on, and give each a moment to draw what it opens.
 */
async function prepare(step: TourStep): Promise<void> {
  const names = step.click === undefined ? [] : Array.isArray(step.click) ? step.click : [step.click];
  let clicked = false;
  for (const name of names) {
    // Only something a click just opened is waited for.
    const trigger = clicked ? await waitFor(name) : el(name);
    if (!trigger) continue;
    const on = trigger.getAttribute("aria-selected") === "true" || trigger.getAttribute("data-state") === "active";
    if (on) continue;
    // Radix tabs select on mousedown, not on click.
    trigger.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true, button: 0 }));
    trigger.click();
    // A focused tab takes the arrow keys, which should move the tour.
    trigger.blur();
    clicked = true;
    await tick(120);
  }
}

let active: { destroy: () => void } | null = null;

/**
 * Whether the page has what the tour starts from: the first step that points
 * at something, unless a click opens it. An editor tour on a book with the
 * assistant off, say, has nothing to show.
 */
export function canRun(tour: Tour): boolean {
  const first = tour.steps.find((s) => s.target);
  return !first || Boolean(first.click) || el(first.target!) !== null;
}

/** Start `tour` on the current page. Marks it seen as soon as it starts. */
export async function runTour(tour: Tour): Promise<void> {
  active?.destroy();
  if (!canRun(tour)) {
    toast(tour.title, { description: tour.needs });
    return;
  }
  const shared = getText(sharedText);
  // Read once: a tour may build its steps afresh on each read, and they are compared below.
  const all = tour.steps;
  const [{ driver }] = await Promise.all([import("driver.js"), import("driver.js/dist/driver.css")]);
  useTourStore.getState().markSeen(tour.id);
  useTourStore.getState().markOffered([tour.id]);

  // The first step's tabs open before anything is measured: what they show
  // is where the next few steps point.
  if (all[0]) await prepare(all[0]);
  // Lists and shelves arrive a moment after the page: give them a little time.
  const targets = all.flatMap((s) => (s.target ? [s.target] : []));
  for (let t = 0; t < 1500 && targets.some((n) => !el(n)); t += 100) await tick(100);
  // A step whose target is not on the page (a panel that is closed, a
  // narrower window) is left out, so the tour never points at nothing.
  const steps = all.filter((s) => !s.target || el(s.target) || s.click);
  const d = driver({
    showProgress: true,
    progressText: getText(toursText).progress,
    nextBtnText: shared.next,
    prevBtnText: shared.back,
    doneBtnText: shared.done,
    allowClose: true,
    overlayOpacity: 0.45,
    stagePadding: 6,
    stageRadius: 10,
    popoverClass: "mirli-tour",
    // Space presses the card's button. The page would take it as well: in the
    // studio it plays the story.
    onPopoverRender: ({ wrapper }) => {
      wrapper.addEventListener("keydown", (e) => {
        if (e.key === " ") e.stopPropagation();
      });
    },
    steps: steps.map((s) => ({
      element: s.target ? () => el(s.target!) ?? document.body : undefined,
      popover: { title: s.title, description: s.body, side: s.side, align: "start" as const },
    })),
    // The tabs a step sits behind are clicked before the step is shown, so
    // the library finds its target already drawn.
    onNextClick: () => void go(1),
    onPrevClick: () => void go(-1),
    onDestroyed: () => {
      active = null;
    },
  });
  async function go(by: 1 | -1) {
    const next = steps[(d.getActiveIndex() ?? 0) + by];
    if (!next) {
      d.destroy();
      return;
    }
    await prepare(next);
    if (by === 1) d.moveNext();
    else d.movePrevious();
  }
  active = d;
  if (steps[0] && steps[0] !== all[0]) await prepare(steps[0]);
  d.drive();
}

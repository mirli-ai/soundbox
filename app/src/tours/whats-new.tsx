/**
 * The ways into a tour, all built on `useStartTour`:
 *
 * - `WhatsNewDialog` opens once on the first launch of a new Mirli version
 *   (by the version the server reports), listing the tours not yet taken.
 * - `WhatsNew` is the sidebar footer's entry: every tour, with a dot on the
 *   ones not taken yet.
 * - `TourOffer` points a new tour out once, as a toast, the first time you
 *   land on a page that has what it shows (unless the dialog already did).
 *
 * Starting a tour from a page it cannot run on opens the page it needs and
 * starts it there by itself (`TourRunner`), so there is never a second click.
 * Nothing starts a tour without a click.
 */

import { SparklesIcon } from "@/lib/icons";
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar";
import { useNewInstall } from "@/hooks/use-new-install";
import { useUpdateStatus } from "@/lib/queries";

import { TOURS, tourById, type Tour } from "./index";
import { canRun, runTour } from "./run";
import { useTourStore } from "./store";
import { count, getText, useText } from "@/i18n/app";
import { fmt } from "@/i18n/format";
import { sharedText } from "@/i18n/en/app/shared";
import { toursText } from "@/i18n/en/app/tours";

const CHANGELOG_URL = "https://github.com/mirli-ai/soundbox/blob/main/CHANGELOG.md";

/** Start a tour: here if this page has it, otherwise on the page it needs. */
export function useStartTour() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  return async (tour: Tour) => {
    if (tour.at(pathname)) {
      void runTour(tour);
      return;
    }
    const to = typeof tour.start === "string" ? tour.start : await tour.start();
    useTourStore.getState().setPending(tour.id);
    navigate(to);
    if (!tour.at(to)) toast(tour.title, { description: tour.needs });
  };
}

/**
 * Wait until the first thing a tour points at is on screen (the page and its
 * data have loaded): its target, or a tab that opens it.
 */
function whenReady(tour: Tour, timeoutMs = 8000): Promise<boolean> {
  const step = tour.steps.find((s) => s.target);
  if (!step) return Promise.resolve(true);
  const clicks = step.click === undefined ? [] : Array.isArray(step.click) ? step.click : [step.click];
  const names = [step.target!, ...clicks];
  const started = Date.now();
  return new Promise((resolve) => {
    const tick = () => {
      if (names.some((n) => document.querySelector(`[data-tour="${n}"]`))) resolve(true);
      else if (Date.now() - started > timeoutMs) resolve(false);
      else window.setTimeout(tick, 150);
    };
    tick();
  });
}

/** Mount once in the app shell: runs a pending tour when its page opens. */
export function TourRunner() {
  const { pathname } = useLocation();
  const pending = useTourStore((s) => s.pending);
  useEffect(() => {
    const tour = pending ? tourById(pending) : undefined;
    if (!tour || !tour.at(pathname)) return;
    let cancelled = false;
    void whenReady(tour).then((ok) => {
      if (cancelled) return;
      useTourStore.getState().setPending(null);
      if (ok) void runTour(tour);
      else toast(tour.title, { description: tour.needs });
    });
    return () => {
      cancelled = true;
    };
  }, [pending, pathname]);
  return null;
}

function TourList({ tours, onStart }: { tours: Tour[]; onStart: (t: Tour) => void }) {
  const text = useText(toursText);
  const seen = useTourStore((s) => s.seen);
  return (
    <ul className="divide-border/60 divide-y">
      {tours.map((t) => (
        <li key={t.id} className="flex items-center gap-3 py-3">
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-2 text-sm font-medium">
              {t.title}
              {!seen.includes(t.id) ? (
                <span className="bg-signal size-1.5 shrink-0 rounded-full" role="img" aria-label={text.isNew} />
              ) : null}
            </p>
            <p className="text-muted-foreground text-xs leading-relaxed">
              {t.summary} <span className="readout">{count(text.steps, t.steps.length)}</span>
            </p>
          </div>
          <Button size="xs" variant={seen.includes(t.id) ? "ghost" : "outline"} onClick={() => onStart(t)}>
            {seen.includes(t.id) ? text.replay : text.take}
          </Button>
        </li>
      ))}
    </ul>
  );
}

export function WhatsNew() {
  const text = useText(toursText);
  const seen = useTourStore((s) => s.seen);
  const start = useStartTour();
  const [open, setOpen] = useState(false);
  const fresh = TOURS.filter((t) => !seen.includes(t.id)).length;
  if (TOURS.length === 0) return null;

  return (
    <SidebarMenuItem>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <SidebarMenuButton tooltip={fresh ? fmt(text.whatsNewCount, { count: fresh }) : text.whatsNew}>
            <span className="relative">
              <SparklesIcon />
              {fresh ? <span aria-hidden="true" className="bg-signal absolute -top-0.5 -right-0.5 size-1.5 rounded-full" /> : null}
            </span>
            <span>{text.whatsNew}</span>
          </SidebarMenuButton>
        </PopoverTrigger>
        <PopoverContent side="right" align="end" className="w-80 gap-0 p-0">
          <p className="label-caps text-muted-foreground px-4 pt-3 pb-1">{text.walkthroughs}</p>
          <div className="max-h-[min(32rem,70vh)] overflow-y-auto px-4">
            <TourList
              tours={TOURS}
              onStart={(t) => {
                setOpen(false);
                void start(t);
              }}
            />
          </div>
        </PopoverContent>
      </Popover>
    </SidebarMenuItem>
  );
}

/**
 * Mount once in the app shell. Opens once per new version, on the first page
 * load after it, when there is a tour this browser has not taken. A version
 * with nothing new to show only records itself, and so does a new install:
 * everything is new there, and setup is already open.
 */
export function WhatsNewDialog() {
  const text = useText(toursText);
  const shared = useText(sharedText);
  const version = useUpdateStatus().data?.current ?? null;
  const newInstall = useNewInstall();
  const lastVersion = useTourStore((s) => s.lastVersion);
  const seen = useTourStore((s) => s.seen);
  const start = useStartTour();
  const [shown, setShown] = useState<Tour[] | null>(null);

  useEffect(() => {
    if (!version || version === lastVersion || newInstall === undefined) return;
    const fresh = TOURS.filter((t) => !seen.includes(t.id));
    useTourStore.getState().setLastVersion(version);
    if (!fresh.length) return;
    // The toast offers would repeat what the dialog says.
    useTourStore.getState().markOffered(fresh.map((t) => t.id));
    if (!newInstall) setShown(fresh);
    // Once per version: `seen` is read when the version changes, not watched.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version, lastVersion, newInstall]);

  return (
    <Dialog open={shown !== null} onOpenChange={(o) => !o && setShown(null)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{fmt(text.dialogTitle, { version: version ?? "" })}</DialogTitle>
          <DialogDescription>
            {text.dialogHint}
          </DialogDescription>
        </DialogHeader>
        <div className="-mx-6 max-h-[55vh] overflow-y-auto px-6">
          <TourList
            tours={shown ?? []}
            onStart={(t) => {
              setShown(null);
              void start(t);
            }}
          />
        </div>
        <DialogFooter className="sm:justify-between">
          <Button variant="ghost" asChild>
            <a href={CHANGELOG_URL} target="_blank" rel="noreferrer noopener">
              {text.changelog}
            </a>
          </Button>
          <Button onClick={() => setShown(null)}>{shared.close}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Mount once in the app shell. */
export function TourOffer() {
  const { pathname } = useLocation();
  const pending = useTourStore((s) => s.pending);
  useEffect(() => {
    if (pending) return;
    // Read on each try: the dialog or a started tour may have covered one since.
    const findFresh = () => {
      const { seen, offered } = useTourStore.getState();
      return TOURS.filter((t) => t.at(pathname) && !seen.includes(t.id) && !offered.includes(t.id));
    };
    if (!findFresh().length) return;
    let tries = 0;
    let timer = 0;
    const offer = () => {
      const fresh = findFresh();
      if (!fresh.length) return;
      // Its model may not be installed, or the library empty: another visit, then.
      const tour = fresh.find(canRun);
      if (!tour) {
        if (++tries < 6) timer = window.setTimeout(offer, 1000);
        return;
      }
      useTourStore.getState().markOffered([tour.id]);
      const text = getText(toursText);
      toast(fmt(text.offer, { title: tour.title.replace(/^The /, "the ") }), {
        description: count(text.offerHint, tour.steps.length),
        duration: 12000,
        action: { label: text.take, onClick: () => void runTour(tour) },
      });
    };
    // After the page has drawn, so the toast does not race the first paint.
    timer = window.setTimeout(offer, 1200);
    return () => window.clearTimeout(timer);
  }, [pathname, pending]);
  return null;
}

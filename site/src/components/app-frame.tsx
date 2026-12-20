/** Public site navigation and the ambient background behind page panels. */
import { useState, type CSSProperties, type ReactNode } from "react";
import { Outlet, useLocation, useMatches } from "react-router-dom";
import { LanguagesIcon, MoonIcon, SunIcon } from "@/lib/icons";

import { AmbientBackground } from "@/components/ambient-background";
import { ThemeDialog } from "@/components/theme-dialog";
import { preferBackground } from "@/lib/ui-prefs";

import type { LibrarySoundPageData } from "@/content/sfx/library";
import { SitePanelBar, SitePanelBarContext, SitePanel, type Crumb } from "@/components/site/site-frame";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useLocale, useMessages } from "@/i18n/context";
import { useLanguageHref } from "@/i18n/language-links";
import { LOCALES, splitLocale } from "@/i18n/locales";
import type { Messages } from "@/i18n/en";
import { getModel } from "@/content/models/models";

import { cn } from "@/lib/utils";

import { postBySlug } from "../blog/posts";
import { docBySlug } from "../docs/pages";
import { getLander, landerTrail } from "../landers/content";
import { navGroups, SiteHeader } from "./site-header";

// The site starts on the Liquid background for anyone who has not picked one
// (the app starts on Pixel). Browser only: the prerender draws no background.
if (typeof window !== "undefined") preferBackground("liquid");

/** /sfx, /music and /voices: pages that draw their own panels and dock a player. */
function drawsOwnPanel(pathname: string): boolean {
  return /^\/(sfx|music|voices)(\/|$)/.test(pathname);
}

/** The path without its language prefix: `/es/sfx` is `/sfx`. */
export function useBarePath(): string {
  return splitLocale(useLocation().pathname).path;
}

/** /music and its track pages: the dock is open (a track loaded) on arrival. */
function opensWithDock(pathname: string): boolean {
  return /^\/music(\/|$)/.test(pathname);
}

// The top-level pages' names, as the nav names them.
function pageNames(m: Messages): Record<string, string> {
  return {
    ...Object.fromEntries(navGroups(m).flatMap((g) => g.items.map((i) => [i.to.slice(1), i.label]))),
    studio: m.common.nav.studio,
    blog: m.common.nav.blog,
    press: m.common.nav.press,
    download: m.common.nav.download,
    // /video is English-only, so its crumb is too.
    video: "Video",
  };
}

/** Where a site page sits, for the panel bar: `Mirli / Docs / Install`.
 *  `pathname` is the English path; the links take the page's language. */
function pageCrumbs(pathname: string, m: Messages): Crumb[] {
  const PAGE_NAMES = pageNames(m);
  const clean = pathname.replace(/^\/+|\/+$/g, "");
  if (!clean) return [];
  const lander = getLander(clean);
  if (lander) return landerTrail(lander);
  const [root, slug] = clean.split("/");
  const trail: Crumb[] = [{ label: PAGE_NAMES[root] ?? root, to: `/${root}` }];
  if (!slug) return trail;
  const leaf =
    root === "docs"
      ? slug === "reference"
        ? m.common.panel.reference
        : docBySlug(slug)?.title
      : root === "blog"
        ? postBySlug(slug)?.title
        : root === "models"
          ? getModel(slug)?.name
          : undefined;
  if (leaf) trail.push({ label: leaf, to: `/${root}/${slug}` });
  return trail;
}

/** The routed page, in a panel unless it draws its own. */
export function FramedPage() {
  const pathname = useBarePath().replace(/\/+$/, "") || "/";
  if (drawsOwnPanel(pathname)) return <Outlet />;
  // One screen tall, as /music and /sfx are: the page scrolls inside the
  // panel, the bar stays along its top, and the panel stops above the docked
  // player (`--site-dock`) instead of running on under it.
  return (
    <SitePanel>
      <Outlet />
    </SitePanel>
  );
}

/** One icon in the rail: the app sidebar's frosted-glass button, with its name
 *  in a tooltip. `data-sidebar`/`data-active` pick up the glass styles in the
 *  app's index.css. */
function HeaderButton({
  label,
  active,
  children,
}: {
  label: string;
  active?: boolean;
  children: ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          data-sidebar="menu-button"
          data-active={active ? "true" : undefined}
          className={cn(
            "text-sidebar-foreground/75 hover:text-sidebar-foreground flex size-9 items-center justify-center rounded-lg [&_a]:flex [&_a]:size-full [&_a]:items-center [&_a]:justify-center [&_a]:rounded-lg [&_a]:outline-none [&_a]:focus-visible:ring-2 [&_a]:focus-visible:ring-sidebar-ring [&_button]:flex [&_button]:size-full [&_button]:items-center [&_button]:justify-center [&_button]:rounded-lg [&_button]:outline-none [&_button]:focus-visible:ring-2 [&_button]:focus-visible:ring-sidebar-ring [&_svg]:size-4.5",
            active && "text-sidebar-foreground",
          )}
        >
          {children}
        </span>
      </TooltipTrigger>
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
  );
}

/** Theme: the app's own dialog (light or dark, and the moving background
 *  behind the panels), opened from the rail as the app's sidebar opens it.
 *  The icon shows the mode you are in. */
function ThemeButton() {
  const [open, setOpen] = useState(false);
  const label = useMessages().common.rail.theme;
  return (
    <>
      <HeaderButton label={label}>
        <button type="button" aria-label={label} onClick={() => setOpen(true)}>
          {/* Both drawn and one hidden by the theme class, so the prerendered
              HTML is right before next-themes knows the theme. */}
          <MoonIcon className="hidden dark:block" aria-hidden="true" />
          <SunIcon className="dark:hidden" aria-hidden="true" />
        </button>
      </HeaderButton>
      <ThemeDialog open={open} onOpenChange={setOpen} />
    </>
  );
}

/**
 * The language menu: this page in every language the site has. Plain links,
 * so a change of language loads the page fresh (see `LanguageLinks`).
 */
function LanguageButton() {
  const m = useMessages().common.language;
  const current = useLocale();
  const hrefFor = useLanguageHref();
  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <span
            data-sidebar="menu-button"
            className="text-sidebar-foreground/75 hover:text-sidebar-foreground flex size-9 items-center justify-center rounded-lg [&_button]:flex [&_button]:size-full [&_button]:items-center [&_button]:justify-center [&_button]:rounded-lg [&_button]:outline-none [&_button]:focus-visible:ring-2 [&_button]:focus-visible:ring-sidebar-ring [&_svg]:size-4.5"
          >
            <DropdownMenuTrigger asChild>
              <button type="button" aria-label={m.label}>
                <LanguagesIcon aria-hidden="true" />
              </button>
            </DropdownMenuTrigger>
          </span>
        </TooltipTrigger>
        <TooltipContent side="bottom">{m.label}</TooltipContent>
      </Tooltip>
      <DropdownMenuContent side="bottom" align="end" className="min-w-48">
        <DropdownMenuLabel>{m.label}</DropdownMenuLabel>
        {LOCALES.map((l) => (
          <DropdownMenuItem key={l.code} asChild>
            <a
              href={hrefFor(l.code)}
              hrefLang={l.tag}
              lang={l.tag}
              aria-current={l.code === current ? "true" : undefined}
              className={cn(l.code === current && "font-semibold")}
            >
              {l.name}
            </a>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function AppFrame({ children }: { children: ReactNode }) {
  const pathname = useBarePath().replace(/\/+$/, "") || "/";
  const m = useMessages();
  const data = useMatches().at(-1)?.data as LibrarySoundPageData | undefined;
  const crumbs = pathname === "/" ? null : (
    <SitePanelBar trail={drawsOwnPanel(pathname) ? undefined : pageCrumbs(pathname, m)} data={data} />
  );
  // The docked player's height, which the panels stop above.
  // The dock sets `--site-dock-live` itself: 72px while it is open, 0px once
  // closed. Before it mounts, /music (which opens with a track in the dock)
  // assumes it is there. Everywhere else, /sfx included, the dock starts
  // closed (the /sfx hub and sample pages never mount it), so no room is held.
  const dock = opensWithDock(pathname.replace(/\/+$/, ""))
    ? "var(--site-dock-live, 72px)"
    : "var(--site-dock-live, 0px)";
  return (
    <TooltipProvider delayDuration={200}>
      <div style={{ "--site-dock": dock, "--site-chrome": "5rem" } as CSSProperties} className="contents">
      {/* The flat ground, under the moving one: what a browser without WebGL
          (or with the background turned off) sees between the panels. */}
      <div aria-hidden="true" className="fixed inset-0 -z-20 bg-(--ambient-ground)" />
      <AmbientBackground />
      <SiteHeader tools={<><LanguageButton /><ThemeButton /></>} />
      <SitePanelBarContext.Provider value={crumbs}>
        <div className="md:p-2 md:pb-[calc(var(--site-dock)+0.5rem)]">{children}</div>
      </SitePanelBarContext.Provider>
      </div>
    </TooltipProvider>
  );
}

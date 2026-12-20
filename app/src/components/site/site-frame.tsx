/**
 * A page of the public site, drawn as the app draws a page: a floating panel
 * on the moving ground, with the app's slim bar along its top (back and
 * forward, then where you are as `Mirli / Sound effects / Video game`).
 *
 * The ground,  the ambient field around these panels are the
 * site's layout (site/src/components/app-frame.tsx), which also wraps the
 * site's own pages in this panel. /sfx and /music render it themselves, since
 * their rail panel sits beside it, so it lives here with them in app/src.
 *
 * `--site-dock` is the height of the player docked along the bottom (set by
 * the frame: 72px on /sfx, /music and /voices, 0 elsewhere); panels stop 8px above it.
 *
 * From `md` up the panel is one screen tall, as the app's is: it stops above
 * the dock, the bar stays put along its top, and the page scrolls inside it.
 * The prerendered HTML is the same either way, and `#anchor` links scroll the
 * panel. Below `md` the document scrolls, under the site's own top nav. Every
 * site page uses this; `fit="content"` (the document scrolls, the bar sticks)
 * is kept for a page that has to run on past the fold.
 */

import { createContext, useContext, useEffect, useRef, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { ChevronLeftIcon, ChevronRightIcon } from "@/lib/icons";

import { Button } from "@/components/ui/button";
import { getLibrarySub, LIBRARY_TRAIL, libraryPath, librarySubName, librarySoundTitle, librarySoundKey, type LibrarySoundPageData } from "@/content/sfx/library";
import { getCategory } from "@/content/sfx/categories";
import { isPublished } from "@/content/sfx/types";
import { trackBySlug } from "@/content/music/tracks";
import { familyBySlug } from "@/content/music/families";
import { useMessages } from "@/i18n/context";
import type { Messages } from "@/i18n/en";
import { splitLocale } from "@/i18n/locales";

import { cn } from "@/lib/utils";

export interface Crumb {
  label: string;
  to: string;
}

const VOICE_PAGE_NAMES: Record<string, string> = {
  languages: "Languages",
  api: "API",
};

/** Where a /sfx, /music or /voices path sits, as the app's header names a page. */
function siteCrumbs(pathname: string, m: Messages, data?: LibrarySoundPageData): Crumb[] {
  const parts = pathname.replace(/^\/+|\/+$/g, "").split("/").filter(Boolean);
  const [root, slug, leaf] = parts;
  if (root === "sfx") {
    const trail: Crumb[] = [{ label: m.common.nav.sfx.label, to: "/sfx" }];
    if (slug === "library") {
      if (leaf === "licence") return [...LIBRARY_TRAIL, { label: "Licence", to: pathname }];
      const found = getLibrarySub(leaf, parts[3]);
      if (!found) return LIBRARY_TRAIL;
      const { category, sub } = found;
      const crumbs = [...LIBRARY_TRAIL, { label: librarySubName(sub), to: libraryPath(category.category, sub.slug) }];
      if (parts[4]) crumbs.push({
        label: data?.sound ? librarySoundTitle(librarySoundKey(data.sound)) : parts[4].replace(/-\d+$/, "").replaceAll("-", " "),
        to: pathname,
      });
      return crumbs;
    }
    const category = getCategory(slug);
    if (!category || !isPublished(category)) return trail;
    trail.push({ label: category.name, to: `/sfx/${category.slug}` });
    const sample = leaf ? category.content.samples.find((s) => s.slug === leaf) : undefined;
    if (sample) trail.push({ label: sample.title, to: `/sfx/${category.slug}/${sample.slug}` });
    return trail;
  }
  if (root === "music") {
    const trail: Crumb[] = [{ label: m.common.nav.music.label, to: "/music" }];
    // The library and genre pages are English-only, so their own names are too.
    if (slug === "library") return [...trail, { label: "Library", to: "/music/library" }];
    if (slug === "genre") {
      const family = familyBySlug(leaf);
      return family ? [...trail, { label: family.name, to: `/music/genre/${family.slug}` }] : trail;
    }
    const track = slug ? trackBySlug(slug) : undefined;
    if (track) trail.push({ label: track.title, to: `/music/${track.slug}` });
    return trail;
  }
  if (root === "voices") {
    // English-only pages, so English names. Kept in step with the routes
    // under app/src/routes/voices/.
    const trail: Crumb[] = [{ label: "Voices", to: "/voices" }];
    const name = slug ? VOICE_PAGE_NAMES[slug] : undefined;
    if (name) trail.push({ label: name, to: `/voices/${slug}` });
    return trail;
  }
  return [];
}

/** The app's header bar, for a site panel. `trail` names the page for paths
 *  outside /sfx and /music, whose names this side of the build cannot see. */
export function SitePanelBar({ trail: given, data }: { trail?: Crumb[]; data?: LibrarySoundPageData }) {
  const pathname = splitLocale(useLocation().pathname).path;
  const m = useMessages();
  const trail = given ?? siteCrumbs(pathname, m, data);
  return (
    <div className="border-border mx-auto flex h-10 w-full shrink-0 items-center gap-1 border-b px-3">
      <div className="hidden items-center sm:flex">
        <Button variant="ghost" size="icon-sm" aria-label={m.common.panel.back} onClick={() => window.history.back()}>
          <ChevronLeftIcon className="rtl:-scale-x-100" />
        </Button>
        <Button variant="ghost" size="icon-sm" aria-label={m.common.panel.forward} onClick={() => window.history.forward()}>
          <ChevronRightIcon className="rtl:-scale-x-100" />
        </Button>
      </div>
      <nav aria-label={m.common.panel.breadcrumb} className="min-w-0 flex-1 px-1">
        <ol className="flex min-w-0 items-center gap-1.5 text-sm">
          <li className="text-muted-foreground shrink-0">
            {trail.length === 0 ? (
              <span aria-current="page" className="text-foreground font-medium">
                Mirli
              </span>
            ) : (
              <Link to="/" className="hover:text-foreground focus-visible:ring-ring/50 rounded-sm outline-none focus-visible:ring-3">
                Mirli
              </Link>
            )}
          </li>
          {trail.map((c, i) => {
            const last = i === trail.length - 1;
            return (
              <li key={c.to} className={cn("flex min-w-0 items-center gap-1.5", !last && "shrink-0 max-sm:hidden")}>
                <span aria-hidden="true" className="text-muted-foreground">
                  /
                </span>
                {last ? (
                  <span aria-current="page" className="truncate font-medium">
                    {c.label}
                  </span>
                ) : (
                  <Link
                    to={c.to}
                    className="text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 truncate rounded-sm outline-none focus-visible:ring-3"
                  >
                    {c.label}
                  </Link>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    </div>
  );
}

export const SitePanelBarContext = createContext<ReactNode>(null);

export function SitePanelSurface({ as: Tag = "div", className, children }: {
  as?: "header" | "div";
  className?: string;
  children: ReactNode;
}) {
  return (
    <Tag className={cn("bg-background text-foreground min-w-0 md:rounded-xl md:ring-1 md:ring-border", className)}>
      {children}
    </Tag>
  );
}

/**
 * A page panel: the app's `SidebarInset` look (solid fill, rounded, a hairline
 * ring) from `md` up, edge to edge below it, with the bar along its top.
 *
 * `fit="viewport"` (the default) makes it one screen tall from `md` up, with
 * the page scrolling inside it; `fit="content"` lets it run on past the fold
 * and scrolls the document, with the bar sticking to the top.
 */
export function SitePanel({
  children,
  className,
  fit = "viewport",
}: {
  children: ReactNode;
  className?: string;
  fit?: "viewport" | "content";
}) {
  const bar = useContext(SitePanelBarContext);
  const scroller = useRef<HTMLDivElement>(null);
  const { pathname, hash } = useLocation();
  // A new page starts at its top (or at its anchor), as a document would; the
  // browser only does that for the window, not for a panel that scrolls.
  useEffect(() => {
    const el = scroller.current;
    if (!el || fit !== "viewport") return;
    const target = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
    if (target) target.scrollIntoView();
    else el.scrollTop = 0;
  }, [pathname, hash, fit]);

  return (
    <SitePanelSurface
      className={cn(
        fit === "content"
          ? "md:min-h-[calc(100svh-var(--site-chrome,4.5rem)-var(--site-dock,0px))]"
          : "md:flex md:h-[calc(100svh-var(--site-chrome,4.5rem)-var(--site-dock,0px))] md:flex-col md:overflow-hidden",
        className,
      )}
    >
      {bar}
      {fit === "content" ? children : (
        <div
          ref={scroller}
          className={cn(
            "min-w-0 md:relative md:min-h-0 md:flex-1 md:overflow-y-auto md:overscroll-contain md:[--stage-top:0px]",
            bar
              ? "md:[--stage-h:calc(100svh-var(--site-chrome,4.5rem)-var(--site-dock,0px)-2.5rem)]"
              : "md:[--stage-h:calc(100svh-var(--site-chrome,4.5rem)-var(--site-dock,0px))]",
          )}
        >
          {children}
        </div>
      )}
    </SitePanelSurface>
  );
}

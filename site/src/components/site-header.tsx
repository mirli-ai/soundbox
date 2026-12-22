/** Public site navigation. The mobile sheet keeps every destination in prerendered HTML. */
import { SitePanelSurface } from "@/components/site/site-frame";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  AudioLinesIcon,
  BookHeadphonesIcon,
  BookOpenIcon,
  BotIcon,
  BoxesIcon,
  ChevronDownIcon,
  DownloadIcon,
  MenuIcon,
  MicVocalIcon,
  MusicIcon,
  PlugIcon,
  StarIcon,
  XIcon,
  type LucideIcon,
} from "@/lib/icons";

import { BrandMark, Wordmark } from "@/components/brand-mark";
import { useMessages } from "@/i18n/context";
import type { Messages } from "@/i18n/en";
import { LanguageLinks } from "@/i18n/language-links";
import { splitLocale } from "@/i18n/locales";
import { cloudWaitlistHref, REPO_URL, webAppHref } from "@/lib/marketing-links";
import { cn } from "@/lib/utils";

export interface NavItem {
  to: string;
  label: string;
  blurb: string;
  icon: LucideIcon;
}

interface NavGroup {
  /** Stable across languages: the panel's id and the open-group key. */
  id: string;
  label: string;
  items: NavItem[];
}

/** The nav, in the page's language. */
function navGroups(m: Messages): NavGroup[] {
  const nav = m.common.nav;
  return [
    {
      id: "explore",
      label: nav.explore,
      items: [
        { to: "/music", label: nav.music.label, blurb: nav.music.blurb, icon: MusicIcon },
        { to: "/sfx", label: nav.sfx.label, blurb: nav.sfx.blurb, icon: AudioLinesIcon },
        { to: "/stem-splitter", label: "Stem splitter", blurb: "Separate a stereo track in your browser", icon: AudioLinesIcon },
        { to: "/voices", label: nav.voices.label, blurb: nav.voices.blurb, icon: MicVocalIcon },
        { to: "/audiobooks", label: nav.audiobooks.label, blurb: nav.audiobooks.blurb, icon: BookHeadphonesIcon }, // [audiobooks:site]
      ],
    },
    {
      id: "developers",
      label: nav.developers,
      items: [
        { to: "/developers", label: nav.forAgents.label, blurb: nav.forAgents.blurb, icon: BotIcon },
        { to: "/models", label: nav.models.label, blurb: nav.models.blurb, icon: BoxesIcon },
        { to: "/mcp", label: nav.mcp.label, blurb: nav.mcp.blurb, icon: PlugIcon },
        { to: "/docs", label: nav.docs.label, blurb: nav.docs.blurb, icon: BookOpenIcon },
      ],
    },
  ];
}

function navLinks(m: Messages) {
  return [
    { to: "/studio", label: m.common.nav.studio },
    { to: "/blog", label: m.common.nav.blog },
    { to: webAppHref("/create"), label: m.common.nav.create, external: true },
  ];
}

/** True when the current path is `to` or a page under it. */
function isUnder(path: string, to: string): boolean {
  const clean = path.replace(/\/+$/, "") || "/";
  return clean === to || clean.startsWith(`${to}/`);
}

/** One page in a panel or the sheet: icon, name, and the line on what it is. */
function ItemLink({ item, onPick }: { item: NavItem; onPick?: () => void }) {
  const Icon = item.icon;
  return (
    <Link
      to={item.to}
      onClick={onPick}
      className="group/item hover:bg-accent focus-visible:ring-ring/50 flex gap-3 rounded-sm p-3 outline-none transition-colors focus-visible:ring-3"
    >
      <span className="border-border bg-background group-hover/item:border-border-strong flex size-9 shrink-0 items-center justify-center rounded-sm border transition-colors">
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold">{item.label}</span>
        <span className="text-muted-foreground mt-0.5 block text-xs leading-snug">
          {item.blurb}
        </span>
      </span>
    </Link>
  );
}

function GroupMenu({ group, active }: { group: NavGroup; active: boolean }) {
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className={cn("group gap-1 px-3", !active && "text-muted-foreground")}>
          {group.label}
          <ChevronDownIcon className="size-3.5 transition-transform group-aria-expanded:rotate-180" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" sideOffset={10} className="w-80 rounded-xl p-1.5">
        {group.items.map(({ to, label, blurb, icon: Icon }) => (
          <DropdownMenuItem key={to} asChild className="rounded-lg p-2.5">
            <Link to={to} className="flex items-center gap-3">
              <Icon className="size-4 shrink-0" />
              <span>
                <span className="block font-medium">{label}</span>
                <span className="text-muted-foreground mt-0.5 block text-xs leading-snug">{blurb}</span>
              </span>
            </Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function SiteHeader({ tools }: { tools?: React.ReactNode }) {
  const { pathname: fullPath } = useLocation();
  const pathname = splitLocale(fullPath).path;
  const m = useMessages();
  const nav = m.common.nav;
  const GROUPS = navGroups(m);
  const LINKS = navLinks(m);
  const [sheet, setSheet] = useState(false);
  useEffect(() => setSheet(false), [fullPath]);
  useEffect(() => {
    if (!sheet) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSheet(false);
    };
    const desktop = window.matchMedia("(min-width: 80rem)");
    const resize = () => { if (desktop.matches) setSheet(false); };
    window.addEventListener("keydown", close);
    desktop.addEventListener("change", resize);
    return () => {
      window.removeEventListener("keydown", close);
      desktop.removeEventListener("change", resize);
    };
  }, [sheet]);
  // The sheet covers the page, so the page should not scroll under it.
  useEffect(() => {
    document.documentElement.style.overflow = sheet ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [sheet]);

  return (
    <>
      <SitePanelSurface as="header" className="border-border sticky top-0 z-50 border-b md:mx-2 md:mt-2 md:border-0">
        <div className="mx-auto flex h-14 w-full max-w-screen-2xl items-center justify-between gap-2 px-2 sm:gap-4 sm:px-4">
          <Link
            to="/"
            className="focus-visible:ring-ring/50 flex items-center gap-2 rounded outline-none focus-visible:ring-3"
          >
            <span className="bg-foreground text-background flex size-8 items-center justify-center rounded-sm">
              <BrandMark inset={0.04} className="size-6" />
            </span>
            <Wordmark className="text-xl leading-none font-extrabold sm:text-2xl" />
          </Link>

          <nav aria-label={nav.primary} className="me-auto hidden items-center gap-0.5 md:flex">
            <div className="hidden items-center gap-0.5 xl:contents">
              {GROUPS.map(group => (
                <GroupMenu key={group.id} group={group} active={group.items.some(item => isUnder(pathname, item.to))} />
              ))}
              {LINKS.filter(link => !link.external).map(link => (
                <Button key={link.to} variant="ghost" asChild className={cn("px-3", !isUnder(pathname, link.to) && "text-muted-foreground")}>
                  <Link to={link.to}>{link.label}</Link>
                </Button>
              ))}
            </div>
            <Button asChild variant="ghost" className="text-muted-foreground px-3">
              <a href={webAppHref("/create")}>{nav.create}</a>
            </Button>
            <Button asChild variant="ghost" className="text-muted-foreground px-3">
              <a href={cloudWaitlistHref("nav")}>{nav.cloud}</a>
            </Button>
          </nav>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" className="gap-1.5 px-1.5 sm:px-3">
              <a href={REPO_URL} target="_blank" rel="noopener noreferrer" aria-label={m.download.star} title={m.download.star}>
                <StarIcon className="fill-signal text-signal" aria-hidden="true" />
                <span className="lg:hidden">GitHub</span>
                <span className="hidden lg:inline">{m.download.star}</span>
              </a>
            </Button>
            <Button asChild className="max-sm:px-2.5">
              <Link to="/download" aria-label={nav.download}>
                <DownloadIcon className="min-[360px]:hidden" aria-hidden="true" />
                <span className="hidden min-[360px]:inline">{nav.download}</span>
              </Link>
            </Button>
            <div className="hidden items-center xl:flex">{tools}</div>
            <Button size="icon" variant="ghost" className="xl:hidden"
              aria-expanded={sheet} aria-controls="nav-sheet" aria-label={sheet ? nav.closeMenu : nav.openMenu}
              onClick={() => setSheet(!sheet)}>
              {sheet ? <XIcon /> : <MenuIcon />}
            </Button>
          </div>
        </div>
      </SitePanelSurface>

      {/* The phone menu: the same groups, stacked, over the page. Outside the header. */}
      <div
        id="nav-sheet"
        hidden={!sheet}
        className="bg-background fixed inset-x-0 top-14 bottom-0 z-40 md:top-16 overflow-y-auto px-4 pt-4 pb-10 xl:hidden"
      >
        <nav aria-label={nav.primary} className="flex flex-col gap-6">
          {GROUPS.map((group) => (
            <div key={group.id}>
              <p className="label-caps text-muted-foreground px-3">
                {group.label}
              </p>
              <div className="mt-1">
                {group.items.map((item) => (
                  <ItemLink
                    key={item.to}
                    item={item}
                    onPick={() => setSheet(false)}
                  />
                ))}
              </div>
            </div>
          ))}
          <div className="border-border flex flex-col border-t pt-4">
            {LINKS.map((link) =>
              "external" in link ? (
                <a
                  key={link.to}
                  href={link.to}
                  className="hover:bg-accent rounded-lg px-3 py-2 text-base font-medium"
                >
                  {link.label}
                </a>
              ) : (
                <Link
                  key={link.to}
                  to={link.to}
                  onClick={() => setSheet(false)}
                  className="hover:bg-accent rounded-lg px-3 py-2 text-base font-medium"
                >
                  {link.label}
                </Link>
              ),
            )}
            <a
              href={cloudWaitlistHref("nav")}
              className="hover:bg-accent flex items-center gap-3 rounded-lg px-3 py-2 text-base font-medium"
            >
              {nav.cloud}
              <span className="text-muted-foreground font-sans text-sm font-medium normal-case">
                {nav.waitlist}
              </span>
            </a>
          </div>
          <div className="border-border border-t pt-4">
            <p className="label-caps text-muted-foreground px-3">{m.common.language.label}</p>
            <LanguageLinks
              className="mt-2 grid grid-cols-2 gap-1"
              itemClassName="hover:bg-accent block px-3 py-2 text-sm"
              onPick={() => setSheet(false)}
            />
          </div>
        </nav>
      </div>
    </>
  );
}

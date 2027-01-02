/**
 * Slim top bar inside the content pane: sidebar trigger + current page title.
 * Navigation, device status and theme live in the sidebar now. In the desktop
 * app the same pieces live in the window's own title bar instead
 * (`window-title-bar.tsx`).
 */

import { Link, useLocation, useNavigate } from "react-router-dom";
import { ChevronLeftIcon, ChevronRightIcon } from "@/lib/icons";

import { Button } from "@/components/ui/button";

import { CommunityLinks } from "@/components/community-links";
import { HeaderSlot } from "@/components/header-slot";
import { QueueIndicator } from "@/components/queue-indicator";
import { SidebarButton } from "@/components/sidebar-peek";
import { YouButton } from "@/components/you-sheet";
import { useListenManifest } from "@/lib/listen-queries";
import { useSound, useTrainedVoices } from "@/lib/queries";
import { useVariationSet } from "@/lib/variation-sets";
import { BookCrumb } from "@/components/audiobook/shelf/book-crumb"; // [audiobooks:core]
import { cn } from "@/lib/utils";
import { useText } from "@/i18n/app";
import { libraryText } from "@/i18n/en/app/library";
import { sharedText } from "@/i18n/en/app/shared";
import { shellText, type PageKey } from "@/i18n/en/app/shell";

export const TITLES: Record<string, PageKey> = {
  "/dashboard": "home",
  "/agents": "agents",
  "/console": "console",
  "/chat": "generate",
  "/library": "library",
  "/library/sfx": "sfx",
  "/library/music": "music",
  "/library/speech": "textToSpeech",
  "/library/sets": "variationSets",
  "/library/batch": "batch",
  "/studio": "studio",
  "/tools": "tools",
  "/calls": "calls",
  "/calls/new": "newCharacter",
  "/voice/lab": "voiceLab",
  "/voice/convert": "convertVocals",
  "/voice/singing": "singingVoices",
  "/voice/new": "voiceCreation",
  "/voice/new/clone": "cloneVoice",
  "/voice/new/describe": "describeVoice",
  "/voice/new/builtin": "builtInVoice",
  "/projects": "projects",
  "/projects/mirli": "catalogue",
  "/stem-splitter": "stemSplitter",
  "/audiobooks": "audiobooks", // [audiobooks:core]
  "/listen": "listen", // [audiobooks:listen]
  "/listen/explore": "explore", // [audiobooks:listen]
  "/models": "models",
  "/activity": "activity",
  "/trash": "trash",
  "/settings": "settings",
};

/** `/sounds/:id` isn't a top-level page — it drills into the Library — so
 *  its crumb extends "Mirli / Library" instead of replacing it. */
function SoundCrumb({ id, similar }: { id: string; similar: boolean }) {
  const t = useText(shellText);
  const { similar: similarText } = useText(libraryText);
  const { data: sound } = useSound(id);
  return (
    <>
      <span aria-hidden="true">/</span>
      <Link to="/library" className="hover:text-foreground">
        {t.pages.library}
      </Link>
      <span aria-hidden="true">/</span>
      {similar ? (
        <>
          <Link to={`/sounds/${id}`} className="hover:text-foreground max-w-64 truncate">
            {sound?.name ?? "…"}
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-foreground truncate font-medium">{similarText.title}</span>
        </>
      ) : (
        <span className="text-foreground max-w-64 truncate font-medium">{sound?.name ?? "…"}</span>
      )}
    </>
  );
}

/** A book being listened to: Listen / its title. [audiobooks:listen] */
function ListenCrumb({ id }: { id: string }) {
  const t = useText(shellText);
  const { data } = useListenManifest(id);
  return (
    <>
      <span aria-hidden="true">/</span>
      <Link to="/listen" className="hover:text-foreground">
        {t.pages.listen}
      </Link>
      <span aria-hidden="true">/</span>
      <span className="text-foreground max-w-64 truncate font-medium">{data?.book.title ?? "…"}</span>
    </>
  );
}

/** An opened set: Library / Sets / its name. */
function VariationSetCrumb({ id }: { id: string }) {
  const t = useText(shellText);
  const { data: set } = useVariationSet(id);
  return (
    <>
      <span aria-hidden="true">/</span>
      <Link to="/library/sets" className="hover:text-foreground">
        {t.pages.variationSets}
      </Link>
      <span aria-hidden="true">/</span>
      <span className="text-foreground max-w-64 truncate font-medium">{set?.name ?? "…"}</span>
    </>
  );
}

/** Where you are: "Mirli / Library / Rain on tin". Shared by the page
 *  header (web) and the window title bar (desktop). */
export function Breadcrumb({ className, home }: { className?: string; home?: string }) {
  const t = useText(shellText);
  const { pathname, state } = useLocation();
  // A tool opened from the Tools grid keeps the way back in its crumb, as
  // Comfy's open app keeps "All apps" (routes/tools.tsx sets the state).
  // Calls has no sidebar entry, so it belongs to Tools however you got there.
  const inCalls = /^\/calls(\/|$)/.test(pathname);
  const fromTools = inCalls || (state as { fromTools?: boolean } | null)?.fromTools === true;
  // The header sits beside <Routes>, not inside the matched Route, so
  // useParams() can't see :id here — read it off the pathname directly.
  const [, soundId = null, similar] = /^\/sounds\/([^/]+)(\/similar)?/.exec(pathname) ?? [];
  // A story drills into the Studio the way a sound drills into the Library,
  // and it names itself: the builder puts its own title in the slot beside
  // it, so the crumb stops at the shelf and doubles as the way back. Which
  // builder you are in is worth saying — it is the difference between the two
  // tools — and the crumb links to that half of the shelf.
  const builder = /^\/studio\/(script|music)\//.exec(pathname)?.[1] ?? null;
  const bookId = /^\/audiobooks\/([^/]+)$/.exec(pathname)?.[1] ?? null; // [audiobooks:core]
  const listenId = /^\/listen\/(?!explore$)([^/]+)$/.exec(pathname)?.[1] ?? null; // [audiobooks:listen]
  // A singing voice drills into Singing Voices the same way: the shelf, then
  // the voice's name.
  const setId = /^\/library\/sets\/([^/]+)$/.exec(pathname)?.[1] ?? null;
  const singingId = /^\/voice\/singing\/([^/]+)/.exec(pathname)?.[1] ?? null;

  return (
    <nav
      aria-label={t.header.breadcrumb}
      className={cn(
        "text-muted-foreground flex min-w-0 items-center gap-1.5 text-sm [&>a]:whitespace-nowrap",
        // On a phone the builder's own title and tools need the whole bar.
        builder !== null && "max-medium:hidden",
        className,
      )}
    >
      {home ? <a href={home} className="hover:text-foreground hover:underline" aria-label={t.header.website}>Mirli</a> : <span>Mirli</span>}
      {soundId ? (
        <SoundCrumb id={soundId} similar={Boolean(similar)} />
      ) : setId ? (
        <VariationSetCrumb id={setId} />
      ) : bookId ? ( // [audiobooks:core]
        <BookCrumb id={bookId} />
      ) : listenId ? ( // [audiobooks:listen]
        <ListenCrumb id={listenId} />
      ) : singingId !== null ? (
        <>
          <span aria-hidden="true">/</span>
          <Link to="/voice/singing" className="hover:text-foreground">
            {t.pages.singingVoices}
          </Link>
          <span aria-hidden="true">/</span>
          <SingingVoiceCrumb id={singingId} />
        </>
      ) : builder !== null ? (
        <>
          <span aria-hidden="true">/</span>
          <Link to={`/studio?builder=${builder}`} className="hover:text-foreground">
            {builder === "script" ? t.pages.scriptBuilder : t.pages.musicBuilder}
          </Link>
          <span aria-hidden="true">/</span>
        </>
      ) : (
        <>
          <span aria-hidden="true">/</span>
          {fromTools && pathname !== "/tools" && (
            <>
              <Link to="/tools" className="hover:text-foreground">
                {t.pages.tools}
              </Link>
              <span aria-hidden="true">/</span>
            </>
          )}
          <span className="text-foreground truncate font-medium">
            {TITLES[pathname] ? t.pages[TITLES[pathname]] : inCalls ? t.pages.calls : "Mirli"}
          </span>
        </>
      )}
    </nav>
  );
}

/** A singing voice's name, for the crumb. */
function SingingVoiceCrumb({ id }: { id: string }) {
  const voices = useTrainedVoices();
  const name = voices.data?.find((v) => v.id === id)?.name;
  return <span className="text-foreground truncate font-medium">{name ?? "…"}</span>;
}

/** The page panel's first row, in a browser. The desktop app draws
 *  `WindowTitleBar` across the window instead and leaves this out. */
export function AppHeader({ actions, showBreadcrumb = true }: { actions?: React.ReactNode; showBreadcrumb?: boolean } = {}) {
  return (
    // The first row of the page panel, not a bar across the window: the
    // sidebar keeps the logo, and each panel carries its own controls.
    <header
      // No fill: it sits on the page's ground like the panels do. Without a
      // fill it can't stay pinned over content that scrolls beneath it, so it
      // scrolls away with the page instead (in the Studio nothing scrolls, so
      // it stays put). On a phone the tab bar is the always-there navigation.
      className="relative z-30 flex h-12 shrink-0 items-center gap-2 px-3"
    >
      <div className="-ml-1 flex items-center">
        {/* On a tablet the rail carries this button; phones and desktops keep it here. */}
        <span className={actions ? "contents" : "contents medium:max-expanded:hidden"}>
          <SidebarButton />
        </span>
        <HistoryButtons />
      </div>
      {showBreadcrumb && <Breadcrumb />}

      {/* Whatever the open page wants in this bar: a title, the tools that act
          on it. Empty on most pages, which costs nothing. */}
      <HeaderSlot />

      {/* Renders nothing at all while the queue is empty. Here rather than
          beside a composer because a job outlives the page it was submitted
          from — see `queue-indicator.tsx`. */}
      <QueueIndicator />

      {/* A star on GitHub, as on mirli.app's bar. */}
      <CommunityLinks />

      {/* Phones: the way to Projects, Models, Agents, Activity and Settings. */}
      {actions ?? <YouButton />}
    </header>
  );
}

/**
 * Back and forward, between the sidebar toggle and the breadcrumb, the way a
 * browser or a music app puts them. The desktop app has no browser chrome, so
 * without these the only way back from a sound or a story is the crumb.
 *
 * Whether there is somewhere to go comes from the Navigation API where the
 * webview has it (WebView2 and WebKitGTK do), and from React Router's own
 * history index otherwise. Re-read on every location change.
 */
export function HistoryButtons() {
  const t = useText(shellText);
  const shared = useText(sharedText);
  const navigate = useNavigate();
  useLocation();
  const nav = (window as unknown as { navigation?: { canGoBack: boolean; canGoForward: boolean } })
    .navigation;
  const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
  const canBack = nav ? nav.canGoBack && idx > 0 : idx > 0;
  const canForward = nav ? nav.canGoForward : true;
  return (
    <div className="flex items-center">
      <Button variant="ghost" size="icon-sm" aria-label={shared.back} disabled={!canBack} onClick={() => navigate(-1)}>
        <ChevronLeftIcon />
      </Button>
      <Button variant="ghost" size="icon-sm" aria-label={t.header.forward} disabled={!canForward} onClick={() => navigate(1)}>
        <ChevronRightIcon />
      </Button>
    </div>
  );
}

/** Browser-only creation and library pages. */
import { lazy, useEffect, StrictMode, Suspense, type CSSProperties } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { HashRouter, Link, Navigate, Route, Routes, useLocation } from "react-router-dom";

import { AmbientBackground } from "@/components/ambient-background";
import { CreatePanel, KINDS } from "@/components/create-panel";
import { AppSidebar } from "@/components/app-sidebar";
import { AppHeader, Breadcrumb } from "@/components/app-header";
import { DetailDock } from "@/components/detail-dock";
import { LibrarySource } from "@/components/library-source";
import { WebLibrary } from "./web-library";
import { libraryRoutes } from "@/library-routes";
import { usePrefillStore } from "@/lib/generate-store";
import { useCan } from "@/lib/queries";
import { cloudWaitlistHref } from "@/lib/marketing-links";
import { ModelReview } from "./model-review";
import { AnalyticsNotice, PrivacyMenu } from "./privacy";
import { count, rememberExample } from "./telemetry";
import { hasWebGpu, WEBGPU_SPECS, KOKORO } from "./webgpu-models";
import { HeaderSlotProvider } from "@/components/header-slot";
import { NowPlayingBar } from "@/components/now-playing-bar";
import { PLAYER_DOCK_HEIGHT_PX } from "@/components/player-dock";
import { Button } from "@/components/ui/button";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { CloudIcon, DownloadIcon } from "@/lib/icons";
import { usePlayerStore } from "@/lib/player-store";


import "./mini.css";

const siteHome = import.meta.env.VITE_SITE_URL ||
  (location.hostname === "localhost" && location.port === "5174" ? "http://localhost:5173/" : "https://mirli.app/");

const Splitter = lazy(() => import("./splitter"));
const Catalogue = lazy(() => import("./catalogue"));
const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 10_000, refetchOnWindowFocus: false, retry: 1 } },
});

// Public example text travels in the URL fragment, never in a server request.
// Consume it once so reloading won't overwrite the user's edited prompt.
const [path, query] = location.hash.slice(1).split("?");
const params = new URLSearchParams(query);
count("web_open", params.has("prompt") ? "example" : "direct");
void hasWebGpu().then(gpu => count("capability", gpu ? "webgpu" : "cpu"));
document.addEventListener("click", e => {
  const a = e.target instanceof Element && e.target.closest("a");
  if (!(a instanceof HTMLAnchorElement) || !a.href) return;
  const url = new URL(a.href);
  if (url.host === "cloud.mirli.app") count("outbound", "cloud");
  else if (url.host === "mirli.app" && !url.hash) {
    count("outbound", url.pathname.startsWith("/download") ? "desktop" : url.pathname.startsWith("/models") ? "models" : "website");
  }
}, true);
const categoryFor: Record<string, string> = {
  "/library/music": "music", "/library/speech": "voice", "/library/sfx": "sfx",
};
const preset = WEBGPU_SPECS.find(s => s.model.category === categoryFor[path] &&
  (s.model.task !== "tts" || s.id === KOKORO.id));
if (preset && params.has("prompt")) {
  const voice = params.get("voice");
  rememberExample(params.get("prompt")!);
  usePrefillStore.getState().setPrefill({
    voice_id: voice && preset.model.voice_ids.includes(voice) ? voice : null,
    model: preset.id, prompt: params.get("prompt")!, lyrics: params.get("lyrics") ?? "",
    duration_s: preset.model.defaults.duration_s, negative_prompt: "", track_name: "",
    seed: null, steps: preset.model.defaults.steps ?? null, cfg: null, tags: [],
  });
  history.replaceState(history.state, "", "#" + path);
}

function WebActions() {
  return <>
    <Button asChild variant="ghost" size="sm">
      <a href={cloudWaitlistHref("web")} target="_blank" rel="noopener noreferrer" aria-label="Join the Mirli Cloud waitlist">
        <CloudIcon /><span className="hidden sm:inline">Cloud waitlist</span>
      </a>
    </Button>
    <Button asChild size="sm">
      <a href="https://mirli.app/download/" target="_blank" rel="noopener noreferrer" aria-label="Download Mirli Desktop">
        <DownloadIcon /><span className="hidden sm:inline">Get desktop</span>
      </a>
    </Button>
  </>;
}

function Shell() {
  const can = useCan();
  const { pathname } = useLocation();
  useEffect(() => {
    count("page", categoryFor[pathname] ?? (pathname.startsWith("/sounds/") ? "sound" : pathname.split("/")[1]));
  }, [pathname]);
  const nowPlaying = usePlayerStore((s) => s.sound !== null);
  if (!can.browser_only) return null;
  return (
    <SidebarProvider
      defaultOpen={false}
      className="pt-(--top-h) pl-(--rail-w,0px) pb-(--dock-h) has-data-[variant=inset]:bg-transparent"
      style={
        {
          "--dock-h": nowPlaying ? `${PLAYER_DOCK_HEIGHT_PX}px` : "0px",
          "--top-h": "0px",
          "--panel-h": `calc(100svh - 1rem - ${nowPlaying ? PLAYER_DOCK_HEIGHT_PX : 0}px)`,
        } as CSSProperties
      }
    >
      <HeaderSlotProvider>
        <AmbientBackground />
        <AppSidebar siteHome={siteHome} privacy={<PrivacyMenu />} />
        <CreatePanel />
        <SidebarInset className="bg-background text-foreground min-w-0 expanded:h-(--panel-h) expanded:overflow-y-auto">
          <AppHeader showBreadcrumb={false} actions={<WebActions />} />
          <main className={`w-full flex-1 px-6 pt-2 pb-6 [&_p]:max-w-prose ${pathname === "/stem-splitter" ? "flex flex-col" : ""}`}>
            <Breadcrumb home={siteHome} className="mb-4" />
            {categoryFor[pathname] && (
              <nav aria-label="Create" className="mb-4 flex gap-4 text-sm expanded:hidden">
                {KINDS.map(k => <Link key={k.to} to={k.to} aria-current={pathname === k.to ? "page" : undefined}
                  className="aria-[current=page]:underline">{k.label}</Link>)}
              </nav>
            )}
            <Suspense fallback={null}>
              <LibrarySource.Provider value={WebLibrary}>
              <Routes>
                {libraryRoutes}
                <Route path="/stem-splitter" element={<Splitter />} />
                <Route path="/projects/mirli" element={<div className="grid gap-5">
                  <h1 className="font-display text-3xl uppercase">Mirli</h1>
                  <Catalogue />
                </div>} />
                <Route path="*" element={<Navigate to="/create" replace />} />
              </Routes>
              </LibrarySource.Provider>
            </Suspense>
            {pathname === "/library/sfx" && (
              <p className="text-muted-foreground mt-4 text-xs">Stable Audio Open Small · Powered by Stability AI · <a className="underline" href={import.meta.env.BASE_URL + "stability-license.txt"}>Community license</a></p>
            )}
          </main>
          <NowPlayingBar />
        </SidebarInset>
        <DetailDock />
      </HeaderSlotProvider>
    </SidebarProvider>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
        <TooltipProvider>
          <HashRouter>
            <Shell />
            <ModelReview />
            <AnalyticsNotice />
          </HashRouter>
          <Toaster position="bottom-right" closeButton />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  </StrictMode>,
);

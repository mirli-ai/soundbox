/**
 * The router's `errorElement`: what a URL no route matches, or a page that
 * throws while rendering, shows instead of React Router's bare developer
 * screen.
 *
 * In production a miss rarely reaches this: every real page is prerendered,
 * and the host answers an unknown URL with `404.html` (plugins/not-found.ts).
 * It does reach it on a client-side navigation to a missing route, and in
 * `vite dev`, which serves the app shell for every path.
 *
 * It replaces the root route's element, so it draws its own frame and theme
 * rather than relying on `Layout`.
 */

import { Link, isRouteErrorResponse, useRouteError } from "react-router-dom";
import { ThemeProvider } from "next-themes";

import { Button } from "@/components/ui/button";
import { AppFrame } from "../components/app-frame";
import { SitePanel } from "@/components/site/site-frame";

const LINKS = [
  { to: "/", label: "Home" },
  { to: "/sfx", label: "Sound effects" },
  { to: "/music", label: "Music" },
  { to: "/docs", label: "Docs" },
  { to: "/developers", label: "Developers" },
];

export function RouteError() {
  const error = useRouteError();
  const missing = isRouteErrorResponse(error) && error.status === 404;

  if (!missing) console.error(error);

  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <AppFrame>
        <SitePanel trail={[]}>
          <div className="mx-auto w-full max-w-xl px-4 py-24">
            <p className="label-caps text-primary">{missing ? "404" : "Error"}</p>
            <h1 className="font-heading mt-3 text-3xl font-semibold tracking-tight">
              {missing ? "Page not found" : "This page failed to load"}
            </h1>
            <p className="text-muted-foreground mt-4 leading-relaxed">
              {missing
                ? "Nothing is published at this address. It may have moved, or the link may be mistyped."
                : "Something went wrong while drawing this page. Reloading usually fixes it; if it doesn't, the links below still work."}
            </p>
            <div className="mt-8 flex flex-wrap gap-2">
              {!missing && (
                <Button onClick={() => window.location.reload()}>Reload</Button>
              )}
              {LINKS.map((l) => (
                <Button key={l.to} variant="outline" asChild>
                  <Link to={l.to}>{l.label}</Link>
                </Button>
              ))}
            </div>
          </div>
        </SitePanel>
      </AppFrame>
    </ThemeProvider>
  );
}

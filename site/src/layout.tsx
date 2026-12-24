import { useEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { Analytics } from "@vercel/analytics/react";
import { Head } from "vite-react-ssg";

import { I18nProvider, useLocale } from "@/i18n/context";
import type { Messages } from "@/i18n/en";
import { localeInfo, type Locale } from "@/i18n/locales";

import { AppFrame, FramedPage } from "./components/app-frame";
import { installClickTracking } from "./lib/analytics";

/**
 * A new page opens at the top, unless the link says where: `/docs/install#gpu`
 * scrolls to that element. Back and forward are left to the browser, which
 * returns you to where you were. The router does none of this on its own, so
 * without it a link followed from halfway down a page lands halfway down the
 * next one. The first render is skipped so a reload keeps its position.
 */
function ScrollToTop() {
  const { pathname, hash } = useLocation();
  const type = useNavigationType();
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (type === "POP") return;
    if (hash) {
      let id = hash.slice(1);
      try {
        id = decodeURIComponent(id);
      } catch {
        // A malformed escape: use the raw text.
      }
      const target = document.getElementById(id);
      if (target) {
        target.scrollIntoView();
        return;
      }
    }
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname, hash, type]);

  return null;
}

// Wraps every site route so next-themes' dark/light class lands on <html> the
// same way it does in the app (WaveformPlayer reads CSS vars off it). Every
// page is drawn in the app's own frame (components/app-frame.tsx).
export function Layout() {
  // Named funnel events for Google Analytics; see lib/analytics.ts.
  useEffect(installClickTracking, []);
  const { tag, dir } = localeInfo(useLocale());
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      {/* The page's language on <html>, for screen readers, search engines and
          the browser's own translate prompt. index.html carries none, so this
          is the only one. */}
      <Head>
        <html lang={tag} dir={dir} />
      </Head>
      <ScrollToTop />
      <AppFrame>
        <FramedPage />
      </AppFrame>
      {/* Film grain over the whole page; see `film-grain` in the app's index.css. */}
      <div className="film-grain" aria-hidden="true" />
      <Analytics />
    </ThemeProvider>
  );
}

/**
 * A language's pages: the same layout, with that language's strings. Each
 * language's module in `src/locales/` renders this as its route `Component`
 * (see `LOCALE_LAYOUTS` in routes.tsx).
 */
export function LocaleLayout({ locale, messages }: { locale: Locale; messages: Messages }) {
  return (
    <I18nProvider locale={locale} messages={messages}>
      <Layout />
    </I18nProvider>
  );
}

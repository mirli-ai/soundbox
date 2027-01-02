/**
 * Links to the page you are on, in every language the site has.
 *
 * A page with no translation (the docs, a blog post) links each language to
 * that language's homepage instead, since there is no such page to go to.
 *
 * These are plain anchors, not router links: a change of language loads the
 * page fresh, so the new language's strings and `<html lang>` come with it.
 */

import type { MouseEvent } from "react";
import { useLocation } from "react-router-dom";

import { assetUrl, pagePath } from "@/lib/asset-url";
import { cn } from "@/lib/utils";

import { useLocale } from "./context";
import { DEFAULT_LOCALE, isTranslated, LOCALES, localePath, splitLocale, type Locale } from "./locales";

/** Where the current page lives in `target`, as a root-relative href. */
export function useLanguageHref(): (target: Locale) => string {
  const { pathname } = useLocation();
  const { path } = splitLocale(pathname);
  return (target) => {
    const to = isTranslated(path)
      ? localePath(path, target)
      : target === DEFAULT_LOCALE
        ? "/"
        : `/${target}/`;
    return assetUrl(pagePath(to));
  };
}

/**
 * Takes the page's search along to the other language. Read at the click: a
 * search box writes its text to the address without telling the router.
 */
export function keepSearch(event: MouseEvent<HTMLAnchorElement>) {
  const { path } = splitLocale(new URL(event.currentTarget.href).pathname.replace(assetUrl("/"), "/"));
  if (path !== "/") event.currentTarget.search = window.location.search;
}

export function LanguageLinks({
  className,
  itemClassName,
  onPick,
}: {
  className?: string;
  itemClassName?: string;
  onPick?: () => void;
}) {
  const current = useLocale();
  const hrefFor = useLanguageHref();
  return (
    <ul className={className}>
      {LOCALES.map((l) => {
        const active = l.code === current;
        return (
          <li key={l.code}>
            <a
              href={hrefFor(l.code)}
              hrefLang={l.tag}
              lang={l.tag}
              aria-current={active ? "true" : undefined}
              onClick={(event) => {
                keepSearch(event);
                onPick?.();
              }}
              className={cn(
                "hover:text-foreground focus-visible:ring-ring rounded focus-visible:ring-2 focus-visible:outline-none",
                active && "text-foreground font-medium",
                itemClassName,
              )}
            >
              {l.name}
            </a>
          </li>
        );
      })}
    </ul>
  );
}

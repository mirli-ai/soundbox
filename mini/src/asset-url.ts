/**
 * Mini's stand-in for app/src/lib/asset-url.ts.
 *
 * The site's art and clips (/voices/…, /sfx/…) live at the site's root. Mini
 * is served from mirli.app/mini/, so the app's version would prefix them with
 * /mini/ and miss. Here root paths stay root paths: on mirli.app they are the
 * site's own files, and Mini's dev server serves site/public (vite.config.ts).
 */

export const SITE_ORIGIN = "https://mirli.app";

export function assetUrl(path: string): string {
  return path;
}

export function siteUrl(path: string): string {
  return `${SITE_ORIGIN}${path}`;
}

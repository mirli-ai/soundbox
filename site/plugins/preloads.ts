/**
 * Which files a page asks for before anything else.
 *
 * vite-react-ssg preloads every image and font that a page's code mentions,
 * used or not. That was all of the voice portraits and every alphabet of every
 * font on every page: about eighty downloads ahead of the first picture. A
 * browser finds the files a page does use by itself, so only the two fonts
 * the top of every page is set in are worth asking for early.
 */
const EARLY_FONTS = /\/(inter-latin-opsz-normal|big-shoulders-display-latin-wght-normal)-[^/"]*\.woff2"/;

/** Built images and fonts carry a hash and live in `assets/`; React's own
 *  preloads for the pictures at the top of a page point at `public/`. */
const BUILT_PRELOAD = /<link rel="preload" as="(?:image|font)"[^>]*href="[^"]*\/assets\/[^"]*"[^>]*>/g;

/** Code that waits for someone to ask for it: the sound search index is 700 KB
 *  and is fetched when the search box gets focus. */
const LATE_CODE = /<link rel="modulepreload"[^>]*href="[^"]*\/assets\/library-search-[^"]*"[^>]*>/g;

export function trimPreloads(html: string): string {
  return html.replace(BUILT_PRELOAD, (link) => (EARLY_FONTS.test(link) ? link : "")).replace(LATE_CODE, "");
}

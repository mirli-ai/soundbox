import type { ComponentType } from "react";
import type { RouteRecord } from "vite-react-ssg";

import { Layout } from "./layout";
import { RouteError } from "./routes/route-error";
import { LANDER_PATHS } from "./landers/paths";
import { isTranslated, type Locale } from "@/i18n/locales";

/**
 * A page that loads its own code when someone opens it. Import a page this way
 * only, never at the top of this file: everything imported there is downloaded
 * by every visitor to every page. The same goes for the lists that
 * `getStaticPaths` reads, which only the build needs.
 */
function page(load: () => Promise<ComponentType>): NonNullable<RouteRecord["lazy"]> {
  return async () => ({ Component: await load() });
}

/** The sound categories that have a page. */
const publishedCategories = async () => {
  const [{ SFX_CATEGORIES }, { isPublished }] = await Promise.all([
    import("@/content/sfx/categories"),
    import("@/content/sfx/types"),
  ]);
  return SFX_CATEGORIES.filter(isPublished);
};

const pages: RouteRecord[] = [
  {
    // The front door. This used to redirect to /sfx because the landing
    // page only existed inside the app; it now lives here instead, and the
    // app has no marketing routes at all (see app/src/App.tsx).
    index: true,
    lazy: page(() => import("@/routes/welcome").then((m) => m.WelcomePage)),
    entry: "../app/src/routes/welcome.tsx",
  },
  {
    path: "sfx",
    lazy: page(() => import("@/routes/sfx/hub").then((m) => m.SfxHubPage)),
    entry: "../app/src/routes/sfx/hub.tsx",
  },
  {
    // The sound library on R2. Ranked above `sfx/:slug` by its static
    // segment; the hub and the subcategory pages come from the index
    // snapshot (scripts/sync-sfx-library.ts), the items load in the browser.
    path: "sfx/library",
    lazy: page(() => import("@/routes/sfx/library-hub").then((m) => m.SfxLibraryHubPage)),
    entry: "../app/src/routes/sfx/library-hub.tsx",
  },
  {
    path: "sfx/library/licence",
    lazy: page(() => import("@/routes/sfx/library-licence").then((m) => m.SfxLibraryLicencePage)),
    entry: "../app/src/routes/sfx/library-licence.tsx",
  },
  {
    path: "sfx/library/:category/:slug",
    lazy: page(() => import("@/routes/sfx/library-list").then((m) => m.SfxLibraryListPage)),
    entry: "../app/src/routes/sfx/library-list.tsx",
    getStaticPaths: async () => (await import("@/content/sfx/library")).libraryStaticPaths(),
  },
  {
    // One page per sound. The sound list is megabytes, so it is only ever
    // imported here and in the loader, both build-time only, which keeps
    // it out of every chunk the browser loads (content/sfx/library-sounds.ts).
    path: "sfx/library/:category/:slug/:sound",
    lazy: page(() => import("@/routes/sfx/library-sound").then((m) => m.SfxLibrarySoundPage)),
    entry: "../app/src/routes/sfx/library-sound.tsx",
    loader: async (args) => (await import("@/routes/sfx/library-sound")).librarySoundLoader(args),
    getStaticPaths: async () => (await import("@/content/sfx/library-sounds")).librarySoundStaticPaths(),
  },
  {
    path: "sfx/:slug",
    lazy: page(() => import("@/routes/sfx/category").then((m) => m.SfxCategoryPage)),
    entry: "../app/src/routes/sfx/category.tsx",
    // Only prerender categories that actually have content — an
    // unpublished slug still resolves client-side (SfxCategoryPage
    // redirects to /sfx), it just isn't a page the crawler is handed.
    getStaticPaths: async () => (await publishedCategories()).map((c) => `sfx/${c.slug}`),
  },
  {
    path: "sfx/:slug/:sample",
    lazy: page(() => import("@/routes/sfx/sample").then((m) => m.SfxSamplePage)),
    entry: "../app/src/routes/sfx/sample.tsx",
    getStaticPaths: async () =>
      (await publishedCategories()).flatMap((c) => c.content.samples.map((s) => `sfx/${c.slug}/${s.slug}`)),
  },
  {
    // The music landing page. The library, the genre families and the
    // track pages are routes of their own below.
    path: "music",
    lazy: page(() => import("@/routes/music/hub").then((m) => m.MusicHubPage)),
    entry: "../app/src/routes/music/hub.tsx",
  },
  {
    // Every piece of music on the site, with kind and model filters in
    // the query string. One prerendered page; filtered views are not.
    path: "music/library",
    lazy: page(() => import("@/routes/music/library").then((m) => m.MusicLibraryPage)),
    entry: "../app/src/routes/music/library.tsx",
  },
  {
    // One page per genre family with enough tracks to stand on its own
    // (see MIN_FAMILY_TRACKS); a thinner family is not prerendered.
    path: "music/genre/:slug",
    lazy: page(() => import("@/routes/music/genre").then((m) => m.MusicGenrePage)),
    entry: "../app/src/routes/music/genre.tsx",
    getStaticPaths: async () => {
      const [{ gameMusic }, { MUSIC_FAMILIES, MIN_FAMILY_TRACKS, familySize }] = await Promise.all([
        import("@/content/sfx/game-music"),
        import("@/content/music/families"),
      ]);
      const games = gameMusic().length;
      return MUSIC_FAMILIES.filter((f) => familySize(f, games) >= MIN_FAMILY_TRACKS).map(
        (f) => `music/genre/${f.slug}`,
      );
    },
  },
  {
    path: "music/:slug",
    lazy: page(() => import("@/routes/music/track").then((m) => m.MusicTrackPage)),
    entry: "../app/src/routes/music/track.tsx",
    // Every track is written up, so all of them are prerendered. An
    // unknown slug gets no file, which is a real 404 from the host.
    getStaticPaths: async () => (await import("@/content/music/tracks")).MUSIC_TRACKS.map((t) => `music/${t.slug}`),
  },
  {
    // The studio pitch, which used to be four sections of the landing
    // page. No children and no `getStaticPaths` — it is one page, and
    // everything it shows is rendered from the components themselves.
    //
    // Lives in `studio-marketing.tsx`, not `studio.tsx` — that filename
    // now belongs to the app's real in-app builder route (StudioPage,
    // mounted at /studio in App.tsx), which was built independently and
    // landed on `main` while this page was in flight on a branch. Same
    // name, two different components for two different build targets;
    // the marketing page took the rename since the app route is the one
    // other app code imports by that name.
    path: "studio",
    lazy: page(() => import("@/routes/studio-marketing").then((m) => m.StudioMarketingPage)),
    entry: "../app/src/routes/studio-marketing.tsx",
  },
  {
    // The voice landing page. The cast and use pages that used to sit under
    // it redirect to its sections (vercel.json).
    path: "voices",
    lazy: page(() => import("@/routes/voices/hub").then((m) => m.VoicesPage)),
    entry: "../app/src/routes/voices/hub.tsx",
  },
  {
    path: "voices/languages",
    lazy: page(() => import("@/routes/voices/languages").then((m) => m.VoicesLanguagesPage)),
    entry: "../app/src/routes/voices/languages.tsx",
  },
  {
    path: "voices/api",
    lazy: page(() => import("@/routes/voices/api").then((m) => m.VoicesApiPage)),
    entry: "../app/src/routes/voices/api.tsx",
  },
  {
    // The feature pages (src/features/): one thing Mirli does, with something
    // to play first. A static path outranks `sfx/:slug`.
    path: "voices/design",
    lazy: page(() => import("./features/voice-design").then((m) => m.VoiceDesignPage)),
    entry: "src/features/voice-design.tsx",
  },
  {
    path: "sfx/loops",
    lazy: page(() => import("./features/sound-loops").then((m) => m.SoundLoopsPage)),
    entry: "src/features/sound-loops.tsx",
  },
  {
    path: "music/mastering",
    lazy: page(() => import("./features/mastering").then((m) => m.MasteringPage)),
    entry: "src/features/mastering.tsx",
  },
  {
    path: "music/stems",
    lazy: page(() => import("./features/stem-mixer").then((m) => m.StemMixerPage)),
    entry: "src/features/stem-mixer.tsx",
  },
  {
    path: "games/export",
    lazy: page(() => import("./features/game-export").then((m) => m.GameExportPage)),
    entry: "src/features/game-export.tsx",
  },
  {
    // Marketing content about the five models Mirli runs locally.
    // Not to be confused with the app's own /models route (the
    // download/load-into-VRAM management screen) — see models-hub.tsx.
    path: "models",
    lazy: page(() => import("@/routes/models-hub").then((m) => m.ModelsHubPage)),
    entry: "../app/src/routes/models-hub.tsx",
  },
  {
    path: "models/:slug",
    lazy: page(() => import("@/routes/models-detail").then((m) => m.ModelsDetailPage)),
    entry: "../app/src/routes/models-detail.tsx",
    // All five models are fully written up, unlike the sfx taxonomy's
    // stub/backlog split — there's no reason to half-ship this.
    getStaticPaths: async () => (await import("@/content/models/models")).MODELS.map((m) => `models/${m.slug}`),
  },
  {
    // The marketing entry point for the MCP server. The reference lives at
    // /docs/mcp; this is the page that argues for connecting at all.
    // Static — nothing about it varies, so no getStaticPaths.
    path: "mcp",
    lazy: page(() => import("./routes/mcp").then((m) => m.McpPage)),
    entry: "src/routes/mcp.tsx",
  },
  {
    // The press kit: quotable copy, a fact sheet and direct downloads for
    // the films, screenshots and mark. Static, one page.
    path: "press",
    lazy: page(() => import("./routes/press").then((m) => m.PressPage)),
    entry: "src/routes/press.tsx",
  },
  {
    // Everything an AI agent needs on one page; its Markdown twin,
    // /developers/index.md, is written by plugins/crawlers.ts.
    path: "developers",
    lazy: page(() => import("./routes/developers").then((m) => m.DevelopersPage)),
    entry: "src/routes/developers.tsx",
  },
  {
    // Mirli for video makers: a reel of the launch films, then the three
    // layers of a soundtrack. Static, one page.
    path: "video",
    lazy: page(() => import("./routes/video").then((m) => m.VideoPage)),
    entry: "src/routes/video.tsx",
  },
  {
    path: "stem-splitter",
    lazy: page(() => import("./routes/stem-splitter").then((m) => m.StemSplitterPage)),
    entry: "src/routes/stem-splitter.tsx",
  },
  {
    path: "download",
    lazy: page(() => import("./routes/download").then((m) => m.DownloadPage)),
    entry: "src/routes/download.tsx",
  },
  // Search landing pages (see landers/content.ts). In the sitemap and
  // linked from each other and the home page footer, not from the nav.
  ...LANDER_PATHS.map((path) => ({
    path,
    lazy: page(() => import("./routes/lander").then((m) => m.landerComponent(path))),
    entry: "src/routes/lander.tsx",
  })),
  {
    path: "blog/:slug",
    lazy: page(() => import("./routes/blog-post").then((m) => m.BlogPostPage)),
    entry: "src/routes/blog-post.tsx",
    // Mandatory: `includeAllRoutes` is false, so a dynamic path with no
    // `getStaticPaths` emits no file — and a page that was never written
    // is a page Pagefind cannot index.
    getStaticPaths: async () => (await import("./blog/posts")).BLOG_POSTS.map((post) => `blog/${post.slug}`),
  },
  {
    path: "blog",
    lazy: page(() => import("./routes/blog-index").then((m) => m.BlogIndexPage)),
    entry: "src/routes/blog-index.tsx",
  },
  {
    // One page per file in `docs/`. Prerendered like everything else, so
    // each is a real HTML document a crawler and Pagefind can both read.
    path: "docs/:slug",
    lazy: page(() => import("./routes/doc").then((m) => m.DocPageRoute)),
    entry: "src/routes/doc.tsx",
    getStaticPaths: async () => (await import("./docs/pages")).DOC_PAGES.map((doc) => `docs/${doc.slug}`),
  },
  {
    // The way in: every page, grouped. The generated reference moved to
    // /docs/reference so this URL can be the front door.
    path: "docs",
    lazy: page(() => import("./routes/docs-index").then((m) => m.DocsIndexPage)),
    entry: "src/routes/docs-index.tsx",
  },
  {
    path: "docs/reference",
    lazy: page(() => import("./routes/docs").then((m) => m.DocsPage)),
    entry: "src/routes/docs.tsx",
  },
];

/**
 * Each language's layout, loaded only on that language's pages so a visitor
 * downloads one set of strings, not thirteen. Written out one per line, not
 * built from the code: vite-react-ssg reads the import paths out of the
 * function's source to preload the chunk.
 */
const LOCALE_LAYOUTS: Record<Exclude<Locale, "en">, NonNullable<RouteRecord["lazy"]>> = {
  es: () => import("./locales/es"),
  de: () => import("./locales/de"),
  "pt-br": () => import("./locales/pt-br"),
  "zh-cn": () => import("./locales/zh-cn"),
  fr: () => import("./locales/fr"),
  ar: () => import("./locales/ar"),
  ja: () => import("./locales/ja"),
  ko: () => import("./locales/ko"),
  tr: () => import("./locales/tr"),
  id: () => import("./locales/id"),
  vi: () => import("./locales/vi"),
  pl: () => import("./locales/pl"),
};

/** The pages that have a translation (see `TRANSLATED_PATHS`), copied so the
 *  English tree and each language's tree hold separate route objects. */
const translatedPages = (): RouteRecord[] =>
  pages
    .filter((p) => (p.index ? true : isTranslated(`/${p.path}`)))
    .map((p) => ({ ...p }) as RouteRecord);

export const routes: RouteRecord[] = [
  {
    path: "/",
    Component: Layout,
    entry: "src/layout.tsx",
    // A miss or a render error gets the site's own page, not React Router's
    // developer screen. See routes/route-error.tsx.
    errorElement: <RouteError />,
    children: pages,
  },
  // `/es/`, `/de/` and the rest: the same layout and pages, with the strings
  // provided by the language's own layout module.
  ...Object.entries(LOCALE_LAYOUTS).map(
    ([code, lazy]) =>
      ({
        path: `/${code}`,
        lazy,
        entry: "src/layout.tsx",
        errorElement: <RouteError />,
        children: translatedPages(),
      }) as RouteRecord,
  ),
];

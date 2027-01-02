import type { RouteRecord } from "vite-react-ssg";

import { Layout } from "./layout";
import { RouteError } from "./routes/route-error";
import { DocsPage } from "./routes/docs";
import { DocsIndexPage } from "./routes/docs-index";
import { DocPageRoute } from "./routes/doc";
import { BlogIndexPage } from "./routes/blog-index";
import { BlogPostPage } from "./routes/blog-post";
import { McpPage } from "./routes/mcp";
import { PressPage } from "./routes/press";
import { StemSplitterPage } from "./routes/stem-splitter";
import { DownloadPage } from "./routes/download";
import { VideoPage } from "./routes/video";
import { DevelopersPage } from "./routes/developers";
import { VoiceDesignPage } from "./features/voice-design";
import { GameExportPage } from "./features/game-export";
import { MasteringPage } from "./features/mastering";
import { StemMixerPage } from "./features/stem-mixer";
import { SoundLoopsPage } from "./features/sound-loops";
import { landerComponent, LANDER_PATHS } from "./routes/lander";
import { DOC_PAGES } from "./docs/pages";
import { BLOG_POSTS } from "./blog/posts";
import { SfxHubPage } from "@/routes/sfx/hub";
import { WelcomePage } from "@/routes/welcome";
import { MusicHubPage } from "@/routes/music/hub";
import { MusicTrackPage } from "@/routes/music/track";
import { MusicLibraryPage } from "@/routes/music/library";
import { MusicGenrePage } from "@/routes/music/genre";
import { MUSIC_FAMILIES, MIN_FAMILY_TRACKS, familySize } from "@/content/music/families";
import { gameMusic } from "@/content/sfx/game-music";
import { SfxCategoryPage } from "@/routes/sfx/category";
import { SfxSamplePage } from "@/routes/sfx/sample";
import { SfxLibraryHubPage } from "@/routes/sfx/library-hub";
import { SfxLibraryListPage } from "@/routes/sfx/library-list";
import { SfxLibraryLicencePage } from "@/routes/sfx/library-licence";
import { SfxLibrarySoundPage, librarySoundLoader } from "@/routes/sfx/library-sound";
import { libraryStaticPaths } from "@/content/sfx/library";
import { StudioMarketingPage } from "@/routes/studio-marketing";
import { VoicesPage } from "@/routes/voices/hub";
import { VoicesApiPage } from "@/routes/voices/api";
import { VoicesLanguagesPage } from "@/routes/voices/languages";
import { ModelsHubPage } from "@/routes/models-hub";
import { ModelsDetailPage } from "@/routes/models-detail";
import { SFX_CATEGORIES } from "@/content/sfx/categories";
import { isPublished } from "@/content/sfx/types";
import { MODELS } from "@/content/models/models";
import { MUSIC_TRACKS } from "@/content/music/tracks";
import { isTranslated, type Locale } from "@/i18n/locales";

const publishedCategories = SFX_CATEGORIES.filter(isPublished);
const publishedSlugs = publishedCategories.map((c) => c.slug);
const sampleStaticPaths = publishedCategories.flatMap((c) =>
  c.content.samples.map((s) => `sfx/${c.slug}/${s.slug}`),
);
const modelSlugs = MODELS.map((e) => e.slug);

const pages: RouteRecord[] = [
  {
    // The front door. This used to redirect to /sfx because the landing
    // page only existed inside the app; it now lives here instead, and the
    // app has no marketing routes at all (see app/src/App.tsx).
    index: true,
    Component: WelcomePage,
    entry: "../app/src/routes/welcome.tsx",
  },
  {
    path: "sfx",
    Component: SfxHubPage,
    entry: "../app/src/routes/sfx/hub.tsx",
  },
  {
    // The sound library on R2. Ranked above `sfx/:slug` by its static
    // segment; the hub and the subcategory pages come from the index
    // snapshot (scripts/sync-sfx-library.ts), the items load in the browser.
    path: "sfx/library",
    Component: SfxLibraryHubPage,
    entry: "../app/src/routes/sfx/library-hub.tsx",
  },
  {
    path: "sfx/library/licence",
    Component: SfxLibraryLicencePage,
    entry: "../app/src/routes/sfx/library-licence.tsx",
  },
  {
    path: "sfx/library/:category/:slug",
    Component: SfxLibraryListPage,
    entry: "../app/src/routes/sfx/library-list.tsx",
    getStaticPaths: libraryStaticPaths,
  },
  {
    // One page per sound. The sound list is megabytes, so it is only ever
    // imported here and in the loader, both build-time only, which keeps
    // it out of every chunk the browser loads (content/sfx/library-sounds.ts).
    path: "sfx/library/:category/:slug/:sound",
    Component: SfxLibrarySoundPage,
    entry: "../app/src/routes/sfx/library-sound.tsx",
    loader: librarySoundLoader,
    getStaticPaths: async () => (await import("@/content/sfx/library-sounds")).librarySoundStaticPaths(),
  },
  {
    path: "sfx/:slug",
    Component: SfxCategoryPage,
    entry: "../app/src/routes/sfx/category.tsx",
    // Only prerender categories that actually have content — an
    // unpublished slug still resolves client-side (SfxCategoryPage
    // redirects to /sfx), it just isn't a page the crawler is handed.
    getStaticPaths: () => publishedSlugs.map((slug) => `sfx/${slug}`),
  },
  {
    path: "sfx/:slug/:sample",
    Component: SfxSamplePage,
    entry: "../app/src/routes/sfx/sample.tsx",
    getStaticPaths: () => sampleStaticPaths,
  },
  {
    // The music landing page. The library, the genre families and the
    // track pages are routes of their own below.
    path: "music",
    Component: MusicHubPage,
    entry: "../app/src/routes/music/hub.tsx",
  },
  {
    // Every piece of music on the site, with kind and model filters in
    // the query string. One prerendered page; filtered views are not.
    path: "music/library",
    Component: MusicLibraryPage,
    entry: "../app/src/routes/music/library.tsx",
  },
  {
    // One page per genre family with enough tracks to stand on its own
    // (see MIN_FAMILY_TRACKS); a thinner family is not prerendered.
    path: "music/genre/:slug",
    Component: MusicGenrePage,
    entry: "../app/src/routes/music/genre.tsx",
    getStaticPaths: () => {
      const games = gameMusic().length;
      return MUSIC_FAMILIES.filter((f) => familySize(f, games) >= MIN_FAMILY_TRACKS).map(
        (f) => `music/genre/${f.slug}`,
      );
    },
  },
  {
    path: "music/:slug",
    Component: MusicTrackPage,
    entry: "../app/src/routes/music/track.tsx",
    // Every track is written up, so all of them are prerendered. An
    // unknown slug gets no file, which is a real 404 from the host.
    getStaticPaths: () => MUSIC_TRACKS.map((t) => `music/${t.slug}`),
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
    Component: StudioMarketingPage,
    entry: "../app/src/routes/studio-marketing.tsx",
  },
  {
    // The voice landing page. The cast and use pages that used to sit under
    // it redirect to its sections (vercel.json).
    path: "voices",
    Component: VoicesPage,
    entry: "../app/src/routes/voices/hub.tsx",
  },
  {
    path: "voices/languages",
    Component: VoicesLanguagesPage,
    entry: "../app/src/routes/voices/languages.tsx",
  },
  {
    path: "voices/api",
    Component: VoicesApiPage,
    entry: "../app/src/routes/voices/api.tsx",
  },
  {
    // The feature pages (src/features/): one thing Mirli does, with something
    // to play first. A static path outranks `sfx/:slug`.
    path: "voices/design",
    Component: VoiceDesignPage,
    entry: "src/features/voice-design.tsx",
  },
  {
    path: "sfx/loops",
    Component: SoundLoopsPage,
    entry: "src/features/sound-loops.tsx",
  },
  {
    path: "music/mastering",
    Component: MasteringPage,
    entry: "src/features/mastering.tsx",
  },
  {
    path: "music/stems",
    Component: StemMixerPage,
    entry: "src/features/stem-mixer.tsx",
  },
  {
    path: "games/export",
    Component: GameExportPage,
    entry: "src/features/game-export.tsx",
  },
  {
    // Marketing content about the five models Mirli runs locally.
    // Not to be confused with the app's own /models route (the
    // download/load-into-VRAM management screen) — see models-hub.tsx.
    path: "models",
    Component: ModelsHubPage,
    entry: "../app/src/routes/models-hub.tsx",
  },
  {
    path: "models/:slug",
    Component: ModelsDetailPage,
    entry: "../app/src/routes/models-detail.tsx",
    // All five models are fully written up, unlike the sfx taxonomy's
    // stub/backlog split — there's no reason to half-ship this.
    getStaticPaths: () => modelSlugs.map((slug) => `models/${slug}`),
  },
  {
    // The marketing entry point for the MCP server. The reference lives at
    // /docs/mcp; this is the page that argues for connecting at all.
    // Static — nothing about it varies, so no getStaticPaths.
    path: "mcp",
    Component: McpPage,
    entry: "src/routes/mcp.tsx",
  },
  {
    // The press kit: quotable copy, a fact sheet and direct downloads for
    // the films, screenshots and mark. Static, one page.
    path: "press",
    Component: PressPage,
    entry: "src/routes/press.tsx",
  },
  {
    // Everything an AI agent needs on one page; its Markdown twin,
    // /developers/index.md, is written by plugins/crawlers.ts.
    path: "developers",
    Component: DevelopersPage,
    entry: "src/routes/developers.tsx",
  },
  {
    // Mirli for video makers: a reel of the launch films, then the three
    // layers of a soundtrack. Static, one page.
    path: "video",
    Component: VideoPage,
    entry: "src/routes/video.tsx",
  },
  {
    path: "stem-splitter",
    Component: StemSplitterPage,
    entry: "src/routes/stem-splitter.tsx",
  },
  {
    path: "download",
    Component: DownloadPage,
    entry: "src/routes/download.tsx",
  },
  // Search landing pages (see landers/content.ts). In the sitemap and
  // linked from each other and the home page footer, not from the nav.
  ...LANDER_PATHS.map((path) => ({
    path,
    Component: landerComponent(path),
    entry: "src/routes/lander.tsx",
  })),
  {
    path: "blog/:slug",
    Component: BlogPostPage,
    entry: "src/routes/blog-post.tsx",
    // Mandatory: `includeAllRoutes` is false, so a dynamic path with no
    // `getStaticPaths` emits no file — and a page that was never written
    // is a page Pagefind cannot index.
    getStaticPaths: () => BLOG_POSTS.map((post) => `blog/${post.slug}`),
  },
  {
    path: "blog",
    Component: BlogIndexPage,
    entry: "src/routes/blog-index.tsx",
  },
  {
    // One page per file in `docs/`. Prerendered like everything else, so
    // each is a real HTML document a crawler and Pagefind can both read.
    path: "docs/:slug",
    Component: DocPageRoute,
    entry: "src/routes/doc.tsx",
    getStaticPaths: () => DOC_PAGES.map((page) => `docs/${page.slug}`),
  },
  {
    // The way in: every page, grouped. The generated reference moved to
    // /docs/reference so this URL can be the front door.
    path: "docs",
    Component: DocsIndexPage,
    entry: "src/routes/docs-index.tsx",
  },
  {
    path: "docs/reference",
    Component: DocsPage,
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
    .filter((page) => (page.index ? true : isTranslated(`/${page.path}`)))
    .map((page) => ({ ...page }) as RouteRecord);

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

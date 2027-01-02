import path from "node:path";
import { sfxSampleFacts } from "../site/plugins/sfx-sample-facts.ts";
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

/**
 * Mirli Mini: the app's creation pages, for the web. It renders the
 * app's own components (through "@", as site/ does) and swaps two modules:
 * - app/src/lib/api.ts, the client for a Mirli server, becomes src/api.ts,
 *   which runs generation and stores takes in the browser.
 * - app/src/lib/asset-url.ts becomes src/asset-url.ts, so the site's own art
 *   and clips keep their root paths under /mini/.
 */

const app = (p: string) => path.resolve(import.meta.dirname, "../app/src", p);
const mini = (p: string) => path.resolve(import.meta.dirname, "src", p);
const SWAPS: { from: string; to: string; source: RegExp }[] = [
  { from: app("lib/api.ts"), to: mini("api.ts"), source: /(^@\/lib\/api$|\/api(\.ts)?$)/ },
  { from: app("lib/asset-url.ts"), to: mini("asset-url.ts"), source: /asset-url(\.ts)?$/ },
];
const same = (a: string, b: string) => path.normalize(a).toLowerCase() === path.normalize(b).toLowerCase();

/** Every import of a swapped app module, by any path, gets Mini's, except from Mini's own. */
function swapModules(): Plugin {
  return {
    name: "mirli-mini:swap-modules",
    enforce: "pre",
    async resolveId(source, importer, options) {
      if (!importer) return null;
      const swap = SWAPS.find((s) => s.source.test(source));
      if (!swap || same(importer.split("?")[0], swap.to)) return null;
      const resolved = await this.resolve(source, importer, { ...options, skipSelf: true });
      return resolved && same(resolved.id.split("?")[0], swap.from) ? swap.to : null;
    },
  };
}

/**
 * Dev only: the site's art and clips (/voices/…, /sfx/…) at the root paths
 * mirli.app serves them from, for any path Mini's own public/ lacks. A build
 * copies nothing: on mirli.app the site already serves them.
 */
function sitePublic(): Plugin {
  const root = path.resolve(import.meta.dirname, "../site/public");
  return {
    name: "mirli-mini:site-public",
    apply: "serve",
    async configurePreviewServer(server) {
      const { default: sirv } = await import("sirv");
      server.middlewares.use(sirv(root, { dev: true, etag: true }));
    },
    async configureServer(server) {
      const { default: sirv } = await import("sirv");
      server.middlewares.use(sirv(root, { dev: true, etag: true }));
    },
  };
}

export default defineConfig(({ mode }) => ({
  // `--mode site` builds for mirli.app/mini/ (the root build:site script).
  server: { port: 5174, strictPort: true },
  base: mode === "site" ? "/mini/" : "/",
  plugins: [sfxSampleFacts(path.resolve(import.meta.dirname, "../site/public/sfx")), mode !== "test" && swapModules(), sitePublic(), react(), tailwindcss()],
  resolve: {
    alias: [
      // Keep the offline graph fixtures inside Vitest's module graph.
      ...(mode === "test" ? ["index", "browser-files", "stable-audio"].map(name => ({
        find: name === "index" ? "mirli.js/audio" : "mirli-test/" + name,
        replacement: fileURLToPath(new URL(name + ".js", import.meta.resolve("mirli.js/audio"))),
      })) : []),
      { find: "@", replacement: path.resolve(import.meta.dirname, "../app/src") }],
    dedupe: ["react", "react-dom", "@tanstack/react-query", "react-router-dom"],
  },
  // The package fetches its WGSL kernels and wasm as module-relative URLs.
  optimizeDeps: { exclude: ["mirli.js", "phonon-tts", "onnxruntime-web"] },
  test: { server: { deps: { inline: [/mirli\.js/] } } },
  worker: { format: "es" },
  build: { target: "es2023" },
}));

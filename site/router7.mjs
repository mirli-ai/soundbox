/**
 * Lets `vite-react-ssg` prerender with React Router 7.
 *
 * The prerenderer is written for React Router 6, which has no release with the
 * fixes for GHSA-x8j4-g9rr-8j87 and GHSA-7m2v-44vx-v55w. It needs two things
 * that 7 changed: the static router lived at `react-router-dom/server.js` and
 * is now part of the main entry, and `json()` is gone. Both are answered by
 * `router7-server.mjs`.
 *
 * Loaded with `node --import` by the `dev` and `build` scripts, before
 * vite-react-ssg runs. Only its own imports are redirected. Delete both files
 * and the `react-router-dom` override in the root package.json once
 * vite-react-ssg accepts React Router 7 as a peer.
 */

import { registerHooks } from "node:module";

const SERVER = new URL("./router7-server.mjs", import.meta.url).href;

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (
      (specifier === "react-router-dom" || specifier === "react-router-dom/server.js") &&
      context.parentURL?.includes("/node_modules/vite-react-ssg/")
    ) {
      return { url: SERVER, format: "module", shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

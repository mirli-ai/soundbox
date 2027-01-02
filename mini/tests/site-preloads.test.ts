import { expect, it } from "vitest";
import { trimPreloads } from "../../site/plugins/preloads";

it("keeps the early fonts, public pictures and the page's code, and drops the rest", () => {
  const keep = [
    '<link rel="preload" as="font" type="font/woff2" crossorigin href="/assets/inter-latin-opsz-normal-BIGLAmUE.woff2">',
    '<link rel="preload" as="image" href="/voices/cast/juno.webp">',
    '<link rel="modulepreload" crossorigin href="/assets/hub-DL-13t0q.js">',
    '<link rel="stylesheet" href="/assets/hub-DL-13t0q.css">',
  ];
  const drop = [
    '<link rel="preload" as="font" type="font/woff2" crossorigin href="/assets/inter-greek-opsz-normal-DQXyrmoy.woff2">',
    '<link rel="preload" as="image" href="/assets/af_nova-iU0Pkhs_.webp">',
    '<link rel="modulepreload" crossorigin href="/assets/library-search-CNGTomBN.js">',
  ];
  expect(trimPreloads([...keep, ...drop].join(""))).toBe(keep.join(""));
});

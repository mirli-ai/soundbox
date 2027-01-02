/** How the app's sidebar starts (app/src/lib/sidebar-start.ts). */

import { expect, it } from "vitest";

import { firstSidebarOpen } from "../../app/src/lib/sidebar-start.js";

it("opens for a new install", () => {
  expect(firstSidebarOpen(true, "")).toBe(true);
});

it("keeps what an existing user had", () => {
  expect(firstSidebarOpen(false, "")).toBe(false);
  expect(firstSidebarOpen(false, "theme=dark; sidebar_state=true")).toBe(true);
  expect(firstSidebarOpen(false, "sidebar_state=false")).toBe(false);
});

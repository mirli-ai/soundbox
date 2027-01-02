// @vitest-environment jsdom
/** The app keeps an open sidebar when it upgrades from the old cookie. */

import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { beforeEach, expect, it, vi } from "vitest";

import { useSidebarOpen } from "../../app/src/hooks/use-sidebar-open.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const server = vi.hoisted(() => ({ newInstall: undefined as boolean | undefined }));
vi.mock("../../app/src/hooks/use-new-install.js", () => ({ useNewInstall: () => server.newInstall }));

let open: boolean;
function Shell({ path }: { path: string }) {
  open = useSidebarOpen(path).open;
  return null;
}
beforeEach(() => {
  localStorage.clear();
  server.newInstall = undefined;
});

it("is not fooled by a page that folded the sidebar before the server answered", () => {
  document.cookie = "sidebar_state=true";
  const root = createRoot(document.createElement("div"));
  const draw = () => act(() => root.render(createElement(Shell, { path: "/library/music" })));
  draw();
  expect(open).toBe(true);
  document.cookie = "sidebar_state=false";
  server.newInstall = false;
  draw();
  expect(localStorage.getItem("mirli.sidebar")).toBe("open");
  act(() => root.unmount());
});

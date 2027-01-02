// @vitest-environment jsdom
import { act, createElement as h } from "react";
import { createRoot, type Root } from "react-dom/client";
import { createBrowserRouter, Link, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { SitePanel } from "../../app/src/components/site/site-frame";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../../app/src/components/ui/dropdown-menu";
import { LanguageLinks } from "../../app/src/i18n/language-links";
import { useUrlText } from "../../app/src/lib/url-query";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

let root: Root;
let router: ReturnType<typeof createBrowserRouter>;
const loader = vi.fn(() => null);
const moved = vi.fn();

function Search() {
  const [text, setText] = useUrlText();
  return h(SitePanel, null,
    h("input", { value: text, onChange: (e: { target: HTMLInputElement }) => setText(e.target.value) }),
    h("button", { onClick: () => setText("") }, "Clear"),
    h("a", { href: "#collections" }, "Browse"),
    h("div", { id: "collections" }),
    h(Link, { to: "/sound" }, "Result"),
    // As in the site's header.
    h(DropdownMenu, { modal: false },
      h(DropdownMenuTrigger, null, "Explore"),
      h(DropdownMenuContent, null, h(DropdownMenuItem, { asChild: true }, h(Link, { to: "/sfx" }, "Header")))),
    h(LanguageLinks));
}

const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const settle = () => act(async () => { await new Promise((r) => setTimeout(r, 30)); });
const address = () => location.pathname + location.search + location.hash;
const type = (text: string) => act(async () => {
  const box = $<HTMLInputElement>("input");
  box.focus();
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(box, text);
  box.dispatchEvent(new Event("input", { bubbles: true }));
});

async function open(path: string, basename = "/") {
  history.replaceState(null, "", path);
  document.body.innerHTML = "<div id=root></div>";
  Element.prototype.scrollIntoView = () => {};
  router = createBrowserRouter([{ path: "/sfx", loader, Component: Search }, { path: "/sound", Component: () => h("p", null, "Sound") }], { basename });
  root = createRoot($("#root"));
  await act(async () => root.render(h(RouterProvider, { router })));
  await settle();
  loader.mockClear();
  moved.mockClear();
  router.subscribe(moved);
}

beforeEach(() => open("/sfx"));
afterEach(async () => {
  await act(async () => root.unmount());
  router.dispose();
});

it("keeps the place on the page and the #section while someone searches", async () => {
  await act(async () => $("a").click());
  await settle();
  expect(address()).toBe("/sfx#collections");
  moved.mockClear();
  loader.mockClear();
  const panel = $("input").parentElement!;
  panel.scrollTop = 300;
  await type("d");
  await type("door");
  expect(address()).toBe("/sfx#collections");
  await act(async () => $("input").blur());
  expect(address()).toBe("/sfx?q=door#collections");
  expect(panel.scrollTop).toBe(300);
  // The router never hears of it: no scroll to the top, and no data fetched.
  expect(moved).not.toHaveBeenCalled();
  expect(loader).not.toHaveBeenCalled();
});

it("brings the search back after a result opened straight from the box", async () => {
  await type("door slam");
  await act(async () => $('a[href="/sound"]').click());
  await settle();
  expect(address()).toBe("/sound");
  await act(async () => history.back());
  await settle();
  expect(address()).toBe("/sfx?q=door+slam");
  expect($<HTMLInputElement>("input").value).toBe("door slam");
});

it("clears the address with the box, and starts empty from a plain link", async () => {
  await type("door");
  await act(async () => $("input").blur());
  await act(async () => $("button").click());
  expect(address()).toBe("/sfx");
  await type("rain");
  await act(async () => $("input").blur());
  await act(async () => router.navigate("/sfx"));
  await settle();
  expect($<HTMLInputElement>("input").value).toBe("");
});

it("leaves another page's address alone when Back takes the box away", async () => {
  await act(async () => router.navigate("/sound"));
  await act(async () => router.navigate("/sfx"));
  await settle();
  await type("door");
  await act(async () => history.back());
  await settle();
  expect(address()).toBe("/sound");
});

it("brings the search back after the header's link to the same page", async () => {
  await type("door slam");
  await act(async () => $("[aria-haspopup=menu]").dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })));
  await settle();
  const before = history.state?.idx ?? 0;
  await act(async () => $("[role=menuitem]").click());
  await settle();
  expect(address()).toBe("/sfx");
  expect($("[role=menu]")).toBe(null);
  expect(history.state.idx).toBe(before + 1);
  expect($<HTMLInputElement>("input").value).toBe("");
  await act(async () => history.back());
  await settle();
  expect(address()).toBe("/sfx?q=door+slam");
  expect($<HTMLInputElement>("input").value).toBe("door slam");
});

it("writes the search on a site with a base path", async () => {
  await act(async () => root.unmount());
  router.dispose();
  await open("/soundbox/sfx", "/soundbox");
  await type("door");
  await act(async () => $("input").blur());
  expect(address()).toBe("/soundbox/sfx?q=door");
});

it.each(["click", "auxclick", "contextmenu"])("takes the search along to another language on %s", async (event) => {
  await type("door");
  await act(async () => $("input").blur());
  const spanish = $<HTMLAnchorElement>('a[hreflang="es"]');
  // jsdom can't load another page.
  spanish.addEventListener("click", (e) => e.preventDefault());
  await act(async () => spanish.dispatchEvent(new MouseEvent(event, { bubbles: true, cancelable: true })));
  expect(spanish.getAttribute("href")).toMatch(/\/es\/sfx\/\?q=door$/);
});

it("keeps the search when someone picks the language they are on", async () => {
  await type("door");
  await act(async () => $("input").blur());
  const current = $<HTMLAnchorElement>('a[hreflang][aria-current="true"]');
  current.addEventListener("click", (e) => e.preventDefault());
  await act(async () => current.click());
  await settle();
  expect(current.getAttribute("href")).toMatch(/\/sfx\/\?q=door$/);
  expect(address()).toBe("/sfx?q=door");
});

it("adds the search to history once when the address has a #section", async () => {
  await act(async () => $('a[href="#collections"]').click());
  await settle();
  await type("door");
  await act(async () => $("[aria-haspopup=menu]").dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })));
  await settle();
  await act(async () => $("[role=menuitem]").click());
  await settle();
  expect(address()).toBe("/sfx");
  await act(async () => history.back());
  await settle();
  expect(address()).toBe("/sfx?q=door#collections");
  await act(async () => history.back());
  await settle();
  expect(address()).toBe("/sfx");
});

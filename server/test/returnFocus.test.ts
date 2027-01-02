// @vitest-environment jsdom
/** Where the focus goes when one of the app's dialogs closes. */

import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it } from "vitest";

import { Dialog, DialogContent, DialogTitle } from "../../app/src/components/ui/dialog.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
const button = (id: string) => document.getElementById(id)!;

beforeEach(() => {
  document.body.innerHTML = '<button id="opener"></button><button id="other"></button><div id="root"></div>';
  root = createRoot(button("root"));
});
afterEach(() => act(() => root.unmount()));

/** Not awaited, so a test can act before Radix's timeout does. */
function show(open: boolean) {
  act(() => {
    root.render(
      createElement(Dialog, { open },
        createElement(DialogContent, { "aria-describedby": undefined }, createElement(DialogTitle, null, "Title"))),
    );
  });
}
/** Radix hands the focus back in a timeout. */
const settle = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 20)));

it("goes back to what opened the dialog", async () => {
  button("opener").focus();
  show(true);
  expect(document.activeElement).not.toBe(button("opener"));
  show(false);
  await settle();
  expect(document.activeElement).toBe(button("opener"));
});

it("stays where something else put it as the dialog closed", async () => {
  button("opener").focus();
  show(true);
  show(false);
  button("other").focus();
  await settle();
  expect(document.activeElement).toBe(button("other"));
});

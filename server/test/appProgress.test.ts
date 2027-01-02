/** The app's progress bar tells a screen reader how far along it is. */

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";

import { Progress } from "../../app/src/components/ui/progress.js";

it("gives its value and a name", () => {
  const html = renderToStaticMarkup(createElement(Progress, { value: 40 }));
  expect(html).toContain('aria-valuenow="40"');
  expect(html).toContain('aria-label="Progress"');
  expect(renderToStaticMarkup(createElement(Progress, { value: 40, "aria-label": "Rain" }))).toContain('aria-label="Rain"');
});

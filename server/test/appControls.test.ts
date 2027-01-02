/**
 * The app's shared controls, checked for what a screen reader is given.
 *
 * Rendered to a string rather than in a browser: names and roles are all in
 * the markup, and the app has no test runner of its own.
 */

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Slider } from "../../app/src/components/ui/slider.js";

/** The opening tags that carry `role`. */
function tagsWithRole(html: string, role: string): string[] {
  return html.match(new RegExp(`<[a-z]+[^>]*role="${role}"[^>]*>`, "g")) ?? [];
}

describe("Slider", () => {
  it("puts its name and its value text on the thumb, which is the slider", () => {
    const html = renderToStaticMarkup(
      createElement(Slider, { value: [5], max: 10, "aria-label": "Duration", "aria-valuetext": "5 seconds" }),
    );
    const [thumb, ...rest] = tagsWithRole(html, "slider");
    expect(rest).toEqual([]);
    expect(thumb).toContain('aria-label="Duration"');
    expect(thumb).toContain('aria-valuetext="5 seconds"');
    // Named once: on the root it would be a name for an element with no role.
    expect(html.match(/aria-label=/g)).toHaveLength(1);
  });

  it("takes its name from a label on the page", () => {
    const html = renderToStaticMarkup(createElement(Slider, { value: [5], "aria-labelledby": "steps-label" }));
    expect(tagsWithRole(html, "slider")[0]).toContain('aria-labelledby="steps-label"');
  });
});

/**
 * The app's shared controls, checked for what a screen reader is given.
 *
 * Rendered to a string rather than in a browser: names and roles are all in
 * the markup, and the app has no test runner of its own.
 */

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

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

/** Every `<Slider>` in the app's own source, as `file: tag`. */
function slidersInSource(): string[] {
  const root = fileURLToPath(new URL("../../app/src", import.meta.url));
  return (readdirSync(root, { recursive: true }) as string[])
    .filter((file) => file.endsWith(".tsx"))
    .flatMap((file) => {
      const source = readFileSync(join(root, file), "utf8");
      return [...source.matchAll(/<Slider\b[\s\S]*?\/>/g)].map(([tag]) => `${file}: ${tag}`);
    });
}

it("gives every slider in the app a name", () => {
  const sliders = slidersInSource();
  expect(sliders.length).toBeGreaterThan(5);
  // `htmlFor` on a label is not enough: it reaches the root, not the thumb.
  // `{...field}` is the sound editor's Field, which passes aria-labelledby.
  expect(sliders.filter((tag) => !/aria-label(ledby)?=|\{\.\.\.field\}/.test(tag))).toEqual([]);
});

/** Whether a sound can fit a region marked in the studio (app/src/lib/fit-region.ts). */

import { describe, expect, it } from "vitest";

import { canFit, fitLength, longestFit } from "../../app/src/lib/fit-region.js";

type Args = Parameters<typeof canFit>;
const settings = (edit: string | null = null) => ({ edit }) as Args[0];
const model = (extra: object = {}) => ({ category: "sfx", max_duration_s: 10, supports: {}, ...extra }) as Args[1];
const span = (start: number, end: number) => ({ start, end });
const onChange = () => {};

describe("canFit", () => {
  it.each([
    ["a sound effect", model(), span(3, 5), true],
    ["the longest the model makes", model(), span(0, 10), true],
    ["too long", model(), span(0, 10.1), false],
    ["too long, though the model can extend", model({ supports: { extend: true } }), span(0, 11), false],
    ["too short", model(), span(1, 1.4), false],
    ["no region", model(), null, false],
    ["music", model({ category: "music" }), span(3, 5), false],
    ["a model in the browser", model({ browser_bytes: 1 }), span(3, 5), false],
    ["no model", undefined, span(3, 5), false],
  ])("%s", (_name, m, region, can) => {
    expect(canFit(settings(), m, region)).toBe(can);
  });

  it("not while another sound is being edited", () => {
    expect(canFit(settings("extend"), model(), span(3, 5))).toBe(false);
  });
});

it("gives music that can extend five minutes", () => {
  expect(longestFit(model({ category: "music", supports: { extend: true } }))).toBe(300);
});

describe("fitLength", () => {
  it("is the region's length in milliseconds", () => {
    expect(fitLength(settings(), model(), { region: span(0.1, 2.4456), on: true, onChange })).toBe(2.346);
  });

  it("is null when it is off or can't fit", () => {
    expect(fitLength(settings(), model(), { region: span(1, 3), on: false, onChange })).toBeNull();
    expect(fitLength(settings(), model(), { region: span(1, 30), on: true, onChange })).toBeNull();
    expect(fitLength(settings(), model(), undefined)).toBeNull();
  });
});

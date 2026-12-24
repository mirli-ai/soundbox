import { expect, it } from "vitest";
import { chitraFiles, safetyInput, step, toRgb } from "../src/cover-model";

it("uses matched positive and negative batches with the published Euler guidance", () => {
  const x = new Float32Array([0, 1]);
  step(x, new Float32Array([1, 2, 0, 1]));
  expect(x[0]).toBeCloseTo(-7 / 50);
  expect(x[1]).toBeCloseTo(1 - 8 / 50);
  expect(() => step(x, x)).toThrow();
  expect(Object.values(chitraFiles).reduce((a, b) => a + b)).toBe(833182263);
});

it("prepares the checker input before converting channel planes to RGBA", () => {
  const pixels = new Float32Array(3 * 256 * 256);
  pixels.fill(1, 0, 65536);
  pixels.fill(-1, 65536, 131072);
  const input = safetyInput(pixels);
  expect(input.length).toBe(3 * 224 * 224);
  expect(input[0]).toBe(1);
  expect(input[224 * 224]).toBe(-1);
  expect([...toRgb(pixels).slice(0, 4)]).toEqual([255, 0, 128, 255]);
  pixels[3] = NaN;
  expect(() => safetyInput(pixels)).toThrow();
});

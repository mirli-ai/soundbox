import { describe, expect, it } from "vitest";
import { handleAdPreview } from "../../api/ad-preview";

describe("Mirli ad flag", () => {
  for (const environment of ["production", "preview", "development"]) {
    it(`respects the ${environment} flag and fails closed`, async () => {
      for (const value of [true, false, undefined]) {
        const response = await handleAdPreview(environment, async () => value);
        expect(response.headers.get("cache-control")).toContain("no-store");
        expect(await response.json()).toEqual({ enabled: value === true, live: false });
      }
      const unavailable = await handleAdPreview(environment, async () => { throw new Error("Offline"); });
      expect(await unavailable.json()).toEqual({ enabled: false, live: false });
    });
  }
  it("keeps unknown environments off", async () => {
    const response = await handleAdPreview(undefined, async () => true);
    expect(await response.json()).toEqual({ enabled: false, live: false });
  });
  it("only serves live ads in eligible production requests", async () => {
    for (const [env, country, flag, live] of [
      ["production", "US", true, true], ["production", "US", false, false],
      ["preview", "US", true, false], ["production", "DE", true, false],
      ["production", "CH", true, false], ["production", "GB", true, false],
    ] as const) {
      const response = await handleAdPreview(env, async () => flag, country);
      expect(await response.json()).toMatchObject({ live });
    }
  });
});

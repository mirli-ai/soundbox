import { describe, expect, it } from "vitest";
import { handleAdPreview } from "../../api/ad-preview";

describe("sample ad flag", () => {
  for (const environment of ["production", "preview", "development"]) {
    it(`respects the ${environment} flag and fails closed`, async () => {
      for (const value of [true, false, undefined]) {
        const response = await handleAdPreview(environment, async () => value);
        expect(response.headers.get("cache-control")).toBe("no-store");
        expect(await response.json()).toEqual({ enabled: value === true });
      }
      const unavailable = await handleAdPreview(environment, async () => { throw new Error("Offline"); });
      expect(await unavailable.json()).toEqual({ enabled: false });
    });
  }
  it("keeps unknown environments off", async () => {
    const response = await handleAdPreview(undefined, async () => true);
    expect(await response.json()).toEqual({ enabled: false });
  });
});

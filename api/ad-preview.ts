import { flagsClient } from "@vercel/flags-core";

// Keep the flag server-side. Withhold live requests where a certified
// European consent flow has not yet been set up, or geolocation is unknown.
const consentRegions = new Set("AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB CH".split(" "));
export async function handleAdPreview(environment: string | undefined, evaluate: () => Promise<boolean | undefined>, country?: string | null) {
  let enabled = false;
  if (environment === "preview" || environment === "production" || environment === "development") {
    try {
      enabled = await evaluate() === true;
    } catch {
      // Flag service unavailable. Keep the normal interface.
    }
  }
  const live = enabled && environment === "production" && !!country && /^[A-Z]{2}$/.test(country)
    && country !== "XX" && !consentRegions.has(country);
  return Response.json({ enabled, live }, { headers: { "Cache-Control": "private, no-store" } });
}

export function GET(request: Request): Promise<Response> {
  return handleAdPreview(process.env.VERCEL_ENV, async () =>
    (await flagsClient.evaluate("mirli-ad-preview", false)).value, request.headers.get("x-vercel-ip-country"));
}

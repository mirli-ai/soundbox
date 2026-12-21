import { flagsClient } from "@vercel/flags-core";

// Only return the sample placement decision. The SDK stays on the server.
export async function handleAdPreview(environment: string | undefined, evaluate: () => Promise<boolean | undefined>): Promise<Response> {
  let enabled = false;
  if (environment === "preview" || environment === "production" || environment === "development") {
    try {
      enabled = await evaluate() === true;
    } catch {
      // Flag service unavailable. Keep the normal interface.
    }
  }
  return Response.json({ enabled }, { headers: { "Cache-Control": "no-store" } });
}

export function GET(): Promise<Response> {
  return handleAdPreview(process.env.VERCEL_ENV, async () =>
    (await flagsClient.evaluate("mirli-ad-preview", false)).value);
}

/** What the prompt assistant's own errors turn into. The errors come from the
 *  real client, so rewording one there fails here. */

import { afterEach, expect, it, vi } from "vitest";

import { buildFailure } from "../src/failure.js";
import { chatCompletion, type FetchFn } from "../src/llm/client.js";

afterEach(() => vi.useRealTimers());

async function failureOf(fetchImpl: FetchFn) {
  const opts = { baseUrl: "http://127.0.0.1:11434", model: "m", messages: [] };
  return buildFailure(await chatCompletion(opts, fetchImpl).then(() => "no error", (exc: unknown) => exc));
}
const answers = (status: number, body: string): FetchFn => async () => new Response(body, { status });

it("says a server that is not there did not answer", async () => {
  const f = await failureOf(async () => { throw new TypeError("fetch failed"); });
  expect(f).toMatchObject({ topic: "assistant_unreachable", title: "The prompt assistant did not answer" });
});

it.each([
  [401, "invalid token", "assistant_refused"],
  [403, "model not allowed for huggingface.co token", "assistant_refused"],
  [404, "no such route", "assistant_error"],
  [500, "SSL: certificate verify failed", "assistant_error"],
  [502, "connect ECONNREFUSED 10.0.0.1:443", "assistant_error"],
])("does not blame Hugging Face for HTTP %i", async (status, body, topic) => {
  const f = await failureOf(answers(status, body));
  expect(f.topic).toBe(topic);
  expect(f.detail).toContain(body);
});

it("blames the API key for a 401 only", async () => {
  expect((await failureOf(answers(401, ""))).hint).toMatch(/wants a valid API key/);
  expect((await failureOf(answers(403, ""))).hint).not.toMatch(/wants a valid API key/);
});

it("does not blame Hugging Face for an answer that is not JSON", async () => {
  expect((await failureOf(answers(200, "<html>"))).topic).toBeNull();
});

const hangs = (signal: AbortSignal) =>
  new Promise<never>((_, reject) => signal.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError"))));

it.each([
  ["before it answers", (async (_url, init) => hangs(init!.signal!)) as FetchFn],
  ["halfway through its answer", (async (_url, init) => ({ ok: true, status: 200, json: () => hangs(init!.signal!) })) as unknown as FetchFn],
])("does not promise a restart when a server hangs %s", async (_when, fetchImpl) => {
  vi.useFakeTimers();
  const pending = failureOf(fetchImpl);
  await vi.advanceTimersByTimeAsync(60_000);
  const f = await pending;
  expect(f).toMatchObject({ topic: "assistant_unreachable", title: "The prompt assistant took too long" });
  expect(f.hint).not.toMatch(/starts again/);
});

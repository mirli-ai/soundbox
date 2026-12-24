import { expect, it, vi } from "vitest";
import { handleWebMetrics } from "../../api/web-metrics.js";

const origin = "https://mirli.app";
const url = origin + "/api/web-metrics/";
const model = "browser-kokoro-en";
const count = { event: "audio_export", model, detail: "wav" };
const share = { event: "share_prompt", model, prompt: "Example test text", exported: true, consent: "share_once_v1" };
function harness() {
  const db = vi.fn(async (_url: unknown, init?: RequestInit) => {
    const { queries } = JSON.parse(String(init?.body));
    return Response.json({ results: queries.map(() => ({ rows: [{}] })) });
  });
  const deps = { now: Date.now, env: { DATABASE_URL: "postgres://db.example.invalid", COUNTS_TOKEN: "aggregate", PROMPT_REVIEW_TOKEN: "review" }, fetch: db };
  const post = (body: unknown, source = origin) => handleWebMetrics(new Request(url, {
    method: "POST", headers: { origin: source, "content-type": "application/json" }, body: JSON.stringify(body),
  }), deps);
  const get = (token: string, path = "") => handleWebMetrics(new Request(url + path, {
    headers: { authorization: "Bearer " + token },
  }), deps);
  return { db, post, get, deps };
}

it("rejects unexpected text, keys, origins and unconfirmed submissions before database access", async () => {
  const { db, post } = harness();
  for (const bad of [{ ...count, prompt: "private" }, { ...count, model: "private" },
    { ...count, event: "constructor" }, { ...count, detail: "private" }, { ...share, consent: "" },
    { ...share, prompt: "x".repeat(4001) }, { ...share, exported: 1 }, { ...share, model: "mirli-stereo" }]) {
    expect((await post(bad)).status).toBe(400);
  }
  expect((await post(count, "https://example.org")).status).toBe(403);
  expect(db).not.toHaveBeenCalled();
});

it("keeps counts and reviewed text separate and binds text as a parameter", async () => {
  const { db, post, get, deps } = harness();
  expect((await post(count)).status).toBe(204);
  expect((await post(share)).status).toBe(204);
  const query = (i: number) => JSON.parse(String(db.mock.calls[i][1]?.body)).queries.at(-1);
  expect(query(0).params).toEqual(["audio_export", model, "wav"]);
  expect(query(1).query).not.toContain(share.prompt);
  expect(query(1).params).toEqual([model, share.prompt, "true"]);
  expect((await get("aggregate", "?view=prompts")).status).toBe(401);
  expect((await get("aggregate")).status).toBe(200);
  expect(query(2).query).not.toContain("shared_prompts");
  expect((await get("review", "?view=prompts")).status).toBe(200);
  deps.env.PROMPT_REVIEW_TOKEN = deps.env.COUNTS_TOKEN;
  expect((await post(share)).status).toBe(404);
});

it("counts only known model review outcomes without expanding prompt sharing", async () => {
  const { post } = harness();
  const review = { event: "model_terms", model, detail: "accepted" };
  for (const id of [model, "chitra-tiny", "browser-htdemucs"]) {
    for (const detail of ["shown", "accepted", "cancelled"]) {
      expect((await post({ ...review, model: id, detail })).status).toBe(204);
    }
  }
  for (const bad of [{ ...review, detail: "private" }, { ...review, model: "none" }, { ...share, model: "chitra-tiny" }]) {
    expect((await post(bad)).status).toBe(400);
  }
});

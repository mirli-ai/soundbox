import { timingSafeEqual } from "node:crypto";
import { sql, type Deps } from "./update.js";
import { modelIds, validMetric } from "../mini/src/metric-schema.js";

const setup = [
  "create schema if not exists metrics",
  `create table if not exists metrics.web_counts (
    day date not null, event text not null, model text not null, detail text not null,
    count bigint not null default 1, primary key(day, event, model, detail))`,
  `create table if not exists metrics.shared_prompts (
    received timestamptz not null default now(), model text not null,
    prompt text not null, exported boolean not null)`,
  "create index if not exists shared_prompts_received on metrics.shared_prompts(received)",
].map(query => ({ query }));
const cleanup = { query: "delete from metrics.shared_prompts where received < now() - interval '30 days'" };
const headers = { "cache-control": "no-store", "content-type": "application/json", "x-content-type-options": "nosniff" };
function reply(status: number, body?: unknown) {
  return new Response(body === undefined ? null : JSON.stringify(body), { status, headers });
}

async function run(deps: Deps, statements: Parameters<typeof sql>[1]) {
  try { return await sql(deps, statements); }
  catch {
    await sql(deps, setup);
    return sql(deps, statements);
  }
}

async function readBody(request: Request) {
  if (!request.body) throw new Error();
  const reader = request.body.getReader();
  const bytes = new Uint8Array(16384);
  let size = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    if (size + value.length > bytes.length) { await reader.cancel(); throw new Error(); }
    bytes.set(value, size);
    size += value.length;
  }
  return JSON.parse(new TextDecoder().decode(bytes.subarray(0, size)));
}

export async function handleWebMetrics(request: Request, deps: Deps): Promise<Response> {
  try {
    const url = new URL(request.url);
    if (request.method === "GET") {
      const prompts = url.searchParams.get("view") === "prompts";
      const token = prompts ? deps.env.PROMPT_REVIEW_TOKEN : deps.env.COUNTS_TOKEN;
      if (!token || (prompts && token === deps.env.COUNTS_TOKEN)) return reply(404);
      const actual = Buffer.from(request.headers.get("authorization") ?? "");
      const expected = Buffer.from("Bearer " + token);
      if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return reply(401);
      const query = prompts
        ? `select received::date as day, model, prompt, exported from metrics.shared_prompts
           where received >= now() - interval '30 days' order by received desc limit 500`
        : `select day, event, model, detail, count from metrics.web_counts
           where day >= current_date - 89 order by day desc, event, model, detail`;
      const [, rows] = await run(deps, [cleanup, { query }]);
      return reply(200, { rows });
    }
    if (request.method !== "POST") return reply(405);
    if (!["https://mirli.app", "https://web.mirli.app"].includes(url.origin) ||
        request.headers.get("origin") !== url.origin) return reply(403);
    if (request.headers.get("content-type")?.split(";")[0] !== "application/json") return reply(415);
    let body;
    try { body = await readBody(request); } catch { return reply(400); }
    if (!body || typeof body !== "object" || Array.isArray(body)) return reply(400);
    const { event, model, detail, prompt, exported } = body;
    if (event === "share_prompt") {
      if (!deps.env.PROMPT_REVIEW_TOKEN || deps.env.PROMPT_REVIEW_TOKEN === deps.env.COUNTS_TOKEN) return reply(404);
      if (Object.keys(body).length !== 5 || body.consent !== "share_once_v1" ||
          !modelIds.includes(model) || model === "none" || model === "browser-htdemucs" || model === "mirli-stereo" ||
          typeof prompt !== "string" || !prompt.trim() || prompt.length > 4000 || prompt.includes("\0") ||
          typeof exported !== "boolean") return reply(400);
      // Serialize the daily cap across concurrent requests. Values are never interpolated into SQL or logs.
      const [, , rows] = await run(deps, [cleanup, { query: "select pg_advisory_xact_lock(8052714)" }, {
        query: `insert into metrics.shared_prompts(model,prompt,exported)
          select $1,$2,$3::boolean where
          (select count(*) from metrics.shared_prompts where received >= current_date) < 1000 returning 1`,
        params: [model, prompt, exported],
      }]);
      return reply(rows.length ? 204 : 429);
    }
    if (Object.keys(body).length !== 3 || typeof event !== "string" || !validMetric(event, model, detail)) return reply(400);
    await run(deps, [{
      query: `insert into metrics.web_counts(day,event,model,detail) values(current_date,$1,$2,$3)
              on conflict(day,event,model,detail) do update set count = metrics.web_counts.count + 1`,
      params: [event, model, detail],
    }]);
    return reply(204);
  } catch { return reply(503); }
}

export function POST(request: Request) {
  return handleWebMetrics(request, { env: process.env, now: Date.now, fetch });
}
export const GET = POST;

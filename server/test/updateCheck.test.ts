/**
 * The daily "is there a newer version?" check.
 *
 * What matters here is what it will not do: send anything but the version and
 * the platform, ask when it has been turned off (in Settings or by env), ask
 * twice in a day, or let a failure reach the caller. And the endpoint's half:
 * it counts only well-formed requests and still answers when the counter is
 * down.
 */

import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { FastifyInstance } from "fastify";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { handleCounts } from "../../api/counts.js";
import { handleStars } from "../../api/stars.js";
import { handle, resetCache, type Deps } from "../../api/update.js";
import { buildApp } from "../src/app.js";
import { Config } from "../src/config.js";
import { isNewer, MIN_INTERVAL_MS, UpdateChecker } from "../src/updateCheck.js";

let dataDir: string;

beforeEach(async () => {
  dataDir = await mkdtemp(join(tmpdir(), "soundbox-update-"));
  delete process.env.MIRLI_UPDATE_CHECK;
  delete process.env.MIRLI_UPDATE_URL;
});

afterEach(async () => {
  delete process.env.MIRLI_UPDATE_CHECK;
  await rm(dataDir, { recursive: true, force: true });
});

/** The host of a URL, compared whole: a substring match on the text would also
 *  accept "https://redis.example.evil.test". */
function hostOf(url: string): string {
  return new URL(url).host;
}

function answer(
  latest: string | null,
  url = "https://github.com/mirli-ai/soundbox/releases/tag/v9.9.9",
  stars: unknown = undefined,
) {
  return vi.fn(async () => new Response(JSON.stringify({ latest, url, stars }), { status: 200 }));
}

describe("isNewer", () => {
  it("compares numerically, not as text", () => {
    expect(isNewer("0.10.0", "0.9.2")).toBe(true);
    expect(isNewer("1.0.0", "0.99.99")).toBe(true);
    expect(isNewer("0.4.1", "0.4.1")).toBe(false);
    expect(isNewer("0.4.0", "0.4.1")).toBe(false);
    expect(isNewer("v0.5.0", "0.4.9")).toBe(true);
  });
});

describe("UpdateChecker", () => {
  it("is on by default and sends only the version and the platform", async () => {
    const config = new Config(dataDir);
    expect(config.settings.update_check).toBe(true);
    const fetchFn = answer("9.9.9");
    const checker = new UpdateChecker(config, {
      fetch: fetchFn as unknown as typeof fetch,
      version: "0.4.1",
      platform: "win32-x64",
    });
    const status = await checker.check();

    expect(fetchFn).toHaveBeenCalledTimes(1);
    const [url, init] = fetchFn.mock.calls[0] as unknown as [URL, RequestInit];
    expect(Object.fromEntries(url.searchParams)).toEqual({ v: "0.4.1", p: "win32-x64" });
    expect(init.method).toBe("GET");
    expect(init.body).toBeUndefined();
    expect(Object.keys(init.headers as Record<string, string>).sort()).toEqual(["accept", "user-agent"]);
    expect(status).toMatchObject({ enabled: true, available: true, latest: "9.9.9", error: null });
  });

  it("makes no request when the setting is off, even for Check now", async () => {
    const config = new Config(dataDir);
    config.updateSettings({ update_check: false });
    const fetchFn = answer("9.9.9");
    const checker = new UpdateChecker(config, { fetch: fetchFn as unknown as typeof fetch });
    const status = await checker.check();
    expect(fetchFn).not.toHaveBeenCalled();
    expect(status).toMatchObject({ enabled: false, disabled_by: "setting", available: false });
  });

  it("makes no request when MIRLI_UPDATE_CHECK=0, whatever the setting says", async () => {
    process.env.MIRLI_UPDATE_CHECK = "0";
    const fetchFn = answer("9.9.9");
    const checker = new UpdateChecker(new Config(dataDir), { fetch: fetchFn as unknown as typeof fetch });
    const status = await checker.check();
    expect(fetchFn).not.toHaveBeenCalled();
    expect(status.disabled_by).toBe("env");
  });

  it("hides an earlier answer once it is turned off", async () => {
    const config = new Config(dataDir);
    const checker = new UpdateChecker(config, {
      fetch: answer("9.9.9") as unknown as typeof fetch,
      version: "0.4.1",
    });
    expect((await checker.check()).available).toBe(true);
    config.updateSettings({ update_check: false });
    expect(checker.status()).toMatchObject({ available: false, url: null });
  });

  it("remembers the last answer across restarts, so a restart is not a second count", async () => {
    const config = new Config(dataDir);
    let t = Date.parse("2026-11-17T10:00:00Z");
    const first = new UpdateChecker(config, {
      fetch: answer("9.9.9") as unknown as typeof fetch,
      now: () => t,
    });
    await first.check();

    // A new process, an hour later: it loads the saved time and the saved answer.
    t += 60 * 60 * 1000;
    const second = new UpdateChecker(config, { now: () => t });
    expect(second.status()).toMatchObject({ latest: "9.9.9", checked_at: "2026-11-17T10:00:00.000Z" });
    expect(MIN_INTERVAL_MS).toBeLessThan(24 * 60 * 60 * 1000);
  });

  it("swallows a failure and keeps the last answer", async () => {
    const checker = new UpdateChecker(new Config(dataDir), {
      fetch: vi.fn(async () => {
        throw new Error("offline");
      }) as unknown as typeof fetch,
    });
    const status = await checker.check();
    expect(status).toMatchObject({ available: false, latest: null, error: "offline" });
  });

  it("ignores a release page that is not on GitHub", async () => {
    const checker = new UpdateChecker(new Config(dataDir), {
      fetch: answer("9.9.9", "https://evil.example/download") as unknown as typeof fetch,
    });
    expect((await checker.check()).url).toBeNull();
  });

  it("keeps the star count from the answer, and hides it once the check is off", async () => {
    const config = new Config(dataDir);
    const checker = new UpdateChecker(config, {
      fetch: answer("9.9.9", undefined, 1284) as unknown as typeof fetch,
    });
    expect((await checker.check()).stars).toBe(1284);
    // Saved with the answer, so a restart still has it.
    expect(new UpdateChecker(config).status().stars).toBe(1284);
    config.updateSettings({ update_check: false });
    expect(checker.status().stars).toBeNull();
  });

  it("drops a star count that is not a whole number, and keeps the last good one", async () => {
    const config = new Config(dataDir);
    const good = new UpdateChecker(config, { fetch: answer("9.9.9", undefined, 40) as unknown as typeof fetch });
    await good.check();
    for (const bad of [-1, 1.5, "many", null]) {
      const checker = new UpdateChecker(config, {
        fetch: answer("9.9.9", undefined, bad) as unknown as typeof fetch,
      });
      expect((await checker.check()).stars).toBe(40);
    }
    const fresh = new UpdateChecker(new Config(await mkdtemp(join(dataDir, "fresh-"))), {
      fetch: answer("9.9.9", undefined, "many") as unknown as typeof fetch,
    });
    expect((await fresh.check()).stars).toBeNull();
  });

  it("refreshes stars from /api/stars, which counts nothing, and keeps them over the daily answer", async () => {
    const config = new Config(dataDir);
    const daily = new UpdateChecker(config, { fetch: answer("9.9.9", undefined, 254) as unknown as typeof fetch });
    await daily.check();
    const urls: string[] = [];
    const checker = new UpdateChecker(config, {
      fetch: (async (input: RequestInfo | URL) => {
        urls.push(String(input));
        return new Response(JSON.stringify({ stars: 279 }), { status: 200 });
      }) as typeof fetch,
    });
    expect(await checker.refreshStars()).toBe(279);
    expect(urls).toEqual(["https://mirli.app/api/stars"]);
    expect(checker.status().stars).toBe(279);
    // Saved, so a restart starts from the fresh count.
    expect(new UpdateChecker(config).status().stars).toBe(279);
  });

  it("keeps the last count when /api/stars fails, and asks nothing when the check is off", async () => {
    const config = new Config(dataDir);
    await new UpdateChecker(config, { fetch: answer("9.9.9", undefined, 254) as unknown as typeof fetch }).check();
    const down = vi.fn(async () => new Response("nope", { status: 500 }));
    const checker = new UpdateChecker(config, { fetch: down as unknown as typeof fetch });
    await checker.refreshStars();
    expect(checker.status().stars).toBe(254);
    config.updateSettings({ update_check: false });
    down.mockClear();
    expect(await checker.refreshStars()).toBeNull();
    expect(down).not.toHaveBeenCalled();
  });

  it("has no stars endpoint for an update URL not shaped like /api/update", () => {
    process.env.MIRLI_UPDATE_URL = "https://fork.example/check";
    try {
      expect(new UpdateChecker(new Config(dataDir)).starsEndpoint()).toBeNull();
    } finally {
      delete process.env.MIRLI_UPDATE_URL;
    }
  });

  it("counts a double click once", async () => {
    const fetchFn = answer("9.9.9");
    const checker = new UpdateChecker(new Config(dataDir), { fetch: fetchFn as unknown as typeof fetch });
    await Promise.all([checker.check(), checker.check()]);
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });
});

describe("the settings and routes", () => {
  let app: FastifyInstance;
  beforeEach(async () => {
    app = buildApp(new Config(dataDir), { serveUi: false });
    await app.ready();
  });
  afterEach(async () => {
    await app.close();
  });

  it("exposes update_check and saves a change to it", async () => {
    const before = (await app.inject({ method: "GET", url: "/api/settings" })).json();
    expect(before.update_check).toBe(true);
    const after = (
      await app.inject({ method: "PATCH", url: "/api/settings", payload: { update_check: false } })
    ).json();
    expect(after.update_check).toBe(false);
    const status = (await app.inject({ method: "GET", url: "/api/update" })).json();
    expect(status).toMatchObject({ enabled: false, disabled_by: "setting" });
  });

  it("installs by itself only when asked to, and never with the check off", async () => {
    const autoInstall = async () =>
      (await app.inject({ method: "GET", url: "/api/update" })).json().auto_install;
    const patch = (payload: object) => app.inject({ method: "PATCH", url: "/api/settings", payload });

    expect(await autoInstall()).toBe(false);
    await patch({ auto_update: true });
    expect(await autoInstall()).toBe(true);
    await patch({ update_check: false });
    expect(await autoInstall()).toBe(false);
  });

  it("does not phone out in the test run", async () => {
    // service.start() skips the schedule under Vitest; this would hang the
    // suite on a real request if it did not.
    const status = (await app.inject({ method: "GET", url: "/api/update" })).json();
    expect(status.checked_at).toBeNull();
  });
});

describe("the endpoint", () => {
  const NOW = Date.parse("2026-11-17T12:00:00Z");
  const DB = "postgresql://u:p@ep-quiet-1.us-east-1.aws.neon.tech/neondb?sslmode=require";
  const DB_HOST = "api.us-east-1.aws.neon.tech";

  function deps(over: Partial<Deps> = {}): { deps: Deps; calls: { url: string; init?: RequestInit }[] } {
    const calls: { url: string; init?: RequestInit }[] = [];
    const f = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      calls.push({ url, init });
      if (hostOf(url) === "github.com") {
        return new Response(null, {
          status: 302,
          headers: { location: "https://github.com/mirli-ai/soundbox/releases/tag/v0.5.1" },
        });
      }
      if (hostOf(url) === "api.github.com") {
        return new Response(JSON.stringify({ stargazers_count: 1284 }), { status: 200 });
      }
      return new Response(JSON.stringify({ results: [{ rows: [] }] }), { status: 200 });
    }) as typeof fetch;
    return {
      deps: {
        fetch: f,
        now: () => NOW,
        env: { DATABASE_URL: DB },
        ...over,
      },
      calls,
    };
  }

  beforeEach(() => resetCache());

  it("counts one per day, version and platform, and answers with the latest release", async () => {
    const { deps: d, calls } = deps();
    const res = await handle(new Request("https://mirli.app/api/update?v=0.4.1&p=win32-x64"), d);
    expect(await res.json()).toEqual({
      latest: "0.5.1",
      url: "https://github.com/mirli-ai/soundbox/releases/tag/v0.5.1",
      stars: 1284,
    });
    expect(res.headers.get("cache-control")).toBe("no-store");
    const store = calls.find((c) => hostOf(c.url) === DB_HOST)!;
    expect(store.url).toBe(`https://${DB_HOST}/sql`);
    expect((store.init!.headers as Record<string, string>)["neon-connection-string"]).toBe(DB);
    const [q] = JSON.parse(String(store.init!.body)).queries;
    expect(q.query).toMatch(/^insert into metrics\.update_checks/);
    expect(q.params).toEqual(["2026-11-17", "0.4.1", "win32-x64"]);
  });

  it("rejects anything that is not a plain version and a known platform, counting nothing", async () => {
    for (const q of [
      "",
      "?v=0.4.1",
      "?v=0.4.1&p=plan9-mips",
      "?v=latest&p=win32-x64",
      "?v=0.4.1;DROP&p=win32-x64",
      `?v=${"9".repeat(40)}&p=win32-x64`,
    ]) {
      const { deps: d, calls } = deps();
      const res = await handle(new Request(`https://mirli.app/api/update${q}`), d);
      expect(res.status).toBe(400);
      expect(calls).toHaveLength(0);
    }
  });

  it("asks GitHub for stars at most once every ten minutes, and still answers when it cannot", async () => {
    let t = NOW;
    const { deps: d, calls } = deps({ now: () => t });
    const ask = () => handle(new Request("https://mirli.app/api/update?v=0.4.1&p=linux-x64"), d);
    await ask();
    t += 5 * 60 * 1000;
    expect((await (await ask()).json()).stars).toBe(1284);
    expect(calls.filter((c) => hostOf(c.url) === "api.github.com")).toHaveLength(1);
    t += 6 * 60 * 1000;
    await ask();
    expect(calls.filter((c) => hostOf(c.url) === "api.github.com")).toHaveLength(2);

    resetCache();
    const limited = deps();
    const base = limited.deps.fetch;
    limited.deps.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      if (hostOf(String(input)) === "api.github.com") return new Response("{}", { status: 403 });
      return base(input, init);
    }) as typeof fetch;
    const res = await handle(new Request("https://mirli.app/api/update?v=0.4.1&p=linux-x64"), limited.deps);
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ latest: "0.5.1", stars: null });
  });

  it("answers /api/stars with the count alone, counting nothing, cacheable for a minute", async () => {
    const { deps: d, calls } = deps();
    const res = await handleStars(d);
    expect(await res.json()).toEqual({ stars: 1284 });
    expect(res.headers.get("cache-control")).toContain("s-maxage=60");
    expect(calls.some((c) => hostOf(c.url) === DB_HOST)).toBe(false);
  });

  it("still answers when no counter is configured or the counter is down", async () => {
    const none = deps({ env: {} });
    expect((await handle(new Request("https://mirli.app/api/update?v=0.4.1&p=darwin-arm64"), none.deps)).status).toBe(200);
    expect(none.calls.some((c) => hostOf(c.url) === DB_HOST)).toBe(false);

    resetCache();
    const down = deps();
    const base = down.deps.fetch;
    down.deps.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      if (hostOf(String(input)) === DB_HOST) throw new Error("down");
      return base(input, init);
    }) as typeof fetch;
    const res = await handle(new Request("https://mirli.app/api/update?v=0.4.1&p=darwin-arm64"), down.deps);
    expect(res.status).toBe(200);
    expect((await res.json()).latest).toBe("0.5.1");
  });

  it("creates the table and counts again when the first write finds no table", async () => {
    const { deps: d, calls } = deps();
    const base = d.fetch;
    let writes = 0;
    d.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      if (hostOf(String(input)) === DB_HOST && String(init?.body).includes("insert into") && writes++ === 0) {
        calls.push({ url: String(input), init });
        return new Response('{"code":"42P01"}', { status: 400 });
      }
      return base(input, init);
    }) as typeof fetch;
    await handle(new Request("https://mirli.app/api/update?v=0.7.3&p=linux-x64"), d);
    const bodies = calls.filter((c) => hostOf(c.url) === DB_HOST).map((c) => String(c.init!.body));
    expect(bodies).toHaveLength(3);
    expect(bodies[1]).toContain("create table if not exists metrics.update_checks");
    expect(bodies[2]).toContain("insert into metrics.update_checks");
  });

  it("reads the counts back only with the token, and not at all when no token is set", async () => {
    const rows = [{ day: "2026-11-17", version: "0.7.3", platform: "win32-x64", count: "41" }];
    const { deps: d, calls } = deps({ env: { DATABASE_URL: DB, COUNTS_TOKEN: "s3cret" } });
    const base = d.fetch;
    d.fetch = (async (input: RequestInfo | URL, init?: RequestInit) =>
      hostOf(String(input)) === DB_HOST
        ? (calls.push({ url: String(input), init }), new Response(JSON.stringify({ results: [{ rows }] })))
        : base(input, init)) as typeof fetch;
    const ask = (auth?: string, q = "") =>
      handleCounts(new Request(`https://mirli.app/api/counts${q}`, { headers: auth ? { authorization: auth } : {} }), d);

    expect((await ask()).status).toBe(401);
    expect((await ask("Bearer wrong")).status).toBe(401);
    expect((await ask("Bearer s3cret", "?since=yesterday")).status).toBe(400);
    expect(calls).toHaveLength(0);

    const ok = await ask("Bearer s3cret", "?since=2026-11-01");
    expect(ok.status).toBe(200);
    expect(await ok.json()).toEqual({ rows: [{ ...rows[0], count: 41 }] });
    expect(JSON.parse(String(calls[0]!.init!.body)).queries[0].params).toEqual(["2026-11-01"]);

    const off = deps({ env: { DATABASE_URL: DB } });
    expect((await handleCounts(new Request("https://mirli.app/api/counts", { headers: { authorization: "Bearer x" } }), off.deps)).status).toBe(404);
  });
});

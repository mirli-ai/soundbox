/**
 * The voice worker Mirli starts itself (calls/bundledWorker.ts), against a
 * stand-in `live/voice` folder: no GPU, no models, no network.
 */

import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { buildApp } from "../src/app.js";
import { BundledWorker, type BundledWorkerOptions } from "../src/calls/bundledWorker.js";
import { Config } from "../src/config.js";

const WORKER = `
import http from "node:http";
process.on("disconnect", () => process.exit(0));
if (process.env.TEST_FAIL) { console.error("tts: out of memory"); process.exit(1); }
http.createServer((req, res) => res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(
  { pid: process.pid, sounds: process.env.MIRLI_SOUNDS_DIR, log: process.env.SPIKE_RUN_LOG, secret: process.env.MIRLI_CALL_SECRET },
))).listen(Number(process.env.MIRLI_LIVE_PORT), "127.0.0.1");
`;

const freePort = () => new Promise<number>((r) => {
  const s = createServer().listen(0, "127.0.0.1", () => { const { port } = s.address() as AddressInfo; s.close(() => r(port)); });
});
const up = (url: string) => fetch(url).then((r) => r.ok, () => false);

let dir: string;
let voiceUrl: string;
let worker: BundledWorker;
const make = (over: Partial<BundledWorkerOptions> = {}) => (worker = new BundledWorker({
  voiceUrl, secret: "s3cret", dir, env: { ...process.env, MIRLI_CALL_VOICE_URL: undefined }, platform: "win32",
  hasCuda: () => true, missing: async () => [], hfToken: () => null,
  paths: () => ({ root: dir, sounds: join(dir, "my-sounds"), models: join(dir, "models") }),
  startTimeoutMs: 15_000, ...over,
}));

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "mirli-worker-"));
  await mkdir(join(dir, "node_modules", "ws"), { recursive: true });
  await writeFile(join(dir, "server.mjs"), WORKER);
  voiceUrl = `http://127.0.0.1:${await freePort()}`;
});
afterEach(async () => {
  await worker?.stop();
  await rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});

describe("the bundled voice worker", () => {
  it("says what it can do on this machine", async () => {
    expect((await make().status()).state).toBe("stopped");
    expect((await make({ platform: "linux" }).status()).state).toBe("unsupported");
    expect((await make({ hasCuda: () => false }).status()).state).toBe("unsupported");
    expect((await make({ dir: join(dir, "nope") }).status()).state).toBe("absent");
    // Someone who names a worker runs it themselves.
    expect((await make({ env: { MIRLI_CALL_VOICE_URL: voiceUrl } }).status()).state).toBe("absent");
  });

  it("starts once for calls placed together, with the profile's sounds and no transcript log, and stops when idle", async () => {
    const w = make();
    await Promise.all([w.ensureRunning(), w.ensureRunning()]);
    const seen = await (await fetch(voiceUrl)).json();
    expect(seen).toMatchObject({ sounds: join(dir, "my-sounds"), log: "off", secret: "s3cret" });
    await w.ensureRunning();
    expect((await (await fetch(voiceUrl)).json()).pid).toBe(seen.pid);
    expect((await w.status()).state).toBe("running");

    expect(await w.maybeAutoStop(0)).toBe(false);
    expect(await w.maybeAutoStop(10)).toBe(false);
    const later = vi.spyOn(Date, "now").mockReturnValue(Date.now() + 11 * 60_000);
    expect(await w.maybeAutoStop(10)).toBe(true);
    later.mockRestore();
    expect(await up(voiceUrl)).toBe(false);
    expect((await w.status()).state).toBe("stopped");
  });

  it("leaves a worker someone else started alone", async () => {
    const theirs = make();
    await theirs.ensureRunning();
    const ours = new BundledWorker({ voiceUrl, secret: "x", dir, env: {}, platform: "win32", hasCuda: () => true, missing: async () => [], hfToken: () => null, paths: () => ({ root: dir, sounds: dir, models: dir }) });
    await ours.ensureRunning();
    await ours.stop();
    expect(await up(voiceUrl)).toBe(true);
  });

  it("reports why a start failed", async () => {
    const w = make({ env: { ...process.env, MIRLI_CALL_VOICE_URL: undefined, TEST_FAIL: "1" } });
    await expect(w.ensureRunning()).rejects.toThrow(/out of memory/);
    expect(await w.status()).toMatchObject({ state: "stopped", error: expect.stringMatching(/out of memory/) });
  });

  it("asks for setup while something is missing, then downloads every piece", async () => {
    const left = ["a", "b"];
    const w = make({ missing: async () => left.map((id) => ({ bytes: 100, fetch: async (p) => { p(0.5, "half"); left.splice(left.indexOf(id), 1); } })) });
    expect(await w.status()).toMatchObject({ state: "needs_setup", download_bytes: 200 });
    await expect(w.ensureRunning()).rejects.toMatchObject({ status: 409 });
    const seen: [number, string][] = [];
    await w.setup((f, m) => seen.push([f, m]), async () => {});
    expect(seen).toEqual([[0, "1 of 2"], [0.25, "1 of 2 · half"], [0.5, "2 of 2"], [0.75, "2 of 2 · half"]]);
    expect((await w.status()).state).toBe("stopped");
  });

  it("stays out of the Call API when a worker is named", async () => {
    const saved = { url: process.env.MIRLI_CALL_VOICE_URL, secret: process.env.MIRLI_CALL_SECRET };
    Object.assign(process.env, { MIRLI_CALL_VOICE_URL: voiceUrl, MIRLI_CALL_SECRET: "s3cret" });
    const data = await mkdtemp(join(tmpdir(), "mirli-worker-app-"));
    const app = buildApp(new Config(data), { serveUi: false });
    try {
      await app.ready();
      // MIRLI_CALL_VOICE_URL is set, so this server has no worker of its own: the old answers, unchanged.
      expect((await app.inject({ method: "GET", url: "/api/calls/status" })).json()).toMatchObject({ voice: false, worker: { state: "absent", setup_job: null } });
      expect((await app.inject({ method: "GET", url: "/api/calls/voices" })).statusCode).toBe(503);
    } finally {
      await app.close();
      await rm(data, { recursive: true, force: true });
      for (const [k, v] of [["MIRLI_CALL_VOICE_URL", saved.url], ["MIRLI_CALL_SECRET", saved.secret]] as const) {
        if (v === undefined) delete process.env[k]; else process.env[k] = v;
      }
    }
  });
});

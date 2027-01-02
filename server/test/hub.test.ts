import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { buildApp } from "../src/app.js";
import { Config } from "../src/config.js";
import { downloadToFile } from "../src/download.js";
import { ModelError } from "../src/errors.js";
import { classify } from "../src/failure.js";
import { downloadWeights as downloadImage, IMAGE_MODELS, type ImageModelSpec } from "../src/image/catalog.js";
import { AudioCppModel, CATALOG_EXTRA, MODELS, type ModelSpec, rglobMatcher } from "../src/models/audiocpp.js";
import {
  checkHubEndpoint,
  envProxyInForce,
  Hub,
  hubFetch,
  type HubEndpoint,
  HubUnreachableError,
  pinnedFiles,
  weightPins,
} from "../src/models/hub.js";
import { downloadWeights as downloadLlm, LLM_MODELS, TRANSLATION_MODEL, type LlmModelSpec, weightsPath } from "../src/models/llmCatalog.js";

const TOKEN = "hf_test_token";
const REPO = "acme/tiny-GGUF";
const REV = "a".repeat(40);
const WEIGHTS = Buffer.from("the real weights ".repeat(4000));
const CONFIG = Buffer.from('{"real": true}\n');
const sha256 = (b: Buffer) => createHash("sha256").update(b).digest("hex");
const gitOid = (b: Buffer) => createHash("sha1").update(`blob ${b.length}\0`).update(b).digest("hex");

interface Seen {
  host: string;
  path: string;
  auth: string | null;
  range: string | null;
}

type Handler = (req: IncomingMessage, res: ServerResponse) => void;

/** One local server standing in for a host. */
class FakeHost {
  seen: Seen[] = [];
  files = new Map<string, Buffer>();
  /** Takes the request before `files` does; return true when handled. */
  handler: ((...args: Parameters<Handler>) => boolean) | null = null;
  readonly server: Server;
  origin = "";

  constructor(readonly name: string) {
    this.server = createServer((req, res) => {
      const path = req.url ?? "/";
      this.seen.push({
        host: this.name,
        path,
        auth: req.headers.authorization ?? null,
        range: req.headers.range ?? null,
      });
      if (this.handler?.(req, res)) return;
      const file = this.files.get(path.split("?")[0]!);
      if (!file) return void res.writeHead(404).end();
      const from = Number(/^bytes=(\d+)-/.exec(req.headers.range ?? "")?.[1] ?? 0);
      const body = file.subarray(from);
      res.writeHead(from ? 206 : 200, {
        "content-length": body.length,
        etag: '"v1"',
        ...(from ? { "content-range": `bytes ${from}-${file.length - 1}/${file.length}` } : {}),
      });
      res.end(body);
    });
  }

  async start(): Promise<this> {
    await new Promise<void>((resolve) => this.server.listen(0, "127.0.0.1", resolve));
    this.origin = `http://127.0.0.1:${(this.server.address() as AddressInfo).port}`;
    return this;
  }

  async stop(): Promise<void> {
    this.server.closeAllConnections();
    await new Promise((resolve) => this.server.close(resolve));
  }
}

let dir: string;
let mirror: FakeHost;
let hf: FakeHost;
let cdn: FakeHost;
/** Hosts that fail the way a blocked one does. */
let down: Map<string, string>;

const realFetch = globalThis.fetch;
const env = (): HubEndpoint => ({ url: mirror.origin, from: "env" });

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "mirli-hub-"));
  mirror = await new FakeHost("mirror").start();
  hf = await new FakeHost("huggingface.co").start();
  cdn = await new FakeHost("cdn.test").start();
  down = new Map();
  // Names reach the local servers; anything not listed fails, so a test can't
  // touch the real network.
  vi.stubGlobal("fetch", (async (input: string, init?: RequestInit) => {
    const url = new URL(input);
    const code = down.get(url.host);
    if (code) throw Object.assign(new TypeError("fetch failed"), { cause: Object.assign(new Error(code), { code }) });
    const to = { "huggingface.co": hf.origin, "cdn.test": cdn.origin }[url.host];
    if (!to && url.hostname !== "127.0.0.1") throw new Error(`unexpected request to ${url.host}`);
    return realFetch(to ? to + url.pathname + url.search : input, init);
  }) as typeof fetch);
  weightPins()[REPO] = {
    revision: REV,
    files: {
      "config.json": [CONFIG.length, `git:${gitOid(CONFIG)}`],
      "tiny.gguf": [WEIGHTS.length, `sha256:${sha256(WEIGHTS)}`],
    },
  };
});

afterEach(async () => {
  delete weightPins()[REPO];
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  await Promise.all([mirror, hf, cdn].map((h) => h.stop()));
  await rm(dir, { recursive: true, force: true });
});

const everyone = () => [...mirror.seen, ...hf.seen, ...cdn.seen];
const serve = (host: FakeHost, path: string, body: Buffer, revision = REV) =>
  host.files.set(`/${REPO}/resolve/${revision}/${path}`, body);

const llm: LlmModelSpec = { ...LLM_MODELS[0]!, id: "tiny", hf_repo: REPO, filename: "tiny.gguf", size_bytes: WEIGHTS.length };
const audioSpec = (over: Partial<ModelSpec> = {}): ModelSpec => ({
  ...MODELS[0]!,
  id: "tiny-audio",
  hf_repo: REPO,
  weights_glob: ["config.json", "*.gguf"],
  audiocpp_package_id: null,
  audiocpp_target_dir: "Tiny",
  audiocpp_strip_prefix: null,
  ...over,
});
/** huggingface.co's listing of the repo. */
const listing = () =>
  Buffer.from(
    JSON.stringify([
      { type: "file", path: "config.json", size: CONFIG.length, oid: gitOid(CONFIG) },
      { type: "file", path: "tiny.gguf", size: WEIGHTS.length, oid: "b".repeat(40), lfs: { oid: sha256(WEIGHTS), size: WEIGHTS.length, pointerSize: 130 } },
    ]),
  );
const LIST_PATH = `/api/models/${REPO}/tree/main`;

describe("the mirror address", () => {
  it("is reduced to its origin", () => {
    expect(checkHubEndpoint(" https://hf-mirror.example/ ", "settings")).toBe("https://hf-mirror.example");
    expect(checkHubEndpoint("http://10.0.0.5:8081", "env")).toBe("http://10.0.0.5:8081");
  });

  it.each(["hf-mirror.example", "ftp://x.example", "file:///etc", "https://u:p@x.example", "https://x.example/path", "https://x.example?a=1"])(
    "refuses %s",
    (value) => {
      for (const from of ["settings", "env"] as const) expect(() => checkHubEndpoint(value, from)).toThrow(ModelError);
    },
  );

  it("refuses a private host from Settings unless it is listed", () => {
    for (const host of ["http://127.0.0.1:1", "http://169.254.169.254", "http://192.168.1.4", "http://localhost", "http://[::1]"]) {
      expect(() => checkHubEndpoint(host, "settings")).toThrow(/private or local/);
    }
    vi.stubEnv("MIRLI_IMPORT_PRIVATE_HOSTS", "192.168.1.4");
    expect(checkHubEndpoint("http://192.168.1.4", "settings")).toBe("http://192.168.1.4");
  });

  it("treats huggingface.co itself as no mirror", () => {
    expect(new Hub({ url: "https://huggingface.co/", from: "env" }, TOKEN).mirror).toBeNull();
  });
});

describe("the setting", () => {
  const CSRF = { "x-soundbox": "1" };

  it("is blank by default, wins over HF_ENDPOINT, and is kept", () => {
    vi.stubEnv("HF_ENDPOINT", "");
    const config = new Config(dir);
    expect(config.settings.hf_endpoint).toBe("");
    expect(config.settings.effectiveHubEndpoint()).toBeNull();
    vi.stubEnv("HF_ENDPOINT", "https://env.example");
    expect(config.settings.effectiveHubEndpoint()).toEqual({ url: "https://env.example", from: "env" });
    config.updateSettings({ hf_endpoint: "https://set.example/" });
    expect(new Config(dir).settings.effectiveHubEndpoint()).toEqual({ url: "https://set.example", from: "settings" });
  });

  it("is checked by the API, reaches the models, and clears with an empty string", async () => {
    vi.stubEnv("HF_ENDPOINT", "");
    const app = buildApp(new Config(dir), { serveUi: false });
    try {
      const patch = (hf_endpoint: string) =>
        app.inject({ method: "PATCH", url: "/api/settings", headers: CSRF, payload: { hf_endpoint } });
      const model = app.soundbox.models.get(MODELS[0]!.id) as AudioCppModel;
      expect((await patch("http://169.254.169.254")).statusCode).toBe(400);
      expect(model.hubEndpoint).toBeNull();
      expect((await patch("https://set.example/")).json().hf_endpoint).toBe("https://set.example");
      expect(model.hubEndpoint).toEqual({ url: "https://set.example", from: "settings" });
      expect((await patch("")).json().hf_endpoint).toBe("");
      expect(model.hubEndpoint).toBeNull();
    } finally {
      await app.close();
    }
  });

  it("is locked where the host is not the user's", async () => {
    vi.stubEnv("HF_ENDPOINT", "");
    vi.stubEnv("MIRLI_SANDBOXED", "1");
    const app = buildApp(new Config(dir), { serveUi: false });
    try {
      const res = await app.inject({ method: "PATCH", url: "/api/settings", headers: CSRF, payload: { hf_endpoint: "https://x.example" } });
      expect(res.json().hf_endpoint).toBe("");
    } finally {
      await app.close();
    }
  });
});

describe("downloading from a mirror", () => {
  it("fetches the pinned commit and never contacts huggingface.co", async () => {
    serve(mirror, "tiny.gguf", WEIGHTS);
    await downloadLlm(dir, llm, TOKEN, undefined, env());
    expect(await readFile(weightsPath(dir, llm))).toEqual(WEIGHTS);
    expect(mirror.seen.map((s) => s.path)).toEqual([`/${REPO}/resolve/${REV}/tiny.gguf`]);
    expect(hf.seen).toEqual([]);
  });

  it("works from the setting, through the private-address guard", async () => {
    vi.stubEnv("MIRLI_IMPORT_PRIVATE_HOSTS", "127.0.0.1");
    serve(mirror, "tiny.gguf", WEIGHTS);
    await downloadLlm(dir, llm, TOKEN, undefined, { url: mirror.origin, from: "settings" });
    expect(await readFile(weightsPath(dir, llm))).toEqual(WEIGHTS);
  });

  it("refuses a redirect from the setting's mirror to a private address", async () => {
    vi.stubEnv("MIRLI_IMPORT_PRIVATE_HOSTS", "127.0.0.1");
    mirror.handler = (_req, res) => {
      res.writeHead(302, { location: "http://169.254.169.254/latest/meta-data" }).end();
      return true;
    };
    await expect(downloadLlm(dir, llm, null, undefined, { url: mirror.origin, from: "settings" })).rejects.toThrow(
      /169\.254\.169\.254 is a private or local address/,
    );
  });

  it("continues a dropped transfer", async () => {
    serve(mirror, "tiny.gguf", WEIGHTS);
    let first = true;
    mirror.handler = (_req, res) => {
      if (!first) return false;
      first = false;
      res.writeHead(200, { "content-length": WEIGHTS.length, etag: '"v1"' });
      res.write(WEIGHTS.subarray(0, 20_000), () => setTimeout(() => res.destroy(), 50));
      return true;
    };
    await downloadLlm(dir, llm, null, undefined, env());
    expect(await readFile(weightsPath(dir, llm))).toEqual(WEIGHTS);
    expect(mirror.seen[1]?.range).toMatch(/^bytes=[1-9]\d*-$/);
  });

  it("removes a file of the right size with the wrong SHA-256", async () => {
    serve(mirror, "tiny.gguf", Buffer.alloc(WEIGHTS.length, 1));
    await expect(downloadLlm(dir, llm, null, undefined, env())).rejects.toThrow(/corrupt: its SHA-256/);
    expect(existsSync(weightsPath(dir, llm))).toBe(false);
    expect(existsSync(`${weightsPath(dir, llm)}.part`)).toBe(false);
  });

  it("checks an artwork model the same way", async () => {
    const spec: ImageModelSpec = {
      ...IMAGE_MODELS[0]!,
      id: "tiny-image",
      hf_repo: REPO,
      files: [{ flag: "-m", path: "tiny.gguf", size_bytes: WEIGHTS.length }],
    };
    serve(mirror, "tiny.gguf", Buffer.alloc(WEIGHTS.length, 1));
    await expect(downloadImage(dir, spec, null, undefined, env())).rejects.toThrow(/corrupt/);
    serve(mirror, "tiny.gguf", WEIGHTS);
    await downloadImage(dir, spec, null, undefined, env());
  });

  it("installs an audio package itself, checking git-stored files too", async () => {
    const installPackage = vi.fn();
    const model = new AudioCppModel(audioSpec({ audiocpp_package_id: "tiny" }), dir, TOKEN, dir, { installPackage } as never);
    model.hubEndpoint = env();
    serve(mirror, "tiny.gguf", WEIGHTS);
    serve(mirror, "config.json", Buffer.from('{"real": fals}\n'));
    await expect(model.download()).rejects.toThrow(/corrupt: its git blob id/);
    serve(mirror, "config.json", CONFIG);
    await model.download();
    expect(await readFile(join(dir, "Tiny", "config.json"))).toEqual(CONFIG);
    // audio.cpp would trust the mirror's own digests.
    expect(installPackage).not.toHaveBeenCalled();
    expect(mirror.seen.some((s) => s.path.startsWith("/api/"))).toBe(false);
  });

  it("stops an audio package's transfer, and its listing, when cancelled", async () => {
    const pinned = new AudioCppModel(audioSpec(), dir, null, dir);
    const custom = new AudioCppModel(audioSpec({ source: "custom" }), dir, null, dir);
    for (const [model, host] of [[pinned, mirror], [custom, hf]] as const) {
      model.hubEndpoint = env();
      const stop = new AbortController();
      // Never answers: only the signal can end the request.
      host.handler = () => {
        setTimeout(() => stop.abort(), 20);
        return true;
      };
      await expect(model.download(undefined, stop.signal)).rejects.toThrow(/abort/i);
      expect(host.seen).toHaveLength(1);
    }
  });

  it("takes an unpinned model's digests from huggingface.co, not the mirror", async () => {
    const model = new AudioCppModel(audioSpec({ source: "custom" }), dir, TOKEN, dir);
    model.hubEndpoint = env();
    hf.files.set(LIST_PATH, listing());
    const fake = Buffer.alloc(WEIGHTS.length, 1);
    serve(mirror, "config.json", CONFIG, "main");
    serve(mirror, "tiny.gguf", fake, "main");
    await expect(model.download()).rejects.toThrow(/corrupt: its SHA-256/);
    expect(mirror.seen.some((s) => s.path.startsWith("/api/"))).toBe(false);
    serve(mirror, "tiny.gguf", WEIGHTS, "main");
    await model.download();
  });

  it("refuses an unpinned model when huggingface.co can't be asked", async () => {
    const model = new AudioCppModel(audioSpec({ source: "custom" }), dir, null, dir);
    model.hubEndpoint = env();
    down.set("huggingface.co", "ENOTFOUND");
    await expect(model.download()).rejects.toThrow(/no checksum for acme\/tiny-GGUF/);
    expect(mirror.seen).toEqual([]);
  });

  it("says what the mirror answered", async () => {
    await expect(downloadLlm(dir, llm, TOKEN, undefined, env())).rejects.toThrow(/mirror at .* answered HTTP 404 for tiny\.gguf/);
    mirror.handler = (_req, res) => !!res.writeHead(403).end();
    const exc = await downloadLlm(dir, llm, TOKEN, undefined, env()).catch((e: Error) => e);
    expect(String(exc)).toMatch(/answered HTTP 403.*doesn't send your access token/);
    expect(classify(String(exc))).toBe("hf_gated");
  });
});

describe("the Hugging Face token", () => {
  const redirect = (from: FakeHost, location: string) => {
    from.handler = (req, res) => {
      if (req.url?.startsWith("/back")) return false;
      res.writeHead(302, { location }).end();
      return true;
    };
  };

  it("goes to huggingface.co and not to the host it redirects to", async () => {
    redirect(hf, "https://cdn.test/blob");
    cdn.files.set("/blob", WEIGHTS);
    await downloadLlm(dir, llm, TOKEN);
    expect(hf.seen.map((s) => s.auth)).toEqual([`Bearer ${TOKEN}`]);
    expect(cdn.seen.map((s) => s.auth)).toEqual([null]);
  });

  it("does not come back after leaving huggingface.co", async () => {
    redirect(hf, "https://cdn.test/hop");
    redirect(cdn, "https://huggingface.co/back");
    hf.files.set("/back", WEIGHTS);
    await downloadLlm(dir, llm, TOKEN);
    expect(everyone().map((s) => [s.host, s.auth])).toEqual(
      expect.arrayContaining([["huggingface.co", `Bearer ${TOKEN}`], ["cdn.test", null], ["huggingface.co", null]]),
    );
  });

  it("is dropped on a downgrade to http", async () => {
    redirect(hf, "http://huggingface.co/back");
    hf.files.set("/back", WEIGHTS);
    await downloadLlm(dir, llm, TOKEN);
    expect(hf.seen.map((s) => s.auth)).toEqual([`Bearer ${TOKEN}`, null]);
  });

  it("never reaches a mirror, or huggingface.co by way of one", async () => {
    redirect(mirror, "https://huggingface.co/back");
    hf.files.set("/back", WEIGHTS);
    await downloadLlm(dir, llm, TOKEN, undefined, env());
    expect(everyone()).toHaveLength(2);
    expect(everyone().every((s) => s.auth === null)).toBe(true);
  });

  it("is stripped even when a caller sets it by hand", async () => {
    mirror.files.set("/x", CONFIG);
    await hubFetch(env())(`${mirror.origin}/x`, { headers: { Authorization: `Bearer ${TOKEN}` } });
    expect(mirror.seen[0]?.auth).toBeNull();
  });

  it("does not follow the listing's next page to another host", async () => {
    hf.handler = (_req, res) => {
      res.writeHead(200, { "content-type": "application/json", link: '<https://cdn.test/page2>; rel="next"' }).end("[]");
      return true;
    };
    cdn.files.set("/page2", listing());
    serve(hf, "x", CONFIG);
    await new AudioCppModel(audioSpec({ weights_glob: ["none"] }), dir, TOKEN, dir).download().catch(() => {});
    expect(hf.seen[0]?.auth).toBe(`Bearer ${TOKEN}`);
    expect(cdn.seen.map((s) => s.auth)).toEqual([null]);
  });
});

describe("a host that can't be reached", () => {
  const once = (endpoint: HubEndpoint | null) => {
    const hub = new Hub(endpoint, TOKEN);
    return downloadToFile(hub.url(REPO, REV, "tiny.gguf"), join(dir, "out.gguf"), {
      ...hub.request(null),
      retry: { attempts: 1 },
    }).catch((e: unknown) => e as Error);
  };

  it.each(["ECONNREFUSED", "ENOTFOUND", "UND_ERR_CONNECT_TIMEOUT", "ECONNRESET", "UNABLE_TO_VERIFY_LEAF_SIGNATURE"])(
    "names the setting on %s, and tries no other host",
    async (code) => {
      down.set("huggingface.co", code);
      const exc = await once(null);
      expect(exc).toBeInstanceOf(HubUnreachableError);
      expect(exc).toHaveProperty("message", expect.stringMatching(/Could not reach huggingface\.co .*Download mirror.*HF_ENDPOINT/));
      expect(classify((exc as Error).message)).toBe("hf_unreachable");
      expect(everyone()).toEqual([]);
    },
  );

  it("does so for an audio model's listing", async () => {
    down.set("huggingface.co", "ENOTFOUND");
    await expect(new AudioCppModel(audioSpec(), dir, null, dir).download()).rejects.toThrow(/Download mirror/);
  });

  it("does so when audio.cpp's own installer could not connect", async () => {
    const installPackage = vi.fn().mockRejectedValue(
      new ModelError("audio.cpp could not install tiny: could not connect to huggingface.co (connection failed)"),
    );
    const model = new AudioCppModel(audioSpec({ audiocpp_package_id: "tiny" }), dir, null, dir, { installPackage } as never);
    await expect(model.download()).rejects.toThrow(/Download mirror/);
  });

  it("does so when nothing answers in time", async () => {
    hf.handler = () => true;
    await expect(hubFetch(null, 100)("https://huggingface.co/x")).rejects.toThrow(/ETIMEDOUT.*Download mirror/);
  });

  it("points at the mirror when that is what failed", async () => {
    await mirror.stop();
    const exc = (await once(env())) as Error;
    await mirror.start();
    expect(exc.message).toMatch(/Could not reach 127\.0\.0\.1:\d+ \(ECONNREFUSED\), used by the download mirror.*HF_ENDPOINT/);
    expect(hf.seen).toEqual([]);
  });

  it.each([401, 403, 404])("does not suggest a mirror for HTTP %i", async (status) => {
    hf.handler = (_req, res) => !!res.writeHead(status).end();
    const exc = (await once(null)) as Error;
    expect(exc.message).toContain(`HTTP ${status}`);
    expect(exc.message).not.toMatch(/mirror/i);
  });
});

describe("weight_pins.json", () => {
  it("has a digest for every file the shipped catalogues download", () => {
    for (const spec of [...MODELS, ...CATALOG_EXTRA]) {
      const files = pinnedFiles(spec.hf_repo)?.files ?? [];
      for (const glob of spec.weights_glob.filter((g) => !g.includes("*"))) {
        expect(files.some((f) => rglobMatcher([glob])(f.path)), `${spec.id}: ${glob}. Run server/scripts/pin-weights.ts`).toBe(true);
      }
      expect(files.some((f) => rglobMatcher(spec.weights_glob)(f.path)), spec.id).toBe(true);
    }
    // Gated: Hugging Face hides its digests from a request without a token.
    const gated = "stabilityai/stable-diffusion-3.5-medium";
    expect(pinnedFiles(gated)).toBeNull();
    const exact = [
      ...[...LLM_MODELS, TRANSLATION_MODEL].map((m) => ({ repo: m.hf_repo, path: m.filename, size: m.size_bytes })),
      ...IMAGE_MODELS.flatMap((m) => m.files.map((f) => ({ repo: m.hf_repo, path: f.path, size: f.size_bytes }))),
    ];
    for (const { repo, path, size } of exact.filter((e) => e.repo !== gated)) {
      const file = pinnedFiles(repo)?.files.find((f) => f.path === path);
      expect(file, `${repo}/${path}`).toMatchObject({ size });
      expect(file!.sha256).toMatch(/^[0-9a-f]{64}$/);
    }
    for (const [repo, { revision, files }] of Object.entries(weightPins())) {
      if (repo === REPO) continue;
      expect(revision).toMatch(/^[0-9a-f]{40}$/);
      for (const [, digest] of Object.values(files)) expect(digest).toMatch(/^(sha256:[0-9a-f]{64}|git:[0-9a-f]{40})$/);
    }
  });
});

describe("envProxyInForce", () => {
  it("needs both a proxy and Node's switch for it", () => {
    expect(envProxyInForce({ HTTPS_PROXY: "http://p:1" })).toBe(false);
    expect(envProxyInForce({ NODE_USE_ENV_PROXY: "1" })).toBe(false);
    expect(envProxyInForce({ NODE_USE_ENV_PROXY: "1", https_proxy: "http://p:1" })).toBe(true);
    expect(envProxyInForce({ NODE_OPTIONS: "--use-env-proxy", HTTPS_PROXY: "http://p:1" })).toBe(true);
  });
});

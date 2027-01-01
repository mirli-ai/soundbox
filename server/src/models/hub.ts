/**
 * Where model files on Hugging Face are fetched from.
 *
 * Normally huggingface.co. Where that is blocked (mainland China, some company
 * networks) the user can name a mirror, in Settings or with Hugging Face's own
 * `HF_ENDPOINT` variable, and every model file then comes from there. Mirli
 * never picks a mirror itself.
 *
 * Two rules hold whatever the mirror does:
 *
 * - The token goes to huggingface.co only. `hubFetch` follows redirects itself
 *   and drops the token at the first hop to any other origin.
 * - A mirror is not asked what a file should hash to. The digest comes from
 *   `weight_pins.json`, or for a model added in custom.json from
 *   huggingface.co; with neither, the download is refused.
 */

import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  assertHostAllowed,
  BlockedAddressError,
  guardedFetch,
} from "../audiobook/import/net-guard.js";
import { ModelError } from "../errors.js";

export const HUB_ORIGIN = "https://huggingface.co";

/** How the setting is named in messages. */
export const MIRROR_SETTING = "Settings > Models & engines > Download mirror";

const MAX_REDIRECTS = 10;
/** How long one hop may take to answer with headers. */
const HEADERS_TIMEOUT_MS = 30_000;

/** A mirror as configured, not yet checked. */
export interface HubEndpoint {
  url: string;
  from: "settings" | "env";
}

/** One file and what it has to be. An LFS file is known by its SHA-256; a
 *  small file kept in git itself by its git blob id. */
export interface HubFile {
  path: string;
  size: number;
  sha256: string | null;
  gitOid: string | null;
}

/** A host that could not be reached: DNS, connection, TLS or no answer. Never
 *  an HTTP status. `cause` is the socket error, which is what makes the
 *  downloader try again. */
export class HubUnreachableError extends ModelError {
  constructor(message: string, cause: unknown) {
    super(message);
    this.name = "HubUnreachableError";
    this.cause = cause;
  }
}

/* ---------------------------------------------------------------- address */

/**
 * A mirror address, checked and reduced to its origin. Throws `ModelError`.
 *
 * One typed into Settings came through the API, so like a URL import it may
 * only name a public host unless `MIRLI_IMPORT_PRIVATE_HOSTS` lists it.
 * `HF_ENDPOINT` is set by whoever runs the server and may name any host.
 */
export function checkHubEndpoint(value: string, from: HubEndpoint["from"]): string {
  const name = from === "env" ? "HF_ENDPOINT" : "Download mirror";
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    throw new ModelError(`${name} isn't a web address. Use one like https://mirror.example.com.`);
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new ModelError(`${name} has to start with http:// or https://.`);
  }
  if (url.username || url.password) {
    throw new ModelError(`${name} can't contain a user name or password.`);
  }
  if (url.pathname !== "/" || url.search || url.hash) {
    throw new ModelError(`${name} has to be a host only, with no path: ${url.origin}`);
  }
  if (from === "settings") {
    try {
      assertHostAllowed(url.hostname);
    } catch {
      throw privateAddress(url.hostname);
    }
  }
  return url.origin;
}

function privateAddress(host: string): ModelError {
  return new ModelError(
    `${host} is a private or local address, which Download mirror doesn't use. Set HF_ENDPOINT ` +
      `in the server's environment instead, or list the host in MIRLI_IMPORT_PRIVATE_HOSTS.`,
  );
}

/* ------------------------------------------------------------------ fetch */

function errorCode(exc: unknown): string {
  for (const e of [(exc as { cause?: unknown } | null)?.cause, exc]) {
    const code = (e as { code?: unknown } | null | undefined)?.code;
    if (typeof code === "string") return code;
  }
  return "";
}

function unreachable(host: string, mirror: HubEndpoint | null, exc: unknown, code: string): HubUnreachableError {
  const cause = Object.assign(new Error(code, { cause: exc }), { code });
  if (!mirror) {
    return new HubUnreachableError(
      `Could not reach ${host} (${code}). If this network blocks Hugging Face, set a mirror in ` +
        `${MIRROR_SETTING}, or in HF_ENDPOINT.`,
      cause,
    );
  }
  const where = mirror.from === "env" ? "HF_ENDPOINT" : MIRROR_SETTING;
  return new HubUnreachableError(
    `Could not reach ${host} (${code}), used by the download mirror. Check the address in ${where}.`,
    cause,
  );
}

/**
 * A `fetch` for Hugging Face and its mirrors.
 *
 * Redirects are followed here, one hop at a time. `Authorization` survives
 * only while every hop so far was huggingface.co over https; once dropped it
 * does not come back. A mirror from Settings goes through the URL-import
 * guard, so neither its DNS answer nor a redirect can reach a private address.
 */
export function hubFetch(mirror: HubEndpoint | null, timeoutMs = HEADERS_TIMEOUT_MS): typeof fetch {
  const guarded = mirror?.from === "settings" ? guardedFetch() : null;
  return (async (input: string | URL, init: RequestInit = {}) => {
    const headers = new Headers(init.headers);
    let url = new URL(String(input));
    for (let hop = 0; ; hop++) {
      if (url.protocol !== "http:" && url.protocol !== "https:") {
        throw new ModelError(`${url.host || url.href} can't be downloaded from: only http and https are used.`);
      }
      if (url.origin !== HUB_ORIGIN) headers.delete("authorization");
      const late = new AbortController();
      const timer = setTimeout(() => late.abort(), timeoutMs);
      let res: Response;
      try {
        res = await (guarded ?? fetch)(url.href, {
          ...init,
          headers,
          redirect: "manual",
          signal: init.signal ? AbortSignal.any([init.signal, late.signal]) : late.signal,
        });
      } catch (exc) {
        if (init.signal?.aborted) throw exc;
        if (late.signal.aborted) throw unreachable(url.host, mirror, exc, "ETIMEDOUT");
        if (exc instanceof BlockedAddressError) throw privateAddress(url.hostname);
        const code = errorCode(exc);
        // A code is a socket, DNS or TLS failure; an invalid header or address
        // is a mistake that a mirror won't fix.
        if (code && !/^(ERR_INVALID|UND_ERR_INVALID)/.test(code)) {
          throw unreachable(url.host, mirror, exc, code);
        }
        throw exc;
      } finally {
        clearTimeout(timer);
      }
      const location = [301, 302, 303, 307, 308].includes(res.status) ? res.headers.get("location") : null;
      if (!location) return res;
      await res.body?.cancel().catch(() => {});
      if (hop >= MAX_REDIRECTS) throw new ModelError(`${url.host} redirected too many times.`);
      url = new URL(location, url);
    }
  }) as typeof fetch;
}

/* ----------------------------------------------------------------- hashes */

interface Pins {
  [repo: string]: {
    /** The commit the files were read at. */
    revision: string;
    /** path → [size, "sha256:<hex>" or "git:<hex>"] */
    files: Record<string, [number, string]>;
  };
}

let pinCache: Pins | null = null;

/** Digests of every file the shipped catalogues download. Written by
 *  `server/scripts/pin-weights.ts`. */
export function weightPins(): Pins {
  if (pinCache) return pinCache;
  const here = dirname(fileURLToPath(import.meta.url));
  const local = join(here, "weight_pins.json");
  const path = existsSync(local) ? local : join(here, "..", "..", "src", "models", "weight_pins.json");
  pinCache = JSON.parse(readFileSync(path, "utf-8")) as Pins;
  return pinCache;
}

export interface HubFiles {
  revision: string;
  files: HubFile[];
}

export function pinnedFiles(repo: string): HubFiles | null {
  const pins = weightPins()[repo];
  if (!pins) return null;
  return {
    revision: pins.revision,
    files: Object.entries(pins.files).map(([path, [size, digest]]) => ({
      path,
      size,
      sha256: digest.startsWith("sha256:") ? digest.slice("sha256:".length) : null,
      gitOid: digest.startsWith("git:") ? digest.slice("git:".length) : null,
    })),
  };
}

/** Every file of `repo` with its size and digest, always from huggingface.co. */
export async function listHubFiles(
  repo: string,
  hfToken: string | null,
  signal?: AbortSignal,
): Promise<HubFile[]> {
  const get = hubFetch(null);
  const { listFiles } = await import("@huggingface/hub");
  const out: HubFile[] = [];
  for await (const file of listFiles({
    repo: { type: "model", name: repo },
    recursive: true,
    credentials: hfToken ? { accessToken: hfToken } : undefined,
    hubUrl: HUB_ORIGIN,
    fetch: signal ? (input, init) => get(input, { ...init, signal }) : get,
  })) {
    if (file.type !== "file") continue;
    // An LFS object id is the SHA-256 of the file's contents. Without one the
    // file is in git itself, and `oid` is its blob id.
    const sha256 = file.lfs?.oid && /^[0-9a-f]{64}$/i.test(file.lfs.oid) ? file.lfs.oid : null;
    const gitOid = !file.lfs && file.oid && /^[0-9a-f]{40}$/i.test(file.oid) ? file.oid : null;
    out.push({ path: file.path, size: file.lfs?.size ?? file.size ?? 0, sha256, gitOid });
  }
  return out;
}

/* -------------------------------------------------------------------- hub */

export class Hub {
  readonly origin: string;
  /** Null when downloads come from huggingface.co itself. */
  readonly mirror: HubEndpoint | null;
  readonly fetch: typeof fetch;

  constructor(
    endpoint: HubEndpoint | null,
    private readonly hfToken: string | null,
  ) {
    const origin = endpoint ? checkHubEndpoint(endpoint.url, endpoint.from) : HUB_ORIGIN;
    this.origin = origin;
    this.mirror = origin === HUB_ORIGIN ? null : endpoint;
    this.fetch = hubFetch(this.mirror);
  }

  url(repo: string, revision: string, path: string): string {
    return `${this.origin}/${repo}/resolve/${revision}/${path}`;
  }

  /** What every file download from here passes to `downloadToFile`. */
  request(file: HubFile | null): {
    fetch: typeof fetch;
    headers: Record<string, string>;
    expectedSha256: string | null;
    expectedGitOid: string | null;
  } {
    return {
      fetch: this.fetch,
      headers: this.hfToken && !this.mirror ? { Authorization: `Bearer ${this.hfToken}` } : {},
      expectedSha256: file?.sha256 ?? null,
      expectedGitOid: file?.gitOid ?? null,
    };
  }

  /** Words a mirror's refusal. Does nothing when there is no mirror, where the
   *  caller has its own message about the licence and the token. */
  checkMirrorResponse(resp: Response, path: string): void {
    if (resp.ok || !this.mirror) return;
    throw new ModelError(
      `The download mirror at ${this.origin} answered HTTP ${resp.status} for ${path}.` +
        (resp.status === 401 || resp.status === 403
          ? " Mirli doesn't send your access token to a mirror."
          : ""),
    );
  }

  /**
   * The files of `repo` and what each must hash to, when a mirror serves them.
   * `usePins` is false for a model added in custom.json, whose files the pins
   * may cover only in part.
   */
  async verifiedFiles(repo: string, usePins: boolean, signal?: AbortSignal): Promise<HubFiles> {
    const pinned = usePins ? pinnedFiles(repo) : null;
    if (pinned) return pinned;
    try {
      return { revision: "main", files: await listHubFiles(repo, this.hfToken, signal) };
    } catch (exc) {
      if (!(exc instanceof HubUnreachableError)) throw exc;
      throw new ModelError(
        `Can't check files from ${this.origin}: Mirli has no checksum for ${repo}, and ` +
          `huggingface.co, which has one, can't be reached. A mirror's own checksum isn't trusted.`,
      );
    }
  }

  /**
   * One file by exact path. Null means nothing is known to check it against,
   * which is allowed from huggingface.co only.
   */
  async file(repo: string, path: string, usePins: boolean): Promise<{ revision: string; file: HubFile | null }> {
    const known = this.mirror
      ? await this.verifiedFiles(repo, usePins)
      : usePins
        ? pinnedFiles(repo)
        : null;
    const file = known?.files.find((f) => f.path === path) ?? null;
    if (this.mirror) this.requireDigest(repo, path, file);
    return { revision: file ? known!.revision : "main", file };
  }

  requireDigest(repo: string, path: string, file: HubFile | null): void {
    if (file?.sha256 || file?.gitOid) return;
    throw new ModelError(`No checksum is known for ${repo}/${path}, so it can't come from a mirror.`);
  }
}

/**
 * Whether Node was started with its own proxy support on. Node's `fetch`
 * ignores HTTPS_PROXY otherwise. audio.cpp's downloader never reads it, so
 * with a proxy in force Mirli does the transfer itself.
 */
export function envProxyInForce(env: NodeJS.ProcessEnv = process.env): boolean {
  const on =
    env.NODE_USE_ENV_PROXY === "1" ||
    /--use-env-proxy\b/.test([env.NODE_OPTIONS ?? "", ...process.execArgv].join(" "));
  return on && Boolean(env.HTTPS_PROXY || env.https_proxy);
}

/** Adds the setting's name to audio.cpp's own "could not connect" message. */
export function explainInstallerError(exc: unknown): unknown {
  if (!(exc instanceof ModelError) || exc instanceof HubUnreachableError) return exc;
  if (!/could not connect to|could not install .*(connection|timed out|SSL|TLS)/i.test(exc.message)) return exc;
  return new HubUnreachableError(
    `Could not reach huggingface.co. If this network blocks it, set a mirror in ${MIRROR_SETTING}, ` +
      `or in HF_ENDPOINT.\n\n(${exc.message})`,
    exc,
  );
}

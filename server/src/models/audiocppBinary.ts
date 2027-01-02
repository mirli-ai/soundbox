/**
 * Fetches and manages the `audiocpp_cli` binary itself.
 *
 * Every model Mirli runs goes through one native binary rather than a
 * pip-installable package, so this module is the auto-managed alternative to
 * "download it yourself and set MIRLI_AUDIOCPP_BIN": resolve OS + backend,
 * download the matching GitHub release asset, verify it, and cache it under
 * the data directory. `audiocpp.findBinary()` checks this managed location
 * before falling back to PATH, so an installed-via-CLI binary is picked up
 * automatically.
 */

import { spawn, spawnSync } from "node:child_process";
import { constants as fsConstants } from "node:fs";
import {
  access,
  chmod,
  copyFile,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rename,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, delimiter, dirname, join, sep } from "node:path";

import { defaultDataDir, getConfig } from "../config.js";
import { DownloadError, downloadToFile } from "../download.js";
import {
  checkRelease,
  releaseApiUrl,
  verifyAsset,
  type Release,
  type ReleaseAsset,
} from "./releaseInstall.js";
import { checkArgs, checkExecutable } from "../childProcess.js";
import { envVar } from "../env.js";
import { isWithin } from "../pathGuards.js";
import { explainBlocked } from "./appControl.js";
import {
  UNKNOWN_VERSION,
  VERSION_FLAG_SINCE,
  normalizeVersion,
  parseVersionOutput,
  predatesVersionFlag,
  type RuntimeVersion,
} from "./audiocppVersion.js";

export const GITHUB_REPO = "0xShug0/audio.cpp";
export const BINARY_NAME =
  process.platform === "win32" ? "audiocpp_cli.exe" : "audiocpp_cli";

/** Used when the caller doesn't pin a version. */
export const DEFAULT_VERSION = "latest";

/** Bring-your-own override: an absolute path to an audiocpp_cli the user
 *  installed themselves. Re-exported from `audiocpp.ts`, which is where the
 *  error messages that name it live. */
export const BIN_ENV = "MIRLI_AUDIOCPP_BIN";

/** How long a single HTTP call may take. Release metadata is small; the binary
 *  download itself streams with its own progress reporting below. */
const HTTP_TIMEOUT_MS = 30_000;

/** Raised for anything the user could plausibly fix (no matching asset,
 *  checksum mismatch, network). Message is written for a human. */
export class InstallError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InstallError";
  }
}

export type InstallProgressFn = (fraction: number, message: string) => void;

/**
 * Where a resolved binary came from. `null` when none was found.
 *
 * "managed" is our own install under `<data dir>/bin/audiocpp/<version>`;
 * "env" and "path" are the bring-your-own routes. Only a managed install has
 * a version we know, and only a managed install is ours to upgrade or delete.
 */
export type BinarySource = "managed" | "env" | "path";

export interface InstallStatus {
  installed: boolean;
  /** A managed install's release tag (`v0.9.7`, `release-0.6.1`); null for
   *  a binary of the user's own. */
  version: string | null;
  path: string | null;
  backend: string | null;
  source: BinarySource | null;
  /** The version the binary reports, normalized (`0.9.7`), whatever its
   *  source. Null when it can't say: see `older_than`. */
  runtime_version: string | null;
  /** Set when the binary predates `--version`: it is older than this. */
  older_than: string | null;
  /** The managed version that was active before the current one, kept on
   *  disk so an update never leaves the machine without a working runtime. */
  previous_version: string | null;
}

/**
 * `<data dir>/bin/audiocpp/` — sibling of `models/`, not inside it: this holds
 * an executable, not weights, and the two should be clearable independently
 * (deleting models shouldn't remove the runtime, and vice versa).
 */
function installRoot(): string {
  let root: string;
  try {
    // `base`, not `root`: the runtimes are shared by every profile — see
    // profiles.ts — so switching profile must not re-download a binary.
    root = getConfig().paths.base;
  } catch {
    // Config not constructed yet (tests, CLI before startup) — fall back to
    // the same default Config() would use, so a status check still works.
    root = defaultDataDir();
  }
  return join(root, "bin", "audiocpp");
}

/**
 * The directory a managed version lives in. `version` is a release tag that
 * came back from GitHub, or a name read from `active.json` or the install
 * root, so it is checked here, where it becomes a path, as well as where it
 * came in: a plain directory name, and a path that stays inside the root.
 * Exported for tests.
 */
export function versionDir(version: string): string {
  const root = installRoot();
  if (!isVersionDirName(version)) {
    throw new InstallError(`'${version}' is not a usable audio.cpp version directory name.`);
  }
  const dir = join(root, version);
  if (!isWithin(dir, root) || dirname(dir) !== root) {
    throw new InstallError(`audio.cpp version '${version}' would install outside ${root}.`);
  }
  return dir;
}

async function isFile(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isFile();
  } catch {
    return false;
  }
}

/**
 * Which managed version is in use, and which one it replaced.
 *
 * `install()` writes it once a new version has unpacked *and* run, so the
 * switch to an update is one atomic rename after the new binary has proved it
 * starts; until then the old one stays in force. Mtime order (below) was the
 * rule before this file existed and is still the fallback, so installs made
 * by older Mirli versions keep working without it. It is not good enough on
 * its own: audiocpp_server runs with its version directory as its working
 * directory, and anything it writes there makes an old version look new.
 */
const ACTIVE_FILE = "active.json";

interface ActivePointer {
  version: string;
  previous: string | null;
}

async function readActive(): Promise<ActivePointer | null> {
  try {
    const raw = JSON.parse(await readFile(join(installRoot(), ACTIVE_FILE), "utf-8")) as Partial<ActivePointer>;
    if (typeof raw.version !== "string" || !isVersionDirName(raw.version)) return null;
    const previous = typeof raw.previous === "string" && isVersionDirName(raw.previous) ? raw.previous : null;
    return { version: raw.version, previous };
  } catch {
    return null;
  }
}

/** A plain directory name: what `checkRelease()` admits as a tag, and never a
 *  path that could leave the install root. */
function isVersionDirName(name: string): boolean {
  return /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(name) && name !== "." && name !== "..";
}

async function writeActive(pointer: ActivePointer): Promise<void> {
  const file = join(installRoot(), ACTIVE_FILE);
  const tmp = `${file}.tmp`;
  await writeFile(tmp, JSON.stringify(pointer), "utf-8");
  await rename(tmp, file);
}

/** The managed version in use: the pointer's when its binary is there, else
 *  the most recently installed one. */
export async function activeVersion(): Promise<string | null> {
  const pointer = await readActive();
  if (pointer && (await isFile(join(versionDir(pointer.version), BINARY_NAME)))) return pointer.version;
  return (await installedVersions())[0] ?? null;
}

/** The binary of the managed version in use, if any. */
export async function findManagedBinary(): Promise<string | null> {
  const active = await readActive();
  if (active) {
    const candidate = join(versionDir(active.version), BINARY_NAME);
    if (await isFile(candidate)) return candidate;
  }
  for (const version of await installedVersions()) {
    const candidate = join(versionDir(version), BINARY_NAME);
    if (await isFile(candidate)) return candidate;
  }
  return null;
}

export async function installedVersions(): Promise<string[]> {
  const root = installRoot();
  let entries;
  try {
    entries = await readdir(root, { withFileTypes: true });
  } catch {
    return [];
  }
  const dirs: { name: string; mtime: number }[] = [];
  for (const entry of entries) {
    // A dot name is an install still being unpacked (see install()).
    if (!entry.isDirectory() || entry.name.startsWith(".")) continue;
    // Never a name versionDir() would refuse: those were not installed here.
    if (!isVersionDirName(entry.name)) continue;
    const dir = join(root, entry.name);
    if (!(await isFile(join(dir, BINARY_NAME)))) continue;
    dirs.push({ name: entry.name, mtime: (await stat(dir)).mtimeMs });
  }
  dirs.sort((a, b) => b.mtime - a.mtime);
  return dirs.map((d) => d.name);
}

/**
 * Whether *a* usable audiocpp_cli exists, managed or not.
 *
 * Resolves through the same `findBinary()` order generation uses, so someone
 * who set `MIRLI_AUDIOCPP_BIN` or ran `brew install audio-cpp` isn't told
 * the runtime is missing and pushed into downloading a second copy. Only a
 * managed install carries a version — an external binary's release tag isn't
 * ours to know, and inferring it from a directory name would be a guess
 * presented as fact.
 */
export async function status(): Promise<InstallStatus> {
  const binary = await findBinary();
  if (binary === null) {
    return {
      installed: false,
      version: null,
      path: null,
      backend: null,
      source: null,
      runtime_version: null,
      older_than: null,
      previous_version: null,
    };
  }
  const managed = isManagedPath(binary);
  const known = await runtimeVersion(binary);
  const pointer = managed ? await readActive() : null;
  return {
    installed: true,
    version: managed ? basename(join(binary, "..")) : null,
    path: binary,
    backend: detectBackend(),
    source: managed ? "managed" : binaryOverride() ? "env" : "path",
    runtime_version: known.version,
    older_than: known.older_than,
    previous_version: pointer?.previous ?? null,
  };
}

/* ---------------------------------------------------------------- versions */

const versionCache = new Map<string, Promise<RuntimeVersion>>();

/**
 * What version `binary` is, asked of the binary itself (`--version`, from
 * v0.7.3), so a copy of the user's own counts too. A managed install that
 * can't say falls back to the release tag its directory is named after.
 *
 * Cached per path, size and mtime: the answer only changes when the file
 * does, and model status asks for every catalog entry at once.
 */
export async function runtimeVersion(binary: string): Promise<RuntimeVersion> {
  let key: string;
  try {
    const st = await stat(binary);
    key = `${binary}|${st.size}|${st.mtimeMs}`;
  } catch {
    return UNKNOWN_VERSION;
  }
  let pending = versionCache.get(key);
  if (!pending) {
    pending = probeVersion(binary);
    versionCache.set(key, pending);
  }
  return await pending;
}

async function probeVersion(binary: string): Promise<RuntimeVersion> {
  const { code, output } = await runCapture(dirname(binary), basename(binary), ["--version"], 15_000);
  const reported = code === 0 ? parseVersionOutput(output) : null;
  if (reported) return { version: reported, older_than: null };
  const tag = isManagedPath(binary) ? normalizeVersion(basename(join(binary, ".."))) : null;
  if (tag) return { version: tag, older_than: null };
  if (predatesVersionFlag(output)) return { version: null, older_than: VERSION_FLAG_SINCE };
  return UNKNOWN_VERSION;
}

/**
 * Run the program `name` that sits in `dir`, from `dir`, and collect stdout
 * and stderr together. Never throws: a binary that will not start is an
 * answer here (code -1).
 *
 * The program is named relative to its own directory (`./audiocpp_cli`), with
 * that directory as the working directory, which is where these binaries
 * always ran from. So the program is one of the fixed binary names, and a
 * release tag from GitHub only ever picks the directory, after versionDir()
 * has checked it. No shell is involved. Exported for tests.
 */
export function runCapture(
  dir: string,
  name: string,
  args: readonly string[],
  timeoutMs: number,
): Promise<{ code: number; output: string; error?: unknown }> {
  return new Promise((resolve) => {
    let output = "";
    let child: ReturnType<typeof spawn>;
    try {
      if (name !== basename(name) || name === "." || name === "..") {
        throw new Error(`'${name}' is not a plain file name.`);
      }
      const program = checkExecutable(`.${sep}${name}`);
      child = spawn(program, checkArgs(args), {
        shell: false,
        windowsHide: true,
        stdio: ["ignore", "pipe", "pipe"],
        cwd: dir,
      });
    } catch (exc) {
      resolve({ code: -1, output: String(exc), error: exc });
      return;
    }
    const timer = setTimeout(() => child.kill(), timeoutMs);
    const collect = (chunk: Buffer) => {
      if (output.length < 16_384) output += chunk.toString("utf-8");
    };
    child.stdout?.on("data", collect);
    child.stderr?.on("data", collect);
    child.on("error", (exc) => {
      clearTimeout(timer);
      resolve({ code: -1, output: output + String(exc), error: exc });
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({ code: code ?? -1, output });
    });
  });
}

/** How long a "newest release" answer is reused. */
const LATEST_TTL_MS = 12 * 60 * 60 * 1000;
/** After a failed lookup (offline, rate limit), wait this long before asking
 *  again, so a page that polls the status does not hammer GitHub. */
const LATEST_RETRY_MS = 30 * 60 * 1000;
let latestCache: { at: number; tag: string | null; ok: boolean } | null = null;

/**
 * The newest audio.cpp release tag on GitHub, or null when it can't be read.
 * Never throws: the answer only decides whether to offer an update.
 */
export async function latestReleaseTag(now = Date.now()): Promise<string | null> {
  if (latestCache && now - latestCache.at < (latestCache.ok ? LATEST_TTL_MS : LATEST_RETRY_MS)) {
    return latestCache.tag;
  }
  try {
    const release = await getRelease(DEFAULT_VERSION);
    latestCache = { at: now, tag: release.tag_name ?? null, ok: true };
  } catch {
    latestCache = { at: now, tag: latestCache?.tag ?? null, ok: false };
  }
  return latestCache.tag;
}

/** Tests only: forget the cached newest release. */
export function _resetVersionCaches(): void {
  latestCache = null;
  versionCache.clear();
}

/** Whether `path` is one of ours, i.e. sits under the managed install root.
 *  Prefix comparison rather than a re-scan of `installedVersions()`: the
 *  question is only "did we put it there", and both sides come from `join()`
 *  so separators already agree. */
export function isManagedPath(path: string): boolean {
  const root = installRoot();
  return path === root || path.startsWith(root + sep);
}

/**
 * The path `MIRLI_AUDIOCPP_BIN` names, or null when it is unset or blank.
 *
 * When it is set it is the only place `findBinary()` looks, so a managed
 * install would never be used: callers that would install one first check
 * this, and say the variable is wrong instead.
 */
export function binaryOverride(): string | null {
  return (envVar(BIN_ENV) ?? "").trim() || null;
}

/**
 * Locate audiocpp_cli: explicit env var, then a `mirli model install
 * audiocpp`-managed install, then PATH.
 *
 * The managed dir is checked before PATH so a user who ran the installer
 * doesn't have a stray system-wide `audiocpp_cli` silently win instead.
 */
export async function findBinary(): Promise<string | null> {
  const override = binaryOverride();
  if (override) return (await isFile(override)) ? override : null;

  const managed = await findManagedBinary();
  if (managed) return managed;

  const onPath = await which(BINARY_NAME);
  if (onPath) return onPath;

  // A process this app spawns (e.g. via the Tauri desktop shell, or any
  // other launcher that doesn't source a login shell's rc files) often gets
  // a PATH that omits Homebrew entirely, even though `brew install
  // audio-cpp` — the documented macOS install path (docs/AUDIOCPP.md) — put
  // the binary right where PATH lookup should have found it. Check the
  // well-known Homebrew prefixes directly rather than make every launcher
  // responsible for propagating PATH correctly.
  if (process.platform === "darwin") {
    for (const prefix of ["/opt/homebrew/bin", "/usr/local/bin"]) {
      const candidate = join(prefix, BINARY_NAME);
      if (await isFile(candidate)) return candidate;
    }
  }

  return null;
}

/** `shutil.which` equivalent: PATH lookup honouring PATHEXT on Windows. */
async function which(name: string): Promise<string | null> {
  const exts =
    process.platform === "win32"
      ? (process.env.PATHEXT ?? ".EXE;.CMD;.BAT").split(";").filter(Boolean)
      : [""];
  for (const dir of (process.env.PATH ?? "").split(delimiter).filter(Boolean)) {
    for (const ext of exts) {
      const candidate = join(dir, name.toLowerCase().endsWith(ext.toLowerCase()) ? name : name + ext);
      if (await isFile(candidate)) return candidate;
    }
  }
  return null;
}

/* ---------------------------------------------------------- asset matching */

function platformTag(): string {
  if (process.platform === "win32") return "windows";
  if (process.platform === "darwin") return "macos";
  return "linux";
}

let _backendCache: string | null = null;

/**
 * Best-effort GPU backend guess, the same signal audiocpp.ts's generate-time
 * `backend()` uses, so "what did we install" and "what will we run with" don't
 * disagree.
 *
 * Deviation from the Python, which asked torch whether CUDA/MPS were
 * available. There is no torch in the Node backend (that was the point of
 * moving to audio.cpp), so this probes the environment directly: Apple silicon
 * always has Metal, and an `nvidia-smi` that runs and exits cleanly is the
 * cheapest reliable CUDA signal. Never fail here — a wrong guess costs speed,
 * an exception costs the install.
 */
export function detectBackend(): string {
  if (_backendCache !== null) return _backendCache;
  let result = "cpu";
  try {
    if (process.platform === "darwin") {
      result = "metal";
    } else {
      const probe = spawnSync("nvidia-smi", ["-L"], {
        timeout: 5_000,
        windowsHide: true,
        stdio: "ignore",
      });
      if (probe.status === 0) result = "cuda";
    }
  } catch {
    result = "cpu";
  }
  _backendCache = result;
  return result;
}

let _driverCudaCache: number | null | undefined;

/**
 * The newest CUDA version the installed NVIDIA driver supports, as
 * major + minor/100 (12.4 → 12.04), or null when it can't be read.
 *
 * Upstream publishes one CUDA build per toolkit (0.9.x: cuda12.4 and
 * cuda13.3), and a build newer than the driver fails to load its backend. The
 * header line is "CUDA Version: 12.4" on older drivers and "CUDA UMD Version:
 * 13.4" on newer ones.
 */
export function driverCudaVersion(): number | null {
  if (_driverCudaCache !== undefined) return _driverCudaCache;
  let result: number | null = null;
  try {
    const probe = spawnSync("nvidia-smi", [], { timeout: 5_000, windowsHide: true, encoding: "utf-8" });
    if (probe.status === 0) result = parseCudaVersion(probe.stdout ?? "");
  } catch {
    result = null;
  }
  _driverCudaCache = result;
  return result;
}

export function parseCudaVersion(nvidiaSmiOutput: string): number | null {
  const m = /CUDA (?:UMD )?Version:\s*(\d+)\.(\d+)/.exec(nvidiaSmiOutput);
  return m ? Number(m[1]) + Number(m[2]) / 100 : null;
}

/** The CUDA toolkit an asset was built against ("cuda12.4" → 12.04), or null
 *  for an asset whose name carries no version (0.6.x's "cuda-balance"). */
function assetCudaVersion(assetName: string): number | null {
  const m = /cuda(\d+)(?:\.(\d+))?/.exec(assetName.toLowerCase());
  return m ? Number(m[1]) + Number(m[2] ?? 0) / 100 : null;
}

/**
 * A tie-break in [0, 1) between CUDA builds that otherwise score the same:
 * the newest one the driver can run, or the oldest when the driver's version
 * is unknown (the most likely to load). A build newer than the driver gets 0.
 */
export function cudaPreference(assetName: string, driverCuda: number | null): number {
  const v = assetCudaVersion(assetName);
  if (v === null) return 0;
  if (driverCuda === null) return 0.5 - v / 1000;
  return v <= driverCuda ? 0.5 + v / 1000 : 0;
}

function archTag(): string {
  const machine = process.arch.toLowerCase();
  if (machine === "x64" || machine === "amd64" || machine === "x86_64") return "x64";
  if (machine === "arm64" || machine === "aarch64") return "arm64";
  return machine;
}

/**
 * Higher is a better match. 0 means "wrong platform, never pick this."
 *
 * Release asset naming isn't standardized across projects, so this matches on
 * substrings rather than a strict pattern.
 */
export function assetScore(
  assetName: string,
  platform: string,
  backend: string,
  arch: string,
): number {
  const name = assetName.toLowerCase();
  if (!matchesPlatform(name, platform)) return 0;
  // The CUDA runtime package is DLLs only — it ships no audiocpp_cli at all,
  // so picking it as the primary asset fails with "contains no audiocpp_cli".
  // It's fetched separately as a companion; see companionAsset().
  if (isRuntimeOnlyAsset(name)) return 0;
  // 0.9.x also publishes packages with no CLI in them: the C API libraries
  // (`-lib-`), server config examples, and a Linux CUDA build made for Colab
  // that ships audiocpp_server alone.
  if (/-lib-|server-config|colab/.test(name)) return 0;
  let score = 1;
  if (backend !== "cpu" && name.includes(backend)) score += 3;
  if (backend === "cpu" && name.includes("cpu")) score += 1;
  if (name.includes(arch)) score += 1;
  // Prefer the vendor's own recommended default among the CPU-profile
  // variants (fast/balance/portable): "balance" is AVX2 and runs on any
  // modern x86-64, where "fast" is built for the packager's CPU and can fault
  // on anything missing its SIMD extensions. Without this the choice comes
  // down to asset ordering, which is not a decision anyone made.
  if (name.includes("balance")) score += 1;
  return score;
}

/** Upstream names its Linux assets after the distribution ("ubuntu-x64")
 *  rather than the OS. */
function matchesPlatform(name: string, platform: string): boolean {
  if (name.includes(platform)) return true;
  if (platform === "windows") return name.includes(".exe") || name.includes("win");
  if (platform === "linux") return name.includes("ubuntu");
  return false;
}

/** A package that carries shared libraries but no executable: audio.cpp's
 *  split-out CUDA runtime, which every CUDA profile package needs alongside
 *  it. 0.6.x called it `cuda-runtime`, 0.9.x calls it `cudart`. */
function isRuntimeOnlyAsset(assetName: string): boolean {
  return /runtime|cudart/.test(assetName.toLowerCase());
}

/**
 * The extra package `primary` needs unpacked beside it, if any.
 *
 * CUDA releases are split in two — one profile package with the binary, plus
 * one large shared runtime package of CUDA DLLs — so installing only the
 * profile package yields a binary that loads but reports "CUDA backend
 * requested but it is not registered in this build". Both halves have to land
 * in the same directory for the backend to register.
 */
export function companionAsset(release: Release, primary: ReleaseAsset): ReleaseAsset | null {
  if (!primary.name.toLowerCase().includes("cuda")) return null;
  const platform = platformTag();
  // The runtime has to match the toolkit the binary was built with: a
  // cuda13.3 binary beside cuda12.4 DLLs fails to load its backend.
  const wanted = assetCudaVersion(primary.name);
  for (const asset of release.assets ?? []) {
    const name = asset.name.toLowerCase();
    if (
      matchesPlatform(name, platform) &&
      name.includes("cuda") &&
      isRuntimeOnlyAsset(name) &&
      (wanted === null || assetCudaVersion(name) === wanted)
    ) {
      return asset;
    }
  }
  return null;
}

/* ----------------------------------------------------------------- network */

async function fetchWithTimeout(url: string, headers: Record<string, string>) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), HTTP_TIMEOUT_MS);
  try {
    return await fetch(url, { headers, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

const installError = (message: string) => new InstallError(message);

async function getRelease(version: string): Promise<Release> {
  // Validated before it goes anywhere near a URL — see releaseInstall.ts.
  const url = releaseApiUrl(GITHUB_REPO, version, installError);
  let release: Release;
  try {
    const resp = await fetchWithTimeout(url, {
      Accept: "application/vnd.github+json",
      "User-Agent": "soundbox",
    });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    release = (await resp.json()) as Release;
  } catch (exc) {
    throw new InstallError(
      `Could not reach GitHub to look up audio.cpp release '${version}' ` +
        `(${String(exc)}). Check your network, or download a binary manually per ` +
        `docs/AUDIOCPP.md and set MIRLI_AUDIOCPP_BIN.`,
    );
  }
  checkRelease(GITHUB_REPO, release, installError);
  return release;
}

function pickAsset(release: Release, backend: string | null): ReleaseAsset {
  const platform = platformTag();
  const arch = archTag();
  const resolved = backend || detectBackend();
  const assets = release.assets ?? [];
  const driverCuda = resolved === "cuda" ? driverCudaVersion() : null;
  const scored = assets
    .map((a) => ({ score: assetScore(a.name, platform, resolved, arch), asset: a }))
    .filter((pair) => pair.score > 0)
    .map((pair) => ({
      ...pair,
      score: pair.score + (resolved === "cuda" ? cudaPreference(pair.asset.name, driverCuda) : 0),
    }));
  if (scored.length === 0) {
    const names = assets.map((a) => a.name).join(", ") || "(no assets published)";
    throw new InstallError(
      `No audio.cpp release asset matches this machine ` +
        `(${platform}/${resolved}/${arch}) in release '${release.tag_name}'. ` +
        `Available assets: ${names}\n\n` +
        `Download one manually from ` +
        `https://github.com/${GITHUB_REPO}/releases and set MIRLI_AUDIOCPP_BIN ` +
        `instead — see docs/AUDIOCPP.md.`,
    );
  }
  scored.sort((a, b) => b.score - a.score);
  return scored[0]!.asset;
}

function checksumAsset(release: Release): ReleaseAsset | null {
  for (const asset of release.assets ?? []) {
    const name = asset.name.toLowerCase();
    if (
      name === "checksums.txt" ||
      name === "sha256sums.txt" ||
      name === "sha256sums" ||
      name.endsWith(".sha256")
    ) {
      return asset;
    }
  }
  return null;
}

/** Stream one release asset to `dest`, returning its SHA-256. */
async function download(
  url: string,
  dest: string,
  progress?: InstallProgressFn,
  signal?: AbortSignal,
): Promise<string> {
  try {
    const { sha256 } = await downloadToFile(url, dest, {
      signal,
      headers: { "User-Agent": "soundbox" },
      onProgress: (done, total) => {
        if (progress && total) {
          progress(
            Math.min(0.9, done / total),
            `Downloading audiocpp_cli — ${Math.floor(done / 1024)} KB`,
          );
        }
      },
    });
    return sha256;
  } catch (exc) {
    if (exc instanceof DownloadError) throw new InstallError(`Download failed: ${exc.message}`);
    throw exc;
  }
}

/** The release's checksum manifest, or null when it publishes none. A
 *  manifest that is listed but can't be fetched is an error, not a reason to
 *  skip verification. */
async function fetchManifest(sums: ReleaseAsset | null): Promise<string | null> {
  if (sums === null) return null;
  const resp = await fetchWithTimeout(sums.browser_download_url, { "User-Agent": "soundbox" });
  if (!resp.ok) {
    throw new InstallError(
      `Could not fetch ${sums.name} to verify the download (HTTP ${resp.status}). Try again.`,
    );
  }
  return await resp.text();
}

/**
 * Runs `cmd` and returns its exit code plus captured stderr — swallowing
 * stderr here is how "Could not unpack X" ends up being the only diagnostic
 * a user ever sees for a real underlying error (bad archive, wrong tar,
 * permission denied). The caller decides whether to surface `stderr`.
 */
function run(cmd: string, args: string[]): Promise<{ code: number; stderr: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { windowsHide: true, stdio: ["ignore", "ignore", "pipe"] });
    let stderr = "";
    child.stderr.on("data", (chunk: Buffer) => {
      stderr += chunk.toString("utf-8");
    });
    child.on("error", reject);
    child.on("close", (code) => resolve({ code: code ?? 1, stderr: stderr.trim() }));
  });
}

/**
 * Deviation from the Python, which used zipfile/tarfile from the stdlib. Node
 * ships neither a zip nor a tar reader, and pulling a dependency in for one
 * install path isn't worth it: every platform we target has a `tar` that reads
 * gzip, and on Windows and macOS that `tar` is bsdtar, which reads zip too.
 * GNU tar (Linux) does not, so zip falls back to `unzip` there.
 *
 * On Windows specifically, resolving `tar` via PATH is not safe: a machine
 * with Git Bash/MSYS2/Cygwin/WSL tools ahead of System32 in PATH gets GNU
 * tar, not the bundled bsdtar — and GNU tar parses a bare drive letter
 * (`C:\...`) as a `user@host:path` remote-shell spec, failing with
 * "Cannot connect to C: resolve failed" on every extraction. Pin to the
 * known System32 bsdtar so this doesn't depend on PATH order.
 */
function windowsTar(): string {
  const systemRoot = process.env.SystemRoot || process.env.windir || "C:\\Windows";
  return join(systemRoot, "System32", "tar.exe");
}

async function extract(archive: string, dest: string): Promise<void> {
  await mkdir(dest, { recursive: true });
  const name = basename(archive).toLowerCase();
  const tarCmd = process.platform === "win32" ? windowsTar() : "tar";
  if (name.endsWith(".zip")) {
    if (process.platform === "linux") {
      const { code, stderr } = await run("unzip", ["-o", archive, "-d", dest]);
      if (code !== 0) {
        throw new InstallError(
          `Could not unpack ${basename(archive)} — install \`unzip\`, or download ` +
            `the release manually and set MIRLI_AUDIOCPP_BIN.` +
            (stderr ? `\n\n${stderr}` : ""),
        );
      }
      return;
    }
    const { code, stderr } = await run(tarCmd, ["-xf", archive, "-C", dest]);
    if (code !== 0) {
      throw new InstallError(`Could not unpack ${basename(archive)}.` + (stderr ? `\n\n${stderr}` : ""));
    }
    return;
  }
  if (name.endsWith(".tar.gz") || name.endsWith(".tgz") || name.endsWith(".tar")) {
    const { code, stderr } = await run(tarCmd, ["-xf", archive, "-C", dest]);
    if (code !== 0) {
      throw new InstallError(`Could not unpack ${basename(archive)}.` + (stderr ? `\n\n${stderr}` : ""));
    }
    return;
  }
  // Some releases publish the bare binary with no archive at all.
  await copyFile(archive, join(dest, basename(archive)));
}

async function findExtractedBinary(root: string): Promise<string | null> {
  let entries;
  try {
    entries = await readdir(root, { withFileTypes: true });
  } catch {
    return null;
  }
  for (const entry of entries) {
    const path = join(root, entry.name);
    if (entry.isDirectory()) {
      const nested = await findExtractedBinary(path);
      if (nested) return nested;
    } else if (entry.name === BINARY_NAME) {
      return path;
    }
  }
  return null;
}

/* --------------------------------------------------------------------- API */

/**
 * Download, verify, and install audiocpp_cli. Returns the binary path.
 *
 * Idempotent-ish: re-running with the same version re-downloads (releases are
 * immutable, so this is only wasted bandwidth, never wrong state), and the
 * result always lands at the same `<version>/audiocpp_cli[.exe]` path.
 */
export async function install(
  version: string = DEFAULT_VERSION,
  backend: string | null = null,
  progress?: InstallProgressFn,
  signal?: AbortSignal,
): Promise<string> {
  const release = await getRelease(version);
  // checkRelease() has already vetted this as a directory name.
  const resolvedVersion = release.tag_name!;
  const destDir = versionDir(resolvedVersion);
  const previous = await activeVersion();

  // Releases are immutable, so asking for a version already on disk (an
  // update to "latest" that is already here, or a switch back) is a switch,
  // not a download. Not when a backend was asked for: that is a reinstall of
  // a different build of the same version.
  const existing = join(destDir, BINARY_NAME);
  if (backend === null && (await isFile(existing)) && (await verifyRuntime(destDir)) === null) {
    await activate(resolvedVersion, previous);
    progress?.(1.0, `Using audio.cpp ${resolvedVersion}`);
    return existing;
  }

  const asset = pickAsset(release, backend);
  progress?.(0.0, `Installing audio.cpp ${resolvedVersion} (${asset.name})`);

  // A CUDA profile package is useless without the shared runtime DLLs, so the
  // two are fetched and unpacked as one unit — a half-installed CUDA build
  // fails at generate time with a message about the *backend*, giving no hint
  // that a second download was ever involved.
  const companion = companionAsset(release, asset);
  const sums = checksumAsset(release);

  // Everything unpacks into a staging directory beside the real one, which
  // only takes the version's name once the binary (and, for CUDA, the
  // runtime DLLs) are all in place. A failed second download then leaves no
  // half-install for findManagedBinary() to treat as finished. Beside, not in
  // tmp, so the final rename never crosses drives.
  await mkdir(installRoot(), { recursive: true });
  const staging = await mkdtemp(join(installRoot(), `.partial-${resolvedVersion}-`));
  let binary: string;
  try {
    const tmp = await mkdtemp(join(tmpdir(), "soundbox-audiocpp-install-"));
    try {
      const checksumText = await fetchManifest(sums);

      // The runtime package dwarfs the profile package (hundreds of MB vs tens),
      // so it takes the bulk of the progress bar rather than an equal share.
      const parts: { asset: ReleaseAsset; from: number; to: number }[] = companion
        ? [
            { asset, from: 0.0, to: 0.25 },
            { asset: companion, from: 0.25, to: 0.9 },
          ]
        : [{ asset, from: 0.0, to: 0.9 }];

      for (const part of parts) {
        const archive = join(tmp, part.asset.name);
        const sha256 = await download(
          part.asset.browser_download_url,
          archive,
          (f, m) => progress?.(part.from + f * (part.to - part.from), m),
          signal,
        );
        // Before extraction: nothing unverified gets unpacked into the install
        // directory, let alone run.
        verifyAsset(GITHUB_REPO, part.asset, sha256, checksumText, installError);
        progress?.(part.to, `Extracting ${part.asset.name}`);
        // Both unpack into the same directory: the CUDA DLLs have to sit beside
        // the executable that loads them.
        await extract(archive, staging);
        // Reclaim as we go — profile plus runtime is well over a gigabyte of
        // archives, and keeping both until the end doubles the peak disk use.
        await rm(archive, { force: true }).catch(() => {});
      }
    } finally {
      await rm(tmp, { recursive: true, force: true });
    }

    const found = await findExtractedBinary(staging);
    if (found === null) {
      throw new InstallError(
        `Downloaded ${asset.name} but it contains no ${BINARY_NAME}. The ` +
          `release layout may have changed — check ` +
          `https://github.com/${GITHUB_REPO}/releases/tag/${resolvedVersion}.`,
      );
    }
    const staged = join(staging, BINARY_NAME);
    if (found !== staged) {
      // Normalize to a predictable path regardless of the archive's internal
      // folder structure, so findManagedBinary() doesn't need to search on every
      // lookup.
      await rename(found, staged);
    }

    if (process.platform !== "win32") {
      const mode = (await stat(staged)).mode;
      await chmod(staged, mode | 0o111);
      const server = join(staging, SERVER_BINARY_NAME);
      if (await isFile(server)) await chmod(server, (await stat(server)).mode | 0o111);
    }

    // Run it before it takes the version's name. A build that cannot start
    // here (a missing DLL, a CPU it was not built for) fails now, while the
    // version in use is still the active one, instead of at the next render.
    progress?.(0.95, `Checking audio.cpp ${resolvedVersion} starts`);
    const failure = await verifyRuntime(staging);
    if (failure !== null) {
      throw new InstallError(
        `audio.cpp ${resolvedVersion} downloaded but did not start on this machine (${failure}). ` +
          (previous ? `Mirli keeps using ${previous}.` : `Nothing was installed.`),
      );
    }

    await rm(destDir, { recursive: true, force: true });
    await rename(staging, destDir);
    binary = join(destDir, BINARY_NAME);
  } finally {
    await rm(staging, { recursive: true, force: true }).catch(() => {});
  }

  await activate(resolvedVersion, previous);
  progress?.(1.0, `Installed audio.cpp ${resolvedVersion}`);
  return binary;
}

const SERVER_BINARY_NAME = process.platform === "win32" ? "audiocpp_server.exe" : "audiocpp_server";

/**
 * Whether the runtime unpacked in `dir` starts: null when it does, else what
 * went wrong. `--version` loads the binary and its libraries and exits; from
 * v0.7.3 it exits 0, and the server shipped beside it is asked too, since the
 * server is what renders. An older release, installed on request, rejects the
 * flag with "missing required --model", which still proves it runs.
 */
export async function verifyRuntime(dir: string): Promise<string | null> {
  const cli = await runCapture(dir, BINARY_NAME, ["--version"], 60_000);
  if (cli.code !== 0) {
    if (predatesVersionFlag(cli.output)) return null;
    return await describeExit(BINARY_NAME, cli);
  }
  const server = join(dir, SERVER_BINARY_NAME);
  if (await isFile(server)) {
    const res = await runCapture(dir, SERVER_BINARY_NAME, ["--version"], 60_000);
    if (res.code !== 0) return await describeExit(SERVER_BINARY_NAME, res);
  }
  return null;
}

async function describeExit(
  name: string,
  res: { code: number; output: string; error?: unknown },
): Promise<string> {
  const blocked = await explainBlocked(name, res);
  if (blocked !== null) return blocked.replace(/\.$/, "");
  const tail = res.output.trim().split(/\r?\n/).slice(-3).join(" ").slice(0, 300);
  return `${name} --version exited with code ${res.code}${tail ? `: ${tail}` : ""}`;
}

/**
 * Make `version` the one in use, remember the one it replaced, and delete any
 * other managed versions: the active one and its predecessor are all that
 * is kept, so a bad update can be undone without a download, and the disk
 * does not fill with a gigabyte of CUDA runtime per release. Deleting is best
 * effort: a version whose server is still running cannot be removed on
 * Windows, and goes at the next update instead.
 */
async function activate(version: string, previous: string | null): Promise<void> {
  const prior = previous === version ? ((await readActive())?.previous ?? null) : previous;
  await writeActive({ version, previous: prior });
  const keep = new Set([version, prior].filter((v): v is string => v !== null));
  for (const other of await installedVersions()) {
    if (keep.has(other)) continue;
    await rm(versionDir(other), { recursive: true, force: true }).catch(() => {});
  }
}

/**
 * Switch back to the version an update replaced. Returns the version now in
 * use, or throws when there is none to go back to.
 */
export async function rollback(): Promise<string> {
  const pointer = await readActive();
  const previous = pointer?.previous ?? null;
  if (!pointer || !previous || !(await isFile(join(versionDir(previous), BINARY_NAME)))) {
    throw new InstallError("There is no earlier audio.cpp version on this machine to go back to.");
  }
  await writeActive({ version: previous, previous: pointer.version });
  return previous;
}

/** True if `path` exists and is executable by this process. */
export async function isExecutable(path: string): Promise<boolean> {
  try {
    await access(path, fsConstants.X_OK);
    return true;
  } catch {
    return false;
  }
}

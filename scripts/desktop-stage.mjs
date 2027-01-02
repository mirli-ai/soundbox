#!/usr/bin/env node
/**
 * Stage everything the desktop installer carries, for one target.
 *
 * The Tauri shell is a launcher: it starts the Node server and points a
 * webview at it. In a checkout both of those exist already. In an installed
 * app neither does, so this puts them where the bundle config
 * (`src-tauri/tauri.bundle.conf.json`) picks them up:
 *
 *   build/desktop/                         → $RESOURCE/app/
 *     server/{dist,web,skills,package.json} the built server, as `npm run build` leaves it
 *     server/node_modules/                  its production dependencies only
 *     live/voice/                           the voice worker for Calls, Windows x64 only
 *     README.md, docs/*.md, LICENSE         read by the assistant (server/src/llm/docs.ts)
 *   src-tauri/binaries/mirli-node-<triple>[.exe]  → next to the app's executable
 *                                         (/usr/bin in the .deb, so never plain `node`)
 *
 * The layout mirrors the repo on purpose: the server finds its UI, catalogs,
 * skills and docs relative to its own files, so the same paths work in both.
 *
 * Two things are pinned to the bundled Node rather than to whatever Node runs
 * this script: the interpreter itself (downloaded, SHA-256 checked) and
 * better-sqlite3's native module, whose prebuilt binary is fetched for that
 * Node's ABI and the target's arch. A module built for the wrong ABI is the
 * classic way a packaged Node app dies on first launch.
 *
 *   node scripts/desktop-stage.mjs [--target <rust-triple>] [--skip-build]
 *
 * The target defaults to TAURI_ENV_TARGET_TRIPLE (set by `tauri build`) and
 * then to this machine's host triple.
 */

import { execFileSync, execSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, openSync, readSync, closeSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/** The Node the app ships. Must be a major better-sqlite3 publishes prebuilds
 *  for; bump it deliberately, and with `engines` in mind. */
const NODE_VERSION = "22.23.3";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const stage = join(root, "build", "desktop");
const cache = join(root, "build", "cache");
const binaries = join(root, "src-tauri", "binaries");

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const option = (name) => {
  const i = args.indexOf(name);
  return i === -1 ? undefined : args[i + 1];
};

const run = (cmd, cwd = root, env = process.env) => {
  console.log(`\n> ${cmd}`);
  execSync(cmd, { cwd, stdio: "inherit", shell: true, env });
};

function hostTriple() {
  const out = execFileSync("rustc", ["-vV"], { encoding: "utf8" });
  const line = out.split("\n").find((l) => l.startsWith("host:"));
  if (!line) throw new Error("Could not read the host triple from `rustc -vV`.");
  return line.slice("host:".length).trim();
}

/** Rust target triple → Node's dist naming and npm's arch. */
const TARGETS = {
  "x86_64-pc-windows-msvc": { dist: "win-x64", archive: "zip", exe: "node.exe", arch: "x64" },
  "aarch64-pc-windows-msvc": { dist: "win-arm64", archive: "zip", exe: "node.exe", arch: "arm64" },
  "aarch64-apple-darwin": { dist: "darwin-arm64", archive: "tar.gz", exe: "bin/node", arch: "arm64" },
  "x86_64-apple-darwin": { dist: "darwin-x64", archive: "tar.gz", exe: "bin/node", arch: "x64" },
  "x86_64-unknown-linux-gnu": { dist: "linux-x64", archive: "tar.xz", exe: "bin/node", arch: "x64" },
  "aarch64-unknown-linux-gnu": { dist: "linux-arm64", archive: "tar.xz", exe: "bin/node", arch: "arm64" },
};

const triple = option("--target") ?? process.env.TAURI_ENV_TARGET_TRIPLE ?? hostTriple();
const target = TARGETS[triple];
if (!target) {
  console.error(`No desktop packaging for ${triple}. Known: ${Object.keys(TARGETS).join(", ")}`);
  process.exit(1);
}
console.log(`Staging the desktop app for ${triple} with Node ${NODE_VERSION}`);

/* ------------------------------------------------------------ the server */

if (!flag("--skip-build")) run("node scripts/build.mjs");

const server = join(root, "server");
for (const required of ["dist/cli.js", "web/index.html"]) {
  if (!existsSync(join(server, required))) {
    console.error(`server/${required} is missing — run \`npm run build\` first.`);
    process.exit(1);
  }
}

rmSync(stage, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });
const stagedServer = join(stage, "server");
mkdirSync(stagedServer, { recursive: true });
for (const dir of ["dist", "web", "skills"]) {
  cpSync(join(server, dir), join(stagedServer, dir), { recursive: true });
}
cpSync(join(root, "README.md"), join(stage, "README.md"));
cpSync(join(root, "LICENSE"), join(stage, "LICENSE"));
mkdirSync(join(stage, "docs"));
// Tracked docs only: the assistant quotes these to users, so a local draft
// sitting untracked in docs/ must not ride along into an installer.
let docs;
try {
  docs = execFileSync("git", ["ls-files", "docs"], { cwd: root, encoding: "utf8" })
    .split(/\r?\n/)
    .filter((p) => /^docs\/[^/]+\.md$/i.test(p))
    .map((p) => p.slice("docs/".length));
} catch {
  docs = readdirSync(join(root, "docs")).filter((name) => name.toLowerCase().endsWith(".md"));
}
for (const name of docs) cpSync(join(root, "docs", name), join(stage, "docs", name));

/*
 * Production dependencies, at the versions the root lockfile resolved. npm
 * workspaces hoist everything into the root node_modules, so there is no
 * server-only tree to copy; installing the pinned top-level set into the
 * stage is the honest equivalent.
 */
const serverPkg = JSON.parse(readFileSync(join(server, "package.json"), "utf8"));
const lock = JSON.parse(readFileSync(join(root, "package-lock.json"), "utf8"));
const pinned = Object.fromEntries(
  Object.keys(serverPkg.dependencies).map((name) => {
    const entry = lock.packages[`node_modules/${name}`] ?? lock.packages[`server/node_modules/${name}`];
    if (!entry?.version) throw new Error(`${name} is not in package-lock.json — run npm install.`);
    return [name, entry.version];
  }),
);
writeFileSync(
  join(stagedServer, "package.json"),
  JSON.stringify(
    {
      name: serverPkg.name,
      version: serverPkg.version,
      private: true,
      type: serverPkg.type,
      license: serverPkg.license,
      dependencies: pinned,
    },
    null,
    2,
  ),
);
run("npm install --omit=dev --no-audit --no-fund --no-package-lock", stagedServer, {
  ...process.env,
  // prebuild-install reads these: fetch better-sqlite3 for the Node and arch
  // we ship, not for the one running this script.
  npm_config_runtime: "node",
  npm_config_target: NODE_VERSION,
  npm_config_arch: target.arch,
  npm_config_target_arch: target.arch,
});
// The native module's sources are only needed to compile it, which the
// prebuild already did.
for (const leftover of ["deps", "src"]) {
  rmSync(join(stagedServer, "node_modules", "better-sqlite3", leftover), { recursive: true, force: true });
}
if (!existsSync(join(stagedServer, "node_modules", "better-sqlite3", "build", "Release", "better_sqlite3.node"))) {
  console.error("better-sqlite3 has no native module for this target — no prebuild was found.");
  process.exit(1);
}

// Test fixtures nothing loads at runtime. Apple's notary also can't unpack
// the pre-compressed ones and says so on every submission.
rmSync(join(stagedServer, "node_modules", "@fastify", "static", "test"), { recursive: true, force: true });

/*
 * The voice worker behind Calls (live/voice), where it can run: Windows x64
 * with an NVIDIA GPU. The server starts it when a call is placed
 * (server/src/calls/bundledWorker.ts). Its models are several GB, so they are
 * downloaded from the Calls page, not shipped.
 */
if (target.dist === "win-x64") {
  const worker = join(stage, "live", "voice");
  // Tracked files only, and only what it runs on: `runs/` holds transcripts of calls made from this checkout.
  const tracked = execFileSync("git", ["ls-files", "live/voice"], { cwd: root, encoding: "utf8" })
    .split(/\r?\n/)
    .filter((p) => /^live\/voice\/(lib\/.+|server\.mjs|package\.json|package-lock\.json|README\.md)$/.test(p));
  if (!tracked.includes("live/voice/server.mjs")) throw new Error("live/voice/server.mjs is not in this checkout.");
  for (const file of tracked) cpSync(join(root, file), join(stage, file), { recursive: true });
  // --ignore-scripts: onnxruntime-node's install step only fetches CUDA libraries for Linux.
  run("npm ci --omit=dev --ignore-scripts --no-audit --no-fund", worker);
  // Its package carries every platform's runtime, about 290 MB; this one needs 70.
  const napi = join(worker, "node_modules", "onnxruntime-node", "bin");
  for (const abi of readdirSync(napi)) {
    for (const os of readdirSync(join(napi, abi))) {
      if (os !== "win32") rmSync(join(napi, abi, os), { recursive: true, force: true });
      else for (const arch of readdirSync(join(napi, abi, os))) {
        if (arch !== target.arch) rmSync(join(napi, abi, os, arch), { recursive: true, force: true });
      }
    }
  }
  // Load it on the spot, as better-sqlite3 is checked above: a missing native module must fail the build, not a call.
  if (process.platform === "win32" && process.arch === "x64") {
    execFileSync(process.execPath, ["-e", "require('onnxruntime-node'); require('ws')"], { cwd: worker, stdio: "inherit" });
  }
}

/*
 * A Developer ID build: sign the native modules in node_modules.
 *
 * Tauri signs the app, its own executable and the Node sidecar, but not what
 * sits in Resources. Apple's notary checks every Mach-O in the bundle and
 * rejects the app over an unsigned one (better-sqlite3's prebuilt module:
 * "not signed with a valid Developer ID certificate", "no secure timestamp").
 *
 * The certificate goes into a keychain of our own, removed again before
 * Tauri imports it into its keychain: the same identity in two keychains
 * makes `codesign` refuse it as ambiguous.
 */
function machOFiles(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...machOFiles(path));
    else if (entry.isFile()) {
      const fd = openSync(path, "r");
      const head = Buffer.alloc(4);
      const n = readSync(fd, head, 0, 4, 0);
      closeSync(fd);
      const magic = n === 4 ? head.readUInt32BE(0) : 0;
      // Thin (both byte orders, 32 and 64 bit) and universal binaries.
      if ([0xfeedface, 0xfeedfacf, 0xcefaedfe, 0xcffaedfe, 0xcafebabe, 0xbebafeca].includes(magic)) out.push(path);
    }
  }
  return out;
}

const identity = process.env.APPLE_SIGNING_IDENTITY;
const certificate = process.env.APPLE_CERTIFICATE;
if (process.platform === "darwin" && triple.endsWith("apple-darwin") && identity && identity !== "-" && certificate) {
  const natives = machOFiles(join(stagedServer, "node_modules"));
  const work = mkdtempSync(join(tmpdir(), "mirli-sign-"));
  const keychain = join(work, "stage.keychain-db");
  const p12 = join(work, "cert.p12");
  const pass = createHash("sha256").update(`${Date.now()}${Math.random()}`).digest("hex");
  const security = (...a) => execFileSync("security", a, { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });
  const before = security("list-keychains", "-d", "user")
    .split("\n")
    .map((l) => l.trim().replace(/^"|"$/g, ""))
    .filter(Boolean);
  try {
    writeFileSync(p12, Buffer.from(certificate, "base64"));
    security("create-keychain", "-p", pass, keychain);
    security("set-keychain-settings", "-lut", "3600", keychain);
    security("unlock-keychain", "-p", pass, keychain);
    security("import", p12, "-k", keychain, "-P", process.env.APPLE_CERTIFICATE_PASSWORD ?? "", "-T", "/usr/bin/codesign");
    security("set-key-partition-list", "-S", "apple-tool:,apple:", "-s", "-k", pass, keychain);
    security("list-keychains", "-d", "user", "-s", keychain, ...before);
    for (const file of natives) {
      execFileSync(
        "codesign",
        ["--force", "--options", "runtime", "--timestamp", "--keychain", keychain, "--sign", identity, file],
        { stdio: "inherit" },
      );
      console.log(`Signed ${file.slice(stage.length + 1)}`);
    }
  } finally {
    try { security("list-keychains", "-d", "user", "-s", ...before); } catch { /* the runner is thrown away */ }
    try { security("delete-keychain", keychain); } catch { /* never created */ }
    rmSync(work, { recursive: true, force: true });
  }
  console.log(`Signed ${natives.length} native module(s) for notarization.`);
}

/* -------------------------------------------------------------- the Node */

const base = `https://nodejs.org/dist/v${NODE_VERSION}`;
const archiveName = `node-v${NODE_VERSION}-${target.dist}.${target.archive}`;
mkdirSync(cache, { recursive: true });
const archivePath = join(cache, archiveName);

async function fetchOk(url) {
  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`GET ${url} → HTTP ${resp.status}`);
  return resp;
}

const sums = await (await fetchOk(`${base}/SHASUMS256.txt`)).text();
const expected = sums
  .split("\n")
  .map((l) => l.trim().split(/\s+/))
  .find(([, file]) => file === archiveName)?.[0];
if (!expected) throw new Error(`${archiveName} is not listed in SHASUMS256.txt`);

const sha256 = (path) => createHash("sha256").update(readFileSync(path)).digest("hex");
if (!existsSync(archivePath) || sha256(archivePath) !== expected) {
  console.log(`\nDownloading ${archiveName}`);
  writeFileSync(archivePath, Buffer.from(await (await fetchOk(`${base}/${archiveName}`)).arrayBuffer()));
}
if (sha256(archivePath) !== expected) {
  throw new Error(`${archiveName} does not match its published SHA-256 — refusing to ship it.`);
}

const unpacked = join(cache, `node-v${NODE_VERSION}-${target.dist}`);
rmSync(unpacked, { recursive: true, force: true });
// bsdtar (Windows 10+, macOS) reads zip as well as tarballs. On Windows it is
// named explicitly: a Git or MSYS `tar` earlier on PATH is GNU tar, which
// cannot open a zip and reads `C:` in a path as a remote host.
const tar =
  process.platform === "win32" ? join(process.env.SystemRoot ?? "C:\\Windows", "System32", "tar.exe") : "tar";
execFileSync(tar, ["-xf", archivePath, "-C", cache], { stdio: "inherit" });

mkdirSync(binaries, { recursive: true });
const sidecar = join(binaries, `mirli-node-${triple}${target.exe.endsWith(".exe") ? ".exe" : ""}`);
cpSync(join(unpacked, target.exe), sidecar);
console.log(`\nStaged ${stage}\nStaged ${sidecar}`);

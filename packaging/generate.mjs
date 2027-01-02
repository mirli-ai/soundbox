#!/usr/bin/env node
/**
 * Refill the winget, Homebrew and AUR files from a published release.
 *
 *   node packaging/generate.mjs            # the latest release
 *   node packaging/generate.mjs v0.11.1    # one tag
 *   node packaging/generate.mjs --offline  # re-render from release.json
 *
 * Versions and hashes come from GitHub's release API (each asset's `digest`),
 * so nothing is downloaded. What was read is saved in release.json, and every
 * other file is rendered from that and packaging/templates/. Edit the
 * templates, not the output.
 *
 * It writes files and nothing else: submitting them is in README.md.
 */

import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const REPO = "mirli-ai/soundbox";
const here = dirname(fileURLToPath(import.meta.url));

/** The assets the packages install, by the name release.yml gives them. */
const ASSETS = {
  windows: (v) => `Mirli_${v}_x64-setup.exe`,
  macArm: (v) => `Mirli_${v}_aarch64.dmg`,
  macIntel: (v) => `Mirli_${v}_x64.dmg`,
  deb: (v) => `Mirli_${v}_amd64.deb`,
};

/** Template to output. winget's folder is the path it has in winget-pkgs. */
const WINGET = "winget/manifests/m/Mirli/Mirli";
const OUTPUTS = {
  "winget.version.yaml": (v) => `${WINGET}/${v}/Mirli.Mirli.yaml`,
  "winget.installer.yaml": (v) => `${WINGET}/${v}/Mirli.Mirli.installer.yaml`,
  "winget.locale.yaml": (v) => `${WINGET}/${v}/Mirli.Mirli.locale.en-US.yaml`,
  "mirli.rb": () => "homebrew/Casks/mirli.rb",
  PKGBUILD: () => "aur/PKGBUILD",
  SRCINFO: () => "aur/.SRCINFO",
};

/** What the templates need from GitHub's release JSON. Throws on anything
 *  missing or malformed, so a half-uploaded release never becomes a package. */
export function pinRelease(release) {
  if (release.draft || release.prerelease) {
    throw new Error(`${release.tag_name} is a draft or a pre-release; packages follow full releases only.`);
  }
  const version = /^v(\d+\.\d+\.\d+)$/.exec(release.tag_name ?? "")?.[1];
  if (!version) throw new Error(`Unexpected tag ${JSON.stringify(release.tag_name)}; expected vX.Y.Z.`);
  const date = /^\d{4}-\d{2}-\d{2}(?=T)/.exec(release.published_at ?? "")?.[0];
  if (!date) throw new Error(`${release.tag_name} has no publish date.`);

  const assets = {};
  for (const [key, nameOf] of Object.entries(ASSETS)) {
    const name = nameOf(version);
    const asset = release.assets?.find((a) => a.name === name);
    if (!asset) throw new Error(`${release.tag_name} has no ${name}.`);
    const sha256 = /^sha256:([0-9a-f]{64})$/.exec(asset.digest ?? "")?.[1];
    if (!sha256) throw new Error(`GitHub reports no SHA-256 for ${name}.`);
    const url = `https://github.com/${REPO}/releases/download/v${version}/${name}`;
    if (asset.browser_download_url !== url) {
      throw new Error(`${name} is at ${asset.browser_download_url}, not ${url}.`);
    }
    assets[key] = { url, sha256 };
  }
  return { version, date, assets };
}

/** Every output file for a pinned release, as { path: text }. */
export function render({ version, date, assets }) {
  const values = { version, date };
  for (const [key, { url, sha256 }] of Object.entries(assets)) {
    values[`${key}.url`] = url;
    values[`${key}.sha256`] = sha256;
    values[`${key}.SHA256`] = sha256.toUpperCase();
  }
  const files = {};
  for (const [template, pathOf] of Object.entries(OUTPUTS)) {
    const text = readFileSync(join(here, "templates", template), "utf8").replaceAll("\r\n", "\n");
    files[pathOf(version)] = text.replace(/\{\{([\w.]+)\}\}/g, (_, name) => {
      if (!(name in values)) throw new Error(`${template} uses {{${name}}}, which the release does not provide.`);
      return values[name];
    });
  }
  return files;
}

async function fetchRelease(tag) {
  const path = tag ? `tags/${encodeURIComponent(tag)}` : "latest";
  const headers = { accept: "application/vnd.github+json", "user-agent": "mirli-packaging" };
  if (process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const res = await fetch(`https://api.github.com/repos/${REPO}/releases/${path}`, { headers });
  if (!res.ok) throw new Error(`GitHub answered ${res.status} for the release ${tag ?? "latest"}.`);
  return res.json();
}

async function main([arg]) {
  const lock = join(here, "release.json");
  const pinned =
    arg === "--offline" ? JSON.parse(readFileSync(lock, "utf8")) : pinRelease(await fetchRelease(arg));
  const files = render(pinned);

  // One version at a time: winget-pkgs takes one per pull request.
  rmSync(join(here, WINGET), { recursive: true, force: true });
  writeFileSync(lock, `${JSON.stringify(pinned, null, 2)}\n`);
  for (const [path, text] of Object.entries(files)) {
    const file = join(here, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, text);
    console.log(`packaging/${path}`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
}

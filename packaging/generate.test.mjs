import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { pinRelease, render } from "./generate.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const read = (path) => readFileSync(join(here, path), "utf8").replaceAll("\r\n", "\n");
const pinned = JSON.parse(read("release.json"));

/** GitHub's release JSON, cut down to what pinRelease reads. */
function release(version = "1.2.3") {
  const names = ["x64-setup.exe", "aarch64.dmg", "x64.dmg", "amd64.deb"].map((s) => `Mirli_${version}_${s}`);
  return {
    tag_name: `v${version}`,
    draft: false,
    prerelease: false,
    published_at: "2026-01-02T23:00:00Z",
    assets: names.map((name, i) => ({
      name,
      digest: `sha256:${String(i + 1).repeat(64)}`,
      browser_download_url: `https://github.com/mirli-ai/soundbox/releases/download/v${version}/${name}`,
    })),
  };
}

test("the committed files are what release.json renders to", () => {
  for (const [path, text] of Object.entries(render(pinned))) {
    assert.equal(read(path), text, `packaging/${path} is stale: run node packaging/generate.mjs --offline`);
  }
  assert.deepEqual(readdirSync(join(here, "winget/manifests/m/Mirli/Mirli")), [pinned.version]);
});

test("a new release changes every version, URL and hash", () => {
  const files = render(pinRelease(release()));
  const all = Object.values(files).join("\n");
  if (pinned.version !== "1.2.3") assert.ok(!all.includes(pinned.version), "the old version is still in there");
  assert.ok(!all.includes("{{"), "a placeholder was left");

  const find = (end) => files[Object.keys(files).find((p) => p.endsWith(end))];
  assert.match(find("installer.yaml"), /v1\.2\.3\/Mirli_1\.2\.3_x64-setup\.exe\n  InstallerSha256: 1{64}\n/);
  assert.match(find("installer.yaml"), /ReleaseDate: 2026-01-02\n/);
  assert.match(find("mirli.rb"), /version "1\.2\.3"\n  sha256 arm: {3}"2{64}",\n {9}intel: "3{64}"\n/);
  assert.match(find("PKGBUILD"), /pkgver=1\.2\.3\n/);
  assert.match(find("PKGBUILD"), /sha256sums=\('4{64}'\)/);
  assert.match(find(".SRCINFO"), /v1\.2\.3\/Mirli_1\.2\.3_amd64\.deb\n\tsha256sums = 4{64}\n/);
});

test("an unusable release is refused", () => {
  const broken = (change) => {
    const r = release();
    change(r);
    return () => pinRelease(r);
  };
  assert.throws(broken((r) => (r.draft = true)), /draft/);
  assert.throws(broken((r) => (r.prerelease = true)), /pre-release/);
  assert.throws(broken((r) => (r.tag_name = "v1.2.3-beta.1")), /Unexpected tag/);
  assert.throws(broken((r) => r.assets.pop()), /has no Mirli_1\.2\.3_amd64\.deb/);
  assert.throws(broken((r) => (r.assets[0].digest = null)), /no SHA-256/);
  assert.throws(broken((r) => (r.assets[0].browser_download_url = "https://example.com/x.exe")), /not https/);
});

// The packages name things the bundle decides. If this fails, change the
// templates in the same release that changes the bundle.
test("names match the Tauri config", () => {
  const tauri = JSON.parse(read("../src-tauri/tauri.conf.json"));
  const name = tauri.productName;
  const files = render(pinned);
  const installer = files[Object.keys(files).find((p) => p.endsWith("installer.yaml"))];
  assert.equal(tauri.bundle.windows.nsis.installMode, "currentUser");
  assert.match(installer, /\nScope: user\n/);
  assert.ok(installer.includes(`\nProductCode: ${name}\n`));
  assert.ok(installer.includes(`- DisplayName: ${name}\n`));
  // With no bundle.publisher, Tauri uses the identifier's second part.
  const publisher = tauri.bundle.publisher ?? tauri.identifier.split(".")[1];
  assert.ok(installer.includes(`\n  Publisher: ${publisher}\n`));
  assert.ok(files["homebrew/Casks/mirli.rb"].includes(`app "${name}.app"`));
  assert.ok(files["homebrew/Casks/mirli.rb"].includes(`quit: "${tauri.identifier}"`));
  assert.ok(files["aur/PKGBUILD"].includes(`deb/usr/lib/${name}/app/LICENSE`));
  assert.match(read("../src-tauri/Cargo.toml"), /^name = "soundbox-desktop"$/m);
});

// These need a recent bash and GNU install, which a stock Mac lacks. Windows has
// them only inside Git Bash (MSYSTEM); elsewhere its bash may be WSL's.
const noBash = process.platform !== "linux" && !process.env.MSYSTEM;

test(".SRCINFO agrees with PKGBUILD", { skip: noBash }, () => {
  const script = `set -eu; source ./PKGBUILD
    for k in pkgdesc pkgver pkgrel url; do printf '%s = %s\\n' "$k" "\${!k}"; done
    for k in arch license depends provides conflicts options source sha256sums; do
      declare -n values="$k"; printf "$k = %s\\n" "\${values[@]}"; done
    printf 'pkgname = %s\\n' "$pkgname"`;
  const fromPkgbuild = execFileSync("bash", ["-c", script], { cwd: join(here, "aur"), encoding: "utf8" });
  const lines = (text) => text.split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("pkgbase"));
  assert.deepEqual(lines(read("aur/.SRCINFO")), lines(fromPkgbuild));
});

test("package() moves the .deb's Node out of /usr/bin", { skip: noBash }, () => {
  const dir = mkdtempSync(join(tmpdir(), "mirli-pkg-"));
  try {
    // The layout Tauri's .deb bundler writes, with empty files.
    for (const file of [
      "usr/bin/node",
      "usr/bin/soundbox-desktop",
      "usr/lib/Soundbox/app/LICENSE",
      "usr/lib/Soundbox/app/server/dist/cli.js",
      "usr/share/applications/Soundbox.desktop",
      "usr/share/icons/hicolor/128x128/apps/soundbox-desktop.png",
    ]) {
      mkdirSync(dirname(join(dir, "src/deb", file)), { recursive: true });
      writeFileSync(join(dir, "src/deb", file), "");
    }
    writeFileSync(join(dir, "PKGBUILD"), read("aur/PKGBUILD"));
    execFileSync("bash", ["-c", 'set -eu; source ./PKGBUILD; pkgdir="$PWD/pkg"; cd src; package'], { cwd: dir });

    const list = (d, at = "") =>
      readdirSync(join(d, at), { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? list(d, `${at}${e.name}/`) : [`${at}${e.name}`],
      );
    assert.deepEqual(list(join(dir, "pkg")).sort(), [
      "opt/mirli/bin/node",
      "opt/mirli/bin/soundbox-desktop",
      "opt/mirli/lib/Soundbox/app/LICENSE",
      "opt/mirli/lib/Soundbox/app/server/dist/cli.js",
      "usr/bin/mirli",
      "usr/share/applications/mirli.desktop",
      "usr/share/icons/hicolor/128x128/apps/soundbox-desktop.png",
      "usr/share/licenses/mirli-bin/LICENSE",
    ]);
    assert.match(readFileSync(join(dir, "pkg/usr/bin/mirli"), "utf8"), /exec \/opt\/mirli\/bin\/soundbox-desktop "\$@"\n$/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

# Build the desktop app

This guide runs the Tauri desktop shell from a checkout, builds an installer,
and sets up code signing for releases. How the shell works is described in
[About the desktop shell](./DESKTOP-SHELL.md).

## Before you begin

- Install Node 22.12 or later, the same as for
  [running from source](./INSTALL.md).
- Install Rust (stable) with [rustup](https://rustup.rs).
- Install your system's toolchain from the
  [Tauri 2 prerequisites](https://v2.tauri.app/start/prerequisites/):

  | System | Toolchain |
  |---|---|
  | Windows | Microsoft C++ Build Tools, and WebView2 (preinstalled on Windows 11) |
  | macOS | Xcode Command Line Tools |
  | Linux | `webkit2gtk` 4.1 and the other packages on Tauri's page. For an AppImage, also the GStreamer plugins: `gstreamer1.0-plugins-base`, `-good`, `-bad`, `gstreamer1.0-pulseaudio` and `gstreamer1.0-alsa` on Ubuntu |

- Run `npm install` in the repository root.

## Run the shell from a checkout

1. Build the web app and the server, then compile and open the shell:

   ```bash
   npm run desktop
   ```

   The first compile pulls the whole Tauri dependency tree and takes several
   minutes. Later ones take seconds. The window opens on the same app the
   server serves in a browser.

If a server is already running on port 17494, for example from
`npm run dev`, the shell uses it instead of starting another.

## Build an installer

1. Build the installer for the system you are on:

   ```bash
   npm run desktop:build
   ```

   This runs `scripts/desktop-stage.mjs` first, which builds the app and
   server, installs the server's production dependencies, and downloads a
   pinned Node checked against nodejs.org's SHA-256.

2. Find the installer in `src-tauri/target/release/bundle/`. With
   `--target`, it is in `src-tauri/target/<TRIPLE>/release/bundle/`.

Cross-building works only where Rust and the bundler support it. To build
for every system, push a `v*` tag: the release workflow in
`.github/workflows/release.yml` builds Windows (x64), macOS (Apple silicon
and Intel) and Linux (x64) installers on their own runners and attaches them,
with `SHA256SUMS.txt`, to a draft GitHub Release. Running the workflow by hand
builds the same installers as artifacts without touching Releases. See
[RELEASING.md](./RELEASING.md).

## Sign the installers

The release workflow signs whatever it has secrets for, and nothing else.

### macOS

You need an Apple Developer account ($99 a year).

1. In the repository's GitHub settings, add these secrets:

   | Secret | Value |
   |---|---|
   | `APPLE_CERTIFICATE` | The base64 of your exported `.p12` |
   | `APPLE_CERTIFICATE_PASSWORD` | Its password |
   | `APPLE_SIGNING_IDENTITY` | Your signing identity |
   | `APPLE_ID` | Your Apple ID |
   | `APPLE_PASSWORD` | An app-specific password |
   | `APPLE_TEAM_ID` | Your team ID |

2. Push a release tag. The build is signed with your Developer ID and
   notarized.

3. Before publishing, install the signed build and check that it starts its
   server.

A Developer ID build adds `src-tauri/tauri.signed.conf.json`, which turns on
the hardened runtime that notarization requires. Under it, Node's JIT and its
loading of `better-sqlite3` need the entitlements in
`src-tauri/Entitlements.plist` (`allow-jit`,
`allow-unsigned-executable-memory`, `disable-library-validation`), which every
build embeds.

An ad-hoc build keeps the hardened runtime off, because with it on, an ad-hoc
signature stops the bundled Node at its first JIT allocation: a `trace trap`,
and the app reports that the server did not start in time. To check which
kind a build is, inspect its Node:

```bash
codesign -dv Soundbox.app/Contents/MacOS/mirli-node
```

An ad-hoc build shows `flags=0x2(adhoc)`, without `runtime`.

### Windows

An unsigned installer works, behind the SmartScreen prompt. Signing uses
[Azure Artifact Signing](https://learn.microsoft.com/en-us/windows/apps/package-and-deploy/code-signing-options)
(formerly Trusted Signing), about $9.99 a month. Individual developers must be
in the USA or Canada; organizations can also be in the EU or UK.

1. In Azure, create an Artifact Signing account, complete identity
   validation, and create a public-trust certificate profile.
2. Create an App Registration and give it the **Artifact Signing Certificate
   Profile Signer** role on the account.
3. In the repository's GitHub settings, add these secrets and variables:

   | Name | Kind | Value |
   |---|---|---|
   | `AZURE_CLIENT_ID` | Secret | The App Registration's client ID |
   | `AZURE_CLIENT_SECRET` | Secret | A client secret for it |
   | `AZURE_TENANT_ID` | Secret | Its tenant ID |
   | `AZURE_ARTIFACT_SIGNING_ENDPOINT` | Variable | The account's region endpoint, for example `https://eus.codesigning.azure.net` |
   | `AZURE_ARTIFACT_SIGNING_ACCOUNT` | Variable | The account name |
   | `AZURE_ARTIFACT_SIGNING_CERTIFICATE_PROFILE` | Variable | The certificate profile name |

4. Push a release tag. The workflow installs
   [`artifact-signing-cli`](https://github.com/Levminer/artifact-signing-cli)
   and sets it as Tauri's `bundle.windows.signCommand`, which signs the app,
   the bundled Node unless it is signed already, and the installer.

Signing doesn't clear SmartScreen at once. Reputation builds as signed
downloads accumulate, and carries over between releases signed with the same
identity.

## Publish to the Microsoft Store

The Store lists Mirli as an EXE app: it links to an installer on GitHub
Releases instead of hosting a package. The Store doesn't sign EXE installers,
so this needs [Windows signing](#windows) first.

Once Windows signing is configured, every tagged release also attaches
`Mirli_<VERSION>_x64_microsoft-store-setup.exe`. It is built with
`src-tauri/tauri.microsoftstore.conf.json`, which bundles the WebView2 runtime
(the Store requires an offline installer) and sets a publisher name that
differs from the product name, as the Store also requires.

1. Register in [Partner Center](https://storedeveloper.microsoft.com) as an
   individual or a company.
2. Create a new **EXE or MSI app** and reserve the name.
3. Set `bundle.publisher` in `src-tauri/tauri.microsoftstore.conf.json` to
   your Partner Center publisher name, if it isn't already.
4. In the submission's package, give the URL of the release's
   `_microsoft-store-setup.exe` asset, and `/S` as the silent install
   parameter.

5. For each release, update the package URL to the new version's asset and
   resubmit. Installed copies update themselves from the regular installer in
   between.

## Mac App Store

There is no Mac App Store build, and the current app can't pass review.
[App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
2.4.5 and 2.5.2 require sandboxing, forbid downloading code that adds
features, and forbid update mechanisms other than the App Store. Mirli
downloads audio.cpp engines at runtime, updates itself, and keeps its data
outside an app container. Use the notarized download from
[macOS](#macos) instead.

## What's next

- [About the desktop shell](./DESKTOP-SHELL.md)
- [Desktop app](./DESKTOP.md)
- [RELEASING.md](./RELEASING.md)

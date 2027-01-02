# Desktop app

The desktop app is a [Tauri](https://v2.tauri.app) shell around the same
server and web app you can run from source. It carries its own Node and
server. This page lists the installers, what an unsigned build shows on first
launch, how to check a download, and how updates work. To build the app, see
[Build the desktop app](./DESKTOP-BUILD.md).

## Installation

The [download page](https://mirli.app/download/) picks the right installer
for the system. Every installer is also attached to the
[latest release](https://github.com/mirli-ai/soundbox/releases/latest).
Model weights are downloaded from the **Models** page on first use.

| System | Installer |
|---|---|
| Windows | `Mirli_<VERSION>_x64-setup.exe` (0.8.0 and older: `Soundbox_…`) |
| macOS | `.dmg`: `aarch64` for Apple silicon, `x64` for Intel |
| Linux (x64) | `Mirli_<VERSION>_amd64.AppImage`, or a `.deb` for Debian and Ubuntu |

From 0.8.0 the macOS app is signed and notarized. The Windows installer is not signed yet, so its first launch asks for confirmation:

| System | First launch |
|---|---|
| Windows | SmartScreen says it "protected your PC". **More info > Run anyway** starts the app. |
| macOS | Opens normally from 0.8.0. Older versions were not notarized: **System Settings > Privacy & Security** shows a note about `Soundbox` with **Open Anyway**. |
| Linux | The AppImage must be made executable. The `.deb` installs with `apt`. |

If macOS says the app is "damaged", the download's quarantine flag is the
cause. This command clears it:

```bash
xattr -dr com.apple.quarantine /Applications/Soundbox.app
```

On Linux, these commands start the AppImage or install the `.deb`:

```bash title="AppImage"
chmod +x Soundbox_*.AppImage
./Soundbox_*.AppImage
```

```bash title=".deb"
sudo apt install ./Soundbox_*.deb
```

| Linux requirement | Value |
|---|---|
| FUSE 2, for the AppImage | `libfuse2` on Ubuntu 22.04, `libfuse2t64` on 24.04 |
| glibc | 2.35 or newer: Ubuntu 22.04, Debian 12, Fedora 36 and later. The packages are built on Ubuntu 22.04. |

## Download checksums

From 0.6.3 on, each release carries `SHA256SUMS.txt`, the SHA-256 of each
installer, computed by the release workflow from the attached files. With
the list and the installer in one folder, these commands compare them:

```powershell title="Windows"
(Get-FileHash .\Soundbox_<VERSION>_x64-setup.exe -Algorithm SHA256).Hash
Select-String -Path .\SHA256SUMS.txt -Pattern "x64-setup.exe"
```

```bash title="macOS"
shasum -a 256 --ignore-missing -c SHA256SUMS.txt
```

```bash title="Linux"
sha256sum --ignore-missing -c SHA256SUMS.txt
```

| Result | Meaning |
|---|---|
| Windows prints the same hash twice | The file is the one the release built. |
| macOS or Linux prints `OK` | The same. `--ignore-missing` skips installers you did not download. |
| A `FAILED` line, or two different hashes | The file is not the one the release built. Delete it and download it again from the release page. |

A matching hash shows the file arrived intact and is the one attached to the
release. It does not replace code signing, and the list can't vouch for a
file from anywhere else. In-app updates do not use it; they are verified
against the updater key.

## Linux: blank window or crash on NVIDIA

The Linux app draws its window with the system's WebKitGTK, which has known
trouble with some NVIDIA drivers, mostly under Wayland. The symptoms are a
blank window, or an exit with `Error 71` or
`AcceleratedSurfaceDMABuf was unable to construct a complete framebuffer`.
Each of these variables works around it, in the order Tauri's
[Linux graphics guide](https://v2.tauri.app/develop/debug/linux-graphics/)
suggests trying them:

| Variable | Cost |
|---|---|
| `__NV_DISABLE_EXPLICIT_SYNC=1` | None. |
| `WEBKIT_DISABLE_DMABUF_RENDERER=1` | Gives up the faster rendering path. |
| `WEBKIT_DISABLE_COMPOSITING_MODE=1` | For a window that dies on resize. |

The variable goes in front of the command:

```bash
__NV_DISABLE_EXPLICIT_SYNC=1 ./Soundbox_*.AppImage
```

The app does not set these itself, because most machines don't need them.
The models run on the GPU through audio.cpp either way, so none of them slows
generation.

## Updates

| Property | Behaviour |
|---|---|
| Notice | When the [daily check](./PRIVACY.md#the-daily-update-check) finds a newer version, the open app says so in a small notice at the bottom left, and the sidebar shows **Update to X.Y.Z**. Closing the notice hides it for that version. Nothing downloads yet. |
| Install | Either one opens the release notes. **Download and restart** downloads the update, stops the server, runs the installer and reopens Mirli on the new version. Closing the window before the download finishes cancels the install. |
| Automatic installs | Off by default. With **Settings > Updates & telemetry > Install updates automatically** on, Mirli checks at each launch, waits at most 5 seconds for the answer, and installs on the splash screen before the app opens. |
| Source | `latest.json` from the newest published GitHub Release. A draft release reaches nobody. |
| Failure | A failed check or download is logged, and the app keeps running on the version it has. A download that receives nothing for 30 seconds fails. In the update window, both can be tried again. After a failed install, the next launch within 10 minutes says so and skips the automatic install. |
| Turning it off | **Settings > Updates & telemetry > Check for updates**. With it off, the app makes no update request at all, not even to GitHub, and installs nothing. |
| 0.11.1 and earlier | Installed updates at launch without asking, unless **Check for updates** was off. |
| Checkouts | `npm run desktop` never checks. |
| What is replaced | The app only. Models and projects in the data folder are kept. |
| Verification | Every update is signed with the updater key, separate from Apple and Windows code signing. The app rejects anything that doesn't verify against the public key in `src-tauri/tauri.conf.json`. [RELEASING.md](./RELEASING.md#updater-key) covers the key. |
| Linux | Signed update bundles exist for both the AppImage and the `.deb`, but neither path has been tried on a real install. If an update fails, download the newer package from the releases page. |

The server's own daily version check is separate; see
[PRIVACY.md](./PRIVACY.md).

## Known gaps

- **No Windows code signing yet.** How to turn it on is in
  [Sign the installers](./DESKTOP-BUILD.md#sign-the-installers).
- **Linux is unverified.** Releases include an AppImage and a `.deb` for x64,
  but they have not been run on a real desktop before release. There is no
  arm64 Linux build, and no Flatpak or AUR package.
- **macOS is unverified.** Every model runs through
  [audio.cpp](./AUDIOCPP.md), which has a Metal backend, but none of the
  models marked as verified has been tested on a Mac. Web MIDI is unavailable
  in the macOS desktop shell.

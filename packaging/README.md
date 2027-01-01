# Packages

Files for installing Mirli with winget, Homebrew and the AUR. Nothing here is
submitted automatically.

```bash
node packaging/generate.mjs            # refill from the latest release
node --test packaging/generate.test.mjs
```

The script reads versions and SHA-256 hashes from GitHub's release API into
`release.json` and renders `templates/` from it. Edit the templates, not the
output. **Package manifests** runs the same script when a release is published
and keeps the result as an artifact.

The app, its installer and its bundle are still named `Soundbox`, so the
manifests name both. When that changes in `src-tauri/tauri.conf.json`, the test
fails until the templates follow.

## winget

Rules: [policies](https://github.com/microsoft/winget-pkgs/blob/master/doc/Policies.md),
[first contribution](https://github.com/microsoft/winget-pkgs/blob/master/doc/FirstContribution.md).

1. Install it in Windows Sandbox with winget-pkgs'
   [`SandboxTest.ps1`](https://github.com/microsoft/winget-pkgs/blob/master/doc/tools/SandboxTest.md).
   It should install with no prompts.
2. Fork `microsoft/winget-pkgs` and copy `winget/manifests/` over its
   `manifests/`.
3. Run `winget validate --manifest <FOLDER>` on the version folder.
4. Open a pull request titled `New package: Mirli.Mirli version X.Y.Z`, or
   `Update: Mirli.Mirli to X.Y.Z` later on. One version per pull request. The
   first one asks you to sign Microsoft's contributor agreement.

The installer is unsigned. No winget rule asks for a signature, but every
submission is scanned, and one flagged as unwanted software is refused.

## Homebrew

Rules: [acceptable casks](https://docs.brew.sh/Acceptable-Casks),
[package policy](https://docs.brew.sh/Package-Acceptance-Policy). A project
submitting itself needs 225 stars, 90 forks or 90 watchers, and a repository
at least 30 days old. The app must be notarized, and it is from 0.8.0.

On a Mac with the latest macOS, in a clone of your `Homebrew/homebrew-cask`
fork:

1. Copy `homebrew/Casks/mirli.rb` to `Casks/m/mirli.rb`.
2. Check it, then open the app and generate a sound:

   ```bash
   export HOMEBREW_NO_INSTALL_FROM_API=1
   brew style --cask mirli
   brew audit --new --cask mirli
   brew install --cask mirli
   brew uninstall --cask mirli
   ```

3. Open a pull request titled `mirli X.Y.Z (new cask)`.

Homebrew takes a cask's name from the app bundle, which would make this one
`soundbox`. Say in the pull request that Mirli is the product's name, or rename
the bundle first.

`homebrew/` is also laid out as a tap. Pushed as `mirli-ai/homebrew-tap`, it
installs with `brew install --cask mirli-ai/tap/mirli`.

## AUR

Rules: [submission guidelines](https://wiki.archlinux.org/title/AUR_submission_guidelines).
The package is `mirli-bin`, because it repackages the `.deb`.

1. On Arch, in a copy of `aur/`, run `makepkg -si`, open Mirli and play a
   sound. Run `namcap PKGBUILD` and `namcap mirli-bin-*.pkg.tar.zst`, and fix
   any missing dependency in `templates/PKGBUILD`.
2. Check that `makepkg --printsrcinfo` matches `.SRCINFO`, apart from its
   comment lines.
3. Create an AUR account with an SSH key, then clone
   `ssh://aur@aur.archlinux.org/mirli-bin.git`.
4. Set `git config user.name` and `user.email` in the clone: the AUR shows them
   publicly and they can't be changed later.
5. Copy in `PKGBUILD`, `.SRCINFO` and `LICENSE`, commit, and push to `master`.

The package turns off Mirli's own updater, which can't replace files pacman
owns. New versions reach people only when the AUR package is updated.

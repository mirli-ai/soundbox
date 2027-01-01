# Download models from the command line

The `soundbox` command downloads, tries and removes models without the server
or the app running. The **Models** page in the app uses the same catalogue and
the same downloader.

## Before you begin

- Build Mirli and install the audio.cpp runtime, as described in
  [Run Mirli from source](./INSTALL.md).
- If your data folder is not in the default place, set `MIRLI_DATA_DIR`.
  These commands do not read the server's `--data-dir` flag.

## Download and try a model

1. List the catalogue:

   ```bash
   soundbox list
   ```

   Each line shows a model's id and whether it is downloaded.

2. Download a model's weights:

   ```bash
   mirli pull <MODEL_ID>
   ```

   Replace `<MODEL_ID>` with an id from the list, such as
   `audiocpp-stable-audio-3-sfx`. Mirli downloads only the model's own files,
   not the whole Hugging Face repository.

3. Render a sound to check the model works:

   ```bash
   soundbox run <MODEL_ID> "heavy wooden door slamming" --out test.wav
   ```

   A file named `test.wav` appears in the current folder.

Each model shows its licence before you download it. Some licences allow open
use of the weights but forbid selling what the model makes.

## Remove a model

To free the disk space a model uses, delete its weights:

```bash
soundbox rm <MODEL_ID>
```

## Download a gated model

None of the audio models is gated. The optional Stable Diffusion 3.5 Medium
artwork model is, and so is any custom model you point at a gated
repository. If a download fails with 401 or 403, the repository is gated and
Mirli needs your Hugging Face token. Mirli cannot accept the terms for you.

1. Sign in to Hugging Face and accept the licence on the model's page, such
   as `huggingface.co/stabilityai/stable-diffusion-3.5-medium`.
2. Create a token with **read** access at
   <https://huggingface.co/settings/tokens>.
3. In the app, go to **Settings > Models & engines > Hugging Face token** and
   paste the token. Alternatively, set `HF_TOKEN` in the server's
   environment.
4. Run `mirli pull <MODEL_ID>` again.

The server stores the token in its `settings.json` and never returns it over
the API.

## Download where Hugging Face is blocked

Some networks can't reach huggingface.co. If yours can't, name a mirror of it.
Mirli never picks one for you.

1. In the app, go to **Settings > Models & engines > Download mirror** and
   enter the mirror's address, such as `https://<MIRROR_HOST>`. Alternatively,
   set `HF_ENDPOINT`, the variable Hugging Face's own tools read, in the
   server's environment. The setting wins if both are set.
2. Download the model again.

| Topic | What happens |
|---|---|
| Address | `http://` or `https://` and a host, with no path. A private or local host works in `HF_ENDPOINT`, or in the setting if `MIRLI_IMPORT_PRIVATE_HOSTS` lists it. |
| Checks | Every file must match a checksum that ships with Mirli, or for a model from your `custom.json`, one read from huggingface.co. Without either, the download is refused. |
| Token | Your Hugging Face token goes to huggingface.co only, so gated models don't download from a mirror. |
| Engines | Mirrors serve models. Engines still come from GitHub. |

To use a proxy instead, start the server with Node's proxy support on:

```bash
NODE_USE_ENV_PROXY=1 HTTPS_PROXY=http://<PROXY_HOST>:<PORT> NO_PROXY=localhost,127.0.0.1 mirli
```

Without `NODE_USE_ENV_PROXY=1`, `HTTPS_PROXY` is ignored. It needs Node 22.21
or later, or 24.5 or later. `NO_PROXY` keeps Mirli's requests to its own
engines off the proxy. A mirror entered in Settings is always reached
directly; one in `HF_ENDPOINT` goes through the proxy.

## Resume an interrupted download

If a download stops partway, the partial file is kept.

1. Run `mirli pull <MODEL_ID>` again, or on the **Models** page, click
   **Repair** on the model.

   The download continues from where it stopped.

For what Mirli does at each stage of a download, see
[Download behaviour](./INSTALL-CLI.md#download-behaviour).

## What's next

- [Add your own model](./AUDIOCPP-MODELS.md)
- [Configuration](./INSTALL-CONFIG.md)
- [Command-line reference](./INSTALL-CLI.md)

# Run Mirli from source

This guide builds Mirli from a clone of the repository, installs the audio.cpp
runtime and one sound-effects model, and starts the server. If you want the
app rather than the code, download the installer from
[mirli.app/download](https://mirli.app/download/) instead. To check whether
your computer can run the models, see the
[requirements guide](./REQUIREMENTS.md).

## Before you begin

- Install Node 22.12 or later, and `git`. The repository's `.nvmrc` pins Node
  22, so `nvm use` picks a matching version.
- Make sure you have free disk space for model weights. Each model takes one
  to ten gigabytes.
- Optional: Put `ffmpeg` on your `PATH` if you want MP3, OGG or Opus export.

The commands are the same on Windows, macOS and Linux.

## Build and start Mirli

1. Clone the repository and go into it:

   ```bash
   git clone https://github.com/mirli-ai/soundbox
   cd soundbox
   ```

2. Install the dependencies, which also links the `soundbox` command:

   ```bash
   npm install
   ```

3. Build the web app and the server:

   ```bash
   npm run build
   ```

   The web app is built into `server/web` and the server into `server/dist`.

4. Install the audio.cpp runtime:

   ```bash
   npx mirli model install audiocpp
   ```

   Mirli downloads the build for your OS and GPU and verifies its checksum.

5. Download the sound-effects model, which needs no account:

   ```bash
   npx mirli pull audiocpp-stable-audio-3-sfx
   ```

6. Optional: Render a test sound without starting the server:

   ```bash
   npx mirli run audiocpp-stable-audio-3-sfx "glass breaking" --out test.wav
   ```

   A file named `test.wav` appears in the current folder.

7. Start the server:

   ```bash
   npx mirli
   ```

   The server prints the app's address, `http://127.0.0.1:17494`, and the
   MCP endpoint, `http://127.0.0.1:17494/mcp`.

8. Open `http://127.0.0.1:17494` in your browser.

> [!NOTE]
> To skip the build, run the TypeScript source with
> `npx tsx server/src/cli.ts` in place of `npx mirli`. It takes the same
> subcommands. The rest of these pages write `soundbox` for either one.

## Check which GPU backend is in use

1. With the server running, ask it for its health report:

   ```bash title="macOS / Linux"
   curl http://127.0.0.1:17494/api/health
   ```

   ```powershell title="Windows"
   Invoke-RestMethod http://127.0.0.1:17494/api/health
   ```

2. Read the `device` field. It names the backend Mirli asks audio.cpp to
   use, such as `cuda`, `metal` or `cpu`.

If `device` is `cpu` on a machine with a GPU, see
[Choose a backend](./AUDIOCPP-BINARY.md#choose-a-backend).

## Start the development servers

To work on the code, start the server and the Vite dev server for the UI
together:

```bash
npm run dev
```

Then open `http://localhost:5174`. Vite reloads the page when you edit the
UI, and forwards `/api`, `/mcp`, `/files` and `/artwork` to the server on
port 17494. The other npm scripts are listed in the
[command-line reference](./INSTALL-CLI.md#npm-scripts).

## What's next

- [Download models from the command line](./INSTALL-MODELS.md)
- [Run Mirli in Docker](./INSTALL-DOCKER.md)
- [Troubleshoot a source install](./INSTALL-TROUBLESHOOTING.md)

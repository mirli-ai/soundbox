/**
 * Strings for the /developers page (site/src/routes/developers.tsx).
 *
 * Much of this is the page's copy of the prose in
 * site/src/developers/content.ts. That module stays English and is also what
 * the Markdown twin, /developers/index.md, is written from; the page reads its
 * words from here instead. The arrays below follow the order of the arrays of
 * the same name in content.ts.
 *
 * In the strings copied from content.ts, text in `backticks` is code and a bare
 * https:// URL becomes a link: keep both exactly as written. The tool list,
 * tool descriptions, argument notes and environment variables come from the
 * server's source and stay English.
 */
export default {
  seo: {
    title: "Mirli for developers and AI agents: MCP server, HTTP API and install",
    description:
      "Everything an AI agent needs to install and drive Mirli on one page: desktop, Docker and source installs, MCP config for Claude Code, Cursor, VS Code and Codex, every MCP tool, the HTTP API with curl, environment variables and hardware limits.",
  },
  hero: {
    eyebrow: "Developers · for AI agents",
    title: "Everything an agent needs to run Mirli",
    summary:
      "Mirli is a free, open-source (MIT) app that generates sound effects, music, speech and cloned voices on your own machine from open-weight models. Inference runs locally through the audio.cpp engine on an NVIDIA, Apple or CPU backend, so there is no account, no API key and no per-generation cost. One local server process serves the desktop and web UI, an HTTP API and an MCP server, all on 127.0.0.1:17494, and every result is a WAV file on disk with an absolute path.",
    /** `{image}` is the Docker image name and `{version}` the release, e.g. 0.6.0. */
    identifiers:
      "Some identifiers kept the old name and are what you type: the MCP tools are <code>soundbox.*</code>, the CLI <code>soundbox</code> and the image <code>{image}</code>. The environment variables are <code>MIRLI_*</code>; the old <code>SOUNDBOX_*</code> names still work, and are the only ones 0.5.0 and earlier read. Version {version}.",
    connect: "Connect the MCP server",
    markdown: "This page as Markdown",
  },
  /**
   * `FACTS` in content.ts, in order. A row with no `value` shows the value from
   * content.ts as it is (an address, a command, the repository URL).
   */
  facts: [
    { label: "Server" },
    { label: "MCP endpoint", value: "`{url}` (Streamable HTTP)" },
    { label: "Health check" },
    {
      label: "Auth",
      value:
        "None by default; the server binds to loopback. Set `MIRLI_API_TOKEN` to require `Authorization: Bearer <token>`.",
    },
    { label: "Output", value: "WAV files on local disk, returned as absolute paths" },
    { label: "Licence", value: "MIT (the app). Each model has its own licence." },
    { label: "Docker image", value: "`{image}:latest` (amd64), `:cuda` for NVIDIA" },
    { label: "Source" },
  ],
  nav: {
    label: "On this page",
  },
  /** The section headings, also the "On this page" links. */
  sections: {
    install: "Install",
    connect: "Connect the MCP server",
    tools: "MCP tools ({count})",
    api: "HTTP API",
    env: "Environment variables",
    limits: "Hardware and limits",
    docs: "Full documentation",
  },
  /** Labels for the copy buttons on the code blocks. */
  copy: {
    step: "Copy: {title}",
    config: "Copy the {client} config",
    configFile: "Copy the {client} config file",
  },
  install: {
    intro:
      "Three ways in. All three end with the same server on 127.0.0.1:17494, which is also the MCP server.",
    /** `INSTALL` in content.ts, by id; `steps` in order. */
    paths: {
      desktop: {
        title: "Desktop app (Windows, macOS)",
        when: "A person's own Windows 10/11 x64 or macOS machine (Apple silicon or Intel).",
        steps: [
          "Download the installer for the machine from https://mirli.app/download/ (the latest GitHub release: an `x64-setup.exe`, an `aarch64.dmg` or an `x64.dmg`) and run it. The app carries its own Node and server.",
          "The Windows installer is not signed yet, so its first launch shows SmartScreen. An agent cannot click through that; ask the person to confirm it. The macOS app is signed and notarized.",
          "With the app open, the server answers on `127.0.0.1:17494`:",
        ],
      },
      docker: {
        title: "Docker (Linux server, NAS, rented GPU)",
        when: "A headless machine. Server and web UI in one container, no desktop app. Prebuilt images are amd64 only.",
        steps: [
          "CPU image, port published on loopback only:",
          "NVIDIA GPU (needs the NVIDIA Container Toolkit and a driver that supports CUDA 12.9, 575 or newer on GeForce):",
          "The audio.cpp runtime is already in the image. Pull a model inside the container:",
          "Each release is also tagged by version (`:vX.Y.Z`, `:vX.Y.Z-cuda`). There is no authentication unless `MIRLI_API_TOKEN` is set, so never publish `0.0.0.0:17494` without a token or an authenticating proxy. Reaching `/mcp` by any name other than localhost needs that name in `MIRLI_ALLOWED_HOSTS`.",
        ],
      },
      source: {
        title: "From source (Linux, or any OS)",
        when: "Linux desktops, development, or arm64. Needs Node 22.12+ and git. The CLI is not published to npm.",
        steps: [
          "Clone, build, install the audio.cpp runtime for this machine, and start the server:",
          "`npx mirli` starts the server on port 17494 and serves the web app at the same address. `npx mirli --help` lists the subcommands.",
        ],
      },
    },
    rulesTitle: "Rules for an agent installing Mirli",
    /** `AGENT_RULES` in content.ts. */
    rules: [
      "Check the hardware first. `GET /api/health` reports `device` (`cuda`, `metal` or `cpu`), `gpu_name`, `vram_total_mb` and `vram_free_mb`.",
      "Say what each model costs before downloading it: `GET /api/models` gives `vram_estimate_mb`, `license.name` and `license.commercial` (`yes`, `conditional` or `no`). Wait for a yes.",
      "Never accept a model licence on the person's behalf.",
      "Reuse weights that are already installed; they live under `~/.mirli/models` and are shared by every profile.",
      "Do not change network or firewall settings. The server binds to loopback and needs nothing opened.",
    ],
    walkthrough: "The full walkthrough: <link>docs/INSTALL-AGENT.md</link>.",
  },
  connect: {
    intro:
      "One endpoint, <code>{url}</code>, over Streamable HTTP, with no key by default. The app or <code>soundbox</code> server must be running.",
    /** Before a config file's location, which is in backticks. */
    orIn: "Or in {where}:",
    source: "Syntax from <docs>{client}'s docs</docs>.",
    /**
     * `CLIENTS` in content.ts, by id. Only the prose: the client names, the
     * commands and the config snippets stay as content.ts has them.
     */
    clients: {
      "claude-code": {
        where: "Run in a terminal",
        note: 'Add `--scope user` to make it available in every project. With an access token, add `--header "Authorization: Bearer <token>"`.',
      },
      cursor: {
        where: "`~/.cursor/mcp.json` (every project) or `.cursor/mcp.json` (one project)",
        install: "Add to Cursor",
      },
      vscode: {
        where: "Run in a terminal",
        file: "`.vscode/mcp.json`",
        install: "Add to VS Code",
      },
      codex: {
        where: "Run in a terminal",
        file: "`~/.codex/config.toml`",
      },
      gemini: {
        where: "Run in a terminal",
        file: "`~/.gemini/settings.json` (`httpUrl` is Streamable HTTP; `url` would mean SSE)",
      },
      zed: {
        where: "Zed's `settings.json`",
      },
      stdio: {
        where: "`claude_desktop_config.json`, or the client's own MCP config",
        note: "Claude Desktop's config file takes stdio servers, and its custom connectors connect from Anthropic's cloud, which cannot reach 127.0.0.1. The stdio bridge proxies onto the running server and loads no models. It needs a source checkout after `npm run build` and an absolute path, and covers six tools: `generate`, `enhance_prompt`, `list_models`, `list_sounds`, `get_sound` and `delete_sound`. Use HTTP for the rest. `MIRLI_URL` and `MIRLI_API_TOKEN` point it at another server.",
      },
    },
    /** `MCP_NOTES` in content.ts. */
    notes: [
      "The MCP server runs inside the main Mirli process. There is no separate daemon: if the app or `soundbox` server is running, the tools are there; if not, connecting fails.",
      "The URL has no trailing slash.",
      "The server name in the configs above (`soundbox`) is the client-side label; the tool names are `soundbox.*` whatever you call it.",
      "Generation is serialised: one GPU, one job at a time. Parallel calls queue. Use `variations` for several variations of one idea.",
      "Tool calls block until the audio is on disk and return absolute file paths, so there is no job id to poll over MCP.",
      "Licences are per model. `mirli.list_models` reports `commercial_use` as yes, conditional or no; check it before generating for commercial work.",
      "Optional agent skills ship with the server: `mirli skills install` copies them to `~/.claude/skills/` (`--target cursor` for `~/.cursor/skills/`).",
    ],
  },
  tools: {
    intro:
      "Read from the server's source at build time, so this list is what the server registers. Descriptions are the ones the server sends the model. <code>?</code> marks an optional argument. The grouped walkthrough is the <reference>MCP reference</reference>.",
    noArgs: "No arguments.",
  },
  api: {
    intro:
      "The same server, without MCP. Useful from scripts, game engines and anything that is not an MCP client.",
    /** `API_RULES` in content.ts. */
    rules: [
      "Base URL `http://127.0.0.1:17494`, JSON in and out.",
      "The `Host` header must be `localhost`, `127.0.0.1` or `[::1]` (or a name in `MIRLI_ALLOWED_HOSTS`); anything else is `403`. This blocks DNS rebinding.",
      "`POST`, `PUT`, `PATCH` and `DELETE` under `/api/` need `Content-Type: application/json` (or a raw audio type on uploads) or an `X-Soundbox` header, or they get `403`.",
      "With `MIRLI_API_TOKEN` set, `/api/*`, `/v1/*`, `/mcp`, `/files` and `/artwork` need `Authorization: Bearer <token>`; `GET /api/health` stays open.",
    ],
    /** `CURL` in content.ts, in order. The commands stay as content.ts has them. */
    examples: [
      {
        title: "Is it running, and on what hardware?",
        text: "Version, `device` (`cuda`, `metal` or `cpu`), GPU name, VRAM, loaded model and queue length. Stays open even when a token is set.",
      },
      {
        title: "Which models are there?",
        text: "Every enabled model with `status` (`installed`, `loaded`, …), licence, `max_duration_s` and `vram_estimate_mb`.",
      },
      {
        title: "Download a model",
        text: "Returns `202 { job_id }`. A POST with no JSON body needs the `X-Soundbox` header.",
      },
      {
        title: "Render and get the WAV back in one call",
        text: "`POST /api/render` runs one job, waits, and answers `200 audio/wav`. The body is a `/api/generate` or `/api/speak` body. `400` on bad input, `429` when the queue is full.",
      },
      {
        title: "Queue a generation and follow the job",
        text: "`POST /api/generate` returns `202 { job_id }`. Poll `GET /api/jobs/{id}` (or `GET /api/jobs/{id}/events` for server-sent events) until `status` is `done`, then read `result.sounds`.",
      },
      {
        title: "Find a sound and its file",
        text: "`GET /api/sounds` searches the library; each sound carries `path` (absolute) and `duration_s`.",
      },
      {
        title: "Stream speech as it is made",
        text: '`POST /api/speak/stream` sends server-sent events with base64 16-bit PCM, or raw PCM with `format: "pcm"`. Not a job: it holds the GPU, never queues (`409` when busy), and closing the connection cancels it.',
      },
    ],
    reference: "Every route, with bodies and responses: <link>the HTTP API reference</link>.",
  },
  env: {
    intro: "Read from the table in <link>the environment variables page</link> at build time.",
  },
  /** `LIMITS` in content.ts. */
  limits: [
    { label: "NVIDIA GPU", value: "CUDA. A few GB of VRAM covers the verified models; MiniMax Music 3 wants about 10 GB." },
    { label: "Apple silicon", value: "Metal, with installers for Apple silicon and Intel." },
    {
      label: "AMD or Intel GPU",
      value: "Runs on the CPU unless `MIRLI_AUDIOCPP_BACKEND=vulkan` is set. Vulkan is not yet confirmed on the verified models.",
    },
    { label: "No GPU", value: "Works, slowly: a clip that takes seconds on a GPU takes minutes on the CPU." },
    { label: "Disk", value: "Model weights are one to ten gigabytes each, under `~/.mirli/models`." },
    { label: "Clip length", value: "`duration_s` 0.5–300, clamped to each model's own `max_duration_s` (see `mirli.list_models`)." },
    { label: "Concurrency", value: "One job at a time on one GPU; the rest queue. Streams never queue and answer `409` when the GPU is busy." },
    { label: "Long renders", value: "`/api/render` holds the request open. Behind a proxy with a ~100 s timeout, use `/api/generate` and follow the job." },
    { label: "Platforms", value: "Desktop installers for Windows 10/11 x64, macOS and Linux x64 (AppImage, .deb). Linux arm64 runs from source or Docker. Docker images are amd64 only." },
  ],
  docs: {
    /** `DOCS` in content.ts, in order. */
    items: [
      { label: "Installing with a coding agent", blurb: "The step-by-step guide written for an agent." },
      { label: "Install", blurb: "The CLI, audio.cpp backends, models, Docker, access tokens, every env var." },
      { label: "MCP reference", blurb: "Every tool with arguments, the stdio bridge, telemetry, skills." },
      { label: "HTTP API", blurb: "Every route, request rules, job and model shapes." },
      { label: "Streaming speech", blurb: "SSE and raw PCM speech streams, with client examples." },
      { label: "audio.cpp", blurb: "The native engine, its backends and how to choose one." },
      { label: "Models", blurb: "Every model it runs, with its licence." },
    ],
    filesTitle: "Machine-readable files",
    /**
     * `AGENT_FILES` in content.ts, in order: what each file is. The file names
     * stay as they are; the first, the Markdown twin, is labelled with
     * `hero.markdown`.
     */
    files: [
      "The same content, plain Markdown.",
      "A curated map of the site for language models (llmstxt.org).",
      "This page plus the MCP, API and install docs in one file.",
      "The MCP Registry entry for the server.",
      "How to build, test and change the code, for coding agents.",
    ],
  },
};

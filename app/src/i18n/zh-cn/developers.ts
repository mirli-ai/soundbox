import type { Messages } from "../en";

const developers: Messages["developers"] = {
  seo: {
    title: "面向开发者和 AI 智能体的 Mirli：MCP 服务器、HTTP API 和安装",
    description:
      "AI 智能体安装和驱动 Mirli 所需的一切都在这一页：桌面版、Docker 和源码安装，Claude Code、Cursor、VS Code 和 Codex 的 MCP 配置，全部 MCP 工具，带 curl 示例的 HTTP API，环境变量和硬件限制。",
  },
  hero: {
    eyebrow: "开发者 · 面向 AI 智能体",
    title: "智能体运行 Mirli 所需的一切",
    summary:
      "Mirli 是一款免费开源（MIT）的应用，用开放权重模型在你自己的电脑上生成音效、音乐、语音和克隆声音。推理通过 audio.cpp 引擎在 NVIDIA、Apple 或 CPU 后端本地运行，所以无需账号，无需 API 密钥，也不按次收费。一个本地服务器进程同时提供桌面和网页界面、HTTP API 以及 MCP 服务器，全部在 127.0.0.1:17494 上，每个结果都是磁盘上的一个 WAV 文件，附带绝对路径。",
    identifiers:
      "部分标识符沿用了旧名，输入时要用它们：MCP 工具是 <code>soundbox.*</code>，CLI 是 <code>soundbox</code>，镜像是 <code>{image}</code>。环境变量是 <code>MIRLI_*</code>；旧的 <code>SOUNDBOX_*</code> 名称仍然有效，也是 0.5.0 及更早版本唯一会读取的名称。版本 {version}。",
    connect: "连接 MCP 服务器",
    markdown: "本页的 Markdown 版本",
  },
  facts: [
    { label: "服务器" },
    { label: "MCP 端点", value: "`{url}`（Streamable HTTP）" },
    { label: "健康检查" },
    {
      label: "鉴权",
      value:
        "默认没有；服务器只绑定回环地址。设置 `MIRLI_API_TOKEN` 后，请求需要带 `Authorization: Bearer <token>`。",
    },
    { label: "输出", value: "本地磁盘上的 WAV 文件，以绝对路径返回" },
    { label: "许可证", value: "MIT（应用本身）。每个模型有自己的许可证。" },
    { label: "Docker 镜像", value: "`{image}:latest`（amd64），NVIDIA 用 `:cuda`" },
    { label: "源码" },
  ],
  nav: {
    label: "本页内容",
  },
  sections: {
    install: "安装",
    connect: "连接 MCP 服务器",
    tools: "MCP 工具（{count}）",
    api: "HTTP API",
    env: "环境变量",
    limits: "硬件与限制",
    docs: "完整文档",
  },
  copy: {
    step: "复制：{title}",
    config: "复制 {client} 配置",
    configFile: "复制 {client} 配置文件",
  },
  install: {
    intro:
      "三种安装方式，最终都会在 127.0.0.1:17494 上运行同一个服务器，它也就是 MCP 服务器。",
    paths: {
      desktop: {
        title: "桌面应用（Windows、macOS）",
        when: "用户自己的 Windows 10/11 x64 或 macOS 电脑（Apple 芯片或 Intel）。",
        steps: [
          "从 https://mirli.app/download/ 下载对应电脑的安装包（最新的 GitHub release：`x64-setup.exe`、`aarch64.dmg` 或 `x64.dmg`）并运行。应用自带 Node 和服务器。",
          "Windows 安装包尚未签名，所以首次启动会弹出 SmartScreen。智能体无法点击通过，请让用户确认。macOS 应用已签名并通过公证。",
          "应用打开后，服务器会在 `127.0.0.1:17494` 上响应：",
        ],
      },
      docker: {
        title: "Docker（Linux 服务器、NAS、租用的 GPU）",
        when: "无界面的机器。服务器和网页界面在同一个容器里，没有桌面应用。预构建镜像仅支持 amd64。",
        steps: [
          "CPU 镜像，端口只发布在回环地址上：",
          "NVIDIA GPU（需要 NVIDIA Container Toolkit，以及支持 CUDA 12.9 的驱动，GeForce 为 575 或更新版本）：",
          "镜像里已经包含 audio.cpp 运行时。在容器内拉取一个模型：",
          "每个版本也会按版本号打标签（`:vX.Y.Z`、`:vX.Y.Z-cuda`）。除非设置了 `MIRLI_API_TOKEN`，否则没有任何鉴权，所以在没有令牌或鉴权代理的情况下，切勿发布 `0.0.0.0:17494`。如果要用 localhost 以外的名称访问 `/mcp`，需要把该名称加入 `MIRLI_ALLOWED_HOSTS`。",
        ],
      },
      source: {
        title: "从源码运行（Linux 或任何系统）",
        when: "Linux 桌面、开发环境或 arm64。需要 Node 22.12+ 和 git。CLI 没有发布到 npm。",
        steps: [
          "克隆、构建、为这台机器安装 audio.cpp 运行时，然后启动服务器：",
          "`npx mirli` 会在 17494 端口启动服务器，并在同一地址提供网页应用。`npx mirli --help` 会列出所有子命令。",
        ],
      },
    },
    rulesTitle: "智能体安装 Mirli 时的规则",
    rules: [
      "先检查硬件。`GET /api/health` 会报告 `device`（`cuda`、`metal` 或 `cpu`）、`gpu_name`、`vram_total_mb` 和 `vram_free_mb`。",
      "下载每个模型前先说明它的代价：`GET /api/models` 提供 `vram_estimate_mb`、`license.name` 和 `license.commercial`（`yes`、`conditional` 或 `no`）。等用户同意后再下载。",
      "绝不代替用户接受模型许可证。",
      "复用已经安装的权重；它们位于 `~/.mirli/models`，所有配置文件共享。",
      "不要修改网络或防火墙设置。服务器只绑定回环地址，不需要开放任何端口。",
    ],
    walkthrough: "完整的安装流程：<link>docs/INSTALL-AGENT.md</link>。",
  },
  connect: {
    intro:
      "只有一个端点 <code>{url}</code>，使用 Streamable HTTP，默认不需要密钥。应用或 <code>soundbox</code> 服务器必须在运行。",
    orIn: "或者写在 {where} 里：",
    source: "语法来自 <docs>{client} 的文档</docs>。",
    clients: {
      "claude-code": {
        where: "在终端中运行",
        note: '加上 `--scope user` 可在所有项目中使用。如果使用访问令牌，再加上 `--header "Authorization: Bearer <token>"`。',
      },
      cursor: {
        where: "`~/.cursor/mcp.json`（所有项目）或 `.cursor/mcp.json`（单个项目）",
        install: "添加到 Cursor",
      },
      vscode: {
        where: "在终端中运行",
        file: "`.vscode/mcp.json`",
        install: "添加到 VS Code",
      },
      codex: {
        where: "在终端中运行",
        file: "`~/.codex/config.toml`",
      },
      gemini: {
        where: "在终端中运行",
        file: "`~/.gemini/settings.json`（`httpUrl` 表示 Streamable HTTP；`url` 则表示 SSE）",
      },
      zed: {
        where: "Zed 的 `settings.json`",
      },
      stdio: {
        where: "`claude_desktop_config.json`，或客户端自己的 MCP 配置",
        note: "Claude Desktop 的配置文件只接受 stdio 服务器，而它的自定义连接器是从 Anthropic 的云端发起连接的，访问不到 127.0.0.1。stdio 桥接会把请求代理到正在运行的服务器上，本身不加载任何模型。它需要一份执行过 `npm run build` 的源码，以及一个绝对路径，覆盖六个工具：`generate`、`enhance_prompt`、`list_models`、`list_sounds`、`get_sound` 和 `delete_sound`。其余工具请用 HTTP。用 `MIRLI_URL` 和 `MIRLI_API_TOKEN` 可以把它指向另一台服务器。",
      },
    },
    notes: [
      "MCP 服务器运行在 Mirli 主进程里，没有单独的守护进程：只要应用或 `soundbox` 服务器在运行，工具就可用；否则连接会失败。",
      "URL 末尾没有斜杠。",
      "上面配置中的服务器名称（`soundbox`）只是客户端这边的标签；无论你叫它什么，工具名都是 `soundbox.*`。",
      "生成是串行的：一块 GPU，一次一个任务。并行调用会排队。想对同一个想法要多个变体，用 `variations`。",
      "工具调用会等到音频写入磁盘后，再返回绝对文件路径，所以通过 MCP 不需要轮询任务 ID。",
      "许可证按模型区分。`mirli.list_models` 会把 `commercial_use` 报告为 yes、conditional 或 no；为商业项目生成前请先检查。",
      "服务器附带可选的智能体技能：`mirli skills install` 会把它们复制到 `~/.claude/skills/`（加 `--target cursor` 则复制到 `~/.cursor/skills/`）。",
    ],
  },
  tools: {
    intro:
      "在构建时从服务器源码读取，所以这份列表就是服务器实际注册的工具。描述就是服务器发给模型的原文。<code>?</code> 表示可选参数。分组讲解见 <reference>MCP 参考</reference>。",
    noArgs: "无参数。",
  },
  api: {
    intro:
      "同一个服务器，不经过 MCP。适合在脚本、游戏引擎以及任何非 MCP 客户端中使用。",
    rules: [
      "基础 URL 为 `http://127.0.0.1:17494`，输入输出都是 JSON。",
      "`Host` 请求头必须是 `localhost`、`127.0.0.1` 或 `[::1]`（或 `MIRLI_ALLOWED_HOSTS` 中的名称），否则返回 `403`。这样可以防止 DNS 重绑定攻击。",
      "`/api/` 下的 `POST`、`PUT`、`PATCH` 和 `DELETE` 请求需要带 `Content-Type: application/json`（上传时也可以是原始音频类型）或 `X-Soundbox` 请求头，否则返回 `403`。",
      "设置 `MIRLI_API_TOKEN` 后，`/api/*`、`/v1/*`、`/mcp`、`/files` 和 `/artwork` 都需要 `Authorization: Bearer <token>`；`GET /api/health` 仍然开放。",
    ],
    examples: [
      {
        title: "它在运行吗？用的什么硬件？",
        text: "版本、`device`（`cuda`、`metal` 或 `cpu`）、GPU 名称、显存、已加载的模型和队列长度。即使设置了令牌也保持开放。",
      },
      {
        title: "有哪些模型？",
        text: "每个已启用的模型，附带 `status`（`installed`、`loaded` 等）、许可证、`max_duration_s` 和 `vram_estimate_mb`。",
      },
      {
        title: "下载模型",
        text: "返回 `202 { job_id }`。没有 JSON 请求体的 POST 需要带 `X-Soundbox` 请求头。",
      },
      {
        title: "一次调用生成并取回 WAV",
        text: "`POST /api/render` 运行一个任务，等待完成，然后返回 `200 audio/wav`。请求体与 `/api/generate` 或 `/api/speak` 相同。输入有误时返回 `400`，队列满时返回 `429`。",
      },
      {
        title: "提交生成任务并跟踪进度",
        text: "`POST /api/generate` 返回 `202 { job_id }`。轮询 `GET /api/jobs/{id}`（或用 `GET /api/jobs/{id}/events` 接收服务器推送事件），直到 `status` 为 `done`，然后读取 `result.sounds`。",
      },
      {
        title: "查找声音及其文件",
        text: "`GET /api/sounds` 搜索音频库；每个声音都带有 `path`（绝对路径）和 `duration_s`。",
      },
      {
        title: "边生成边流式传输语音",
        text: '`POST /api/speak/stream` 以服务器推送事件发送 base64 编码的 16 位 PCM，设置 `format: "pcm"` 则发送原始 PCM。它不是任务：会独占 GPU，从不排队（忙时返回 `409`），关闭连接即取消。',
      },
    ],
    reference: "每个路由及其请求体和响应：<link>HTTP API 参考</link>。",
  },
  env: {
    intro: "在构建时从<link>环境变量页面</link>中的表格读取。",
  },
  limits: [
    { label: "NVIDIA GPU", value: "CUDA。8 GB 显存就能运行 ACE-Step 1.5 Turbo；MiniMax Music 3 需要约 10 GB。" },
    { label: "Apple 芯片", value: "Metal，提供 Apple 芯片和 Intel 的安装包。" },
    {
      label: "AMD 或 Intel GPU",
      value: "除非设置了 `MIRLI_AUDIOCPP_BACKEND=vulkan`，否则在 CPU 上运行。Vulkan 尚未在已验证的模型上确认可用。",
    },
    { label: "没有 GPU", value: "能用，但很慢：在 GPU 上几秒钟的片段，在 CPU 上要几分钟。" },
    { label: "磁盘", value: "每个模型的权重在 1 到 10 GB 之间，位于 `~/.mirli/models`。" },
    { label: "片段长度", value: "`duration_s` 为 0.5–300，并受限于每个模型自己的 `max_duration_s`（见 `mirli.list_models`）。" },
    { label: "并发", value: "一块 GPU 一次只运行一个任务，其余排队。流式传输从不排队，GPU 忙时返回 `409`。" },
    { label: "长时间生成", value: "`/api/render` 会一直保持请求打开。如果前面有超时约 100 秒的代理，请改用 `/api/generate` 并跟踪任务。" },
    { label: "平台", value: "提供 Windows 10/11 x64、macOS 和 Linux x64（AppImage、.deb）的桌面安装包。Linux arm64 需从源码或通过 Docker 运行。Docker 镜像仅支持 amd64。" },
  ],
  docs: {
    items: [
      { label: "用编程智能体安装", blurb: "专为智能体编写的分步指南。" },
      { label: "安装", blurb: "CLI、audio.cpp 后端、模型、Docker、访问令牌和全部环境变量。" },
      { label: "MCP 参考", blurb: "每个工具及其参数、stdio 桥接、遥测和技能。" },
      { label: "HTTP API", blurb: "每个路由、请求规则、任务和模型的数据结构。" },
      { label: "流式语音", blurb: "SSE 和原始 PCM 语音流，附客户端示例。" },
      { label: "audio.cpp", blurb: "原生引擎、它的后端，以及如何选择。" },
      { label: "模型", blurb: "它能运行的每个模型，以及各自的许可证。" },
    ],
    filesTitle: "机器可读文件",
    files: [
      "相同的内容，纯 Markdown 格式。",
      "为语言模型精选的网站地图（llmstxt.org）。",
      "本页加上 MCP、API 和安装文档，合并为一个文件。",
      "该服务器在 MCP Registry 中的条目。",
      "写给编程智能体的说明：如何构建、测试和修改代码。",
    ],
  },
};

export default developers;

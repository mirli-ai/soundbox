<div align="center">

# Mirli

**免费、开源、本地运行的 ElevenLabs 和 Suno 替代品。**

一款 AI 音效生成器、AI 音乐和歌曲生成器、文本转语音和声音克隆应用，在你自己的电脑上运行开放权重模型。可以在多轨时间线上编排所有内容，把语音实时流式传输到游戏或聊天智能体里，也可以让 Claude Code、Cursor 或任何 MCP 智能体来驱动它。无需账号，没有点数，可离线使用。采用 MIT 许可证。

[下载](#下载) · [功能](#功能) · [面向智能体](#面向智能体) · [模型](#模型) · [文档](#文档) · [官网](https://mirli.app/zh-cn/) · [Patreon](https://patreon.com/soundboxai)

[English](../../README.md) · [Español](README.es.md) · [Deutsch](README.de.md) · [Português (Brasil)](README.pt-br.md) · **简体中文** · [Français](README.fr.md) · [العربية](README.ar.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Türkçe](README.tr.md) · [Bahasa Indonesia](README.id.md) · [Tiếng Việt](README.vi.md) · [Polski](README.pl.md)

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-mirli-ai-soundbox-07cf9153/badge.svg)](https://www.tensorblock.co/mcp/servers/github-mirli-ai-soundbox-07cf9153)

[![最新版本](https://img.shields.io/github/v/release/mirli-ai/soundbox?label=release)](https://github.com/mirli-ai/soundbox/releases/latest)
[![MIT 许可证](https://img.shields.io/badge/licence-MIT-2ea44f)](../../LICENSE)
[![MCP 服务器](https://img.shields.io/badge/MCP-27%20tools-6b4fbb)](../../docs/MCP.md)
[![Patreon](https://img.shields.io/badge/Patreon-support-f96854?logo=patreon&logoColor=white)](https://patreon.com/soundboxai)

<img src="../../site/public/product/app-studio.webp" alt="Mirli Studio：剧本分配给三个声音，下方的时间线上有五条轨道，分别是旁白、对白、背景音乐、环境音和音效，旁边是音频库" width="880">

</div>

> Mirli 的前身是 Soundbox，仓库仍沿用这个名字。命令是 `mirli`，MCP 工具是 `mirli.*`；旧的 `soundbox` 命令和 `soundbox.*` 工具名仍然有效。环境变量是 `MIRLI_*`；旧的 `SOUNDBOX_*` 名称仍然有效。

## 功能

**音效和环境音。** 写下材质、动作和空间，就能得到拟音、游戏音效、界面音效和无缝循环的环境音，格式为 WAV。[试听示例](https://mirli.app/zh-cn/sfx/) · [提示词指南](../../docs/GENERATING.md)

**音乐和歌曲。** 用风格提示词生成纯音乐和循环，或根据歌词生成带人声的完整歌曲。可以延长曲目、换一种风格翻唱，或者重绘其中一段。[试听曲目](https://mirli.app/zh-cn/music/)

**文本转语音和声音克隆。** 45 个语音模型，从 Kokoro 到 Chatterbox、IndexTTS 2 和 Fish Audio S2 Pro。用最多五段录制或上传的音频克隆一个声音，保存在 Voice Lab 里，随处复用。声音转换能把一段录音变成另一个人的声音。

**流式语音。** `POST /api/speak/stream` 在台词还在生成时就开始发送音频，可以是服务器推送事件，也可以是原始 16 位 PCM，适合游戏对白和实时聊天智能体。在 RTX 5080 上，VoxCPM2 大约 0.2 秒就能输出第一段音频。[流式传输文档](../../docs/STREAMING.md)

**音轨分离。** 用 HTDemucs 或 RoFormer 模型把任意曲目拆分成人声、鼓、贝斯和其他部分。

**多轨 Studio。** 一条时间线，带效果器链、MIDI 和钢琴卷帘、混音和导出功能。粘贴一份剧本，把保存的声音分配给各行台词，再在下面铺上音乐、环境音和音效。[Studio 文档](../../docs/STUDIO.md)

**智能体、MCP 和 API。** 一个带有 27 个工具的 MCP 服务器，支持 Claude Code、Cursor 和其他客户端；三个智能体技能，其中一个能完成整套游戏音效；一个本地 HTTP API；以及兼容 OpenAI 的 `/v1/audio/speech` 和 `/v1/audio/transcriptions` 路由。

**属于你，在你的电脑上。** 目录中有 67 个模型，其中四个经过验证并默认启用，每个在下载前都会显示许可证。所有内容都保存在 `~/.mirli` 下的一个 SQLite 文件和一个 WAV 文件夹里。配置文件可以为每个游戏或客户分别保存音频库。如果你也想用托管模型，可以通过自定义端点接入你自己的 ElevenLabs 或 fal 密钥。

<picture>
  <source media="(prefers-color-scheme: light)" srcset="site/public/product/app-dashboard-light.webp">
  <img src="../../site/public/product/app-dashboard.webp" alt="Mirli 仪表盘：一列图标侧边栏，Studio、Music 和 SFX 快捷入口，一排标签卡片，以及带许可证徽章、模型和时长的最近声音列表" width="880">
</picture>

<details>
<summary><b>更多截图</b> · 音频库、音乐、音效、模型、详情、语音</summary>
<br>

| | |
|---|---|
| <img src="../../site/public/product/app-library.webp" alt="Library：类型标签页，带筛选按钮的搜索框，音乐、音效和语音在同一个列表里，显示标签、许可证和模型，底部播放器正在播放 Low Tide"> | <img src="../../site/public/product/app-music.webp" alt="Music 页面：包含模型、歌词开关、风格和速度的 Create 面板，旁边是七首曲目，显示许可证、模型和时长，播放器正在播放主题曲"> |
| **Library。** 每个版本都在一个列表里，播放器在底部。 | **Music。** Create 面板旁边就是它生成的曲目。 |
| <img src="../../site/public/product/app-sfx.webp" alt="SFX 页面：带时长、变体数、种子、步数和 CFG 的提示词框，旁边是来自两个模型的十个音效，显示许可证徽章和时长"> | <img src="../../site/public/product/app-models.webp" alt="Models 页面：Fast、Balanced、Quality 和 Max 四个模型包，每个都为音效、音乐和语音各指定一个模型，并标明大小"> |
| **音效。** 描述它，设定时长，生成。 | **Models。** 四个模型包，也可以逐个挑选模型。 |
| <img src="../../site/public/product/app-details.webp" alt="停靠在 Library 右侧的详情面板：Rain on tin roof 的波形和裁剪工具，以及它的生成设置：模型、提示词、种子、步数和时长"> | <img src="../../site/public/product/app-voice-lab.webp" alt="Voice Lab：五个声音以卡片和表格形式显示，标明每个声音的类型、模型和朗读次数"> |
| **详情。** 波形、编辑工具和生成它的确切设置。 | **Voice Lab。** 你的声音，克隆的或内置的，以及每个读了多少。 |
| <img src="../../site/public/product/app-voice-new.webp" alt="新建声音：三张卡片，分别是从音频片段克隆、使用模型内置声音、导入声音文件"> | <img src="../../site/public/product/app-voice-clone.webp" alt="克隆声音：可上传或录制最多五段音频的区域、片段计时器，以及名称、模型和备注字段"> |
| **新建声音。** 克隆、选一个内置声音，或者导入。 | **克隆。** 同一位说话人的最多五段音频，录制或上传均可。 |

</details>

## 下载

[下载页面](https://mirli.app/zh-cn/download/)会为你的系统挑选合适的安装包。也可以直接下载：

| 平台 | 安装包 |
|---|---|
| **Windows** 10 和 11（x64） | [`Mirli_x.y.z_x64-setup.exe`](https://mirli.app/zh-cn/download/) |
| **macOS**，Apple 芯片 | [`Mirli_x.y.z_aarch64.dmg`](https://mirli.app/zh-cn/download/) |
| **macOS**，Intel | [`Mirli_x.y.z_x64.dmg`](https://mirli.app/zh-cn/download/) |
| **Linux** x64（glibc 2.35+） | [`Mirli_x.y.z_amd64.AppImage` 或 `.deb`](https://github.com/mirli-ai/soundbox/releases/latest) |

安装包自带运行时。安装包目前还没有签名，所以首次启动时需要你确认（[在哪里确认](../../docs/DESKTOP.md#installation)）。打开 SFX，描述材质、动作和空间，然后生成：第一个模型会在你选择时下载，下载前会先显示它的许可证。

| 硬件 | 预期表现 |
|---|---|
| NVIDIA GPU（Windows、Linux） | CUDA。几 GB 显存就能运行已验证的模型；MiniMax Music 3 需要约 10 GB。 |
| AMD 或 Intel GPU | 除非设置 `MIRLI_AUDIOCPP_BACKEND=vulkan`，否则在 CPU 上运行（[设置方法](../../docs/AUDIOCPP-BINARY.md#choose-a-backend)）。Vulkan 尚未在已验证的模型上确认可用，欢迎反馈。 |
| Apple 芯片 | Metal。 |
| 没有独立显卡 | 能用，但很慢。在 GPU 上几秒钟的片段，在 CPU 上要几分钟。 |

Docker 和从源码运行（包括 Linux arm64）见[从源码运行](#从源码运行)。

### 用提示词安装

把下面这段粘贴到 Claude Code、Cursor 或 Codex 里：

```text
Install Mirli on this machine and confirm it works, following
https://github.com/mirli-ai/soundbox/blob/main/docs/INSTALL-AGENT.md
```

这份指南会让智能体先检查 GPU 和显存，在下载每个模型前向你展示它的大小和许可证，绝不替你接受非商用许可证，最后生成一个声音，并告诉你 WAV 文件在哪里。

## 面向智能体

启动 Mirli，然后把它添加到你的客户端。

```bash
claude mcp add --transport http mirli http://127.0.0.1:17494/mcp
```

Cursor 和其他 MCP 客户端使用 `{ "type": "http", "url": "http://127.0.0.1:17494/mcp" }`。然后就可以提要求了：“给这个游戏加一个关门声和一个拾取金币的声音”“用两个角色的声音读这三句台词”“写一段 20 秒的加载界面循环音乐”。智能体会得到 27 个工具，涵盖声音、语音、多轨 story 和你打开的 Studio，还有三个技能：`soundbox-sfx`、`soundbox-sound-pass` 和 `soundbox-voice-story`。所有工具、stdio 桥接和技能的说明见 [docs/MCP.md](../../docs/MCP.md)。

<img src="../../site/public/product/app-agents.webp" alt="Agents 页面：当天的调用次数、MCP 地址和可复制的 Claude Code 命令，以及三个已连接过的智能体" width="880">

## 模型

每个模型都通过原生运行时 [audio.cpp](../../docs/AUDIOCPP.md) 运行，所以不需要配置 Python。以下模型经过端到端验证并默认启用：

| 模型 | 适合 | 许可证 | 商用 |
|---|---|---|---|
| **Stable Audio 3.0 SFX** | 音效、拟音、环境音 | Stability AI Community | ⚠️ 年收入低于 100 万美元 |
| **Stable Audio 3.0 Small Music** | 纯音乐、循环 | Stability AI Community | ⚠️ 年收入低于 100 万美元 |
| **ACE-Step 1.5 Turbo** | 带歌词的歌曲；延长、翻唱、重绘 | MIT | ✅ 可以 |
| **MiniMax Music 3** | 带歌词的歌曲，约需 10 GB 显存 | MiniMax-Music3 Community | ⚠️ 有条件 |

<details>
<summary><b>目录中另有 63 个</b> · 45 个文本转语音、6 个音乐、2 个音效、4 个音轨分离、5 个声音转换、1 个语音转写</summary>
<br>

| 类型 | 数量 | 包括 |
|---|---|---|
| 文本转语音 | 45 | Chatterbox、Fish Audio S2 Pro、IndexTTS 2、VibeVoice、Higgs Audio v3、Qwen3-TTS、CosyVoice 3、Kokoro 等；其中几个可以用参考音频克隆声音 |
| 音乐 | 6 | ACE-Step 1.5 Base 和 XL、Stable Audio 3.0 Medium、HeartMuLa、MiniMax H3 |
| 音效 | 2 | MiDashengLM-Gen、ControlFoley |
| 音轨分离 | 4 | HTDemucs（4 轨和 6 轨）、BS-RoFormer、Mel-Band RoFormer |
| 声音转换 | 5 | RVC、Seed-VC（两个模型）、MioCodec、MeanVC2 |
| 语音转写 | 1 | Qwen3-ASR |

VibeVoice 1.5B、MiDashengLM-Gen、HTDemucs 6 轨和 Chatterbox Turbo 也已端到端运行过；其余的在有人反馈之前都标记为未验证。2026 年 10 月新增的 19 个模型需要 audio.cpp 0.9.2 或更新版本（`mirli model install audiocpp` 会获取最新版）。

</details>

无法确认许可证的模型一律按非商用处理。以上只是摘要，不构成法律建议：发布模型生成的内容之前，请先阅读每个许可证。

## 与托管服务对比

| | 托管服务（ElevenLabs、Suno 等） | Mirli |
|---|---|---|
| 运行在 | 他们的 GPU | 你的电脑 |
| 费用 | 订阅或点数 | 你的电费 |
| 账号 | 必须注册 | 不需要 |
| 模型 | 闭源、调校过、表现稳定 | 开放权重，质量因模型而异 |
| 输出权利 | 他们的服务条款 | 生成它的模型的许可证，事先就会告诉你 |
| 离线 | 不支持 | 支持，下载权重后即可 |
| 智能体 | HTTP API | HTTP API 和 MCP 服务器 |
| 源码 | 闭源 | MIT |

## 从源码运行

<details>
<summary><b>Node、Docker 和 HTTP API</b></summary>
<br>

需要 Node 22.12 或更新版本。不需要 Python，也不需要 CUDA 工具包。

```bash
git clone https://github.com/mirli-ai/soundbox
cd soundbox
npm install
npm run dev
```

这会在 17494 端口启动服务器，并在 <http://localhost:5174> 启动界面。`npm run dev:mock` 可以在没有 GPU 和服务器的情况下运行界面（见 [CONTRIBUTING.md](../../CONTRIBUTING.md)）。

**Docker。** 服务器和网页界面以无界面方式运行在同一个容器里，容器内已包含 audio.cpp 运行时。默认使用 CPU；要用 GPU，加上 CUDA 覆盖配置。两种方式都会从 GHCR 拉取预构建镜像（`:latest`、`:cuda`，或带版本号的 `:v0.4.0` 和 `:v0.4.0-cuda`）。

```bash
docker compose up -d
docker compose -f docker-compose.yml -f docker-compose.cuda.yml up -d
```

如果想从本地代码构建，加上 `-f docker-compose.build.yml`（CUDA 再加 `-f docker-compose.build-cuda.yml`）和 `--build`；见 [docs/INSTALL.md](../../docs/INSTALL-DOCKER.md)。

除非设置了 `MIRLI_API_TOKEN`，否则没有任何鉴权，所以请把端口留在 localhost 上，或者设置令牌并通过 HTTPS 提供服务，同时把 `MIRLI_ALLOWED_HOSTS` 设为你访问它所用的名称。详见 [docs/INSTALL.md](../../docs/INSTALL-ACCESS.md#access-token)。

**HTTP API。** 应用能做的一切，都可以通过 17494 端口调用：

```bash
curl -X POST http://127.0.0.1:17494/api/generate \
  -H 'Content-Type: application/json' \
  -d '{"model":"audiocpp-stable-audio-3-sfx","prompt":"heavy wooden door slamming in a stone corridor","duration_s":3}'
```

耗时较长的任务会返回一个 ID 和一个服务器推送事件流。所有路由见 [docs/API.md](../../docs/API.md)。

任何可以设置 OpenAI base URL 的工具都能用 Mirli 生成语音：把它指向 `http://127.0.0.1:17494/v1`，即可使用 `/v1/audio/speech` 和 `/v1/audio/transcriptions`。见[兼容 OpenAI 的路由](../../docs/API-OPENAI.md)。

为 ElevenLabs 编写的应用可以把 base URL 改为 `http://127.0.0.1:17494/elevenlabs`。见[兼容 ElevenLabs 的路由](../../docs/API-ELEVENLABS.md)。

</details>

## 文档

| 如果你想 | 阅读 |
|---|---|
| 把它跑起来，或解决首次运行的问题 | [从源码运行](../../docs/INSTALL.md) · [桌面版](../../docs/DESKTOP.md) · [故障排除](../../docs/INSTALL-TROUBLESHOOTING.md) |
| 写出这些模型能听懂的提示词 | [生成](../../docs/GENERATING.md) |
| 编排、混音和导出 | [Studio](../../docs/STUDIO.md) · [Library](../../docs/LIBRARY.md) |
| 用智能体或脚本驱动它 | [MCP](../../docs/MCP.md) · [HTTP API](../../docs/API.md) |
| 添加或验证模型 | [audio.cpp](../../docs/AUDIOCPP.md) · [参与贡献](../../CONTRIBUTING.md) |
| 了解各部分如何协作 | [架构](../../docs/ARCHITECTURE.md) |

## 常见问题

**我能出售生成的内容吗？** 取决于模型。Stable Audio 在年收入低于 100 万美元时免费，ACE-Step 1.5 采用 MIT 许可证，许可证无法确认的模型标记为非商用。每个模型的条款都写在应用里它的卡片上。

**需要 GPU 吗？** 不需要，但用 CPU 生成很慢。上面的硬件表格说明了预期表现。

**能在 Mac 上用吗？** 提供 Apple 芯片和 Intel 的安装包，audio.cpp 也能在 Metal 上运行。

**怎么卸载？** 删除应用和 `~/.mirli` 即可。没有账号需要注销，也没有上传过任何内容。

## Star 历史

<a href="https://www.star-history.com/#mirli-ai/soundbox&Date">
 <picture>
   <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=mirli-ai/soundbox&type=Date&theme=dark" />
   <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=mirli-ai/soundbox&type=Date" />
   <img alt="mirli-ai/soundbox 的 Star 历史图表" src="https://api.star-history.com/svg?repos=mirli-ai/soundbox&type=Date" />
 </picture>
</a>

## 许可证

Mirli 采用 [MIT](../../LICENSE) 许可证。模型权重则不是（[详情](../../MODEL-WEIGHTS.md)）：每个模型都有自己的许可证，你能如何使用生成的音频，由生成它的模型的许可证决定。只克隆你有权使用的声音。Mirli 按你的指示下载权重，不会再分发。`site/public/` 下的示例媒体是用第三方模型生成的，来源说明见 [ASSETS.md](../../ASSETS.md)。

Mirli 的名称和标志是商标，不在 MIT 许可证的覆盖范围内。[TRADEMARK.md](../../TRADEMARK.md) 说明了如何使用它们；简单来说，可以自由地谈论 Mirli，但给你的 fork 另起一个名字。

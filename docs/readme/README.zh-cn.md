<div align="center">

# Mirli

**在自己的电脑上制作音效、音乐和语音。**

免费开源。无需账号，没有点数，离线也能用。

[安装](#安装) · [智能体](#在智能体中使用) · [模型](#模型) · [文档](#文档) · [官网](https://mirli.app/zh-cn/) · [Patreon](https://patreon.com/soundboxai)

[![最新版本](https://img.shields.io/github/v/release/mirli-ai/soundbox?label=release)](https://github.com/mirli-ai/soundbox/releases/latest)
[![MIT 许可证](https://img.shields.io/badge/licence-MIT-2ea44f)](../../LICENSE)
[![Mirli MCP server](https://glama.ai/mcp/servers/mirli-ai/soundbox/badges/score.svg)](https://glama.ai/mcp/servers/mirli-ai/soundbox)
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-mirli-ai-soundbox-07cf9153/badge.svg)](https://www.tensorblock.co/mcp/servers/github-mirli-ai-soundbox-07cf9153)

<img src="../../site/public/product/app-studio.webp" alt="Mirli 工作室：由三个声音朗读的脚本，下方时间线包含旁白、对白、音乐、环境声和音效" width="880">

<sub>[English](../../README.md) · [Español](README.es.md) · [Deutsch](README.de.md) · [Português (Brasil)](README.pt-br.md) · **简体中文** · [Français](README.fr.md) · [العربية](README.ar.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Türkçe](README.tr.md) · [Bahasa Indonesia](README.id.md) · [Tiếng Việt](README.vi.md) · [Polski](README.pl.md)</sub>

</div>

## 能做什么

- **音效。** 描述材质、动作和空间，得到一个 WAV 文件。[试听](https://mirli.app/zh-cn/sfx/)
- **音乐和歌曲。** 用风格描述生成纯音乐，或用你的歌词生成完整歌曲。可以延长、翻唱或重做其中一段。[试听](https://mirli.app/zh-cn/music/)
- **语音。** 45 个文本转语音模型。用一小段录音克隆声音，或在生成的同时把[语音流式传输](../../docs/STREAMING.md)到游戏里。
- **工作室。** 人声、音乐、环境声和音效都在一条时间线上，带效果器机架、MIDI 和钢琴卷帘。
- **有声书。** 导入一本书，给每个角色配上声音，导出带章节的 MP3 或 M4B。
- **分轨。** 把一首曲子拆成人声、鼓、贝斯和其他部分。
- **智能体。** Claude Code、Cursor 和其他 MCP 客户端可以替你制作并编排声音。

你制作的一切都保存在自己的硬盘上，音频库会记录每个声音的提示词、模型和种子。

**下一个版本**（已在 `main` 分支）：用文字描述一个声音、制作无缝循环、为 Godot、Unity 和 Unreal 导出，以及给混音做母带处理。

| | |
|---|---|
| <img src="../../site/public/product/app-sfx.webp" alt="SFX 页面：提示词输入框和音效列表"> | <img src="../../site/public/product/app-music.webp" alt="Music 页面：风格、歌词和速度，旁边是曲目列表"> |
| 音效 | 音乐 |
| <img src="../../site/public/product/app-audiobook-cast.webp" alt="有声书编辑器：章节、标注了说话人的段落和角色表"> | <img src="../../site/public/product/app-voice-design.webp" alt="用文字描述的声音，以及可供选择的三个版本"> |
| 有声书 | 用文字描述声音（下一个版本） |

## 安装

| 系统 | 下载 |
|---|---|
| **Windows** 10 和 11 | [`Mirli_x.y.z_x64-setup.exe`](https://mirli.app/zh-cn/download/) |
| **macOS**，Apple 芯片 | [`Mirli_x.y.z_aarch64.dmg`](https://mirli.app/zh-cn/download/) |
| **macOS**，Intel | [`Mirli_x.y.z_x64.dmg`](https://mirli.app/zh-cn/download/) |
| **Linux** x64，glibc 2.35+ | [`.AppImage` 或 `.deb`](https://github.com/mirli-ai/soundbox/releases/latest) |

打开 SFX，描述一个声音，点击 Generate。选中第一个模型时会先显示它的许可证，然后才下载。

macOS 应用已签名并经过公证。Windows 安装程序尚未签名，首次启动时 Windows 会要求你确认（[操作方法](../../docs/DESKTOP.md#installation)）。

NVIDIA 显卡使用 CUDA，Apple 芯片使用 Metal。AMD 和 Intel 显卡默认使用 CPU，除非你[启用 Vulkan](../../docs/AUDIOCPP-BINARY.md#choose-a-backend)。没有 GPU 也能用，只是原本几秒的片段可能要几分钟。

也可以[用 Docker](../../docs/INSTALL-DOCKER.md) 或[从源码](../../docs/INSTALL.md)运行，或者把下面这段话粘贴给你的编程智能体：

```text
Install Mirli on this machine and confirm it works, following
https://github.com/mirli-ai/soundbox/blob/main/docs/INSTALL-AGENT.md
```

## 在智能体中使用

启动 Mirli，然后连接 Claude Code：

```bash
claude mcp add --transport http mirli http://127.0.0.1:17494/mcp
```

接着提出要求，例如“给这个游戏加上关门声和捡金币的声音”，或“用两个角色的声音读这三句台词”。其他客户端、全部工具和技能见 [MCP 指南](../../docs/MCP.md)。

另外还有 [HTTP API](../../docs/API.md)，语音和转写提供 [OpenAI 兼容接口](../../docs/API-OPENAI.md)。

## 模型

所有模型都通过 [audio.cpp](../../docs/AUDIOCPP.md) 运行，不需要配置 Python。以下四个经过完整验证，默认启用：

| 模型 | 适合 | 商业使用 |
|---|---|---|
| Stable Audio 3.0 SFX | 音效、环境声 | 年收入低于 100 万美元 |
| Stable Audio 3.0 Small Music | 纯音乐、循环 | 年收入低于 100 万美元 |
| ACE-Step 1.5 Turbo | 带歌词的歌曲 | 可以（MIT） |
| MiniMax Music 3 | 带歌词的歌曲，约需 10 GB 显存 | 有条件 |

[模型目录](../../docs/AUDIOCPP-CATALOG.md)里还有 63 个。在有人反馈运行情况之前，其中大多数标记为未验证。每个模型都有自己的许可证，下载前会显示。许可证不明确的模型，Mirli 一律按非商用处理。

## 文档

[快速上手](../../docs/GET-STARTED.md) · [编写提示词](../../docs/GENERATING.md) · [工作室](../../docs/STUDIO.md) · [有声书](../../docs/AUDIOBOOKS.md) · [故障排除](../../docs/TROUBLESHOOTING.md) · [参与贡献](../../CONTRIBUTING.md)

## 许可证

Mirli 采用 [MIT](../../LICENSE) 许可证。模型则不是（[详情](../../MODEL-WEIGHTS.md)），一个声音能怎么用，取决于生成它的模型的许可证。请只克隆你有权使用的声音。

Mirli 原名 Soundbox，仓库仍沿用这个名字。Mirli 的名称和标志是[商标](../../TRADEMARK.md)。

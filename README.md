<div align="center">

# Mirli

<a href="https://mirli.app/media/mirli-claude.mp4"><img src="site/public/docs/gifs/ask-claude.gif" alt="Just ask Claude: a Claude chat installs the Mirli plugin and builds the Scrooge scene from A Christmas Carol in the Mirli studio, voices first, then the sounds around them" width="880"></a>

[Watch with sound](https://mirli.app/media/mirli-claude.mp4) (0:59)

**Make sound effects, music and speech on your own computer.**

Free and open source. No account, no credits, and it works offline.

[Install](#install) · [Agents](#use-it-from-an-agent) · [Models](#models) · [Docs](#docs) · [Website](https://mirli.app/) · [Patreon](https://patreon.com/soundboxai)

[![Latest release](https://img.shields.io/github/v/release/mirli-ai/soundbox?label=release)](https://github.com/mirli-ai/soundbox/releases/latest)
[![MIT licence](https://img.shields.io/badge/licence-MIT-2ea44f)](LICENSE)
[![Mirli MCP server](https://glama.ai/mcp/servers/mirli-ai/soundbox/badges/score.svg)](https://glama.ai/mcp/servers/mirli-ai/soundbox)
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-mirli-ai-soundbox-07cf9153/badge.svg)](https://www.tensorblock.co/mcp/servers/github-mirli-ai-soundbox-07cf9153)

<img src="site/public/product/app-studio.webp" alt="The Mirli studio: a script read by three voices, above a timeline of narration, dialogue, music, ambience and sound effects" width="880">

<sub>**English** · [Español](docs/readme/README.es.md) · [Deutsch](docs/readme/README.de.md) · [Português (Brasil)](docs/readme/README.pt-br.md) · [简体中文](docs/readme/README.zh-cn.md) · [Français](docs/readme/README.fr.md) · [العربية](docs/readme/README.ar.md) · [日本語](docs/readme/README.ja.md) · [한국어](docs/readme/README.ko.md) · [Türkçe](docs/readme/README.tr.md) · [Bahasa Indonesia](docs/readme/README.id.md) · [Tiếng Việt](docs/readme/README.vi.md) · [Polski](docs/readme/README.pl.md)</sub>

</div>

## What it does

- **Sound effects.** Describe the material, the action and the space, and get a WAV. [Hear some](https://mirli.app/sfx/)
- **Music and songs.** Instrumentals from a style, or whole songs from your lyrics. Extend, cover or repaint them. [Hear some](https://mirli.app/music/)
- **Speech.** 45 text-to-speech models. Clone a voice from a short recording, or [stream speech](docs/STREAMING.md) into a game while it is being generated.
- **Studio.** Voices, music, ambience and effects on one timeline, with effects racks, MIDI and a piano roll.
- **Audiobooks.** Import a book, give each character a voice, and export MP3 or M4B with chapters.
- **Stems.** Split a track into vocals, drums, bass and the rest.
- **Agents.** Claude Code, Cursor and other MCP clients can make the sounds and arrange them for you.

Everything you make stays on your disk, and the library keeps the prompt, model and seed behind each sound.

**In the next release** (on `main` now): describe a voice in words, make seamless loops, export for Godot, Unity and Unreal, and master a mix.

| | |
|---|---|
| <img src="site/public/product/app-sfx.webp" alt="The SFX page: a prompt box beside a list of sound effects"> | <img src="site/public/product/app-music.webp" alt="The Music page: style, lyrics and tempo beside a list of tracks"> |
| Sound effects | Music |
| <img src="site/public/product/app-audiobook-cast.webp" alt="The audiobook editor: chapters, paragraphs with their speakers, and the cast"> | <img src="site/public/product/app-voice-design.webp" alt="A voice described in words, with three takes to choose from"> |
| Audiobooks | Describe a voice (next release) |

## Install

| System | Download |
|---|---|
| **Windows** 10 and 11 | [`Mirli_x.y.z_x64-setup.exe`](https://mirli.app/download/) |
| **macOS**, Apple silicon | [`Mirli_x.y.z_aarch64.dmg`](https://mirli.app/download/) |
| **macOS**, Intel | [`Mirli_x.y.z_x64.dmg`](https://mirli.app/download/) |
| **Linux** x64, glibc 2.35+ | [`.AppImage` or `.deb`](https://github.com/mirli-ai/soundbox/releases/latest) |

Open SFX, describe a sound and press Generate. The first model downloads when you pick it, after you have seen its licence.

The macOS app is signed and notarized. The Windows installer isn't signed yet, so Windows asks you to confirm the first launch ([how](docs/DESKTOP.md#installation)).

NVIDIA cards use CUDA and Apple silicon uses Metal. AMD and Intel cards use the CPU unless you [turn on Vulkan](docs/AUDIOCPP-BINARY.md#choose-a-backend). Without a GPU it still works, but a clip that takes seconds can take minutes.

You can also run it [with Docker](docs/INSTALL-DOCKER.md) or [from source](docs/INSTALL.md), or paste this into your coding agent:

```text
Install Mirli on this machine and confirm it works, following
https://github.com/mirli-ai/soundbox/blob/main/docs/INSTALL-AGENT.md
```

## Use it from an agent

Start Mirli, then connect Claude Code:

```bash
claude mcp add --transport http mirli http://127.0.0.1:17494/mcp
```

Now ask for something: "add a door slam and a coin pickup to this game", or "voice these three lines as two characters". Other clients, every tool and the skills are in [the MCP guide](docs/MCP.md).

There is also an [HTTP API](docs/API.md), with [OpenAI-compatible routes](docs/API-OPENAI.md) for speech and transcription.

## Models

Every model runs through [audio.cpp](docs/AUDIOCPP.md), so there is no Python to set up. These four are verified end to end and on by default:

| Model | Good for | Commercial use |
|---|---|---|
| Stable Audio 3.0 SFX | Sound effects, ambience | Under $1M revenue |
| Stable Audio 3.0 Small Music | Instrumentals, loops | Under $1M revenue |
| ACE-Step 1.5 Turbo | Songs with lyrics | Yes (MIT) |
| MiniMax Music 3 | Songs with lyrics, about 10 GB of VRAM | With conditions |

The [catalog](docs/AUDIOCPP-CATALOG.md) has 63 more. Most are marked unverified until someone reports how they run. Each model has its own licence, shown before you download it. If a licence is unclear, Mirli treats the model as non-commercial.

## Docs

[Get started](docs/GET-STARTED.md) · [Write prompts](docs/GENERATING.md) · [Studio](docs/STUDIO.md) · [Audiobooks](docs/AUDIOBOOKS.md) · [Troubleshooting](docs/TROUBLESHOOTING.md) · [Contributing](CONTRIBUTING.md)

## Licence

Mirli is [MIT](LICENSE). The models are not ([details](MODEL-WEIGHTS.md)), and the licence of the model that made a sound decides what you can do with it. Clone only voices you have permission to use.

Mirli used to be called Soundbox, and the repository keeps that name. The Mirli name and logo are [trademarks](TRADEMARK.md).

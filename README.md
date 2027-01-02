<div align="center">

# Mirli

<a href="https://mirli.app/media/mirli-claude.mp4"><img src="site/public/docs/gifs/ask-claude.gif" alt="Just ask Claude: a Claude chat installs the Mirli plugin and builds the Scrooge scene from A Christmas Carol in the Mirli studio, voices first, then the sounds around them" width="880"></a>

[Watch with sound](https://mirli.app/media/mirli-claude.mp4) (0:59)

**Free, open-source, local alternative to ElevenLabs and Suno.**

An AI sound effects generator, AI music and song generator, text-to-speech and
voice cloning app that runs open-weight models on your own computer. Arrange it all
on a multi-track timeline, stream speech into a game or a chat agent, or let
Claude Code, Cursor or any MCP agent drive it. No account, no credits, works
offline. MIT licensed.

[Download](#download) · [Features](#features) · [For agents](#for-agents) · [Models](#models) · [Docs](#docs) · [Website](https://mirli.app/) · [Patreon](https://patreon.com/soundboxai)

**English** · [Español](docs/readme/README.es.md) · [Deutsch](docs/readme/README.de.md) · [Português (Brasil)](docs/readme/README.pt-br.md) · [简体中文](docs/readme/README.zh-cn.md) · [Français](docs/readme/README.fr.md) · [العربية](docs/readme/README.ar.md) · [日本語](docs/readme/README.ja.md) · [한국어](docs/readme/README.ko.md) · [Türkçe](docs/readme/README.tr.md) · [Bahasa Indonesia](docs/readme/README.id.md) · [Tiếng Việt](docs/readme/README.vi.md) · [Polski](docs/readme/README.pl.md)

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-mirli-ai-soundbox-07cf9153/badge.svg)](https://www.tensorblock.co/mcp/servers/github-mirli-ai-soundbox-07cf9153)

[![Latest release](https://img.shields.io/github/v/release/mirli-ai/soundbox?label=release)](https://github.com/mirli-ai/soundbox/releases/latest)
[![MIT licence](https://img.shields.io/badge/licence-MIT-2ea44f)](LICENSE)
[![MCP server](https://img.shields.io/badge/MCP-54%20tools-6b4fbb)](docs/MCP.md)
[![mirli-ai/soundbox MCP server](https://glama.ai/mcp/servers/mirli-ai/soundbox/badges/score.svg)](https://glama.ai/mcp/servers/mirli-ai/soundbox)
[![Patreon](https://img.shields.io/badge/Patreon-support-f96854?logo=patreon&logoColor=white)](https://patreon.com/soundboxai)

<img src="site/public/product/app-studio.webp" alt="The Mirli studio: a script cast across three voices above a timeline with narration, dialogue, a music bed, ambience and sound effects on five lanes, and the library beside it" width="880">

</div>

> Mirli was formerly Soundbox, and the repository keeps that name. The command
> is `mirli` and the MCP tools are `mirli.*`; the old `soundbox` command and
> `soundbox.*` tool names still work. Environment variables are `MIRLI_*`; the
> old `SOUNDBOX_*` names still work.

## Features

**Sound effects and ambience.** Type the material, the action and the space,
and get foley, game SFX, UI sounds and seamless ambience loops as WAV files.
[Hear the samples](https://mirli.app/sfx/) · [Prompting guide](docs/GENERATING.md)

<img src="site/public/docs/gifs/sfx-generate.gif" alt="Typing a creaking-door prompt on the SFX tab, clicking Generate, the take rendering at the top of the list, then playing it" width="720">

**Music and songs.** Instrumentals and loops from a style prompt, or full songs
with vocals from a lyric sheet. Extend a track, cover it in another style, or
repaint a section. [Hear tracks](https://mirli.app/music/)

**Text-to-speech and voice cloning.** 45 speech models, from Kokoro to
Chatterbox, IndexTTS 2 and Fish Audio S2 Pro. Clone a voice from up to five
clips, recorded or uploaded, and keep it in Voice Lab to reuse anywhere.
Voice conversion turns one recording into another voice.

**Streaming speech.** `POST /api/speak/stream` sends audio while the line is
still being generated, as server-sent events or raw 16-bit PCM, for game
dialogue and live chat agents. VoxCPM2 gets first audio out in about 0.2
seconds on an RTX 5080. [Streaming docs](docs/STREAMING.md)

**Stem separation.** Split any track into vocals, drums, bass and the rest with
HTDemucs or RoFormer models.

**Multi-track studio.** A timeline with effects racks, MIDI and a piano roll,
mixdown and export. Paste a script, cast saved voices onto its lines, and lay
music, ambience and effects underneath.
[Studio docs](docs/STUDIO.md)

**Audiobooks.** Import an EPUB, PDF, DOCX, text file or web page, or start from
one of 42 bundled public-domain classics. Cast a narrator and a voice per
character, fix pronunciations, voice it paragraph by paragraph with takes and
locks, lay music and ambience under each chapter with ducking, then master to
the ACX numbers and export MP3, WAV, FLAC or M4B with chapters. Listen in the
app's own player, with read-along. An assistant in the editor turns a request
into steps you accept or reject. [Audiobook docs](docs/AUDIOBOOKS.md)

<img src="site/public/product/app-audiobook-cast.webp" alt="The audiobook editor: chapters on the left, the open chapter's paragraphs with each one's speaker and status, the Cast tab with the narrator and two characters, and the chapter timeline along the bottom" width="720">

**Quality check.** Every render is checked as it is saved for silence,
clipping and a level that is too loud, and speech is checked against its
script when a transcription model is installed. A bad take is made once more
with a new seed; one that fails twice is kept and labelled in the Library.

**Agents, MCP and API.** An MCP server with 54 tools for Claude Code, Cursor
and other clients, three agent skills including a full game sound pass, a local
HTTP API, and OpenAI-compatible `/v1/audio/speech` and
`/v1/audio/transcriptions` routes.

**Yours, on your machine.** 67 models in the catalog, four verified and on by
default, each with its licence shown before download. Everything lives in one
SQLite file and a folder of WAVs under `~/.mirli`. Profiles keep a separate
library per game or client. Deleted sounds, sessions and books wait in the
Trash for 30 days. Bring your own ElevenLabs or fal key through custom
endpoints if you want a hosted model too.

<picture>
  <source media="(prefers-color-scheme: light)" srcset="site/public/product/app-dashboard-light.webp">
  <img src="site/public/product/app-dashboard.webp" alt="The Mirli dashboard: a sidebar of icons, Studio, Music and SFX shortcuts, a shelf of tag tiles and a list of recent sounds with licence badges, models and lengths" width="880">
</picture>

<details>
<summary><b>More screenshots</b> · studio, audiobooks, library, music, sound effects, models, voices, trash</summary>
<br>

| | |
|---|---|
| <img src="site/public/docs/gifs/studio-play.gif" alt="The demo trailer playing in the studio: the playhead crosses narration, dialogue, music, ambience and effects lanes while the script follows the line being read"> | <img src="site/public/docs/gifs/audiobook-assistant.gif" alt="Typing a request into the audiobook editor's Assistant tab, the plan card with two steps, Accept all, and the narrator changing to Juno"> |
| **Studio.** Five lanes under a cast script, playing. | **Audiobook assistant.** Ask for a change, accept the plan. |
| <img src="site/public/product/app-listen-player.webp" alt="The full-screen audiobook player: cover, chapter, skips, speed and sleep timer, with read-along text highlighting the paragraph being read"> | <img src="site/public/product/app-audiobook-acx.webp" alt="The ACX check in the audiobook export dialog: each chapter's RMS, peak, noise floor and room tone marked pass"> |
| **Listen.** Your books, with read-along. | **ACX check.** Each chapter against the ACX numbers. |
| <img src="site/public/product/app-library.webp" alt="The Library: kind tabs, a search box with filter pills, music, sound effects and speech in one list with their tags, licence and model, and the bottom player holding Low Tide"> | <img src="site/public/product/app-music.webp" alt="The Music page: the Create panel with model, lyrics switch, styles and tempo, beside seven tracks with their licence, model and length, and the main theme in the player"> |
| **Library.** Every take in one list, with the player along the bottom. | **Music.** The Create panel beside the tracks it has made. |
| <img src="site/public/product/app-sfx.webp" alt="The SFX page: a prompt box with duration, variations, seed, steps and CFG, beside ten sound effects from two models with their licence badges and lengths"> | <img src="site/public/product/app-models.webp" alt="The Models page: the Fast, Balanced, Quality and Max packs, each naming one model for sound effects, music and voice with its size"> |
| **Sound effects.** Describe it, set a length, generate. | **Models.** Four packs, or pick models one at a time. |
| <img src="site/public/product/app-details.webp" alt="The details panel docked on the right of the Library: a waveform for Rain on tin roof with trim tools and its generation settings: model, prompt, seed, steps and duration"> | <img src="site/public/product/app-voice-lab.webp" alt="Voice Lab: five voices as cards and as a table with the kind, model and number of reads of each"> |
| **Details.** Waveform, edits and the exact settings that made it. | **Voice Lab.** Your voices, cloned or built in, and how much each has read. |
| <img src="site/public/product/app-voice-new.webp" alt="Voice creation: three cards, Clone from clips, Built-in voice from a model, and Import a voice file"> | <img src="site/public/product/app-voice-clone.webp" alt="Clone a voice: an upload or record area for up to five clips, a clip timer, and name, model and notes fields"> |
| **New voice.** Clone it, pick a built-in, or import one. | **Clone.** Up to five clips of one speaker, recorded or uploaded. |
| <img src="site/public/docs/gifs/undo-delete.gif" alt="Deleting a sound from its menu, the toast with Undo, and the sound back in the list after Undo"> | <img src="site/public/product/app-trash.webp" alt="The Trash page with a deleted audiobook, when it was deleted and the days left, and Restore and Delete forever"> |
| **Undo.** Delete without a question; take it back from the toast. | **Trash.** Anything deleted waits 30 days. |

</details>

## Download

The [download page](https://mirli.app/download/) picks the installer for your system. Or take one directly:

| Platform | Installer |
|---|---|
| **Windows** 10 and 11 (x64) | [`Mirli_x.y.z_x64-setup.exe`](https://mirli.app/download/) |
| **macOS**, Apple silicon | [`Mirli_x.y.z_aarch64.dmg`](https://mirli.app/download/) |
| **macOS**, Intel | [`Mirli_x.y.z_x64.dmg`](https://mirli.app/download/) |
| **Linux** x64 (glibc 2.35+) | [`Mirli_x.y.z_amd64.AppImage` or `.deb`](https://github.com/mirli-ai/soundbox/releases/latest) |

The installer carries its own runtime. The macOS app is signed and notarized.
The Windows installer is not signed yet, so its first launch asks you to
confirm ([where](docs/DESKTOP.md#installation)). Open
SFX, describe the material, the action and the space, and generate: the first
model downloads when you pick it, with its licence shown first.

| Hardware | What to expect |
|---|---|
| NVIDIA GPU (Windows, Linux) | CUDA. A few GB of VRAM covers the verified models; MiniMax Music 3 wants about 10 GB. |
| AMD or Intel GPU | Runs on the CPU unless you set `MIRLI_AUDIOCPP_BACKEND=vulkan` ([how](docs/AUDIOCPP-BINARY.md#choose-a-backend)). Vulkan is not yet confirmed on the verified models; reports welcome. |
| Apple silicon | Metal. |
| No dedicated GPU | Works, slowly. A clip that takes seconds on a GPU takes minutes on the CPU. |

Docker and running from source (Linux arm64 included) are under [Run from source](#run-from-source).

### Install with a prompt

Paste this into Claude Code, Cursor or Codex:

```text
Install Mirli on this machine and confirm it works, following
https://github.com/mirli-ai/soundbox/blob/main/docs/INSTALL-AGENT.md
```

The guide tells the agent to check the GPU and VRAM first, to show you each
model's size and licence before downloading it, never to accept a
non-commercial licence for you, and to finish by generating one sound and
telling you where the WAV is.

## For agents

Start Mirli, then add it to your client.

```bash
claude mcp add --transport http mirli http://127.0.0.1:17494/mcp
```

Cursor and other MCP clients take `{ "type": "http", "url": "http://127.0.0.1:17494/mcp" }`.
Then ask: "add a door slam and a coin pickup to this game", "voice these three
lines as two characters", "write a 20-second loading-screen loop". The agent
gets 54 tools for sounds, speech, multi-track stories, audiobooks and the studio you have open, and three skills:
`soundbox-sfx`, `soundbox-sound-pass` and `soundbox-voice-story`. Every tool,
the stdio bridge and the skills are in [docs/MCP.md](docs/MCP.md).

<img src="site/public/product/app-agents.webp" alt="The Agents page: call counts for the day, the MCP address and the Claude Code command to copy, and three agents that have connected" width="880">

## Models

Every model runs through [audio.cpp](docs/AUDIOCPP.md), a native runtime, so
there is no Python to set up. Verified end to end and on by default:

| Model | Good for | Licence | Commercial use |
|---|---|---|---|
| **Stable Audio 3.0 SFX** | Sound effects, foley, ambience | Stability AI Community | ⚠️ Under $1M revenue |
| **Stable Audio 3.0 Small Music** | Instrumental music, loops | Stability AI Community | ⚠️ Under $1M revenue |
| **ACE-Step 1.5 Turbo** | Songs with lyrics; extend, cover, repaint | MIT | ✅ Yes |
| **MiniMax Music 3** | Songs with lyrics, about 10 GB VRAM | MiniMax-Music3 Community | ⚠️ Conditional |

<details>
<summary><b>63 more in the catalog</b> · 45 text-to-speech, 6 music, 2 SFX, 4 stem separation, 5 voice conversion, 1 transcription</summary>
<br>

| Kind | Count | Includes |
|---|---|---|
| Text-to-speech | 45 | Chatterbox, Fish Audio S2 Pro, IndexTTS 2, VibeVoice, Higgs Audio v3, Qwen3-TTS, CosyVoice 3, Kokoro and more; several clone from a reference clip |
| Music | 6 | ACE-Step 1.5 Base and XL, Stable Audio 3.0 Medium, HeartMuLa, MiniMax H3 |
| Sound effects | 2 | MiDashengLM-Gen, ControlFoley |
| Stem separation | 4 | HTDemucs (4- and 6-stem), BS-RoFormer, Mel-Band RoFormer |
| Voice conversion | 5 | RVC, Seed-VC (two models), MioCodec, MeanVC2 |
| Transcription | 1 | Qwen3-ASR |

VibeVoice 1.5B, MiDashengLM-Gen, HTDemucs 6-stem and Chatterbox Turbo have also
been run end to end; the rest are marked unverified until someone reports. The
19 added in October 2026 need audio.cpp 0.9.2 or newer
(`mirli model install audiocpp` fetches the latest).

</details>

Any model whose licence could not be established is treated as non-commercial.
This is a summary, not legal advice: read each licence before you ship what a
model made.

## Compared with a hosted service

| | Hosted (ElevenLabs, Suno and similar) | Mirli |
|---|---|---|
| Runs on | Their GPUs | Your machine |
| Cost | Subscription or credits | Your electricity |
| Account | Required | None |
| Models | Closed, tuned, consistent | Open weights; quality varies by model |
| Output rights | Their terms of service | The licence of the model that made it, shown up front |
| Offline | No | Yes, once the weights are downloaded |
| Agents | HTTP API | HTTP API and an MCP server |
| Source | Closed | MIT |

## Run from source

<details>
<summary><b>Node, Docker and the HTTP API</b></summary>
<br>

Requires Node 22.12 or later. No Python, no CUDA toolkit.

```bash
git clone https://github.com/mirli-ai/soundbox
cd soundbox
npm install
npm run dev
```

This starts the server on port 17494 and the UI on <http://localhost:5174>.
`npm run dev:mock` runs the UI with no GPU or server (see [CONTRIBUTING.md](CONTRIBUTING.md)).

**Docker.** The server and web UI run headless in one container with the
audio.cpp runtime inside. CPU by default; add the CUDA override for a GPU. Both
pull the prebuilt image from GHCR (`:latest`, `:cuda`, or a version such as
`:v0.4.0` and `:v0.4.0-cuda`).

```bash
docker compose up -d
docker compose -f docker-compose.yml -f docker-compose.cuda.yml up -d
```

To build from the checkout instead, add `-f docker-compose.build.yml`
(and `-f docker-compose.build-cuda.yml` for CUDA) and `--build`; see
[docs/INSTALL-DOCKER.md](docs/INSTALL-DOCKER.md).

There is no authentication unless you set `MIRLI_API_TOKEN`, so keep the
port on localhost, or set a token and serve it over HTTPS, and set
`MIRLI_ALLOWED_HOSTS` to the name you reach it by. Details are in
[docs/INSTALL-ACCESS.md](docs/INSTALL-ACCESS.md#access-token).

**HTTP API.** Everything the app does is available on port 17494:

```bash
curl -X POST http://127.0.0.1:17494/api/generate \
  -H 'Content-Type: application/json' \
  -d '{"model":"audiocpp-stable-audio-3-sfx","prompt":"heavy wooden door slamming in a stone corridor","duration_s":3}'
```

Long jobs return an id with a server-sent event stream. Every route is in
[docs/API.md](docs/API.md).

Anything with an OpenAI base URL setting can use Mirli for speech: point it at
`http://127.0.0.1:17494/v1` for `/v1/audio/speech` and
`/v1/audio/transcriptions`. See
[OpenAI-compatible routes](docs/API-OPENAI.md).

An app written for ElevenLabs can point its base URL at
`http://127.0.0.1:17494/elevenlabs`. See
[ElevenLabs-compatible routes](docs/API-ELEVENLABS.md).

</details>

## Docs

| If you want to | Read |
|---|---|
| Get it running, or fix a first run | [Run from source](docs/INSTALL.md) · [Desktop](docs/DESKTOP.md) · [Troubleshooting](docs/INSTALL-TROUBLESHOOTING.md) |
| Write prompts these models answer | [Generating](docs/GENERATING.md) |
| Arrange, mix and export | [Studio](docs/STUDIO.md) · [Library](docs/LIBRARY.md) |
| Make an audiobook | [Audiobooks](docs/AUDIOBOOKS.md) |
| Drive it from an agent or a script | [MCP](docs/MCP.md) · [HTTP API](docs/API.md) |
| Add or verify a model | [audio.cpp](docs/AUDIOCPP.md) · [Contributing](CONTRIBUTING.md) |
| Understand how the pieces fit | [Architecture](docs/ARCHITECTURE.md) |

## FAQ

**Can I sell what I make?** It depends on the model. Stable Audio is free under
$1M revenue, ACE-Step 1.5 is MIT, and models with an unestablished licence are
marked non-commercial. Each model's terms are on its card in the app.

**Do I need a GPU?** No, but CPU generation is slow. The hardware table above
says what to expect.

**Does it work on a Mac?** There are installers for Apple silicon and Intel,
and audio.cpp runs on Metal.

**How do I remove it?** Delete the app and `~/.mirli`. There is no account
to close and nothing was uploaded.

## Star history

<a href="https://www.star-history.com/#mirli-ai/soundbox&Date">
 <picture>
   <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=mirli-ai/soundbox&type=Date&theme=dark" />
   <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=mirli-ai/soundbox&type=Date" />
   <img alt="Star history chart for mirli-ai/soundbox" src="https://api.star-history.com/svg?repos=mirli-ai/soundbox&type=Date" />
 </picture>
</a>

## Licence

Mirli is [MIT](LICENSE). The model weights are not ([details](MODEL-WEIGHTS.md)): each carries its own
licence, and what you can do with generated audio is governed by the licence of
the model that made it. Clone only voices you have permission to use. Mirli
downloads weights at your direction and does not redistribute them. Example
media under `site/public/` was generated with third-party models; its
provenance is in [ASSETS.md](ASSETS.md).

The Mirli name and logo are trademarks and aren't covered by the MIT licence.
[TRADEMARK.md](TRADEMARK.md) says how to use them; in short, talk about Mirli
freely, and give a fork its own name.

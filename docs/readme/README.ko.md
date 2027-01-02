<div align="center">

# Mirli

**효과음, 음악, 음성을 내 컴퓨터에서 만드세요.**

무료 오픈소스 앱입니다. 계정도 크레딧도 필요 없고 오프라인에서도 작동합니다.

[설치](#설치) · [에이전트](#에이전트에서-사용하기) · [모델](#모델) · [문서](#문서) · [웹사이트](https://mirli.app/ko/) · [Patreon](https://patreon.com/soundboxai)

[![최신 릴리스](https://img.shields.io/github/v/release/mirli-ai/soundbox?label=release)](https://github.com/mirli-ai/soundbox/releases/latest)
[![MIT 라이선스](https://img.shields.io/badge/licence-MIT-2ea44f)](../../LICENSE)
[![Mirli MCP server](https://glama.ai/mcp/servers/mirli-ai/soundbox/badges/score.svg)](https://glama.ai/mcp/servers/mirli-ai/soundbox)
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-mirli-ai-soundbox-07cf9153/badge.svg)](https://www.tensorblock.co/mcp/servers/github-mirli-ai-soundbox-07cf9153)

<img src="../../site/public/product/app-studio.webp" alt="Mirli 스튜디오: 세 목소리가 읽는 대본과 내레이션, 대사, 음악, 환경음, 효과음 타임라인" width="880">

<sub>[English](../../README.md) · [Español](README.es.md) · [Deutsch](README.de.md) · [Português (Brasil)](README.pt-br.md) · [简体中文](README.zh-cn.md) · [Français](README.fr.md) · [العربية](README.ar.md) · [日本語](README.ja.md) · **한국어** · [Türkçe](README.tr.md) · [Bahasa Indonesia](README.id.md) · [Tiếng Việt](README.vi.md) · [Polski](README.pl.md)</sub>

</div>

## 할 수 있는 일

- **효과음.** 재질, 동작, 공간을 설명하면 WAV 파일이 나옵니다. [들어 보기](https://mirli.app/ko/sfx/)
- **음악과 노래.** 스타일로 연주곡을, 가사로 노래 한 곡을 만듭니다. 길이를 늘리거나 커버하거나 일부를 다시 만들 수 있습니다. [들어 보기](https://mirli.app/ko/music/)
- **음성.** 텍스트 음성 변환 모델 45개. 짧은 녹음으로 목소리를 복제하거나, 생성되는 동안 [음성을 스트리밍](../../docs/STREAMING.md)해 게임으로 보냅니다.
- **스튜디오.** 목소리, 음악, 환경음, 효과음을 타임라인 하나에 배치합니다. 이펙트 랙, MIDI, 피아노 롤이 있습니다.
- **오디오북.** 책을 가져와 등장인물마다 목소리를 정하고, 챕터가 있는 MP3나 M4B로 내보냅니다.
- **스템.** 곡을 보컬, 드럼, 베이스, 나머지로 나눕니다.
- **에이전트.** Claude Code, Cursor 등 MCP 클라이언트가 소리를 만들고 배치해 줍니다.

만든 것은 모두 내 디스크에 남고, 라이브러리는 소리마다 프롬프트, 모델, 시드를 기록합니다.

**다음 릴리스**(지금 `main`에 있음): 말로 목소리 설명하기, 끊김 없는 루프, Godot·Unity·Unreal용 내보내기, 믹스 마스터링.

| | |
|---|---|
| <img src="../../site/public/product/app-sfx.webp" alt="SFX 페이지: 프롬프트 입력란과 효과음 목록"> | <img src="../../site/public/product/app-music.webp" alt="Music 페이지: 스타일, 가사, 템포와 트랙 목록"> |
| 효과음 | 음악 |
| <img src="../../site/public/product/app-audiobook-cast.webp" alt="오디오북 편집기: 챕터, 화자가 표시된 문단, 배역"> | <img src="../../site/public/product/app-voice-design.webp" alt="말로 설명한 목소리와 고를 수 있는 세 가지 테이크"> |
| 오디오북 | 말로 목소리 설명하기 (다음 릴리스) |

## 설치

| 시스템 | 다운로드 |
|---|---|
| **Windows** 10 및 11 | [`Mirli_x.y.z_x64-setup.exe`](https://mirli.app/ko/download/) |
| **macOS**, Apple silicon | [`Mirli_x.y.z_aarch64.dmg`](https://mirli.app/ko/download/) |
| **macOS**, Intel | [`Mirli_x.y.z_x64.dmg`](https://mirli.app/ko/download/) |
| **Linux** x64, glibc 2.35 이상 | [`.AppImage` 또는 `.deb`](https://github.com/mirli-ai/soundbox/releases/latest) |

SFX를 열고 소리를 설명한 뒤 Generate를 누르세요. 첫 모델은 선택하고 라이선스를 확인한 다음에 다운로드됩니다.

macOS 앱은 서명과 공증을 마쳤습니다. Windows 설치 프로그램은 아직 서명되지 않아 처음 실행할 때 Windows가 확인을 요청합니다([방법](../../docs/DESKTOP.md#installation)).

NVIDIA 카드는 CUDA를, Apple silicon은 Metal을 씁니다. AMD와 Intel 카드는 [Vulkan을 켜지](../../docs/AUDIOCPP-BINARY.md#choose-a-backend) 않으면 CPU로 작동합니다. GPU가 없어도 되지만, 몇 초 걸릴 클립이 몇 분 걸릴 수 있습니다.

[Docker](../../docs/INSTALL-DOCKER.md)나 [소스](../../docs/INSTALL.md)로도 실행할 수 있고, 코딩 에이전트에 다음을 붙여 넣어도 됩니다.

```text
Install Mirli on this machine and confirm it works, following
https://github.com/mirli-ai/soundbox/blob/main/docs/INSTALL-AGENT.md
```

## 에이전트에서 사용하기

Mirli를 실행한 다음 Claude Code를 연결합니다.

```bash
claude mcp add --transport http mirli http://127.0.0.1:17494/mcp
```

이제 "이 게임에 문 닫히는 소리와 동전 줍는 소리를 넣어 줘" 또는 "이 세 줄을 두 등장인물의 목소리로 읽어 줘"처럼 요청하세요. 다른 클라이언트와 모든 도구, 스킬은 [MCP 가이드](../../docs/MCP.md)에 있습니다.

[HTTP API](../../docs/API.md)도 있으며, 음성과 받아쓰기에는 [OpenAI 호환 경로](../../docs/API-OPENAI.md)를 제공합니다.

## 모델

모든 모델은 [audio.cpp](../../docs/AUDIOCPP.md)로 실행되므로 Python을 설정할 필요가 없습니다. 다음 네 가지는 처음부터 끝까지 검증했으며 기본으로 켜져 있습니다.

| 모델 | 용도 | 상업적 이용 |
|---|---|---|
| Stable Audio 3.0 SFX | 효과음, 환경음 | 연 매출 100만 달러 미만 |
| Stable Audio 3.0 Small Music | 연주곡, 루프 | 연 매출 100만 달러 미만 |
| ACE-Step 1.5 Turbo | 가사가 있는 노래 | 가능 (MIT) |
| MiniMax Music 3 | 가사가 있는 노래, VRAM 약 10GB | 조건부 |

[카탈로그](../../docs/AUDIOCPP-CATALOG.md)에는 63개가 더 있습니다. 대부분은 누군가 실행 결과를 알려 주기 전까지 미검증으로 표시됩니다. 모델마다 라이선스가 다르며 다운로드 전에 보여 줍니다. 라이선스가 불분명한 모델은 비상업용으로 취급합니다.

## 문서

[시작하기](../../docs/GET-STARTED.md) · [프롬프트 쓰기](../../docs/GENERATING.md) · [스튜디오](../../docs/STUDIO.md) · [오디오북](../../docs/AUDIOBOOKS.md) · [문제 해결](../../docs/TROUBLESHOOTING.md) · [기여하기](../../CONTRIBUTING.md)

## 라이선스

Mirli는 [MIT](../../LICENSE) 라이선스입니다. 모델은 다르며([자세히](../../MODEL-WEIGHTS.md)), 소리를 어떻게 쓸 수 있는지는 그 소리를 만든 모델의 라이선스가 정합니다. 사용 허락을 받은 목소리만 복제하세요.

Mirli의 예전 이름은 Soundbox이며, 저장소는 그 이름을 그대로 씁니다. Mirli 이름과 로고는 [상표](../../TRADEMARK.md)입니다.

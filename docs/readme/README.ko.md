<div align="center">

# Mirli

**ElevenLabs와 Suno를 대신할 무료 오픈소스 로컬 앱.**

오픈 웨이트 모델을 내 컴퓨터에서 실행하는 AI 효과음 생성기, AI 음악·노래 생성기,
텍스트 음성 변환·음성 복제 앱입니다. 모든 것을 멀티트랙 타임라인에 배치하고,
음성을 게임이나 채팅 에이전트로 스트리밍하고, Claude Code, Cursor 등 MCP
에이전트에게 조작을 맡길 수 있습니다. 계정도 크레딧도 필요 없고 오프라인에서
작동합니다. MIT 라이선스.

[다운로드](#다운로드) · [기능](#기능) · [에이전트용](#에이전트용) · [모델](#모델) · [문서](#문서) · [웹사이트](https://mirli.app/ko/) · [Patreon](https://patreon.com/soundboxai)

[English](../../README.md) · [Español](README.es.md) · [Deutsch](README.de.md) · [Português (Brasil)](README.pt-br.md) · [简体中文](README.zh-cn.md) · [Français](README.fr.md) · [العربية](README.ar.md) · [日本語](README.ja.md) · **한국어** · [Türkçe](README.tr.md) · [Bahasa Indonesia](README.id.md) · [Tiếng Việt](README.vi.md) · [Polski](README.pl.md)

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-mirli-ai-soundbox-07cf9153/badge.svg)](https://www.tensorblock.co/mcp/servers/github-mirli-ai-soundbox-07cf9153)

[![Latest release](https://img.shields.io/github/v/release/mirli-ai/soundbox?label=release)](https://github.com/mirli-ai/soundbox/releases/latest)
[![MIT licence](https://img.shields.io/badge/licence-MIT-2ea44f)](../../LICENSE)
[![MCP server](https://img.shields.io/badge/MCP-27%20tools-6b4fbb)](../../docs/MCP.md)
[![Patreon](https://img.shields.io/badge/Patreon-support-f96854?logo=patreon&logoColor=white)](https://patreon.com/soundboxai)

<img src="../../site/public/product/app-studio.webp" alt="Mirli 스튜디오: 세 음성에 배정된 대본 아래로 내레이션, 대사, 음악 베드, 앰비언스, 효과음이 다섯 레인에 놓인 타임라인이 있고, 그 옆에 라이브러리가 있습니다" width="880">

</div>

> Mirli의 예전 이름은 Soundbox이며, 저장소는 그 이름을 그대로 씁니다.
> 명령어는 `mirli`이고 MCP 도구는 `mirli.*`입니다. 예전 `soundbox` 명령어와
> `soundbox.*` 도구 이름도 계속 작동합니다. 환경 변수는 `MIRLI_*`이며, 예전
> `SOUNDBOX_*` 이름도 계속 작동합니다.

## 기능

**효과음과 앰비언스.** 재질, 동작, 공간을 입력하면 폴리, 게임 효과음, UI
사운드, 끊김 없는 앰비언스 루프를 WAV 파일로 받을 수 있습니다.
[샘플 듣기](https://mirli.app/ko/sfx/) · [프롬프트 가이드](../../docs/GENERATING.md)

**음악과 노래.** 스타일 프롬프트로 연주곡과 루프를, 가사로 보컬이 있는 완성된
노래를 만듭니다. 트랙을 늘리거나, 다른 스타일로 커버하거나, 일부 구간을 다시
칠할(리페인트) 수 있습니다. [트랙 듣기](https://mirli.app/ko/music/)

**텍스트 음성 변환과 음성 복제.** Kokoro부터 Chatterbox, IndexTTS 2, Fish
Audio S2 Pro까지 음성 모델 45개. 녹음하거나 업로드한 클립 최대 다섯 개로
음성을 복제하고, Voice Lab에 보관해 어디서든 다시 쓸 수 있습니다. 음성 변환은
녹음 하나를 다른 목소리로 바꿉니다.

**음성 스트리밍.** `POST /api/speak/stream`은 대사를 생성하는 도중에도 오디오를
서버 전송 이벤트나 원시 16비트 PCM으로 보내므로, 게임 대사나 실시간 채팅
에이전트에 쓸 수 있습니다. VoxCPM2는 RTX 5080에서 약 0.2초 만에 첫 오디오를
내보냅니다. [스트리밍 문서](../../docs/STREAMING.md)

**스템 분리.** HTDemucs나 RoFormer 모델로 어떤 트랙이든 보컬, 드럼, 베이스,
나머지로 나눕니다.

**멀티트랙 스튜디오.** 이펙트 랙, MIDI와 피아노 롤, 믹스다운과 내보내기를 갖춘
타임라인. 대본을 붙여 넣고, 저장한 음성을 대사마다 배정하고, 그 아래에 음악,
앰비언스, 효과음을 깔 수 있습니다.
[스튜디오 문서](../../docs/STUDIO.md)

**에이전트, MCP, API.** Claude Code, Cursor 등 클라이언트를 위한 도구 27개짜리
MCP 서버, 게임 사운드 작업 전체를 맡는 스킬을 포함한 에이전트 스킬 세 개, 로컬
HTTP API, 그리고 OpenAI 호환 `/v1/audio/speech`와
`/v1/audio/transcriptions` 경로.

**내 컴퓨터에서, 온전히 내 것.** 카탈로그에 모델 67개가 있고, 그중 네 개는
검증을 마쳐 기본으로 켜져 있으며, 모두 다운로드 전에 라이선스를 보여 줍니다.
모든 데이터는 `~/.mirli` 아래의 SQLite 파일 하나와 WAV 폴더에 있습니다.
프로필을 쓰면 게임이나 고객마다 라이브러리를 따로 둘 수 있습니다. 호스팅
모델도 쓰고 싶다면 사용자 지정 엔드포인트로 ElevenLabs나 fal 키를 연결하세요.

<picture>
  <source media="(prefers-color-scheme: light)" srcset="site/public/product/app-dashboard-light.webp">
  <img src="../../site/public/product/app-dashboard.webp" alt="Mirli 대시보드: 아이콘 사이드바, Studio·Music·SFX 바로가기, 태그 타일 선반, 라이선스 배지·모델·길이가 표시된 최근 소리 목록" width="880">
</picture>

<details>
<summary><b>스크린샷 더 보기</b> · 라이브러리, 음악, 효과음, 모델, 세부 정보, 음성</summary>
<br>

| | |
|---|---|
| <img src="../../site/public/product/app-library.webp" alt="Library: 종류별 탭, 필터 버튼이 있는 검색창, 태그·라이선스·모델과 함께 한 목록에 있는 음악·효과음·음성, Low Tide를 재생 중인 하단 플레이어"> | <img src="../../site/public/product/app-music.webp" alt="Music 페이지: 모델, 가사 스위치, 스타일, 템포가 있는 Create 패널 옆에 라이선스·모델·길이가 표시된 트랙 일곱 개와 메인 테마를 재생 중인 플레이어"> |
| **Library.** 모든 테이크가 한 목록에, 플레이어는 하단에. | **Music.** Create 패널과 그 패널로 만든 트랙들. |
| <img src="../../site/public/product/app-sfx.webp" alt="SFX 페이지: 길이, 변형 수, 시드, 스텝, CFG가 있는 프롬프트 입력란 옆에 두 모델로 만든 효과음 열 개와 라이선스 배지, 길이"> | <img src="../../site/public/product/app-models.webp" alt="Models 페이지: Fast, Balanced, Quality, Max 팩, 각 팩이 효과음·음악·음성용 모델 하나씩과 그 크기를 표시"> |
| **효과음.** 설명하고, 길이를 정하고, 생성하세요. | **모델.** 팩 네 개 중에서 고르거나 모델을 하나씩 고르세요. |
| <img src="../../site/public/product/app-details.webp" alt="Library 오른쪽에 붙은 세부 정보 패널: Rain on tin roof의 파형과 자르기 도구, 그리고 생성 설정(모델, 프롬프트, 시드, 스텝, 길이)"> | <img src="../../site/public/product/app-voice-lab.webp" alt="Voice Lab: 음성 다섯 개를 카드와 표로 보여 주며, 각 음성의 종류, 모델, 읽기 횟수를 표시"> |
| **세부 정보.** 파형, 편집, 그리고 그 소리를 만든 정확한 설정. | **Voice Lab.** 복제했거나 내장된 내 음성들과 각 음성이 읽은 분량. |
| <img src="../../site/public/product/app-voice-new.webp" alt="음성 만들기: 클립으로 복제, 모델의 내장 음성, 음성 파일 가져오기, 세 개의 카드"> | <img src="../../site/public/product/app-voice-clone.webp" alt="음성 복제: 클립 최대 다섯 개를 업로드하거나 녹음하는 영역, 클립 타이머, 이름·모델·메모 입력란"> |
| **새 음성.** 복제하거나, 내장 음성을 고르거나, 가져오세요. | **복제.** 한 화자의 클립 최대 다섯 개, 녹음 또는 업로드. |

</details>

## 다운로드

[다운로드 페이지](https://mirli.app/ko/download/)에서 내 시스템에 맞는 설치 프로그램을 골라 줍니다. 직접 받을 수도 있습니다.

| 플랫폼 | 설치 프로그램 |
|---|---|
| **Windows** 10 및 11(x64) | [`Mirli_x.y.z_x64-setup.exe`](https://mirli.app/ko/download/) |
| **macOS**, Apple silicon | [`Mirli_x.y.z_aarch64.dmg`](https://mirli.app/ko/download/) |
| **macOS**, Intel | [`Mirli_x.y.z_x64.dmg`](https://mirli.app/ko/download/) |
| **Linux** x64(glibc 2.35+) | [`Mirli_x.y.z_amd64.AppImage` 또는 `.deb`](https://github.com/mirli-ai/soundbox/releases/latest) |

설치 프로그램에는 자체 런타임이 들어 있습니다. 빌드에 아직 서명이 없어서 처음
실행할 때 확인을 요청합니다([어디서?](../../docs/DESKTOP.md#installation)). SFX를 열고
재질, 동작, 공간을 설명한 뒤 생성하세요. 첫 모델은 고를 때 다운로드되며,
라이선스가 먼저 표시됩니다.

| 하드웨어 | 예상 성능 |
|---|---|
| NVIDIA GPU(Windows, Linux) | CUDA. 검증된 모델은 VRAM 몇 GB면 충분하고, MiniMax Music 3는 약 10 GB가 필요합니다. |
| AMD 또는 Intel GPU | `MIRLI_AUDIOCPP_BACKEND=vulkan`을 설정하지 않으면 CPU에서 실행됩니다([방법](../../docs/AUDIOCPP-BINARY.md#choose-a-backend)). 검증된 모델에서 Vulkan은 아직 확인되지 않았으니 결과를 알려 주세요. |
| Apple silicon | Metal. |
| 전용 GPU 없음 | 작동하지만 느립니다. GPU에서 몇 초 걸리는 클립이 CPU에서는 몇 분 걸립니다. |

Docker와 소스에서 실행하는 방법(Linux arm64 포함)은 [소스에서 실행](#소스에서-실행)에 있습니다.

### 프롬프트로 설치하기

Claude Code, Cursor, Codex에 다음을 붙여 넣으세요.

```text
Install Mirli on this machine and confirm it works, following
https://github.com/mirli-ai/soundbox/blob/main/docs/INSTALL-AGENT.md
```

이 가이드는 에이전트에게 먼저 GPU와 VRAM을 확인하고, 모델을 다운로드하기 전에
크기와 라이선스를 보여 주고, 비상업용 라이선스에 절대 대신 동의하지 말고,
마지막으로 소리 하나를 생성해 WAV 파일 위치를 알려 주라고 지시합니다.

## 에이전트용

Mirli를 실행한 다음 클라이언트에 추가하세요.

```bash
claude mcp add --transport http mirli http://127.0.0.1:17494/mcp
```

Cursor 등 다른 MCP 클라이언트에는 `{ "type": "http", "url": "http://127.0.0.1:17494/mcp" }`를 넣으면 됩니다.
그런 다음 이렇게 요청해 보세요. "이 게임에 문 닫히는 소리랑 코인 획득 소리를
넣어 줘", "이 세 줄을 두 캐릭터 목소리로 읽어 줘", "20초짜리 로딩 화면 루프를
만들어 줘". 에이전트는 소리, 음성, 멀티트랙 스토리, 지금 열어 둔 스튜디오를 다루는
도구 27개와 스킬 세 개(`soundbox-sfx`, `soundbox-sound-pass`,
`soundbox-voice-story`)를 받습니다. 모든 도구, stdio 브리지, 스킬은
[docs/MCP.md](../../docs/MCP.md)에 있습니다.

<img src="../../site/public/product/app-agents.webp" alt="Agents 페이지: 오늘의 호출 수, 복사할 MCP 주소와 Claude Code 명령어, 연결된 에이전트 세 개" width="880">

## 모델

모든 모델은 네이티브 런타임인 [audio.cpp](../../docs/AUDIOCPP.md)로 실행되므로
Python을 설정할 필요가 없습니다. 처음부터 끝까지 검증되어 기본으로 켜진 모델:

| 모델 | 용도 | 라이선스 | 상업적 사용 |
|---|---|---|---|
| **Stable Audio 3.0 SFX** | 효과음, 폴리, 앰비언스 | Stability AI Community | ⚠️ 매출 100만 달러 미만 |
| **Stable Audio 3.0 Small Music** | 연주곡, 루프 | Stability AI Community | ⚠️ 매출 100만 달러 미만 |
| **ACE-Step 1.5 Turbo** | 가사가 있는 노래, 늘리기·커버·리페인트 | MIT | ✅ 가능 |
| **MiniMax Music 3** | 가사가 있는 노래, VRAM 약 10 GB | MiniMax-Music3 Community | ⚠️ 조건부 |

<details>
<summary><b>카탈로그의 모델 63개 더 보기</b> · 텍스트 음성 변환 45개, 음악 6개, 효과음 2개, 스템 분리 4개, 음성 변환 5개, 음성 인식 1개</summary>
<br>

| 종류 | 개수 | 포함 모델 |
|---|---|---|
| 텍스트 음성 변환 | 45 | Chatterbox, Fish Audio S2 Pro, IndexTTS 2, VibeVoice, Higgs Audio v3, Qwen3-TTS, CosyVoice 3, Kokoro 등. 여러 모델이 참조 클립으로 음성을 복제합니다 |
| 음악 | 6 | ACE-Step 1.5 Base 및 XL, Stable Audio 3.0 Medium, HeartMuLa, MiniMax H3 |
| 효과음 | 2 | MiDashengLM-Gen, ControlFoley |
| 스템 분리 | 4 | HTDemucs(4스템, 6스템), BS-RoFormer, Mel-Band RoFormer |
| 음성 변환 | 5 | RVC, Seed-VC(모델 두 개), MioCodec, MeanVC2 |
| 음성 인식 | 1 | Qwen3-ASR |

VibeVoice 1.5B, MiDashengLM-Gen, HTDemucs 6스템, Chatterbox Turbo도 처음부터
끝까지 실행해 봤습니다. 나머지는 누군가 결과를 알려 줄 때까지 미검증으로
표시됩니다. 2026년 10월에 추가된 19개는 audio.cpp 0.9.2 이상이 필요합니다
(`mirli model install audiocpp`로 최신 버전을 받을 수 있습니다).

</details>

라이선스를 확인할 수 없는 모델은 비상업용으로 취급합니다. 이 내용은 요약일 뿐
법률 자문이 아닙니다. 모델이 만든 결과물을 출시하기 전에 각 라이선스를 읽어
보세요.

## 호스팅 서비스와 비교

| | 호스팅 서비스(ElevenLabs, Suno 등) | Mirli |
|---|---|---|
| 실행 위치 | 업체의 GPU | 내 컴퓨터 |
| 비용 | 구독 또는 크레딧 | 전기 요금 |
| 계정 | 필요 | 없음 |
| 모델 | 비공개, 튜닝됨, 일관적 | 오픈 웨이트, 모델마다 품질이 다름 |
| 결과물 권리 | 업체의 서비스 약관 | 만든 모델의 라이선스, 미리 표시됨 |
| 오프라인 | 불가 | 가능(웨이트 다운로드 후) |
| 에이전트 | HTTP API | HTTP API와 MCP 서버 |
| 소스 | 비공개 | MIT |

## 소스에서 실행

<details>
<summary><b>Node, Docker, HTTP API</b></summary>
<br>

Node 22.12 이상이 필요합니다. Python도 CUDA 툴킷도 필요 없습니다.

```bash
git clone https://github.com/mirli-ai/soundbox
cd soundbox
npm install
npm run dev
```

이렇게 하면 17494 포트에서 서버가, <http://localhost:5174>에서 UI가 시작됩니다.
`npm run dev:mock`은 GPU나 서버 없이 UI만 실행합니다([CONTRIBUTING.md](../../CONTRIBUTING.md) 참고).

**Docker.** 서버와 웹 UI가 audio.cpp 런타임과 함께 컨테이너 하나에서 헤드리스로
실행됩니다. 기본은 CPU이고, GPU를 쓰려면 CUDA 오버라이드를 추가하세요. 둘 다
GHCR에서 미리 빌드된 이미지(`:latest`, `:cuda`, 또는 `:v0.4.0`, `:v0.4.0-cuda`
같은 버전)를 받습니다.

```bash
docker compose up -d
docker compose -f docker-compose.yml -f docker-compose.cuda.yml up -d
```

체크아웃한 소스로 직접 빌드하려면 `-f docker-compose.build.yml`(CUDA는
`-f docker-compose.build-cuda.yml`도)과 `--build`를 추가하세요.
[docs/INSTALL.md](../../docs/INSTALL-DOCKER.md)를 참고하세요.

`MIRLI_API_TOKEN`을 설정하지 않으면 인증이 없으므로, 포트를 localhost에만
두거나, 토큰을 설정하고 HTTPS로 제공하세요. 그리고 `MIRLI_ALLOWED_HOSTS`에 접속할
때 쓰는 이름을 넣으세요. 자세한 내용은
[docs/INSTALL.md](../../docs/INSTALL-ACCESS.md#access-token)에 있습니다.

**HTTP API.** 앱이 하는 모든 일을 17494 포트에서 할 수 있습니다.

```bash
curl -X POST http://127.0.0.1:17494/api/generate \
  -H 'Content-Type: application/json' \
  -d '{"model":"audiocpp-stable-audio-3-sfx","prompt":"heavy wooden door slamming in a stone corridor","duration_s":3}'
```

오래 걸리는 작업은 ID와 서버 전송 이벤트 스트림을 반환합니다. 모든 경로는
[docs/API.md](../../docs/API.md)에 있습니다.

OpenAI 기본 URL 설정이 있는 도구라면 무엇이든 Mirli를 음성용으로 쓸 수 있습니다.
`/v1/audio/speech`와 `/v1/audio/transcriptions`를 쓰려면
`http://127.0.0.1:17494/v1`을 가리키게 하세요.
[OpenAI 호환 경로](../../docs/API-OPENAI.md)를 참고하세요.

ElevenLabs용으로 만든 앱은 기본 URL을 `http://127.0.0.1:17494/elevenlabs`로
바꾸면 됩니다. [ElevenLabs 호환 경로](../../docs/API-ELEVENLABS.md)를 참고하세요.

</details>

## 문서

| 하고 싶은 일 | 읽을 문서 |
|---|---|
| 실행하기, 또는 첫 실행 문제 해결 | [소스에서 실행](../../docs/INSTALL.md) · [데스크톱](../../docs/DESKTOP.md) · [문제 해결](../../docs/INSTALL-TROUBLESHOOTING.md) |
| 모델이 잘 알아듣는 프롬프트 쓰기 | [생성하기](../../docs/GENERATING.md) |
| 배치, 믹스, 내보내기 | [스튜디오](../../docs/STUDIO.md) · [라이브러리](../../docs/LIBRARY.md) |
| 에이전트나 스크립트로 조작하기 | [MCP](../../docs/MCP.md) · [HTTP API](../../docs/API.md) |
| 모델 추가 또는 검증하기 | [audio.cpp](../../docs/AUDIOCPP.md) · [기여하기](../../CONTRIBUTING.md) |
| 구성 요소가 어떻게 맞물리는지 이해하기 | [아키텍처](../../docs/ARCHITECTURE.md) |

## 자주 묻는 질문

**만든 결과물을 팔아도 되나요?** 모델에 따라 다릅니다. Stable Audio는 매출 100만
달러 미만이면 무료이고, ACE-Step 1.5는 MIT이며, 라이선스가 확인되지 않은 모델은
비상업용으로 표시됩니다. 각 모델의 약관은 앱 안의 모델 카드에 있습니다.

**GPU가 꼭 필요한가요?** 아니요. 다만 CPU로 생성하면 느립니다. 위의 하드웨어
표에서 예상 성능을 확인하세요.

**Mac에서도 작동하나요?** Apple silicon과 Intel용 설치 프로그램이 있고,
audio.cpp는 Metal에서 실행됩니다.

**어떻게 삭제하나요?** 앱과 `~/.mirli`를 지우면 됩니다. 해지할 계정도, 업로드된
것도 없습니다.

## Star 기록

<a href="https://www.star-history.com/#mirli-ai/soundbox&Date">
 <picture>
   <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=mirli-ai/soundbox&type=Date&theme=dark" />
   <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=mirli-ai/soundbox&type=Date" />
   <img alt="mirli-ai/soundbox의 Star 기록 차트" src="https://api.star-history.com/svg?repos=mirli-ai/soundbox&type=Date" />
 </picture>
</a>

## 라이선스

Mirli는 [MIT](../../LICENSE)입니다. 모델 웨이트는 그렇지 않습니다([자세히](../../MODEL-WEIGHTS.md)). 각 웨이트에는 자체
라이선스가 있으며, 생성한 오디오로 할 수 있는 일은 그 오디오를 만든 모델의
라이선스가 정합니다. 사용 허락을 받은 목소리만 복제하세요. Mirli는 사용자의
지시에 따라 웨이트를 다운로드할 뿐 재배포하지 않습니다. `site/public/` 아래의
예시 미디어는 서드파티 모델로 생성했으며, 그 출처는 [ASSETS.md](../../ASSETS.md)에
있습니다.

Mirli 이름과 로고는 상표이며 MIT 라이선스의 적용을 받지 않습니다.
[TRADEMARK.md](../../TRADEMARK.md)에 사용 방법이 나와 있습니다. 간단히 말해, Mirli에
대해서는 자유롭게 이야기하되 포크에는 다른 이름을 붙여 주세요.

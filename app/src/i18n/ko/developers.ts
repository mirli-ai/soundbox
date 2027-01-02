import type { Messages } from "../en";

const developers: Messages["developers"] = {
  seo: {
    title: "개발자와 AI 에이전트를 위한 Mirli: MCP 서버, HTTP API, 설치",
    description:
      "AI 에이전트가 Mirli를 설치하고 다루는 데 필요한 모든 것을 한 페이지에: 데스크톱·Docker·소스 설치, Claude Code·Cursor·VS Code·Codex용 MCP 설정, 모든 MCP 도구, curl로 쓰는 HTTP API, 환경 변수, 하드웨어 한계.",
  },
  hero: {
    eyebrow: "개발자 · AI 에이전트용",
    title: "에이전트가 Mirli를 실행하는 데 필요한 모든 것",
    summary:
      "Mirli는 오픈 웨이트 모델로 내 컴퓨터에서 효과음, 음악, 음성, 복제 음성을 생성하는 무료 오픈소스(MIT) 앱입니다. 추론은 audio.cpp 엔진을 통해 NVIDIA, Apple, CPU 백엔드에서 로컬로 실행되므로 계정도, API 키도, 생성당 비용도 없습니다. 로컬 서버 프로세스 하나가 데스크톱·웹 UI, HTTP API, MCP 서버를 모두 127.0.0.1:17494에서 제공하며, 모든 결과는 절대 경로가 있는 디스크의 WAV 파일입니다.",
    identifiers:
      "일부 식별자는 예전 이름을 그대로 쓰며, 입력할 때도 그 이름을 씁니다. MCP 도구는 <code>soundbox.*</code>, CLI는 <code>soundbox</code>, 이미지는 <code>{image}</code>입니다. 환경 변수는 <code>MIRLI_*</code>이며, 예전 <code>SOUNDBOX_*</code> 이름도 계속 작동하고 0.5.0 이하 버전은 예전 이름만 읽습니다. 버전 {version}.",
    connect: "MCP 서버 연결하기",
    markdown: "이 페이지를 Markdown으로 보기",
  },
  facts: [
    { label: "서버" },
    { label: "MCP 엔드포인트", value: "`{url}` (Streamable HTTP)" },
    { label: "헬스 체크" },
    {
      label: "인증",
      value:
        "기본값은 없음. 서버는 루프백에 바인딩됩니다. `MIRLI_API_TOKEN`을 설정하면 `Authorization: Bearer <token>`이 필요합니다.",
    },
    { label: "출력", value: "로컬 디스크의 WAV 파일, 절대 경로로 반환" },
    { label: "라이선스", value: "MIT(앱). 모델마다 자체 라이선스가 있습니다." },
    { label: "Docker 이미지", value: "`{image}:latest` (amd64), NVIDIA용 `:cuda`" },
    { label: "소스" },
  ],
  nav: {
    label: "이 페이지에서",
  },
  sections: {
    install: "설치",
    connect: "MCP 서버 연결하기",
    tools: "MCP 도구({count}개)",
    api: "HTTP API",
    env: "환경 변수",
    limits: "하드웨어와 한계",
    docs: "전체 문서",
  },
  copy: {
    step: "복사: {title}",
    config: "{client} 설정 복사",
    configFile: "{client} 설정 파일 복사",
  },
  install: {
    intro:
      "방법은 세 가지입니다. 셋 다 결국 127.0.0.1:17494의 같은 서버로 이어지고, 그 서버가 MCP 서버이기도 합니다.",
    paths: {
      desktop: {
        title: "데스크톱 앱(Windows, macOS)",
        when: "사용자 본인의 Windows 10/11 x64 또는 macOS 컴퓨터(Apple silicon 또는 Intel).",
        steps: [
          "https://mirli.app/download/ 에서 해당 컴퓨터용 설치 프로그램(최신 GitHub 릴리스의 `x64-setup.exe`, `aarch64.dmg`, `x64.dmg` 중 하나)을 다운로드해 실행합니다. 앱에 Node와 서버가 함께 들어 있습니다.",
          "Windows 설치 프로그램에 아직 서명이 없어서 처음 실행할 때 SmartScreen이 나타납니다. 에이전트는 이를 대신 통과할 수 없으니 사용자에게 확인을 요청하세요. macOS 앱은 서명과 공증을 받았습니다.",
          "앱이 열려 있으면 서버가 `127.0.0.1:17494`에서 응답합니다.",
        ],
      },
      docker: {
        title: "Docker(Linux 서버, NAS, 임대 GPU)",
        when: "헤드리스 컴퓨터. 서버와 웹 UI가 컨테이너 하나에 들어 있고 데스크톱 앱은 없습니다. 미리 빌드된 이미지는 amd64 전용입니다.",
        steps: [
          "CPU 이미지, 포트는 루프백에만 공개:",
          "NVIDIA GPU(NVIDIA Container Toolkit과 CUDA 12.9를 지원하는 드라이버, GeForce 기준 575 이상 필요):",
          "audio.cpp 런타임은 이미 이미지에 들어 있습니다. 컨테이너 안에서 모델을 받으세요.",
          "릴리스마다 버전 태그도 붙습니다(`:vX.Y.Z`, `:vX.Y.Z-cuda`). `MIRLI_API_TOKEN`을 설정하지 않으면 인증이 없으므로, 토큰이나 인증 프록시 없이 `0.0.0.0:17494`를 공개하지 마세요. localhost가 아닌 다른 이름으로 `/mcp`에 접근하려면 그 이름을 `MIRLI_ALLOWED_HOSTS`에 넣어야 합니다.",
        ],
      },
      source: {
        title: "소스에서(Linux 또는 모든 OS)",
        when: "Linux 데스크톱, 개발용, 또는 arm64. Node 22.12 이상과 git이 필요합니다. CLI는 npm에 배포되지 않습니다.",
        steps: [
          "클론하고, 빌드하고, 이 컴퓨터용 audio.cpp 런타임을 설치한 뒤 서버를 시작합니다.",
          "`npx mirli`는 17494 포트에서 서버를 시작하고 같은 주소에서 웹 앱을 제공합니다. `npx mirli --help`로 하위 명령어 목록을 볼 수 있습니다.",
        ],
      },
    },
    rulesTitle: "Mirli를 설치하는 에이전트를 위한 규칙",
    rules: [
      "먼저 하드웨어를 확인하세요. `GET /api/health`가 `device`(`cuda`, `metal`, `cpu`), `gpu_name`, `vram_total_mb`, `vram_free_mb`를 알려 줍니다.",
      "모델을 다운로드하기 전에 비용을 알리세요. `GET /api/models`가 `vram_estimate_mb`, `license.name`, `license.commercial`(`yes`, `conditional`, `no`)을 줍니다. 사용자가 승인할 때까지 기다리세요.",
      "사용자를 대신해 모델 라이선스에 동의하지 마세요.",
      "이미 설치된 웨이트는 재사용하세요. 웨이트는 `~/.mirli/models` 아래에 있고 모든 프로필이 공유합니다.",
      "네트워크나 방화벽 설정을 바꾸지 마세요. 서버는 루프백에 바인딩되므로 따로 열어 둘 것이 없습니다.",
    ],
    walkthrough: "전체 안내: <link>docs/INSTALL-AGENT.md</link>.",
  },
  connect: {
    intro:
      "엔드포인트는 <code>{url}</code> 하나이고, Streamable HTTP를 쓰며, 기본값으로는 키가 필요 없습니다. 앱 또는 <code>soundbox</code> 서버가 실행 중이어야 합니다.",
    orIn: "또는 {where}에서:",
    source: "문법 출처: <docs>{client} 문서</docs>.",
    clients: {
      "claude-code": {
        where: "터미널에서 실행",
        note: '모든 프로젝트에서 쓰려면 `--scope user`를 추가하세요. 액세스 토큰을 쓴다면 `--header "Authorization: Bearer <token>"`을 추가하세요.',
      },
      cursor: {
        where: "`~/.cursor/mcp.json`(모든 프로젝트) 또는 `.cursor/mcp.json`(한 프로젝트)",
        install: "Cursor에 추가",
      },
      vscode: {
        where: "터미널에서 실행",
        file: "`.vscode/mcp.json`",
        install: "VS Code에 추가",
      },
      codex: {
        where: "터미널에서 실행",
        file: "`~/.codex/config.toml`",
      },
      gemini: {
        where: "터미널에서 실행",
        file: "`~/.gemini/settings.json` (`httpUrl`은 Streamable HTTP, `url`은 SSE를 뜻함)",
      },
      zed: {
        where: "Zed의 `settings.json`",
      },
      stdio: {
        where: "`claude_desktop_config.json` 또는 클라이언트 자체의 MCP 설정",
        note: "Claude Desktop의 설정 파일은 stdio 서버를 받고, 사용자 지정 커넥터는 Anthropic 클라우드에서 연결되므로 127.0.0.1에 닿을 수 없습니다. stdio 브리지는 실행 중인 서버로 요청을 중계할 뿐 모델을 불러오지 않습니다. `npm run build`를 마친 소스 체크아웃과 절대 경로가 필요하며, 도구 여섯 개(`generate`, `enhance_prompt`, `list_models`, `list_sounds`, `get_sound`, `delete_sound`)만 지원합니다. 나머지는 HTTP를 쓰세요. `MIRLI_URL`과 `MIRLI_API_TOKEN`으로 다른 서버를 가리킬 수 있습니다.",
      },
    },
    notes: [
      "MCP 서버는 Mirli 메인 프로세스 안에서 실행됩니다. 별도의 데몬은 없습니다. 앱이나 `soundbox` 서버가 실행 중이면 도구가 있고, 아니면 연결에 실패합니다.",
      "URL 끝에 슬래시를 붙이지 않습니다.",
      "위 설정의 서버 이름(`soundbox`)은 클라이언트 쪽 라벨일 뿐이며, 무엇이라고 부르든 도구 이름은 `soundbox.*`입니다.",
      "생성은 순차적으로 처리됩니다. GPU 하나에 작업 하나씩. 병렬 호출은 대기열에 들어갑니다. 한 아이디어로 여러 테이크를 원하면 `variations`를 쓰세요.",
      "도구 호출은 오디오가 디스크에 저장될 때까지 기다린 뒤 절대 파일 경로를 반환하므로, MCP에서는 확인해야 할 작업 ID가 없습니다.",
      "라이선스는 모델마다 다릅니다. `mirli.list_models`가 `commercial_use`를 yes, conditional, no로 알려 주니, 상업 작업용으로 생성하기 전에 확인하세요.",
      "선택 사항인 에이전트 스킬이 서버에 함께 들어 있습니다. `mirli skills install`은 스킬을 `~/.claude/skills/`에 복사합니다(`~/.cursor/skills/`에는 `--target cursor`).",
    ],
  },
  tools: {
    intro:
      "빌드할 때 서버 소스에서 읽어 오므로, 이 목록이 곧 서버가 등록하는 도구입니다. 설명은 서버가 모델에 보내는 그대로입니다. <code>?</code>는 선택 인수를 뜻합니다. 그룹별 안내는 <reference>MCP 레퍼런스</reference>에 있습니다.",
    noArgs: "인수 없음.",
  },
  api: {
    intro:
      "MCP 없이 쓰는 같은 서버입니다. 스크립트, 게임 엔진 등 MCP 클라이언트가 아닌 모든 곳에서 유용합니다.",
    rules: [
      "기본 URL은 `http://127.0.0.1:17494`이고, 입력과 출력 모두 JSON입니다.",
      "`Host` 헤더는 `localhost`, `127.0.0.1`, `[::1]`(또는 `MIRLI_ALLOWED_HOSTS`에 있는 이름)이어야 하며, 그 밖에는 `403`입니다. DNS 리바인딩을 막기 위한 것입니다.",
      "`/api/` 아래의 `POST`, `PUT`, `PATCH`, `DELETE`에는 `Content-Type: application/json`(업로드는 원시 오디오 타입)이나 `X-Soundbox` 헤더가 필요하며, 없으면 `403`을 받습니다.",
      "`MIRLI_API_TOKEN`이 설정되어 있으면 `/api/*`, `/v1/*`, `/mcp`, `/files`, `/artwork`에 `Authorization: Bearer <token>`이 필요합니다. `GET /api/health`는 계속 열려 있습니다.",
    ],
    examples: [
      {
        title: "실행 중인가요? 어떤 하드웨어에서?",
        text: "버전, `device`(`cuda`, `metal`, `cpu`), GPU 이름, VRAM, 불러온 모델, 대기열 길이. 토큰이 설정되어 있어도 열려 있습니다.",
      },
      {
        title: "어떤 모델이 있나요?",
        text: "활성화된 모든 모델과 `status`(`installed`, `loaded`, …), 라이선스, `max_duration_s`, `vram_estimate_mb`.",
      },
      {
        title: "모델 다운로드",
        text: "`202 { job_id }`를 반환합니다. JSON 본문이 없는 POST에는 `X-Soundbox` 헤더가 필요합니다.",
      },
      {
        title: "한 번의 호출로 렌더링하고 WAV 받기",
        text: "`POST /api/render`는 작업 하나를 실행하고 기다린 뒤 `200 audio/wav`로 응답합니다. 본문은 `/api/generate`나 `/api/speak`의 본문과 같습니다. 입력이 잘못되면 `400`, 대기열이 가득 차면 `429`.",
      },
      {
        title: "생성을 대기열에 넣고 작업 추적하기",
        text: "`POST /api/generate`는 `202 { job_id }`를 반환합니다. `status`가 `done`이 될 때까지 `GET /api/jobs/{id}`(또는 서버 전송 이벤트용 `GET /api/jobs/{id}/events`)를 폴링한 다음 `result.sounds`를 읽으세요.",
      },
      {
        title: "소리와 그 파일 찾기",
        text: "`GET /api/sounds`는 라이브러리를 검색합니다. 각 소리에는 `path`(절대 경로)와 `duration_s`가 있습니다.",
      },
      {
        title: "만들어지는 대로 음성 스트리밍하기",
        text: '`POST /api/speak/stream`은 base64 16비트 PCM을 서버 전송 이벤트로 보내거나, `format: "pcm"`이면 원시 PCM을 보냅니다. 작업이 아니라서 GPU를 점유하고 대기열에 들어가지 않으며(사용 중이면 `409`), 연결을 닫으면 취소됩니다.',
      },
    ],
    reference: "모든 경로와 요청·응답 본문: <link>HTTP API 레퍼런스</link>.",
  },
  env: {
    intro: "빌드할 때 <link>환경 변수 페이지</link>의 표에서 읽어 옵니다.",
  },
  limits: [
    { label: "NVIDIA GPU", value: "CUDA. ACE-Step 1.5 Turbo는 VRAM 8 GB면 충분하고, MiniMax Music 3는 약 10 GB가 필요합니다." },
    { label: "Apple silicon", value: "Metal. Apple silicon과 Intel용 설치 프로그램이 있습니다." },
    {
      label: "AMD 또는 Intel GPU",
      value: "`MIRLI_AUDIOCPP_BACKEND=vulkan`을 설정하지 않으면 CPU에서 실행됩니다. 검증된 모델에서 Vulkan은 아직 확인되지 않았습니다.",
    },
    { label: "GPU 없음", value: "작동하지만 느립니다. GPU에서 몇 초 걸리는 클립이 CPU에서는 몇 분 걸립니다." },
    { label: "디스크", value: "모델 웨이트는 각각 1~10 GB이며 `~/.mirli/models` 아래에 저장됩니다." },
    { label: "클립 길이", value: "`duration_s`는 0.5–300이며, 모델별 `max_duration_s`로 제한됩니다(`mirli.list_models` 참고)." },
    { label: "동시 실행", value: "GPU 하나에 작업 하나씩, 나머지는 대기열에 들어갑니다. 스트림은 대기열에 들어가지 않으며 GPU가 사용 중이면 `409`로 응답합니다." },
    { label: "긴 렌더링", value: "`/api/render`는 요청을 열어 둔 채 기다립니다. 타임아웃이 약 100초인 프록시 뒤에서는 `/api/generate`를 쓰고 작업을 추적하세요." },
    { label: "플랫폼", value: "Windows 10/11 x64, macOS, Linux x64(AppImage, .deb)용 데스크톱 설치 프로그램. Linux arm64는 소스나 Docker로 실행합니다. Docker 이미지는 amd64 전용입니다." },
  ],
  docs: {
    items: [
      { label: "코딩 에이전트로 설치하기", blurb: "에이전트를 위해 쓴 단계별 가이드." },
      { label: "설치", blurb: "CLI, audio.cpp 백엔드, 모델, Docker, 액세스 토큰, 모든 환경 변수." },
      { label: "MCP 레퍼런스", blurb: "모든 도구와 인수, stdio 브리지, 텔레메트리, 스킬." },
      { label: "HTTP API", blurb: "모든 경로, 요청 규칙, 작업과 모델의 형태." },
      { label: "음성 스트리밍", blurb: "SSE와 원시 PCM 음성 스트림, 클라이언트 예시 포함." },
      { label: "audio.cpp", blurb: "네이티브 엔진과 백엔드, 그리고 백엔드 고르는 법." },
      { label: "모델", blurb: "실행할 수 있는 모든 모델과 각 라이선스." },
    ],
    filesTitle: "기계가 읽을 수 있는 파일",
    files: [
      "같은 내용의 일반 Markdown.",
      "언어 모델을 위해 정리한 사이트 지도(llmstxt.org).",
      "이 페이지와 MCP, API, 설치 문서를 파일 하나에.",
      "서버의 MCP Registry 항목.",
      "코딩 에이전트를 위한 코드 빌드, 테스트, 수정 방법.",
    ],
  },
};

export default developers;

/** Strings for the feature pages (site/src/features/). */
export default {
  shared: {
    next: "다음 버전에 추가됩니다",
    notYet: "현재 다운로드 버전에는 아직 없습니다.",
    guide: "가이드 읽기",
    questions: "자주 묻는 질문",
    more: "더 보기",
    loading: "불러오는 중",
    failed: "소리를 불러오지 못했습니다. 다시 시도해 주세요.",
  },
  voiceDesign: {
    link: "말로 목소리 만들기",
    seo: {
      title: "AI 목소리 디자인: 설명하고 들어 보기 | Mirli",
      description:
        "원하는 목소리를 글로 쓰면 어울리는 목소리 세 개를 들려줍니다. 마음에 드는 것을 골라 Mirli 어디서나 쓰세요. 무료 오픈소스이고 내 컴퓨터에서 실행됩니다.",
    },
    title: "말로 목소리 만들기",
    lede: "어떤 목소리를 원하는지 적어 보세요. Mirli가 한 문장을 서로 다른 세 목소리로 읽고, 마음에 드는 것을 남기면 됩니다.",
    demo: "우리가 요청한 다섯 목소리",
    takes: "설명 하나, 테이크 셋",
    take: "테이크 {n}",
    note: "모두 VoxCPM2가 만든 실제 테이크입니다. 설명마다 셋 중 하나를 고르고 음량을 맞췄습니다.",
    steps: {
      title: "만드는 법",
      items: [
        "Voice Lab에서 Describe를 열고 나이, 음높이, 속도, 분위기를 적습니다.",
        "테이크 세 개를 들어 봅니다. 맞는 것이 없으면 단어를 바꿔 다시 시도합니다.",
        "마음에 드는 것에 이름을 붙여 저장합니다. Mirli에서 목소리를 고르는 곳이면 어디서나 쓸 수 있습니다.",
      ],
    },
    questions: [
      {
        question: "어떤 모델로 할 수 있나요?",
        answer:
          "우리가 시험해 본 모델은 VoxCPM2입니다. 30개 언어를 말하고, 만든 목소리로 계속 읽습니다. Qwen3 TTS VoiceDesign은 10개 언어를 지원하고, Irodori VoiceDesign 모델은 일본어용입니다.",
      },
      {
        question: "판매하는 작업물에 써도 되나요?",
        answer: "VoxCPM2라면 됩니다. 상업적 사용을 허용하는 Apache 2.0입니다. 다른 모델은 조건이 따로 있으며 각 모델 페이지에 적혀 있습니다.",
      },
      {
        question: "코딩 에이전트도 할 수 있나요?",
        answer: "네. MCP의 mirli.design_voice 도구를 쓰거나, 직접 코드를 쓴다면 POST /api/voices/design을 쓰면 됩니다.",
      },
    ],
    links: { voices: "기본 목소리 들어 보기" },
  },
  loops: {
    link: "끊김 없는 루프",
    seo: {
      title: "효과음과 배경음을 위한 끊김 없는 루프 | Mirli",
      description:
        "비, 엔진, 방 안 소리를 끊김 없이 반복되게 만드세요. 루프와 일반 테이크를 비교해 듣고, 내 컴퓨터에서 무료로 직접 만들 수 있습니다.",
    },
    title: "끊기지 않는 루프",
    lede: "빗소리, 엔진, 옆방의 벽난로. Loop를 켜면 소리의 끝이 처음으로 이어져 필요한 만큼 계속 재생할 수 있습니다.",
    demo: {
      sound: "소리",
      setting: "루프 설정",
      on: "Loop 켬",
      off: "Loop 끔",
    },
    sounds: {
      campfire: "모닥불",
      engine: "기관실",
      rain: "비",
      cave: "동굴",
    },
    note: "둘 다 같은 프롬프트이고 둘 다 반복 재생입니다. Loop를 끄면 소리가 사라졌다가 다시 시작하는 것이 들립니다.",
    steps: {
      title: "만드는 법",
      items: [
        "SFX 탭을 열고 바람이나 기계처럼 계속 이어지는 소리를 설명합니다.",
        "길이를 2초 이상으로 정하고 Loop를 클릭합니다.",
        "생성한 다음 플레이어에서 Repeat this sound를 클릭해 반복을 들어 봅니다.",
      ],
    },
    questions: [
      {
        question: "게임 엔진에서도 반복되나요?",
        answer:
          "WAV 파일에 루프 지점이 들어 있어서, 이를 읽는 엔진은 가져올 때 바로 반복합니다. Godot 4에서는 가져오기의 Loop Mode를 Detect From WAV로 두세요.",
      },
      {
        question: "왜 요청한 길이와 다른가요?",
        answer: "Mirli가 끝과 처음이 가장 잘 맞는 지점을 찾기 때문에 조금 짧거나 길어질 수 있습니다. 여기서는 비 소리 8초를 요청했고 7초가 나왔습니다.",
      },
      {
        question: "이미 있는 소리도 루프로 만들 수 있나요?",
        answer: "네. 파형 위를 드래그하고 Set loop를 클릭해 반복할 부분을 표시하세요. 표시만 할 뿐 이음새를 다듬지는 않습니다.",
      },
    ],
    links: { sfx: "효과음 둘러보기", library: "무료 사운드 라이브러리" },
  },
};

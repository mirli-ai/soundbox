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
  mastering: {
    link: "노래 마스터링",
    seo: {
      title: "내 컴퓨터에서 하는 무료 음악 마스터링 | Mirli",
      description:
        "노래 한 곡을 따뜻한, 균형 잡힌, 밝은 마스터 세 가지로 같은 음량에서 들어 보세요. 그런 다음 업로드 없이 내 컴퓨터에서 내 믹스를 마스터링하세요.",
    },
    title: "노래 마스터링",
    lede: "소리의 성격과 음량을 고르세요. Mirli가 마스터링한 사본을 만들고 원래 믹스는 그대로 둡니다.",
    demo: {
      song: "현관 불빛 노래",
      version: "버전",
    },
    versions: {
      original: { name: "내 믹스", does: "생성된 그대로의 노래입니다." },
      warm: { name: "Warm", does: "저음은 더 풍성하게, 고음은 더 부드럽게, 압축은 더 단단하게." },
      balanced: { name: "Balanced", does: "가벼운 압축과 약간의 넓이. 믹스에 가깝습니다." },
      bright: { name: "Bright", does: "고음이 늘고 공간이 넓어지며 저음은 조금 가벼워집니다." },
    },
    note: "여기서는 네 가지가 모두 같은 음량으로 재생되어 크기가 아니라 소리를 비교할 수 있습니다. 노래는 Mirli에서 ACE-Step 1.5로 만들었습니다.",
    steps: {
      title: "하는 법",
      items: [
        "소리의 메뉴를 열고 Master를 선택합니다.",
        "Warm, Balanced, Bright 중 하나를 고른 다음 음량을 낮음, 중간, 높음에서 고릅니다.",
        "재생하면서 원본과 마스터를 바꿔 들어 봅니다. 스튜디오의 Export에도 같은 선택지가 있습니다.",
      ],
    },
    questions: [
      {
        question: "음량은 어느 정도가 좋나요?",
        answer:
          "중간은 -14 LUFS, 낮음은 -16, 높음은 -11을 목표로 합니다. 무엇을 골라도 트루 피크는 -1 dBTP를 넘지 않습니다.",
      },
      {
        question: "AI인가요?",
        answer: "아니요. 미리 맞춰 둔 이퀄라이저, 컴프레서, 스테레오 폭 조절, 리미터입니다. 내 컴퓨터에서 실행되고 아무것도 업로드하지 않습니다.",
      },
      {
        question: "잘못된 믹스도 고쳐 주나요?",
        answer: "아니요. 보컬이 너무 작다면 먼저 믹스를 바꾸세요. 이미 완성된 노래라면 스템으로 나눠 균형을 다시 맞출 수 있습니다.",
      },
    ],
    links: { stems: "노래 스템 믹스하기", music: "Mirli로 만든 음악 듣기" },
  },
  stems: {
    link: "노래 스템 믹스하기",
    seo: {
      title: "스템 믹서: 노래의 보컬을 키우거나 줄이기 | Mirli",
      description:
        "노래를 스템으로 나눈 다음 각각의 음량을 조절하고, 음소거하거나 따로 들어 보세요. 이 페이지에서 믹서를 써 볼 수 있습니다. 무료이고 내 컴퓨터에서 실행됩니다.",
    },
    title: "노래 스템 믹스하기",
    lede: "노래를 나눈 다음 보컬을 줄이거나, 음소거하거나, 보컬만 들어 보세요. 마음에 들면 믹스를 저장합니다.",
    demo: {
      song: "현관 불빛 노래",
      vocals: "보컬",
      instrumental: "반주",
      volume: "{stem} 음량",
      mute: "음소거",
      solo: "솔로",
    },
    note: "이 노래는 Mirli에서 ACE-Step 1.5로 만들고 Mel-Band RoFormer로 나눴습니다.",
    steps: {
      title: "하는 법",
      items: [
        "트랙을 열고 Split into stems를 클릭합니다.",
        "Stems에서 재생을 누르고 스템마다 음량, 음소거, 솔로를 정합니다.",
        "Save this mix를 클릭하면 새 소리로 저장되고, Download stems를 클릭하면 모든 파트가 담긴 zip을 받습니다.",
      ],
    },
    questions: [
      {
        question: "현재 버전에서는 무엇을 할 수 있나요?",
        answer: "노래를 나누고 스템을 함께 재생하며, 스템마다 음소거할 수 있습니다. 새로 생기는 것은 음량, 솔로, 믹스 저장, zip 다운로드입니다.",
      },
      {
        question: "스템은 몇 개가 나오나요?",
        answer:
          "모델에 따라 다릅니다. Mel-Band RoFormer는 보컬과 나머지로 나눕니다. HTDemucs는 보컬, 드럼, 베이스, 기타로 나누지만 웨이트는 연구 전용입니다.",
      },
      {
        question: "아무 노래나 써도 되나요?",
        answer: "내 노래나 작업 허락을 받은 노래를 쓰세요. 노래를 나눈다고 해서 그 노래에 대한 권리가 생기지는 않습니다.",
      },
    ],
    links: { splitter: "브라우저에서 쓰는 무료 중앙·측면 분리기", mastering: "노래 마스터링" },
  },
  gameExport: {
    link: "게임 엔진용으로 내보내기",
    seo: {
      title: "Godot, Unity, Unreal용 사운드 내보내기 | Mirli",
      description:
        "게임 소리 네 개를 듣고, Mirli가 Godot, Unity, Unreal, 웹, 모바일용으로 어떻게 내보내는지 확인한 뒤 파일을 받아 내 프로젝트에서 써 보세요.",
    },
    title: "엔진에 바로 쓰는 소리",
    lede: "엔진을 고르면 Mirli가 그 엔진이 잘 가져오는 형식과 어울리는 파일 이름으로 내보냅니다. 팩을 받아 프로젝트에서 써 보세요.",
    demo: {
      preset: "내보내기 프리셋",
      web: "웹",
      mobile: "모바일",
      mono: "모노",
      stereo: "원본과 같은 채널",
      ffmpeg: "ffmpeg 필요",
      download: "{preset}용 파일 다운로드",
    },
    note: "각 zip은 Mirli가 내보낸 그대로이며, 모든 파일을 나열한 manifest.json이 들어 있습니다. 소리는 Stable Audio 3로 만들었습니다.",
    steps: {
      title: "하는 법",
      items: [
        "라이브러리에서 원하는 소리만 남도록 목록을 좁히고 Export를 클릭합니다.",
        "프리셋을 고르고 원하는 대로 바꿉니다.",
        "Export를 클릭합니다. 파일이 새 폴더 하나에 모입니다.",
      ],
    },
    questions: [
      {
        question: "설정은 어디서 온 건가요?",
        answer:
          "대부분 각 엔진의 공식 매뉴얼입니다. Godot 매뉴얼은 짧은 효과음에 WAV를 권하고 대부분 모노로 충분하다고 하며, Unreal 매뉴얼은 16비트 파일을 권장합니다.",
      },
      {
        question: "프리셋을 바꿀 수 있나요?",
        answer: "네. 내보내기 창에서 설정을 바꾸고 나만의 프리셋으로 저장하세요.",
      },
      {
        question: "음악은요?",
        answer: "음악용 Godot 프리셋이 하나 더 있습니다. OGG Vorbis로 저장하고 스테레오 트랙은 스테레오로 유지합니다.",
      },
      {
        question: "따로 설치할 것이 있나요?",
        answer: "MP3와 OGG 파일에만 필요합니다. 웹, 모바일, Godot 음악 프리셋이 해당합니다. Mirli는 이 파일을 ffmpeg로 만들지만 ffmpeg는 포함되어 있지 않습니다. WAV는 바로 쓸 수 있습니다.",
      },
      {
        question: "루프는 계속 반복되나요?",
        answer: "내보낸 파일에는 루프 지점이 남지 않습니다. 루프가 필요하면 라이브러리에서 소리의 WAV를 다운로드하세요.",
      },
    ],
    links: { loops: "끊김 없는 루프 만들기", games: "게임 제작자를 위한 Mirli" },
  },
};

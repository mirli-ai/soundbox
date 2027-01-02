import type { Messages } from "../en";

/**
 * Strings for the /press page (site/src/routes/press.tsx).
 *
 * The facts (numbers, versions, file sizes, model and font names, addresses)
 * are the page's to fill in or are written as they are; only the words around
 * them are translated. Colour names (Dusk, Paper, Ink, Chalk, Beak) are the
 * brand's own token names and stay in English in the page, and so do the
 * starter voices' names (Juno, Atlas, Sol, Pip, Marisol, Wren, Otis, Dex).
 */
const press: Messages["press"] = {
  seo: {
    title: "보도 자료 | Mirli",
    description:
      "내 컴퓨터에서 음성, 음악, 효과음을 만드는 무료 앱 Mirli를 다루는 분들을 위한 인용용 소개 문구, 팩트 시트, 영상, 스크린샷, 로고.",
    imageAlt: "Mirli 보도 자료",
  },
  hero: {
    eyebrow: "보도 자료",
    title: "Mirli에 대해 글을 쓰거나 영상을 만드는 분들께",
    lede: "이 페이지의 모든 자료는 Mirli를 다루는 콘텐츠에 자유롭게 쓸 수 있으며, 출처를 밝혀 주시면 감사하겠습니다. 수치는 README, 모델 카탈로그, 컴퓨터 한 대에서 측정한 결과에서 가져왔고, 아래 파일은 모두 바로 다운로드됩니다.",
    films: "영상",
    facts: "팩트 시트",
    contact: "연락처",
  },
  describe: {
    title: "한 문장으로",
    body: "아래 문구는 어느 것이든 그대로 인용해 주세요. Mirli는 대문자 M으로 시작하는 한 단어입니다.",
    copy: "복사",
    line: {
      label: "한 문장",
      copyLabel: "한 문장 소개 복사",
      text: "Mirli는 공개 AI 모델로 내 컴퓨터에서 음성, 음악, 효과음을 만드는 무료 오픈소스 스튜디오로, 계정이 필요 없고 아무것도 업로드하지 않습니다.",
    },
    short: {
      label: "짧은 단락",
      copyLabel: "짧은 단락 소개 복사",
      text: "Mirli는 내 컴퓨터에서 음성, 복제 음성, 보컬이 있는 노래, 연주곡, 효과음을 만드는 Windows·macOS·Linux용 무료 앱으로, MIT 라이선스입니다. 네이티브 런타임으로 오픈 웨이트 모델을 오프라인에서 실행하므로 Python도 계정도 필요 없습니다. ElevenLabs와 Suno를 대신해 내 컴퓨터에서 쓸 수 있는 앱입니다.",
    },
    paragraph: {
      label: "긴 단락",
      copyLabel: "긴 단락 소개 복사",
      /** `{tools}` is the MCP tool count. */
      text: "Mirli는 내 컴퓨터에서 음성, 음악, 효과음을 만드는 Windows·macOS·Linux용 무료 오픈소스 앱입니다. 음성 쪽에는 텍스트 음성 변환 모델 45개와 바로 쓸 수 있는 스타터 음성 여덟 개가 있고, 짧은 클립 최대 다섯 개로 음성을 복제할 수 있으며, 스트리밍을 쓰면 RTX 5080에서 약 0.2초 만에 첫 오디오가 나옵니다. 음악 쪽에서는 스타일 프롬프트로 연주곡을 만들거나 가사를 넣어 그 가사를 부르는 완곡을 만들 수 있고, 트랙을 늘리거나, 새 스타일로 커버하거나, 한 구간만 다시 만들거나, 스템으로 나눌 수 있습니다. 멀티트랙 스튜디오는 음성, 음악, 효과음을 하나의 타임라인에 올리고, 오디오북 편집기는 원고를 등장인물마다 다른 음성으로 읽어 ACX 기준에 맞는 파일로 만들어 줍니다. 모든 모델은 C++ 런타임인 audio.cpp로 실행되므로 Python을 설치할 필요가 없고, 어떤 데이터도 컴퓨터 밖으로 나가지 않습니다. 도구 {tools}개짜리 MCP 서버를 통해 Claude Code, Cursor 같은 에이전트가 프로젝트 안에 바로 소리를 만들어 넣을 수 있습니다. Mirli는 MIT 라이선스이며, 각 모델은 다운로드 전에 자체 라이선스를 보여 줍니다.",
    },
    about: {
      label: "Mirli 소개, 기사 끝에 넣는 용도",
      copyLabel: "Mirli 소개 단락 복사",
      text: "Mirli는 Anthony Saviano가 창업한 무료 오픈소스 AI 사운드 스튜디오입니다. 공개 모델을 사용해 사용자의 컴퓨터에서 음성, 음악, 효과음을 만들며, MIT 라이선스입니다. Mirli의 예전 이름은 Soundbox입니다. mirli.app · github.com/mirli-ai/soundbox",
    },
  },
  films: {
    title: "영상",
    body: "한 편에 한 가지 주제만 담은 짧은 영상 다섯 편입니다. Mirli를 다루는 콘텐츠에 통째로 쓰거나 잘라서 쓰셔도 되며, 출처를 밝혀 주시면 감사하겠습니다. 모두 10 MB 미만의 H.264 MP4로, X에 그대로 올릴 수 있습니다.",
    vertical: "세로형",
    poster: "포스터",
    /** The films, by id: the title and what each one is good for. */
    items: {
      tour: {
        title: "Mirli를 소개합니다",
        goodFor:
          "앱을 한 화면씩 둘러봅니다. 음성, 음악, 효과음, 타임라인, 오디오북, 에이전트 순서입니다. 내레이션은 Atlas가 맡았습니다.",
      },
      voices: {
        title: "출연진을 소개합니다",
        goodFor:
          "스타터 음성 여덟 개가 한 줄씩 자기소개를 합니다. Marisol은 스페인어로 말합니다.",
      },
      music: {
        title: "노래 한 곡 쓰기",
        goodFor:
          "음악 페이지의 'Sunday Coat'를 스튜디오에서 열었습니다. 스템, 이펙트, 피아노 롤, 최종 믹스까지 나옵니다.",
      },
      claude: {
        title: "Claude에게 맡기세요",
        goodFor:
          "Claude 채팅에서 Mirli 플러그인을 설치하고 A Christmas Carol의 스크루지 장면을 만듭니다. 목소리가 먼저, 주변 소리가 그다음입니다.",
      },
      audiobooks: {
        title: "원고에서 오디오북까지",
        goodFor:
          "책 편집기에서 연 A Christmas Carol. 내레이터, 스크루지, 프레드가 읽습니다.",
      },
      voicesVertical: {
        title: "출연진을 소개합니다(세로형)",
        goodFor:
          "여덟 음성이 모두 짧게 인사합니다. Shorts, Reels, TikTok용으로 편집했습니다.",
      },
      musicVertical: {
        title: "노래 한 곡 쓰기(세로형)",
        goodFor:
          "'Sunday Coat' 후렴을 18초 만에 나눴다가 다시 합칩니다.",
      },
    },
  },
  /**
   * The Voice and Music sections. In `points`, `<b>` sets a point's opening
   * words in bold. `film` and `shots` name what to use from this page.
   */
  voice: {
    title: "음성",
    lead: "대사를 입력하면 Mirli가 읽어 줍니다. 스타터 음성 여덟 개, 모델에 내장된 음성 50여 개, 또는 내 녹음으로 복제한 음성 중에서 고를 수 있습니다. 전부 내 컴퓨터에서 실행되므로 글자 수에 따른 요금도 업로드도 없습니다.",
    points: [
      "<b>스타터 출연진.</b> 처음 실행할 때부터 Voice Lab에 음성 여덟 개가 준비되어 있습니다. Juno(고객 지원 상담원), Atlas(내레이터), Sol(수면·집중 가이드), Pip(잠자리 동화 구연), Marisol(컨시어지, 스페인어), Wren(게임 캐릭터), Otis(라디오 진행자), Dex(코딩 에이전트)입니다. Kokoro(Apache 2.0)와 Chatterbox(MIT)에서 실행됩니다. Wren과 Otis는 CC0 화자를 복제한 것이라 실존 인물의 목소리를 베끼지 않았습니다.",
      "<b>음성 모델 45개.</b> Kokoro, Chatterbox, IndexTTS 2, Fish Audio S2 Pro, VibeVoice, Higgs Audio v3, Qwen3-TTS, CosyVoice 3 등이 있습니다.",
      "<b>복제.</b> 한 화자의 클립 한 개에서 다섯 개를 녹음하거나 업로드하면 Voice Lab에 저장되고, 앱 어디에서나 다시 쓸 수 있습니다.",
      "<b>전달 방식.</b> 지원하는 모델에서는 대사를 어떻게 읽을지 정할 수 있습니다. Chatterbox의 과장 정도, Qwen3-TTS의 글로 쓰는 지시(예: \"whispering, tense\", 속삭이듯 긴장된 느낌), IndexTTS 2의 감정이 그렇습니다. 대본 전체에도, 대사 한 줄에도 지정할 수 있습니다.",
      "<b>음성 비교.</b> 같은 대사를 음성 두 개에서 네 개로 읽혀 나란히 들어 볼 수 있습니다.",
      "<b>대본과 장면.</b> 대본을 스튜디오에 붙여 넣고, 줄마다 음성을 배정하고, 그 아래에 음악과 효과음을 깝니다.",
      "<b>스트리밍 음성.</b> VoxCPM2를 쓰면 RTX 5080에서 약 0.2초 만에 첫 오디오가 나옵니다. server-sent events나 원시 PCM으로 받을 수 있어 게임 대사와 실시간 에이전트에 맞습니다.",
      "<b>음성 변환.</b> 녹음의 연기는 그대로 두고 화자만 내가 복제한 음성으로 바꿉니다(RVC, Seed-VC 등).",
      "<b>동의.</b> 복제 페이지는 다른 사람의 목소리를 복제하려면 그 사람의 허락이 필요하다고 알려 줍니다. 결과물을 판매해도 되는지는 각 모델의 라이선스가 정합니다.",
    ],
    film: "영상: 출연진을 소개합니다",
    shots: "스크린샷: Voice Lab, 음성 복제",
  },
  music: {
    title: "음악",
    lead: "스타일을 설명하면 연주곡이 나오고, 가사를 더하면 그 가사를 부르는 완곡이 나옵니다. 거기서 계속 다듬을 수 있습니다. 더 길게 늘리거나, 다른 장르로 커버하거나, 한 구간만 다시 만들거나, 스템으로 나눌 수 있습니다.",
    points: [
      "<b>연주곡과 루프</b>를 스타일 프롬프트로 만듭니다. 악기는 칩으로 고르고 템포와 키는 입력란에 넣으며, 한 번에 네 가지 버전까지 만들 수 있습니다.",
      "<b>보컬이 있는 노래</b>를 [verse]와 [chorus] 태그를 붙인 가사로 만듭니다. ACE-Step이나 MiniMax Music 3를 씁니다. 프롬프트 도우미가 스타일에 맞춰 가사 초안을 써 줄 수도 있습니다.",
      "<b>늘리기.</b> 트랙을 최대 5분까지 늘리고, 다음에 어디로 흘러갈지 방향을 정합니다.",
      "<b>커버.</b> 트랙을 새 스타일로 다시 만들며, 원곡과 얼마나 비슷하게 갈지는 슬라이더로 정합니다.",
      "<b>리페인트.</b> 한 구간만 다시 만들고 나머지는 그대로 둡니다.",
      "<b>스템.</b> 어떤 트랙이든 보컬, 드럼, 베이스, 그 외로 나눠(HTDemucs, RoFormer) 스튜디오 레인에 바로 올립니다.",
      "<b>MIDI를 악기로.</b> 음표를 연주하거나 그려 넣고 악기를 설명하면(예: \"solo violin, warm vibrato\", 따뜻한 비브라토의 바이올린 독주) 모델이 그 멜로디를 연주합니다. VSCO 2 Community Edition(CC0)의 무료 샘플 악기도 들어 있습니다.",
      "<b>모델.</b> ACE-Step 1.5(Turbo, Base, XL, MIT 라이선스), Stable Audio 3.0 Small 및 Medium, MiniMax Music 3, HeartMuLa.",
      "<b>먼저 들어 보기.</b> mirli.app/music에 예시 트랙 61개가 있고, 트랙마다 만드는 데 쓴 프롬프트가 붙어 있습니다.",
    ],
    film: "영상: 노래 한 곡 쓰기",
    shots: "스크린샷: 음악",
  },
  sfx: {
    title: "효과음과 사운드 라이브러리",
    /** `{sounds}` and `{groups}` are the library's counts. */
    body: "재질, 동작, 공간을 설명하면 폴리, 게임 사운드, UI 사운드, 이음매 없이 반복되는 앰비언스 루프가 WAV 파일로 나옵니다. 테이크마다 만드는 데 쓴 프롬프트, 모델, 시드가 보관되고, 무음이거나 소리가 깨진 렌더링은 자동으로 다시 만들어집니다. 이미 만들어진 소리가 필요하다면 mirli.app/sfx/library에 {groups}개 그룹으로 나뉜 무료 사운드 {sounds}개가 있습니다. Mirli Sound Licence가 적용되어 상업적으로도 무료로 쓸 수 있고 출처 표기도 필요 없습니다.",
  },
  studio: {
    title: "스튜디오와 오디오북",
    body: "스튜디오는 이펙트 랙, MIDI와 피아노 롤, 믹스다운, 내보내기를 갖춘 멀티트랙 타임라인입니다. 오디오북 편집기는 EPUB, PDF, Word 파일, 웹 페이지, 또는 기본으로 들어 있는 퍼블릭 도메인 고전 42권 중 하나를 불러와 등장인물마다 음성을 정하고, 발음을 고치고, 내레이션이 나올 때 알아서 작아지는 음악과 앰비언스를 더하고, 각 장을 ACX 기준 수치에 맞춰 마스터링한 뒤 MP3, 챕터가 있는 M4B, FLAC, WAV로 내보냅니다. 책은 앱 안에서 본문을 따라가며 들을 수 있고, 단독으로 동작하는 웹 플레이어나 팟캐스트 피드로 내보낼 수도 있습니다.",
  },
  agents: {
    title: "에이전트와 개발자용",
    /** `{tools}` is the MCP tool count. */
    body: "Mirli는 도구 {tools}개짜리 MCP 서버를 로컬에서 실행하므로, Claude Code, Cursor를 비롯한 어떤 MCP 클라이언트든 소리를 만들고, 대사에 음성을 입히고, 스토리나 오디오북을 구성하고, 파일을 프로젝트에 저장할 수 있습니다. 게임 전체 사운드 작업을 포함한 에이전트 스킬 세 가지도 함께 들어 있습니다. 로컬 HTTP API와 OpenAI 호환 /v1/audio/speech, /v1/audio/transcriptions 경로가 있어 기존 도구를 고치지 않고 Mirli를 쓸 수 있습니다.",
  },
  audiences: {
    title: "이런 분들을 위한 앱",
    body: "다섯 가지 관점과, 각 독자를 겨냥한 기사에 어울리는 영상과 스크린샷입니다.",
    caution:
      "모델로 만든 결과물을 판매하기 전에 라이선스 배지를 확인하세요. Stable Audio 3.0 모델은 Stability AI Community 라이선스를 따르며, 연 매출 100만 달러 미만일 때 상업적 사용이 허용됩니다. 음성 모델 중 몇 개는 비상업용입니다.",
    /** The cards, by id. `{total}` is the model count and `{tools}` the MCP tool count. */
    items: {
      games: {
        title: "게임 개발자",
        body: "게임에 필요한 모든 소리를 내 컴퓨터에서 만듭니다. 발소리, 문, 아이템 획득, UI 클릭, 반복되는 앰비언스, 메뉴 테마곡, 그리고 Wren 같은 음성으로 읽는 캐릭터 대사까지. 음성은 약 0.2초 만에 스트리밍이 시작되어 실시간 대사에 쓸 수 있고, 게임 사운드 작업 스킬을 가진 에이전트는 소리 한 세트를 만들어 게임 프로젝트에 넣어 줍니다. Mirli 블로그의 Godot 예제가 그 과정을 보여 줍니다.",
        film: "영상: Claude에게 맡기세요",
        shots: "스크린샷: 에이전트, 효과음",
      },
      video: {
        title: "유튜버와 영상 크리에이터",
        body: "영상에 쓸 보이스오버, 인트로, 배경 음악, 효과음을 만듭니다. 바닥날 크레딧도 없고 아무것도 업로드하지 않습니다. Atlas나 Otis 같은 스타터 음성으로 내레이션을 하거나, 내 목소리를 한 번 복제해 두고 올리는 영상마다 쓸 수 있습니다. 모델마다 라이선스 배지가 표시되므로 상업적 사용이 가능한지 게시 전에 확인할 수 있습니다.",
        film: "영상: Mirli를 소개합니다",
        shots: "스크린샷: 스튜디오",
      },
      audiobooks: {
        title: "오디오북과 팟캐스트 제작자",
        body: "원고를 완성된 오디오북으로 만듭니다. 내레이터와 등장인물별 음성을 정하고, 발음은 한 번만 고치면 되고, 장마다 음악과 룸 톤을 깔고, ACX 검사를 거친 뒤 M4B나 MP3로 내보냅니다. 팟캐스트와 오디오 드라마도 같은 스튜디오에서 만들 수 있고, 팟캐스트 피드로 내보낼 수도 있습니다.",
        film: "영상: 원고에서 오디오북까지",
        shots: "스크린샷: 오디오북 배역, ACX 검사, Listen",
      },
      musicians: {
        title: "뮤지션과 작곡가",
        body: "가사로 노래를 스케치하고, 세 가지 장르로 시도해 보고, 마음에 드는 버전을 늘린 다음, 스템으로 나눠 스튜디오에서 다시 다듬습니다. MIDI 키보드로 멜로디를 연주하면 모델이 현악기나 금관악기로 연주해 줍니다.",
        film: "영상: 노래 한 곡 쓰기",
        shots: "스크린샷: 음악",
      },
      developers: {
        title: "로컬 AI와 에이전트 개발자",
        body: "공개 모델 {total}개를 앱 하나와 API 하나로 쓸 수 있고, 모두 Python 없이 네이티브 C++ 런타임으로 실행됩니다. 도구 {tools}개짜리 MCP 서버, OpenAI 호환 음성 경로, 헤드리스 장비용 Docker, 에이전트가 혼자 따라 할 수 있는 설치 가이드가 있습니다.",
        film: "영상: Claude에게 맡기세요",
        shots: "스크린샷: 모델, 에이전트",
      },
    },
  },
  facts: {
    title: "팩트 시트",
    /** The fact sheet's rows, by id: the term and what it says. */
    items: {
      price: { term: "가격", detail: "무료. 구독, 크레딧, 계정 모두 없습니다." },
      licence: {
        term: "라이선스",
        detail:
          "Mirli 자체는 MIT입니다. 각 모델의 웨이트에는 자체 라이선스가 있어 다운로드 전에 표시되며, 결과물로 무엇을 할 수 있는지는 그 라이선스가 정합니다.",
      },
      makes: {
        term: "만드는 것",
        detail:
          "음성과 복제 음성, 보컬이 있는 노래, 연주곡, 효과음과 앰비언스 루프, 음성 변환, 스템 분리, 멀티트랙 믹스, 오디오북.",
      },
      models: {
        term: "모델",
        /** `{total}`, `{verified}` and `{optIn}` are the catalog's counts. */
        detail:
          "카탈로그에 {total}개. {verified}개는 처음부터 끝까지 검증되어 기본으로 켜져 있고(Stable Audio 3.0 SFX, Stable Audio 3.0 Small Music, ACE-Step 1.5 Turbo, MiniMax Music 3), 그 밖에 {optIn}개를 켤 수 있으며 그중 45개가 텍스트 음성 변환 모델입니다.",
      },
      voices: {
        term: "음성",
        detail:
          "Voice Lab에 준비된 스타터 음성 8개, 모델에 내장된 음성 50여 개, 그리고 클립 1개에서 5개로 하는 복제.",
      },
      runsOn: {
        term: "실행 환경",
        detail:
          "내 컴퓨터. 모델을 다운로드한 뒤에는 오프라인에서 작동합니다. NVIDIA GPU는 CUDA, Apple silicon은 Metal을 씁니다. 지원되는 GPU가 없으면 CPU에서 실행되며, 클립 하나에 몇 초가 아니라 몇 분이 걸립니다.",
      },
      runtime: {
        term: "런타임",
        /** `<link>` goes to the audio.cpp repository. */
        detail: "네이티브 C++ 런타임인 <link>audio.cpp</link>. Python도 CUDA 툴킷도 설치할 필요가 없습니다.",
      },
      install: {
        term: "설치",
        detail:
          "Windows 10 및 11(x64), macOS(Apple silicon 및 Intel, 서명 및 공증 완료), Linux x64는 AppImage 또는 .deb, 헤드리스 서버용으로는 Docker.",
      },
      agents: {
        term: "에이전트용",
        detail:
          "도구 {tools}개짜리 MCP 서버, 에이전트 스킬 세 가지(게임 전체 사운드 작업 포함), 로컬 HTTP API, OpenAI 호환 음성 합성 및 음성 인식 경로.",
      },
      data: {
        term: "데이터",
        detail:
          "오디오는 ~/.mirli 아래에 WAV 파일로 저장되고, 라이브러리는 그 옆의 SQLite 파일 하나입니다. 어디로도 아무것도 보내지 않습니다.",
      },
      formerly: {
        term: "예전 이름",
        detail: "Soundbox. GitHub 저장소는 github.com/mirli-ai/soundbox입니다.",
      },
      founder: { term: "창업자", detail: "Anthony Saviano" },
    },
  },
  timings: {
    title: "생성에 걸리는 시간",
    body: "RTX 5080(16 GB)과 audio.cpp 0.9.2로 측정했습니다. 웜은 모델이 이미 로드된 상태를 뜻합니다. 더 작은 GPU에서는 더 느리고, CPU만으로는 같은 클립이 몇 분 걸립니다.",
    request: "요청",
    model: "모델",
    time: "시간",
    /** The table's rows, by id: what was asked for and how long it took. */
    rows: {
      sfx: { what: "5초 효과음", time: "웜 1.3초, 콜드 11.8초" },
      instrumental: { what: "10초 연주곡", time: "8.0초" },
      song: { what: "15초 가사 있는 노래", time: "웜 15초, 첫 로드 151초" },
      orchestral: { what: "15초 오케스트라 곡", time: "42초" },
      speech: { what: "스트리밍한 대사의 첫 오디오", time: "약 0.2초" },
    },
  },
  stills: {
    title: "스크린샷과 GIF",
    body: "실행 중인 앱에서 캡처했습니다. 클릭하면 원본 크기 파일을 볼 수 있습니다.",
    gifs: "GIF",
    /** The screenshots and GIFs, by id: alt text and caption. */
    items: {
      dashboard: {
        alt: "다크 테마의 Mirli 홈 화면: 스튜디오, 음악, 효과음으로 가는 바로가기 아래에 최근에 만든 소리 목록",
        caption: "홈. 스튜디오, 음악, 효과음으로 가는 바로가기가 있습니다.",
      },
      dashboardLight: {
        alt: "라이트 테마의 Mirli 홈 화면: 스튜디오, 음악, 효과음으로 가는 바로가기 아래에 최근에 만든 소리 목록",
        caption: "라이트 테마의 홈.",
      },
      voiceLab: {
        alt: "Voice Lab: 클립으로 복제했거나 모델에 내장된 저장된 음성이 카드로 표시되고, 그 아래에 같은 문장으로 여러 음성을 비교하는 상자가 있음",
        caption: "Voice Lab. 스타터 음성, 내장 음성, 복제한 음성을 여기에 보관합니다.",
      },
      voiceClone: {
        alt: "음성 복제: 한 화자의 클립을 다섯 개까지 업로드하거나 녹음하는 영역, 클립 타이머, 음성의 이름·모델·메모 입력란",
        caption: "한 화자의 클립 최대 다섯 개로 음성을 복제합니다.",
      },
      studio: {
        alt: "Mirli 스튜디오: 세 음성에 배정된 대본 아래로 내레이션, 대사, 음악 베드, 앰비언스, 효과음이 다섯 레인에 놓인 타임라인",
        caption: "스튜디오. 타임라인 위에 세 음성에 배정된 대본이 있습니다.",
      },
      music: {
        alt: "Music 페이지: 모델, 라이선스, 가사 스위치, 스타일, 템포가 있는 요청 양식 옆에 생성된 트랙 일곱 개, 그중 하나가 플레이어에 있음",
        caption: "음악 페이지는 스타일 프롬프트나 가사를 받습니다.",
      },
      sfx: {
        alt: "SFX 페이지: 프롬프트 입력 영역 옆에 모델, 태그, 길이가 표시된 효과음 열한 개",
        caption: "효과음 페이지. 테이크마다 프롬프트, 모델, 시드가 보관됩니다.",
      },
      audiobookCast: {
        alt: "오디오북 편집기: 장 목록, 누가 읽는지 태그가 붙은 그 장의 문단들, 내레이터와 각 등장인물의 음성과 모델을 정하는 Cast 탭, 그 장의 타임라인",
        caption: "오디오북 편집기. 내레이터와 등장인물마다 음성을 정합니다.",
      },
      audiobookAcx: {
        alt: "ACX 프리셋을 고른 오디오북 내보내기 대화 상자: 장마다 RMS, 피크, 노이즈 플로어, 룸 톤이 통과 또는 실패로 표시됨",
        caption: "오디오북을 내보내기 전의 ACX 검사.",
      },
      listenPlayer: {
        alt: "전체 화면의 Listen 플레이어: 책 본문에서 지금 읽는 문단이 강조되어 있고, 그 아래에 재생 컨트롤",
        caption: "Listen. 본문을 따라가며 듣습니다.",
      },
      agents: {
        alt: "Agents 페이지: 오늘의 호출 수, 복사해 붙여 넣을 연결 명령어, 연결된 MCP 클라이언트",
        caption: "Agents 페이지에는 연결된 MCP 클라이언트와 각 클라이언트가 호출한 내용이 나옵니다.",
      },
      models: {
        alt: "Models 페이지: Fast, Balanced, Quality, Max 팩, 각 팩이 효과음·음악·음성용 모델 하나씩과 그 크기를 표시",
        caption: "모델 팩은 효과음, 음악, 음성용 모델을 하나씩 설치합니다.",
      },
      threeModels: {
        alt: "같은 프롬프트와 시드를 Stable Audio 3.0 Small Music, MiniMax Music 3, ACE-Step 1.5 Turbo로 렌더링한 결과와 RTX 5080에서 측정한 렌더링 시간",
        caption: "같은 프롬프트를 음악 모델 세 개로, 렌더링 시간과 함께.",
      },
    },
  },
  brand: {
    title: "로고, 색상, 서체",
    body: "로고는 음파로 시작해 한 획으로 이어지는 M을 둥근 타일 위에 그린 것입니다. 배경에 어울리는 타일을 골라 쓰시고, 색을 바꾸거나 다시 그리지는 말아 주세요.",
    png: "PNG, 1024 px",
    /** The two versions of the mark, by id. */
    marks: {
      dusk: { label: "Dusk 타일", alt: "Mirli 로고, Dusk 타일" },
      paper: { label: "Paper 타일", alt: "Mirli 로고, Paper 타일" },
    },
    colours: "색상",
    /** What each brand colour is for, by id. The names themselves stay English. */
    colourUses: {
      dusk: "다크 테마의 배경. 따뜻한 짙은 회색이며, 순수한 검정은 쓰지 않습니다.",
      paper: "라이트 테마의 배경이자, 다크 테마의 텍스트 색.",
      ink: "라이트 배경 위의 텍스트, 로고, 버튼.",
      chalk: "다크 테마의 라벨과 보조 텍스트.",
      beak: "소리가 나는 곳: 플레이헤드, 실행 중인 모델. 점이나 가는 선으로만 쓰고 텍스트에는 쓰지 않습니다.",
    },
    type: "서체",
    /** `<display>`, `<inter>` and `<courier>` set each font's name in that font. */
    typeBody:
      "로고, 워드마크, 페이지 제목에만 쓰는 좁은 포스터 서체 <display>Big Shoulders Display</display>, 인터페이스와 길게 읽는 모든 글에 쓰는 <inter>Inter</inter>, 라벨과 각 소리 아래의 로그 줄에 쓰는 <courier>Courier Prime</courier>. 세 서체 모두 SIL Open Font License로 무료입니다.",
  },
  links: {
    title: "링크",
    items: {
      download: "Mirli 다운로드",
      source: "GitHub의 소스 코드",
      release: "GitHub의 최신 릴리스",
      docs: "문서",
      voices: "음성",
      music: "음악 샘플",
      sfx: "효과음 샘플",
      sfxLibrary: "무료 사운드 라이브러리",
      studio: "스튜디오",
      audiobooks: "오디오북",
      models: "모델과 라이선스",
      mcp: "MCP 서버",
    },
  },
  contact: {
    title: "연락처",
    /** While a press address is set: `{email}` is it, `{investorEmail}` the investors' address. */
    email:
      "Mirli의 창업자는 Anthony Saviano입니다. 인터뷰, 리뷰 관련 문의, 다른 형식의 파일이 필요하시면 <mail>{email}</mail>로 이메일을 보내 주세요. 투자자와 파트너는 <invest>{investorEmail}</invest>로 연락하시면 됩니다.",
    /** While there is no press address yet. */
    issue:
      "인터뷰, 리뷰 관련 문의, 다른 형식의 파일이 필요하시면 <issue>GitHub에 이슈를 남겨 주세요</issue>.",
  },
};

export default press;

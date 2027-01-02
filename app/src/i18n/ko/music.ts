import type { Messages } from "../en";

const music: Messages["music"] = {
  seo: {
    title: "무료 AI 음악 생성기: 노래와 연주곡 | Mirli",
    description:
      "텍스트 프롬프트로 연주곡과 가사가 있는 노래를 만드세요. Mirli는 무료 오픈소스 AI 음악 생성기입니다. 컨트리와 레게톤부터 K-pop과 드리프트 폰크까지, 전체 길이의 트랙 {count}곡을 각 곡을 만든 정확한 프롬프트와 함께 들어 보세요.",
    breadcrumb: "음악",
  },
  rail: {
    music: "음악",
    genres: "장르",
    links: {
      overview: "개요",
      library: "라이브러리",
      craft: "프롬프트 쓰는 법",
    },
    cta: {
      title: "직접 만들어 보세요",
      body: "여기 있는 모든 프롬프트는 자유롭게 복사하고 고쳐서 다시 렌더링할 수 있습니다.",
      action: "생성기 열기",
    },
  },
  player: {
    play: "{title} 재생",
    pause: "{title} 일시정지",
    copyCurrent: "이 트랙의 프롬프트 복사",
  },
  hero: {
    eyebrow: "무료 · 오픈소스 · 내 컴퓨터에서 실행",
    title: "무료 AI 음악 생성기",
    lede:
      "트랙을 설명하면 연주곡이나, 내 가사를 부르는 완성된 노래가 만들어집니다. 모든 예시에는 그 곡을 만든 프롬프트가 함께 있습니다.",
    generate: "직접 만들기",
    browse: "라이브러리 둘러보기",
  },
  listen: {
    title: "듣기",
    all: { other: "전체 {count}곡" },
    madeWith: "사용한 모델: {models}.",
  },
  genres: {
    title: "장르별로 둘러보기",
  },
  how: {
    title: "사용 방법",
    more: "프롬프트 쓰는 법",
    steps: {
      describe: {
        label: "설명하기",
        body: "장르, 악기, 템포, 분위기를 쉬운 말로 적습니다.",
      },
      lyrics: {
        label: "가사 추가하기",
        body: "선택 사항입니다. 벌스와 코러스에 태그를 달면 모델이 노래합니다.",
      },
      render: {
        label: "렌더링하기",
        body: "내 컴퓨터에서 무료로 렌더링합니다. 계정도, 곡당 요금도 없습니다.",
      },
    },
  },
  faq: {
    title: "자주 묻는 질문",
    items: {
      free: {
        question: "정말 무료인가요?",
        answer:
          "네. Mirli는 MIT 라이선스이고 음악 모델은 내 컴퓨터에서 실행되므로 계정도, 구독도, 크레딧 제도도 없습니다.",
      },
      commercial: {
        question: "음악을 상업적으로 사용할 수 있나요?",
        answer:
          "렌더링한 모델에 따라 다르며, 모든 트랙에 모델 이름이 표시되어 있습니다. ACE-Step 1.5는 MIT 라이선스로 매출 기준이 없습니다. Stable Audio 3.0 Small Music은 연 매출 100만 달러 미만이면 상업적으로 무료로 사용할 수 있습니다.",
      },
      vocals: {
        question: "내 가사로 노래할 수 있나요?",
        answer:
          "네. ACE-Step 1.5와 MiniMax-Music3는 가사를 받아 노래합니다. 여기 있는 노래는 영어, 스페인어, 포르투갈어, 한국어로 부른 곡입니다.",
      },
      hardware: {
        question: "어떤 하드웨어가 필요한가요?",
        answer:
          "Stable Audio 3.0 Small Music은 비디오 메모리가 약 2.4 GB, ACE-Step 1.5 Turbo는 약 7.1 GB 필요합니다. XL 모델은 약 14 GB가 필요합니다. 모든 모델은 CPU에서도 실행되지만 더 느립니다.",
      },
    },
  },
  closing: {
    body: "다음 곡은 직접 만들어 보세요.",
    download: "Mirli 다운로드",
  },
};

export default music;

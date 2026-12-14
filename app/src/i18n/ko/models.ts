import type { Messages } from "../en";

const models: Messages["models"] = {
  seo: {
    title: "오픈 웨이트 오디오 모델: 사양과 라이선스 | Mirli",
    description:
      "효과음, 음악, 음성, 스템 분리를 위한 오픈 웨이트 오디오 모델 {total}개를 Python 없이 audio.cpp로 로컬에서 실행합니다. 모델마다 라이선스 검토 결과와 출처를 정리했습니다.",
  },
  title: "Mirli가 실행할 수 있는 모든 모델",
  lede: "Mirli는 모델을 학습시키지 않습니다. 다른 사람들이 만든 오픈 웨이트 모델 {total}개(효과음, 음악, 음성, 스템 분리)를 audio.cpp로 내 컴퓨터에서 실행합니다. 이 페이지는 각 모델의 라이선스를 읽고 알아낸 내용을, 참고한 모든 출처의 링크와 함께 기록합니다.",
  stats: {
    total: "카탈로그의 모델",
    listed: "기본으로 켜짐, 나머지는 선택해서 켬",
    nonCommercial: "비상업용: 만든 결과물을 판매할 수 없음",
    unconfirmed: "라이선스 미확인",
  },
  install: "Mirli 설치",
  whatIs: "Mirli 소개",
  footer:
    "카테고리: {categories}. 모든 항목은 모델 자체의 저장소와 라이선스로 연결됩니다. 여기 있는 요약에 의존하기 전에 그 1차 출처를 확인하세요.",
  categories: {
    sfx: {
      label: "효과음",
      blurb: "폴리, 충격음, 앰비언스를 위한 텍스트 오디오 변환. Mirli가 처음 만들어진 목적입니다.",
    },
    music: {
      label: "음악",
      blurb:
        "텍스트로 음악을 만듭니다. 일부는 가사를 받고, 일부는 이미 있는 클립을 늘리거나 다시 렌더링할 수 있습니다.",
    },
    voice: {
      label: "음성",
      blurb:
        "텍스트 음성 변환과 음성 변환. 카탈로그에서 라이선스가 가장 엄격하고, 동의 문제도 가장 민감한 분야입니다.",
    },
    utility: {
      label: "유틸리티",
      blurb: "생성기가 아닙니다. 이미 있는 오디오를 받아 스템으로 분리합니다.",
    },
  },
  status: {
    optIn: {
      label: "선택 사용",
      title: "카탈로그에는 있지만 Settings에서 켜기 전까지 숨겨져 있습니다.",
    },
    verified: {
      label: "실행 확인",
      title:
        "이 모델을 Mirli로 처음부터 끝까지 실행해 본 사람이 있습니다. 품질이나 라이선스를 보증하는 것은 아닙니다.",
    },
    untested: {
      label: "미테스트",
      title: "모델 카드와 로더를 바탕으로 카탈로그에 넣었지만, 여기서 처음부터 끝까지 실행해 본 적은 없습니다.",
    },
  },
  licence: {
    yes: { label: "상업적 사용 허용", short: "상업용 가능" },
    conditional: { label: "상업적 사용: 조건 있음", short: "조건부" },
    no: { label: "비상업용 전용", short: "비상업용" },
    unknown: { label: "약관 미확인", short: "미확인" },
  },
  engine: {
    title: "여기 있는 모든 모델은 audio.cpp로 실행됩니다",
    about:
      "<repo>audio.cpp</repo>는 ggml 기반의 C++ 추론 엔진으로, 말하자면 오디오판 llama.cpp입니다. CUDA, HIP/ROCm, Metal, Vulkan, CPU 백엔드를 지원합니다. Apache-2.0 라이선스이며, Mirli가 기반으로 삼는 독립 프로젝트입니다.",
    noPython:
      "이 목록이 이런 모습인 이유는 실질적인 차이 하나 때문입니다. <strong>추론 경로에 Python이 없습니다</strong>. 모델마다 torch 버전을 고정할 필요도, 모델마다 virtualenv를 만들 필요도, 드라이버에 맞는 CUDA wheel을 찾을 필요도 없습니다. 네이티브 바이너리 하나, 모델마다 양자화된 GGUF 파일 하나. 모델을 추가하는 일은 새 의존성 트리가 아니라 카탈로그 항목 하나를 추가하는 일입니다. 그래서 이렇게 긴 목록도 관리할 수 있습니다.",
    github: "GitHub의 audio.cpp",
    gguf: "Hugging Face의 GGUF 변환본",
    howMirli: "Mirli가 audio.cpp를 사용하는 방식",
  },
  licenceNote:
    "이 페이지의 라이선스 정보는 링크된 원문을 요약한 것으로, 마지막 확인일은 {date}입니다. 법률 자문이 아니며, Mirli는 어떤 모델 제작자와도 제휴 관계가 없습니다. 웨이트는 사용자 자신의 계정과 약관에 따라 Hugging Face에서 다운로드됩니다. 회사명과 모델명은 누구의 작업인지 밝히기 위한 것이며 각 소유자에게 속합니다. 링크된 라이선스 원문이 기준이므로, 상업적 사용은 출시 전에 모델마다 원문과 대조해 확인하세요.",
  taglines: {
    "stable-audio-3-sfx":
      "기본 효과음 모델: 44.1kHz 스테레오, 8스텝, VRAM 약 2.5 GB.",
    "stable-audio-3-small-music":
      "SFX 모델과 같은 로더와 용량에, 음악용으로 파인튜닝했습니다.",
    "ace-step":
      "노래하는 보컬을 생성합니다. 적은 스텝으로 샘플링하도록 증류했고, 기본 목록에서 늘리기·커버·리페인트를 모두 할 수 있는 유일한 모델입니다.",
    "minimax-music3":
      "가사 입력 지원, VRAM 약 10 GB, 구성 요소 다섯 개로 된 패키지를 불러오는 유일한 항목입니다.",
    "ace-step-base":
      "turbo가 증류된 원본 모델. 더 느리고 더 높은 가이던스가 필요하지만, 품질 상한이 더 높습니다.",
    "ace-step-xl-turbo": "ACE-Step 1.5의 XL 크기. 여전히 렌더링당 8스텝입니다.",
    "stable-audio-3-medium":
      "Small 모델들의 2B 형제 모델: VRAM은 두 배, 로더와 라이선스는 같습니다.",
    heartmula: "Apache-2.0 음악 생성 모델. 여기서는 아직 실행해 보지 않았습니다.",
    "minimax-h3":
      "VRAM 약 36 GB, 그리고 미국, EU, 영국, 한국을 명시적으로 제외하는 라이선스.",
    "htdemucs-sep": "스템 네 개: 보컬, 드럼, 베이스, 기타. 코드는 MIT, 웨이트는 연구 전용.",
    "bs-roformer-sep":
      "참조 코드는 MIT. 체크포인트의 라이선스는 원 저작자 쪽 어디에도 명시되어 있지 않습니다.",
    "mel-band-roformer-sep":
      "보컬 분리용 형제 모델. 제작자가 MIT로 표시했지만 저장소 메타데이터에만 있습니다.",
    vibevoice: "MIT 라이선스, 최대 10분 분량의 음성.",
    kokoro: "내장 음성 54개, 다운로드 190 MB, Apache-2.0. 음성 복제는 안 됩니다.",
    chatterbox: "순수 MIT, 매출 상한도 접근 제한도 없습니다.",
    "fish-audio": "연구 및 비상업용 전용. 상업적으로 쓰려면 서면 계약이 필요합니다.",
    "index-tts2":
      "Hugging Face 저장소에 라이선스가 명시되어 있지 않습니다. bilibili 계약이 적용된다고 보세요.",
    "index-tts2-5": "월간 사용자 1억 명 또는 매출 10억 위안 미만이면 상업적으로 써도 됩니다.",
    "higgs-audio-tts":
      "기본은 비상업용이지만, 출처를 표기하면 크리에이터가 수익을 낼 수 있는 예외 조항이 있습니다.",
    vevo2: "코드는 MIT, 웨이트는 CC-BY-NC-ND. 웨이트를 실행하므로 비상업용입니다.",
    "neutts-2e":
      "두 출처가 서로 다른 라이선스를 제시합니다. 이 페이지는 더 엄격한 쪽, 즉 매출 500만 달러 상한을 따릅니다.",
    "supertonic-3": "VRAM 약 800 MB, 사용 제한이 있는 Open RAIL-M 라이선스.",
    dramabox: "VRAM 약 21 GB, 매출 1,000만 달러 상한, 결과물을 학습에 쓸 수 없음.",
    omnivoice: "코드는 Apache-2.0, 웨이트는 CC-BY-NC. 비상업용입니다.",
    "seed-vc": "여기서 유일한 카피레프트 항목: 코드와 웨이트 모두 GPL-3.0.",
    rvc: "코드와 웨이트 모두 MIT. 함께 포함된 구성 요소는 따로 확인하지 않았습니다.",
    "miocodec-vc": "VRAM 약 700 MB. MIT. 원래는 코덱입니다.",
    "confucius4-tts": "Apache-2.0, 14개 언어, 음성 복제 지원, 동의 조항 없음.",
    "inflect-micro-v2": "파라미터 936만 개, 약 400 MB, 고정된 합성 음성 하나. Apache-2.0.",
    voxcpm2: "웨이트와 코드 모두 Apache-2.0이고, 모델 카드에 상업적 사용이 가능하다고 적혀 있습니다.",
    "moss-tts-local": "OpenMOSS 한 쌍 중 4B 모델. Apache-2.0, VRAM 약 8.6 GB.",
    "moss-tts-nano": "파라미터 1억 개, VRAM 약 600 MB, 4B 형제 모델과 같은 Apache-2.0.",
    miotts: "Apache-2.0 기반 모델 위의 Apache-2.0이라 물려받은 제한이 없습니다.",
    "irodori-tts-500m-v3": "작은 Irodori: MIT, VRAM 약 1.5 GB.",
    "irodori-tts-600m-v3-voicedesign":
      "목소리를 말로 설명하면 되고 클립이 필요 없습니다. MIT이며 워터마크가 들어갑니다.",
    "irodori-tts-v4-small": "여기 있는 Irodori 중 가장 최신. 모델 카드는 더 새로운 버전을 안내합니다.",
    "dots-tts-soar": "Apache-2.0, 접근 제한 없음. 여기 있는 dots.tts 변형 세 개 중 하나입니다.",
    "dots-tts-mf": "Apache-2.0이며, 모델 카드에서 라이선스 원문으로 연결됩니다.",
    "dots-tts-edit": "형제 모델은 Apache-2.0인데, 이 모델은 'other'로만 표시하고 아무것도 명시하지 않습니다.",
    "qwen3-tts-0-6b-base": "작은 Qwen3 TTS. Apache-2.0, 접근 제한 없음, 약 2.5 GB.",
    "qwen3-tts-1-7b-base": "더 큰 Qwen3 TTS 기본 모델. Apache-2.0, 접근 제한 없음, 약 3.3 GB.",
    "qwen3-tts-1-7b-customvoice":
      "참조 음성으로 목소리를 복제합니다. Apache-2.0, 동의 조항 없음.",
    "qwen3-tts-1-7b-voicedesign": "목소리를 텍스트로 설명합니다. 복제는 안 됩니다. Apache-2.0, 접근 제한 없음.",
    "pocket-tts":
      "이름 있는 화자 26명, CC-BY-4.0 웨이트, 그리고 음성마다 별도의 라이선스.",
    "pocket-tts-german": "독일어 패키지. 웨이트 라이선스도, 음성별 주의 사항도 같습니다.",
    "pocket-tts-italian": "이탈리아어 패키지. 웨이트 라이선스도, 음성별 주의 사항도 같습니다.",
    "pocket-tts-portuguese":
      "포르투갈어 패키지. 웨이트 라이선스도, 음성별 주의 사항도 같습니다.",
    "pocket-tts-spanish": "스페인어 패키지. 웨이트 라이선스도, 음성별 주의 사항도 같습니다.",
  },
};

export default models;

import type { Messages } from "../en";

const tracks: Messages["tracks"] = {
  player: {
    position: "재생 위치",
    positionValue: "{duration} 중 {time}",
    play: "{title} 재생",
    pause: "{title} 일시정지",
    nowPlaying: "지금 재생 중",
    closePlayer: "플레이어 닫기",
    previous: "이전",
    next: "다음",
  },
  rail: {
    label: "이 페이지에서",
  },
  shelf: {
    back: "뒤로 스크롤",
    forward: "앞으로 스크롤",
    backNamed: "{title} 뒤로 스크롤",
    forwardNamed: "{title} 앞으로 스크롤",
  },
  voices: {
    search: "음성 검색",
    filters: "필터",
    count: "음성 {total}개 중 {shown}개",
    none: "일치하는 음성이 없습니다",
    clear: "필터 지우기",
  },
  samples: {
    placeholder: "임시",
    placeholderLog: "임시",
    placeholderNote: "모델이 렌더링한 소리가 아닙니다.",
    otherModel: "다른 모델로 {title} 듣기",
    copyPrompt: "프롬프트 복사",
    download: "{title} 다운로드",
    filter: "샘플 필터링(전체 {count}개)",
    filterLabel: "샘플 필터링",
    byModel: "모델별",
    allModels: "모든 모델",
    comparedOne:
      "여기 있는 프롬프트 하나는 여러 모델로 렌더링되었습니다. 프롬프트 아래에서 전환하면 같은 문장을 다른 모델로 들어 볼 수 있습니다.",
    comparedMany:
      "여기 있는 프롬프트 중 {count}개는 여러 모델로 렌더링되었습니다. 프롬프트 아래에서 전환하면 같은 문장을 다른 모델로 들어 볼 수 있습니다.",
    showMore: "{count}개 더 보기",
    none: "이 컬렉션에서 일치하는 샘플이 없습니다. 이 페이지의 모든 프롬프트는 출발점일 뿐이니, 단어를 바꿔 정말 필요한 소리를 만들어 보세요.",
  },
};

export default tracks;

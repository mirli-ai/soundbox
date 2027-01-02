import type { Messages } from "../en";

const download: Messages["download"] = {
  seo: {
    title: "Windows, macOS, Linux용 Mirli 다운로드 | Mirli",
    description:
      "Windows 10/11, macOS, Linux용 Mirli 데스크톱 앱을 다운로드하세요. 무료, 오픈소스, 계정 불필요. 모델은 앱 안에서 다운로드합니다.",
  },
  hero: {
    latest: "최신",
    free: "무료 오픈소스",
    headline: ["ElevenLabs와 Suno의", "무료 오픈소스 대안"],
    lede: "효과음, 음악, 음성.",
    downloadMirli: "Mirli 다운로드",
    oneInstaller: "설치 프로그램 하나에 모든 것이",
    everyPlatform: "모든 플랫폼",
    cloud: "GPU가 없나요? Mirli Cloud",
  },
  star: "GitHub에서 Star 하기",
  installers: {
    label: "설치",
    title: "플랫폼을 선택하세요",
    body: "설치 프로그램 하나에 모든 것이 들어 있습니다. 모델은 처음 사용할 때 앱에서 다운로드됩니다. Mirli의 예전 이름은 Soundbox입니다.",
    yours: "내 시스템",
    latestRelease: "최신 릴리스",
    windows:
      "설치 프로그램이 아직 서명되지 않아 Windows 경고가 나타날 수 있습니다. <b>추가 정보</b>를 누른 다음 <b>실행</b>을 누르세요.",
    mac:
      ".dmg를 열고 앱을 <b>응용 프로그램</b> 폴더로 드래그하세요. Apple의 서명과 공증을 받은 앱입니다.",
    linux:
      "Linux를 쓰시나요? <latest>최신 릴리스</latest>에 AppImage와 .deb가 있습니다. 이전 빌드는 <releases>릴리스 페이지</releases>에 있습니다.",
  },
  cloud: {
    soon: "출시 예정",
    title: "그래픽 카드가 없나요?",
    body: "Mirli Cloud가 브라우저나 앱에서 모델을 대신 실행해 주고, 만든 만큼만 비용을 냅니다. 대기자 명단에 등록하시면 서비스가 열릴 때 이메일을 한 번 보내 드립니다.",
    cta: "대기자 명단 등록",
  },
  proof: {
    label: "구성",
    title: "작동하는 모습 보기",
    body: "30초 분량의 앱 소개 영상과 GitHub의 실시간 수치.",
    video:
      "30초로 보는 Mirli: 프롬프트를 입력하고, 효과음·음악·음성을 듣고, 모델을 바꿔 봅니다",
    stars: "GitHub Star",
    downloads: "설치 파일 총 다운로드",
    latestDownloads: "{version} {count}회",
    forks: "포크",
    inside: {
      app: "<title>데스크톱 앱과 로컬 서버</title> <rest>아무것도 내 컴퓨터 밖으로 나가지 않습니다.</rest>",
      engine: "<title>audio.cpp</title> <rest>네이티브 엔진이라 Python을 설치할 필요가 없습니다.</rest>",
      mcp: "<title>MCP 서버</title> <rest>Claude Code와 Cursor도 소리를 만들 수 있게 해 줍니다.</rest>",
    },
  },
  outro: {
    title: "공개적으로 만듭니다.",
    body: "코드를 읽고, 이슈를 올리고, 풀 리퀘스트를 보내 주세요. Star 하나가 다음 사람이 이 프로젝트를 찾는 데 도움이 됩니다.",
    issues: "이슈",
  },
  timeline: {
    label:
      "Mirli 스튜디오 타임라인: 생성된 효과음이 네 레인에 시간순으로 배치되어 있고(앰비언스 베드, 발소리, 문과 유리 충격음, 디자인한 라이저 두 개), 플레이헤드가 그 위를 지나갑니다.",
    window: "Studio: 생성한 모든 소리를 배치하는 곳",
  },
  siteVideo: {
    fallback: "영상 다운로드",
  },
};

export default download;

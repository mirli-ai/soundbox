import type { Messages } from "../en";

const download: Messages["download"] = {
  seo: {
    title: "Tải Mirli miễn phí cho Windows, macOS và Linux",
    description:
      "Tải ứng dụng desktop Mirli cho Windows 10/11, macOS hoặc Linux. Miễn phí, mã nguồn mở, không cần tài khoản. Mô hình được tải ngay trong ứng dụng.",
  },
  hero: {
    latest: "Mới nhất",
    free: "Miễn phí và mã nguồn mở",
    headline: ["Lựa chọn thay thế miễn phí, mã nguồn mở", "cho ElevenLabs và Suno"],
    lede: "Hiệu ứng âm thanh, âm nhạc và giọng nói.",
    downloadMirli: "Tải Mirli",
    oneInstaller: "Một bộ cài, có sẵn mọi thứ",
    everyPlatform: "mọi nền tảng",
    cloud: "không có GPU? Mirli Cloud",
  },
  star: "Gắn sao trên GitHub",
  installers: {
    label: "Cài đặt",
    title: "Chọn nền tảng của bạn",
    body: "Một bộ cài có sẵn mọi thứ. Mô hình được tải từ ứng dụng khi bạn dùng lần đầu. Mirli trước đây là Soundbox.",
    yours: "Của bạn",
    latestRelease: "Bản phát hành mới nhất",
    windows:
      "Windows có thể hiện cảnh báo vì bộ cài chưa được ký số. Chọn <b>More info</b>, rồi chọn <b>Run anyway</b>.",
    mac:
      "Mở tệp .dmg rồi kéo ứng dụng vào <b>Applications</b>. Ứng dụng đã được ký và được Apple công chứng.",
    linux:
      "Dùng Linux? <latest>Bản phát hành mới nhất</latest> có AppImage và .deb. Các bản cũ hơn có trên <releases>trang phát hành</releases>.",
  },
  cloud: {
    soon: "Sắp ra mắt",
    title: "Không có card đồ họa?",
    body: "Mirli Cloud chạy các mô hình giúp bạn, ngay trên trình duyệt hoặc trong ứng dụng, dùng bao nhiêu trả bấy nhiêu. Đăng ký danh sách chờ, chúng tôi sẽ gửi email cho bạn đúng một lần, khi dịch vụ mở.",
    cta: "Đăng ký danh sách chờ",
  },
  proof: {
    label: "Có gì bên trong",
    title: "Xem nó hoạt động",
    body: "Ba mươi giây giới thiệu ứng dụng, kèm số liệu trực tiếp từ GitHub.",
    video:
      "Mirli trong ba mươi giây: gõ prompt, nghe hiệu ứng âm thanh, nhạc và giọng nói, đổi mô hình",
    stars: "Sao trên GitHub",
    downloads: "Tổng lượt tải trình cài đặt",
    latestDownloads: "{count} cho {version}",
    forks: "Fork",
    inside: {
      app: "<title>Ứng dụng desktop</title> <rest>và máy chủ cục bộ của nó. Không có gì rời khỏi máy của bạn.</rest>",
      engine: "<title>audio.cpp</title> <rest>engine native. Không phải cài Python.</rest>",
      mcp: "<title>Một máy chủ MCP</title> <rest>để Claude Code và Cursor cũng tạo được âm thanh.</rest>",
    },
  },
  outro: {
    title: "Được xây dựng công khai.",
    body: "Đọc mã nguồn, báo lỗi, gửi pull request. Một ngôi sao giúp người tiếp theo tìm thấy dự án.",
    issues: "Issue",
  },
  timeline: {
    label:
      "Dòng thời gian studio của Mirli: bốn làn hiệu ứng âm thanh đã tạo (một lớp âm nền, tiếng bước chân, tiếng va cửa và thủy tinh, và hai riser được thiết kế) xếp theo thời gian khi đầu phát di chuyển qua.",
    window: "Studio: mọi âm thanh bạn tạo, được sắp xếp",
  },
  siteVideo: {
    fallback: "Tải video",
  },
};

export default download;

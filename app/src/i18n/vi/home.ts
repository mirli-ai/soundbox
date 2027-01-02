import type { Messages } from "../en";

const home: Messages["home"] = {
  seo: {
    title:
      "Mirli: lựa chọn thay thế ElevenLabs và Suno miễn phí, chạy cục bộ, cho hiệu ứng âm thanh, nhạc và giọng nói AI",
    description:
      "Lựa chọn thay thế ElevenLabs và Suno miễn phí, mã nguồn mở, chạy trên GPU của chính bạn: hiệu ứng âm thanh AI, nhạc có lời, chuyển văn bản thành giọng nói và nhân bản giọng nói. Không cần tài khoản, không tín dụng, chạy offline, kèm máy chủ MCP cho Claude Code và Cursor.",
  },
  hero: {
    title: "Tạo nhạc, hiệu ứng âm thanh và giọng nói bằng AI",
    lede: "Chạy mô hình mở ngay trong trình duyệt. Không cần tài khoản hay tín dụng.",
    tryWeb: "Thử trên trình duyệt",
    desktop: "Tải Mirli",
    stars: { other: "{count} sao trên GitHub" },
    platforms: "Windows, macOS, Linux",
  },
  makes: {
    /** Screen-reader heading for the section; the visible text is `line`. */
    title: "Hiệu ứng âm thanh, nhạc và giọng nói bằng AI",
    line: "Hiệu ứng âm thanh, nhạc và giọng nói bằng AI, làm ngay trên máy tính của bạn.",
    /** The first three link to their pages; the rest are plain facts. */
    chips: {
      sfx: "Hiệu ứng âm thanh",
      music: "Nhạc",
      voices: "Giọng nói",
      audiobooks: "Sách nói",
      gpu: "Chạy trên GPU của bạn",
      offline: "Dùng được ngoại tuyến",
      openSource: "Mã nguồn mở",
    },
  },
  studio: {
    eyebrow: "Studio",
    title: "Sắp xếp tất cả trên một dòng thời gian",
    body: "Đặt hiệu ứng âm thanh, nhạc và lời thoại lên dòng thời gian nhiều track, thêm hiệu ứng rồi trộn thành một file.",
    cta: "Xem studio",
  },
  agents: {
    eyebrow: "Cho agent",
    title: "Để coding agent của bạn tạo âm thanh",
    body: "Mirli chạy một máy chủ MCP, nên Claude Code, Cursor hay bất kỳ MCP client nào cũng có thể tạo âm thanh và đưa file thẳng vào dự án của bạn. Mở ứng dụng, rồi chạy:",
    connect: "Kết nối agent",
    reference: "Tài liệu API và MCP",
    skills: "Hoặc giao luôn cả việc. Mirli đi kèm ba kỹ năng agent cho Claude Code, nên chỉ một câu như \"thêm âm thanh cho game của tôi\" là bạn có danh sách âm thanh cần dùng, từng cái được tạo và gắn vào. Bạn chỉ cần xem lại kết quả. <watch>Xem Claude Code làm việc đó trong một game Godot</watch>.",
  },
  compare: {
    eyebrow: "So sánh",
    title: "Mirli hay dịch vụ đám mây",
    body: "Mô hình mở đổi sự đồng đều lấy quyền làm chủ.",
    hosted: "Dịch vụ đám mây (ElevenLabs, Suno và tương tự)",
    rows: {
      runsOn: ["Chạy trên", "GPU của họ", "Máy của bạn"],
      cost: ["Chi phí", "Gói thuê bao hoặc tín dụng", "Tiền điện của bạn"],
      models: ["Mô hình", "Đóng, được tinh chỉnh, ổn định", "Trọng số mở; chất lượng tùy mô hình"],
      rights: [
        "Quyền với sản phẩm",
        "Điều khoản dịch vụ của họ",
        "Giấy phép của mô hình đã tạo ra nó, hiển thị ngay từ đầu",
      ],
      offline: ["Offline", "Không", "Có, sau khi đã tải trọng số"],
      source: ["Mã nguồn", "Đóng", "MIT"],
    },
    note: "Mỗi dịch vụ đám mây một khác và điều khoản có thể thay đổi, nên đây chỉ là so sánh chung. Nếu bạn cần một giọng đã tinh chỉnh sẵn mà không phải cài đặt gì, dịch vụ đám mây sẽ hợp hơn.",
  },
  faq: {
    eyebrow: "FAQ",
    title: "Câu hỏi thường gặp",
    more: "Xem thêm trong <docs>tài liệu</docs> và trên <models>trang mô hình</models>.",
    items: {
      free: {
        question: "Có thật sự miễn phí không?",
        answer:
          "Ứng dụng dùng giấy phép MIT. Không có tài khoản và không có đồng hồ tính tín dụng. Trọng số mô hình là chuyện riêng: mỗi mô hình có giấy phép riêng, một số cấm sử dụng thương mại, và giấy phép luôn hiện ra trước khi bạn tải.",
      },
      gpu: {
        question: "Tôi có cần GPU không?",
        answer:
          "Vài GB VRAM là đủ cho các mô hình đã kiểm chứng, riêng MiniMax Music 3 cần khoảng 10 GB. Không có GPU rời thì vẫn chạy, nhưng chậm: một đoạn mất vài giây trên GPU sẽ mất vài phút trên CPU.",
      },
      offline: {
        question: "Có chạy offline được không?",
        answer:
          "Có, sau khi đã tải trọng số. Việc tạo âm thanh chạy trên máy của bạn và không có gì được tải lên. Yêu cầu duy nhất ứng dụng tự gửi là kiểm tra phiên bản mới mỗi ngày, chỉ gửi phiên bản và nền tảng, không gì khác. Bạn có thể tắt nó trong Settings.",
      },
      commercial: {
        question: "Tôi có được dùng sản phẩm tạo ra cho dự án thương mại không?",
        answer:
          "Điều đó do giấy phép của mô hình đã tạo ra âm thanh quyết định, không phải do ứng dụng. Trang Models hiện giấy phép của từng mô hình trước khi tải, và mô hình nào chưa xác định được giấy phép sẽ được coi là phi thương mại. Đây không phải tư vấn pháp lý: hãy đọc giấy phép trước khi phát hành.",
      },
      mac: {
        question: "Có chạy trên Mac không?",
        answer:
          "Có bộ cài cho Mac Apple silicon và Intel, cũng như cho Windows 10 và 11. Linux cũng có bộ cài, dạng AppImage hoặc .deb.",
      },
      models: {
        question: "Mirli chạy những mô hình nào?",
        answer:
          "Bốn mô hình đã được kiểm chứng đầy đủ và bật sẵn: Stable Audio 3.0 SFX, Stable Audio 3.0 Small Music, ACE-Step 1.5 Turbo và MiniMax Music 3. 63 mô hình khác có thể bật từ trang Models, và giấy phép của từng mô hình đều hiện ra trước khi bạn tải.",
      },
      renamed: {
        question: "Trước đây ứng dụng này tên là Soundbox phải không?",
        answer:
          "Đúng vậy. Mirli trước đây là Soundbox: vẫn ứng dụng đó, chỉ đổi tên. Bản cài, cài đặt và thư viện hiện có vẫn giữ nguyên, còn lệnh soundbox, các công cụ MCP soundbox.* và kho GitHub tạm thời vẫn giữ tên cũ.",
      },
    },
  },
  download: {
    eyebrow: "Tải về",
    title: "Tải Mirli",
    body: "Một bộ cài cho Windows hoặc macOS. Mô hình được tải ngay trong ứng dụng khi bạn chọn lần đầu. Các bản dựng chưa được ký số, nên lần mở đầu tiên sẽ yêu cầu bạn xác nhận.",
    agentLabel: "Hoặc để agent cài giúp bạn",
    agentPrompt: "Cài Mirli trên máy này và kiểm tra xem nó chạy được không, theo hướng dẫn tại",
    readme: "Đọc README",
    guide: "Hướng dẫn cài đặt",
  },
  cloud: {
    eyebrow: "Mirli Cloud · Sắp ra mắt",
    title: "Không có card đồ họa? Dùng Mirli Cloud",
    body: "Các mô hình được chạy giúp bạn. Tạo hiệu ứng âm thanh, nhạc và giọng nói ngay trên trình duyệt hoặc trong ứng dụng Mirli, dùng bao nhiêu trả bấy nhiêu. Đăng ký danh sách chờ, chúng tôi sẽ gửi email cho bạn đúng một lần, khi dịch vụ mở.",
    cta: "Đăng ký danh sách chờ",
  },
  footer: {
    licenceLead: "Mirli dùng giấy phép MIT. Trọng số mô hình thì không.",
    licence:
      "Mỗi mô hình có giấy phép riêng và một số cấm sử dụng thương mại. Mirli tải trọng số từ Hugging Face theo yêu cầu của bạn và không phân phối lại. Bạn được làm gì với âm thanh đã tạo là do giấy phép của mô hình tạo ra nó quy định.",
    label: "Chân trang",
    elsewhere: "Ở nơi khác",
    waitlist: "Danh sách chờ Mirli Cloud",
    models: "Mô hình và giấy phép",
    api: "API và MCP",
    press: "Bộ tài liệu báo chí",
    investors: "Nhà đầu tư",
    privacy: "Quyền riêng tư",
    install: "Cài đặt",
    guides: "Hướng dẫn",
    elevenlabs: "Thay thế ElevenLabs",
    suno: "Thay thế Suno",
    sfx: "Trình tạo hiệu ứng âm thanh",
    gameAudio: "Âm thanh cho game",
    games: "Âm thanh miễn phí cho game",
    voiceovers: "Giọng nói và nhân bản giọng",
    languages: "Ngôn ngữ",
  },
};

export default home;

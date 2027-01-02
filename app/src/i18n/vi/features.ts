/** Strings for the feature pages (site/src/features/). */
export default {
  shared: {
    next: "Sẽ có trong phiên bản tới",
    notYet: "Bản tải hiện tại chưa có tính năng này.",
    guide: "Đọc hướng dẫn",
    questions: "Câu hỏi",
    more: "Xem thêm",
    loading: "Đang tải",
    failed: "Không tải được âm thanh. Hãy thử lại.",
  },
  voiceDesign: {
    link: "Mô tả một giọng nói",
    seo: {
      title: "Thiết kế giọng nói AI: mô tả rồi nghe thử | Mirli",
      description:
        "Viết ra giọng bạn muốn nghe và nghe ba giọng phù hợp. Giữ lại giọng bạn thích rồi dùng ở mọi nơi trong Mirli. Miễn phí, mã nguồn mở, chạy trên máy của bạn.",
    },
    title: "Mô tả một giọng nói",
    lede: "Viết ra giọng bạn muốn nghe. Mirli đọc một câu bằng ba giọng khác nhau, và bạn giữ lại giọng mình thích.",
    demo: "Năm giọng chúng tôi đã yêu cầu",
    takes: "Một mô tả, ba bản đọc",
    take: "Bản {n}",
    note: "Đây là các bản đọc thật từ VoxCPM2. Với mỗi mô tả, chúng tôi chọn một trong ba bản và cân bằng âm lượng.",
    steps: {
      title: "Cách tạo",
      items: [
        "Trong Voice Lab, mở Describe rồi viết độ tuổi, cao độ, nhịp và tâm trạng bạn muốn.",
        "Nghe cả ba bản. Nếu không bản nào hợp, đổi một từ và thử lại.",
        "Đặt tên cho giọng bạn thích rồi lưu lại. Bạn có thể chọn nó ở bất cứ đâu Mirli hỏi giọng đọc.",
      ],
    },
    questions: [
      {
        question: "Những mô hình nào làm được?",
        answer:
          "Mô hình chúng tôi đã thử là VoxCPM2. Nó nói được 30 ngôn ngữ và tiếp tục đọc bằng giọng nó tạo ra. Qwen3 TTS VoiceDesign hỗ trợ 10 ngôn ngữ, còn các mô hình Irodori VoiceDesign dành cho tiếng Nhật.",
      },
      {
        question: "Tôi có thể dùng giọng này trong sản phẩm để bán không?",
        answer: "Với VoxCPM2 thì được. Giấy phép Apache 2.0 cho phép dùng thương mại. Các mô hình khác có điều khoản riêng, ghi trên trang của từng mô hình.",
      },
      {
        question: "Agent lập trình của tôi làm được không?",
        answer: "Được. Dùng công cụ mirli.design_voice qua MCP, hoặc POST /api/voices/design nếu bạn tự viết mã.",
      },
    ],
    links: { voices: "Nghe các giọng có sẵn" },
  },
  loops: {
    link: "Vòng lặp liền mạch",
    seo: {
      title: "Vòng lặp liền mạch cho hiệu ứng và âm nền | Mirli",
      description:
        "Tạo tiếng mưa, động cơ và không gian phòng lặp lại không ngắt quãng. So sánh vòng lặp với bản thường, rồi tự tạo miễn phí trên máy của bạn.",
    },
    title: "Vòng lặp không ngắt quãng",
    lede: "Tiếng mưa, động cơ, lửa cháy ở phòng bên. Bật Loop thì cuối âm thanh nối lại vào đầu, nên nó phát được bao lâu tùy bạn.",
    demo: {
      sound: "Âm thanh",
      setting: "Cài đặt lặp",
      on: "Bật Loop",
      off: "Tắt Loop",
    },
    sounds: {
      campfire: "Lửa trại",
      engine: "Buồng máy",
      rain: "Mưa",
      cave: "Hang động",
    },
    note: "Cùng một prompt, và cả hai đều phát lặp. Khi tắt Loop, bạn nghe thấy âm thanh nhỏ dần rồi bắt đầu lại.",
    steps: {
      title: "Cách tạo",
      items: [
        "Mở thẻ SFX và mô tả một âm thanh kéo dài, như gió hoặc máy móc.",
        "Đặt thời lượng từ 2 giây trở lên, rồi bấm Loop.",
        "Tạo âm thanh, rồi bấm Repeat this sound trong trình phát để nghe nó lặp.",
      ],
    },
    questions: [
      {
        question: "Nó có lặp trong game engine của tôi không?",
        answer:
          "Tệp WAV mang sẵn điểm lặp, và engine nào đọc được sẽ tự lặp khi nhập. Trong Godot 4, hãy để Loop Mode ở Detect From WAV khi nhập.",
      },
      {
        question: "Vì sao vòng lặp không dài đúng như tôi yêu cầu?",
        answer: "Mirli tìm chỗ phần cuối khớp với phần đầu nhất, nên kết quả có thể ngắn hoặc dài hơn một chút. Ở đây chúng tôi yêu cầu 8 giây mưa và nhận được 7.",
      },
      {
        question: "Tôi có thể lặp một âm thanh đã có không?",
        answer: "Được. Kéo trên dạng sóng rồi bấm Set loop để đánh dấu đoạn sẽ lặp. Thao tác này chỉ đánh dấu, không làm mượt chỗ nối.",
      },
    ],
    links: { sfx: "Xem hiệu ứng âm thanh", library: "Thư viện âm thanh miễn phí" },
  },
};

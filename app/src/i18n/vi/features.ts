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
  mastering: {
    link: "Master một bài hát",
    seo: {
      title: "Master nhạc miễn phí ngay trên máy của bạn | Mirli",
      description:
        "Nghe một bài hát với ba bản master, ấm, cân bằng và sáng, cùng một độ lớn. Rồi master bản mix của bạn ngay trên máy, không phải tải gì lên.",
    },
    title: "Master một bài hát",
    lede: "Chọn chất âm và độ lớn. Mirli tạo một bản đã master và giữ nguyên bản mix của bạn.",
    demo: {
      song: "Bài hát ánh đèn hiên nhà",
      version: "Phiên bản",
    },
    versions: {
      original: { name: "Bản mix của bạn", does: "Bài hát đúng như lúc được tạo ra." },
      warm: { name: "Warm", does: "Âm trầm đầy hơn, âm cao mềm hơn, nén chắc hơn." },
      balanced: { name: "Balanced", does: "Nén nhẹ và rộng hơn một chút. Gần với bản mix." },
      bright: { name: "Bright", does: "Nhiều âm cao hơn, không gian rộng hơn, âm trầm gọn hơn một chút." },
    },
    note: "Ở đây cả bốn bản phát cùng độ lớn, để bạn so sánh chất âm chứ không phải âm lượng. Chúng tôi làm bài hát này trong Mirli bằng ACE-Step 1.5.",
    steps: {
      title: "Cách làm",
      items: [
        "Mở menu của một âm thanh và chọn Master.",
        "Chọn Warm, Balanced hoặc Bright, rồi chọn độ lớn: thấp, vừa hoặc cao.",
        "Chuyển qua lại giữa bản gốc và bản master khi đang phát. Studio có cùng các lựa chọn này trong Export.",
      ],
    },
    questions: [
      {
        question: "Nên để lớn bao nhiêu?",
        answer:
          "Mức vừa nhắm tới -14 LUFS, mức thấp -16 và mức cao -11. Dù chọn mức nào, true peak vẫn không vượt quá -1 dBTP.",
      },
      {
        question: "Đây có phải là AI không?",
        answer: "Không. Đó là bộ cân bằng tần số, bộ nén, chỉnh độ rộng stereo và bộ giới hạn, đã được chỉnh sẵn. Mọi thứ chạy trên máy của bạn và không có gì được tải lên.",
      },
      {
        question: "Nó có cứu được bản mix tệ không?",
        answer: "Không. Nếu giọng hát quá nhỏ, hãy sửa bản mix trước. Với bài hát đã hoàn thiện, bạn có thể tách thành các stem rồi cân bằng lại.",
      },
    ],
    links: { stems: "Mix các stem của bài hát", music: "Nghe nhạc làm bằng Mirli" },
  },
  stems: {
    link: "Mix các stem của bài hát",
    seo: {
      title: "Bộ trộn stem: tăng hoặc giảm giọng hát | Mirli",
      description:
        "Tách bài hát thành các stem, rồi chỉnh âm lượng từng stem, tắt tiếng hoặc nghe riêng. Thử bộ trộn ngay trên trang này. Miễn phí, chạy trên máy của bạn.",
    },
    title: "Mix các stem của bài hát",
    lede: "Tách bài hát, rồi giảm giọng hát, tắt tiếng hoặc chỉ nghe giọng hát. Lưu bản mix khi bạn thấy ưng.",
    demo: {
      song: "Bài hát ánh đèn hiên nhà",
      vocals: "Giọng hát",
      instrumental: "Nhạc nền",
      volume: "Âm lượng: {stem}",
      mute: "Tắt tiếng",
      solo: "Solo",
    },
    note: "Chúng tôi làm bài hát này trong Mirli bằng ACE-Step 1.5 và tách bằng Mel-Band RoFormer.",
    steps: {
      title: "Cách làm",
      items: [
        "Mở một bản nhạc và bấm Split into stems.",
        "Trong Stems, bấm phát rồi chỉnh âm lượng, tắt tiếng và solo cho từng stem.",
        "Bấm Save this mix để có một âm thanh mới, hoặc Download stems để tải zip chứa mọi phần.",
      ],
    },
    questions: [
      {
        question: "Phiên bản hiện tại làm được gì?",
        answer: "Nó tách bài hát và phát các stem cùng nhau, mỗi stem có nút tắt tiếng. Điểm mới là âm lượng, solo, lưu bản mix và tải zip.",
      },
      {
        question: "Tôi sẽ có bao nhiêu stem?",
        answer:
          "Tùy mô hình. Mel-Band RoFormer tách giọng hát khỏi mọi thứ còn lại. HTDemucs cho giọng hát, trống, bass và phần còn lại, nhưng trọng số của nó chỉ dùng cho nghiên cứu.",
      },
      {
        question: "Tôi có thể dùng bài hát bất kỳ không?",
        answer: "Hãy dùng bài của bạn, hoặc bài bạn được phép chỉnh sửa. Tách một bài hát không cho bạn quyền gì đối với nó.",
      },
    ],
    links: { splitter: "Tách kênh giữa và hai bên miễn phí trên trình duyệt", mastering: "Master một bài hát" },
  },
  gameExport: {
    link: "Xuất cho game engine",
    seo: {
      title: "Xuất âm thanh cho Godot, Unity và Unreal | Mirli",
      description:
        "Nghe bốn âm thanh game, xem Mirli xuất chúng cho Godot, Unity, Unreal, web và di động ra sao, rồi tải tệp về thử trong dự án của bạn.",
    },
    title: "Âm thanh sẵn sàng cho engine của bạn",
    lede: "Chọn engine và Mirli xuất âm thanh ở định dạng engine đó nhập tốt, với tên tệp phù hợp. Tải một gói về và thử trong dự án của bạn.",
    demo: {
      preset: "Thiết lập xuất",
      web: "Web",
      mobile: "Di động",
      mono: "mono",
      stereo: "số kênh như bản gốc",
      ffmpeg: "cần ffmpeg",
      download: "Tải tệp cho {preset}",
    },
    note: "Mỗi tệp zip đúng y như Mirli đã xuất, kèm manifest.json liệt kê mọi tệp. Chúng tôi tạo các âm thanh này bằng Stable Audio 3.",
    steps: {
      title: "Cách làm",
      items: [
        "Trong thư viện, lọc danh sách còn lại những âm thanh bạn muốn rồi bấm Export.",
        "Chọn một thiết lập và đổi bất cứ thứ gì bạn muốn.",
        "Bấm Export. Các tệp nằm chung trong một thư mục mới.",
      ],
    },
    questions: [
      {
        question: "Các thông số này lấy từ đâu?",
        answer:
          "Phần lớn từ tài liệu của chính các engine. Tài liệu Godot gợi ý dùng WAV cho hiệu ứng ngắn và nói đa số có thể để mono, còn tài liệu Unreal khuyên dùng tệp 16-bit.",
      },
      {
        question: "Tôi có thể đổi thiết lập không?",
        answer: "Được. Đổi các thông số trong cửa sổ xuất rồi lưu thành thiết lập của riêng bạn.",
      },
      {
        question: "Còn âm nhạc thì sao?",
        answer: "Có một thiết lập Godot thứ hai dành cho nhạc. Nó ghi OGG Vorbis và giữ nguyên stereo cho bản nhạc stereo.",
      },
      {
        question: "Tôi có phải cài thêm gì không?",
        answer: "Chỉ khi cần tệp MP3 và OGG, tức là các thiết lập Web, Di động và nhạc cho Godot. Mirli dùng ffmpeg để ghi các tệp đó và không kèm sẵn. WAV dùng được ngay.",
      },
      {
        question: "Vòng lặp của tôi có còn lặp không?",
        answer: "Tệp đã xuất không giữ điểm lặp. Nếu cần vòng lặp, hãy tải tệp WAV của âm thanh từ thư viện.",
      },
    ],
    links: { loops: "Tạo vòng lặp liền mạch", games: "Mirli cho người làm game" },
  },
};

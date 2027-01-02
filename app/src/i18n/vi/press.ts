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
    title: "Bộ tài liệu báo chí | Mirli",
    description:
      "Các đoạn mô tả để trích dẫn, bảng thông tin, phim, ảnh chụp màn hình và logo, dành cho ai viết về Mirli, ứng dụng miễn phí tạo giọng nói, nhạc và hiệu ứng âm thanh ngay trên máy tính của bạn.",
    imageAlt: "Bộ tài liệu báo chí Mirli",
  },
  hero: {
    eyebrow: "Bộ tài liệu báo chí",
    title: "Mirli, cho ai viết bài hoặc quay video về nó",
    lede: "Mọi thứ trên trang này đều được dùng miễn phí khi đưa tin về Mirli, và rất cảm ơn nếu bạn ghi nguồn. Các con số lấy từ README, danh mục mô hình và các lượt chạy đo trên một máy, và mỗi file bên dưới đều tải trực tiếp được.",
    films: "Phim",
    facts: "Bảng thông tin",
    contact: "Liên hệ",
  },
  describe: {
    title: "Trong một câu",
    body: "Hãy trích nguyên văn bất kỳ đoạn nào dưới đây. Mirli là một từ, viết hoa chữ M.",
    copy: "Chép",
    line: {
      label: "Một câu",
      copyLabel: "Chép đoạn một câu",
      text: "Mirli là một studio miễn phí, mã nguồn mở, tạo giọng nói, nhạc và hiệu ứng âm thanh ngay trên máy tính của bạn từ các mô hình AI mở, không cần tài khoản và không tải lên bất cứ thứ gì.",
    },
    short: {
      label: "Đoạn ngắn",
      copyLabel: "Chép đoạn ngắn",
      text: "Mirli là ứng dụng miễn phí, giấy phép MIT, cho Windows, macOS và Linux, tạo giọng nói, giọng nhân bản, bài hát có giọng ca, nhạc không lời và hiệu ứng âm thanh ngay trên máy tính của bạn. Nó chạy các mô hình trọng số mở hoàn toàn offline qua một runtime native, nên không cần Python và không cần tài khoản. Một lựa chọn chạy tại máy thay cho ElevenLabs và Suno.",
    },
    paragraph: {
      label: "Đoạn dài",
      copyLabel: "Chép đoạn dài",
      /** `{tools}` is the MCP tool count. */
      text: "Mirli là ứng dụng miễn phí, mã nguồn mở, cho Windows, macOS và Linux, tạo giọng nói, nhạc và hiệu ứng âm thanh ngay trên máy tính của bạn. Về giọng nói, nó có 45 mô hình chuyển văn bản thành giọng nói, tám giọng khởi đầu dùng được ngay, và nhân bản giọng từ tối đa năm đoạn ghi âm ngắn, với chế độ streaming cho ra âm thanh đầu tiên sau khoảng 0.2 giây trên RTX 5080. Về nhạc, nó viết nhạc không lời từ một prompt phong cách hoặc cả bài hát hát theo lời bạn đưa, và có thể kéo dài một bản nhạc, cover theo phong cách mới, vẽ lại một đoạn hoặc tách thành các stem. Studio nhiều track xếp giọng nói, nhạc và hiệu ứng trên cùng một dòng thời gian, còn trình soạn sách nói đưa bản thảo thành các file đạt chuẩn ACX với một giọng riêng cho từng nhân vật. Mọi mô hình đều chạy qua audio.cpp, một runtime C++, nên không phải cài Python, và không có gì rời khỏi máy. Máy chủ MCP với {tools} công cụ cho phép Claude Code, Cursor và các agent khác tạo âm thanh thẳng vào dự án. Mirli dùng giấy phép MIT; mỗi mô hình hiện giấy phép riêng trước khi tải.",
    },
    about: {
      label: "Về Mirli, để đặt cuối bài viết",
      copyLabel: "Chép đoạn Về Mirli",
      text: "Mirli là studio âm thanh AI miễn phí, mã nguồn mở, do Anthony Saviano sáng lập. Nó tạo giọng nói, nhạc và hiệu ứng âm thanh bằng các mô hình mở ngay trên máy tính của người dùng và dùng giấy phép MIT. Mirli trước đây có tên là Soundbox. mirli.app · github.com/mirli-ai/soundbox",
    },
  },
  films: {
    title: "Phim",
    body: "Năm phim ngắn, mỗi phim một ý. Dùng nguyên bản hoặc cắt ngắn khi đưa tin về Mirli, và rất cảm ơn nếu bạn ghi nguồn. Mỗi phim là MP4 H.264 dưới 10 MB, X nhận nguyên như vậy.",
    vertical: "Dọc",
    poster: "Ảnh bìa",
    /** The films, by id: the title and what each one is good for. */
    items: {
      tour: {
        title: "Làm quen với Mirli",
        goodFor:
          "Dạo một vòng ứng dụng, từng màn hình một: giọng nói, nhạc, hiệu ứng âm thanh, dòng thời gian, sách nói và agent. Atlas dẫn chuyện.",
      },
      voices: {
        title: "Gặp dàn giọng",
        goodFor:
          "Tám giọng khởi đầu tự giới thiệu, mỗi giọng một câu. Marisol nói tiếng Tây Ban Nha.",
      },
      music: {
        title: "Viết một bài hát",
        goodFor:
          "\"Sunday Coat\" từ trang nhạc của chúng tôi, mở trong studio: stem, hiệu ứng, piano roll và bản mix cuối.",
      },
      claude: {
        title: "Cứ nhờ Claude",
        goodFor:
          "Một cuộc trò chuyện với Claude cài plugin Mirli rồi dựng cảnh Scrooge trong A Christmas Carol: giọng đọc trước, âm thanh xung quanh sau.",
      },
      audiobooks: {
        title: "Từ bản thảo đến sách nói",
        goodFor:
          "A Christmas Carol trong trình biên tập sách, do người dẫn chuyện, Scrooge và Fred đọc.",
      },
      voicesVertical: {
        title: "Gặp dàn giọng (dọc)",
        goodFor:
          "Lời chào nhanh từ cả tám giọng, dựng cho Shorts, Reels và TikTok.",
      },
      musicVertical: {
        title: "Viết một bài hát (dọc)",
        goodFor:
          "Điệp khúc \"Sunday Coat\" được tách rời rồi ghép lại trong 18 giây.",
      },
    },
  },
  /**
   * The Voice and Music sections. In `points`, `<b>` sets a point's opening
   * words in bold. `film` and `shots` name what to use from this page.
   */
  voice: {
    title: "Giọng nói",
    lead: "Gõ một câu và Mirli đọc nó lên, bằng một trong tám giọng khởi đầu, một trong hơn 50 giọng có sẵn trong các mô hình, hoặc một giọng bạn nhân bản từ bản ghi âm của chính mình. Mọi thứ chạy trên máy của bạn, nên không tính tiền theo ký tự và không phải tải gì lên.",
    points: [
      "<b>Dàn giọng khởi đầu.</b> Tám giọng có sẵn trong Voice Lab ngay từ lần mở đầu tiên: Juno (nhân viên hỗ trợ), Atlas (người dẫn chuyện), Sol (người hướng dẫn ngủ và tập trung), Pip (người kể chuyện trước giờ ngủ), Marisol (lễ tân, nói tiếng Tây Ban Nha), Wren (nhân vật game), Otis (người dẫn chương trình radio) và Dex (coding agent). Chúng chạy trên Kokoro (Apache 2.0) và Chatterbox (MIT). Wren và Otis được nhân bản từ các giọng CC0, nên không sao chép giọng thật của ai.",
      "<b>45 mô hình giọng nói.</b> Trong đó có Kokoro, Chatterbox, IndexTTS 2, Fish Audio S2 Pro, VibeVoice, Higgs Audio v3, Qwen3-TTS và CosyVoice 3.",
      "<b>Nhân bản.</b> Một đến năm đoạn của cùng một người nói, ghi âm hoặc tải lên, lưu trong Voice Lab và dùng lại được ở mọi nơi trong ứng dụng.",
      "<b>Cách đọc.</b> Với các mô hình có hỗ trợ, bạn chỉnh được cách một câu được đọc: mức exaggeration của Chatterbox, lời chỉ dẫn viết bằng chữ của Qwen3-TTS như “thì thầm, căng thẳng”, cảm xúc của IndexTTS 2. Cho cả kịch bản hoặc cho từng câu.",
      "<b>So sánh giọng.</b> Đọc cùng một câu bằng hai đến bốn giọng đặt cạnh nhau.",
      "<b>Kịch bản và cảnh.</b> Dán kịch bản vào studio, chọn giọng cho từng câu, rồi lót nhạc và hiệu ứng bên dưới.",
      "<b>Giọng nói streaming.</b> Âm thanh đầu tiên sau khoảng 0.2 giây trên RTX 5080 với VoxCPM2, dưới dạng server-sent events hoặc PCM thô, cho thoại trong game và agent trực tiếp.",
      "<b>Chuyển đổi giọng.</b> Giữ nguyên cách thể hiện của một bản ghi âm và đổi người nói thành một trong các giọng bạn đã nhân bản (RVC, Seed-VC và các mô hình khác).",
      "<b>Sự đồng ý.</b> Trang nhân bản nhắc bạn rằng nhân bản giọng người khác cần họ cho phép, và giấy phép của từng mô hình quyết định bạn có được bán sản phẩm hay không.",
    ],
    film: "Phim: Gặp dàn giọng",
    shots: "Ảnh chụp màn hình: Voice Lab, Nhân bản giọng",
  },
  music: {
    title: "Nhạc",
    lead: "Mô tả một phong cách để có bản nhạc không lời, hoặc thêm lời để có cả một bài hát hát đúng lời đó. Rồi làm tiếp với nó: kéo dài ra, cover sang thể loại khác, làm lại một đoạn, hoặc tách thành các stem.",
    points: [
      "<b>Nhạc không lời và vòng lặp</b> từ một prompt phong cách, có chip chọn nhạc cụ và ô nhập nhịp độ, tông, tạo tối đa bốn phiên bản cùng lúc.",
      "<b>Bài hát có giọng ca</b> từ lời bài hát gắn thẻ [verse] và [chorus], trên ACE-Step hoặc MiniMax Music 3. Trợ lý prompt có thể viết nháp lời từ phong cách.",
      "<b>Extend</b> kéo dài một bản nhạc tới năm phút, và bạn định hướng phần tiếp theo.",
      "<b>Cover</b> làm lại một bản nhạc theo phong cách mới, với thanh trượt chỉnh mức độ bám sát bản gốc.",
      "<b>Repaint</b> vẽ lại một đoạn và giữ nguyên phần còn lại.",
      "<b>Stem.</b> Tách bất kỳ bản nhạc nào thành giọng hát, trống, bass và phần còn lại (HTDemucs, RoFormer), đưa thẳng vào các làn của studio.",
      "<b>MIDI thành nhạc cụ.</b> Chơi hoặc vẽ nốt, mô tả nhạc cụ (“violin độc tấu, vibrato ấm”), và mô hình chơi giai điệu của bạn. Có sẵn nhạc cụ lấy mẫu miễn phí từ VSCO 2 Community Edition (CC0).",
      "<b>Mô hình.</b> ACE-Step 1.5 (Turbo, Base, XL; giấy phép MIT), Stable Audio 3.0 Small và Medium, MiniMax Music 3, HeartMuLa.",
      "<b>Nghe thử trước.</b> 61 bản nhạc mẫu trên mirli.app/music, mỗi bản kèm prompt đã tạo ra nó.",
    ],
    film: "Phim: Viết một bài hát",
    shots: "Ảnh chụp màn hình: Nhạc",
  },
  sfx: {
    title: "Hiệu ứng âm thanh và thư viện âm thanh",
    /** `{sounds}` and `{groups}` are the library's counts. */
    body: "Mô tả chất liệu, hành động và không gian, rồi nhận về foley, âm thanh game, âm thanh giao diện và các vòng lặp âm nền liền mạch dưới dạng file WAV. Mỗi bản đều giữ prompt, mô hình và seed đã tạo ra nó, và bản nào ra im lặng hoặc bị vỡ tiếng sẽ tự động được tạo lại. Ai cần âm thanh làm sẵn thì mirli.app/sfx/library có {sounds} âm thanh miễn phí chia thành {groups} nhóm theo Mirli Sound Licence, dùng thương mại miễn phí và không cần ghi nguồn.",
  },
  studio: {
    title: "Studio và sách nói",
    body: "Studio là một dòng thời gian nhiều track với dàn hiệu ứng, MIDI và piano roll, mixdown và xuất file. Trình soạn sách nói nhận EPUB, PDF, file Word, trang web hoặc một trong 42 tác phẩm kinh điển thuộc phạm vi công cộng đi kèm, gán cho mỗi nhân vật một giọng, sửa cách phát âm, thêm nhạc và âm nền tự nhỏ lại khi có lời dẫn, master từng chương theo các chỉ số của ACX và xuất MP3, M4B có chương, FLAC hoặc WAV. Sách phát ngay trong ứng dụng kèm chữ chạy theo lời đọc, và có thể xuất thành một trình phát web độc lập hoặc một feed podcast.",
  },
  agents: {
    title: "Cho agent và lập trình viên",
    /** `{tools}` is the MCP tool count. */
    body: "Mirli chạy một máy chủ MCP cục bộ với {tools} công cụ, nên Claude Code, Cursor hay bất kỳ MCP client nào cũng có thể tạo một âm thanh, lồng tiếng một câu, dựng một story hoặc một cuốn sách nói, và lưu file vào dự án. Đi kèm là ba kỹ năng agent, gồm cả một lượt làm âm thanh trọn vẹn cho game. Một HTTP API cục bộ cùng các route /v1/audio/speech và /v1/audio/transcriptions tương thích OpenAI giúp các công cụ sẵn có dùng Mirli mà không phải sửa gì.",
  },
  audiences: {
    title: "Dành cho ai",
    body: "Năm góc nhìn, mỗi góc kèm phim và ảnh chụp màn hình hợp với một bài viết cho nhóm độc giả đó.",
    caution:
      "Hãy xem huy hiệu giấy phép trước khi bán bất cứ thứ gì tạo bằng một mô hình. Các mô hình Stable Audio 3.0 dùng giấy phép Stability AI Community, cho phép dùng thương mại khi doanh thu dưới 1 triệu USD, và một số mô hình giọng nói là phi thương mại.",
    /** The cards, by id. `{total}` is the model count and `{tools}` the MCP tool count. */
    items: {
      games: {
        title: "Nhà phát triển game",
        body: "Tạo mọi âm thanh một game cần ngay trên máy của bạn: tiếng bước chân, tiếng cửa, tiếng nhặt đồ, tiếng bấm giao diện, âm nền lặp, nhạc menu, và lời thoại nhân vật bằng một giọng như Wren. Giọng nói phát ra sau khoảng 0.2 giây cho hội thoại trực tiếp, và một agent có kỹ năng làm âm thanh cho game có thể tạo cả bộ âm thanh rồi đưa vào dự án game, như ví dụ Godot trên blog của Mirli.",
        film: "Phim: Cứ nhờ Claude",
        shots: "Ảnh chụp màn hình: Agent, Hiệu ứng âm thanh",
      },
      video: {
        title: "YouTuber và người làm video",
        body: "Lời thuyết minh, đoạn mở đầu, nhạc nền và hiệu ứng âm thanh cho video, không có tín dụng nào để hết và không phải tải gì lên. Thuyết minh bằng một giọng khởi đầu như Atlas hay Otis, hoặc nhân bản giọng của chính bạn một lần rồi dùng cho mọi video. Mỗi mô hình đều hiện huy hiệu giấy phép, nên trước khi đăng bạn biết nó có cho dùng thương mại hay không.",
        film: "Phim: Làm quen với Mirli",
        shots: "Ảnh chụp màn hình: Studio",
      },
      audiobooks: {
        title: "Người làm sách nói và podcast",
        body: "Biến một bản thảo thành cuốn sách nói hoàn chỉnh: một người dẫn chuyện và một giọng cho từng nhân vật, cách phát âm chỉ cần sửa một lần, nhạc và room tone dưới mỗi chương, và bước kiểm tra ACX trước khi xuất ra M4B hoặc MP3. Podcast và kịch truyền thanh dùng cùng studio đó, thêm phần xuất feed podcast.",
        film: "Phim: Từ bản thảo đến sách nói",
        shots: "Ảnh chụp màn hình: Phân vai sách nói, Kiểm tra ACX, Listen",
      },
      musicians: {
        title: "Nhạc sĩ và người viết bài hát",
        body: "Phác một bài hát từ lời viết sẵn, thử nó ở ba thể loại, kéo dài phiên bản bạn thích, rồi tách thành stem để làm lại trong studio. Chơi một giai điệu trên bàn phím MIDI và để mô hình trình diễn nó bằng bộ dây hoặc bộ đồng.",
        film: "Phim: Viết một bài hát",
        shots: "Ảnh chụp màn hình: Nhạc",
      },
      developers: {
        title: "Lập trình viên AI chạy tại máy và agent",
        body: "{total} mô hình mở sau một ứng dụng và một API, tất cả chạy qua một runtime C++ native, không cần Python. Một máy chủ MCP với {tools} công cụ, các route giọng nói tương thích OpenAI, Docker cho máy không màn hình, và một bản hướng dẫn cài đặt mà agent tự làm theo được.",
        film: "Phim: Cứ nhờ Claude",
        shots: "Ảnh chụp màn hình: Mô hình, Agent",
      },
    },
  },
  facts: {
    title: "Bảng thông tin",
    /** The fact sheet's rows, by id: the term and what it says. */
    items: {
      price: { term: "Giá", detail: "Miễn phí. Không thuê bao, không tín dụng, không tài khoản." },
      licence: {
        term: "Giấy phép",
        detail:
          "Mirli dùng MIT. Trọng số của mỗi mô hình có giấy phép riêng, hiện ra trước khi tải, và giấy phép đó quyết định bạn được làm gì với sản phẩm.",
      },
      makes: {
        term: "Tạo được",
        detail:
          "Giọng nói và giọng nhân bản, bài hát có giọng ca, nhạc không lời, hiệu ứng âm thanh và vòng lặp âm nền, chuyển đổi giọng, tách stem, bản mix nhiều track và sách nói.",
      },
      models: {
        term: "Mô hình",
        /** `{total}`, `{verified}` and `{optIn}` are the catalog's counts. */
        detail:
          "{total} mô hình trong danh mục. {verified} mô hình đã kiểm chứng đầy đủ và bật sẵn (Stable Audio 3.0 SFX, Stable Audio 3.0 Small Music, ACE-Step 1.5 Turbo, MiniMax Music 3); thêm {optIn} mô hình khác có thể bật lên, trong đó 45 mô hình chuyển văn bản thành giọng nói.",
      },
      voices: {
        term: "Giọng",
        detail:
          "8 giọng khởi đầu có sẵn trong Voice Lab, hơn 50 giọng có sẵn trong các mô hình, và nhân bản từ 1 đến 5 đoạn ghi âm.",
      },
      runsOn: {
        term: "Chạy trên",
        detail:
          "Máy tính của chính bạn, offline sau khi đã tải mô hình. GPU NVIDIA dùng CUDA và Apple silicon dùng Metal. Không có GPU được hỗ trợ thì chạy trên CPU, khi đó mỗi đoạn mất vài phút thay vì vài giây.",
      },
      runtime: {
        term: "Runtime",
        /** `<link>` goes to the audio.cpp repository. */
        detail: "<link>audio.cpp</link>, một runtime C++ native. Không phải cài Python hay CUDA toolkit.",
      },
      install: {
        term: "Cài đặt",
        detail:
          "Windows 10 và 11 (x64), macOS (Apple silicon và Intel, đã ký số và được Apple công chứng), Linux x64 dạng AppImage hoặc .deb, và Docker cho máy chủ không màn hình.",
      },
      agents: {
        term: "Cho agent",
        detail:
          "Một máy chủ MCP với {tools} công cụ, ba kỹ năng agent (gồm cả một lượt làm âm thanh trọn vẹn cho game), một HTTP API cục bộ, cùng các route giọng nói và chép lời tương thích OpenAI.",
      },
      data: {
        term: "Dữ liệu",
        detail:
          "Âm thanh được lưu thành file WAV trong ~/.mirli, và thư viện là một file SQLite bên cạnh. Không có gì được gửi đi đâu.",
      },
      formerly: {
        term: "Tên cũ",
        detail: "Soundbox. Kho GitHub là github.com/mirli-ai/soundbox.",
      },
      founder: { term: "Người sáng lập", detail: "Anthony Saviano" },
    },
  },
  timings: {
    title: "Một lượt tạo mất bao lâu",
    body: "Đo trên RTX 5080 (16 GB) với audio.cpp 0.9.2. “Nóng” nghĩa là mô hình đã được nạp sẵn. GPU yếu hơn sẽ chậm hơn, và chỉ dùng CPU thì cùng đoạn đó mất vài phút.",
    request: "Yêu cầu",
    model: "Mô hình",
    time: "Thời gian",
    /** The table's rows, by id: what was asked for and how long it took. */
    rows: {
      sfx: { what: "Hiệu ứng âm thanh 5 s", time: "1.3 s khi nóng, 11.8 s khi nguội" },
      instrumental: { what: "Nhạc không lời 10 s", time: "8.0 s" },
      song: { what: "Bài hát có lời 15 s", time: "15 s khi nóng, 151 s lần nạp đầu" },
      orchestral: { what: "Bản giao hưởng 15 s", time: "42 s" },
      speech: { what: "Âm thanh đầu tiên của một câu phát streaming", time: "khoảng 0.2 s" },
    },
  },
  stills: {
    title: "Ảnh chụp màn hình và GIF",
    body: "Chụp từ ứng dụng đang chạy. Bấm vào ảnh để xem file kích thước đầy đủ.",
    gifs: "GIF",
    /** The screenshots and GIFs, by id: alt text and caption. */
    items: {
      dashboard: {
        alt: "Trang chủ của Mirli ở giao diện tối: các lối tắt tới studio, nhạc và hiệu ứng âm thanh phía trên những âm thanh mới nhất",
        caption: "Trang chủ, với các lối tắt tới studio, nhạc và hiệu ứng âm thanh.",
      },
      dashboardLight: {
        alt: "Trang chủ của Mirli ở giao diện sáng: các lối tắt tới studio, nhạc và hiệu ứng âm thanh phía trên những âm thanh mới nhất",
        caption: "Trang chủ ở giao diện sáng.",
      },
      voiceLab: {
        alt: "Voice Lab: các giọng đã lưu dạng thẻ, nhân bản từ một đoạn âm thanh hoặc có sẵn trong mô hình, phía trên một ô để so sánh nhiều giọng với cùng một câu",
        caption: "Voice Lab, nơi lưu các giọng khởi đầu, giọng có sẵn và giọng nhân bản.",
      },
      voiceClone: {
        alt: "Nhân bản giọng: vùng để tải lên hoặc ghi âm tối đa năm đoạn của cùng một người nói, đồng hồ đếm thời lượng đoạn ghi, và các ô nhập tên giọng, mô hình và ghi chú",
        caption: "Nhân bản một giọng từ tối đa năm đoạn của cùng một người nói.",
      },
      studio: {
        alt: "Studio của Mirli: một kịch bản phân vai cho ba giọng phía trên dòng thời gian, với lời dẫn, hội thoại, nhạc nền, âm nền và hiệu ứng âm thanh trên năm làn",
        caption: "Studio, với một kịch bản phân vai cho ba giọng phía trên dòng thời gian.",
      },
      music: {
        alt: "Trang Music: biểu mẫu yêu cầu với mô hình, giấy phép, công tắc lời bài hát, phong cách và nhịp độ bên cạnh bảy bản nhạc đã tạo, một bản đang trong trình phát",
        caption: "Trang nhạc nhận prompt phong cách hoặc lời bài hát.",
      },
      sfx: {
        alt: "Trang SFX: khung soạn prompt bên cạnh mười một hiệu ứng âm thanh kèm mô hình, thẻ và độ dài",
        caption: "Trang hiệu ứng âm thanh. Mỗi bản đều giữ prompt, mô hình và seed.",
      },
      audiobookCast: {
        alt: "Trình soạn sách nói: danh sách chương, các đoạn văn của chương được gắn nhãn ai đọc đoạn nào, tab Cast với giọng và mô hình cho người dẫn chuyện và từng nhân vật, cùng dòng thời gian của chương",
        caption: "Trình soạn sách nói, với một giọng cho người dẫn chuyện và từng nhân vật.",
      },
      audiobookAcx: {
        alt: "Hộp thoại xuất sách nói với preset ACX: RMS, đỉnh, nền nhiễu và room tone của từng chương, được đánh dấu đạt hoặc không đạt",
        caption: "Bước kiểm tra ACX trước khi xuất sách nói.",
      },
      listenPlayer: {
        alt: "Trình phát Listen ở chế độ toàn màn hình: nội dung sách với đoạn đang được đọc được tô sáng, phía trên các nút điều khiển phát",
        caption: "Listen, với chữ chạy theo lời đọc.",
      },
      agents: {
        alt: "Trang Agents: số lệnh gọi trong ngày, các lệnh kết nối để sao chép và các MCP client đã kết nối",
        caption: "Trang agent liệt kê từng MCP client đã kết nối và những gì nó đã gọi.",
      },
      models: {
        alt: "Trang Models: các gói Fast, Balanced, Quality và Max, mỗi gói nêu một mô hình cho hiệu ứng âm thanh, nhạc và giọng nói kèm dung lượng",
        caption: "Mỗi gói mô hình cài một mô hình cho hiệu ứng âm thanh, nhạc và giọng nói.",
      },
      threeModels: {
        alt: "Cùng một prompt và seed được tạo bởi Stable Audio 3.0 Small Music, MiniMax Music 3 và ACE-Step 1.5 Turbo, kèm thời gian tạo đo trên RTX 5080",
        caption: "Cùng một prompt trên ba mô hình nhạc, kèm thời gian tạo.",
      },
    },
  },
  brand: {
    title: "Biểu tượng, màu sắc và kiểu chữ",
    body: "Biểu tượng là chữ M vẽ bằng một nét bút liền, bắt đầu như một sóng âm, trên một ô bo góc. Hãy dùng ô nào hợp với nền của bạn, và vui lòng đừng đổi màu hay vẽ lại.",
    png: "PNG, 1024 px",
    /** The two versions of the mark, by id. */
    marks: {
      dusk: { label: "Ô Dusk", alt: "Biểu tượng Mirli, ô Dusk" },
      paper: { label: "Ô Paper", alt: "Biểu tượng Mirli, ô Paper" },
    },
    colours: "Màu sắc",
    /** What each brand colour is for, by id. The names themselves stay English. */
    colourUses: {
      dusk: "Nền của giao diện tối: một màu xám tối ấm, không bao giờ là đen tuyền.",
      paper: "Nền của giao diện sáng, và màu chữ trên nền Dusk.",
      ink: "Chữ trên nền Paper, biểu tượng và nút bấm.",
      chalk: "Nhãn và chữ phụ trên nền Dusk.",
      beak: "Nơi âm thanh đang diễn ra: đầu phát, một mô hình đang chạy. Một chấm hoặc một đường mảnh, không bao giờ dùng cho chữ.",
    },
    type: "Kiểu chữ",
    /** `<display>`, `<inter>` and `<courier>` set each font's name in that font. */
    typeBody:
      "<display>Big Shoulders Display</display>, một kiểu chữ poster dạng hẹp, chỉ dùng cho biểu tượng, logo chữ và tiêu đề trang; <inter>Inter</inter> cho giao diện và mọi thứ cần đọc lâu; và <courier>Courier Prime</courier> cho nhãn và dòng nhật ký dưới mỗi âm thanh. Cả ba đều miễn phí theo SIL Open Font License.",
  },
  links: {
    title: "Liên kết",
    items: {
      download: "Tải Mirli",
      source: "Mã nguồn trên GitHub",
      release: "Bản phát hành mới nhất trên GitHub",
      docs: "Tài liệu",
      voices: "Giọng nói",
      music: "Mẫu nhạc",
      sfx: "Mẫu hiệu ứng âm thanh",
      sfxLibrary: "Thư viện âm thanh miễn phí",
      studio: "Studio",
      audiobooks: "Sách nói",
      models: "Mô hình và giấy phép",
      mcp: "Máy chủ MCP",
    },
  },
  contact: {
    title: "Liên hệ",
    /** While a press address is set: `{email}` is it, `{investorEmail}` the investors' address. */
    email:
      "Anthony Saviano là người sáng lập Mirli. Để phỏng vấn, hỏi về bài đánh giá hoặc cần file ở định dạng khác, hãy gửi email tới <mail>{email}</mail>. Nhà đầu tư và đối tác có thể viết tới <invest>{investorEmail}</invest>.",
    /** While there is no press address yet. */
    issue:
      "Để phỏng vấn, hỏi về bài đánh giá hoặc cần file ở định dạng khác, hãy <issue>mở một issue trên GitHub</issue>.",
  },
};

export default press;

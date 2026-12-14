import type { Messages } from "../en";

const models: Messages["models"] = {
  seo: {
    title: "Mô hình âm thanh trọng số mở: thông số và giấy phép | Mirli",
    description:
      "{total} mô hình âm thanh trọng số mở cho hiệu ứng âm thanh, nhạc, giọng nói và tách stem, chạy cục bộ qua audio.cpp mà không cần Python. Kết quả tìm hiểu giấy phép của từng mô hình, kèm nguồn.",
  },
  title: "Mọi mô hình Mirli chạy được",
  lede: "Mirli không tự huấn luyện mô hình. Nó chạy {total} mô hình trọng số mở do người khác làm ra (hiệu ứng âm thanh, nhạc, giọng nói và tách stem) ngay trên máy của bạn qua audio.cpp. Trang này ghi lại những gì đọc được từ giấy phép của từng mô hình, kèm liên kết tới mọi nguồn đã tham khảo.",
  stats: {
    total: "mô hình trong danh mục",
    listed: "bật sẵn; số còn lại phải tự bật",
    nonCommercial: "phi thương mại: bạn không được bán sản phẩm chúng tạo ra",
    unconfirmed: "chưa xác nhận giấy phép",
  },
  install: "Cài Mirli",
  whatIs: "Mirli là gì",
  footer:
    "Hạng mục: {categories}. Mỗi mục đều dẫn tới kho mã và giấy phép gốc của mô hình. Hãy kiểm tra các nguồn gốc đó trước khi dựa vào phần tóm tắt ở đây.",
  categories: {
    sfx: {
      label: "Hiệu ứng âm thanh",
      blurb: "Tạo âm thanh từ văn bản cho foley, va chạm, âm nền: thứ Mirli được làm ra để làm.",
    },
    music: {
      label: "Âm nhạc",
      blurb:
        "Tạo nhạc từ văn bản, một số nhận lời bài hát, một số có thể kéo dài hoặc tạo lại một đoạn bạn đã có.",
    },
    voice: {
      label: "Giọng nói",
      blurb:
        "Chuyển văn bản thành giọng nói và chuyển đổi giọng. Giấy phép ở đây khắt khe nhất danh mục, và vấn đề về sự đồng ý cũng gay gắt nhất.",
    },
    utility: {
      label: "Tiện ích",
      blurb: "Không phải mô hình tạo âm thanh. Chúng nhận âm thanh bạn đã có và tách ra thành các stem.",
    },
  },
  status: {
    optIn: {
      label: "Tự bật",
      title: "Có trong danh mục nhưng bị ẩn cho đến khi bạn bật trong Settings.",
    },
    verified: {
      label: "Đã chạy",
      title:
        "Đã có người ở đây chạy mô hình này đầy đủ qua Mirli. Không phải cam kết về chất lượng hay giấy phép.",
    },
    untested: {
      label: "Chưa thử ở đây",
      title: "Đưa vào danh mục dựa trên model card và bộ nạp, nhưng chưa từng được chạy đầy đủ ở đây.",
    },
  },
  licence: {
    yes: { label: "Được phép sử dụng thương mại", short: "Thương mại OK" },
    conditional: { label: "Sử dụng thương mại: có điều kiện", short: "Có điều kiện" },
    no: { label: "Chỉ phi thương mại", short: "Phi thương mại" },
    unknown: { label: "Chưa xác nhận điều khoản", short: "Chưa xác nhận" },
  },
  engine: {
    title: "Mọi mô hình ở đây đều chạy qua audio.cpp",
    about:
      "<repo>audio.cpp</repo> là một engine suy luận C++ dựa trên ggml (bản tương đương cho âm thanh của llama.cpp), với các backend CUDA, HIP/ROCm, Metal, Vulkan và CPU. Nó dùng giấy phép Apache-2.0, là một dự án độc lập mà Mirli dựa vào.",
    noPython:
      "Hệ quả thực tế chính là lý do danh sách này trông như vậy: <strong>không có Python trong quá trình suy luận</strong>. Không phải ghim phiên bản torch cho từng mô hình, không virtualenv riêng cho từng mô hình, không phải tìm CUDA wheel khớp với driver. Một file thực thi native, một file GGUF đã lượng tử hóa cho mỗi mô hình, và thêm một mô hình chỉ là thêm một mục vào danh mục chứ không phải một cây phụ thuộc mới. Nhờ vậy mà một danh sách dài thế này vẫn duy trì được.",
    github: "audio.cpp trên GitHub",
    gguf: "Các bản chuyển đổi GGUF trên Hugging Face",
    howMirli: "Cách Mirli điều khiển nó",
  },
  licenceNote:
    "Thông tin giấy phép trên các trang này là tóm tắt từ tài liệu nguồn được liên kết, kiểm tra lần cuối vào {date}. Đây không phải tư vấn pháp lý, và Mirli không liên kết với tác giả của mô hình nào; trọng số được tải từ Hugging Face theo tài khoản và điều khoản của chính người dùng. Tên công ty và tên mô hình dùng để chỉ rõ công trình của ai, và thuộc về chủ sở hữu của chúng. Văn bản giấy phép được liên kết mới là bản có giá trị; việc sử dụng thương mại cần được đối chiếu với nó, theo từng mô hình, trước khi phát hành bất cứ thứ gì.",
  taglines: {
    "stable-audio-3-sfx":
      "Mô hình hiệu ứng âm thanh mặc định: stereo 44.1kHz, tám bước, khoảng 2.5 GB VRAM.",
    "stable-audio-3-small-music":
      "Cùng bộ nạp và mức tài nguyên như mô hình SFX, nhưng được tinh chỉnh cho âm nhạc.",
    "ace-step":
      "Tạo được giọng hát. Được chưng cất để lấy mẫu ít bước, và là mô hình duy nhất trong danh sách có thể kéo dài, cover và vẽ lại.",
    "minimax-music3":
      "Nhận lời bài hát, cần ~10 GB VRAM, và là mục duy nhất nạp một gói gồm năm thành phần.",
    "ace-step-base":
      "Mô hình gốc mà bản turbo được chưng cất từ đó. Chậm hơn, cần guidance cao hơn, trần chất lượng cao hơn.",
    "ace-step-xl-turbo": "Bản cỡ XL của ACE-Step 1.5, vẫn tám bước mỗi lượt tạo.",
    "stable-audio-3-medium":
      "Người anh em 2B của các mô hình Small: gấp đôi VRAM, cùng bộ nạp, cùng giấy phép.",
    heartmula: "Tạo nhạc, giấy phép Apache-2.0. Chưa được chạy ở đây.",
    "minimax-h3":
      "~36 GB VRAM, và giấy phép loại trừ đích danh Mỹ, EU, Anh và Hàn Quốc.",
    "htdemucs-sep": "Bốn stem: giọng hát, trống, bass, phần còn lại. Mã MIT, trọng số chỉ dùng cho nghiên cứu.",
    "bs-roformer-sep":
      "Mã tham chiếu MIT. Giấy phép của checkpoint không được khai báo ở đâu trong nguồn gốc.",
    "mel-band-roformer-sep":
      "Người anh em chuyên tách giọng hát. Tác giả gắn thẻ MIT, nhưng chỉ trong metadata của kho mã.",
    vibevoice: "Giấy phép MIT, đọc được tới mười phút.",
    kokoro: "54 giọng có sẵn, tải về 190 MB, Apache-2.0. Không nhân bản giọng.",
    chatterbox: "MIT thuần, không giới hạn doanh thu, không cần xin quyền truy cập.",
    "fish-audio": "Chỉ dùng cho nghiên cứu và phi thương mại. Dùng thương mại cần thỏa thuận bằng văn bản.",
    "index-tts2":
      "Kho Hugging Face không khai báo giấy phép. Hãy coi như thỏa thuận của bilibili được áp dụng.",
    "index-tts2-5": "Được dùng thương mại khi dưới 100 triệu người dùng hằng tháng hoặc doanh thu dưới 1 tỷ NDT.",
    "higgs-audio-tts":
      "Mặc định phi thương mại, có ngoại lệ cho phép nhà sáng tạo kiếm tiền nếu ghi công.",
    vevo2: "Mã MIT, trọng số CC-BY-NC-ND. Bạn chạy trọng số, nên đây là phi thương mại.",
    "neutts-2e":
      "Hai nguồn ghi hai giấy phép khác nhau. Trang này theo bản chặt hơn: giới hạn doanh thu 5 triệu USD.",
    "supertonic-3": "~800 MB VRAM, giấy phép Open RAIL-M kèm các hạn chế sử dụng.",
    dramabox: "~21 GB VRAM, giới hạn doanh thu 10 triệu USD, và không được dùng sản phẩm để huấn luyện.",
    omnivoice: "Mã Apache-2.0, trọng số CC-BY-NC. Phi thương mại.",
    "seed-vc": "Mục copyleft duy nhất ở đây: GPL-3.0 cho cả mã lẫn trọng số.",
    rvc: "MIT cho cả mã và trọng số. Các thành phần đi kèm chưa được kiểm tra riêng.",
    "miocodec-vc": "~700 MB VRAM. MIT. Ở nguồn gốc, nó là một codec.",
    "confucius4-tts": "Apache-2.0, 14 ngôn ngữ, nhân bản giọng, và không có điều khoản về sự đồng ý.",
    "inflect-micro-v2": "9.36M tham số, ~400 MB, một giọng tổng hợp cố định. Apache-2.0.",
    voxcpm2: "Apache-2.0 cho cả trọng số và mã, và model card nói rõ được dùng thương mại.",
    "moss-tts-local": "Nửa 4B trong cặp mô hình của OpenMOSS. Apache-2.0, ~8.6 GB VRAM.",
    "moss-tts-nano": "100M tham số, ~600 MB VRAM, cùng giấy phép Apache-2.0 như bản 4B.",
    miotts: "Apache-2.0 trên nền Apache-2.0, nên không thừa hưởng hạn chế nào.",
    "irodori-tts-500m-v3": "Bản Irodori gọn nhẹ: MIT, ~1.5 GB VRAM.",
    "irodori-tts-600m-v3-voicedesign":
      "Mô tả giọng bằng lời, không cần đoạn mẫu. MIT, và có watermark.",
    "irodori-tts-v4-small": "Bản Irodori mới nhất có ở đây. Model card của nó trỏ tới một bản mới hơn.",
    "dots-tts-soar": "Apache-2.0, không cần xin quyền truy cập, một trong ba biến thể dots.tts ở đây.",
    "dots-tts-mf": "Apache-2.0, với văn bản giấy phép được liên kết từ model card.",
    "dots-tts-edit": "Các bản anh em dùng Apache-2.0. Bản này khai báo 'other' và không nêu tên gì.",
    "qwen3-tts-0-6b-base": "Bản Qwen3 TTS nhỏ. Apache-2.0, không cần xin quyền truy cập, ~2.5 GB.",
    "qwen3-tts-1-7b-base": "Mô hình nền Qwen3 TTS lớn hơn. Apache-2.0, không cần xin quyền truy cập, ~3.3 GB.",
    "qwen3-tts-1-7b-customvoice":
      "Nhân bản giọng từ đoạn tham chiếu. Apache-2.0, không có điều khoản về sự đồng ý.",
    "qwen3-tts-1-7b-voicedesign": "Mô tả giọng bằng văn bản, không nhân bản. Apache-2.0, không cần xin quyền truy cập.",
    "pocket-tts":
      "26 giọng có tên, trọng số CC-BY-4.0, và giấy phép riêng cho từng giọng.",
    "pocket-tts-german": "Gói tiếng Đức. Cùng giấy phép trọng số, cùng lưu ý theo từng giọng.",
    "pocket-tts-italian": "Gói tiếng Ý. Cùng giấy phép trọng số, cùng lưu ý theo từng giọng.",
    "pocket-tts-portuguese":
      "Gói tiếng Bồ Đào Nha. Cùng giấy phép trọng số, cùng lưu ý theo từng giọng.",
    "pocket-tts-spanish": "Gói tiếng Tây Ban Nha. Cùng giấy phép trọng số, cùng lưu ý theo từng giọng.",
  },
};

export default models;

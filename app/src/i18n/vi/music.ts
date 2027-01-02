import type { Messages } from "../en";

const music: Messages["music"] = {
  seo: {
    title: "Trình tạo nhạc AI miễn phí: bài hát và nhạc không lời | Mirli",
    description:
      "Tạo nhạc không lời và bài hát có lời từ một prompt văn bản. Mirli là trình tạo nhạc AI miễn phí, mã nguồn mở. Nghe {count} bản nhạc trọn vẹn, từ country, reggaeton đến K-pop và drift phonk, kèm đúng prompt đã tạo ra từng bản.",
    breadcrumb: "Âm nhạc",
  },
  rail: {
    music: "Âm nhạc",
    genres: "Thể loại",
    links: {
      overview: "Tổng quan",
      library: "Thư viện",
      craft: "Cách viết prompt",
    },
    cta: {
      title: "Tự tạo nhạc",
      body: "Mọi prompt ở đây đều có thể chép, sửa và tạo lại.",
      action: "Mở trình tạo nhạc",
    },
  },
  player: {
    play: "Phát {title}",
    pause: "Tạm dừng {title}",
    copyCurrent: "Chép prompt của bản nhạc này",
  },
  hero: {
    eyebrow: "Miễn phí · Mã nguồn mở · Chạy trên máy của bạn",
    title: "Trình tạo nhạc AI miễn phí",
    lede:
      "Mô tả một bản nhạc và nhận về bản không lời, hoặc một bài hát trọn vẹn cất lên lời bạn viết. Mỗi ví dụ đều kèm prompt đã tạo ra nó.",
    generate: "Tự tạo nhạc",
    browse: "Xem thư viện",
  },
  listen: {
    title: "Nghe thử",
    all: { other: "Tất cả {count} bản nhạc" },
    madeWith: "Tạo bằng {models}.",
  },
  genres: {
    title: "Duyệt theo thể loại",
  },
  how: {
    title: "Cách hoạt động",
    more: "Cách viết prompt",
    steps: {
      describe: {
        label: "Mô tả",
        body: "Thể loại, nhạc cụ, nhịp độ và cảm xúc, bằng lời thường.",
      },
      lyrics: {
        label: "Thêm lời",
        body: "Không bắt buộc. Đánh dấu phiên khúc và điệp khúc, mô hình sẽ hát chúng.",
      },
      render: {
        label: "Tạo nhạc",
        body: "Ngay trên máy của bạn, miễn phí, không cần tài khoản và không tính phí theo từng bản.",
      },
    },
  },
  faq: {
    title: "Câu hỏi",
    items: {
      free: {
        question: "Có thật sự miễn phí không?",
        answer:
          "Có. Mirli dùng giấy phép MIT và các mô hình nhạc chạy ngay trên máy của bạn, nên không có tài khoản, gói thuê bao hay hệ thống tín dụng.",
      },
      commercial: {
        question: "Tôi có được dùng nhạc này cho mục đích thương mại không?",
        answer:
          "Điều đó tùy vào mô hình đã tạo ra bản nhạc, và mỗi bản đều ghi rõ mô hình. ACE-Step 1.5 dùng giấy phép MIT, không có ngưỡng doanh thu. Stable Audio 3.0 Small Music miễn phí cho mục đích thương mại nếu doanh thu hằng năm dưới USD $1M.",
      },
      vocals: {
        question: "Nó có hát được lời của tôi không?",
        answer:
          "Có. ACE-Step 1.5 và MiniMax-Music3 nhận một bản lời rồi hát lên. Các bài hát ở đây được hát bằng tiếng Anh, Tây Ban Nha, Bồ Đào Nha và Hàn.",
      },
      hardware: {
        question: "Tôi cần phần cứng gì?",
        answer:
          "Stable Audio 3.0 Small Music cần khoảng 2.4 GB bộ nhớ video, còn ACE-Step 1.5 Turbo khoảng 7.1 GB. Các mô hình XL cần khoảng 14 GB. Mô hình nào cũng chạy được trên bộ xử lý, chỉ là chậm hơn.",
      },
    },
  },
  closing: {
    body: "Hãy tự tạo bản tiếp theo.",
    download: "Tải Mirli",
  },
};

export default music;

import type { Messages } from "../en";

const tracks: Messages["tracks"] = {
  player: {
    position: "Vị trí",
    positionValue: "{time} / {duration}",
    play: "Phát {title}",
    pause: "Tạm dừng {title}",
    nowPlaying: "Đang phát",
    closePlayer: "Đóng trình phát",
    previous: "Bài trước",
    next: "Bài tiếp",
  },
  rail: {
    label: "Trên trang này",
  },
  shelf: {
    back: "Cuộn lùi",
    forward: "Cuộn tới",
    backNamed: "Cuộn lùi {title}",
    forwardNamed: "Cuộn tới {title}",
  },
  voices: {
    search: "Tìm giọng đọc",
    filters: "Bộ lọc",
    count: "{shown} trên {total} giọng",
    none: "Không có giọng nào khớp",
    clear: "Xóa bộ lọc",
  },
  samples: {
    placeholder: "Bản tạm",
    placeholderLog: "bản tạm",
    placeholderNote: "Không phải bản do mô hình tạo.",
    otherModel: "Nghe {title} trên mô hình khác",
    copyPrompt: "Chép prompt",
    download: "Tải {title}",
    filter: "Lọc {count} mẫu",
    filterLabel: "Lọc mẫu",
    byModel: "Theo mô hình",
    allModels: "Tất cả mô hình",
    comparedOne:
      "Một prompt ở đây được tạo trên nhiều mô hình. Chuyển ở bên dưới prompt để nghe cùng những từ đó trên mô hình khác.",
    comparedMany:
      "Có {count} prompt ở đây được tạo trên nhiều mô hình. Chuyển ở bên dưới prompt để nghe cùng những từ đó trên mô hình khác.",
    showMore: "Hiện thêm {count}",
    none: "Không có mẫu nào trong bộ sưu tập này khớp. Mọi prompt trên trang chỉ là điểm khởi đầu: đổi một từ và tạo đúng âm thanh bạn cần.",
  },
};

export default tracks;

import type { Messages } from "../en";

const developers: Messages["developers"] = {
  seo: {
    title: "Mirli cho nhà phát triển và AI agent: máy chủ MCP, HTTP API và cài đặt",
    description:
      "Mọi thứ một AI agent cần để cài và điều khiển Mirli trên một trang: cài bản desktop, Docker và từ mã nguồn, cấu hình MCP cho Claude Code, Cursor, VS Code và Codex, mọi công cụ MCP, HTTP API với curl, biến môi trường và giới hạn phần cứng.",
  },
  hero: {
    eyebrow: "Nhà phát triển · cho AI agent",
    title: "Mọi thứ một agent cần để chạy Mirli",
    summary:
      "Mirli là ứng dụng miễn phí, mã nguồn mở (MIT) tạo hiệu ứng âm thanh, nhạc, giọng nói và giọng nhân bản ngay trên máy của bạn từ các mô hình trọng số mở. Suy luận chạy cục bộ qua engine audio.cpp trên backend NVIDIA, Apple hoặc CPU, nên không có tài khoản, không khóa API và không tốn phí theo lượt tạo. Một tiến trình máy chủ cục bộ phục vụ giao diện desktop và web, một HTTP API và một máy chủ MCP, tất cả ở 127.0.0.1:17494, và mọi kết quả là một file WAV trên đĩa với đường dẫn tuyệt đối.",
    identifiers:
      "Một số định danh vẫn giữ tên cũ và đó là thứ bạn gõ: các công cụ MCP là <code>soundbox.*</code>, CLI là <code>soundbox</code> và image là <code>{image}</code>. Biến môi trường là <code>MIRLI_*</code>; tên cũ <code>SOUNDBOX_*</code> vẫn dùng được, và là tên duy nhất mà bản 0.5.0 trở về trước đọc. Phiên bản {version}.",
    connect: "Kết nối máy chủ MCP",
    markdown: "Trang này dạng Markdown",
  },
  facts: [
    { label: "Máy chủ" },
    { label: "Endpoint MCP", value: "`{url}` (Streamable HTTP)" },
    { label: "Kiểm tra sức khỏe" },
    {
      label: "Xác thực",
      value:
        "Mặc định không có; máy chủ chỉ gắn vào loopback. Đặt `MIRLI_API_TOKEN` để yêu cầu `Authorization: Bearer <token>`.",
    },
    { label: "Đầu ra", value: "File WAV trên đĩa cục bộ, trả về dưới dạng đường dẫn tuyệt đối" },
    { label: "Giấy phép", value: "MIT (ứng dụng). Mỗi mô hình có giấy phép riêng." },
    { label: "Docker image", value: "`{image}:latest` (amd64), `:cuda` cho NVIDIA" },
    { label: "Mã nguồn" },
  ],
  nav: {
    label: "Trên trang này",
  },
  sections: {
    install: "Cài đặt",
    connect: "Kết nối máy chủ MCP",
    tools: "Công cụ MCP ({count})",
    api: "HTTP API",
    env: "Biến môi trường",
    limits: "Phần cứng và giới hạn",
    docs: "Tài liệu đầy đủ",
  },
  copy: {
    step: "Chép: {title}",
    config: "Chép cấu hình {client}",
    configFile: "Chép file cấu hình {client}",
  },
  install: {
    intro:
      "Có ba cách. Cả ba đều dẫn tới cùng một máy chủ ở 127.0.0.1:17494, đó cũng là máy chủ MCP.",
    paths: {
      desktop: {
        title: "Ứng dụng desktop (Windows, macOS)",
        when: "Máy cá nhân chạy Windows 10/11 x64 hoặc macOS (Apple silicon hoặc Intel).",
        steps: [
          "Tải bộ cài phù hợp với máy từ https://mirli.app/download/ (bản phát hành GitHub mới nhất: `x64-setup.exe`, `aarch64.dmg` hoặc `x64.dmg`) và chạy nó. Ứng dụng có sẵn Node và máy chủ riêng.",
          "Bộ cài Windows chưa được ký số, nên lần mở đầu tiên sẽ hiện SmartScreen. Agent không thể bấm qua bước đó; hãy nhờ người dùng xác nhận. Ứng dụng macOS đã được ký và công chứng.",
          "Khi ứng dụng đang mở, máy chủ trả lời ở `127.0.0.1:17494`:",
        ],
      },
      docker: {
        title: "Docker (máy chủ Linux, NAS, GPU thuê)",
        when: "Máy không có màn hình. Máy chủ và giao diện web trong một container, không có ứng dụng desktop. Image dựng sẵn chỉ có cho amd64.",
        steps: [
          "Image CPU, cổng chỉ mở trên loopback:",
          "GPU NVIDIA (cần NVIDIA Container Toolkit và driver hỗ trợ CUDA 12.9, bản 575 trở lên trên GeForce):",
          "Runtime audio.cpp đã có sẵn trong image. Tải một mô hình bên trong container:",
          "Mỗi bản phát hành cũng được gắn tag theo phiên bản (`:vX.Y.Z`, `:vX.Y.Z-cuda`). Không có xác thực trừ khi đặt `MIRLI_API_TOKEN`, nên đừng bao giờ mở `0.0.0.0:17494` ra ngoài khi không có token hoặc proxy xác thực. Truy cập `/mcp` bằng bất kỳ tên nào khác localhost cần thêm tên đó vào `MIRLI_ALLOWED_HOSTS`.",
        ],
      },
      source: {
        title: "Từ mã nguồn (Linux, hoặc mọi hệ điều hành)",
        when: "Máy Linux, phát triển, hoặc arm64. Cần Node 22.12+ và git. CLI không được phát hành lên npm.",
        steps: [
          "Clone, build, cài runtime audio.cpp cho máy này, rồi khởi động máy chủ:",
          "`npx mirli` khởi động máy chủ ở cổng 17494 và phục vụ ứng dụng web ở cùng địa chỉ. `npx mirli --help` liệt kê các lệnh con.",
        ],
      },
    },
    rulesTitle: "Quy tắc cho agent khi cài Mirli",
    rules: [
      "Kiểm tra phần cứng trước. `GET /api/health` báo `device` (`cuda`, `metal` hoặc `cpu`), `gpu_name`, `vram_total_mb` và `vram_free_mb`.",
      "Nói rõ chi phí của từng mô hình trước khi tải: `GET /api/models` cho biết `vram_estimate_mb`, `license.name` và `license.commercial` (`yes`, `conditional` hoặc `no`). Chờ người dùng đồng ý.",
      "Không bao giờ chấp nhận giấy phép mô hình thay cho người dùng.",
      "Dùng lại trọng số đã cài; chúng nằm trong `~/.mirli/models` và được dùng chung cho mọi hồ sơ.",
      "Không thay đổi thiết lập mạng hay tường lửa. Máy chủ chỉ gắn vào loopback và không cần mở gì.",
    ],
    walkthrough: "Hướng dẫn đầy đủ: <link>docs/INSTALL-AGENT.md</link>.",
  },
  connect: {
    intro:
      "Một endpoint, <code>{url}</code>, qua Streamable HTTP, mặc định không cần khóa. Ứng dụng hoặc máy chủ <code>soundbox</code> phải đang chạy.",
    orIn: "Hoặc trong {where}:",
    source: "Cú pháp theo <docs>tài liệu của {client}</docs>.",
    clients: {
      "claude-code": {
        where: "Chạy trong terminal",
        note: 'Thêm `--scope user` để dùng được trong mọi dự án. Nếu có access token, thêm `--header "Authorization: Bearer <token>"`.',
      },
      cursor: {
        where: "`~/.cursor/mcp.json` (mọi dự án) hoặc `.cursor/mcp.json` (một dự án)",
        install: "Thêm vào Cursor",
      },
      vscode: {
        where: "Chạy trong terminal",
        file: "`.vscode/mcp.json`",
        install: "Thêm vào VS Code",
      },
      codex: {
        where: "Chạy trong terminal",
        file: "`~/.codex/config.toml`",
      },
      gemini: {
        where: "Chạy trong terminal",
        file: "`~/.gemini/settings.json` (`httpUrl` là Streamable HTTP; `url` sẽ có nghĩa là SSE)",
      },
      zed: {
        where: "`settings.json` của Zed",
      },
      stdio: {
        where: "`claude_desktop_config.json`, hoặc file cấu hình MCP riêng của client",
        note: "File cấu hình của Claude Desktop nhận máy chủ stdio, còn custom connector của nó kết nối từ đám mây của Anthropic, nơi không thể truy cập 127.0.0.1. Cầu nối stdio chuyển tiếp tới máy chủ đang chạy và không nạp mô hình nào. Nó cần bản checkout mã nguồn sau `npm run build` và một đường dẫn tuyệt đối, và hỗ trợ sáu công cụ: `generate`, `enhance_prompt`, `list_models`, `list_sounds`, `get_sound` và `delete_sound`. Phần còn lại hãy dùng HTTP. `MIRLI_URL` và `MIRLI_API_TOKEN` trỏ nó tới máy chủ khác.",
      },
    },
    notes: [
      "Máy chủ MCP chạy bên trong tiến trình chính của Mirli. Không có tiến trình nền riêng: nếu ứng dụng hoặc máy chủ `soundbox` đang chạy thì có công cụ; nếu không thì kết nối thất bại.",
      "URL không có dấu gạch chéo ở cuối.",
      "Tên máy chủ trong các cấu hình ở trên (`soundbox`) chỉ là nhãn phía client; tên công cụ luôn là `soundbox.*` dù bạn đặt tên gì.",
      "Việc tạo được xếp hàng tuần tự: một GPU, mỗi lúc một job. Lệnh gọi song song sẽ phải chờ. Dùng `variations` để có nhiều phiên bản của cùng một ý tưởng.",
      "Lệnh gọi công cụ chờ cho đến khi âm thanh nằm trên đĩa và trả về đường dẫn file tuyệt đối, nên qua MCP không có job id nào phải theo dõi.",
      "Giấy phép tính theo từng mô hình. `mirli.list_models` báo `commercial_use` là yes, conditional hoặc no; hãy kiểm tra trước khi tạo cho công việc thương mại.",
      "Máy chủ có kèm các agent skill tùy chọn: `mirli skills install` chép chúng vào `~/.claude/skills/` (`--target cursor` cho `~/.cursor/skills/`).",
    ],
  },
  tools: {
    intro:
      "Được đọc từ mã nguồn của máy chủ lúc build, nên danh sách này đúng là những gì máy chủ đăng ký. Mô tả là đúng những gì máy chủ gửi cho mô hình. <code>?</code> đánh dấu tham số tùy chọn. Hướng dẫn theo nhóm có trong <reference>tài liệu MCP</reference>.",
    noArgs: "Không có tham số.",
  },
  api: {
    intro:
      "Cùng máy chủ đó, không qua MCP. Hữu ích cho script, game engine và mọi thứ không phải MCP client.",
    rules: [
      "URL gốc `http://127.0.0.1:17494`, JSON vào và ra.",
      "Header `Host` phải là `localhost`, `127.0.0.1` hoặc `[::1]` (hoặc một tên trong `MIRLI_ALLOWED_HOSTS`); mọi giá trị khác bị `403`. Điều này chặn tấn công DNS rebinding.",
      "`POST`, `PUT`, `PATCH` và `DELETE` dưới `/api/` cần `Content-Type: application/json` (hoặc kiểu âm thanh thô khi tải lên) hoặc header `X-Soundbox`, nếu không sẽ bị `403`.",
      "Khi đặt `MIRLI_API_TOKEN`, `/api/*`, `/v1/*`, `/mcp`, `/files` và `/artwork` cần `Authorization: Bearer <token>`; `GET /api/health` vẫn mở.",
    ],
    examples: [
      {
        title: "Máy chủ có đang chạy không, trên phần cứng nào?",
        text: "Phiên bản, `device` (`cuda`, `metal` hoặc `cpu`), tên GPU, VRAM, mô hình đang nạp và độ dài hàng đợi. Vẫn mở kể cả khi đã đặt token.",
      },
      {
        title: "Có những mô hình nào?",
        text: "Mọi mô hình đã bật kèm `status` (`installed`, `loaded`, …), giấy phép, `max_duration_s` và `vram_estimate_mb`.",
      },
      {
        title: "Tải một mô hình",
        text: "Trả về `202 { job_id }`. Một POST không có body JSON cần header `X-Soundbox`.",
      },
      {
        title: "Tạo và nhận file WAV trong một lệnh gọi",
        text: "`POST /api/render` chạy một job, chờ, rồi trả lời `200 audio/wav`. Body là body của `/api/generate` hoặc `/api/speak`. `400` khi đầu vào sai, `429` khi hàng đợi đầy.",
      },
      {
        title: "Xếp hàng một lượt tạo và theo dõi job",
        text: "`POST /api/generate` trả về `202 { job_id }`. Hỏi `GET /api/jobs/{id}` (hoặc `GET /api/jobs/{id}/events` để nhận server-sent events) cho đến khi `status` là `done`, rồi đọc `result.sounds`.",
      },
      {
        title: "Tìm một âm thanh và file của nó",
        text: "`GET /api/sounds` tìm trong thư viện; mỗi âm thanh mang `path` (tuyệt đối) và `duration_s`.",
      },
      {
        title: "Phát trực tuyến giọng nói ngay khi đang tạo",
        text: '`POST /api/speak/stream` gửi server-sent events chứa PCM 16-bit dạng base64, hoặc PCM thô với `format: "pcm"`. Không phải job: nó giữ GPU, không bao giờ xếp hàng (`409` khi bận), và đóng kết nối là hủy.',
      },
    ],
    reference: "Mọi route, kèm body và phản hồi: <link>tài liệu HTTP API</link>.",
  },
  env: {
    intro: "Được đọc từ bảng trong <link>trang biến môi trường</link> lúc build.",
  },
  limits: [
    { label: "GPU NVIDIA", value: "CUDA. Vài GB VRAM là đủ cho các mô hình đã kiểm chứng; MiniMax Music 3 cần khoảng 10 GB." },
    { label: "Apple silicon", value: "Metal, có bộ cài cho Apple silicon và Intel." },
    {
      label: "GPU AMD hoặc Intel",
      value: "Chạy trên CPU trừ khi đặt `MIRLI_AUDIOCPP_BACKEND=vulkan`. Vulkan chưa được xác nhận với các mô hình đã kiểm chứng.",
    },
    { label: "Không có GPU", value: "Vẫn chạy, nhưng chậm: một đoạn mất vài giây trên GPU sẽ mất vài phút trên CPU." },
    { label: "Ổ đĩa", value: "Mỗi bộ trọng số mô hình nặng từ một đến mười gigabyte, nằm trong `~/.mirli/models`." },
    { label: "Độ dài đoạn", value: "`duration_s` 0.5–300, bị giới hạn theo `max_duration_s` của từng mô hình (xem `mirli.list_models`)." },
    { label: "Đồng thời", value: "Mỗi lúc một job trên một GPU; phần còn lại xếp hàng. Stream không bao giờ xếp hàng và trả `409` khi GPU bận." },
    { label: "Lượt tạo dài", value: "`/api/render` giữ yêu cầu mở. Nếu đứng sau proxy có timeout ~100 s, hãy dùng `/api/generate` và theo dõi job." },
    { label: "Nền tảng", value: "Bộ cài desktop cho Windows 10/11 x64, macOS và Linux x64 (AppImage, .deb). Linux arm64 chạy từ mã nguồn hoặc Docker. Image Docker chỉ có bản amd64." },
  ],
  docs: {
    items: [
      { label: "Cài đặt bằng coding agent", blurb: "Hướng dẫn từng bước viết cho agent." },
      { label: "Cài đặt", blurb: "CLI, backend audio.cpp, mô hình, Docker, access token, mọi biến môi trường." },
      { label: "Tài liệu MCP", blurb: "Mọi công cụ kèm tham số, cầu nối stdio, telemetry, skill." },
      { label: "HTTP API", blurb: "Mọi route, quy tắc yêu cầu, cấu trúc job và mô hình." },
      { label: "Giọng nói trực tuyến", blurb: "Luồng giọng nói SSE và PCM thô, kèm ví dụ phía client." },
      { label: "audio.cpp", blurb: "Engine native, các backend và cách chọn." },
      { label: "Mô hình", blurb: "Mọi mô hình Mirli chạy, kèm giấy phép." },
    ],
    filesTitle: "File cho máy đọc",
    files: [
      "Cùng nội dung, dạng Markdown thuần.",
      "Bản đồ trang web được chọn lọc cho mô hình ngôn ngữ (llmstxt.org).",
      "Trang này cùng tài liệu MCP, API và cài đặt trong một file.",
      "Mục MCP Registry của máy chủ.",
      "Cách build, kiểm thử và sửa mã, dành cho coding agent.",
    ],
  },
};

export default developers;

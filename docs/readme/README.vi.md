<div align="center">

# Mirli

**Lựa chọn thay thế ElevenLabs và Suno miễn phí, mã nguồn mở, chạy cục bộ.**

Ứng dụng tạo hiệu ứng âm thanh, nhạc và bài hát bằng AI, chuyển văn bản thành
giọng nói và nhân bản giọng nói, chạy các mô hình trọng số mở trên máy tính của chính
bạn. Sắp xếp mọi thứ trên dòng thời gian nhiều track, phát trực tuyến giọng nói
vào game hoặc chat agent, hoặc để Claude Code, Cursor hay bất kỳ MCP agent nào
điều khiển. Không tài khoản, không tín dụng, chạy offline. Giấy phép MIT.

[Tải về](#tải-về) · [Tính năng](#tính-năng) · [Cho agent](#dành-cho-agent) · [Mô hình](#mô-hình) · [Tài liệu](#tài-liệu) · [Trang web](https://mirli.app/vi/) · [Patreon](https://patreon.com/soundboxai)

[English](../../README.md) · [Español](README.es.md) · [Deutsch](README.de.md) · [Português (Brasil)](README.pt-br.md) · [简体中文](README.zh-cn.md) · [Français](README.fr.md) · [العربية](README.ar.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Türkçe](README.tr.md) · [Bahasa Indonesia](README.id.md) · **Tiếng Việt** · [Polski](README.pl.md)

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-mirli-ai-soundbox-07cf9153/badge.svg)](https://www.tensorblock.co/mcp/servers/github-mirli-ai-soundbox-07cf9153)

[![Bản phát hành mới nhất](https://img.shields.io/github/v/release/mirli-ai/soundbox?label=release)](https://github.com/mirli-ai/soundbox/releases/latest)
[![Giấy phép MIT](https://img.shields.io/badge/licence-MIT-2ea44f)](../../LICENSE)
[![Máy chủ MCP](https://img.shields.io/badge/MCP-27%20tools-6b4fbb)](../../docs/MCP.md)
[![Patreon](https://img.shields.io/badge/Patreon-support-f96854?logo=patreon&logoColor=white)](https://patreon.com/soundboxai)

<img src="../../site/public/product/app-studio.webp" alt="Studio của Mirli: một kịch bản phân vai cho ba giọng phía trên dòng thời gian, với lời dẫn, hội thoại, nhạc nền, âm nền và hiệu ứng âm thanh trên năm làn, cạnh đó là thư viện" width="880">

</div>

> Mirli trước đây có tên là Soundbox, và kho mã vẫn giữ tên đó. Lệnh là `mirli`
> và các công cụ MCP là `mirli.*`; lệnh cũ `soundbox` và tên công cụ
> `soundbox.*` vẫn dùng được. Biến môi trường là
> `MIRLI_*`; tên cũ `SOUNDBOX_*` vẫn dùng được.

## Tính năng

**Hiệu ứng âm thanh và âm nền.** Gõ chất liệu, hành động và không gian, bạn sẽ
nhận được foley, SFX cho game, âm thanh giao diện và vòng lặp âm nền liền mạch
dưới dạng file WAV.
[Nghe các mẫu](https://mirli.app/vi/sfx/) · [Hướng dẫn viết prompt](../../docs/GENERATING.md)

**Nhạc và bài hát.** Nhạc không lời và vòng lặp từ một prompt phong cách, hoặc
trọn bài hát có giọng hát từ lời viết sẵn. Kéo dài một bản nhạc, cover nó theo
phong cách khác, hoặc vẽ lại một đoạn. [Nghe các bản nhạc](https://mirli.app/vi/music/)

**Chuyển văn bản thành giọng nói và nhân bản giọng.** 45 mô hình giọng nói, từ
Kokoro đến Chatterbox, IndexTTS 2 và Fish Audio S2 Pro. Nhân bản giọng từ tối đa
năm đoạn âm thanh, ghi âm hoặc tải lên, và lưu trong Voice Lab để dùng lại ở bất
cứ đâu. Chuyển đổi giọng biến một bản ghi âm thành giọng khác.

**Giọng nói trực tuyến.** `POST /api/speak/stream` gửi âm thanh ngay khi câu
thoại vẫn đang được tạo, dưới dạng server-sent events hoặc PCM 16-bit thô, dành
cho hội thoại trong game và chat agent thời gian thực. VoxCPM2 trả âm thanh đầu
tiên sau khoảng 0.2 giây trên RTX 5080. [Tài liệu streaming](../../docs/STREAMING.md)

**Tách stem.** Tách bất kỳ bản nhạc nào thành giọng hát, trống, bass và phần còn
lại bằng các mô hình HTDemucs hoặc RoFormer.

**Studio nhiều track.** Dòng thời gian với rack hiệu ứng, MIDI và piano roll,
trộn và xuất file. Dán một kịch bản, phân vai các giọng đã lưu cho từng câu, rồi
đặt nhạc, âm nền và hiệu ứng bên dưới.
[Tài liệu Studio](../../docs/STUDIO.md)

**Agent, MCP và API.** Một máy chủ MCP với 27 công cụ cho Claude Code, Cursor và
các client khác, ba agent skill trong đó có một skill làm trọn phần âm thanh cho
game, một HTTP API cục bộ, và các route `/v1/audio/speech` và
`/v1/audio/transcriptions` tương thích OpenAI.

**Của bạn, trên máy của bạn.** 67 mô hình trong danh mục, bốn mô hình đã kiểm
chứng và bật sẵn, mỗi mô hình đều hiện giấy phép trước khi tải. Mọi thứ nằm trong
một file SQLite và một thư mục WAV trong `~/.mirli`. Hồ sơ (profile) giữ thư viện
riêng cho từng game hoặc khách hàng. Nếu muốn dùng thêm mô hình trên đám mây,
bạn có thể dùng khóa ElevenLabs hoặc fal của riêng mình qua endpoint tùy chỉnh.

<picture>
  <source media="(prefers-color-scheme: light)" srcset="site/public/product/app-dashboard-light.webp">
  <img src="../../site/public/product/app-dashboard.webp" alt="Bảng điều khiển của Mirli: thanh bên với các biểu tượng, lối tắt Studio, Music và SFX, một hàng ô thẻ và danh sách âm thanh gần đây kèm huy hiệu giấy phép, mô hình và độ dài" width="880">
</picture>

<details>
<summary><b>Thêm ảnh chụp màn hình</b> · thư viện, nhạc, hiệu ứng âm thanh, mô hình, chi tiết, giọng nói</summary>
<br>

| | |
|---|---|
| <img src="../../site/public/product/app-library.webp" alt="Library: các tab theo loại, ô tìm kiếm với các nút lọc, nhạc, hiệu ứng âm thanh và giọng nói trong một danh sách kèm thẻ, giấy phép và mô hình, cùng trình phát phía dưới đang mở bài Low Tide"> | <img src="../../site/public/product/app-music.webp" alt="Trang Music: bảng Create với mô hình, công tắc lời bài hát, phong cách và nhịp độ, bên cạnh bảy bản nhạc kèm giấy phép, mô hình và độ dài, và chủ đề chính trong trình phát"> |
| **Library.** Mọi bản đã tạo trong một danh sách, trình phát nằm dọc phía dưới. | **Music.** Bảng Create bên cạnh các bản nhạc đã tạo. |
| <img src="../../site/public/product/app-sfx.webp" alt="Trang SFX: ô prompt với thời lượng, số biến thể, seed, số bước và CFG, bên cạnh mười hiệu ứng âm thanh từ hai mô hình kèm huy hiệu giấy phép và độ dài"> | <img src="../../site/public/product/app-models.webp" alt="Trang Models: các gói Fast, Balanced, Quality và Max, mỗi gói nêu một mô hình cho hiệu ứng âm thanh, nhạc và giọng nói kèm dung lượng"> |
| **Hiệu ứng âm thanh.** Mô tả, đặt độ dài, tạo. | **Mô hình.** Bốn gói, hoặc chọn từng mô hình. |
| <img src="../../site/public/product/app-details.webp" alt="Bảng chi tiết nằm bên phải Library: dạng sóng của Rain on tin roof với công cụ cắt và thông số tạo: mô hình, prompt, seed, số bước và thời lượng"> | <img src="../../site/public/product/app-voice-lab.webp" alt="Voice Lab: năm giọng dạng thẻ và dạng bảng, kèm loại, mô hình và số lượt đọc của từng giọng"> |
| **Chi tiết.** Dạng sóng, chỉnh sửa và đúng thông số đã tạo ra bản đó. | **Voice Lab.** Các giọng của bạn, nhân bản hoặc có sẵn, và mỗi giọng đã đọc bao nhiêu. |
| <img src="../../site/public/product/app-voice-new.webp" alt="Tạo giọng mới: ba thẻ, Clone from clips, Built-in voice from a model và Import a voice file"> | <img src="../../site/public/product/app-voice-clone.webp" alt="Nhân bản giọng: khu vực tải lên hoặc ghi âm tối đa năm đoạn, đồng hồ đếm thời lượng, và các ô tên, mô hình, ghi chú"> |
| **Giọng mới.** Nhân bản, chọn giọng có sẵn, hoặc nhập từ file. | **Nhân bản.** Tối đa năm đoạn của một người nói, ghi âm hoặc tải lên. |

</details>

## Tải về

[Trang tải về](https://mirli.app/vi/download/) tự chọn bộ cài phù hợp với hệ thống của bạn. Hoặc tải trực tiếp:

| Nền tảng | Bộ cài |
|---|---|
| **Windows** 10 và 11 (x64) | [`Mirli_x.y.z_x64-setup.exe`](https://mirli.app/vi/download/) |
| **macOS**, Apple silicon | [`Mirli_x.y.z_aarch64.dmg`](https://mirli.app/vi/download/) |
| **macOS**, Intel | [`Mirli_x.y.z_x64.dmg`](https://mirli.app/vi/download/) |
| **Linux** x64 (glibc 2.35+) | [`Mirli_x.y.z_amd64.AppImage` hoặc `.deb`](https://github.com/mirli-ai/soundbox/releases/latest) |

Bộ cài có sẵn runtime riêng. Các bản dựng chưa được ký số, nên lần mở đầu tiên
sẽ yêu cầu bạn xác nhận ([ở đâu](../../docs/DESKTOP.md#installation)). Mở SFX, mô tả
chất liệu, hành động và không gian, rồi bấm tạo: mô hình đầu tiên được tải khi
bạn chọn nó, và giấy phép hiện ra trước.

| Phần cứng | Kỳ vọng |
|---|---|
| GPU NVIDIA (Windows, Linux) | CUDA. Vài GB VRAM là đủ cho các mô hình đã kiểm chứng; MiniMax Music 3 cần khoảng 10 GB. |
| GPU AMD hoặc Intel | Chạy trên CPU trừ khi bạn đặt `MIRLI_AUDIOCPP_BACKEND=vulkan` ([cách làm](../../docs/AUDIOCPP-BINARY.md#choose-a-backend)). Vulkan chưa được xác nhận với các mô hình đã kiểm chứng; rất mong nhận được phản hồi. |
| Apple silicon | Metal. |
| Không có GPU rời | Vẫn chạy, nhưng chậm. Một đoạn mất vài giây trên GPU sẽ mất vài phút trên CPU. |

Docker và chạy từ mã nguồn (gồm cả Linux arm64) có trong phần [Chạy từ mã nguồn](#chạy-từ-mã-nguồn).

### Cài đặt bằng một prompt

Dán đoạn này vào Claude Code, Cursor hoặc Codex:

```text
Install Mirli on this machine and confirm it works, following
https://github.com/mirli-ai/soundbox/blob/main/docs/INSTALL-AGENT.md
```

Hướng dẫn yêu cầu agent kiểm tra GPU và VRAM trước, cho bạn xem dung lượng và
giấy phép của từng mô hình trước khi tải, không bao giờ chấp nhận giấy phép phi
thương mại thay bạn, và kết thúc bằng việc tạo một âm thanh rồi cho bạn biết file
WAV nằm ở đâu.

## Dành cho agent

Mở Mirli, rồi thêm nó vào client của bạn.

```bash
claude mcp add --transport http mirli http://127.0.0.1:17494/mcp
```

Cursor và các MCP client khác nhận `{ "type": "http", "url": "http://127.0.0.1:17494/mcp" }`.
Sau đó hãy yêu cầu: "thêm tiếng cửa đóng sầm và tiếng nhặt xu vào game này",
"lồng tiếng ba câu này thành hai nhân vật", "viết một vòng lặp 20 giây cho màn
hình chờ". Agent nhận được 27 công cụ cho âm thanh, giọng nói, story nhiều track
và studio bạn đang mở, cùng ba skill: `soundbox-sfx`, `soundbox-sound-pass` và
`soundbox-voice-story`. Mọi công cụ, cầu nối stdio và các skill đều có trong
[docs/MCP.md](../../docs/MCP.md).

<img src="../../site/public/product/app-agents.webp" alt="Trang Agents: số lệnh gọi trong ngày, địa chỉ MCP và lệnh Claude Code để sao chép, cùng ba agent đã kết nối" width="880">

## Mô hình

Mọi mô hình đều chạy qua [audio.cpp](../../docs/AUDIOCPP.md), một runtime native, nên
không phải cài Python. Đã kiểm chứng đầy đủ và bật sẵn:

| Mô hình | Phù hợp cho | Giấy phép | Sử dụng thương mại |
|---|---|---|---|
| **Stable Audio 3.0 SFX** | Hiệu ứng âm thanh, foley, âm nền | Stability AI Community | ⚠️ Doanh thu dưới 1 triệu USD |
| **Stable Audio 3.0 Small Music** | Nhạc không lời, vòng lặp | Stability AI Community | ⚠️ Doanh thu dưới 1 triệu USD |
| **ACE-Step 1.5 Turbo** | Bài hát có lời; kéo dài, cover, vẽ lại | MIT | ✅ Có |
| **MiniMax Music 3** | Bài hát có lời, khoảng 10 GB VRAM | MiniMax-Music3 Community | ⚠️ Có điều kiện |

<details>
<summary><b>Thêm 63 mô hình trong danh mục</b> · 45 chuyển văn bản thành giọng nói, 6 nhạc, 2 SFX, 4 tách stem, 5 chuyển đổi giọng, 1 chuyển giọng nói thành văn bản</summary>
<br>

| Loại | Số lượng | Gồm |
|---|---|---|
| Chuyển văn bản thành giọng nói | 45 | Chatterbox, Fish Audio S2 Pro, IndexTTS 2, VibeVoice, Higgs Audio v3, Qwen3-TTS, CosyVoice 3, Kokoro và nhiều mô hình khác; một số nhân bản được giọng từ đoạn tham chiếu |
| Nhạc | 6 | ACE-Step 1.5 Base và XL, Stable Audio 3.0 Medium, HeartMuLa, MiniMax H3 |
| Hiệu ứng âm thanh | 2 | MiDashengLM-Gen, ControlFoley |
| Tách stem | 4 | HTDemucs (4 và 6 stem), BS-RoFormer, Mel-Band RoFormer |
| Chuyển đổi giọng | 5 | RVC, Seed-VC (hai mô hình), MioCodec, MeanVC2 |
| Chuyển giọng nói thành văn bản | 1 | Qwen3-ASR |

VibeVoice 1.5B, MiDashengLM-Gen, HTDemucs 6-stem và Chatterbox Turbo cũng đã được
chạy đầy đủ; số còn lại được đánh dấu chưa kiểm chứng cho đến khi có người báo
lại. 19 mô hình thêm vào tháng 10 năm 2026 cần audio.cpp 0.9.2 trở lên
(`mirli model install audiocpp` sẽ tải bản mới nhất).

</details>

Mô hình nào chưa xác định được giấy phép sẽ được coi là phi thương mại. Đây chỉ
là tóm tắt, không phải tư vấn pháp lý: hãy đọc giấy phép của từng mô hình trước
khi phát hành sản phẩm mà mô hình đó tạo ra.

## So với dịch vụ đám mây

| | Dịch vụ đám mây (ElevenLabs, Suno và tương tự) | Mirli |
|---|---|---|
| Chạy trên | GPU của họ | Máy của bạn |
| Chi phí | Gói thuê bao hoặc tín dụng | Tiền điện của bạn |
| Tài khoản | Bắt buộc | Không cần |
| Mô hình | Đóng, được tinh chỉnh, ổn định | Trọng số mở; chất lượng tùy mô hình |
| Quyền với sản phẩm | Điều khoản dịch vụ của họ | Giấy phép của mô hình đã tạo ra nó, hiển thị ngay từ đầu |
| Offline | Không | Có, sau khi đã tải trọng số |
| Agent | HTTP API | HTTP API và máy chủ MCP |
| Mã nguồn | Đóng | MIT |

## Chạy từ mã nguồn

<details>
<summary><b>Node, Docker và HTTP API</b></summary>
<br>

Cần Node 22.12 trở lên. Không cần Python, không cần CUDA toolkit.

```bash
git clone https://github.com/mirli-ai/soundbox
cd soundbox
npm install
npm run dev
```

Lệnh này khởi động máy chủ ở cổng 17494 và giao diện ở <http://localhost:5174>.
`npm run dev:mock` chạy giao diện mà không cần GPU hay máy chủ (xem [CONTRIBUTING.md](../../CONTRIBUTING.md)).

**Docker.** Máy chủ và giao diện web chạy không màn hình trong một container, có
sẵn runtime audio.cpp bên trong. Mặc định dùng CPU; thêm file override CUDA để
dùng GPU. Cả hai đều kéo image dựng sẵn từ GHCR (`:latest`, `:cuda`, hoặc một
phiên bản như `:v0.4.0` và `:v0.4.0-cuda`).

```bash
docker compose up -d
docker compose -f docker-compose.yml -f docker-compose.cuda.yml up -d
```

Để build từ bản checkout, thêm `-f docker-compose.build.yml`
(và `-f docker-compose.build-cuda.yml` cho CUDA) cùng `--build`; xem
[docs/INSTALL.md](../../docs/INSTALL-DOCKER.md).

Không có xác thực trừ khi bạn đặt `MIRLI_API_TOKEN`, nên hãy giữ cổng trên
localhost, hoặc đặt token và phục vụ qua HTTPS, đồng thời đặt
`MIRLI_ALLOWED_HOSTS` thành tên bạn dùng để truy cập. Chi tiết có trong
[docs/INSTALL.md](../../docs/INSTALL-ACCESS.md#access-token).

**HTTP API.** Mọi thứ ứng dụng làm được đều có trên cổng 17494:

```bash
curl -X POST http://127.0.0.1:17494/api/generate \
  -H 'Content-Type: application/json' \
  -d '{"model":"audiocpp-stable-audio-3-sfx","prompt":"heavy wooden door slamming in a stone corridor","duration_s":3}'
```

Job dài trả về một id kèm luồng server-sent events. Mọi route có trong
[docs/API.md](../../docs/API.md).

Bất cứ thứ gì có thiết lập base URL của OpenAI đều dùng được Mirli cho giọng nói:
trỏ nó tới `http://127.0.0.1:17494/v1` để dùng `/v1/audio/speech` và
`/v1/audio/transcriptions`. Xem
[Các route tương thích OpenAI](../../docs/API-OPENAI.md).

Ứng dụng viết cho ElevenLabs có thể dùng
`http://127.0.0.1:17494/elevenlabs` làm base URL. Xem
[Các route tương thích ElevenLabs](../../docs/API-ELEVENLABS.md).

</details>

## Tài liệu

| Nếu bạn muốn | Hãy đọc |
|---|---|
| Cài đặt và chạy, hoặc xử lý lỗi lần chạy đầu | [Chạy từ mã nguồn](../../docs/INSTALL.md) · [Desktop](../../docs/DESKTOP.md) · [Khắc phục sự cố](../../docs/INSTALL-TROUBLESHOOTING.md) |
| Viết prompt mà các mô hình này hiểu | [Tạo âm thanh](../../docs/GENERATING.md) |
| Sắp xếp, trộn và xuất file | [Studio](../../docs/STUDIO.md) · [Library](../../docs/LIBRARY.md) |
| Điều khiển từ agent hoặc script | [MCP](../../docs/MCP.md) · [HTTP API](../../docs/API.md) |
| Thêm hoặc kiểm chứng một mô hình | [audio.cpp](../../docs/AUDIOCPP.md) · [Đóng góp](../../CONTRIBUTING.md) |
| Hiểu các thành phần kết hợp với nhau thế nào | [Kiến trúc](../../docs/ARCHITECTURE.md) |

## Câu hỏi thường gặp

**Tôi có được bán những gì mình tạo ra không?** Tùy vào mô hình. Stable Audio
miễn phí khi doanh thu dưới 1 triệu USD, ACE-Step 1.5 dùng MIT, và mô hình chưa
xác định được giấy phép được đánh dấu phi thương mại. Điều khoản của từng mô
hình có trên thẻ của nó trong ứng dụng.

**Tôi có cần GPU không?** Không, nhưng tạo trên CPU thì chậm. Bảng phần cứng ở
trên cho biết bạn nên kỳ vọng gì.

**Có chạy trên Mac không?** Có bộ cài cho Apple silicon và Intel, và audio.cpp
chạy trên Metal.

**Gỡ cài đặt thế nào?** Xóa ứng dụng và thư mục `~/.mirli`. Không có tài khoản
nào phải đóng và không có gì đã được tải lên.

## Lịch sử sao

<a href="https://www.star-history.com/#mirli-ai/soundbox&Date">
 <picture>
   <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=mirli-ai/soundbox&type=Date&theme=dark" />
   <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=mirli-ai/soundbox&type=Date" />
   <img alt="Biểu đồ lịch sử sao của mirli-ai/soundbox" src="https://api.star-history.com/svg?repos=mirli-ai/soundbox&type=Date" />
 </picture>
</a>

## Giấy phép

Mirli dùng giấy phép [MIT](../../LICENSE). Trọng số mô hình thì không ([chi tiết](../../MODEL-WEIGHTS.md)): mỗi mô hình có
giấy phép riêng, và những gì bạn được làm với âm thanh đã tạo là do giấy phép của
mô hình tạo ra nó quy định. Chỉ nhân bản những giọng bạn được phép sử dụng.
Mirli tải trọng số theo yêu cầu của bạn và không phân phối lại. Các file media
mẫu trong `site/public/` được tạo bằng mô hình của bên thứ ba; nguồn gốc của
chúng có trong [ASSETS.md](../../ASSETS.md).

Tên và logo Mirli là nhãn hiệu và không thuộc phạm vi giấy phép MIT.
[TRADEMARK.md](../../TRADEMARK.md) nói rõ cách sử dụng; tóm lại, bạn cứ thoải mái nói
về Mirli, và hãy đặt tên riêng cho bản fork của mình.

<div align="center">

# Mirli

**Tạo hiệu ứng âm thanh, nhạc và giọng nói trên máy tính của chính bạn.**

Miễn phí, mã nguồn mở. Không cần tài khoản, không tín dụng, và chạy được offline.

[Cài đặt](#cài-đặt) · [Agent](#dùng-từ-một-agent) · [Mô hình](#mô-hình) · [Tài liệu](#tài-liệu) · [Trang web](https://mirli.app/vi/) · [Patreon](https://patreon.com/soundboxai)

[![Bản phát hành mới nhất](https://img.shields.io/github/v/release/mirli-ai/soundbox?label=release)](https://github.com/mirli-ai/soundbox/releases/latest)
[![Giấy phép MIT](https://img.shields.io/badge/licence-MIT-2ea44f)](../../LICENSE)
[![Mirli MCP server](https://glama.ai/mcp/servers/mirli-ai/soundbox/badges/score.svg)](https://glama.ai/mcp/servers/mirli-ai/soundbox)
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-mirli-ai-soundbox-07cf9153/badge.svg)](https://www.tensorblock.co/mcp/servers/github-mirli-ai-soundbox-07cf9153)

<img src="../../site/public/product/app-studio.webp" alt="Studio của Mirli: kịch bản do ba giọng đọc, bên trên dòng thời gian gồm lời dẫn, hội thoại, nhạc, âm nền và hiệu ứng" width="880">

<sub>[English](../../README.md) · [Español](README.es.md) · [Deutsch](README.de.md) · [Português (Brasil)](README.pt-br.md) · [简体中文](README.zh-cn.md) · [Français](README.fr.md) · [العربية](README.ar.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Türkçe](README.tr.md) · [Bahasa Indonesia](README.id.md) · **Tiếng Việt** · [Polski](README.pl.md)</sub>

</div>

## Mirli làm được gì

- **Hiệu ứng âm thanh.** Mô tả chất liệu, hành động và không gian, rồi nhận một file WAV. [Nghe thử](https://mirli.app/vi/sfx/)
- **Nhạc và bài hát.** Nhạc không lời từ một phong cách, hoặc cả bài hát từ lời của bạn. Kéo dài, cover hoặc làm lại một đoạn. [Nghe thử](https://mirli.app/vi/music/)
- **Giọng nói.** 45 mô hình chuyển văn bản thành giọng nói. Nhân bản giọng từ một đoạn ghi âm ngắn, hoặc [phát trực tuyến giọng nói](../../docs/STREAMING.md) vào game ngay khi đang tạo.
- **Studio.** Giọng nói, nhạc, âm nền và hiệu ứng trên một dòng thời gian, kèm rack hiệu ứng, MIDI và piano roll.
- **Sách nói.** Nhập một cuốn sách, chọn giọng cho từng nhân vật, rồi xuất MP3 hoặc M4B có chương.
- **Tách stem.** Tách bản nhạc thành giọng hát, trống, bass và phần còn lại.
- **Agent.** Claude Code, Cursor và các MCP client khác có thể tạo và sắp xếp âm thanh cho bạn.

Mọi thứ bạn tạo đều nằm trên ổ đĩa của bạn, và thư viện lưu prompt, mô hình và seed của từng âm thanh.

**Trong bản phát hành tới** (đã có trên `main`): mô tả giọng nói bằng lời, tạo vòng lặp liền mạch, xuất cho Godot, Unity và Unreal, và master bản phối.

| | |
|---|---|
| <img src="../../site/public/product/app-sfx.webp" alt="Trang SFX: ô prompt bên cạnh danh sách hiệu ứng"> | <img src="../../site/public/product/app-music.webp" alt="Trang Music: phong cách, lời và nhịp độ bên cạnh danh sách bản nhạc"> |
| Hiệu ứng âm thanh | Nhạc |
| <img src="../../site/public/product/app-audiobook-cast.webp" alt="Trình biên tập sách nói: các chương, đoạn văn kèm người đọc và danh sách vai"> | <img src="../../site/public/product/app-voice-design.webp" alt="Một giọng nói được mô tả bằng lời và ba bản thử để chọn"> |
| Sách nói | Mô tả một giọng nói (bản tới) |

## Cài đặt

| Hệ thống | Tải về |
|---|---|
| **Windows** 10 và 11 | [`Mirli_x.y.z_x64-setup.exe`](https://mirli.app/vi/download/) |
| **macOS**, Apple silicon | [`Mirli_x.y.z_aarch64.dmg`](https://mirli.app/vi/download/) |
| **macOS**, Intel | [`Mirli_x.y.z_x64.dmg`](https://mirli.app/vi/download/) |
| **Linux** x64, glibc 2.35+ | [`.AppImage` hoặc `.deb`](https://github.com/mirli-ai/soundbox/releases/latest) |

Mở SFX, mô tả một âm thanh và nhấn Generate. Mô hình đầu tiên được tải về khi bạn chọn nó, sau khi đã hiện giấy phép.

Ứng dụng macOS đã được ký và công chứng. Bộ cài Windows chưa được ký, nên Windows sẽ hỏi xác nhận khi mở lần đầu ([cách làm](../../docs/DESKTOP.md#installation)).

Card NVIDIA dùng CUDA và Apple silicon dùng Metal. Card AMD và Intel dùng CPU trừ khi bạn [bật Vulkan](../../docs/AUDIOCPP-BINARY.md#choose-a-backend). Không có GPU vẫn chạy được, nhưng một clip vốn mất vài giây có thể mất vài phút.

Bạn cũng có thể chạy [bằng Docker](../../docs/INSTALL-DOCKER.md) hoặc [từ mã nguồn](../../docs/INSTALL.md), hoặc dán đoạn này vào coding agent của bạn:

```text
Install Mirli on this machine and confirm it works, following
https://github.com/mirli-ai/soundbox/blob/main/docs/INSTALL-AGENT.md
```

## Dùng từ một agent

Mở Mirli, rồi kết nối Claude Code:

```bash
claude mcp add --transport http mirli http://127.0.0.1:17494/mcp
```

Giờ hãy yêu cầu: "thêm tiếng sập cửa và tiếng nhặt xu vào game này", hoặc "lồng tiếng ba câu này bằng giọng hai nhân vật". Các client khác, mọi công cụ và skill nằm trong [hướng dẫn MCP](../../docs/MCP.md).

Ngoài ra còn có [HTTP API](../../docs/API.md), với [các route tương thích OpenAI](../../docs/API-OPENAI.md) cho giọng nói và chép lời.

## Mô hình

Mọi mô hình đều chạy qua [audio.cpp](../../docs/AUDIOCPP.md), nên không cần cài Python. Bốn mô hình này đã được kiểm chứng từ đầu đến cuối và bật sẵn:

| Mô hình | Phù hợp với | Dùng thương mại |
|---|---|---|
| Stable Audio 3.0 SFX | Hiệu ứng âm thanh, âm nền | Doanh thu dưới 1 triệu USD |
| Stable Audio 3.0 Small Music | Nhạc không lời, vòng lặp | Doanh thu dưới 1 triệu USD |
| ACE-Step 1.5 Turbo | Bài hát có lời | Có (MIT) |
| MiniMax Music 3 | Bài hát có lời, khoảng 10 GB VRAM | Có điều kiện |

[Danh mục](../../docs/AUDIOCPP-CATALOG.md) còn 63 mô hình nữa. Phần lớn được ghi là chưa kiểm chứng cho đến khi có người báo lại kết quả chạy. Mỗi mô hình có giấy phép riêng, hiển thị trước khi tải. Nếu giấy phép không rõ ràng, Mirli coi mô hình đó là phi thương mại.

## Tài liệu

[Bắt đầu](../../docs/GET-STARTED.md) · [Viết prompt](../../docs/GENERATING.md) · [Studio](../../docs/STUDIO.md) · [Sách nói](../../docs/AUDIOBOOKS.md) · [Khắc phục sự cố](../../docs/TROUBLESHOOTING.md) · [Đóng góp](../../CONTRIBUTING.md)

## Giấy phép

Mirli dùng giấy phép [MIT](../../LICENSE). Các mô hình thì không ([chi tiết](../../MODEL-WEIGHTS.md)), và giấy phép của mô hình tạo ra âm thanh quyết định bạn được làm gì với nó. Chỉ nhân bản những giọng bạn được phép dùng.

Mirli trước đây có tên là Soundbox, và kho mã vẫn giữ tên đó. Tên và logo Mirli là [nhãn hiệu](../../TRADEMARK.md).

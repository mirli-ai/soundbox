<div align="center">

# Mirli

**Buat efek suara, musik, dan ucapan di komputer Anda sendiri.**

Gratis dan open source. Tanpa akun, tanpa kredit, dan bisa offline.

[Instal](#instal) · [Agen](#gunakan-dari-agen) · [Model](#model) · [Dokumentasi](#dokumentasi) · [Situs web](https://mirli.app/id/) · [Patreon](https://patreon.com/soundboxai)

[![Rilis terbaru](https://img.shields.io/github/v/release/mirli-ai/soundbox?label=release)](https://github.com/mirli-ai/soundbox/releases/latest)
[![Lisensi MIT](https://img.shields.io/badge/licence-MIT-2ea44f)](../../LICENSE)
[![Mirli MCP server](https://glama.ai/mcp/servers/mirli-ai/soundbox/badges/score.svg)](https://glama.ai/mcp/servers/mirli-ai/soundbox)
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-mirli-ai-soundbox-07cf9153/badge.svg)](https://www.tensorblock.co/mcp/servers/github-mirli-ai-soundbox-07cf9153)

<img src="../../site/public/product/app-studio.webp" alt="Studio Mirli: naskah yang dibacakan tiga suara di atas timeline berisi narasi, dialog, musik, suasana, dan efek suara" width="880">

<sub>[English](../../README.md) · [Español](README.es.md) · [Deutsch](README.de.md) · [Português (Brasil)](README.pt-br.md) · [简体中文](README.zh-cn.md) · [Français](README.fr.md) · [العربية](README.ar.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Türkçe](README.tr.md) · **Bahasa Indonesia** · [Tiếng Việt](README.vi.md) · [Polski](README.pl.md)</sub>

</div>

## Yang bisa dilakukan

- **Efek suara.** Jelaskan bahan, gerakan, dan ruangnya, lalu dapatkan file WAV. [Dengarkan](https://mirli.app/id/sfx/)
- **Musik dan lagu.** Instrumental dari sebuah gaya, atau lagu utuh dari lirik Anda. Perpanjang, buat cover, atau ulang satu bagian. [Dengarkan](https://mirli.app/id/music/)
- **Ucapan.** 45 model text-to-speech. Kloning suara dari rekaman pendek, atau [streaming ucapan](../../docs/STREAMING.md) ke game selagi dibuat.
- **Studio.** Suara, musik, suasana, dan efek di satu timeline, dengan rak efek, MIDI, dan piano roll.
- **Buku audio.** Impor buku, beri setiap tokoh suara, lalu ekspor MP3 atau M4B lengkap dengan bab.
- **Stem.** Pisahkan lagu menjadi vokal, drum, bas, dan sisanya.
- **Agen.** Claude Code, Cursor, dan klien MCP lain bisa membuat dan menyusun suara untuk Anda.

Semua yang Anda buat tetap di disk Anda, dan pustaka menyimpan prompt, model, dan seed setiap suara.

**Di rilis berikutnya** (sudah ada di `main`): menggambarkan suara dengan kata-kata, membuat loop tanpa jeda, ekspor untuk Godot, Unity, dan Unreal, serta mastering.

| | |
|---|---|
| <img src="../../site/public/product/app-sfx.webp" alt="Halaman SFX: kotak prompt di samping daftar efek suara"> | <img src="../../site/public/product/app-music.webp" alt="Halaman Music: gaya, lirik, dan tempo di samping daftar lagu"> |
| Efek suara | Musik |
| <img src="../../site/public/product/app-audiobook-cast.webp" alt="Editor buku audio: bab, paragraf dengan pembicaranya, dan daftar pemeran"> | <img src="../../site/public/product/app-voice-design.webp" alt="Suara yang digambarkan dengan kata-kata dan tiga take untuk dipilih"> |
| Buku audio | Gambarkan sebuah suara (rilis berikutnya) |

## Instal

| Sistem | Unduhan |
|---|---|
| **Windows** 10 dan 11 | [`Mirli_x.y.z_x64-setup.exe`](https://mirli.app/id/download/) |
| **macOS**, Apple silicon | [`Mirli_x.y.z_aarch64.dmg`](https://mirli.app/id/download/) |
| **macOS**, Intel | [`Mirli_x.y.z_x64.dmg`](https://mirli.app/id/download/) |
| **Linux** x64, glibc 2.35+ | [`.AppImage` atau `.deb`](https://github.com/mirli-ai/soundbox/releases/latest) |

Buka SFX, jelaskan sebuah suara, lalu tekan Generate. Model pertama diunduh saat Anda memilihnya, setelah lisensinya ditampilkan.

Aplikasi macOS sudah ditandatangani dan dinotarisasi. Installer Windows belum ditandatangani, jadi Windows meminta konfirmasi saat pertama kali dibuka ([caranya](../../docs/DESKTOP.md#installation)).

Kartu NVIDIA memakai CUDA dan Apple silicon memakai Metal. Kartu AMD dan Intel memakai CPU kecuali Anda [mengaktifkan Vulkan](../../docs/AUDIOCPP-BINARY.md#choose-a-backend). Tanpa GPU tetap bisa, tetapi klip yang biasanya butuh beberapa detik bisa butuh beberapa menit.

Anda juga bisa menjalankannya [dengan Docker](../../docs/INSTALL-DOCKER.md) atau [dari kode sumber](../../docs/INSTALL.md), atau menempelkan ini ke agen coding Anda:

```text
Install Mirli on this machine and confirm it works, following
https://github.com/mirli-ai/soundbox/blob/main/docs/INSTALL-AGENT.md
```

## Gunakan dari agen

Jalankan Mirli, lalu hubungkan Claude Code:

```bash
claude mcp add --transport http mirli http://127.0.0.1:17494/mcp
```

Sekarang minta sesuatu: "tambahkan suara pintu dibanting dan koin diambil ke game ini", atau "suarakan tiga baris ini sebagai dua tokoh". Klien lain, semua tool, dan skill ada di [panduan MCP](../../docs/MCP.md).

Ada juga [HTTP API](../../docs/API.md), dengan [rute yang kompatibel dengan OpenAI](../../docs/API-OPENAI.md) untuk ucapan dan transkripsi.

## Model

Semua model berjalan lewat [audio.cpp](../../docs/AUDIOCPP.md), jadi tidak perlu menyiapkan Python. Keempat model ini sudah diverifikasi dari awal sampai akhir dan aktif secara default:

| Model | Cocok untuk | Penggunaan komersial |
|---|---|---|
| Stable Audio 3.0 SFX | Efek suara, suasana | Pendapatan di bawah US$1 juta |
| Stable Audio 3.0 Small Music | Instrumental, loop | Pendapatan di bawah US$1 juta |
| ACE-Step 1.5 Turbo | Lagu dengan lirik | Ya (MIT) |
| MiniMax Music 3 | Lagu dengan lirik, sekitar 10 GB VRAM | Dengan syarat |

[Katalog](../../docs/AUDIOCPP-CATALOG.md) punya 63 model lagi. Kebanyakan ditandai belum terverifikasi sampai ada yang melaporkan hasilnya. Setiap model punya lisensi sendiri yang ditampilkan sebelum diunduh. Jika lisensinya tidak jelas, Mirli menganggap model itu nonkomersial.

## Dokumentasi

[Mulai](../../docs/GET-STARTED.md) · [Menulis prompt](../../docs/GENERATING.md) · [Studio](../../docs/STUDIO.md) · [Buku audio](../../docs/AUDIOBOOKS.md) · [Pemecahan masalah](../../docs/TROUBLESHOOTING.md) · [Berkontribusi](../../CONTRIBUTING.md)

## Lisensi

Mirli berlisensi [MIT](../../LICENSE). Modelnya tidak ([detail](../../MODEL-WEIGHTS.md)), dan lisensi model yang membuat sebuah suara menentukan apa yang boleh Anda lakukan dengannya. Kloning hanya suara yang boleh Anda gunakan.

Mirli dulunya bernama Soundbox, dan repositorinya tetap memakai nama itu. Nama dan logo Mirli adalah [merek dagang](../../TRADEMARK.md).

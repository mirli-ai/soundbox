<div align="center">

# Mirli

**Alternatif ElevenLabs dan Suno yang gratis, open source, dan lokal.**

Aplikasi generator efek suara AI, generator musik dan lagu AI, text-to-speech,
dan kloning suara yang menjalankan model open-weight di komputer Anda sendiri.
Susun semuanya di timeline multi-trek, streaming ucapan ke game atau agen chat,
atau biarkan Claude Code, Cursor, atau agen MCP apa pun yang mengendalikannya.
Tanpa akun, tanpa kredit, bisa offline. Berlisensi MIT.

[Unduh](#unduh) · [Fitur](#fitur) · [Untuk agen](#untuk-agen) · [Model](#model) · [Dokumentasi](#dokumentasi) · [Situs web](https://mirli.app/id/) · [Patreon](https://patreon.com/soundboxai)

[English](../../README.md) · [Español](README.es.md) · [Deutsch](README.de.md) · [Português (Brasil)](README.pt-br.md) · [简体中文](README.zh-cn.md) · [Français](README.fr.md) · [العربية](README.ar.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Türkçe](README.tr.md) · **Bahasa Indonesia** · [Tiếng Việt](README.vi.md) · [Polski](README.pl.md)

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-mirli-ai-soundbox-07cf9153/badge.svg)](https://www.tensorblock.co/mcp/servers/github-mirli-ai-soundbox-07cf9153)

[![Rilis terbaru](https://img.shields.io/github/v/release/mirli-ai/soundbox?label=release)](https://github.com/mirli-ai/soundbox/releases/latest)
[![Lisensi MIT](https://img.shields.io/badge/licence-MIT-2ea44f)](../../LICENSE)
[![Server MCP](https://img.shields.io/badge/MCP-27%20tools-6b4fbb)](../../docs/MCP.md)
[![Patreon](https://img.shields.io/badge/Patreon-support-f96854?logo=patreon&logoColor=white)](https://patreon.com/soundboxai)

<img src="../../site/public/product/app-studio.webp" alt="Studio Mirli: naskah yang dibagikan ke tiga suara, di atas timeline berisi narasi, dialog, musik latar, ambience, dan efek suara di lima jalur, dengan library di sampingnya" width="880">

</div>

> Mirli dulunya bernama Soundbox, dan repositorinya tetap memakai nama itu.
> Perintahnya `mirli` dan tool MCP-nya `mirli.*`; perintah lama `soundbox` dan
> nama tool `soundbox.*` masih berfungsi.
> Variabel lingkungannya `MIRLI_*`; nama lama `SOUNDBOX_*` masih berfungsi.

## Fitur

**Efek suara dan ambience.** Ketik bahannya, aksinya, dan ruangannya, lalu
dapatkan foley, SFX game, suara UI, dan loop ambience tanpa jeda sebagai file WAV.
[Dengarkan sampelnya](https://mirli.app/id/sfx/) · [Panduan menulis prompt](../../docs/GENERATING.md)

**Musik dan lagu.** Instrumental dan loop dari prompt gaya, atau lagu utuh
bervokal dari lirik. Perpanjang trek, buat cover dalam gaya lain, atau
repaint satu bagian. [Dengarkan treknya](https://mirli.app/id/music/)

**Text-to-speech dan kloning suara.** 45 model ucapan, dari Kokoro sampai
Chatterbox, IndexTTS 2, dan Fish Audio S2 Pro. Kloning suara dari hingga lima
klip, hasil rekaman atau unggahan, lalu simpan di Voice Lab untuk dipakai di
mana saja. Konversi suara mengubah satu rekaman menjadi suara lain.

**Streaming ucapan.** `POST /api/speak/stream` mengirim audio selagi baris
masih dibuat, sebagai server-sent events atau PCM 16-bit mentah, untuk dialog
game dan agen chat langsung. VoxCPM2 mengeluarkan audio pertama dalam sekitar
0,2 detik di RTX 5080. [Dokumentasi streaming](../../docs/STREAMING.md)

**Pemisahan stem.** Pisahkan trek apa pun menjadi vokal, drum, bass, dan sisanya
dengan model HTDemucs atau RoFormer.

**Studio multi-trek.** Timeline dengan rak efek, MIDI dan piano roll, mixdown,
dan ekspor. Tempel naskah, pasangkan suara tersimpan ke baris-barisnya, lalu
letakkan musik, ambience, dan efek di bawahnya.
[Dokumentasi studio](../../docs/STUDIO.md)

**Agen, MCP, dan API.** Server MCP dengan 27 tool untuk Claude Code, Cursor,
dan klien lain, tiga skill agen termasuk sound pass lengkap untuk game, HTTP API
lokal, serta route `/v1/audio/speech` dan `/v1/audio/transcriptions` yang
kompatibel dengan OpenAI.

**Milik Anda, di komputer Anda.** 67 model di katalog, empat sudah terverifikasi
dan aktif secara default, masing-masing dengan lisensi yang ditampilkan sebelum
diunduh. Semuanya tersimpan dalam satu file SQLite dan satu folder WAV di
`~/.mirli`. Profil memisahkan library per game atau klien. Pakai kunci
ElevenLabs atau fal Anda sendiri lewat custom endpoint jika Anda juga ingin
memakai model hosted.

<picture>
  <source media="(prefers-color-scheme: light)" srcset="site/public/product/app-dashboard-light.webp">
  <img src="../../site/public/product/app-dashboard.webp" alt="Dashboard Mirli: sidebar ikon, pintasan Studio, Music, dan SFX, deretan ubin tag, dan daftar suara terbaru dengan lencana lisensi, model, dan durasi" width="880">
</picture>

<details>
<summary><b>Tangkapan layar lainnya</b> · library, musik, efek suara, model, detail, suara</summary>
<br>

| | |
|---|---|
| <img src="../../site/public/product/app-library.webp" alt="Library: tab jenis, kotak pencarian dengan pil filter, musik, efek suara, dan ucapan dalam satu daftar dengan tag, lisensi, dan modelnya, serta pemutar di bawah yang memutar Low Tide"> | <img src="../../site/public/product/app-music.webp" alt="Halaman Music: panel Create dengan model, sakelar lirik, gaya, dan tempo, di samping tujuh trek dengan lisensi, model, dan durasinya, serta tema utama di pemutar"> |
| **Library.** Semua hasil dalam satu daftar, dengan pemutar di bagian bawah. | **Musik.** Panel Create di samping trek yang sudah dibuatnya. |
| <img src="../../site/public/product/app-sfx.webp" alt="Halaman SFX: kotak prompt dengan durasi, variasi, seed, steps, dan CFG, di samping sepuluh efek suara dari dua model dengan lencana lisensi dan durasinya"> | <img src="../../site/public/product/app-models.webp" alt="Halaman Models: paket Fast, Balanced, Quality, dan Max, masing-masing menyebut satu model untuk efek suara, musik, dan suara beserta ukurannya"> |
| **Efek suara.** Jelaskan, atur panjangnya, lalu generate. | **Model.** Empat paket, atau pilih model satu per satu. |
| <img src="../../site/public/product/app-details.webp" alt="Panel detail di sisi kanan Library: waveform Rain on tin roof dengan alat potong dan pengaturan generate-nya: model, prompt, seed, steps, dan durasi"> | <img src="../../site/public/product/app-voice-lab.webp" alt="Voice Lab: lima suara dalam bentuk kartu dan tabel dengan jenis, model, dan jumlah pembacaan masing-masing"> |
| **Detail.** Waveform, edit, dan pengaturan persis yang membuatnya. | **Voice Lab.** Suara Anda, hasil kloning atau bawaan, dan seberapa banyak masing-masing sudah membaca. |
| <img src="../../site/public/product/app-voice-new.webp" alt="Membuat suara: tiga kartu, Clone from clips, Built-in voice from a model, dan Import a voice file"> | <img src="../../site/public/product/app-voice-clone.webp" alt="Kloning suara: area unggah atau rekam untuk hingga lima klip, penghitung waktu klip, serta kolom nama, model, dan catatan"> |
| **Suara baru.** Kloning, pilih suara bawaan, atau impor. | **Kloning.** Hingga lima klip dari satu pembicara, hasil rekaman atau unggahan. |

</details>

## Unduh

[Halaman unduhan](https://mirli.app/id/download/) memilihkan installer untuk sistem Anda. Atau ambil langsung:

| Platform | Installer |
|---|---|
| **Windows** 10 dan 11 (x64) | [`Mirli_x.y.z_x64-setup.exe`](https://mirli.app/id/download/) |
| **macOS**, Apple silicon | [`Mirli_x.y.z_aarch64.dmg`](https://mirli.app/id/download/) |
| **macOS**, Intel | [`Mirli_x.y.z_x64.dmg`](https://mirli.app/id/download/) |
| **Linux** x64 (glibc 2.35+) | [`Mirli_x.y.z_amd64.AppImage` atau `.deb`](https://github.com/mirli-ai/soundbox/releases/latest) |

Installer sudah membawa runtime sendiri. Build-nya belum ditandatangani, jadi
saat pertama dibuka Anda akan diminta konfirmasi ([di mana](../../docs/DESKTOP.md#installation)).
Buka SFX, jelaskan bahannya, aksinya, dan ruangannya, lalu generate: model
pertama diunduh saat Anda memilihnya, dengan lisensinya ditampilkan lebih dulu.

| Perangkat keras | Yang bisa diharapkan |
|---|---|
| GPU NVIDIA (Windows, Linux) | CUDA. VRAM beberapa GB sudah cukup untuk model yang terverifikasi; MiniMax Music 3 butuh sekitar 10 GB. |
| GPU AMD atau Intel | Berjalan di CPU kecuali Anda menyetel `MIRLI_AUDIOCPP_BACKEND=vulkan` ([caranya](../../docs/AUDIOCPP-BINARY.md#choose-a-backend)). Vulkan belum dipastikan untuk model yang terverifikasi; laporan sangat diterima. |
| Apple silicon | Metal. |
| Tanpa GPU khusus | Bisa, tetapi lambat. Klip yang butuh beberapa detik di GPU bisa makan waktu beberapa menit di CPU. |

Docker dan menjalankan dari kode sumber (termasuk Linux arm64) ada di [Menjalankan dari kode sumber](#menjalankan-dari-kode-sumber).

### Instal dengan prompt

Tempel ini ke Claude Code, Cursor, atau Codex:

```text
Install Mirli on this machine and confirm it works, following
https://github.com/mirli-ai/soundbox/blob/main/docs/INSTALL-AGENT.md
```

Panduan itu meminta agen untuk mengecek GPU dan VRAM terlebih dahulu,
menunjukkan ukuran dan lisensi setiap model sebelum mengunduhnya, tidak pernah
menyetujui lisensi nonkomersial atas nama Anda, dan menutup dengan membuat satu
suara lalu memberi tahu Anda lokasi file WAV-nya.

## Untuk agen

Jalankan Mirli, lalu tambahkan ke klien Anda.

```bash
claude mcp add --transport http mirli http://127.0.0.1:17494/mcp
```

Cursor dan klien MCP lainnya menerima `{ "type": "http", "url": "http://127.0.0.1:17494/mcp" }`.
Lalu minta: "tambahkan suara pintu dibanting dan suara ambil koin ke game ini",
"suarakan tiga baris ini sebagai dua karakter", "buat loop layar loading 20 detik".
Agen mendapat 27 tool untuk suara, ucapan, story multi-trek, dan studio yang
sedang Anda buka, serta tiga skill: `soundbox-sfx`, `soundbox-sound-pass`, dan
`soundbox-voice-story`. Semua tool, jembatan stdio, dan skill-nya ada di
[docs/MCP.md](../../docs/MCP.md).

<img src="../../site/public/product/app-agents.webp" alt="Halaman Agents: jumlah panggilan hari ini, alamat MCP dan perintah Claude Code untuk disalin, serta tiga agen yang sudah terhubung" width="880">

## Model

Setiap model berjalan lewat [audio.cpp](../../docs/AUDIOCPP.md), runtime native, jadi
tidak ada Python yang perlu disiapkan. Sudah terverifikasi dari awal sampai
akhir dan aktif secara default:

| Model | Cocok untuk | Lisensi | Penggunaan komersial |
|---|---|---|---|
| **Stable Audio 3.0 SFX** | Efek suara, foley, ambience | Stability AI Community | ⚠️ Pendapatan di bawah $1 juta |
| **Stable Audio 3.0 Small Music** | Musik instrumental, loop | Stability AI Community | ⚠️ Pendapatan di bawah $1 juta |
| **ACE-Step 1.5 Turbo** | Lagu berlirik; extend, cover, repaint | MIT | ✅ Ya |
| **MiniMax Music 3** | Lagu berlirik, VRAM sekitar 10 GB | MiniMax-Music3 Community | ⚠️ Bersyarat |

<details>
<summary><b>63 model lain di katalog</b> · 45 text-to-speech, 6 musik, 2 SFX, 4 pemisahan stem, 5 konversi suara, 1 transkripsi</summary>
<br>

| Jenis | Jumlah | Termasuk |
|---|---|---|
| Text-to-speech | 45 | Chatterbox, Fish Audio S2 Pro, IndexTTS 2, VibeVoice, Higgs Audio v3, Qwen3-TTS, CosyVoice 3, Kokoro, dan lainnya; beberapa bisa mengkloning dari klip referensi |
| Musik | 6 | ACE-Step 1.5 Base dan XL, Stable Audio 3.0 Medium, HeartMuLa, MiniMax H3 |
| Efek suara | 2 | MiDashengLM-Gen, ControlFoley |
| Pemisahan stem | 4 | HTDemucs (4 dan 6 stem), BS-RoFormer, Mel-Band RoFormer |
| Konversi suara | 5 | RVC, Seed-VC (dua model), MioCodec, MeanVC2 |
| Transkripsi | 1 | Qwen3-ASR |

VibeVoice 1.5B, MiDashengLM-Gen, HTDemucs 6-stem, dan Chatterbox Turbo juga
sudah dijalankan dari awal sampai akhir; sisanya ditandai belum terverifikasi
sampai ada yang melaporkan. 19 model yang ditambahkan pada Oktober 2026
membutuhkan audio.cpp 0.9.2 atau yang lebih baru
(`mirli model install audiocpp` mengambil versi terbaru).

</details>

Model yang lisensinya tidak bisa dipastikan dianggap nonkomersial. Ini hanya
ringkasan, bukan nasihat hukum: baca setiap lisensi sebelum Anda merilis hasil
buatan sebuah model.

## Dibandingkan dengan layanan hosted

| | Hosted (ElevenLabs, Suno, dan sejenisnya) | Mirli |
|---|---|---|
| Berjalan di | GPU mereka | Komputer Anda |
| Biaya | Langganan atau kredit | Listrik Anda |
| Akun | Wajib | Tidak perlu |
| Model | Tertutup, disetel, konsisten | Bobot terbuka; kualitas tergantung model |
| Hak atas hasil | Ketentuan layanan mereka | Lisensi model yang membuatnya, ditampilkan sejak awal |
| Offline | Tidak | Ya, setelah bobot model diunduh |
| Agen | HTTP API | HTTP API dan server MCP |
| Kode sumber | Tertutup | MIT |

## Menjalankan dari kode sumber

<details>
<summary><b>Node, Docker, dan HTTP API</b></summary>
<br>

Membutuhkan Node 22.12 atau yang lebih baru. Tanpa Python, tanpa CUDA toolkit.

```bash
git clone https://github.com/mirli-ai/soundbox
cd soundbox
npm install
npm run dev
```

Perintah ini menjalankan server di port 17494 dan UI di <http://localhost:5174>.
`npm run dev:mock` menjalankan UI tanpa GPU atau server (lihat [CONTRIBUTING.md](../../CONTRIBUTING.md)).

**Docker.** Server dan UI web berjalan tanpa layar dalam satu container dengan
runtime audio.cpp di dalamnya. Default-nya CPU; tambahkan override CUDA untuk GPU.
Keduanya menarik image siap pakai dari GHCR (`:latest`, `:cuda`, atau versi
seperti `:v0.4.0` dan `:v0.4.0-cuda`).

```bash
docker compose up -d
docker compose -f docker-compose.yml -f docker-compose.cuda.yml up -d
```

Untuk build dari checkout, tambahkan `-f docker-compose.build.yml`
(dan `-f docker-compose.build-cuda.yml` untuk CUDA) serta `--build`; lihat
[docs/INSTALL.md](../../docs/INSTALL-DOCKER.md).

Tidak ada autentikasi kecuali Anda menyetel `MIRLI_API_TOKEN`, jadi biarkan
port tetap di localhost, atau setel token dan sajikan lewat HTTPS, lalu setel
`MIRLI_ALLOWED_HOSTS` ke nama yang Anda pakai untuk mengaksesnya. Detailnya ada
di [docs/INSTALL.md](../../docs/INSTALL-ACCESS.md#access-token).

**HTTP API.** Semua yang dilakukan aplikasi tersedia di port 17494:

```bash
curl -X POST http://127.0.0.1:17494/api/generate \
  -H 'Content-Type: application/json' \
  -d '{"model":"audiocpp-stable-audio-3-sfx","prompt":"heavy wooden door slamming in a stone corridor","duration_s":3}'
```

Job yang lama mengembalikan id beserta stream server-sent events. Semua route ada
di [docs/API.md](../../docs/API.md).

Apa pun yang punya pengaturan base URL OpenAI bisa memakai Mirli untuk ucapan:
arahkan ke `http://127.0.0.1:17494/v1` untuk `/v1/audio/speech` dan
`/v1/audio/transcriptions`. Lihat
[Route yang kompatibel dengan OpenAI](../../docs/API-OPENAI.md).

Aplikasi yang ditulis untuk ElevenLabs bisa memakai
`http://127.0.0.1:17494/elevenlabs` sebagai base URL. Lihat
[Route yang kompatibel dengan ElevenLabs](../../docs/API-ELEVENLABS.md).

</details>

## Dokumentasi

| Jika Anda ingin | Baca |
|---|---|
| Menjalankannya, atau memperbaiki masalah saat pertama dijalankan | [Menjalankan dari kode sumber](../../docs/INSTALL.md) · [Desktop](../../docs/DESKTOP.md) · [Pemecahan masalah](../../docs/INSTALL-TROUBLESHOOTING.md) |
| Menulis prompt yang direspons model-model ini | [Panduan prompt](../../docs/GENERATING.md) |
| Menyusun, me-mix, dan mengekspor | [Studio](../../docs/STUDIO.md) · [Library](../../docs/LIBRARY.md) |
| Mengendalikannya dari agen atau skrip | [MCP](../../docs/MCP.md) · [HTTP API](../../docs/API.md) |
| Menambah atau memverifikasi model | [audio.cpp](../../docs/AUDIOCPP.md) · [Berkontribusi](../../CONTRIBUTING.md) |
| Memahami bagaimana semua bagian saling terhubung | [Arsitektur](../../docs/ARCHITECTURE.md) |

## FAQ

**Bolehkah saya menjual hasil buatan saya?** Tergantung modelnya. Stable Audio
gratis selama pendapatan di bawah $1 juta, ACE-Step 1.5 berlisensi MIT, dan model
yang lisensinya belum dipastikan ditandai nonkomersial. Ketentuan setiap model
ada di kartunya di dalam aplikasi.

**Apakah saya perlu GPU?** Tidak, tetapi generate di CPU lambat. Tabel perangkat
keras di atas menjelaskan apa yang bisa diharapkan.

**Apakah bisa jalan di Mac?** Ada installer untuk Apple silicon dan Intel, dan
audio.cpp berjalan di Metal.

**Bagaimana cara menghapusnya?** Hapus aplikasinya dan `~/.mirli`. Tidak ada akun
yang perlu ditutup dan tidak ada yang pernah diunggah.

## Riwayat bintang

<a href="https://www.star-history.com/#mirli-ai/soundbox&Date">
 <picture>
   <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=mirli-ai/soundbox&type=Date&theme=dark" />
   <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=mirli-ai/soundbox&type=Date" />
   <img alt="Grafik riwayat bintang untuk mirli-ai/soundbox" src="https://api.star-history.com/svg?repos=mirli-ai/soundbox&type=Date" />
 </picture>
</a>

## Lisensi

Mirli berlisensi [MIT](../../LICENSE). Bobot modelnya tidak ([detail](../../MODEL-WEIGHTS.md)): masing-masing punya
lisensi sendiri, dan apa yang boleh Anda lakukan dengan audio hasil generate
diatur oleh lisensi model yang membuatnya. Kloning hanya suara yang sudah Anda
dapatkan izinnya. Mirli mengunduh bobot atas perintah Anda dan tidak
mendistribusikannya ulang. Contoh media di `site/public/` dibuat dengan model
pihak ketiga; asal-usulnya ada di [ASSETS.md](../../ASSETS.md).

Nama dan logo Mirli adalah merek dagang dan tidak tercakup oleh lisensi MIT.
[TRADEMARK.md](../../TRADEMARK.md) menjelaskan cara memakainya; singkatnya, silakan
membicarakan Mirli dengan bebas, dan beri fork Anda nama sendiri.

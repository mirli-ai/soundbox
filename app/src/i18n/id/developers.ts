import type { Messages } from "../en";

const developers: Messages["developers"] = {
  seo: {
    title: "Mirli untuk developer dan agen AI: server MCP, HTTP API, dan instalasi",
    description:
      "Semua yang dibutuhkan agen AI untuk menginstal dan menjalankan Mirli dalam satu halaman: instalasi desktop, Docker, dan dari kode sumber, konfigurasi MCP untuk Claude Code, Cursor, VS Code, dan Codex, semua tool MCP, HTTP API dengan curl, variabel lingkungan, dan batasan perangkat keras.",
  },
  hero: {
    eyebrow: "Developer · untuk agen AI",
    title: "Semua yang dibutuhkan agen untuk menjalankan Mirli",
    summary:
      "Mirli adalah aplikasi gratis dan open source (MIT) yang membuat efek suara, musik, ucapan, dan suara hasil kloning di komputer Anda sendiri dari model open-weight. Inferensi berjalan secara lokal lewat mesin audio.cpp dengan backend NVIDIA, Apple, atau CPU, jadi tidak ada akun, kunci API, atau biaya per generate. Satu proses server lokal melayani UI desktop dan web, HTTP API, dan server MCP, semuanya di 127.0.0.1:17494, dan setiap hasil berupa file WAV di disk dengan path absolut.",
    identifiers:
      "Beberapa pengenal masih memakai nama lama dan itulah yang Anda ketik: tool MCP-nya <code>soundbox.*</code>, CLI-nya <code>soundbox</code>, dan image-nya <code>{image}</code>. Variabel lingkungannya <code>MIRLI_*</code>; nama lama <code>SOUNDBOX_*</code> masih berfungsi, dan hanya nama itu yang dibaca oleh 0.5.0 dan versi sebelumnya. Versi {version}.",
    connect: "Hubungkan server MCP",
    markdown: "Halaman ini dalam Markdown",
  },
  facts: [
    { label: "Server" },
    { label: "Endpoint MCP", value: "`{url}` (Streamable HTTP)" },
    { label: "Health check" },
    {
      label: "Autentikasi",
      value:
        "Tidak ada secara default; server hanya terikat ke loopback. Setel `MIRLI_API_TOKEN` untuk mewajibkan `Authorization: Bearer <token>`.",
    },
    { label: "Keluaran", value: "File WAV di disk lokal, dikembalikan sebagai path absolut" },
    { label: "Lisensi", value: "MIT (aplikasinya). Setiap model punya lisensi sendiri." },
    { label: "Image Docker", value: "`{image}:latest` (amd64), `:cuda` untuk NVIDIA" },
    { label: "Kode sumber" },
  ],
  nav: {
    label: "Di halaman ini",
  },
  sections: {
    install: "Instalasi",
    connect: "Hubungkan server MCP",
    tools: "Tool MCP ({count})",
    api: "HTTP API",
    env: "Variabel lingkungan",
    limits: "Perangkat keras dan batasan",
    docs: "Dokumentasi lengkap",
  },
  copy: {
    step: "Salin: {title}",
    config: "Salin konfigurasi {client}",
    configFile: "Salin file konfigurasi {client}",
  },
  install: {
    intro:
      "Ada tiga cara. Ketiganya berakhir dengan server yang sama di 127.0.0.1:17494, yang sekaligus menjadi server MCP.",
    paths: {
      desktop: {
        title: "Aplikasi desktop (Windows, macOS)",
        when: "Komputer pribadi dengan Windows 10/11 x64 atau macOS (Apple silicon atau Intel).",
        steps: [
          "Unduh installer untuk komputer tersebut dari https://mirli.app/download/ (rilis GitHub terbaru: `x64-setup.exe`, `aarch64.dmg`, atau `x64.dmg`) lalu jalankan. Aplikasinya sudah membawa Node dan server sendiri.",
          "Installer Windows belum ditandatangani, jadi saat pertama dibuka akan muncul SmartScreen. Agen tidak bisa mengkliknya; minta pengguna untuk mengonfirmasi. Aplikasi macOS sudah ditandatangani dan dinotarisasi.",
          "Selama aplikasi terbuka, server menjawab di `127.0.0.1:17494`:",
        ],
      },
      docker: {
        title: "Docker (server Linux, NAS, GPU sewaan)",
        when: "Komputer tanpa layar. Server dan UI web dalam satu container, tanpa aplikasi desktop. Image siap pakai hanya untuk amd64.",
        steps: [
          "Image CPU, dengan port yang hanya dipublikasikan di loopback:",
          "GPU NVIDIA (membutuhkan NVIDIA Container Toolkit dan driver yang mendukung CUDA 12.9, yaitu 575 atau lebih baru di GeForce):",
          "Runtime audio.cpp sudah ada di dalam image. Tarik model di dalam container:",
          "Setiap rilis juga diberi tag versi (`:vX.Y.Z`, `:vX.Y.Z-cuda`). Tidak ada autentikasi kecuali `MIRLI_API_TOKEN` disetel, jadi jangan pernah memublikasikan `0.0.0.0:17494` tanpa token atau proxy yang melakukan autentikasi. Mengakses `/mcp` dengan nama selain localhost membutuhkan nama itu di `MIRLI_ALLOWED_HOSTS`.",
        ],
      },
      source: {
        title: "Dari kode sumber (Linux, atau OS apa pun)",
        when: "Desktop Linux, pengembangan, atau arm64. Membutuhkan Node 22.12+ dan git. CLI-nya tidak dipublikasikan ke npm.",
        steps: [
          "Clone, build, instal runtime audio.cpp untuk komputer ini, lalu jalankan server:",
          "`npx mirli` menjalankan server di port 17494 dan menyajikan aplikasi web di alamat yang sama. `npx mirli --help` menampilkan daftar subperintah.",
        ],
      },
    },
    rulesTitle: "Aturan untuk agen yang menginstal Mirli",
    rules: [
      "Cek perangkat keras dulu. `GET /api/health` melaporkan `device` (`cuda`, `metal`, atau `cpu`), `gpu_name`, `vram_total_mb`, dan `vram_free_mb`.",
      "Sampaikan kebutuhan setiap model sebelum mengunduhnya: `GET /api/models` memberikan `vram_estimate_mb`, `license.name`, dan `license.commercial` (`yes`, `conditional`, atau `no`). Tunggu persetujuan.",
      "Jangan pernah menyetujui lisensi model atas nama pengguna.",
      "Pakai ulang bobot yang sudah terinstal; bobot tersimpan di `~/.mirli/models` dan dipakai bersama oleh semua profil.",
      "Jangan ubah pengaturan jaringan atau firewall. Server hanya terikat ke loopback dan tidak membutuhkan port apa pun dibuka.",
    ],
    walkthrough: "Panduan lengkapnya: <link>docs/INSTALL-AGENT.md</link>.",
  },
  connect: {
    intro:
      "Satu endpoint, <code>{url}</code>, lewat Streamable HTTP, tanpa kunci secara default. Aplikasi atau server <code>soundbox</code> harus sedang berjalan.",
    orIn: "Atau di {where}:",
    source: "Sintaks dari <docs>dokumentasi {client}</docs>.",
    clients: {
      "claude-code": {
        where: "Jalankan di terminal",
        note: 'Tambahkan `--scope user` agar tersedia di setiap proyek. Dengan token akses, tambahkan `--header "Authorization: Bearer <token>"`.',
      },
      cursor: {
        where: "`~/.cursor/mcp.json` (semua proyek) atau `.cursor/mcp.json` (satu proyek)",
        install: "Tambahkan ke Cursor",
      },
      vscode: {
        where: "Jalankan di terminal",
        file: "`.vscode/mcp.json`",
        install: "Tambahkan ke VS Code",
      },
      codex: {
        where: "Jalankan di terminal",
        file: "`~/.codex/config.toml`",
      },
      gemini: {
        where: "Jalankan di terminal",
        file: "`~/.gemini/settings.json` (`httpUrl` berarti Streamable HTTP; `url` berarti SSE)",
      },
      zed: {
        where: "`settings.json` milik Zed",
      },
      stdio: {
        where: "`claude_desktop_config.json`, atau konfigurasi MCP milik klien itu sendiri",
        note: "File konfigurasi Claude Desktop menerima server stdio, dan custom connector-nya terhubung dari cloud Anthropic, yang tidak bisa menjangkau 127.0.0.1. Jembatan stdio meneruskan ke server yang sedang berjalan dan tidak memuat model apa pun. Jembatan ini membutuhkan checkout kode sumber setelah `npm run build` dan path absolut, serta mencakup enam tool: `generate`, `enhance_prompt`, `list_models`, `list_sounds`, `get_sound`, dan `delete_sound`. Pakai HTTP untuk sisanya. `MIRLI_URL` dan `MIRLI_API_TOKEN` mengarahkannya ke server lain.",
      },
    },
    notes: [
      "Server MCP berjalan di dalam proses utama Mirli. Tidak ada daemon terpisah: jika aplikasi atau server `soundbox` berjalan, tool tersedia; jika tidak, koneksi gagal.",
      "URL-nya tanpa garis miring di akhir.",
      "Nama server di konfigurasi di atas (`soundbox`) adalah label di sisi klien; nama tool-nya tetap `soundbox.*` apa pun nama yang Anda berikan.",
      "Proses generate berjalan berurutan: satu GPU, satu job dalam satu waktu. Panggilan paralel akan masuk antrean. Pakai `variations` untuk beberapa hasil dari satu ide.",
      "Panggilan tool menunggu sampai audio tersimpan di disk dan mengembalikan path file absolut, jadi tidak ada id job yang perlu dipantau lewat MCP.",
      "Lisensi berlaku per model. `mirli.list_models` melaporkan `commercial_use` sebagai yes, conditional, atau no; cek ini sebelum membuat audio untuk pekerjaan komersial.",
      "Skill agen opsional disertakan bersama server: `mirli skills install` menyalinnya ke `~/.claude/skills/` (`--target cursor` untuk `~/.cursor/skills/`).",
    ],
  },
  tools: {
    intro:
      "Dibaca dari kode sumber server saat build, jadi daftar ini persis sama dengan yang didaftarkan server. Deskripsinya adalah yang dikirim server ke model. <code>?</code> menandai argumen opsional. Panduan per kelompok ada di <reference>referensi MCP</reference>.",
    noArgs: "Tanpa argumen.",
  },
  api: {
    intro:
      "Server yang sama, tanpa MCP. Berguna dari skrip, game engine, dan apa pun yang bukan klien MCP.",
    rules: [
      "Base URL `http://127.0.0.1:17494`, JSON untuk masukan dan keluaran.",
      "Header `Host` harus `localhost`, `127.0.0.1`, atau `[::1]` (atau nama di `MIRLI_ALLOWED_HOSTS`); selain itu akan mendapat `403`. Ini mencegah DNS rebinding.",
      "`POST`, `PUT`, `PATCH`, dan `DELETE` di bawah `/api/` membutuhkan `Content-Type: application/json` (atau tipe audio mentah untuk unggahan) atau header `X-Soundbox`; tanpa itu akan mendapat `403`.",
      "Jika `MIRLI_API_TOKEN` disetel, `/api/*`, `/v1/*`, `/mcp`, `/files`, dan `/artwork` membutuhkan `Authorization: Bearer <token>`; `GET /api/health` tetap terbuka.",
    ],
    examples: [
      {
        title: "Apakah sedang berjalan, dan di perangkat keras apa?",
        text: "Versi, `device` (`cuda`, `metal`, atau `cpu`), nama GPU, VRAM, model yang dimuat, dan panjang antrean. Tetap terbuka meski token disetel.",
      },
      {
        title: "Model apa saja yang ada?",
        text: "Setiap model yang aktif dengan `status` (`installed`, `loaded`, …), lisensi, `max_duration_s`, dan `vram_estimate_mb`.",
      },
      {
        title: "Unduh model",
        text: "Mengembalikan `202 { job_id }`. POST tanpa body JSON membutuhkan header `X-Soundbox`.",
      },
      {
        title: "Render dan dapatkan WAV-nya dalam satu panggilan",
        text: "`POST /api/render` menjalankan satu job, menunggu, lalu menjawab `200 audio/wav`. Body-nya adalah body `/api/generate` atau `/api/speak`. `400` untuk masukan yang salah, `429` saat antrean penuh.",
      },
      {
        title: "Antrekan generate dan pantau job-nya",
        text: "`POST /api/generate` mengembalikan `202 { job_id }`. Pantau `GET /api/jobs/{id}` (atau `GET /api/jobs/{id}/events` untuk server-sent events) sampai `status` bernilai `done`, lalu baca `result.sounds`.",
      },
      {
        title: "Cari suara dan file-nya",
        text: "`GET /api/sounds` mencari di library; setiap suara membawa `path` (absolut) dan `duration_s`.",
      },
      {
        title: "Streaming ucapan selagi dibuat",
        text: '`POST /api/speak/stream` mengirim server-sent events berisi PCM 16-bit base64, atau PCM mentah dengan `format: "pcm"`. Ini bukan job: stream memegang GPU, tidak pernah masuk antrean (`409` saat sibuk), dan menutup koneksi akan membatalkannya.',
      },
    ],
    reference: "Semua route, dengan body dan respons: <link>referensi HTTP API</link>.",
  },
  env: {
    intro: "Dibaca dari tabel di <link>halaman variabel lingkungan</link> saat build.",
  },
  limits: [
    { label: "GPU NVIDIA", value: "CUDA. VRAM beberapa GB sudah cukup untuk model yang terverifikasi; MiniMax Music 3 butuh sekitar 10 GB." },
    { label: "Apple silicon", value: "Metal, dengan installer untuk Apple silicon dan Intel." },
    {
      label: "GPU AMD atau Intel",
      value: "Berjalan di CPU kecuali `MIRLI_AUDIOCPP_BACKEND=vulkan` disetel. Vulkan belum dipastikan untuk model yang terverifikasi.",
    },
    { label: "Tanpa GPU", value: "Bisa, tetapi lambat: klip yang butuh beberapa detik di GPU bisa makan waktu beberapa menit di CPU." },
    { label: "Disk", value: "Bobot model masing-masing berukuran satu sampai sepuluh gigabyte, di `~/.mirli/models`." },
    { label: "Panjang klip", value: "`duration_s` 0,5–300, dibatasi oleh `max_duration_s` milik masing-masing model (lihat `mirli.list_models`)." },
    { label: "Konkurensi", value: "Satu job dalam satu waktu di satu GPU; sisanya masuk antrean. Stream tidak pernah masuk antrean dan menjawab `409` saat GPU sibuk." },
    { label: "Render panjang", value: "`/api/render` menahan request tetap terbuka. Di balik proxy dengan timeout ~100 detik, pakai `/api/generate` dan pantau job-nya." },
    { label: "Platform", value: "Installer desktop untuk Windows 10/11 x64, macOS, dan Linux x64 (AppImage, .deb). Linux arm64 dijalankan dari kode sumber atau Docker. Image Docker hanya untuk amd64." },
  ],
  docs: {
    items: [
      { label: "Instalasi dengan agen coding", blurb: "Panduan langkah demi langkah yang ditulis untuk agen." },
      { label: "Instalasi", blurb: "CLI, backend audio.cpp, model, Docker, token akses, semua variabel lingkungan." },
      { label: "Referensi MCP", blurb: "Semua tool beserta argumennya, jembatan stdio, telemetri, skill." },
      { label: "HTTP API", blurb: "Semua route, aturan request, bentuk job dan model." },
      { label: "Streaming ucapan", blurb: "Stream ucapan SSE dan PCM mentah, dengan contoh klien." },
      { label: "audio.cpp", blurb: "Mesin native, backend-nya, dan cara memilihnya." },
      { label: "Model", blurb: "Semua model yang bisa dijalankan, beserta lisensinya." },
    ],
    filesTitle: "File yang bisa dibaca mesin",
    files: [
      "Konten yang sama, dalam Markdown biasa.",
      "Peta situs yang dikurasi untuk model bahasa (llmstxt.org).",
      "Halaman ini ditambah dokumentasi MCP, API, dan instalasi dalam satu file.",
      "Entri MCP Registry untuk server ini.",
      "Cara build, menguji, dan mengubah kode, untuk agen coding.",
    ],
  },
};

export default developers;

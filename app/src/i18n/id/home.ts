import type { Messages } from "../en";

const home: Messages["home"] = {
  seo: {
    title:
      "Mirli: alternatif ElevenLabs dan Suno yang gratis dan lokal untuk efek suara, musik, dan suara AI",
    description:
      "Alternatif ElevenLabs dan Suno yang gratis dan open source, berjalan di GPU Anda sendiri: efek suara AI, musik dengan lirik, text-to-speech, dan kloning suara. Tanpa akun, tanpa kredit, bisa offline, dengan server MCP untuk Claude Code dan Cursor.",
  },
  hero: {
    eyebrow: "Tekan putar di kartu mana pun",
    title: "Alternatif ElevenLabs dan Suno yang gratis dan open source",
    lede: "Efek suara, musik, dan suara.",
    star: "Beri bintang di GitHub",
    noGpu: "Tidak punya kartu grafis? <cloud>Gabung daftar tunggu Mirli Cloud</cloud>",
  },
  makes: {
    /** Screen-reader heading for the section; the visible text is `line`. */
    title: "Efek suara, musik, dan suara AI",
    line: "Efek suara, musik, dan suara AI, dibuat di komputer Anda sendiri.",
    /** The first three link to their pages; the rest are plain facts. */
    chips: {
      sfx: "Efek suara",
      music: "Musik",
      voices: "Suara",
      audiobooks: "Buku audio",
      gpu: "Berjalan di GPU Anda",
      offline: "Bisa offline",
      openSource: "Sumber terbuka",
    },
  },
  studio: {
    eyebrow: "Studio",
    title: "Susun semuanya di satu timeline",
    body: "Letakkan efek suara, musik, dan dialog di timeline multi-trek, tambahkan efek, lalu mixdown menjadi satu file.",
    cta: "Lihat studionya",
  },
  agents: {
    eyebrow: "Untuk agen",
    title: "Biarkan agen coding Anda membuat suaranya",
    body: "Mirli menjalankan server MCP, jadi Claude Code, Cursor, atau klien MCP apa pun bisa membuat audio dan langsung menaruh file-nya di proyek Anda. Jalankan aplikasinya, lalu ketik:",
    connect: "Hubungkan agen",
    reference: "Referensi API dan MCP",
    skills: "Atau serahkan seluruh pekerjaannya. Mirli menyertakan tiga skill agen untuk Claude Code, jadi satu kalimat seperti \"tambahkan suara ke game saya\" memberi Anda daftar suara yang dibutuhkan, masing-masing dibuat dan dipasang. Anda tinggal meninjau hasilnya. <watch>Lihat Claude Code melakukannya di game Godot</watch>.",
  },
  compare: {
    eyebrow: "Perbandingan",
    title: "Mirli atau layanan hosted",
    body: "Model terbuka menukar konsistensi dengan kepemilikan.",
    hosted: "Hosted (ElevenLabs, Suno, dan sejenisnya)",
    rows: {
      runsOn: ["Berjalan di", "GPU mereka", "Komputer Anda"],
      cost: ["Biaya", "Langganan atau kredit", "Listrik Anda"],
      models: ["Model", "Tertutup, disetel, konsisten", "Bobot terbuka; kualitas tergantung model"],
      rights: [
        "Hak atas hasil",
        "Ketentuan layanan mereka",
        "Lisensi model yang membuatnya, ditampilkan sejak awal",
      ],
      offline: ["Offline", "Tidak", "Ya, setelah bobot model diunduh"],
      source: ["Kode sumber", "Tertutup", "MIT"],
    },
    note: "Setiap layanan hosted berbeda dan ketentuannya bisa berubah, jadi ini perbandingan secara umum. Jika Anda ingin satu suara yang sudah disetel tanpa repot instalasi, layanan hosted lebih cocok.",
  },
  faq: {
    eyebrow: "FAQ",
    title: "Pertanyaan",
    more: "Selengkapnya ada di <docs>dokumentasi</docs> dan di <models>halaman model</models>.",
    items: {
      free: {
        question: "Benar-benar gratis?",
        answer:
          "Aplikasinya berlisensi MIT. Tidak ada akun dan tidak ada meteran kredit. Bobot model terpisah: masing-masing punya lisensi sendiri, beberapa melarang penggunaan komersial, dan lisensinya ditampilkan sebelum Anda mengunduh.",
      },
      gpu: {
        question: "Apakah saya perlu GPU?",
        answer:
          "VRAM beberapa GB sudah cukup untuk model yang terverifikasi, sedangkan MiniMax Music 3 butuh sekitar 10 GB. Tanpa GPU khusus, aplikasi tetap jalan tetapi lambat: klip yang butuh beberapa detik di GPU bisa makan waktu beberapa menit di CPU.",
      },
      offline: {
        question: "Bisakah dipakai offline?",
        answer:
          "Bisa, setelah bobot model diunduh. Proses generate berjalan di komputer Anda dan tidak ada yang diunggah. Satu-satunya permintaan yang dibuatnya sendiri adalah pengecekan versi baru setiap hari, yang hanya mengirim versi dan platform. Anda bisa mematikannya di Settings.",
      },
      commercial: {
        question: "Bolehkah hasilnya dipakai untuk proyek komersial?",
        answer:
          "Itu ditentukan oleh lisensi model yang membuat suaranya, bukan oleh aplikasinya. Halaman Models menampilkan setiap lisensi sebelum Anda mengunduh, dan model yang lisensinya tidak bisa dipastikan dianggap nonkomersial. Ini bukan nasihat hukum: baca lisensinya sebelum Anda merilis karya.",
      },
      mac: {
        question: "Apakah bisa jalan di Mac?",
        answer:
          "Ada installer untuk Mac Apple silicon dan Intel, serta untuk Windows 10 dan 11. Installer Linux juga tersedia, sebagai AppImage atau .deb.",
      },
      models: {
        question: "Model apa saja yang bisa dijalankan?",
        answer:
          "Empat model sudah diverifikasi dari awal sampai akhir dan aktif secara default: Stable Audio 3.0 SFX, Stable Audio 3.0 Small Music, ACE-Step 1.5 Turbo, dan MiniMax Music 3. 63 lainnya bisa diaktifkan dari halaman Models, dan lisensi masing-masing ditampilkan sebelum Anda mengunduhnya.",
      },
      renamed: {
        question: "Bukankah dulu namanya Soundbox?",
        answer:
          "Benar. Mirli dulunya Soundbox: aplikasi yang sama dengan nama baru. Instalasi, pengaturan, dan library yang sudah ada tetap berjalan seperti biasa, sementara perintah soundbox, tool MCP soundbox.*, dan repositori GitHub untuk sementara masih memakai nama lama.",
      },
    },
  },
  download: {
    eyebrow: "Unduh",
    title: "Unduh Mirli",
    body: "Satu installer untuk Windows atau macOS. Model diunduh di dalam aplikasi saat pertama kali Anda memilihnya. Build-nya belum ditandatangani, jadi saat pertama dibuka Anda akan diminta konfirmasi.",
    agentLabel: "Atau biarkan agen Anda yang menginstalnya",
    agentPrompt: "Instal Mirli di komputer ini dan pastikan berjalan, dengan mengikuti",
    readme: "Baca README",
    guide: "Panduan instalasi",
  },
  cloud: {
    eyebrow: "Mirli Cloud · Segera hadir",
    title: "Tidak punya kartu grafis? Pakai Mirli Cloud",
    body: "Modelnya kami jalankan untuk Anda. Buat efek suara, musik, dan suara dari browser atau aplikasi Mirli, dan bayar hanya untuk yang Anda buat. Gabung daftar tunggu dan kami akan mengirim email sekali saja, saat layanan dibuka.",
    cta: "Gabung daftar tunggu",
  },
  footer: {
    licenceLead: "Mirli berlisensi MIT. Bobot modelnya tidak.",
    licence:
      "Setiap model punya lisensi sendiri dan beberapa melarang penggunaan komersial. Mirli mengunduh bobot dari Hugging Face atas perintah Anda dan tidak mendistribusikannya ulang. Apa yang boleh Anda lakukan dengan suara hasil generate diatur oleh lisensi model yang membuatnya.",
    label: "Footer",
    elsewhere: "Tautan lain",
    waitlist: "Daftar tunggu Mirli Cloud",
    models: "Model & lisensi",
    api: "API & MCP",
    press: "Kit pers",
    investors: "Investor",
    privacy: "Privasi",
    install: "Instalasi",
    guides: "Panduan",
    elevenlabs: "Alternatif ElevenLabs",
    suno: "Alternatif Suno",
    sfx: "Generator efek suara",
    gameAudio: "Audio game",
    games: "Audio gratis untuk game",
    voiceovers: "Text-to-speech dan kloning",
    languages: "Bahasa",
  },
};

export default home;

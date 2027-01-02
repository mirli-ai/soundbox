import type { Messages } from "../en";

const models: Messages["models"] = {
  seo: {
    title: "Model audio open-weight: spesifikasi dan lisensi | Mirli",
    description:
      "{total} model audio open-weight untuk efek suara, musik, ucapan, dan pemisahan stem, dijalankan secara lokal lewat audio.cpp tanpa Python. Temuan lisensi untuk masing-masing, lengkap dengan sumbernya.",
  },
  title: "Semua model yang bisa dijalankan Mirli",
  lede: "Mirli tidak melatih model. Mirli menjalankan {total} model open-weight buatan orang lain (efek suara, musik, ucapan, dan pemisahan stem) di komputer Anda sendiri lewat audio.cpp. Halaman ini mencatat temuan dari pembacaan lisensi setiap model, dengan tautan ke setiap sumber yang dirujuk.",
  stats: {
    total: "model di katalog",
    listed: "aktif secara default; sisanya opt-in",
    nonCommercial: "nonkomersial: hasilnya tidak boleh Anda jual",
    unconfirmed: "dengan lisensi yang belum dipastikan",
  },
  install: "Instal Mirli",
  whatIs: "Apa itu Mirli",
  footer:
    "Kategori: {categories}. Setiap entri tertaut ke repositori dan lisensi model itu sendiri. Periksa sumber utama tersebut sebelum Anda mengandalkan ringkasan di sini.",
  categories: {
    sfx: {
      label: "Efek suara",
      blurb: "Text-to-audio untuk foley, benturan, dan ambience, tujuan awal Mirli dibuat.",
    },
    music: {
      label: "Musik",
      blurb:
        "Text-to-music, sebagian bisa diberi lirik, sebagian bisa memperpanjang atau merender ulang klip yang sudah Anda punya.",
    },
    voice: {
      label: "Suara",
      blurb:
        "Text-to-speech dan konversi suara. Lisensi di sini paling ketat di seluruh katalog, dan soal izin pemilik suara paling tajam.",
    },
    utility: {
      label: "Utilitas",
      blurb: "Bukan generator. Model ini memisahkan audio yang sudah Anda punya menjadi stem.",
    },
  },
  status: {
    optIn: {
      label: "Opt-in",
      title: "Sudah masuk katalog, tetapi tersembunyi sampai Anda mengaktifkannya di Settings.",
    },
    verified: {
      label: "Sudah dijalankan",
      title:
        "Seseorang di sini sudah menjalankan model ini dari awal sampai akhir lewat Mirli. Ini bukan klaim soal kualitas atau lisensi.",
    },
    untested: {
      label: "Belum diuji di sini",
      title: "Dicatat dari kartu model dan loader-nya, tetapi belum pernah dijalankan dari awal sampai akhir di sini.",
    },
  },
  licence: {
    yes: { label: "Penggunaan komersial diizinkan", short: "Komersial OK" },
    conditional: { label: "Penggunaan komersial: berlaku syarat", short: "Bersyarat" },
    no: { label: "Hanya nonkomersial", short: "Nonkomersial" },
    unknown: { label: "Ketentuan belum dipastikan", short: "Belum pasti" },
  },
  engine: {
    title: "Semua model di sini berjalan lewat audio.cpp",
    about:
      "<repo>audio.cpp</repo> adalah mesin inferensi C++ berbasis ggml (padanan llama.cpp untuk audio) dengan backend CUDA, HIP/ROCm, Metal, Vulkan, dan CPU. Mesin ini berlisensi Apache-2.0, proyek independen yang menjadi fondasi Mirli.",
    noPython:
      "Konsekuensi praktisnya adalah alasan utama daftar ini terlihat seperti sekarang: <strong>tidak ada Python di jalur inferensi</strong>. Tidak ada versi torch yang dikunci per model, tidak ada virtualenv per model, tidak ada wheel CUDA yang harus dicocokkan dengan driver Anda. Satu binary native, satu file GGUF terkuantisasi per model, dan menambah model cukup dengan entri katalog, bukan pohon dependensi baru. Itulah sebabnya daftar sepanjang ini masih bisa dirawat.",
    github: "audio.cpp di GitHub",
    gguf: "Konversi GGUF di Hugging Face",
    howMirli: "Cara Mirli menjalankannya",
  },
  licenceNote:
    "Detail lisensi di halaman ini adalah ringkasan dari dokumen sumber yang ditautkan, terakhir dicek {date}. Ini bukan nasihat hukum, dan Mirli tidak berafiliasi dengan pembuat model mana pun: bobot diunduh dari Hugging Face dengan akun dan ketentuan milik pengguna sendiri. Nama perusahaan dan model menunjukkan siapa pemilik karyanya, dan merupakan milik pemiliknya masing-masing. Teks lisensi yang ditautkan adalah acuan resmi; penggunaan komersial harus dicek terhadapnya, per model, sebelum apa pun dirilis.",
  taglines: {
    "stable-audio-3-sfx":
      "Model efek suara default: stereo 44,1kHz, delapan langkah, VRAM sekitar 2,5 GB.",
    "stable-audio-3-small-music":
      "Loader dan kebutuhan yang sama dengan model SFX, tetapi di-fine-tune untuk musik.",
    "ace-step":
      "Menghasilkan vokal bernyanyi. Didistilasi untuk sampling dengan sedikit langkah, dan satu-satunya model dalam daftar yang bisa extend, cover, dan repaint.",
    "minimax-music3":
      "Bisa diberi lirik, VRAM ~10 GB, dan satu-satunya entri yang memuat paket berisi lima komponen.",
    "ace-step-base":
      "Model asal turbo didistilasi. Lebih lambat, butuh guidance lebih tinggi, batas kualitas lebih tinggi.",
    "ace-step-xl-turbo": "Ukuran XL dari ACE-Step 1.5, tetap delapan langkah per render.",
    "stable-audio-3-medium":
      "Saudara 2B dari model Small: VRAM dua kali lipat, loader sama, lisensi sama.",
    heartmula: "Generasi musik Apache-2.0. Belum dijalankan di sini.",
    "minimax-h3":
      "VRAM ~36 GB, dan lisensi yang secara eksplisit mengecualikan AS, UE, Inggris, dan Korea Selatan.",
    "htdemucs-sep": "Empat stem: vokal, drum, bass, lainnya. Kode MIT, bobot khusus riset.",
    "bs-roformer-sep":
      "Kode referensi MIT. Lisensi checkpoint-nya tidak dinyatakan di mana pun di upstream.",
    "mel-band-roformer-sep":
      "Saudaranya untuk pemisahan vokal. Diberi tag MIT oleh pembuatnya, tetapi hanya sebagai metadata repo.",
    vibevoice: "Berlisensi MIT, hingga sepuluh menit ucapan.",
    kokoro: "49 suara bawaan, unduhan 190 MB, Apache-2.0. Tanpa kloning.",
    chatterbox: "MIT murni, tanpa batas pendapatan, tanpa gerbang akses.",
    "fish-audio": "Hanya untuk riset dan nonkomersial. Penggunaan komersial butuh perjanjian tertulis.",
    "index-tts2":
      "Repo Hugging Face-nya tidak menyatakan lisensi. Anggap perjanjian bilibili yang berlaku.",
    "index-tts2-5": "Penggunaan komersial boleh selama di bawah 100 juta pengguna bulanan atau pendapatan RMB 1 miliar.",
    "higgs-audio-tts":
      "Nonkomersial secara default, dengan pengecualian yang membolehkan kreator memonetisasi jika mencantumkan kredit.",
    vevo2: "Kode MIT, bobot CC-BY-NC-ND. Yang Anda jalankan adalah bobotnya, jadi nonkomersial.",
    "neutts-2e":
      "Dua sumber menyebut dua lisensi berbeda. Halaman ini mengikuti yang lebih ketat: batas pendapatan $5 juta.",
    "supertonic-3": "VRAM ~800 MB, berlisensi Open RAIL-M dengan batasan penggunaannya.",
    dramabox: "VRAM ~21 GB, batas pendapatan $10 juta, dan hasilnya tidak boleh dipakai untuk melatih model.",
    omnivoice: "Kode Apache-2.0, bobot CC-BY-NC. Nonkomersial.",
    "seed-vc": "Satu-satunya entri copyleft di sini: GPL-3.0 untuk kode maupun bobotnya.",
    rvc: "MIT untuk kode dan bobot. Komponen bawaan tidak dicek terpisah.",
    "miocodec-vc": "VRAM ~700 MB. MIT. Di upstream, ini sebuah codec.",
    "confucius4-tts": "Apache-2.0, 14 bahasa, kloning suara, dan tanpa klausul izin.",
    "inflect-micro-v2": "9,36 juta parameter, ~400 MB, satu suara sintetis tetap. Apache-2.0.",
    voxcpm2: "Apache-2.0 untuk bobot dan kode, dan kartunya menyatakan penggunaan komersial boleh.",
    "moss-tts-local": "Separuh 4B dari pasangan OpenMOSS. Apache-2.0, VRAM ~8,6 GB.",
    "moss-tts-nano": "100 juta parameter, VRAM ~600 MB, Apache-2.0 yang sama dengan saudara 4B-nya.",
    miotts: "Apache-2.0 di atas basis Apache-2.0, jadi tidak ada batasan turunan.",
    "irodori-tts-500m-v3": "Irodori versi ringkas: MIT, VRAM ~1,5 GB.",
    "irodori-tts-600m-v3-voicedesign":
      "Jelaskan suaranya dengan kata-kata; tanpa perlu klip. MIT, dan diberi watermark.",
    "irodori-tts-v4-small": "Irodori terbaru yang tersedia di sini. Kartunya merujuk ke versi yang lebih baru.",
    "dots-tts-soar": "Apache-2.0 tanpa gerbang akses, salah satu dari tiga varian dots.tts di sini.",
    "dots-tts-mf": "Apache-2.0, dengan teks lisensi yang ditautkan dari kartunya.",
    "dots-tts-edit": "Saudara-saudaranya Apache-2.0. Yang ini menyatakan 'other' tanpa menyebut apa pun.",
    "qwen3-tts-0-6b-base": "Qwen3 TTS versi kecil. Apache-2.0, tanpa gerbang akses, ~2,5 GB.",
    "qwen3-tts-1-7b-base": "Model dasar Qwen3 TTS yang lebih besar. Apache-2.0, tanpa gerbang akses, ~3,3 GB.",
    "qwen3-tts-1-7b-customvoice":
      "Mengkloning suara dari referensi. Apache-2.0, tanpa klausul izin.",
    "qwen3-tts-1-7b-voicedesign": "Jelaskan suaranya dengan teks; tanpa kloning. Apache-2.0, tanpa gerbang akses.",
    "pocket-tts":
      "26 pembicara bernama, bobot CC-BY-4.0, dan lisensi terpisah untuk setiap suara.",
    "pocket-tts-german": "Paket bahasa Jerman. Lisensi bobot sama, catatan per suara sama.",
    "pocket-tts-italian": "Paket bahasa Italia. Lisensi bobot sama, catatan per suara sama.",
    "pocket-tts-portuguese":
      "Paket bahasa Portugis. Lisensi bobot sama, catatan per suara sama.",
    "pocket-tts-spanish": "Paket bahasa Spanyol. Lisensi bobot sama, catatan per suara sama.",
  },
};

export default models;

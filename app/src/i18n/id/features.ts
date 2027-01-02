/** Strings for the feature pages (site/src/features/). */
export default {
  shared: {
    next: "Hadir di versi berikutnya",
    notYet: "Unduhan saat ini belum memuat fitur ini.",
    guide: "Baca panduan",
    questions: "Pertanyaan",
    more: "Lainnya",
    loading: "Memuat",
    failed: "Suara gagal dimuat. Coba lagi.",
  },
  voiceDesign: {
    link: "Deskripsikan suara",
    seo: {
      title: "Desain suara AI: deskripsikan, lalu dengarkan | Mirli",
      description:
        "Tulis seperti apa suara seseorang dan dengarkan tiga suara yang cocok. Simpan yang Anda suka dan pakai di mana saja di Mirli. Gratis, open source, di komputer Anda.",
    },
    title: "Deskripsikan suara",
    lede: "Tulis seperti apa suara seseorang. Mirli membacakan satu kalimat dengan tiga suara berbeda, lalu Anda menyimpan yang Anda suka.",
    demo: "Lima suara yang kami minta",
    takes: "Satu deskripsi, tiga take",
    take: "Take {n}",
    note: "Ini take asli dari VoxCPM2. Kami memilih satu dari tiga untuk setiap deskripsi dan menyamakan volumenya.",
    steps: {
      title: "Cara membuatnya",
      items: [
        "Di Voice Lab, buka Describe lalu tulis usia, nada, tempo, dan suasana yang Anda inginkan.",
        "Putar ketiga take. Kalau tidak ada yang cocok, ganti satu kata dan coba lagi.",
        "Beri nama yang Anda suka lalu simpan. Anda bisa memilihnya setiap kali Mirli meminta suara.",
      ],
    },
    questions: [
      {
        question: "Model apa saja yang bisa?",
        answer:
          "Yang sudah kami uji adalah VoxCPM2. Model ini berbicara dalam 30 bahasa dan terus membaca dengan suara buatannya. Qwen3 TTS VoiceDesign mencakup 10 bahasa, dan model Irodori VoiceDesign untuk bahasa Jepang.",
      },
      {
        question: "Bolehkah suaranya dipakai untuk sesuatu yang saya jual?",
        answer: "Dengan VoxCPM2, boleh. Lisensinya Apache 2.0, yang mengizinkan penggunaan komersial. Model lain punya ketentuan sendiri, tercantum di halaman masing-masing.",
      },
      {
        question: "Apakah agen coding saya bisa melakukannya?",
        answer: "Bisa. Lewat alat mirli.design_voice di MCP, atau POST /api/voices/design kalau Anda menulis kode sendiri.",
      },
    ],
    links: { voices: "Dengarkan suara bawaan" },
  },
  loops: {
    link: "Loop mulus",
    seo: {
      title: "Loop mulus untuk efek suara dan suasana | Mirli",
      description:
        "Buat suara hujan, mesin, dan ruangan yang berulang tanpa jeda. Bandingkan loop dengan take biasa, lalu buat sendiri gratis di komputer Anda.",
    },
    title: "Loop tanpa jeda",
    lede: "Hujan, mesin, api di ruangan sebelah. Nyalakan Loop dan akhir suara menyambung ke awalnya, jadi bisa diputar selama yang Anda perlukan.",
    demo: {
      sound: "Suara",
      setting: "Pengaturan loop",
      on: "Loop nyala",
      off: "Loop mati",
    },
    sounds: {
      campfire: "Api unggun",
      engine: "Ruang mesin",
      rain: "Hujan",
      cave: "Gua",
    },
    note: "Prompt-nya sama, dan keduanya diputar berulang. Saat Loop mati, terdengar suara meredup lalu mulai lagi.",
    steps: {
      title: "Cara membuatnya",
      items: [
        "Buka tab SFX dan deskripsikan suara yang terus berjalan, misalnya angin atau mesin.",
        "Atur durasi 2 detik atau lebih, lalu klik Loop.",
        "Buat suaranya, lalu klik Repeat this sound di pemutar untuk mendengarnya berputar.",
      ],
    },
    questions: [
      {
        question: "Apakah loop-nya jalan di game engine saya?",
        answer:
          "File WAV membawa titik loop, dan engine yang membacanya akan mengulang suara itu setelah diimpor. Di Godot 4, biarkan Loop Mode pada Detect From WAV saat impor.",
      },
      {
        question: "Kenapa panjang loop saya berbeda dari yang diminta?",
        answer: "Mirli mencari titik tempat akhir paling pas bertemu awal, jadi hasilnya bisa sedikit lebih pendek atau lebih panjang. Di sini kami meminta 8 detik hujan dan mendapat 7.",
      },
      {
        question: "Bisakah suara yang sudah saya punya dijadikan loop?",
        answer: "Bisa. Seret di atas bentuk gelombangnya lalu klik Set loop untuk menandai bagian yang diulang. Ini hanya menandai. Sambungannya tidak dihaluskan.",
      },
    ],
    links: { sfx: "Jelajahi efek suara", library: "Pustaka suara gratis" },
  },
  mastering: {
    link: "Master lagu",
    seo: {
      title: "Mastering gratis di komputer Anda sendiri | Mirli",
      description:
        "Dengarkan satu lagu dengan tiga master, hangat, seimbang, dan cerah, semuanya sama keras. Lalu master mix Anda di komputer sendiri, tanpa mengunggah apa pun.",
    },
    title: "Master sebuah lagu",
    lede: "Pilih karakter suara dan seberapa keras hasilnya. Mirli membuat salinan yang sudah di-master dan membiarkan mix Anda apa adanya.",
    demo: {
      song: "Lagu lampu teras",
      version: "Versi",
    },
    versions: {
      original: { name: "Mix Anda", does: "Lagu seperti saat dihasilkan." },
      warm: { name: "Warm", does: "Nada rendah lebih penuh, nada tinggi lebih lembut, kompresi lebih tegas." },
      balanced: { name: "Balanced", does: "Kompresi ringan dan sedikit lebih lebar. Dekat dengan mix." },
      bright: { name: "Bright", does: "Lebih banyak nada tinggi, stereo lebih lebar, nada rendah sedikit lebih ramping." },
    },
    note: "Di sini keempatnya diputar sama keras, jadi yang Anda bandingkan adalah suaranya, bukan volumenya. Lagunya kami buat di Mirli dengan ACE-Step 1.5.",
    steps: {
      title: "Cara melakukannya",
      items: [
        "Buka menu sebuah suara dan pilih Master.",
        "Pilih Warm, Balanced, atau Bright, lalu tingkat kerasnya: rendah, sedang, atau tinggi.",
        "Beralih antara asli dan master saat diputar. Studio punya pilihan yang sama di bawah Export.",
      ],
    },
    questions: [
      {
        question: "Seberapa keras sebaiknya?",
        answer:
          "Sedang menargetkan -14 LUFS, rendah -16, dan tinggi -11. Apa pun pilihannya, true peak tetap di -1 dBTP atau lebih rendah.",
      },
      {
        question: "Apakah ini AI?",
        answer: "Bukan. Ini equalizer, kompresor, pengatur lebar stereo, dan limiter yang sudah diatur. Semuanya berjalan di komputer Anda dan tidak ada yang diunggah.",
      },
      {
        question: "Apakah ini memperbaiki mix yang buruk?",
        answer: "Tidak. Kalau vokalnya terlalu pelan, ubah dulu mix-nya. Untuk lagu yang sudah jadi, Anda bisa memisahkannya menjadi stem dan menyeimbangkannya lagi.",
      },
    ],
    links: { stems: "Mix stem sebuah lagu", music: "Dengarkan musik buatan Mirli" },
  },
  stems: {
    link: "Mix stem sebuah lagu",
    seo: {
      title: "Mixer stem: keraskan atau pelankan vokal | Mirli",
      description:
        "Pisahkan lagu menjadi stem, lalu atur volume masing-masing, bisukan, atau putar sendiri. Coba mixer-nya di halaman ini. Gratis, di komputer Anda.",
    },
    title: "Mix stem sebuah lagu",
    lede: "Pisahkan lagu, lalu pelankan vokalnya, bisukan, atau dengarkan vokalnya saja. Simpan mix-nya kalau sudah pas.",
    demo: {
      song: "Lagu lampu teras",
      vocals: "Vokal",
      instrumental: "Instrumental",
      volume: "Volume: {stem}",
      mute: "Bisu",
      solo: "Solo",
    },
    note: "Lagu ini kami buat di Mirli dengan ACE-Step 1.5 dan kami pisahkan dengan Mel-Band RoFormer.",
    steps: {
      title: "Cara melakukannya",
      items: [
        "Buka sebuah trek dan klik Split into stems.",
        "Di bawah Stems, tekan putar lalu atur volume, bisu, dan solo untuk masing-masing.",
        "Klik Save this mix untuk suara baru, atau Download stems untuk zip berisi semua bagian.",
      ],
    },
    questions: [
      {
        question: "Apa yang bisa dilakukan di versi sekarang?",
        answer: "Versi ini memisahkan lagu dan memutar semua stem bersamaan, dan masing-masing bisa dibisukan. Yang baru adalah volume, solo, menyimpan mix, dan unduhan zip.",
      },
      {
        question: "Berapa stem yang saya dapat?",
        answer:
          "Tergantung modelnya. Mel-Band RoFormer memisahkan vokal dari yang lainnya. HTDemucs memberi vokal, drum, bass, dan lainnya, tetapi bobotnya khusus untuk riset.",
      },
      {
        question: "Bolehkah memakai lagu apa saja?",
        answer: "Pakai lagu Anda sendiri, atau lagu yang Anda punya izin untuk mengolahnya. Memisahkan lagu tidak memberi Anda hak apa pun atasnya.",
      },
    ],
    links: { splitter: "Pemisah tengah dan samping gratis di browser", mastering: "Master lagu" },
  },
  gameExport: {
    link: "Ekspor untuk game engine",
    seo: {
      title: "Ekspor suara untuk Godot, Unity, dan Unreal | Mirli",
      description:
        "Dengarkan empat suara game, lihat cara Mirli mengekspornya untuk Godot, Unity, Unreal, web, dan seluler, lalu unduh filenya untuk dicoba di proyek Anda.",
    },
    title: "Suara siap pakai untuk engine Anda",
    lede: "Pilih engine dan Mirli mengekspor suara Anda dalam format yang mudah diimpornya, dengan nama file yang sesuai. Unduh satu paket dan coba di proyek Anda.",
    demo: {
      preset: "Preset ekspor",
      web: "Web",
      mobile: "Seluler",
      mono: "mono",
      stereo: "kanal sama seperti aslinya",
      ffmpeg: "perlu ffmpeg",
      download: "Unduh file {preset}",
    },
    note: "Setiap zip persis seperti yang diekspor Mirli, dengan manifest.json yang mencantumkan semua file. Suaranya kami buat dengan Stable Audio 3.",
    steps: {
      title: "Cara melakukannya",
      items: [
        "Di pustaka, saring daftar sampai tersisa suara yang Anda mau lalu klik Export.",
        "Pilih preset dan ubah apa pun yang Anda suka.",
        "Klik Export. Semua file masuk ke satu folder baru.",
      ],
    },
    questions: [
      {
        question: "Dari mana pengaturannya?",
        answer:
          "Sebagian besar dari manual engine itu sendiri. Manual Godot menyarankan WAV untuk efek pendek dan menyebut sebagian besar bisa mono, dan manual Unreal menyarankan file 16-bit.",
      },
      {
        question: "Bisakah preset diubah?",
        answer: "Bisa. Ubah pengaturannya di jendela ekspor lalu simpan sebagai preset Anda sendiri.",
      },
      {
        question: "Bagaimana dengan musik?",
        answer: "Ada preset Godot kedua untuk musik. Preset ini menulis OGG Vorbis dan mempertahankan trek stereo tetap stereo.",
      },
      {
        question: "Apakah saya perlu memasang hal lain?",
        answer: "Hanya untuk file MP3 dan OGG, yaitu preset Web, Seluler, dan musik Godot. Mirli menulisnya dengan ffmpeg, yang tidak disertakan. WAV langsung bisa dipakai.",
      },
      {
        question: "Apakah loop saya tetap berulang?",
        answer: "File yang diekspor tidak menyimpan titik loop. Untuk loop, unduh WAV suara itu dari pustaka.",
      },
    ],
    links: { loops: "Buat loop mulus", games: "Mirli untuk pembuat game" },
  },
};

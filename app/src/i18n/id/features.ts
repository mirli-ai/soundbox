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
};

import type { Messages } from "../en";

const music: Messages["music"] = {
  seo: {
    title: "Generator musik AI gratis: lagu dan instrumental | Mirli",
    description:
      "Buat instrumental dan lagu berlirik dari prompt teks. Mirli adalah generator musik AI gratis dan open source. Dengarkan {count} trek utuh, dari country dan reggaeton hingga K-pop dan drift phonk, lengkap dengan prompt persis di balik masing-masing.",
    breadcrumb: "Musik",
  },
  rail: {
    music: "Musik",
    genres: "Genre",
    links: {
      overview: "Ikhtisar",
      library: "Pustaka",
      craft: "Cara menulis prompt",
    },
    cta: {
      title: "Buat sendiri",
      body: "Setiap prompt di sini bebas Anda salin, ubah, dan render ulang.",
      action: "Buka generator",
    },
  },
  player: {
    play: "Putar {title}",
    pause: "Jeda {title}",
    copyCurrent: "Salin prompt trek ini",
  },
  hero: {
    eyebrow: "Gratis · Open source · Berjalan di komputer Anda",
    title: "Generator musik AI gratis",
    lede:
      "Deskripsikan sebuah trek dan dapatkan instrumental, atau lagu utuh yang menyanyikan lirik Anda. Setiap contoh disertai prompt yang membuatnya.",
    generate: "Buat sendiri",
    browse: "Jelajahi pustaka",
  },
  listen: {
    title: "Dengarkan",
    all: { other: "Semua {count} trek" },
    madeWith: "Dibuat dengan {models}.",
  },
  genres: {
    title: "Jelajahi menurut genre",
  },
  how: {
    title: "Cara kerjanya",
    more: "Cara menulis prompt",
    steps: {
      describe: {
        label: "Deskripsikan",
        body: "Genre, instrumen, tempo, dan suasana, dengan kata-kata biasa.",
      },
      lyrics: {
        label: "Tambahkan lirik",
        body: "Opsional. Tandai verse dan chorus, lalu model akan menyanyikannya.",
      },
      render: {
        label: "Render",
        body: "Di komputer Anda sendiri, gratis, tanpa akun dan tanpa tagihan per trek.",
      },
    },
  },
  faq: {
    title: "Pertanyaan",
    items: {
      free: {
        question: "Benarkah gratis?",
        answer:
          "Ya. Mirli berlisensi MIT dan model musiknya berjalan di komputer Anda sendiri, jadi tidak ada akun, langganan, atau sistem kredit.",
      },
      commercial: {
        question: "Bisakah musiknya saya pakai secara komersial?",
        answer:
          "Tergantung model yang me-render-nya, dan setiap trek mencantumkan modelnya. ACE-Step 1.5 berlisensi MIT, tanpa batas pendapatan. Stable Audio 3.0 Small Music gratis untuk penggunaan komersial selama pendapatan tahunan di bawah USD $1M.",
      },
      vocals: {
        question: "Bisakah lirik saya dinyanyikan?",
        answer:
          "Bisa. ACE-Step 1.5 dan MiniMax-Music3 menerima lembar lirik lalu menyanyikannya. Lagu-lagu di sini dinyanyikan dalam bahasa Inggris, Spanyol, Portugis, dan Korea.",
      },
      hardware: {
        question: "Perangkat keras apa yang saya butuhkan?",
        answer:
          "Stable Audio 3.0 Small Music butuh sekitar 2.4 GB memori video dan ACE-Step 1.5 Turbo sekitar 7.1 GB. Model XL butuh sekitar 14 GB. Setiap model juga bisa berjalan di prosesor, tetapi lebih lambat.",
      },
    },
  },
  closing: {
    body: "Buat yang berikutnya sendiri.",
    download: "Unduh Mirli",
  },
};

export default music;

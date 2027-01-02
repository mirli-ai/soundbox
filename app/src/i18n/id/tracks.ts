import type { Messages } from "../en";

const tracks: Messages["tracks"] = {
  player: {
    position: "Posisi",
    positionValue: "{time} dari {duration}",
    play: "Putar {title}",
    pause: "Jeda {title}",
    nowPlaying: "Sedang diputar",
    closePlayer: "Tutup pemutar",
    previous: "Sebelumnya",
    next: "Berikutnya",
  },
  rail: {
    label: "Di halaman ini",
  },
  shelf: {
    back: "Gulir mundur",
    forward: "Gulir maju",
    backNamed: "Gulir {title} mundur",
    forwardNamed: "Gulir {title} maju",
  },
  voices: {
    search: "Cari suara",
    filters: "Filter",
    count: "{shown} dari {total} suara",
    none: "Tidak ada suara yang cocok",
    clear: "Hapus filter",
  },
  samples: {
    placeholder: "Placeholder",
    placeholderLog: "placeholder",
    placeholderNote: "Bukan hasil render model.",
    otherModel: "Dengarkan {title} di model lain",
    copyPrompt: "Salin prompt",
    download: "Unduh {title}",
    filter: "Saring {count} sampel",
    filterLabel: "Saring sampel",
    byModel: "Per model",
    allModels: "Semua model",
    comparedOne:
      "Satu prompt di sini dirender di lebih dari satu model. Ganti pilihan di bawah prompt untuk mendengar kata-kata yang sama di model lain.",
    comparedMany:
      "{count} prompt di sini dirender di lebih dari satu model. Ganti pilihan di bawah prompt untuk mendengar kata-kata yang sama di model lain.",
    showMore: "Tampilkan {count} lagi",
    none: "Tidak ada sampel di koleksi ini yang cocok. Setiap prompt di halaman ini hanyalah titik awal: ganti satu kata dan buat suara yang benar-benar Anda butuhkan.",
  },
};

export default tracks;

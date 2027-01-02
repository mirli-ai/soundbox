import type { Messages } from "../en";

const download: Messages["download"] = {
  seo: {
    title: "Unduh Mirli untuk Windows, macOS, dan Linux | Mirli",
    description:
      "Unduh aplikasi desktop Mirli untuk Windows 10/11, macOS, atau Linux. Gratis, open source, tanpa akun. Model diunduh dari dalam aplikasi.",
  },
  hero: {
    latest: "Terbaru",
    free: "Gratis dan open source",
    headline: ["Alternatif gratis dan open source", "untuk ElevenLabs dan Suno"],
    lede: "Efek suara, musik, dan suara.",
    downloadMirli: "Unduh Mirli",
    oneInstaller: "Satu installer, semuanya sudah termasuk",
    everyPlatform: "semua platform",
    cloud: "tanpa GPU? Mirli Cloud",
  },
  star: "Beri bintang di GitHub",
  installers: {
    label: "Instalasi",
    title: "Pilih platform Anda",
    body: "Satu installer, semuanya sudah termasuk. Model diunduh dari aplikasi saat pertama kali Anda memakainya. Mirli dulunya bernama Soundbox.",
    yours: "Milik Anda",
    latestRelease: "Rilis terbaru",
    windows:
      "Windows mungkin menampilkan peringatan karena installer belum ditandatangani. Pilih <b>More info</b>, lalu <b>Run anyway</b>.",
    mac:
      "Buka file .dmg dan seret aplikasi ke <b>Applications</b>. Aplikasi sudah ditandatangani dan dinotarisasi oleh Apple.",
    linux:
      "Pakai Linux? <latest>Rilis terbaru</latest> menyediakan AppImage dan .deb. Build lama ada di <releases>halaman rilis</releases>.",
  },
  cloud: {
    soon: "Segera hadir",
    title: "Tidak punya kartu grafis?",
    body: "Mirli Cloud menjalankan model untuk Anda, dari browser atau aplikasi, dan Anda hanya membayar untuk yang Anda buat. Gabung daftar tunggu dan kami akan mengirim email sekali saja, saat layanan dibuka.",
    cta: "Gabung daftar tunggu",
  },
  proof: {
    label: "Isi paket",
    title: "Lihat cara kerjanya",
    body: "Tiga puluh detik melihat aplikasinya, dengan angka langsung dari GitHub.",
    video:
      "Mirli dalam tiga puluh detik: ketik prompt, dengarkan efek suara, musik, dan suara, lalu ganti model",
    stars: "Bintang GitHub",
    downloads: "Total unduhan installer",
    latestDownloads: "{count} untuk {version}",
    forks: "Fork",
    inside: {
      app: "<title>Aplikasi desktop</title> <rest>beserta server lokalnya. Tidak ada yang keluar dari komputer Anda.</rest>",
      engine: "<title>audio.cpp</title> <rest>mesin native-nya. Tidak perlu menginstal Python.</rest>",
      mcp: "<title>Server MCP</title> <rest>agar Claude Code dan Cursor juga bisa membuat suara.</rest>",
    },
  },
  outro: {
    title: "Dibangun secara terbuka.",
    body: "Baca kodenya, laporkan issue, kirim pull request. Satu bintang membantu orang berikutnya menemukannya.",
    issues: "Issue",
  },
  timeline: {
    label:
      "Timeline studio Mirli: empat jalur efek suara hasil generate (latar ambience, langkah kaki, benturan pintu dan kaca, serta dua riser rancangan) yang tersusun dalam waktu sementara playhead bergerak melintasinya.",
    window: "Studio: setiap suara yang Anda buat, tersusun rapi",
  },
  siteVideo: {
    fallback: "Unduh videonya",
  },
};

export default download;

import type { Messages } from "../en";

/**
 * Strings for the /press page (site/src/routes/press.tsx).
 *
 * The facts (numbers, versions, file sizes, model and font names, addresses)
 * are the page's to fill in or are written as they are; only the words around
 * them are translated. Colour names (Dusk, Paper, Ink, Chalk, Beak) are the
 * brand's own token names and stay in English in the page, and so do the
 * starter voices' names (Juno, Atlas, Sol, Pip, Marisol, Wren, Otis, Dex).
 */
const press: Messages["press"] = {
  seo: {
    title: "Kit pers | Mirli",
    description:
      "Deskripsi untuk dikutip, lembar fakta, film, tangkapan layar, dan logo untuk siapa pun yang meliput Mirli, aplikasi gratis yang membuat suara, musik, dan efek suara di komputer Anda sendiri.",
    imageAlt: "Kit pers Mirli",
  },
  hero: {
    eyebrow: "Kit pers",
    title: "Mirli, untuk siapa pun yang menulis atau membuat video tentangnya",
    lede: "Semua yang ada di halaman ini bebas dipakai untuk liputan tentang Mirli, dan pencantuman kredit sangat kami hargai. Angka-angkanya berasal dari README, katalog model, dan pengukuran di satu komputer, dan setiap file di bawah bisa langsung diunduh.",
    films: "Film",
    facts: "Lembar fakta",
    contact: "Kontak",
  },
  describe: {
    title: "Dalam satu kalimat",
    body: "Kutip yang mana pun apa adanya. Mirli ditulis sebagai satu kata, dengan M kapital.",
    copy: "Salin",
    line: {
      label: "Satu kalimat",
      copyLabel: "Salin versi satu kalimat",
      text: "Mirli adalah studio gratis dan open source yang membuat suara, musik, dan efek suara di komputer Anda sendiri dari model AI terbuka, tanpa akun dan tanpa ada yang diunggah.",
    },
    short: {
      label: "Paragraf pendek",
      copyLabel: "Salin paragraf pendek",
      text: "Mirli adalah aplikasi gratis berlisensi MIT untuk Windows, macOS, dan Linux yang membuat ucapan, suara hasil kloning, lagu dengan vokal, instrumental, dan efek suara di komputer Anda sendiri. Mirli menjalankan model open-weight secara offline lewat runtime native, jadi tidak perlu Python dan tidak perlu akun. Alternatif lokal untuk ElevenLabs dan Suno.",
    },
    paragraph: {
      label: "Paragraf panjang",
      copyLabel: "Salin paragraf panjang",
      /** `{tools}` is the MCP tool count. */
      text: "Mirli adalah aplikasi gratis dan open source untuk Windows, macOS, dan Linux yang membuat suara, musik, dan efek suara di komputer Anda sendiri. Untuk ucapan, ada 45 model text-to-speech, delapan suara awal yang siap pakai, dan kloning suara dari maksimal lima klip pendek, dengan streaming yang mengeluarkan audio pertama dalam sekitar 0,2 detik di RTX 5080. Untuk musik, Mirli membuat instrumental dari prompt gaya atau lagu utuh yang menyanyikan lirik Anda, dan bisa memperpanjang sebuah trek, meng-cover-nya dengan gaya baru, membuat ulang satu bagian, atau memisahkannya menjadi stem. Studio multi-trek menyusun suara, musik, dan efek di satu timeline, dan editor buku audio membawa naskah sampai menjadi file siap ACX dengan satu suara untuk tiap tokoh. Setiap model berjalan lewat audio.cpp, sebuah runtime C++, jadi tidak ada Python yang perlu diinstal, dan tidak ada yang keluar dari komputer Anda. Server MCP dengan {tools} tool memungkinkan Claude Code, Cursor, dan agen lain membuat suara langsung ke dalam proyek. Mirli berlisensi MIT; setiap model menampilkan lisensinya sendiri sebelum diunduh.",
    },
    about: {
      label: "Tentang Mirli, untuk penutup artikel",
      copyLabel: "Salin paragraf Tentang Mirli",
      text: "Mirli adalah studio suara AI gratis dan open source yang didirikan oleh Anthony Saviano. Mirli membuat ucapan, musik, dan efek suara dengan model terbuka di komputer pengguna sendiri dan berlisensi MIT. Mirli dulunya bernama Soundbox. mirli.app · github.com/mirli-ai/soundbox",
    },
  },
  films: {
    title: "Film",
    body: "Lima film pendek, masing-masing dengan satu gagasan. Pakai utuh atau dipotong untuk liputan tentang Mirli, dan pencantuman kredit sangat kami hargai. Setiap film berformat MP4 H.264 di bawah 10 MB, yang diterima X apa adanya.",
    vertical: "Vertikal",
    poster: "Poster",
    /** The films, by id: the title and what each one is good for. */
    items: {
      tour: {
        title: "Kenalan dengan Mirli",
        goodFor:
          "Berkeliling aplikasi, layar demi layar: suara, musik, efek suara, timeline, buku audio, dan agen. Atlas yang menarasikan.",
      },
      voices: {
        title: "Kenalan dengan para pengisi suara",
        goodFor:
          "Delapan suara awal memperkenalkan diri, masing-masing satu kalimat. Marisol berbahasa Spanyol.",
      },
      music: {
        title: "Tulis sebuah lagu",
        goodFor:
          "\"Sunday Coat\" dari halaman musik kami, dibuka di studio: stem, efek, piano roll, dan mix akhirnya.",
      },
      claude: {
        title: "Minta saja ke Claude",
        goodFor:
          "Sebuah chat Claude memasang plugin Mirli dan menyusun adegan Scrooge dari A Christmas Carol: suara tokohnya dulu, lalu bunyi di sekitarnya.",
      },
      audiobooks: {
        title: "Dari naskah ke buku audio",
        goodFor:
          "A Christmas Carol di editor buku, dibacakan oleh narator, Scrooge, dan Fred.",
      },
      voicesVertical: {
        title: "Kenalan dengan para pengisi suara (vertikal)",
        goodFor:
          "Sapaan singkat dari kedelapan suara, dipotong untuk Shorts, Reels, dan TikTok.",
      },
      musicVertical: {
        title: "Tulis sebuah lagu (vertikal)",
        goodFor:
          "Reff \"Sunday Coat\" diurai lalu disatukan lagi dalam 18 detik.",
      },
    },
  },
  /**
   * The Voice and Music sections. In `points`, `<b>` sets a point's opening
   * words in bold. `film` and `shots` name what to use from this page.
   */
  voice: {
    title: "Suara",
    lead: "Ketik satu baris dan Mirli membacakannya, dengan salah satu dari delapan suara awal, salah satu dari 50 lebih suara bawaan model, atau suara yang Anda kloning dari rekaman sendiri. Semuanya berjalan di komputer Anda, jadi tidak ada tagihan per karakter dan tidak ada yang diunggah.",
    points: [
      "<b>Suara awal.</b> Delapan suara sudah siap di Voice Lab sejak pertama dibuka: Juno (agen dukungan), Atlas (narator), Sol (pemandu tidur dan fokus), Pip (pendongeng sebelum tidur), Marisol (concierge, berbahasa Spanyol), Wren (karakter game), Otis (penyiar radio), dan Dex (agen coding). Semuanya berjalan di Kokoro (Apache 2.0) dan Chatterbox (MIT). Wren dan Otis dikloning dari penutur CC0, jadi tidak ada suara orang sungguhan yang ditiru.",
      "<b>45 model ucapan.</b> Di antaranya Kokoro, Chatterbox, IndexTTS 2, Fish Audio S2 Pro, VibeVoice, Higgs Audio v3, Qwen3-TTS, dan CosyVoice 3.",
      "<b>Kloning.</b> Satu sampai lima klip dari satu penutur, direkam atau diunggah, disimpan di Voice Lab dan bisa dipakai lagi di mana saja di aplikasi.",
      "<b>Gaya baca.</b> Di model yang mendukungnya, atur cara sebuah baris dibacakan: exaggeration di Chatterbox, arahan tertulis di Qwen3-TTS seperti “berbisik, tegang”, emosi di IndexTTS 2. Per naskah atau per baris.",
      "<b>Bandingkan suara.</b> Bacakan baris yang sama dengan dua sampai empat suara, berdampingan.",
      "<b>Naskah dan adegan.</b> Tempel naskah ke studio, pilih suara untuk tiap baris, lalu taruh musik dan efek di bawahnya.",
      "<b>Ucapan streaming.</b> Audio pertama dalam sekitar 0,2 detik di RTX 5080 dengan VoxCPM2, sebagai server-sent events atau PCM mentah, untuk dialog game dan agen live.",
      "<b>Konversi suara.</b> Pertahankan cara sebuah rekaman dibawakan dan ganti penuturnya dengan salah satu suara hasil kloning Anda (RVC, Seed-VC, dan lainnya).",
      "<b>Izin.</b> Halaman kloning mengingatkan bahwa mengkloning suara orang lain butuh izin mereka, dan lisensi tiap model menentukan apakah hasilnya boleh Anda jual.",
    ],
    film: "Film: Kenalan dengan para pengisi suara",
    shots: "Tangkapan layar: Voice Lab, Kloning suara",
  },
  music: {
    title: "Musik",
    lead: "Jelaskan sebuah gaya dan dapatkan instrumental, atau tambahkan lirik dan dapatkan lagu utuh yang menyanyikannya. Setelah itu lanjutkan menggarapnya: panjangkan, cover dengan genre lain, ulangi satu bagian, atau urai menjadi stem.",
    points: [
      "<b>Instrumental dan loop</b> dari prompt gaya, dengan chip untuk instrumen dan kolom untuk tempo dan nada dasar, sampai empat versi sekaligus.",
      "<b>Lagu dengan vokal</b> dari lirik yang ditandai [verse] dan [chorus], di ACE-Step atau MiniMax Music 3. Asisten prompt bisa membuat draf lirik dari gayanya.",
      "<b>Extend</b> memperpanjang trek sampai lima menit, dan Anda yang mengarahkan ke mana lanjutannya.",
      "<b>Cover</b> membawakan ulang trek dengan gaya baru, dengan slider untuk mengatur seberapa dekat hasilnya dengan aslinya.",
      "<b>Repaint</b> membuat ulang satu bagian dan membiarkan sisanya.",
      "<b>Stem.</b> Pisahkan trek apa pun menjadi vokal, drum, bas, dan lainnya (HTDemucs, RoFormer), langsung ke jalur studio.",
      "<b>MIDI ke instrumen.</b> Mainkan atau gambar not, jelaskan instrumennya (“biola solo, vibrato hangat”), dan model memainkan melodi Anda. Tersedia instrumen sampel gratis dari VSCO 2 Community Edition (CC0).",
      "<b>Model.</b> ACE-Step 1.5 (Turbo, Base, XL; lisensi MIT), Stable Audio 3.0 Small dan Medium, MiniMax Music 3, HeartMuLa.",
      "<b>Dengarkan dulu.</b> 61 trek contoh di mirli.app/music, masing-masing dengan prompt yang membuatnya.",
    ],
    film: "Film: Tulis sebuah lagu",
    shots: "Tangkapan layar: Musik",
  },
  sfx: {
    title: "Efek suara dan library suara",
    /** `{sounds}` and `{groups}` are the library's counts. */
    body: "Jelaskan bahannya, aksinya, dan ruangannya, lalu dapatkan foley, suara game, suara UI, dan loop ambience tanpa sambungan sebagai file WAV. Setiap hasil menyimpan prompt, model, dan seed yang membuatnya, dan render yang keluar senyap atau clipping dibuat ulang secara otomatis. Bagi yang ingin suara siap pakai, mirli.app/sfx/library punya {sounds} suara gratis dalam {groups} kelompok di bawah Mirli Sound Licence, bebas dipakai secara komersial tanpa perlu kredit.",
  },
  studio: {
    title: "Studio dan buku audio",
    body: "Studio adalah timeline multi-trek dengan rak efek, MIDI dan piano roll, mixdown, dan ekspor. Editor buku audio menerima EPUB, PDF, file Word, halaman web, atau salah satu dari 42 karya klasik domain publik yang disertakan, memberi tiap tokoh satu suara, membetulkan pelafalan, menambahkan musik dan ambience yang mengecil saat narasi berjalan, me-master tiap bab sesuai angka ACX, dan mengekspor MP3, M4B dengan bab, FLAC, atau WAV. Buku bisa diputar di aplikasi sambil membaca teksnya, dan bisa diekspor sebagai pemutar web mandiri atau feed podcast.",
  },
  agents: {
    title: "Untuk agen dan developer",
    /** `{tools}` is the MCP tool count. */
    body: "Mirli menjalankan server MCP lokal dengan {tools} tool, jadi Claude Code, Cursor, atau klien MCP apa pun bisa membuat suara, menyuarakan satu baris, menyusun story atau buku audio, dan menyimpan file-nya ke dalam proyek. Tiga skill agen ikut disertakan, termasuk sound pass lengkap untuk game. HTTP API lokal serta rute /v1/audio/speech dan /v1/audio/transcriptions yang kompatibel dengan OpenAI membuat tool yang sudah ada bisa memakai Mirli tanpa diubah.",
  },
  audiences: {
    title: "Untuk siapa",
    body: "Lima sudut pandang, masing-masing dengan film dan tangkapan layar yang cocok untuk tulisan bagi pembaca itu.",
    caution:
      "Periksa lencana lisensi sebelum menjual apa pun yang dibuat dengan sebuah model. Model Stable Audio 3.0 memakai lisensi Stability AI Community, yang mengizinkan penggunaan komersial untuk pendapatan di bawah $1 juta, dan beberapa model suara bersifat nonkomersial.",
    /** The cards, by id. `{total}` is the model count and `{tools}` the MCP tool count. */
    items: {
      games: {
        title: "Developer game",
        body: "Buat semua suara yang dibutuhkan sebuah game di komputer Anda sendiri: langkah kaki, pintu, pickup, klik UI, ambience yang berulang, tema menu, dan dialog karakter dengan suara seperti Wren. Ucapan mengalir dalam sekitar 0,2 detik untuk dialog live, dan agen dengan skill sound pass game bisa membuat satu set suara dan memasukkannya ke proyek game, seperti yang ditunjukkan contoh Godot di blog Mirli.",
        film: "Film: Minta saja ke Claude",
        shots: "Tangkapan layar: Agen, Efek suara",
      },
      video: {
        title: "YouTuber dan kreator video",
        body: "Voiceover, intro, musik latar, dan efek suara untuk video, tanpa kredit yang bisa habis dan tanpa ada yang diunggah. Narasikan dengan suara awal seperti Atlas atau Otis, atau kloning suara Anda sendiri satu kali dan pakai untuk setiap unggahan. Setiap model menampilkan lencana lisensinya, jadi sebelum memublikasikan Anda bisa melihat apakah model itu mengizinkan penggunaan komersial.",
        film: "Film: Kenalan dengan Mirli",
        shots: "Tangkapan layar: Studio",
      },
      audiobooks: {
        title: "Pembuat buku audio dan podcast",
        body: "Ubah naskah menjadi buku audio yang selesai: satu narator dan satu suara untuk tiap tokoh, pelafalan yang cukup dibetulkan sekali, musik dan room tone di bawah tiap bab, dan pemeriksaan ACX sebelum diekspor ke M4B atau MP3. Podcast dan drama audio mendapat studio yang sama, ditambah ekspor feed podcast.",
        film: "Film: Dari naskah ke buku audio",
        shots: "Tangkapan layar: Pengisi suara buku audio, Pemeriksaan ACX, Listen",
      },
      musicians: {
        title: "Musisi dan penulis lagu",
        body: "Buat sketsa lagu dari selembar lirik, coba dalam tiga genre, perpanjang versi yang Anda suka, lalu pisahkan menjadi stem untuk digarap ulang di studio. Mainkan melodi di keyboard MIDI dan biarkan model membawakannya sebagai alat gesek atau alat tiup logam.",
        film: "Film: Tulis sebuah lagu",
        shots: "Tangkapan layar: Musik",
      },
      developers: {
        title: "Developer AI lokal dan agen",
        body: "{total} model terbuka di balik satu aplikasi dan satu API, semuanya berjalan lewat runtime C++ native tanpa Python. Server MCP dengan {tools} tool, rute ucapan yang kompatibel dengan OpenAI, Docker untuk mesin tanpa layar, dan panduan instalasi yang bisa diikuti agen sendiri.",
        film: "Film: Minta saja ke Claude",
        shots: "Tangkapan layar: Model, Agen",
      },
    },
  },
  facts: {
    title: "Lembar fakta",
    /** The fact sheet's rows, by id: the term and what it says. */
    items: {
      price: { term: "Harga", detail: "Gratis. Tanpa langganan, kredit, atau akun." },
      licence: {
        term: "Lisensi",
        detail:
          "Mirli berlisensi MIT. Bobot setiap model punya lisensinya sendiri, ditampilkan sebelum diunduh, dan lisensi itulah yang menentukan apa yang boleh Anda lakukan dengan hasilnya.",
      },
      makes: {
        term: "Membuat",
        detail:
          "Ucapan dan suara hasil kloning, lagu dengan vokal, instrumental, efek suara dan loop ambience, konversi suara, pemisahan stem, mix multi-trek, dan buku audio.",
      },
      models: {
        term: "Model",
        /** `{total}`, `{verified}` and `{optIn}` are the catalog's counts. */
        detail:
          "{total} di katalog. {verified} sudah diverifikasi dari awal sampai akhir dan aktif secara default (Stable Audio 3.0 SFX, Stable Audio 3.0 Small Music, ACE-Step 1.5 Turbo, MiniMax Music 3); {optIn} lainnya bisa diaktifkan, 45 di antaranya text-to-speech.",
      },
      voices: {
        term: "Suara",
        detail:
          "8 suara awal yang siap di Voice Lab, 50 lebih suara bawaan model, dan kloning dari 1 sampai 5 klip.",
      },
      runsOn: {
        term: "Berjalan di",
        detail:
          "Komputer Anda sendiri, offline setelah model diunduh. GPU NVIDIA memakai CUDA dan Apple silicon memakai Metal. Tanpa GPU yang didukung, aplikasi berjalan di CPU, dan satu klip butuh beberapa menit, bukan detik.",
      },
      runtime: {
        term: "Runtime",
        /** `<link>` goes to the audio.cpp repository. */
        detail:
          "<link>audio.cpp</link>, runtime C++ native. Tidak ada Python atau CUDA toolkit yang perlu diinstal.",
      },
      install: {
        term: "Instalasi",
        detail:
          "Windows 10 dan 11 (x64), macOS (Apple silicon dan Intel, ditandatangani dan dinotarisasi), Linux x64 sebagai AppImage atau .deb, dan Docker untuk server tanpa layar.",
      },
      agents: {
        term: "Untuk agen",
        detail:
          "Server MCP dengan {tools} tool, tiga skill agen (termasuk sound pass lengkap untuk game), HTTP API lokal, serta rute ucapan dan transkripsi yang kompatibel dengan OpenAI.",
      },
      data: {
        term: "Data",
        detail:
          "Audio disimpan sebagai file WAV di ~/.mirli, dan library-nya berupa satu file SQLite di sampingnya. Tidak ada yang dikirim ke mana pun.",
      },
      formerly: {
        term: "Nama sebelumnya",
        detail: "Soundbox. Repositori GitHub-nya ada di github.com/mirli-ai/soundbox.",
      },
      founder: { term: "Pendiri", detail: "Anthony Saviano" },
    },
  },
  timings: {
    title: "Berapa lama satu kali generate",
    body: "Diukur di RTX 5080 (16 GB) dengan audio.cpp 0.9.2. Warm berarti model sudah dimuat. GPU yang lebih kecil akan lebih lambat, dan dengan CPU saja klip yang sama butuh beberapa menit.",
    request: "Permintaan",
    model: "Model",
    time: "Waktu",
    /** The table's rows, by id: what was asked for and how long it took. */
    rows: {
      sfx: { what: "Efek suara 5 detik", time: "1,3 detik warm, 11,8 detik cold" },
      instrumental: { what: "Instrumental 10 detik", time: "8,0 detik" },
      song: { what: "Lagu berlirik 15 detik", time: "15 detik warm, 151 detik saat pertama dimuat" },
      orchestral: { what: "Musik orkestra 15 detik", time: "42 detik" },
      speech: { what: "Audio pertama dari baris yang di-streaming", time: "sekitar 0,2 detik" },
    },
  },
  stills: {
    title: "Tangkapan layar dan GIF",
    body: "Diambil dari aplikasi yang sedang berjalan. Klik salah satunya untuk file ukuran penuh.",
    gifs: "GIF",
    /** The screenshots and GIFs, by id: alt text and caption. */
    items: {
      dashboard: {
        alt: "Halaman beranda Mirli dengan tema gelap: pintasan ke studio, musik, dan efek suara di atas suara-suara terbaru",
        caption: "Beranda, dengan pintasan ke studio, musik, dan efek suara.",
      },
      dashboardLight: {
        alt: "Halaman beranda Mirli dengan tema terang: pintasan ke studio, musik, dan efek suara di atas suara-suara terbaru",
        caption: "Beranda dengan tema terang.",
      },
      voiceLab: {
        alt: "Voice Lab: suara tersimpan dalam bentuk kartu, hasil kloning dari klip atau bawaan model, di atas kotak untuk membandingkan beberapa suara dengan kalimat yang sama",
        caption: "Voice Lab, tempat suara awal, suara bawaan, dan suara hasil kloning disimpan.",
      },
      voiceClone: {
        alt: "Kloning suara: area untuk mengunggah atau merekam sampai lima klip dari satu penutur, penghitung durasi klip, dan kolom untuk nama suara, model, dan catatan",
        caption: "Kloning suara dari maksimal lima klip satu penutur.",
      },
      studio: {
        alt: "Studio Mirli: naskah yang dibagikan ke tiga suara, di atas timeline berisi narasi, dialog, musik latar, ambience, dan efek suara di lima jalur",
        caption: "Studio, dengan naskah yang dibagikan ke tiga suara di atas timeline.",
      },
      music: {
        alt: "Halaman Music: formulir permintaan dengan model, lisensi, sakelar lirik, gaya, dan tempo, di samping tujuh trek hasil generate, salah satunya di pemutar",
        caption: "Halaman musik menerima prompt gaya atau lirik.",
      },
      sfx: {
        alt: "Halaman SFX: penyusun prompt di samping sebelas efek suara dengan model, tag, dan durasinya",
        caption: "Halaman efek suara. Setiap hasil menyimpan prompt, model, dan seed-nya.",
      },
      audiobookCast: {
        alt: "Editor buku audio: daftar bab, paragraf bab itu yang ditandai dengan siapa pembacanya, tab Cast dengan suara dan model untuk narator dan tiap tokoh, dan timeline bab tersebut",
        caption: "Editor buku audio, dengan satu suara untuk narator dan tiap tokoh.",
      },
      audiobookAcx: {
        alt: "Dialog ekspor buku audio dengan preset ACX: RMS, peak, noise floor, dan room tone tiap bab, ditandai lulus atau gagal",
        caption: "Pemeriksaan ACX sebelum buku audio diekspor.",
      },
      listenPlayer: {
        alt: "Pemutar Listen dalam layar penuh: teks buku dengan paragraf yang sedang dibacakan disorot, di atas kontrol pemutaran",
        caption: "Listen, dengan teks yang bisa diikuti sambil mendengarkan.",
      },
      agents: {
        alt: "Halaman Agents: jumlah panggilan hari ini, perintah koneksi untuk disalin, dan klien MCP yang sudah terhubung",
        caption: "Halaman agen mencantumkan setiap klien MCP yang sudah terhubung dan apa yang dipanggilnya.",
      },
      models: {
        alt: "Halaman Models: paket Fast, Balanced, Quality, dan Max, masing-masing menyebut satu model untuk efek suara, musik, dan suara beserta ukurannya",
        caption: "Paket model menginstal masing-masing satu model untuk efek suara, musik, dan suara.",
      },
      threeModels: {
        alt: "Prompt dan seed yang sama dirender oleh Stable Audio 3.0 Small Music, MiniMax Music 3, dan ACE-Step 1.5 Turbo, dengan waktu render yang diukur di RTX 5080",
        caption: "Prompt yang sama di tiga model musik, dengan waktu render.",
      },
    },
  },
  brand: {
    title: "Logo, warna, dan huruf",
    body: "Logonya berupa huruf M yang digambar dengan satu goresan pena yang berawal dari gelombang suara, di atas ubin bersudut bulat. Pakai ubin yang cocok dengan latar Anda, dan mohon jangan mengubah warna atau menggambar ulang logonya.",
    png: "PNG, 1024 px",
    /** The two versions of the mark, by id. */
    marks: {
      dusk: { label: "Ubin Dusk", alt: "Logo Mirli, ubin Dusk" },
      paper: { label: "Ubin Paper", alt: "Logo Mirli, ubin Paper" },
    },
    colours: "Warna",
    /** What each brand colour is for, by id. The names themselves stay English. */
    colourUses: {
      dusk: "Latar tema gelap: abu-abu gelap yang hangat, tidak pernah hitam pekat.",
      paper: "Latar tema terang, dan warna teks di tema gelap.",
      ink: "Teks di atas Paper, logo, dan tombol.",
      chalk: "Label dan teks sekunder di tema gelap.",
      beak: "Tanda suara sedang berlangsung: playhead, model yang sedang berjalan. Berupa titik atau garis tipis, tidak pernah untuk teks.",
    },
    type: "Huruf",
    /** `<display>`, `<inter>` and `<courier>` set each font's name in that font. */
    typeBody:
      "<display>Big Shoulders Display</display>, huruf poster yang ramping, hanya untuk logo, wordmark, dan judul halaman; <inter>Inter</inter> untuk antarmuka dan semua teks yang dibaca panjang; dan <courier>Courier Prime</courier> untuk label dan baris log di bawah setiap suara. Ketiganya gratis di bawah SIL Open Font License.",
  },
  links: {
    title: "Tautan",
    items: {
      download: "Unduh Mirli",
      source: "Kode sumber di GitHub",
      release: "Rilis terbaru di GitHub",
      docs: "Dokumentasi",
      voices: "Suara",
      music: "Sampel musik",
      sfx: "Sampel efek suara",
      sfxLibrary: "Library suara gratis",
      studio: "Studio",
      audiobooks: "Buku audio",
      models: "Model dan lisensi",
      mcp: "Server MCP",
    },
  },
  contact: {
    title: "Kontak",
    /** While a press address is set: `{email}` is it, `{investorEmail}` the investors' address. */
    email:
      "Anthony Saviano adalah pendiri Mirli. Untuk wawancara, pertanyaan ulasan, atau file dalam format lain, kirim email ke <mail>{email}</mail>. Investor dan mitra bisa menghubungi <invest>{investorEmail}</invest>.",
    /** While there is no press address yet. */
    issue:
      "Untuk wawancara, pertanyaan ulasan, atau file dalam format lain, <issue>buka issue di GitHub</issue>.",
  },
};

export default press;

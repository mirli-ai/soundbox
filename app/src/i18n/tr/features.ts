/** Strings for the feature pages (site/src/features/). */
export default {
  shared: {
    next: "Bir sonraki sürümde geliyor",
    notYet: "Şu an indirilen sürümde bu henüz yok.",
    guide: "Kılavuzu okuyun",
    questions: "Sorular",
    more: "Daha fazla",
    loading: "Yükleniyor",
    failed: "Ses yüklenemedi. Tekrar deneyin.",
  },
  voiceDesign: {
    link: "Bir ses tarif edin",
    seo: {
      title: "Yapay zekâ ile ses tasarımı: tarif edin, dinleyin | Mirli",
      description:
        "Birinin nasıl konuşması gerektiğini yazın ve uyan üç ses dinleyin. Beğendiğinizi saklayın, Mirli'nin her yerinde kullanın. Ücretsiz, açık kaynak, kendi bilgisayarınızda.",
    },
    title: "Bir ses tarif edin",
    lede: "Birinin nasıl konuşması gerektiğini yazın. Mirli bir cümleyi üç farklı sesle okur, siz de beğendiğinizi saklarsınız.",
    demo: "İstediğimiz beş ses",
    takes: "Tek tarif, üç deneme",
    take: "Deneme {n}",
    note: "Bunlar VoxCPM2'nin gerçek çıktıları. Her tarif için üç denemeden birini seçtik ve ses düzeyini eşitledik.",
    steps: {
      title: "Nasıl yapılır",
      items: [
        "Voice Lab'de Describe'ı açın ve istediğiniz yaşı, perdeyi, hızı ve ruh hâlini yazın.",
        "Üç denemeyi dinleyin. Hiçbiri uymazsa bir kelimeyi değiştirip yeniden deneyin.",
        "Beğendiğinize ad verip kaydedin. Mirli'nin ses istediği her yerde onu seçebilirsiniz.",
      ],
    },
    questions: [
      {
        question: "Bunu hangi modeller yapabiliyor?",
        answer:
          "Bizim denediğimiz VoxCPM2. 30 dil konuşuyor ve kendi oluşturduğu sesle okumaya devam ediyor. Qwen3 TTS VoiceDesign 10 dili destekliyor, Irodori VoiceDesign modelleri ise Japonca için.",
      },
      {
        question: "Sesi sattığım bir işte kullanabilir miyim?",
        answer: "VoxCPM2 ile evet. Lisansı Apache 2.0 ve ticari kullanıma izin veriyor. Diğer modellerin kendi koşulları var ve bunlar model sayfalarında yazıyor.",
      },
      {
        question: "Kodlama ajanım bunu yapabilir mi?",
        answer: "Evet. MCP üzerinden mirli.design_voice aracıyla, kendi kodunuzu yazıyorsanız POST /api/voices/design ile.",
      },
    ],
    links: { voices: "Hazır sesleri dinleyin" },
  },
  loops: {
    link: "Kesintisiz döngüler",
    seo: {
      title: "Ses efekti ve ortam için kesintisiz döngüler | Mirli",
      description:
        "Hiç boşluk bırakmadan tekrarlayan yağmur, motor ve oda sesleri yapın. Bir döngüyü normal bir kayıtla karşılaştırın, sonra kendi bilgisayarınızda ücretsiz olarak kendinizinkini yapın.",
    },
    title: "Boşluksuz döngüler",
    lede: "Yağmur, motorlar, yan odada yanan ateş. Loop'u açın, sesin sonu başına bağlansın. Böylece ne kadar gerekiyorsa o kadar çalar.",
    demo: {
      sound: "Ses",
      setting: "Döngü ayarı",
      on: "Loop açık",
      off: "Loop kapalı",
    },
    sounds: {
      campfire: "Kamp ateşi",
      engine: "Makine dairesi",
      rain: "Yağmur",
      cave: "Mağara",
    },
    note: "İkisinde de aynı istem var ve ikisi de tekrar ediyor. Loop kapalıyken sesin sönüp yeniden başladığını duyarsınız.",
    steps: {
      title: "Nasıl yapılır",
      items: [
        "SFX sekmesini açın ve rüzgâr ya da makine gibi süren bir ses tarif edin.",
        "Süreyi 2 saniye ya da daha uzun yapın, sonra Loop'a tıklayın.",
        "Üretin ve döngüyü duymak için oynatıcıda Repeat this sound'a tıklayın.",
      ],
    },
    questions: [
      {
        question: "Oyun motorumda döngü olarak çalar mı?",
        answer:
          "WAV dosyası döngü noktalarını taşır ve bunları okuyan motorlar içe aktarınca sesi döngüye alır. Godot 4'te içe aktarırken Loop Mode'u Detect From WAV olarak bırakın.",
      },
      {
        question: "Döngüm neden istediğim uzunlukta değil?",
        answer: "Mirli sesin sonunun başıyla en iyi birleştiği yeri arar, bu yüzden biraz kısa ya da uzun olabilir. Burada 8 saniye yağmur istedik, 7 saniye çıktı.",
      },
      {
        question: "Elimdeki bir sesi döngüye alabilir miyim?",
        answer: "Evet. Dalga biçimi üzerinde sürükleyin ve tekrar edecek kısmı işaretlemek için Set loop'a tıklayın. Bu yalnızca işaretler. Birleşim yerini yumuşatmaz.",
      },
    ],
    links: { sfx: "Ses efektlerine göz atın", library: "Ücretsiz ses kütüphanesi" },
  },
  mastering: {
    link: "Şarkı masterlayın",
    seo: {
      title: "Kendi bilgisayarınızda ücretsiz mastering | Mirli",
      description:
        "Bir şarkıyı sıcak, dengeli ve parlak olmak üzere üç master ile, hepsi aynı ses düzeyinde dinleyin. Sonra hiçbir şey yüklemeden kendi miksinizi bilgisayarınızda masterlayın.",
    },
    title: "Bir şarkıyı masterlayın",
    lede: "Bir tını ve ses düzeyi seçin. Mirli masterlanmış bir kopya çıkarır, miksinize dokunmaz.",
    demo: {
      song: "Veranda ışığı şarkısı",
      version: "Sürüm",
    },
    versions: {
      original: { name: "Sizin miksiniz", does: "Şarkının üretildiği hâli." },
      warm: { name: "Warm", does: "Daha dolgun baslar, daha yumuşak tizler, daha sıkı kompresyon." },
      balanced: { name: "Balanced", does: "Hafif kompresyon ve biraz genişlik. Mikse yakın." },
      bright: { name: "Bright", does: "Daha fazla tiz, daha geniş bir görüntü, biraz daha ince baslar." },
    },
    note: "Burada dördü de aynı ses düzeyinde çalıyor, yani yüksekliği değil tınıyı karşılaştırıyorsunuz. Şarkıyı Mirli'de ACE-Step 1.5 ile yaptık.",
    steps: {
      title: "Nasıl yapılır",
      items: [
        "Bir sesin menüsünü açın ve Master'ı seçin.",
        "Warm, Balanced ya da Bright'ı, sonra da ses düzeyini seçin: düşük, orta ya da yüksek.",
        "Çalarken orijinal ile master arasında geçiş yapın. Stüdyoda aynı seçenekler Export altında.",
      ],
    },
    questions: [
      {
        question: "Ne kadar yüksek olmalı?",
        answer:
          "Orta -14 LUFS, düşük -16, yüksek -11 hedefler. Hangisini seçerseniz seçin, true peak -1 dBTP'yi aşmaz.",
      },
      {
        question: "Bu yapay zekâ mı?",
        answer: "Hayır. Sizin için ayarlanmış bir ekolayzer, kompresör, stereo genişlik kontrolü ve limiter. Bilgisayarınızda çalışır ve hiçbir şey yüklenmez.",
      },
      {
        question: "Kötü bir miksi düzeltir mi?",
        answer: "Hayır. Vokal çok kısıksa önce miksi değiştirin. Bitmiş bir şarkıyı stemlere ayırıp yeniden dengeleyebilirsiniz.",
      },
    ],
    links: { stems: "Stemleri miksleyin", music: "Mirli'de yapılan müzikleri dinleyin" },
  },
  stems: {
    link: "Stemleri miksleyin",
    seo: {
      title: "Stem mikseri: vokali açın ya da kısın | Mirli",
      description:
        "Bir şarkıyı stemlere ayırın, sonra her birinin sesini ayarlayın, susturun ya da tek başına dinleyin. Mikseri bu sayfada deneyin. Ücretsiz ve bilgisayarınızda çalışır.",
    },
    title: "Bir şarkının stemlerini miksleyin",
    lede: "Bir şarkıyı ayırın, sonra vokali kısın, susturun ya da yalnızca onu dinleyin. Kulağınıza doğru geldiğinde miksi kaydedin.",
    demo: {
      song: "Veranda ışığı şarkısı",
      vocals: "Vokal",
      instrumental: "Enstrümantal",
      volume: "Ses düzeyi: {stem}",
      mute: "Sustur",
      solo: "Solo",
    },
    note: "Bu şarkıyı Mirli'de ACE-Step 1.5 ile yaptık ve Mel-Band RoFormer ile ayırdık.",
    steps: {
      title: "Nasıl yapılır",
      items: [
        "Bir parçayı açın ve Split into stems'e tıklayın.",
        "Stems altında oynatmaya basın ve her biri için ses düzeyini, susturmayı ve soloyu ayarlayın.",
        "Yeni bir ses için Save this mix'e, tüm parçaların olduğu bir zip için Download stems'e tıklayın.",
      ],
    },
    questions: [
      {
        question: "Şu anki sürümde neler yapabilirim?",
        answer: "Bir şarkıyı ayırır ve stemleri birlikte çalar, her biri susturulabilir. Yeni olanlar ses düzeyi, solo, miksi kaydetme ve zip indirme.",
      },
      {
        question: "Kaç stem alırım?",
        answer:
          "Modele bağlı. Mel-Band RoFormer vokali geri kalan her şeyden ayırır. HTDemucs vokal, davul, bas ve diğerlerini verir, ama ağırlıkları yalnızca araştırma içindir.",
      },
      {
        question: "Her şarkıyı kullanabilir miyim?",
        answer: "Kendi şarkınızı ya da üzerinde çalışma izniniz olan birini kullanın. Bir şarkıyı ayırmak size onun üzerinde hak vermez.",
      },
    ],
    links: { splitter: "Tarayıcıda ücretsiz orta ve yan ayırıcı", mastering: "Şarkı masterlayın" },
  },
  gameExport: {
    link: "Oyun motorları için dışa aktarma",
    seo: {
      title: "Godot, Unity ve Unreal için ses dışa aktarma | Mirli",
      description:
        "Dört oyun sesini dinleyin, Mirli'nin bunları Godot, Unity, Unreal, web ve mobil için nasıl dışa aktardığını görün ve dosyaları indirip kendi projenizde deneyin.",
    },
    title: "Motorunuza hazır sesler",
    lede: "Bir motor seçin, Mirli seslerinizi onun iyi içe aktardığı biçimde ve uygun dosya adlarıyla dışa aktarsın. Bir paket indirip projenizde deneyin.",
    demo: {
      preset: "Dışa aktarma ön ayarı",
      web: "Web",
      mobile: "Mobil",
      mono: "mono",
      stereo: "orijinaldeki kanallar",
      ffmpeg: "ffmpeg gerekir",
      download: "{preset} dosyalarını indirin",
    },
    note: "Her zip, Mirli'nin dışa aktardığının aynısıdır ve tüm dosyaları listeleyen bir manifest.json içerir. Sesleri Stable Audio 3 ile yaptık.",
    steps: {
      title: "Nasıl yapılır",
      items: [
        "Kütüphanede listeyi istediğiniz seslere indirin ve Export'a tıklayın.",
        "Bir ön ayar seçin ve dilediğinizi değiştirin.",
        "Export'a tıklayın. Dosyalar tek bir yeni klasörde toplanır.",
      ],
    },
    questions: [
      {
        question: "Ayarlar nereden geliyor?",
        answer:
          "Çoğunlukla motorların kendi kılavuzlarından. Godot'nunki kısa efektler için WAV öneriyor ve çoğunun mono olabileceğini söylüyor, Unreal'ınki 16 bit dosya öneriyor.",
      },
      {
        question: "Bir ön ayarı değiştirebilir miyim?",
        answer: "Evet. Dışa aktarma penceresinde ayarları değiştirin ve kendi ön ayarınız olarak kaydedin.",
      },
      {
        question: "Ya müzik?",
        answer: "Müzik için ikinci bir Godot ön ayarı var. OGG Vorbis yazar ve stereo parçaları stereo bırakır.",
      },
      {
        question: "Başka bir şey yüklemem gerekir mi?",
        answer: "Yalnızca MP3 ve OGG dosyaları için, yani Web, Mobil ve Godot müzik ön ayarları için. Mirli bunları ffmpeg ile yazar ama onu içermez. WAV olduğu gibi çalışır.",
      },
      {
        question: "Döngülerim yine döngü olarak çalar mı?",
        answer: "Dışa aktarılan dosyalar döngü noktalarını korumaz. Döngü için sesin WAV dosyasını kütüphaneden indirin.",
      },
    ],
    links: { loops: "Kesintisiz döngü yapın", games: "Oyun yapanlar için Mirli" },
  },
};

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
};

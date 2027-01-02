import type { Messages } from "../en";

const home: Messages["home"] = {
  seo: {
    title:
      "Mirli: yapay zekâ ses efektleri, müzik ve sesler için ücretsiz, yerel ElevenLabs ve Suno alternatifi",
    description:
      "Kendi GPU'nuzda çalışan, ücretsiz ve açık kaynaklı bir ElevenLabs ve Suno alternatifi: yapay zekâ ses efektleri, sözlü müzik, metin okuma ve ses klonlama. Hesap yok, kredi yok, çevrimdışı çalışır; Claude Code ve Cursor için bir MCP sunucusu da var.",
  },
  hero: {
    title: "Yapay zekâyla müzik, ses efektleri ve konuşma üretin",
    lede: "Açık modelleri tarayıcınızda çalıştırın. Hesap veya kredi gerekmez.",
    tryWeb: "Tarayıcıda dene",
    desktop: "Mirli’yi indir",
    stars: { one: "{count} GitHub yıldızı", other: "{count} GitHub yıldızı" },
    platforms: "Windows, macOS, Linux",
  },
  makes: {
    /** Screen-reader heading for the section; the visible text is `line`. */
    title: "Yapay zekâ ile ses efektleri, müzik ve sesler",
    line: "Yapay zekâ ile ses efektleri, müzik ve sesler, kendi bilgisayarınızda.",
    /** The first three link to their pages; the rest are plain facts. */
    chips: {
      sfx: "Ses efektleri",
      music: "Müzik",
      voices: "Sesler",
      audiobooks: "Sesli kitaplar",
      gpu: "Kendi GPU'nuzda çalışır",
      offline: "Çevrimdışı çalışır",
      openSource: "Açık kaynak",
    },
  },
  studio: {
    eyebrow: "Studio",
    title: "Hepsini tek bir zaman çizelgesinde düzenleyin",
    body: "Ses efektlerini, müziği ve konuşmaları çok kanallı bir zaman çizelgesine yerleştirin, efekt ekleyin ve tek bir dosyaya miksleyin.",
    cta: "Stüdyoyu görün",
  },
  agents: {
    eyebrow: "Ajanlar için",
    title: "Sesleri kodlama ajanınız üretsin",
    body: "Mirli bir MCP sunucusu çalıştırır; böylece Claude Code, Cursor ya da herhangi bir MCP istemcisi ses üretip dosyaları doğrudan projenize koyabilir. Uygulamayı başlatın, ardından şunu çalıştırın:",
    connect: "Bir ajan bağlayın",
    reference: "API ve MCP başvurusu",
    skills: "Ya da işin tamamını ona bırakın. Mirli, Claude Code için üç ajan becerisiyle gelir; \"oyunuma ses ekle\" gibi tek bir cümleyle gereken seslerin listesini alırsınız, her biri üretilip yerine bağlanır. Siz yalnızca yaptığını gözden geçirirsiniz. <watch>Claude Code'un bunu bir Godot oyununda yapışını izleyin</watch>.",
  },
  compare: {
    eyebrow: "Karşılaştırma",
    title: "Mirli mi, barındırılan bir hizmet mi?",
    body: "Açık modeller tutarlılıktan biraz verip sahipliği size bırakır.",
    hosted: "Barındırılan (ElevenLabs, Suno ve benzerleri)",
    rows: {
      runsOn: ["Nerede çalışır", "Onların GPU'larında", "Sizin bilgisayarınızda"],
      cost: ["Maliyet", "Abonelik ya da kredi", "Elektrik faturanız"],
      models: ["Modeller", "Kapalı, ince ayarlı, tutarlı", "Açık ağırlıklı; kalite modele göre değişir"],
      rights: [
        "Çıktı hakları",
        "Onların hizmet şartları",
        "Onu üreten modelin lisansı, en başta gösterilir",
      ],
      offline: ["Çevrimdışı", "Hayır", "Evet, ağırlıklar indirildikten sonra"],
      source: ["Kaynak kod", "Kapalı", "MIT"],
    },
    note: "Barındırılan hizmetler birbirinden farklıdır ve şartlarını değiştirir, bu yüzden bu karşılaştırma geneldir. Kurulumsuz, ince ayarlı tek bir ses istiyorsanız barındırılan bir hizmet size daha uygun olur.",
  },
  faq: {
    eyebrow: "SSS",
    title: "Sorular",
    more: "Daha fazlası <docs>belgelerde</docs> ve <models>modeller sayfasında</models>.",
    items: {
      free: {
        question: "Gerçekten ücretsiz mi?",
        answer:
          "Uygulama MIT lisanslıdır. Hesap da kredi sayacı da yoktur. Model ağırlıkları ayrı bir konudur: her birinin kendi lisansı vardır, bazıları ticari kullanımı yasaklar ve lisans, indirmeden önce gösterilir.",
      },
      gpu: {
        question: "GPU gerekir mi?",
        answer:
          "Doğrulanmış modeller için birkaç GB VRAM yeterli; MiniMax Music 3 yaklaşık 10 GB ister. Ayrı bir GPU olmadan da çalışır ama yavaştır: GPU'da saniyeler süren bir klip CPU'da dakikalar sürer.",
      },
      offline: {
        question: "Çevrimdışı çalışır mı?",
        answer:
          "Evet, ağırlıklar indirildikten sonra. Üretim sizin bilgisayarınızda yapılır ve hiçbir şey yüklenmez. Kendiliğinden yaptığı tek istek, yeni sürüm için günlük bir kontroldür; bu kontrol yalnızca sürümü ve platformu gönderir. Settings'ten kapatabilirsiniz.",
      },
      commercial: {
        question: "Ürettiklerini ticari bir projede kullanabilir miyim?",
        answer:
          "Buna uygulama değil, sesi üreten modelin lisansı karar verir. Models sayfası her lisansı indirmeden önce gösterir; lisansı belirlenemeyen her model ticari olmayan kabul edilir. Bu bir hukuki tavsiye değildir: yayımlamadan önce lisansı okuyun.",
      },
      mac: {
        question: "Mac'te çalışır mı?",
        answer:
          "Apple silicon ve Intel Mac'ler için, ayrıca Windows 10 ve 11 için yükleyiciler var. Linux için de AppImage veya .deb olarak yükleyiciler var.",
      },
      models: {
        question: "Hangi modelleri çalıştırır?",
        answer:
          "Dördü baştan sona doğrulanmış ve varsayılan olarak açık: Stable Audio 3.0 SFX, Stable Audio 3.0 Small Music, ACE-Step 1.5 Turbo ve MiniMax Music 3. 63 tanesi daha Models sayfasından açılabilir ve her birinin lisansı indirmeden önce gösterilir.",
      },
      renamed: {
        question: "Bunun adı Soundbox değil miydi?",
        answer:
          "Evet. Mirli'nin eski adı Soundbox: aynı uygulama, yeni bir adla. Mevcut kurulumlar, ayarlar ve kitaplıklar olduğu gibi devam eder; soundbox komutu, soundbox.* MCP araçları ve GitHub deposu şimdilik eski adı taşıyor.",
      },
    },
  },
  download: {
    eyebrow: "İndir",
    title: "Mirli'yi indirin",
    body: "Windows ya da macOS için tek bir yükleyici. Modeller, bir modeli ilk seçtiğinizde uygulamanın içinden iner. Sürümler henüz imzalı değil, bu yüzden ilk açılışta onay istenir.",
    agentLabel: "Ya da ajanınız kursun",
    agentPrompt: "Mirli'yi bu bilgisayara kur ve çalıştığını doğrula; şu adımları izle:",
    readme: "README'yi okuyun",
    guide: "Kurulum rehberi",
  },
  cloud: {
    eyebrow: "Mirli Cloud · Yakında",
    title: "Ekran kartınız yok mu? Mirli Cloud'u kullanın",
    body: "Modeller sizin yerinize çalışır. Ses efektlerini, müziği ve sesleri tarayıcınızdan ya da Mirli uygulamasından üretin, yalnızca ürettiğiniz kadar ödeyin. Bekleme listesine katılın; açıldığında size bir kez e-posta göndereceğiz.",
    cta: "Bekleme listesine katılın",
  },
  footer: {
    licenceLead: "Mirli MIT lisanslıdır. Model ağırlıkları değil.",
    licence:
      "Her modelin kendi lisansı vardır ve bazıları ticari kullanımı yasaklar. Mirli ağırlıkları sizin isteğinizle Hugging Face'ten indirir ve yeniden dağıtmaz. Üretilen bir sesle neler yapabileceğinizi, onu üreten modelin lisansı belirler.",
    label: "Alt bilgi",
    elsewhere: "Diğer yerler",
    waitlist: "Mirli Cloud bekleme listesi",
    models: "Modeller ve lisanslar",
    api: "API ve MCP",
    press: "Basın kiti",
    investors: "Yatırımcılar",
    privacy: "Gizlilik",
    install: "Kurulum",
    guides: "Rehberler",
    elevenlabs: "ElevenLabs alternatifi",
    suno: "Suno alternatifi",
    sfx: "Ses efekti üretici",
    gameAudio: "Oyun sesleri",
    games: "Oyunlar için ücretsiz ses",
    voiceovers: "Metin okuma ve ses klonlama",
    languages: "Diller",
  },
};

export default home;

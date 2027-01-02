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
    title: "Basın kiti | Mirli",
    description:
      "Mirli'yi haberleştirenler için alıntılanabilir tanımlar, bir bilgi sayfası, filmler, ekran görüntüleri ve logolar. Mirli, kendi bilgisayarınızda ses, müzik ve ses efektleri üreten ücretsiz bir uygulamadır.",
    imageAlt: "Mirli basın kiti",
  },
  hero: {
    eyebrow: "Basın kiti",
    title: "Mirli hakkında yazan ya da çekim yapan herkes için",
    lede: "Bu sayfadaki her şeyi Mirli'yle ilgili haberlerde ücretsiz kullanabilirsiniz; kaynak belirtirseniz seviniriz. Sayılar README'den, model kataloğundan ve tek bir bilgisayarda ölçülen çalıştırmalardan geliyor; aşağıdaki her dosya doğrudan iner.",
    films: "Filmler",
    facts: "Bilgi sayfası",
    contact: "İletişim",
  },
  describe: {
    title: "Tek cümlede",
    body: "Bunlardan herhangi birini olduğu gibi alıntılayın. Mirli büyük M ile, tek kelime olarak yazılır.",
    copy: "Kopyala",
    line: {
      label: "Tek cümle",
      copyLabel: "Tek cümleyi kopyala",
      text: "Mirli, açık yapay zekâ modelleriyle kendi bilgisayarınızda ses, müzik ve ses efektleri üreten, hesap gerektirmeyen ve hiçbir şey yüklemeyen ücretsiz, açık kaynaklı bir stüdyodur.",
    },
    short: {
      label: "Kısa paragraf",
      copyLabel: "Kısa paragrafı kopyala",
      text: "Mirli, kendi bilgisayarınızda konuşma, klonlanmış sesler, vokalli şarkılar, enstrümantal parçalar ve ses efektleri üreten, Windows, macOS ve Linux için ücretsiz, MIT lisanslı bir uygulamadır. Açık ağırlıklı modelleri yerel bir çalışma ortamıyla çevrimdışı çalıştırır; Python da hesap da gerekmez. ElevenLabs ve Suno'ya yerel bir alternatiftir.",
    },
    paragraph: {
      label: "Uzun paragraf",
      copyLabel: "Uzun paragrafı kopyala",
      /** `{tools}` is the MCP tool count. */
      text: "Mirli, kendi bilgisayarınızda ses, müzik ve ses efektleri üreten, Windows, macOS ve Linux için ücretsiz, açık kaynaklı bir uygulamadır. Konuşma için 45 metin okuma modeli, sekiz hazır başlangıç sesi ve en fazla beş kısa klipten ses klonlama sunar; akış modunda ilk ses RTX 5080'de yaklaşık 0,2 saniyede gelir. Müzikte bir stil isteminden enstrümantal parçalar ya da verdiğiniz sözleri söyleyen tam şarkılar üretir; bir parçayı uzatabilir, yeni bir tarzda cover'ını yapabilir, bir bölümünü yeniden boyayabilir ya da stem'lerine ayırabilir. Çok kanallı stüdyo sesleri, müziği ve efektleri tek bir zaman çizelgesine yerleştirir; sesli kitap düzenleyicisi de bir taslağı, her karaktere ayrı bir ses vererek ACX'e hazır dosyalara dönüştürür. Her model bir C++ çalışma ortamı olan audio.cpp ile çalışır; bu yüzden kurulacak Python yoktur ve hiçbir şey bilgisayarınızdan çıkmaz. {tools} araçlı MCP sunucusu sayesinde Claude Code, Cursor ve diğer ajanlar sesleri doğrudan bir projenin içinde üretebilir. Mirli MIT lisanslıdır; her model indirilmeden önce kendi lisansını gösterir.",
    },
    about: {
      label: "Mirli hakkında, yazının sonu için",
      copyLabel: "Mirli hakkında paragrafını kopyala",
      text: "Mirli, Anthony Saviano'nun kurduğu ücretsiz, açık kaynaklı bir yapay zekâ ses stüdyosudur. Konuşma, müzik ve ses efektlerini açık modellerle kullanıcının kendi bilgisayarında üretir ve MIT lisanslıdır. Mirli'nin eski adı Soundbox'tır. mirli.app · github.com/mirli-ai/soundbox",
    },
  },
  films: {
    title: "Filmler",
    body: "Her biri tek bir fikri anlatan beş kısa film. Mirli'yle ilgili haberlerde tamamını ya da kısaltılmış hâlini kullanın; kaynak belirtirseniz seviniriz. Her biri 10 MB'nin altında, X'in olduğu gibi kabul ettiği bir H.264 MP4 dosyasıdır.",
    vertical: "Dikey",
    poster: "Poster",
    /** The films, by id: the title and what each one is good for. */
    items: {
      tour: {
        title: "Mirli ile tanışın",
        goodFor:
          "Uygulamada ekran ekran bir gezinti: sesler, müzik, ses efektleri, zaman çizelgesi, sesli kitaplar ve ajanlar. Anlatıcı Atlas.",
      },
      voices: {
        title: "Kadroyla tanışın",
        goodFor:
          "Sekiz başlangıç sesi birer cümleyle kendini tanıtır. Marisol İspanyolca konuşur.",
      },
      music: {
        title: "Bir şarkı yazın",
        goodFor:
          "Müzik sayfamızdaki \"Sunday Coat\" stüdyoda açılıyor: stem'ler, efektler, piano roll ve son miks.",
      },
      claude: {
        title: "Claude'a söylemeniz yeter",
        goodFor:
          "Bir Claude sohbeti Mirli eklentisini kuruyor ve A Christmas Carol'daki Scrooge sahnesini hazırlıyor: önce sesler, sonra çevrelerindeki efektler.",
      },
      audiobooks: {
        title: "Taslaktan sesli kitaba",
        goodFor:
          "A Christmas Carol kitap düzenleyicisinde; anlatıcı, Scrooge ve Fred okuyor.",
      },
      voicesVertical: {
        title: "Kadroyla tanışın (dikey)",
        goodFor:
          "Sekiz sesin hepsinden kısa bir merhaba; Shorts, Reels ve TikTok için kurgulandı.",
      },
      musicVertical: {
        title: "Bir şarkı yazın (dikey)",
        goodFor:
          "\"Sunday Coat\"in nakaratı 18 saniyede parçalarına ayrılıp yeniden birleşiyor.",
      },
    },
  },
  /**
   * The Voice and Music sections. In `points`, `<b>` sets a point's opening
   * words in bold. `film` and `shots` name what to use from this page.
   */
  voice: {
    title: "Ses",
    lead: "Bir satır yazın, Mirli okusun: sekiz başlangıç sesinden biriyle, modellerde hazır gelen 50'den fazla sesten biriyle ya da kendi kayıtlarınızdan klonladığınız bir sesle. Her şey kendi bilgisayarınızda çalışır; karakter başına fatura da yükleme de yoktur.",
    points: [
      "<b>Başlangıç kadrosu.</b> İlk açılıştan itibaren Voice Lab'de sekiz ses hazırdır: Juno (destek temsilcisi), Atlas (anlatıcı), Sol (uyku ve odaklanma rehberi), Pip (uyku öncesi masal anlatıcısı), Marisol (konsiyerj, İspanyolca), Wren (oyun karakteri), Otis (radyo sunucusu) ve Dex (kodlama ajanı). Kokoro (Apache 2.0) ve Chatterbox (MIT) üzerinde çalışırlar. Wren ve Otis CC0 lisanslı konuşmacı kayıtlarından klonlanmıştır; yani kimsenin gerçek sesi kopyalanmaz.",
      "<b>45 konuşma modeli.</b> Aralarında Kokoro, Chatterbox, IndexTTS 2, Fish Audio S2 Pro, VibeVoice, Higgs Audio v3, Qwen3-TTS ve CosyVoice 3 de var.",
      "<b>Klonlama.</b> Tek bir konuşmacıya ait, kaydedilmiş ya da yüklenmiş bir ila beş klip. Ses Voice Lab'e kaydedilir ve uygulamanın her yerinde yeniden kullanılabilir.",
      "<b>Okuma biçimi.</b> Bunu sunan modellerde bir satırın nasıl okunacağını belirleyin: Chatterbox'ta abartı düzeyi, Qwen3-TTS'te “fısıldayarak, gergin” gibi yazılı yönlendirme, IndexTTS 2'de duygu. Senaryonun tamamı ya da tek tek satırlar için.",
      "<b>Sesleri karşılaştırın.</b> Aynı satırı iki ila dört sesle yan yana okutun.",
      "<b>Senaryolar ve sahneler.</b> Stüdyoya bir senaryo yapıştırın, her satıra bir ses atayın, altına müzik ve efekt yerleştirin.",
      "<b>Akışlı konuşma.</b> VoxCPM2 ile RTX 5080'de ilk ses yaklaşık 0,2 saniyede gelir; server-sent events ya da ham PCM olarak, oyun diyalogları ve canlı ajanlar için.",
      "<b>Ses dönüştürme.</b> Bir kayıttaki performansı koruyun, konuşanı klonladığınız seslerden biriyle değiştirin (RVC, Seed-VC ve diğerleri).",
      "<b>Rıza.</b> Klonlama sayfası, başka birini klonlamak için o kişinin izninin gerektiğini hatırlatır; sonucu satıp satamayacağınıza da her modelin lisansı karar verir.",
    ],
    film: "Film: Kadroyla tanışın",
    shots: "Ekran görüntüleri: Voice Lab, Ses klonlama",
  },
  music: {
    title: "Müzik",
    lead: "Bir tarz tarif edin, enstrümantal bir parça alın; ya da şarkı sözü ekleyin, o sözleri söyleyen tam bir şarkı alın. Sonra üzerinde çalışmayı sürdürün: uzatın, başka bir türde cover'ını yapın, tek bir bölümünü yeniden yapın ya da stem'lerine ayırın.",
    points: [
      "<b>Enstrümantal parçalar ve döngüler.</b> Bir stil isteminden; enstrüman etiketleri, tempo ve ton alanlarıyla, tek seferde en fazla dört sürüm.",
      "<b>Vokalli şarkılar.</b> [verse] ve [chorus] ile etiketlenmiş sözlerden, ACE-Step ya da MiniMax Music 3 ile. İstem asistanı tarza göre söz taslağı yazabilir.",
      "<b>Uzatın.</b> Bir parçayı beş dakikaya kadar uzatın ve nereye gideceğini yönlendirin.",
      "<b>Cover yapın.</b> Bir parçayı yeni bir tarzda yeniden üretin; bir kaydırıcı, özgün hâline ne kadar yakın kalacağını belirler.",
      "<b>Yeniden boyayın.</b> Tek bir bölümü değiştirin, gerisi aynı kalsın.",
      "<b>Stem'ler.</b> Herhangi bir parçayı vokal, davul, bas ve diğer olarak ayırın (HTDemucs, RoFormer); stem'ler doğrudan stüdyo kanallarına gelir.",
      "<b>MIDI'den enstrümana.</b> Notaları çalın ya da çizin, enstrümanı tarif edin (“solo keman, sıcak vibrato”), model melodinizi çalsın. VSCO 2 Community Edition'dan (CC0) ücretsiz örneklenmiş enstrümanlar.",
      "<b>Modeller.</b> ACE-Step 1.5 (Turbo, Base, XL; MIT lisansı), Stable Audio 3.0 Small ve Medium, MiniMax Music 3, HeartMuLa.",
      "<b>Önce dinleyin.</b> mirli.app/music adresinde, her biri kendisini üreten istemle birlikte 61 örnek parça.",
    ],
    film: "Film: Bir şarkı yazın",
    shots: "Ekran görüntüsü: Müzik",
  },
  sfx: {
    title: "Ses efektleri ve ses kitaplığı",
    /** `{sounds}` and `{groups}` are the library's counts. */
    body: "Malzemeyi, eylemi ve mekânı tarif edin; foley, oyun sesleri, arayüz sesleri ve kesintisiz ortam sesi döngülerini WAV dosyası olarak alın. Her kayıt kendisini üreten istemi, modeli ve seed değerini saklar; sessiz ya da kırpılmış çıkan bir üretim otomatik olarak yeniden yapılır. Hazır ses isteyenler için mirli.app/sfx/library adresinde, Mirli Sound Licence altında {groups} grupta {sounds} ücretsiz ses var; ticari kullanım serbesttir ve kaynak belirtmek gerekmez.",
  },
  studio: {
    title: "Stüdyo ve sesli kitaplar",
    body: "Stüdyo; efekt rafı, MIDI ve piyano rulosu, miks ve dışa aktarma içeren çok kanallı bir zaman çizelgesidir. Sesli kitap düzenleyicisi bir EPUB, PDF, Word dosyası, web sayfası ya da uygulamayla gelen 42 kamu malı klasikten birini alır, her karaktere bir ses verir, telaffuzları düzeltir, anlatımın altında kendiliğinden kısılan müzik ve ortam sesi ekler, her bölümü ACX'in değerlerine göre masterlar ve MP3, bölümlü M4B, FLAC ya da WAV olarak dışa aktarır. Kitaplar uygulamada, metin okumayı takip ederek dinlenir; kendi başına çalışan bir web oynatıcısı ya da podcast akışı olarak da dışa aktarılabilir.",
  },
  agents: {
    title: "Ajanlar ve geliştiriciler için",
    /** `{tools}` is the MCP tool count. */
    body: "Mirli, {tools} araçlı yerel bir MCP sunucusu çalıştırır; böylece Claude Code, Cursor ya da herhangi bir MCP istemcisi bir ses üretebilir, bir satırı seslendirebilir, bir hikâye ya da sesli kitap kurabilir ve dosyaları bir projeye kaydedebilir. Bir oyunun tüm ses geçişi dahil üç ajan becerisi de birlikte gelir. Yerel HTTP API ile OpenAI uyumlu /v1/audio/speech ve /v1/audio/transcriptions rotaları sayesinde mevcut araçlar Mirli'yi hiçbir değişiklik yapmadan kullanabilir.",
  },
  audiences: {
    title: "Kimler için",
    body: "Beş farklı açı. Her birinde, o okura yönelik bir habere uyan film ve ekran görüntüleri yer alıyor.",
    caution:
      "Bir modelle üretilmiş herhangi bir şeyi satmadan önce lisans rozetine bakın. Stable Audio 3.0 modelleri, geliri 1 milyon doların altında olanlara ticari kullanım izni veren Stability AI Community lisansı altındadır; birkaç ses modeli ise yalnızca ticari olmayan kullanım içindir.",
    /** The cards, by id. `{total}` is the model count and `{tools}` the MCP tool count. */
    items: {
      games: {
        title: "Oyun geliştiricileri",
        body: "Bir oyunun ihtiyaç duyduğu her sesi kendi bilgisayarınızda üretin: ayak sesleri, kapılar, toplanan eşyalar, arayüz tıklamaları, döngülü ortam sesleri, bir menü müziği ve Wren'inki gibi bir sesle karakter replikleri. Konuşma, canlı diyaloglar için yaklaşık 0,2 saniyede akmaya başlar. Oyun ses geçişi becerisine sahip bir ajan da bir dizi ses üretip bunları oyun projesine yerleştirebilir; Mirli blogundaki Godot örneği bunu gösteriyor.",
        film: "Film: Claude'a söylemeniz yeter",
        shots: "Ekran görüntüleri: Ajanlar, Ses efektleri",
      },
      video: {
        title: "YouTuber'lar ve video içerik üreticileri",
        body: "Bir video için seslendirme, intro, fon müziği ve ses efektleri; biten krediler yok, yüklenen hiçbir şey yok. Atlas ya da Otis gibi bir başlangıç sesiyle anlatın ya da kendi sesinizi bir kez klonlayıp her videoda kullanın. Her model lisans rozetini gösterir; böylece ticari kullanıma izin verip vermediğini yayımlamadan önce görürsünüz.",
        film: "Film: Mirli ile tanışın",
        shots: "Ekran görüntüsü: Stüdyo",
      },
      audiobooks: {
        title: "Sesli kitap ve podcast yapımcıları",
        body: "Bir taslağı bitmiş bir sesli kitaba dönüştürün: bir anlatıcı ve her karakter için bir ses, bir kez düzeltilen telaffuzlar, her bölümün altında müzik ve oda sesi, M4B ya da MP3 olarak dışa aktarmadan önce ACX kontrolü. Podcast'ler ve radyo tiyatroları da aynı stüdyoyu kullanır; üstüne podcast akışı olarak dışa aktarma gelir.",
        film: "Film: Taslaktan sesli kitaba",
        shots: "Ekran görüntüleri: Sesli kitap kadrosu, ACX kontrolü, Listen",
      },
      musicians: {
        title: "Müzisyenler ve şarkı yazarları",
        body: "Sözlerden bir şarkı taslağı çıkarın, üç farklı türde deneyin, beğendiğiniz sürümü uzatın ve stüdyoda yeniden işlemek için stem'lerine ayırın. MIDI klavyede bir melodi çalın, model onu yaylılarla ya da bakır nefeslilerle seslendirsin.",
        film: "Film: Bir şarkı yazın",
        shots: "Ekran görüntüsü: Müzik",
      },
      developers: {
        title: "Yerel yapay zekâ ve ajan geliştiricileri",
        body: "Tek bir uygulamanın ve tek bir API'nin arkasında {total} açık model; hepsi Python olmadan, yerel bir C++ çalışma ortamıyla çalışır. {tools} araçlı bir MCP sunucusu, OpenAI uyumlu konuşma rotaları, ekransız bir makine için Docker ve bir ajanın kendi başına izleyebileceği bir kurulum kılavuzu.",
        film: "Film: Claude'a söylemeniz yeter",
        shots: "Ekran görüntüleri: Modeller, Ajanlar",
      },
    },
  },
  facts: {
    title: "Bilgi sayfası",
    /** The fact sheet's rows, by id: the term and what it says. */
    items: {
      price: { term: "Fiyat", detail: "Ücretsiz. Abonelik, kredi ya da hesap yok." },
      licence: {
        term: "Lisans",
        detail:
          "Mirli MIT lisanslıdır. Her modelin ağırlıklarının kendi lisansı vardır, indirmeden önce gösterilir ve çıktıyla neler yapabileceğinize o lisans karar verir.",
      },
      makes: {
        term: "Neler üretir",
        detail:
          "Konuşma ve klonlanmış sesler, vokalli şarkılar, enstrümantal parçalar, ses efektleri ve ortam sesi döngüleri, ses dönüştürme, stem ayırma, çok kanallı miksler ve sesli kitaplar.",
      },
      models: {
        term: "Modeller",
        /** `{total}`, `{verified}` and `{optIn}` are the catalog's counts. */
        detail:
          "Katalogda {total} model var. {verified} model baştan sona doğrulanmış ve varsayılan olarak açıktır (Stable Audio 3.0 SFX, Stable Audio 3.0 Small Music, ACE-Step 1.5 Turbo, MiniMax Music 3); {optIn} model daha açılabilir, bunların 45'i metin okuma modelidir.",
      },
      voices: {
        term: "Sesler",
        detail:
          "Voice Lab'de hazır 8 başlangıç sesi, modellerde hazır gelen 50'den fazla ses ve 1 ila 5 klipten klonlama.",
      },
      runsOn: {
        term: "Nerede çalışır",
        detail:
          "Kendi bilgisayarınızda; bir model indirildikten sonra çevrimdışı. NVIDIA GPU'lar CUDA, Apple silicon ise Metal kullanır. Desteklenen bir GPU yoksa CPU'da çalışır; orada bir klip saniyeler yerine dakikalar sürer.",
      },
      runtime: {
        term: "Çalışma ortamı",
        /** `<link>` goes to the audio.cpp repository. */
        detail:
          "<link>audio.cpp</link>, yerel bir C++ çalışma ortamı. Python ya da CUDA araç seti kurmak gerekmez.",
      },
      install: {
        term: "Kurulum",
        detail:
          "Windows 10 ve 11 (x64), macOS (Apple silicon ve Intel, imzalı ve Apple onaylı), AppImage ya da .deb olarak Linux x64 ve ekransız bir sunucu için Docker.",
      },
      agents: {
        term: "Ajanlar için",
        detail:
          "{tools} araçlı bir MCP sunucusu, üç ajan becerisi (bir oyunun tüm ses geçişi dahil), yerel bir HTTP API ve OpenAI uyumlu konuşma ve transkripsiyon rotaları.",
      },
      data: {
        term: "Veriler",
        detail:
          "Sesler ~/.mirli altında WAV dosyaları olarak kaydedilir; kitaplık da yanlarında tek bir SQLite dosyasında durur. Hiçbir yere hiçbir şey gönderilmez.",
      },
      formerly: {
        term: "Eski adı",
        detail: "Soundbox. GitHub deposu: github.com/mirli-ai/soundbox.",
      },
      founder: { term: "Kurucu", detail: "Anthony Saviano" },
    },
  },
  timings: {
    title: "Bir üretim ne kadar sürer",
    body: "audio.cpp 0.9.2 ile bir RTX 5080 (16 GB) üzerinde ölçüldü. Sıcak, modelin zaten yüklü olduğu anlamına gelir. Daha küçük bir GPU daha yavaştır; yalnızca CPU'da aynı klip dakikalar sürer.",
    request: "İstek",
    model: "Model",
    time: "Süre",
    /** The table's rows, by id: what was asked for and how long it took. */
    rows: {
      sfx: { what: "5 sn ses efekti", time: "sıcak 1,3 sn, soğuk 11,8 sn" },
      instrumental: { what: "10 sn enstrümantal", time: "8,0 sn" },
      song: { what: "15 sn sözlü şarkı", time: "sıcak 15 sn, ilk yüklemede 151 sn" },
      orchestral: { what: "15 sn orkestral parça", time: "42 sn" },
      speech: { what: "Akışlı bir satırın ilk sesi", time: "yaklaşık 0,2 sn" },
    },
  },
  stills: {
    title: "Ekran görüntüleri ve GIF'ler",
    body: "Çalışan uygulamadan alındı. Tam boyutlu dosya için birine tıklayın.",
    gifs: "GIF'ler",
    /** The screenshots and GIFs, by id: alt text and caption. */
    items: {
      dashboard: {
        alt: "Koyu temada Mirli ana sayfası: en son seslerin üstünde stüdyo, müzik ve ses efektleri kısayolları",
        caption: "Ana sayfa; stüdyo, müzik ve ses efektleri kısayollarıyla.",
      },
      dashboardLight: {
        alt: "Açık temada Mirli ana sayfası: en son seslerin üstünde stüdyo, müzik ve ses efektleri kısayolları",
        caption: "Açık temada ana sayfa.",
      },
      voiceLab: {
        alt: "Voice Lab: bir klipten klonlanmış ya da bir modelde hazır gelen kayıtlı sesler kartlar hâlinde, altında aynı cümleyle birkaç sesi karşılaştırma kutusu",
        caption: "Başlangıç seslerinin, hazır seslerin ve klonlanmış seslerin durduğu Voice Lab.",
      },
      voiceClone: {
        alt: "Ses klonlama: tek bir konuşmacıya ait en fazla beş klibi yüklemek ya da kaydetmek için bir alan, bir klip süre sayacı ve sesin adı, modeli ve notları için alanlar",
        caption: "Tek bir konuşmacıya ait en fazla beş klipten ses klonlayın.",
      },
      studio: {
        alt: "Mirli stüdyosu: üç sese dağıtılmış bir senaryo ve altında beş kanalda anlatım, diyalog, müzik altyapısı, ortam sesi ve ses efektleri olan bir zaman çizelgesi",
        caption: "Stüdyo; zaman çizelgesinin üstünde üç sese dağıtılmış bir senaryoyla.",
      },
      music: {
        alt: "Music sayfası: model, lisans, söz anahtarı, stiller ve tempo içeren bir istek formunun yanında, biri oynatıcıda olan yedi üretilmiş parça",
        caption: "Müzik sayfası bir stil istemi ya da şarkı sözü alır.",
      },
      sfx: {
        alt: "SFX sayfası: istem oluşturucunun yanında modelleri, etiketleri ve süreleriyle on bir ses efekti",
        caption: "Ses efektleri sayfası. Her kayıt istemini, modelini ve seed değerini saklar.",
      },
      audiobookCast: {
        alt: "Sesli kitap düzenleyicisi: bölüm listesi, her birini kimin okuduğu etiketlenmiş bölüm paragrafları, anlatıcı ve her karakter için ses ve model gösteren Cast sekmesi ve bölümün zaman çizelgesi",
        caption: "Sesli kitap düzenleyicisi; anlatıcı ve her karakter için birer sesle.",
      },
      audiobookAcx: {
        alt: "ACX ön ayarıyla sesli kitap dışa aktarma penceresi: her bölümün RMS, tepe, gürültü tabanı ve oda sesi değerleri, geçti ya da kaldı olarak işaretlenmiş",
        caption: "Bir sesli kitap dışa aktarılmadan önceki ACX kontrolü.",
      },
      listenPlayer: {
        alt: "Tam ekranda Listen oynatıcısı: oynatma denetimlerinin üstünde, okunan paragrafı vurgulanmış kitap metni",
        caption: "Listen; metni takip ederek dinleme.",
      },
      agents: {
        alt: "Agents sayfası: günün çağrı sayıları, kopyalanıp yapıştırılabilen bağlantı komutları ve bağlanmış MCP istemcileri",
        caption: "Ajanlar sayfası, bağlanmış her MCP istemcisini ve neleri çağırdığını listeler.",
      },
      models: {
        alt: "Models sayfası: her biri ses efektleri, müzik ve ses için boyutuyla birer model adlandıran Fast, Balanced, Quality ve Max paketleri",
        caption: "Model paketleri ses efektleri, müzik ve ses için birer model kurar.",
      },
      threeModels: {
        alt: "Stable Audio 3.0 Small Music, MiniMax Music 3 ve ACE-Step 1.5 Turbo ile üretilmiş aynı istem ve seed, RTX 5080'de ölçülmüş üretim süreleriyle",
        caption: "Üç müzik modelinde aynı istem, üretim süreleriyle.",
      },
    },
  },
  brand: {
    title: "Logo, renkler ve yazı tipleri",
    body: "Logo, yuvarlatılmış bir karo üzerinde, bir ses dalgası olarak başlayan tek bir kalem çizgisiyle çizilmiş bir M'dir. Arka planınıza hangi karo uyuyorsa onu kullanın; lütfen rengini değiştirmeyin ya da yeniden çizmeyin.",
    png: "PNG, 1024 px",
    /** The two versions of the mark, by id. */
    marks: {
      dusk: { label: "Dusk karo", alt: "Mirli logosu, Dusk karo" },
      paper: { label: "Paper karo", alt: "Mirli logosu, Paper karo" },
    },
    colours: "Renkler",
    /** What each brand colour is for, by id. The names themselves stay English. */
    colourUses: {
      dusk: "Koyu temanın arka planı: sıcak bir koyu gri, asla saf siyah değil.",
      paper: "Açık temanın arka planı ve koyu temadaki metin.",
      ink: "Açık zemindeki metin, logo ve düğmeler.",
      chalk: "Koyu temadaki etiketler ve ikincil metin.",
      beak: "Sesin olduğu yer: oynatma imleci, çalışan bir model. Bir nokta ya da ince bir çizgi, asla metin değil.",
    },
    type: "Yazı tipleri",
    /** `<display>`, `<inter>` and `<courier>` set each font's name in that font. */
    typeBody:
      "Yalnızca logo, logo yazısı ve sayfa başlıkları için dar bir afiş yazı tipi olan <display>Big Shoulders Display</display>; arayüz ve uzun okunan her şey için <inter>Inter</inter>; etiketler ve her sesin altındaki kayıt satırı için <courier>Courier Prime</courier>. Üçü de SIL Open Font License altında ücretsizdir.",
  },
  links: {
    title: "Bağlantılar",
    items: {
      download: "Mirli'yi indirin",
      source: "GitHub'da kaynak kod",
      release: "GitHub'daki en son sürüm",
      docs: "Belgeler",
      voices: "Sesler",
      music: "Müzik örnekleri",
      sfx: "Ses efekti örnekleri",
      sfxLibrary: "Ücretsiz ses kitaplığı",
      studio: "Stüdyo",
      audiobooks: "Sesli kitaplar",
      models: "Modeller ve lisanslar",
      mcp: "MCP sunucusu",
    },
  },
  contact: {
    title: "İletişim",
    /** While a press address is set: `{email}` is it, `{investorEmail}` the investors' address. */
    email:
      "Mirli'nin kurucusu Anthony Saviano'dur. Röportajlar, inceleme soruları ya da başka bir biçimde dosya için <mail>{email}</mail> adresine e-posta gönderin. Yatırımcılar ve iş ortakları <invest>{investorEmail}</invest> adresine yazabilir.",
    /** While there is no press address yet. */
    issue:
      "Röportajlar, inceleme soruları ya da başka bir biçimde dosya için <issue>GitHub'da bir issue açın</issue>.",
  },
};

export default press;

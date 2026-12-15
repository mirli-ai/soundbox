import type { Messages } from "../en";

const models: Messages["models"] = {
  seo: {
    title: "Açık ağırlıklı ses modelleri: özellikler ve lisanslar | Mirli",
    description:
      "Ses efektleri, müzik, konuşma ve stem ayırma için {total} açık ağırlıklı ses modeli; Python olmadan, audio.cpp ile yerelde çalışır. Her biri için kaynaklarıyla birlikte lisans bulguları.",
  },
  title: "Mirli'nin çalıştırabildiği tüm modeller",
  lede: "Mirli model eğitmez. Başkalarının yaptığı {total} açık ağırlıklı modeli (ses efektleri, müzik, konuşma ve stem ayırma) audio.cpp ile kendi bilgisayarınızda çalıştırır. Bu sayfa, her birinin lisansı okunduğunda ne bulunduğunu, başvurulan her kaynağın bağlantısıyla birlikte kaydeder.",
  stats: {
    total: "model katalogda",
    listed: "varsayılan olarak açık; geri kalanı isteğe bağlı",
    nonCommercial: "ticari olmayan: ürettiklerini satamazsınız",
    unconfirmed: "lisansı teyit edilmemiş",
  },
  install: "Mirli'yi kurun",
  whatIs: "Mirli nedir",
  footer:
    "Kategoriler: {categories}. Her kayıt, modelin kendi deposuna ve lisansına bağlanır. Buradaki bir özete güvenmeden önce bu birincil kaynakları kontrol edin.",
  categories: {
    sfx: {
      label: "Ses efektleri",
      blurb: "Foley, darbe ve ortam sesleri için metinden sese: Mirli'nin asıl yapılma amacı.",
    },
    music: {
      label: "Müzik",
      blurb:
        "Metinden müziğe; bazıları şarkı sözüyle yönlendirilir, bazıları elinizdeki bir klibi uzatabilir ya da yeniden üretebilir.",
    },
    voice: {
      label: "Ses",
      blurb:
        "Metin okuma ve ses dönüştürme. Buradaki lisanslar katalogdaki en kısıtlayıcı lisanslardır ve izin soruları en çok burada keskinleşir.",
    },
    utility: {
      label: "Yardımcı",
      blurb: "Üretici değiller. Elinizdeki sesi alıp stem'lere ayırırlar.",
    },
  },
  status: {
    optIn: {
      label: "İsteğe bağlı",
      title: "Kataloğa eklendi ama Settings'ten açana kadar gizli.",
    },
    verified: {
      label: "Burada çalıştırıldı",
      title:
        "Buradan biri bu modeli Mirli üzerinden baştan sona çalıştırdı. Kalite ya da lisans iddiası değildir.",
    },
    untested: {
      label: "Burada test edilmedi",
      title: "Model kartından ve yükleyiciden kataloğa eklendi, ama burada hiç baştan sona çalıştırılmadı.",
    },
  },
  licence: {
    yes: { label: "Ticari kullanıma izin var", short: "Ticari kullanılabilir" },
    conditional: { label: "Ticari kullanım: koşullar geçerli", short: "Koşullu" },
    no: { label: "Yalnızca ticari olmayan kullanım", short: "Ticari değil" },
    unknown: { label: "Şartlar teyit edilmedi", short: "Teyit edilmedi" },
  },
  engine: {
    title: "Buradaki her model audio.cpp ile çalışır",
    about:
      "<repo>audio.cpp</repo>, ggml tabanlı bir C++ çıkarım motorudur (llama.cpp'nin ses dünyasındaki karşılığı); CUDA, HIP/ROCm, Metal, Vulkan ve CPU arka uçları vardır. Apache-2.0 lisanslıdır ve Mirli'nin üzerine kurulduğu bağımsız bir projedir.",
    noPython:
      "Pratik sonucu, bu listenin bu şekilde görünmesinin asıl nedenidir: <strong>çıkarım yolunda Python yok</strong>. Model başına sabitlenmiş torch sürümü yok, model başına virtualenv yok, sürücünüzle eşleştirilecek CUDA wheel yok. Tek bir yerel ikili dosya, model başına tek bir kuantize GGUF dosyası; yeni bir model eklemek yeni bir bağımlılık ağacı değil, bir katalog kaydıdır. Bu kadar uzun bir listenin bakımının yapılabilmesi de bu sayede.",
    github: "GitHub'da audio.cpp",
    gguf: "Hugging Face'teki GGUF dönüşümleri",
    howMirli: "Mirli onu nasıl kullanır",
  },
  licenceNote:
    "Bu sayfalardaki lisans ayrıntıları, bağlantısı verilen kaynak belgelerin özetidir ve en son {date} tarihinde kontrol edilmiştir. Hukuki tavsiye değildir ve Mirli hiçbir modelin yazarlarıyla bağlantılı değildir; ağırlıklar Hugging Face'ten kullanıcının kendi hesabı ve şartlarıyla iner. Şirket ve model adları emeğin kime ait olduğunu belirtir ve sahiplerine aittir. Bağlayıcı olan, bağlantısı verilen lisans metnidir; herhangi bir şey yayımlanmadan önce ticari kullanım her model için bu metne göre kontrol edilmelidir.",
  taglines: {
    "stable-audio-3-sfx":
      "Varsayılan ses efekti modeli: 44,1 kHz stereo, sekiz adım, yaklaşık 2,5 GB VRAM.",
    "stable-audio-3-small-music":
      "SFX modeliyle aynı yükleyici ve aynı ayak izi, ama müzik için ince ayarlanmış.",
    "ace-step":
      "Sözlü vokal üretir. Az adımlı örnekleme için damıtılmıştır ve uzatma, cover ve yeniden boyama yapabilen tek listelenmiş modeldir.",
    "minimax-music3":
      "Şarkı sözüyle yönlendirilir, yaklaşık 10 GB VRAM ister ve beş bileşenli bir paket yükleyen tek kayıttır.",
    "ace-step-base":
      "Turbo'nun damıtıldığı model. Daha yavaş, daha yüksek yönlendirme ister, kalite tavanı daha yüksek.",
    "ace-step-xl-turbo": "ACE-Step 1.5'in XL boyu; yine üretim başına sekiz adım.",
    "stable-audio-3-medium":
      "Small modellerin 2B'lik kardeşi: iki kat VRAM, aynı yükleyici, aynı lisans.",
    heartmula: "Apache-2.0 lisanslı müzik üretimi. Burada henüz çalıştırılmadı.",
    "minimax-h3":
      "Yaklaşık 36 GB VRAM ve ABD, AB, Birleşik Krallık ile Güney Kore'yi adıyla hariç tutan bir lisans.",
    "htdemucs-sep": "Dört stem: vokal, davul, bas, diğer. MIT kod, yalnızca araştırma amaçlı ağırlıklar.",
    "bs-roformer-sep":
      "MIT referans kodu. Checkpoint'in lisansı kaynağın hiçbir yerinde belirtilmemiş.",
    "mel-band-roformer-sep":
      "Vokal ayırma kardeşi. Yazarı MIT olarak etiketlemiş, ama yalnızca depo meta verisinde.",
    vibevoice: "MIT lisanslı, on dakikaya kadar konuşma.",
    kokoro: "49 yerleşik ses, 190 MB indirme, Apache-2.0. Klonlama yok.",
    chatterbox: "Düz MIT; gelir sınırı yok, erişim kapısı yok.",
    "fish-audio": "Yalnızca araştırma ve ticari olmayan kullanım. Ticari kullanım için yazılı anlaşma gerekir.",
    "index-tts2":
      "Hugging Face deposu lisans belirtmiyor. bilibili sözleşmesinin geçerli olduğunu varsayın.",
    "index-tts2-5": "Aylık 100 milyon kullanıcının ya da 1 milyar RMB gelirin altında ticari kullanım serbest.",
    "higgs-audio-tts":
      "Varsayılan olarak ticari değil; ama kaynak gösteren içerik üreticilerinin para kazanmasına izin veren bir istisnası var.",
    vevo2: "MIT kod, CC-BY-NC-ND ağırlıklar. Çalıştırdığınız şey ağırlıklar olduğu için ticari değil.",
    "neutts-2e":
      "İki kaynak iki farklı lisans veriyor. Bu sayfa daha katı olanı izliyor: 5 milyon $ gelir sınırı.",
    "supertonic-3": "Yaklaşık 800 MB VRAM, kullanım kısıtlamalarıyla birlikte Open RAIL-M lisanslı.",
    dramabox: "Yaklaşık 21 GB VRAM, 10 milyon $ gelir sınırı ve üzerinde model eğitemeyeceğiniz çıktılar.",
    omnivoice: "Apache-2.0 kod, CC-BY-NC ağırlıklar. Ticari değil.",
    "seed-vc": "Buradaki tek copyleft kayıt: hem kodda hem ağırlıklarda GPL-3.0.",
    rvc: "Hem kodda hem ağırlıklarda MIT. Paketle gelen bileşenler ayrıca kontrol edilmedi.",
    "miocodec-vc": "Yaklaşık 700 MB VRAM. MIT. Kaynağında bir codec.",
    "confucius4-tts": "Apache-2.0, 14 dil, ses klonlama ve izin maddesi yok.",
    "inflect-micro-v2": "9,36 milyon parametre, yaklaşık 400 MB, tek bir sabit sentetik ses. Apache-2.0.",
    voxcpm2: "Ağırlıklarda ve kodda Apache-2.0; kartında ticari kullanımın serbest olduğu yazıyor.",
    "moss-tts-local": "OpenMOSS ikilisinin 4B'lik yarısı. Apache-2.0, yaklaşık 8,6 GB VRAM.",
    "moss-tts-nano": "100 milyon parametre, yaklaşık 600 MB VRAM, 4B'lik kardeşiyle aynı Apache-2.0.",
    miotts: "Apache-2.0 bir taban üzerinde Apache-2.0, yani devralınan kısıtlama yok.",
    "irodori-tts-500m-v3": "Kompakt Irodori: MIT, yaklaşık 1,5 GB VRAM.",
    "irodori-tts-600m-v3-voicedesign":
      "Sesi kelimelerle tarif edin; klip gerekmez. MIT ve filigranlı.",
    "irodori-tts-v4-small": "Burada bulunan en yeni Irodori. Kartı daha yenisini gösteriyor.",
    "dots-tts-soar": "Apache-2.0 ve erişim kapısı yok; buradaki üç dots.tts sürümünden biri.",
    "dots-tts-mf": "Apache-2.0; lisans metnine karttan bağlantı verilmiş.",
    "dots-tts-edit": "Kardeşleri Apache-2.0. Bu ise 'other' diyor ve hiçbir lisansın adını vermiyor.",
    "qwen3-tts-0-6b-base": "Küçük Qwen3 TTS. Apache-2.0, erişim kapısı yok, yaklaşık 2,5 GB.",
    "qwen3-tts-1-7b-base": "Daha büyük Qwen3 TTS temel modeli. Apache-2.0, erişim kapısı yok, yaklaşık 3,3 GB.",
    "qwen3-tts-1-7b-customvoice":
      "Bir referanstan ses klonlar. Apache-2.0, izin maddesi yok.",
    "qwen3-tts-1-7b-voicedesign": "Sesi metinle tarif edin; klonlama yok. Apache-2.0, erişim kapısı yok.",
    "pocket-tts":
      "26 adlandırılmış konuşmacı, CC-BY-4.0 ağırlıklar ve her ses için ayrı bir lisans.",
    "pocket-tts-german": "Almanca paket. Aynı ağırlık lisansı, ses başına aynı uyarı.",
    "pocket-tts-italian": "İtalyanca paket. Aynı ağırlık lisansı, ses başına aynı uyarı.",
    "pocket-tts-portuguese":
      "Portekizce paket. Aynı ağırlık lisansı, ses başına aynı uyarı.",
    "pocket-tts-spanish": "İspanyolca paket. Aynı ağırlık lisansı, ses başına aynı uyarı.",
  },
};

export default models;

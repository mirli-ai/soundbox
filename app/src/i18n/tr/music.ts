import type { Messages } from "../en";

const music: Messages["music"] = {
  seo: {
    title: "Ücretsiz yapay zekâ müzik üretici: şarkılar ve enstrümantaller | Mirli",
    description:
      "Bir metin isteminden enstrümantal parçalar ve sözlü şarkılar yapın. Mirli ücretsiz, açık kaynaklı bir yapay zekâ müzik üreticisidir. Country ve reggaetondan K-pop ve drift phonk'a kadar {count} tam uzunlukta parçayı, her birinin arkasındaki istemin tam hâliyle dinleyin.",
    breadcrumb: "Müzik",
  },
  rail: {
    music: "Müzik",
    genres: "Türler",
    links: {
      overview: "Genel bakış",
      library: "Kitaplık",
      craft: "İstem nasıl yazılır",
    },
    cta: {
      title: "Kendinizinkini yapın",
      body: "Buradaki her istemi kopyalayabilir, düzenleyebilir ve yeniden üretebilirsiniz.",
      action: "Üreticiyi açın",
    },
  },
  player: {
    play: "{title} parçasını oynat",
    pause: "{title} parçasını duraklat",
    copyCurrent: "Bu parçanın istemini kopyala",
  },
  hero: {
    eyebrow: "Ücretsiz · Açık kaynak · Kendi bilgisayarınızda çalışır",
    title: "Ücretsiz yapay zekâ müzik üretici",
    lede:
      "Bir parçayı anlatın; enstrümantal bir parça ya da sözlerinizi söyleyen tam bir şarkı alın. Her örnek, onu üreten istemle birlikte gelir.",
    generate: "Kendiniz üretin",
    browse: "Kitaplığa göz atın",
  },
  listen: {
    title: "Dinleyin",
    all: { one: "Tüm {count} parça", other: "Tüm {count} parça" },
    madeWith: "{models} ile yapıldı.",
  },
  genres: {
    title: "Türe göre göz atın",
  },
  how: {
    title: "Nasıl çalışır",
    more: "İstem nasıl yazılır",
    steps: {
      describe: {
        label: "Anlatın",
        body: "Tür, enstrümanlar, tempo ve ruh hâli; sade bir dille.",
      },
      lyrics: {
        label: "Söz ekleyin",
        body: "İsteğe bağlı. Kıtayı ve nakaratı etiketleyin, model onları söylesin.",
      },
      render: {
        label: "Üretin",
        body: "Kendi bilgisayarınızda, ücretsiz; hesap yok, parça başına fatura yok.",
      },
    },
  },
  faq: {
    title: "Sorular",
    items: {
      free: {
        question: "Gerçekten ücretsiz mi?",
        answer:
          "Evet. Mirli MIT lisanslıdır ve müzik modelleri kendi bilgisayarınızda çalışır; bu yüzden hesap, abonelik ya da kredi sistemi yoktur.",
      },
      commercial: {
        question: "Müziği ticari olarak kullanabilir miyim?",
        answer:
          "Bu, parçayı üreten modele bağlıdır ve her parça kendi modelini belirtir. ACE-Step 1.5 MIT lisanslıdır, gelir sınırı yoktur. Stable Audio 3.0 Small Music, yıllık geliriniz 1 milyon $'ın altındaysa ticari kullanım için ücretsizdir.",
      },
      vocals: {
        question: "Sözlerimi söyleyebilir mi?",
        answer:
          "Evet. ACE-Step 1.5 ve MiniMax-Music3 bir söz metni alır ve onu söyler. Buradaki şarkılar İngilizce, İspanyolca, Portekizce ve Korece söyleniyor.",
      },
      hardware: {
        question: "Hangi donanıma ihtiyacım var?",
        answer:
          "Stable Audio 3.0 Small Music yaklaşık 2,4 GB, ACE-Step 1.5 Turbo ise yaklaşık 7,1 GB video belleği ister. XL modeller yaklaşık 14 GB ister. Her model işlemcide de çalışır, yalnızca daha yavaş.",
      },
    },
  },
  closing: {
    body: "Bir sonrakini kendiniz yapın.",
    download: "Mirli'yi indirin",
  },
};

export default music;

import type { Messages } from "../en";

const tracks: Messages["tracks"] = {
  player: {
    position: "Konum",
    positionValue: "{time} / {duration}",
    play: "Oynat: {title}",
    pause: "Duraklat: {title}",
    nowPlaying: "Şimdi çalıyor",
    closePlayer: "Oynatıcıyı kapat",
    previous: "Önceki",
    next: "Sonraki",
  },
  rail: {
    label: "Bu sayfada",
  },
  shelf: {
    back: "Geri kaydır",
    forward: "İleri kaydır",
    backNamed: "{title} rafını geri kaydır",
    forwardNamed: "{title} rafını ileri kaydır",
  },
  voices: {
    search: "Seslerde ara",
    filters: "Filtreler",
    count: "{total} sesten {shown} tanesi",
    none: "Eşleşen ses yok",
    clear: "Filtreleri temizle",
  },
  samples: {
    placeholder: "Yer tutucu",
    placeholderLog: "yer tutucu",
    placeholderNote: "Model üretimi değil.",
    otherModel: "{title} örneğini başka bir modelde dinleyin",
    copyPrompt: "İstemi kopyala",
    download: "İndir: {title}",
    filter: "{count} örneği filtrele",
    filterLabel: "Örnekleri filtrele",
    byModel: "Modele göre",
    allModels: "Tüm modeller",
    comparedOne:
      "Buradaki bir istem birden fazla modelde üretildi. Aynı kelimeleri başka bir modelde dinlemek için istemin altından geçiş yapın.",
    comparedMany:
      "Buradaki istemlerden {count} tanesi birden fazla modelde üretildi. Aynı kelimeleri başka bir modelde dinlemek için istemin altından geçiş yapın.",
    showMore: "{count} tane daha göster",
    none: "Bu koleksiyonda buna uyan bir örnek yok. Sayfadaki her istem bir başlangıç noktasıdır: bir kelimeyi değiştirin ve gerçekten ihtiyacınız olanı üretin.",
  },
};

export default tracks;

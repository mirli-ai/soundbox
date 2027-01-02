import type { Messages } from "../en";

const download: Messages["download"] = {
  seo: {
    title: "Mirli'yi Windows, macOS ve Linux için ücretsiz indirin",
    description:
      "Mirli masaüstü uygulamasını Windows 10/11, macOS ya da Linux için indirin. Ücretsiz, açık kaynak, hesap gerekmez. Modeller uygulamanın içinden iner.",
  },
  hero: {
    latest: "En yeni",
    free: "Ücretsiz ve açık kaynak",
    headline: ["ElevenLabs ve Suno'ya", "ücretsiz, açık kaynaklı alternatif"],
    lede: "Ses efektleri, müzik ve sesler.",
    downloadMirli: "Mirli'yi indir",
    oneInstaller: "Tek yükleyici, her şey içinde",
    everyPlatform: "tüm platformlar",
    cloud: "GPU yok mu? Mirli Cloud",
  },
  star: "GitHub'da yıldız verin",
  installers: {
    label: "Kurulum",
    title: "Platformunuzu seçin",
    body: "Her şeyi içinde barındıran tek bir yükleyici. Modeller, onları ilk kullandığınızda uygulamanın içinden iner. Mirli'nin eski adı Soundbox'tı.",
    yours: "Sizinki",
    latestRelease: "En son sürüm",
    windows:
      "Yükleyici henüz imzalı olmadığı için Windows uyarı gösterebilir. Önce <b>More info</b>, ardından <b>Run anyway</b> seçeneğini seçin.",
    mac:
      ".dmg dosyasını açın ve uygulamayı <b>Uygulamalar</b> klasörüne sürükleyin. Uygulama imzalı ve Apple tarafından onaylı.",
    linux:
      "Linux mu kullanıyorsunuz? <latest>Son sürümde</latest> bir AppImage ve bir .deb var. Eski sürümler <releases>sürümler sayfasında</releases>.",
  },
  cloud: {
    soon: "Yakında",
    title: "Ekran kartınız yok mu?",
    body: "Mirli Cloud modelleri sizin yerinize, tarayıcınızdan ya da uygulamadan çalıştırır; yalnızca ürettiğiniz kadar ödersiniz. Bekleme listesine katılın; açıldığında size bir kez e-posta göndereceğiz.",
    cta: "Bekleme listesine katılın",
  },
  proof: {
    label: "Kutunun içinde",
    title: "Nasıl çalıştığını izleyin",
    body: "GitHub'dan canlı sayılarla, uygulamaya otuz saniyelik bir bakış.",
    video:
      "Otuz saniyede Mirli: bir istem yazın, ses efektlerini, müziği ve sesleri dinleyin, model değiştirin",
    stars: "GitHub yıldızı",
    downloads: "Toplam yükleyici indirmesi",
    latestDownloads: "{version} için {count}",
    forks: "Fork",
    inside: {
      app: "<title>Masaüstü uygulaması</title> <rest>ve yerel sunucusu. Bilgisayarınızdan hiçbir şey dışarı çıkmaz.</rest>",
      engine: "<title>audio.cpp</title> <rest>yerel motor. Kurulacak Python yok.</rest>",
      mcp: "<title>Bir MCP sunucusu</title> <rest>böylece Claude Code ve Cursor da ses üretebilir.</rest>",
    },
  },
  outro: {
    title: "Herkesin gözü önünde geliştirildi.",
    body: "Kodu okuyun, bir sorun bildirin, bir pull request gönderin. Bir yıldız, sonraki kişinin onu bulmasına yardımcı olur.",
    issues: "Sorunlar",
  },
  timeline: {
    label:
      "Bir Mirli stüdyo zaman çizelgesi: üretilmiş ses efektlerinden oluşan dört kanal (bir ortam sesi altyapısı, ayak sesleri, kapı ve cam darbeleri ve iki tasarlanmış riser), üzerlerinde ilerleyen bir oynatma imleciyle zamana göre dizilmiş.",
    window: "Studio: ürettiğiniz her ses, düzenlenmiş hâlde",
  },
  siteVideo: {
    fallback: "Videoyu indirin",
  },
};

export default download;

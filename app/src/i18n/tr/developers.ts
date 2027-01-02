import type { Messages } from "../en";

const developers: Messages["developers"] = {
  seo: {
    title: "Geliştiriciler ve yapay zekâ ajanları için Mirli: MCP sunucusu, HTTP API ve kurulum",
    description:
      "Bir yapay zekâ ajanının Mirli'yi kurup kullanması için gereken her şey tek sayfada: masaüstü, Docker ve kaynak koddan kurulum, Claude Code, Cursor, VS Code ve Codex için MCP yapılandırması, tüm MCP araçları, curl ile HTTP API, ortam değişkenleri ve donanım sınırları.",
  },
  hero: {
    eyebrow: "Geliştiriciler · yapay zekâ ajanları için",
    title: "Bir ajanın Mirli'yi çalıştırmak için ihtiyaç duyduğu her şey",
    summary:
      "Mirli, açık ağırlıklı modellerle kendi bilgisayarınızda ses efektleri, müzik, konuşma ve klonlanmış sesler üreten ücretsiz ve açık kaynaklı (MIT) bir uygulamadır. Çıkarım, audio.cpp motoru aracılığıyla NVIDIA, Apple ya da CPU arka ucunda yerelde çalışır; bu yüzden hesap, API anahtarı ya da üretim başına maliyet yoktur. Tek bir yerel sunucu süreci masaüstü ve web arayüzünü, bir HTTP API'yi ve bir MCP sunucusunu 127.0.0.1:17494 üzerinde sunar ve her sonuç, mutlak yolu olan diskteki bir WAV dosyasıdır.",
    identifiers:
      "Bazı tanımlayıcılar eski adı korudu ve yazmanız gereken de onlardır: MCP araçları <code>soundbox.*</code>, CLI <code>soundbox</code> ve imaj <code>{image}</code>. Ortam değişkenleri <code>MIRLI_*</code>; eski <code>SOUNDBOX_*</code> adları hâlâ çalışır ve 0.5.0 ile önceki sürümlerin okuduğu tek adlar bunlardır. Sürüm {version}.",
    connect: "MCP sunucusunu bağlayın",
    markdown: "Bu sayfanın Markdown hâli",
  },
  facts: [
    { label: "Sunucu" },
    { label: "MCP uç noktası", value: "`{url}` (Streamable HTTP)" },
    { label: "Sağlık kontrolü" },
    {
      label: "Kimlik doğrulama",
      value:
        "Varsayılan olarak yok; sunucu loopback adresine bağlanır. `Authorization: Bearer <token>` istemek için `MIRLI_API_TOKEN` ayarlayın.",
    },
    { label: "Çıktı", value: "Yerel diskte WAV dosyaları, mutlak yollar olarak döner" },
    { label: "Lisans", value: "MIT (uygulama). Her modelin kendi lisansı vardır." },
    { label: "Docker imajı", value: "`{image}:latest` (amd64), NVIDIA için `:cuda`" },
    { label: "Kaynak kod" },
  ],
  nav: {
    label: "Bu sayfada",
  },
  sections: {
    install: "Kurulum",
    connect: "MCP sunucusunu bağlayın",
    tools: "MCP araçları ({count})",
    api: "HTTP API",
    env: "Ortam değişkenleri",
    limits: "Donanım ve sınırlar",
    docs: "Tüm belgeler",
  },
  copy: {
    step: "Kopyala: {title}",
    config: "{client} yapılandırmasını kopyala",
    configFile: "{client} yapılandırma dosyasını kopyala",
  },
  install: {
    intro:
      "Üç yol var. Üçü de 127.0.0.1:17494 üzerindeki aynı sunucuyla sonuçlanır; bu sunucu aynı zamanda MCP sunucusudur.",
    paths: {
      desktop: {
        title: "Masaüstü uygulaması (Windows, macOS)",
        when: "Bir kişinin kendi Windows 10/11 x64 ya da macOS bilgisayarı (Apple silicon veya Intel).",
        steps: [
          "Bilgisayara uygun yükleyiciyi https://mirli.app/download/ adresinden indirin (en son GitHub sürümü: bir `x64-setup.exe`, bir `aarch64.dmg` ya da bir `x64.dmg`) ve çalıştırın. Uygulama kendi Node'unu ve sunucusunu içinde taşır.",
          "Windows yükleyicisi henüz imzalı değil, bu yüzden ilk açılışta SmartScreen görünür. Bir ajan bunu geçemez; kişiden onaylamasını isteyin. macOS uygulaması imzalı ve Apple tarafından onaylı.",
          "Uygulama açıkken sunucu `127.0.0.1:17494` adresinde yanıt verir:",
        ],
      },
      docker: {
        title: "Docker (Linux sunucu, NAS, kiralık GPU)",
        when: "Ekransız bir makine. Sunucu ve web arayüzü tek bir konteynerde, masaüstü uygulaması yok. Hazır imajlar yalnızca amd64.",
        steps: [
          "CPU imajı, port yalnızca loopback üzerinde yayımlanır:",
          "NVIDIA GPU (NVIDIA Container Toolkit ve CUDA 12.9'u destekleyen bir sürücü gerekir; GeForce'ta 575 ya da daha yenisi):",
          "audio.cpp çalışma ortamı imajda zaten var. Konteynerin içinde bir model indirin:",
          "Her sürüm ayrıca sürüm numarasıyla etiketlenir (`:vX.Y.Z`, `:vX.Y.Z-cuda`). `MIRLI_API_TOKEN` ayarlanmadıkça kimlik doğrulama yoktur, bu yüzden `0.0.0.0:17494` adresini asla bir token ya da kimlik doğrulayan bir proxy olmadan yayımlamayın. `/mcp` adresine localhost dışında bir adla ulaşmak için o adın `MIRLI_ALLOWED_HOSTS` içinde olması gerekir.",
        ],
      },
      source: {
        title: "Kaynak koddan (Linux ya da herhangi bir işletim sistemi)",
        when: "Linux masaüstleri, geliştirme ya da arm64. Node 22.12+ ve git gerekir. CLI npm'de yayımlanmıyor.",
        steps: [
          "Depoyu klonlayın, derleyin, bu makine için audio.cpp çalışma ortamını kurun ve sunucuyu başlatın:",
          "`npx mirli` sunucuyu 17494 portunda başlatır ve web uygulamasını aynı adreste sunar. `npx mirli --help` alt komutları listeler.",
        ],
      },
    },
    rulesTitle: "Mirli'yi kuran bir ajan için kurallar",
    rules: [
      "Önce donanımı kontrol edin. `GET /api/health`, `device` (`cuda`, `metal` ya da `cpu`), `gpu_name`, `vram_total_mb` ve `vram_free_mb` değerlerini bildirir.",
      "Her modeli indirmeden önce maliyetini söyleyin: `GET /api/models`, `vram_estimate_mb`, `license.name` ve `license.commercial` (`yes`, `conditional` ya da `no`) değerlerini verir. Bir onay bekleyin.",
      "Bir model lisansını asla kişi adına kabul etmeyin.",
      "Zaten kurulu olan ağırlıkları yeniden kullanın; bunlar `~/.mirli/models` altında durur ve tüm profiller tarafından paylaşılır.",
      "Ağ ya da güvenlik duvarı ayarlarını değiştirmeyin. Sunucu loopback adresine bağlanır ve hiçbir şeyin açılmasına ihtiyaç duymaz.",
    ],
    walkthrough: "Adım adım tam rehber: <link>docs/INSTALL-AGENT.md</link>.",
  },
  connect: {
    intro:
      "Streamable HTTP üzerinden tek bir uç nokta, <code>{url}</code>; varsayılan olarak anahtar gerekmez. Uygulamanın ya da <code>soundbox</code> sunucusunun çalışıyor olması gerekir.",
    orIn: "Ya da {where} içinde:",
    source: "Söz dizimi <docs>{client} belgelerinden</docs>.",
    clients: {
      "claude-code": {
        where: "Bir terminalde çalıştırın",
        note: 'Her projede kullanılabilir olması için `--scope user` ekleyin. Bir erişim token\'ı ile `--header "Authorization: Bearer <token>"` ekleyin.',
      },
      cursor: {
        where: "`~/.cursor/mcp.json` (tüm projeler) ya da `.cursor/mcp.json` (tek proje)",
        install: "Cursor'a ekle",
      },
      vscode: {
        where: "Bir terminalde çalıştırın",
        file: "`.vscode/mcp.json`",
        install: "VS Code'a ekle",
      },
      codex: {
        where: "Bir terminalde çalıştırın",
        file: "`~/.codex/config.toml`",
      },
      gemini: {
        where: "Bir terminalde çalıştırın",
        file: "`~/.gemini/settings.json` (`httpUrl` Streamable HTTP demektir; `url` SSE anlamına gelir)",
      },
      zed: {
        where: "Zed'in `settings.json` dosyası",
      },
      stdio: {
        where: "`claude_desktop_config.json` ya da istemcinin kendi MCP yapılandırması",
        note: "Claude Desktop'ın yapılandırma dosyası stdio sunucularını alır; özel bağlayıcıları ise Anthropic'in bulutundan bağlanır ve 127.0.0.1'e ulaşamaz. stdio köprüsü çalışan sunucuya vekillik eder ve hiçbir model yüklemez. `npm run build` sonrasında bir kaynak kod kopyası ve mutlak bir yol gerektirir ve altı aracı kapsar: `generate`, `enhance_prompt`, `list_models`, `list_sounds`, `get_sound` ve `delete_sound`. Geri kalanı için HTTP kullanın. `MIRLI_URL` ve `MIRLI_API_TOKEN` onu başka bir sunucuya yönlendirir.",
      },
    },
    notes: [
      "MCP sunucusu ana Mirli sürecinin içinde çalışır. Ayrı bir arka plan hizmeti yoktur: uygulama ya da `soundbox` sunucusu çalışıyorsa araçlar oradadır; çalışmıyorsa bağlantı başarısız olur.",
      "URL'nin sonunda eğik çizgi yoktur.",
      "Yukarıdaki yapılandırmalardaki sunucu adı (`soundbox`) istemci tarafındaki etikettir; ona ne ad verirseniz verin araç adları `soundbox.*` olarak kalır.",
      "Üretim sıralıdır: tek GPU, aynı anda tek iş. Paralel çağrılar kuyruğa girer. Tek bir fikrin birkaç farklı kaydı için `variations` kullanın.",
      "Araç çağrıları ses diske yazılana kadar bekler ve mutlak dosya yolları döndürür; bu yüzden MCP üzerinden sorgulanacak bir iş kimliği yoktur.",
      "Lisanslar model başınadır. `mirli.list_models`, `commercial_use` değerini yes, conditional ya da no olarak bildirir; ticari bir iş için üretmeden önce kontrol edin.",
      "İsteğe bağlı ajan becerileri sunucuyla birlikte gelir: `mirli skills install` onları `~/.claude/skills/` klasörüne kopyalar (`~/.cursor/skills/` için `--target cursor`).",
    ],
  },
  tools: {
    intro:
      "Derleme sırasında sunucunun kaynak kodundan okunur; yani bu liste sunucunun kaydettiği araçların ta kendisidir. Açıklamalar sunucunun modele gönderdikleridir. <code>?</code> isteğe bağlı bir argümanı gösterir. Gruplara ayrılmış anlatım <reference>MCP başvurusunda</reference>.",
    noArgs: "Argüman yok.",
  },
  api: {
    intro:
      "MCP olmadan aynı sunucu. Betiklerden, oyun motorlarından ve MCP istemcisi olmayan her şeyden kullanışlıdır.",
    rules: [
      "Temel URL `http://127.0.0.1:17494`, giriş ve çıkış JSON.",
      "`Host` başlığı `localhost`, `127.0.0.1` ya da `[::1]` (veya `MIRLI_ALLOWED_HOSTS` içindeki bir ad) olmalıdır; diğer her şey `403` döner. Bu, DNS rebinding saldırılarını engeller.",
      "`/api/` altındaki `POST`, `PUT`, `PATCH` ve `DELETE` istekleri `Content-Type: application/json` (yüklemelerde ham bir ses türü) ya da bir `X-Soundbox` başlığı gerektirir; yoksa `403` alırlar.",
      "`MIRLI_API_TOKEN` ayarlıysa `/api/*`, `/v1/*`, `/mcp`, `/files` ve `/artwork` için `Authorization: Bearer <token>` gerekir; `GET /api/health` açık kalır.",
    ],
    examples: [
      {
        title: "Çalışıyor mu, hangi donanımda?",
        text: "Sürüm, `device` (`cuda`, `metal` ya da `cpu`), GPU adı, VRAM, yüklü model ve kuyruk uzunluğu. Bir token ayarlı olsa bile açık kalır.",
      },
      {
        title: "Hangi modeller var?",
        text: "Etkin her model; `status` (`installed`, `loaded`, …), lisans, `max_duration_s` ve `vram_estimate_mb` ile birlikte.",
      },
      {
        title: "Bir model indirin",
        text: "`202 { job_id }` döndürür. JSON gövdesi olmayan bir POST, `X-Soundbox` başlığına ihtiyaç duyar.",
      },
      {
        title: "Tek çağrıda üretip WAV'ı geri alın",
        text: "`POST /api/render` tek bir iş çalıştırır, bekler ve `200 audio/wav` ile yanıt verir. Gövde bir `/api/generate` ya da `/api/speak` gövdesidir. Hatalı girişte `400`, kuyruk doluyken `429`.",
      },
      {
        title: "Bir üretimi kuyruğa alın ve işi takip edin",
        text: "`POST /api/generate`, `202 { job_id }` döndürür. `status` değeri `done` olana kadar `GET /api/jobs/{id}` (ya da sunucu tarafından gönderilen olaylar için `GET /api/jobs/{id}/events`) sorgulayın, ardından `result.sounds` alanını okuyun.",
      },
      {
        title: "Bir sesi ve dosyasını bulun",
        text: "`GET /api/sounds` kitaplıkta arama yapar; her ses `path` (mutlak) ve `duration_s` taşır.",
      },
      {
        title: "Konuşmayı üretilirken akışla alın",
        text: '`POST /api/speak/stream`, base64 kodlu 16 bit PCM ile ya da `format: "pcm"` ile ham PCM olarak sunucu tarafından gönderilen olaylar yollar. Bir iş değildir: GPU\'yu tutar, asla kuyruğa girmez (meşgulken `409`) ve bağlantıyı kapatmak onu iptal eder.',
      },
    ],
    reference: "Gövdeleri ve yanıtlarıyla tüm rotalar: <link>HTTP API başvurusu</link>.",
  },
  env: {
    intro: "Derleme sırasında <link>ortam değişkenleri sayfasındaki</link> tablodan okunur.",
  },
  limits: [
    { label: "NVIDIA GPU", value: "CUDA. Doğrulanmış modeller için birkaç GB VRAM yeterli; MiniMax Music 3 yaklaşık 10 GB ister." },
    { label: "Apple silicon", value: "Metal; Apple silicon ve Intel için yükleyiciler var." },
    {
      label: "AMD ya da Intel GPU",
      value: "`MIRLI_AUDIOCPP_BACKEND=vulkan` ayarlanmadıkça CPU'da çalışır. Vulkan, doğrulanmış modellerde henüz teyit edilmedi.",
    },
    { label: "GPU yok", value: "Çalışır ama yavaş: GPU'da saniyeler süren bir klip CPU'da dakikalar sürer." },
    { label: "Disk", value: "Model ağırlıkları tanesi bir ile on gigabayt arasındadır ve `~/.mirli/models` altında durur." },
    { label: "Klip uzunluğu", value: "`duration_s` 0.5–300, her modelin kendi `max_duration_s` değeriyle sınırlanır (bkz. `mirli.list_models`)." },
    { label: "Eşzamanlılık", value: "Tek GPU'da aynı anda tek iş; diğerleri kuyruğa girer. Akışlar asla kuyruğa girmez ve GPU meşgulken `409` ile yanıt verir." },
    { label: "Uzun üretimler", value: "`/api/render` isteği açık tutar. Yaklaşık 100 sn zaman aşımı olan bir proxy'nin arkasında `/api/generate` kullanın ve işi takip edin." },
    { label: "Platformlar", value: "Windows 10/11 x64, macOS ve Linux x64 (AppImage, .deb) için masaüstü yükleyicileri. Linux arm64 kaynak koddan ya da Docker ile çalışır. Docker imajları yalnızca amd64." },
  ],
  docs: {
    items: [
      { label: "Bir kodlama ajanıyla kurulum", blurb: "Bir ajan için yazılmış adım adım rehber." },
      { label: "Kurulum", blurb: "CLI, audio.cpp arka uçları, modeller, Docker, erişim token'ları, tüm ortam değişkenleri." },
      { label: "MCP başvurusu", blurb: "Argümanlarıyla tüm araçlar, stdio köprüsü, telemetri, beceriler." },
      { label: "HTTP API", blurb: "Tüm rotalar, istek kuralları, iş ve model yapıları." },
      { label: "Konuşma akışı", blurb: "İstemci örnekleriyle SSE ve ham PCM konuşma akışları." },
      { label: "audio.cpp", blurb: "Yerel motor, arka uçları ve hangisinin nasıl seçileceği." },
      { label: "Modeller", blurb: "Çalıştırdığı tüm modeller ve lisansları." },
    ],
    filesTitle: "Makinelerin okuyabileceği dosyalar",
    files: [
      "Aynı içerik, düz Markdown olarak.",
      "Dil modelleri için sitenin özenle hazırlanmış bir haritası (llmstxt.org).",
      "Bu sayfa ile MCP, API ve kurulum belgeleri tek dosyada.",
      "Sunucunun MCP Registry kaydı.",
      "Kodlama ajanları için kodun nasıl derleneceği, test edileceği ve değiştirileceği.",
    ],
  },
};

export default developers;

<div align="center">

# Mirli

**ElevenLabs ve Suno'ya ücretsiz, açık kaynaklı ve yerel bir alternatif.**

Açık ağırlıklı modelleri kendi bilgisayarınızda çalıştıran bir yapay zekâ ses efekti
üreticisi, yapay zekâ müzik ve şarkı üreticisi, metin okuma ve ses klonlama
uygulaması. Hepsini çok kanallı bir zaman çizelgesinde düzenleyin, konuşmayı bir
oyuna ya da sohbet ajanına akış olarak gönderin veya Claude Code, Cursor ya da
herhangi bir MCP ajanının onu yönetmesine izin verin. Hesap yok, kredi yok,
çevrimdışı çalışır. MIT lisanslı.

[İndir](#kurulum) · [Özellikler](#özellikler) · [Ajanlar için](#ajanlar-için) · [Modeller](#modeller) · [Belgeler](#belgeler) · [Web sitesi](https://mirli.app/tr/) · [Patreon](https://patreon.com/soundboxai)

[English](../../README.md) · [Español](README.es.md) · [Deutsch](README.de.md) · [Português (Brasil)](README.pt-br.md) · [简体中文](README.zh-cn.md) · [Français](README.fr.md) · [العربية](README.ar.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · **Türkçe** · [Bahasa Indonesia](README.id.md) · [Tiếng Việt](README.vi.md) · [Polski](README.pl.md)

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-mirli-ai-soundbox-07cf9153/badge.svg)](https://www.tensorblock.co/mcp/servers/github-mirli-ai-soundbox-07cf9153)

[![En son sürüm](https://img.shields.io/github/v/release/mirli-ai/soundbox?label=release)](https://github.com/mirli-ai/soundbox/releases/latest)
[![MIT lisansı](https://img.shields.io/badge/licence-MIT-2ea44f)](../../LICENSE)
[![MCP sunucusu](https://img.shields.io/badge/MCP-27%20tools-6b4fbb)](../../docs/MCP.md)
[![Patreon](https://img.shields.io/badge/Patreon-support-f96854?logo=patreon&logoColor=white)](https://patreon.com/soundboxai)

<img src="../../site/public/product/app-studio.webp" alt="Mirli stüdyosu: üç sese dağıtılmış bir senaryo, altında beş kanalda anlatım, diyalog, müzik altyapısı, ortam sesi ve ses efektleri olan bir zaman çizelgesi ve yanında kitaplık" width="880">

</div>

> Mirli'nin eski adı Soundbox'tı ve depo bu adı koruyor. Komut `mirli`, MCP
> araçları da `mirli.*`; eski `soundbox` komutu ve `soundbox.*` araç adları
> hâlâ çalışır. Ortam değişkenleri `MIRLI_*`; eski `SOUNDBOX_*` adları hâlâ
> çalışır.

## Özellikler

**Ses efektleri ve ortam sesleri.** Malzemeyi, hareketi ve mekânı yazın; foley,
oyun SFX'i, arayüz sesleri ve kesintisiz ortam sesi döngülerini WAV dosyaları
olarak alın.
[Örnekleri dinleyin](https://mirli.app/tr/sfx/) · [İstem rehberi](../../docs/GENERATING.md)

**Müzik ve şarkılar.** Bir stil isteminden enstrümantal parçalar ve döngüler ya
da şarkı sözlerinden vokalli tam şarkılar. Bir parçayı uzatın, başka bir tarzda
cover'layın ya da bir bölümünü yeniden boyayın. [Parçaları dinleyin](https://mirli.app/tr/music/)

**Metin okuma ve ses klonlama.** Kokoro'dan Chatterbox'a, IndexTTS 2 ve Fish
Audio S2 Pro'ya kadar 45 konuşma modeli. Kaydedilmiş ya da yüklenmiş en fazla
beş klipten bir ses klonlayın ve her yerde yeniden kullanmak için Voice Lab'de
saklayın. Ses dönüştürme, bir kaydı başka bir sese çevirir.

**Konuşma akışı.** `POST /api/speak/stream`, satır hâlâ üretilirken sesi
sunucu tarafından gönderilen olaylar ya da ham 16 bit PCM olarak gönderir; oyun
diyalogları ve canlı sohbet ajanları için. VoxCPM2, RTX 5080'de ilk sesi
yaklaşık 0,2 saniyede verir. [Akış belgeleri](../../docs/STREAMING.md)

**Stem ayırma.** HTDemucs ya da RoFormer modelleriyle herhangi bir parçayı
vokal, davul, bas ve geri kalan olarak ayırın.

**Çok kanallı stüdyo.** Efekt rafları, MIDI ve piyano rulosu, miks ve dışa
aktarma içeren bir zaman çizelgesi. Bir senaryo yapıştırın, kayıtlı sesleri
satırlarına dağıtın ve altına müzik, ortam sesi ve efektler yerleştirin.
[Stüdyo belgeleri](../../docs/STUDIO.md)

**Ajanlar, MCP ve API.** Claude Code, Cursor ve diğer istemciler için 27 araçlı
bir MCP sunucusu, eksiksiz bir oyun ses geçişi de dahil üç ajan becerisi, yerel
bir HTTP API ve OpenAI uyumlu `/v1/audio/speech` ve
`/v1/audio/transcriptions` rotaları.

**Sizin, kendi bilgisayarınızda.** Katalogda 67 model; dördü doğrulanmış ve
varsayılan olarak açık, her birinin lisansı indirmeden önce gösterilir. Her şey
`~/.mirli` altındaki tek bir SQLite dosyasında ve bir WAV klasöründe durur.
Profiller her oyun ya da müşteri için ayrı bir kitaplık tutar. Barındırılan bir
model de istiyorsanız kendi ElevenLabs ya da fal anahtarınızı özel uç noktalarla
kullanabilirsiniz.

<picture>
  <source media="(prefers-color-scheme: light)" srcset="site/public/product/app-dashboard-light.webp">
  <img src="../../site/public/product/app-dashboard.webp" alt="Mirli panosu: simgelerden oluşan bir kenar çubuğu, Studio, Music ve SFX kısayolları, bir etiket kutuları rafı ve lisans rozetleri, modelleri ve süreleriyle son seslerin listesi" width="880">
</picture>

<details>
<summary><b>Daha fazla ekran görüntüsü</b> · kitaplık, müzik, ses efektleri, modeller, ayrıntılar, sesler</summary>
<br>

| | |
|---|---|
| <img src="../../site/public/product/app-library.webp" alt="Library: tür sekmeleri, filtre düğmeleri olan bir arama kutusu, etiketleri, lisansı ve modeliyle tek listede müzik, ses efektleri ve konuşma ve altta Low Tide'ı çalan oynatıcı"> | <img src="../../site/public/product/app-music.webp" alt="Music sayfası: model, söz anahtarı, stiller ve tempo içeren Create paneli, yanında lisansı, modeli ve süresiyle yedi parça ve oynatıcıda ana tema"> |
| **Library.** Tüm kayıtlar tek listede, oynatıcı altta. | **Music.** Create paneli, ürettiği parçaların yanında. |
| <img src="../../site/public/product/app-sfx.webp" alt="SFX sayfası: süre, varyasyon, seed, adım ve CFG ayarlı bir istem kutusu, yanında iki modelden lisans rozetleri ve süreleriyle on ses efekti"> | <img src="../../site/public/product/app-models.webp" alt="Models sayfası: her biri ses efektleri, müzik ve ses için boyutuyla birer model adlandıran Fast, Balanced, Quality ve Max paketleri"> |
| **Ses efektleri.** Anlatın, bir süre belirleyin, üretin. | **Modeller.** Dört paket ya da modelleri tek tek seçin. |
| <img src="../../site/public/product/app-details.webp" alt="Library'nin sağına yerleşmiş ayrıntılar paneli: Rain on tin roof için kırpma araçlarıyla bir dalga biçimi ve üretim ayarları: model, istem, seed, adım ve süre"> | <img src="../../site/public/product/app-voice-lab.webp" alt="Voice Lab: kart ve tablo olarak beş ses, her birinin türü, modeli ve okuma sayısıyla"> |
| **Ayrıntılar.** Dalga biçimi, düzenlemeler ve onu üreten ayarların tam hâli. | **Voice Lab.** Klonlanmış ya da hazır sesleriniz ve her birinin ne kadar okuduğu. |
| <img src="../../site/public/product/app-voice-new.webp" alt="Ses oluşturma: üç kart, kliplerden klonla, bir modelden hazır ses ve bir ses dosyası içe aktar"> | <img src="../../site/public/product/app-voice-clone.webp" alt="Ses klonlama: en fazla beş klip için yükleme ya da kayıt alanı, klip sayacı ve ad, model ve not alanları"> |
| **Yeni ses.** Klonlayın, hazır bir ses seçin ya da içe aktarın. | **Klonlama.** Tek konuşmacıdan, kaydedilmiş ya da yüklenmiş en fazla beş klip. |

</details>

## Kurulum

[İndirme sayfası](https://mirli.app/tr/download/) sisteminize uygun yükleyiciyi seçer. Ya da doğrudan birini alın:

| Platform | Yükleyici |
|---|---|
| **Windows** 10 ve 11 (x64) | [`Mirli_x.y.z_x64-setup.exe`](https://mirli.app/tr/download/) |
| **macOS**, Apple silicon | [`Mirli_x.y.z_aarch64.dmg`](https://mirli.app/tr/download/) |
| **macOS**, Intel | [`Mirli_x.y.z_x64.dmg`](https://mirli.app/tr/download/) |
| **Linux** x64 (glibc 2.35+) | [`Mirli_x.y.z_amd64.AppImage` ya da `.deb`](https://github.com/mirli-ai/soundbox/releases/latest) |

Yükleyici kendi çalışma ortamını içinde taşır. Sürümler henüz imzalı değil, bu
yüzden ilk açılışta onay istenir ([nerede](../../docs/DESKTOP.md#installation)). SFX'i
açın, malzemeyi, hareketi ve mekânı anlatın ve üretin: ilk model, siz onu
seçtiğinizde ve lisansı gösterildikten sonra iner.

| Donanım | Ne beklemeli |
|---|---|
| NVIDIA GPU (Windows, Linux) | CUDA. Doğrulanmış modeller için birkaç GB VRAM yeterli; MiniMax Music 3 yaklaşık 10 GB ister. |
| AMD ya da Intel GPU | `MIRLI_AUDIOCPP_BACKEND=vulkan` ayarlamadıkça CPU'da çalışır ([nasıl](../../docs/AUDIOCPP-BINARY.md#choose-a-backend)). Vulkan, doğrulanmış modellerde henüz teyit edilmedi; geri bildirimlerinizi bekliyoruz. |
| Apple silicon | Metal. |
| Ayrı GPU yok | Çalışır ama yavaş. GPU'da saniyeler süren bir klip CPU'da dakikalar sürer. |

Docker ve kaynak koddan çalıştırma (Linux arm64 dahil) [Kaynak koddan çalıştırma](#kaynak-koddan-çalıştırma) bölümünde.

### Bir istemle kurun

Bunu Claude Code, Cursor ya da Codex'e yapıştırın:

```text
Mirli'yi bu bilgisayara kur ve çalıştığını doğrula; şu rehberi izle:
https://github.com/mirli-ai/soundbox/blob/main/docs/INSTALL-AGENT.md
```

Rehber ajana önce GPU'yu ve VRAM'i kontrol etmesini, her modeli indirmeden önce
boyutunu ve lisansını size göstermesini, ticari olmayan bir lisansı asla sizin
yerinize kabul etmemesini ve sonunda bir ses üretip WAV dosyasının nerede
olduğunu size söylemesini anlatır.

## Ajanlar için

Mirli'yi başlatın, ardından istemcinize ekleyin.

```bash
claude mcp add --transport http mirli http://127.0.0.1:17494/mcp
```

Cursor ve diğer MCP istemcileri `{ "type": "http", "url": "http://127.0.0.1:17494/mcp" }` alır.
Sonra şöyle isteyin: "bu oyuna bir kapı çarpma ve bir jeton toplama sesi ekle",
"bu üç satırı iki karakter olarak seslendir", "20 saniyelik bir yükleme ekranı
döngüsü yaz". Ajan; sesler, konuşma, çok kanallı hikâyeler ve açık olan stüdyo
için 27 araç ve üç beceri alır:
`soundbox-sfx`, `soundbox-sound-pass` ve `soundbox-voice-story`. Tüm araçlar,
stdio köprüsü ve beceriler [docs/MCP.md](../../docs/MCP.md) içinde.

<img src="../../site/public/product/app-agents.webp" alt="Agents sayfası: günün çağrı sayıları, MCP adresi ve kopyalanacak Claude Code komutu ve bağlanmış üç ajan" width="880">

## Modeller

Her model yerel bir çalışma ortamı olan [audio.cpp](../../docs/AUDIOCPP.md) ile
çalışır, bu yüzden kurulacak Python yoktur. Baştan sona doğrulanmış ve
varsayılan olarak açık olanlar:

| Model | Ne için iyi | Lisans | Ticari kullanım |
|---|---|---|---|
| **Stable Audio 3.0 SFX** | Ses efektleri, foley, ortam sesi | Stability AI Community | ⚠️ 1 milyon $ gelirin altında |
| **Stable Audio 3.0 Small Music** | Enstrümantal müzik, döngüler | Stability AI Community | ⚠️ 1 milyon $ gelirin altında |
| **ACE-Step 1.5 Turbo** | Sözlü şarkılar; uzatma, cover, yeniden boyama | MIT | ✅ Evet |
| **MiniMax Music 3** | Sözlü şarkılar, yaklaşık 10 GB VRAM | MiniMax-Music3 Community | ⚠️ Koşullu |

<details>
<summary><b>Katalogda 63 model daha</b> · 45 metin okuma, 6 müzik, 2 SFX, 4 stem ayırma, 5 ses dönüştürme, 1 transkripsiyon</summary>
<br>

| Tür | Sayı | Bunlar arasında |
|---|---|---|
| Metin okuma | 45 | Chatterbox, Fish Audio S2 Pro, IndexTTS 2, VibeVoice, Higgs Audio v3, Qwen3-TTS, CosyVoice 3, Kokoro ve daha fazlası; bazıları bir referans klipten ses klonlar |
| Müzik | 6 | ACE-Step 1.5 Base ve XL, Stable Audio 3.0 Medium, HeartMuLa, MiniMax H3 |
| Ses efektleri | 2 | MiDashengLM-Gen, ControlFoley |
| Stem ayırma | 4 | HTDemucs (4 ve 6 stem), BS-RoFormer, Mel-Band RoFormer |
| Ses dönüştürme | 5 | RVC, Seed-VC (iki model), MioCodec, MeanVC2 |
| Transkripsiyon | 1 | Qwen3-ASR |

VibeVoice 1.5B, MiDashengLM-Gen, HTDemucs 6-stem ve Chatterbox Turbo da baştan
sona çalıştırıldı; geri kalanı biri geri bildirim verene kadar doğrulanmamış
olarak işaretli. Ekim 2026'da eklenen 19 model audio.cpp 0.9.2 ya da daha yeni
bir sürüm gerektirir (`mirli model install audiocpp` en yenisini getirir).

</details>

Lisansı belirlenemeyen her model ticari olmayan kabul edilir. Bu bir özettir,
hukuki tavsiye değildir: bir modelin ürettiğini yayımlamadan önce her lisansı
okuyun.

## Barındırılan bir hizmetle karşılaştırma

| | Barındırılan (ElevenLabs, Suno ve benzerleri) | Mirli |
|---|---|---|
| Nerede çalışır | Onların GPU'larında | Sizin bilgisayarınızda |
| Maliyet | Abonelik ya da kredi | Elektrik faturanız |
| Hesap | Gerekli | Yok |
| Modeller | Kapalı, ince ayarlı, tutarlı | Açık ağırlıklı; kalite modele göre değişir |
| Çıktı hakları | Onların hizmet şartları | Onu üreten modelin lisansı, en başta gösterilir |
| Çevrimdışı | Hayır | Evet, ağırlıklar indirildikten sonra |
| Ajanlar | HTTP API | HTTP API ve bir MCP sunucusu |
| Kaynak kod | Kapalı | MIT |

## Kaynak koddan çalıştırma

<details>
<summary><b>Node, Docker ve HTTP API</b></summary>
<br>

Node 22.12 ya da daha yenisi gerekir. Python yok, CUDA araç seti yok.

```bash
git clone https://github.com/mirli-ai/soundbox
cd soundbox
npm install
npm run dev
```

Bu, sunucuyu 17494 portunda ve arayüzü <http://localhost:5174> adresinde başlatır.
`npm run dev:mock` arayüzü GPU ya da sunucu olmadan çalıştırır (bkz. [CONTRIBUTING.md](../../CONTRIBUTING.md)).

**Docker.** Sunucu ve web arayüzü, içinde audio.cpp çalışma ortamı bulunan tek
bir konteynerde ekransız çalışır. Varsayılan CPU'dur; GPU için CUDA eklentisini
ekleyin. İkisi de hazır imajı GHCR'den çeker (`:latest`, `:cuda` ya da
`:v0.4.0` ve `:v0.4.0-cuda` gibi bir sürüm).

```bash
docker compose up -d
docker compose -f docker-compose.yml -f docker-compose.cuda.yml up -d
```

Bunun yerine kaynak koddan derlemek için `-f docker-compose.build.yml`
(CUDA için `-f docker-compose.build-cuda.yml` de) ve `--build` ekleyin; bkz.
[docs/INSTALL.md](../../docs/INSTALL-DOCKER.md).

`MIRLI_API_TOKEN` ayarlamadıkça kimlik doğrulama yoktur; bu yüzden portu
localhost'ta tutun ya da bir token ayarlayıp HTTPS üzerinden sunun ve
`MIRLI_ALLOWED_HOSTS` değerini ona ulaştığınız ada ayarlayın. Ayrıntılar
[docs/INSTALL.md](../../docs/INSTALL-ACCESS.md#access-token) içinde.

**HTTP API.** Uygulamanın yaptığı her şey 17494 portunda kullanılabilir:

```bash
curl -X POST http://127.0.0.1:17494/api/generate \
  -H 'Content-Type: application/json' \
  -d '{"model":"audiocpp-stable-audio-3-sfx","prompt":"heavy wooden door slamming in a stone corridor","duration_s":3}'
```

Uzun işler, sunucu tarafından gönderilen olay akışıyla birlikte bir kimlik
döndürür. Tüm rotalar [docs/API.md](../../docs/API.md) içinde.

OpenAI temel URL ayarı olan her şey Mirli'yi konuşma için kullanabilir:
`/v1/audio/speech` ve `/v1/audio/transcriptions` için onu
`http://127.0.0.1:17494/v1` adresine yönlendirin. Bkz.
[OpenAI uyumlu rotalar](../../docs/API-OPENAI.md).

ElevenLabs için yazılmış bir uygulama, temel URL olarak
`http://127.0.0.1:17494/elevenlabs` adresini kullanabilir. Bkz.
[ElevenLabs uyumlu rotalar](../../docs/API-ELEVENLABS.md).

</details>

## Belgeler

| Şunu istiyorsanız | Okuyun |
|---|---|
| Çalıştırmak ya da ilk çalıştırmadaki bir sorunu çözmek | [Kaynak koddan çalıştırma](../../docs/INSTALL.md) · [Masaüstü](../../docs/DESKTOP.md) · [Sorun giderme](../../docs/INSTALL-TROUBLESHOOTING.md) |
| Bu modellerin karşılık verdiği istemler yazmak | [Üretim](../../docs/GENERATING.md) |
| Düzenlemek, miks yapmak ve dışa aktarmak | [Stüdyo](../../docs/STUDIO.md) · [Kitaplık](../../docs/LIBRARY.md) |
| Bir ajandan ya da betikten yönetmek | [MCP](../../docs/MCP.md) · [HTTP API](../../docs/API.md) |
| Bir model eklemek ya da doğrulamak | [audio.cpp](../../docs/AUDIOCPP.md) · [Katkıda bulunma](../../CONTRIBUTING.md) |
| Parçaların nasıl birleştiğini anlamak | [Mimari](../../docs/ARCHITECTURE.md) |

## SSS

**Ürettiklerimi satabilir miyim?** Modele bağlı. Stable Audio 1 milyon $ gelirin
altında ücretsizdir, ACE-Step 1.5 MIT'dir ve lisansı belirlenmemiş modeller
ticari değil olarak işaretlenir. Her modelin şartları uygulamadaki kartında yer
alır.

**GPU gerekir mi?** Hayır, ama CPU'da üretim yavaştır. Yukarıdaki donanım
tablosu ne bekleyeceğinizi anlatır.

**Mac'te çalışır mı?** Apple silicon ve Intel için yükleyiciler var ve
audio.cpp Metal üzerinde çalışır.

**Nasıl kaldırırım?** Uygulamayı ve `~/.mirli` klasörünü silin. Kapatılacak bir
hesap yok ve hiçbir şey yüklenmedi.

## Yıldız geçmişi

<a href="https://www.star-history.com/#mirli-ai/soundbox&Date">
 <picture>
   <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=mirli-ai/soundbox&type=Date&theme=dark" />
   <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=mirli-ai/soundbox&type=Date" />
   <img alt="mirli-ai/soundbox için yıldız geçmişi grafiği" src="https://api.star-history.com/svg?repos=mirli-ai/soundbox&type=Date" />
 </picture>
</a>

## Lisans

Mirli [MIT](../../LICENSE) lisanslıdır. Model ağırlıkları değil ([ayrıntılar](../../MODEL-WEIGHTS.md)): her birinin kendi
lisansı vardır ve üretilen sesle neler yapabileceğinizi, onu üreten modelin
lisansı belirler. Yalnızca kullanma izniniz olan sesleri klonlayın. Mirli
ağırlıkları sizin isteğinizle indirir ve yeniden dağıtmaz. `site/public/`
altındaki örnek medya üçüncü taraf modellerle üretildi; kaynağı
[ASSETS.md](../../ASSETS.md) içinde.

Mirli adı ve logosu ticari markadır ve MIT lisansı kapsamında değildir.
[TRADEMARK.md](../../TRADEMARK.md) bunların nasıl kullanılacağını anlatır; kısacası,
Mirli hakkında özgürce konuşun ve bir fork'a kendi adını verin.

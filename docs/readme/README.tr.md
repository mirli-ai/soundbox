<div align="center">

# Mirli

**Ses efektlerini, müziği ve konuşmayı kendi bilgisayarınızda üretin.**

Ücretsiz ve açık kaynaklı. Hesap yok, kredi yok ve çevrimdışı çalışır.

[Kurulum](#kurulum) · [Ajanlar](#bir-ajandan-kullanın) · [Modeller](#modeller) · [Belgeler](#belgeler) · [Web sitesi](https://mirli.app/tr/) · [Patreon](https://patreon.com/soundboxai)

[![Son sürüm](https://img.shields.io/github/v/release/mirli-ai/soundbox?label=release)](https://github.com/mirli-ai/soundbox/releases/latest)
[![MIT lisansı](https://img.shields.io/badge/licence-MIT-2ea44f)](../../LICENSE)
[![Mirli MCP server](https://glama.ai/mcp/servers/mirli-ai/soundbox/badges/score.svg)](https://glama.ai/mcp/servers/mirli-ai/soundbox)
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-mirli-ai-soundbox-07cf9153/badge.svg)](https://www.tensorblock.co/mcp/servers/github-mirli-ai-soundbox-07cf9153)

<img src="../../site/public/product/app-studio.webp" alt="Mirli stüdyosu: üç sesin okuduğu bir metin ve altında anlatım, diyalog, müzik, ortam sesi ve efektlerden oluşan zaman çizelgesi" width="880">

<sub>[English](../../README.md) · [Español](README.es.md) · [Deutsch](README.de.md) · [Português (Brasil)](README.pt-br.md) · [简体中文](README.zh-cn.md) · [Français](README.fr.md) · [العربية](README.ar.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · **Türkçe** · [Bahasa Indonesia](README.id.md) · [Tiếng Việt](README.vi.md) · [Polski](README.pl.md)</sub>

</div>

## Neler yapar

- **Ses efektleri.** Malzemeyi, hareketi ve mekânı anlatın, bir WAV alın. [Dinleyin](https://mirli.app/tr/sfx/)
- **Müzik ve şarkılar.** Bir tarzdan enstrümantal, sözlerinizden baştan sona şarkı. Uzatın, yeniden yorumlayın ya da bir bölümünü yenileyin. [Dinleyin](https://mirli.app/tr/music/)
- **Konuşma.** 45 metin okuma modeli. Kısa bir kayıttan ses klonlayın ya da konuşmayı üretilirken bir oyuna [akış olarak gönderin](../../docs/STREAMING.md).
- **Stüdyo.** Sesler, müzik, ortam ve efektler tek bir zaman çizelgesinde; efekt rafları, MIDI ve piyano rulosuyla.
- **Sesli kitaplar.** Bir kitabı içe aktarın, her karaktere bir ses verin ve bölümlü MP3 ya da M4B olarak dışa aktarın.
- **Stem ayırma.** Bir parçayı vokal, davul, bas ve geri kalanı olarak ayırın.
- **Ajanlar.** Claude Code, Cursor ve diğer MCP istemcileri sesleri sizin için üretip yerleştirebilir.

Ürettiğiniz her şey diskinizde kalır; kitaplık her sesin prompt'unu, modelini ve seed değerini saklar.

**Bir sonraki sürümde** (şimdiden `main` dalında): bir sesi sözcüklerle tarif etme, kesintisiz döngüler, Godot, Unity ve Unreal için dışa aktarma ve mastering.

| | |
|---|---|
| <img src="../../site/public/product/app-sfx.webp" alt="SFX sayfası: efekt listesinin yanında bir prompt kutusu"> | <img src="../../site/public/product/app-music.webp" alt="Music sayfası: parça listesinin yanında tarz, sözler ve tempo"> |
| Ses efektleri | Müzik |
| <img src="../../site/public/product/app-audiobook-cast.webp" alt="Sesli kitap düzenleyicisi: bölümler, konuşmacılarıyla paragraflar ve ses kadrosu"> | <img src="../../site/public/product/app-voice-design.webp" alt="Sözcüklerle tarif edilmiş bir ses ve seçilecek üç kayıt"> |
| Sesli kitaplar | Bir sesi tarif edin (sonraki sürüm) |

## Kurulum

| Sistem | İndirme |
|---|---|
| **Windows** 10 ve 11 | [`Mirli_x.y.z_x64-setup.exe`](https://mirli.app/tr/download/) |
| **macOS**, Apple silicon | [`Mirli_x.y.z_aarch64.dmg`](https://mirli.app/tr/download/) |
| **macOS**, Intel | [`Mirli_x.y.z_x64.dmg`](https://mirli.app/tr/download/) |
| **Linux** x64, glibc 2.35+ | [`.AppImage` ya da `.deb`](https://github.com/mirli-ai/soundbox/releases/latest) |

SFX'i açın, bir ses tarif edin ve Generate'e basın. İlk model, onu seçip lisansını gördükten sonra indirilir.

macOS uygulaması imzalı ve Apple onaylıdır. Windows yükleyicisi henüz imzalı değil, bu yüzden Windows ilk açılışta onay ister ([nasıl yapılır](../../docs/DESKTOP.md#installation)).

NVIDIA kartlar CUDA, Apple silicon Metal kullanır. AMD ve Intel kartlar, [Vulkan'ı açmadığınız](../../docs/AUDIOCPP-BINARY.md#choose-a-backend) sürece işlemciyi kullanır. GPU olmadan da çalışır, ama saniyeler süren bir klip dakikalar alabilir.

Mirli'yi [Docker ile](../../docs/INSTALL-DOCKER.md) ya da [kaynak koddan](../../docs/INSTALL.md) da çalıştırabilir veya bunu kodlama ajanınıza yapıştırabilirsiniz:

```text
Install Mirli on this machine and confirm it works, following
https://github.com/mirli-ai/soundbox/blob/main/docs/INSTALL-AGENT.md
```

## Bir ajandan kullanın

Mirli'yi başlatın, sonra Claude Code'u bağlayın:

```bash
claude mcp add --transport http mirli http://127.0.0.1:17494/mcp
```

Şimdi bir şey isteyin: "bu oyuna bir kapı çarpması ve para toplama sesi ekle" ya da "bu üç satırı iki karakter olarak seslendir". Diğer istemciler, tüm araçlar ve beceriler [MCP rehberinde](../../docs/MCP.md).

Ayrıca konuşma ve yazıya dökme için [OpenAI uyumlu yolları](../../docs/API-OPENAI.md) olan bir [HTTP API](../../docs/API.md) var.

## Modeller

Her model [audio.cpp](../../docs/AUDIOCPP.md) üzerinden çalışır, yani Python kurmanız gerekmez. Bu dördü baştan sona doğrulandı ve varsayılan olarak açık:

| Model | Ne için | Ticari kullanım |
|---|---|---|
| Stable Audio 3.0 SFX | Ses efektleri, ortam sesi | 1 milyon doların altında gelir |
| Stable Audio 3.0 Small Music | Enstrümantal, döngüler | 1 milyon doların altında gelir |
| ACE-Step 1.5 Turbo | Sözlü şarkılar | Evet (MIT) |
| MiniMax Music 3 | Sözlü şarkılar, yaklaşık 10 GB VRAM | Koşullu |

[Katalogda](../../docs/AUDIOCPP-CATALOG.md) 63 model daha var. Çoğu, biri nasıl çalıştığını bildirene kadar doğrulanmamış olarak işaretlidir. Her modelin kendi lisansı vardır ve indirmeden önce gösterilir. Lisansı belirsiz modelleri Mirli ticari olmayan sayar.

## Belgeler

[Başlarken](../../docs/GET-STARTED.md) · [Prompt yazma](../../docs/GENERATING.md) · [Stüdyo](../../docs/STUDIO.md) · [Sesli kitaplar](../../docs/AUDIOBOOKS.md) · [Sorun giderme](../../docs/TROUBLESHOOTING.md) · [Katkıda bulunma](../../CONTRIBUTING.md)

## Lisans

Mirli [MIT](../../LICENSE) lisanslıdır. Modeller değildir ([ayrıntılar](../../MODEL-WEIGHTS.md)); bir sesle ne yapabileceğinizi onu üreten modelin lisansı belirler. Yalnızca kullanma izniniz olan sesleri klonlayın.

Mirli'nin eski adı Soundbox'tı ve depo bu adı koruyor. Mirli adı ve logosu [ticari markadır](../../TRADEMARK.md).

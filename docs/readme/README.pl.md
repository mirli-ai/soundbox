<div align="center">

# Mirli

**Twórz efekty dźwiękowe, muzykę i mowę na własnym komputerze.**

Darmowa i open source. Bez konta, bez kredytów, działa też offline.

[Instalacja](#instalacja) · [Agenci](#używaj-z-agentem) · [Modele](#modele) · [Dokumentacja](#dokumentacja) · [Strona](https://mirli.app/pl/) · [Patreon](https://patreon.com/soundboxai)

[![Najnowsze wydanie](https://img.shields.io/github/v/release/mirli-ai/soundbox?label=release)](https://github.com/mirli-ai/soundbox/releases/latest)
[![Licencja MIT](https://img.shields.io/badge/licence-MIT-2ea44f)](../../LICENSE)
[![Mirli MCP server](https://glama.ai/mcp/servers/mirli-ai/soundbox/badges/score.svg)](https://glama.ai/mcp/servers/mirli-ai/soundbox)
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-mirli-ai-soundbox-07cf9153/badge.svg)](https://www.tensorblock.co/mcp/servers/github-mirli-ai-soundbox-07cf9153)

<img src="../../site/public/product/app-studio.webp" alt="Studio Mirli: scenariusz czytany przez trzy głosy nad osią czasu z narracją, dialogiem, muzyką, tłem i efektami" width="880">

<sub>[English](../../README.md) · [Español](README.es.md) · [Deutsch](README.de.md) · [Português (Brasil)](README.pt-br.md) · [简体中文](README.zh-cn.md) · [Français](README.fr.md) · [العربية](README.ar.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Türkçe](README.tr.md) · [Bahasa Indonesia](README.id.md) · [Tiếng Việt](README.vi.md) · **Polski**</sub>

</div>

## Co potrafi

- **Efekty dźwiękowe.** Opisz materiał, czynność i przestrzeń, a dostaniesz plik WAV. [Posłuchaj](https://mirli.app/pl/sfx/)
- **Muzyka i piosenki.** Utwory instrumentalne na podstawie stylu albo całe piosenki z twojego tekstu. Przedłużaj je, rób covery albo popraw fragment. [Posłuchaj](https://mirli.app/pl/music/)
- **Mowa.** 45 modeli syntezy mowy. Sklonuj głos z krótkiego nagrania albo [strumieniuj mowę](../../docs/STREAMING.md) do gry w trakcie generowania.
- **Studio.** Głosy, muzyka, tło i efekty na jednej osi czasu, z rackami efektów, MIDI i piano rollem.
- **Audiobooki.** Zaimportuj książkę, daj każdej postaci głos i wyeksportuj MP3 lub M4B z rozdziałami.
- **Ścieżki.** Rozdziel utwór na wokal, perkusję, bas i resztę.
- **Agenci.** Claude Code, Cursor i inne klienty MCP mogą tworzyć i układać dźwięki za ciebie.

Wszystko, co stworzysz, zostaje na twoim dysku, a biblioteka pamięta prompt, model i seed każdego dźwięku.

**W następnym wydaniu** (już w gałęzi `main`): opisywanie głosu słowami, pętle bez słyszalnego przejścia, eksport do Godota, Unity i Unreala oraz mastering.

| | |
|---|---|
| <img src="../../site/public/product/app-sfx.webp" alt="Strona SFX: pole promptu obok listy efektów"> | <img src="../../site/public/product/app-music.webp" alt="Strona Music: styl, tekst i tempo obok listy utworów"> |
| Efekty dźwiękowe | Muzyka |
| <img src="../../site/public/product/app-audiobook-cast.webp" alt="Edytor audiobooków: rozdziały, akapity z przypisanymi głosami i obsada"> | <img src="../../site/public/product/app-voice-design.webp" alt="Głos opisany słowami i trzy wersje do wyboru"> |
| Audiobooki | Opisz głos (następne wydanie) |

## Instalacja

| System | Plik |
|---|---|
| **Windows** 10 i 11 | [`Mirli_x.y.z_x64-setup.exe`](https://mirli.app/pl/download/) |
| **macOS**, Apple silicon | [`Mirli_x.y.z_aarch64.dmg`](https://mirli.app/pl/download/) |
| **macOS**, Intel | [`Mirli_x.y.z_x64.dmg`](https://mirli.app/pl/download/) |
| **Linux** x64, glibc 2.35+ | [`.AppImage` lub `.deb`](https://github.com/mirli-ai/soundbox/releases/latest) |

Otwórz SFX, opisz dźwięk i kliknij Generate. Pierwszy model pobierze się, gdy go wybierzesz, po pokazaniu jego licencji.

Aplikacja na macOS jest podpisana i notaryzowana. Instalator Windows nie jest jeszcze podpisany, więc przy pierwszym uruchomieniu Windows poprosi o potwierdzenie ([jak to zrobić](../../docs/DESKTOP.md#installation)).

Karty NVIDIA używają CUDA, a Apple silicon używa Metal. Karty AMD i Intel korzystają z procesora, chyba że [włączysz Vulkan](../../docs/AUDIOCPP-BINARY.md#choose-a-backend). Bez GPU też działa, ale klip, który zajmuje sekundy, może zająć minuty.

Mirli można też uruchomić [w Dockerze](../../docs/INSTALL-DOCKER.md) albo [ze źródeł](../../docs/INSTALL.md), a także wkleić to swojemu agentowi do kodowania:

```text
Install Mirli on this machine and confirm it works, following
https://github.com/mirli-ai/soundbox/blob/main/docs/INSTALL-AGENT.md
```

## Używaj z agentem

Uruchom Mirli, a potem podłącz Claude Code:

```bash
claude mcp add --transport http mirli http://127.0.0.1:17494/mcp
```

Teraz o coś poproś: „dodaj do tej gry trzaśnięcie drzwi i zebranie monety” albo „przeczytaj te trzy kwestie jako dwie postacie”. Inne klienty, wszystkie narzędzia i skille opisuje [przewodnik po MCP](../../docs/MCP.md).

Jest też [API HTTP](../../docs/API.md) z [trasami zgodnymi z OpenAI](../../docs/API-OPENAI.md) dla mowy i transkrypcji.

## Modele

Każdy model działa przez [audio.cpp](../../docs/AUDIOCPP.md), więc nie trzeba konfigurować Pythona. Te cztery są sprawdzone od początku do końca i domyślnie włączone:

| Model | Dobry do | Użycie komercyjne |
|---|---|---|
| Stable Audio 3.0 SFX | Efekty dźwiękowe, tło | Przychód poniżej 1 mln USD |
| Stable Audio 3.0 Small Music | Utwory instrumentalne, pętle | Przychód poniżej 1 mln USD |
| ACE-Step 1.5 Turbo | Piosenki z tekstem | Tak (MIT) |
| MiniMax Music 3 | Piosenki z tekstem, około 10 GB VRAM | Pod warunkami |

W [katalogu](../../docs/AUDIOCPP-CATALOG.md) są jeszcze 63 modele. Większość jest oznaczona jako niesprawdzona, dopóki ktoś nie zgłosi, jak działa. Każdy model ma własną licencję, którą widać przed pobraniem. Jeśli licencja jest niejasna, Mirli traktuje model jako niekomercyjny.

## Dokumentacja

[Pierwsze kroki](../../docs/GET-STARTED.md) · [Pisanie promptów](../../docs/GENERATING.md) · [Studio](../../docs/STUDIO.md) · [Audiobooki](../../docs/AUDIOBOOKS.md) · [Rozwiązywanie problemów](../../docs/TROUBLESHOOTING.md) · [Współpraca](../../CONTRIBUTING.md)

## Licencja

Mirli jest na licencji [MIT](../../LICENSE). Modele nie ([szczegóły](../../MODEL-WEIGHTS.md)), a o tym, co możesz zrobić z dźwiękiem, decyduje licencja modelu, który go stworzył. Klonuj tylko głosy, których masz prawo używać.

Mirli nazywało się wcześniej Soundbox i repozytorium zachowuje tę nazwę. Nazwa i logo Mirli są [znakami towarowymi](../../TRADEMARK.md).

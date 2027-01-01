<div align="center">

# Mirli

**Darmowa, lokalna alternatywa open source dla ElevenLabs i Suno.**

Generator efektów dźwiękowych AI, generator muzyki i piosenek AI, synteza mowy
i klonowanie głosu w jednej aplikacji, która uruchamia modele o otwartych wagach
na twoim własnym komputerze. Ułóż wszystko na wielościeżkowej osi czasu, strumieniuj
mowę do gry albo agenta czatowego, albo pozwól sterować nią Claude Code, Cursor
lub dowolnemu agentowi MCP. Bez konta, bez kredytów, działa offline. Licencja MIT.

[Pobieranie](#pobieranie) · [Funkcje](#funkcje) · [Dla agentów](#dla-agentów) · [Modele](#modele) · [Dokumentacja](#dokumentacja) · [Strona](https://mirli.app/pl/) · [Patreon](https://patreon.com/soundboxai)

[English](../../README.md) · [Español](README.es.md) · [Deutsch](README.de.md) · [Português (Brasil)](README.pt-br.md) · [简体中文](README.zh-cn.md) · [Français](README.fr.md) · [العربية](README.ar.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Türkçe](README.tr.md) · [Bahasa Indonesia](README.id.md) · [Tiếng Việt](README.vi.md) · **Polski**

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-mirli-ai-soundbox-07cf9153/badge.svg)](https://www.tensorblock.co/mcp/servers/github-mirli-ai-soundbox-07cf9153)

[![Najnowsze wydanie](https://img.shields.io/github/v/release/mirli-ai/soundbox?label=release)](https://github.com/mirli-ai/soundbox/releases/latest)
[![Licencja MIT](https://img.shields.io/badge/licence-MIT-2ea44f)](../../LICENSE)
[![Serwer MCP](https://img.shields.io/badge/MCP-27%20tools-6b4fbb)](../../docs/MCP.md)
[![Patreon](https://img.shields.io/badge/Patreon-support-f96854?logo=patreon&logoColor=white)](https://patreon.com/soundboxai)

<img src="../../site/public/product/app-studio.webp" alt="Studio Mirli: scenariusz obsadzony trzema głosami nad osią czasu z narracją, dialogiem, podkładem muzycznym, ambientem i efektami dźwiękowymi na pięciu ścieżkach, a obok biblioteka" width="880">

</div>

> Mirli nazywało się wcześniej Soundbox i repozytorium zachowuje tę nazwę.
> Polecenie to `mirli`, a narzędzia MCP to `mirli.*`; stare polecenie `soundbox`
> i nazwy narzędzi `soundbox.*` nadal działają.
> Zmienne środowiskowe to `MIRLI_*`; stare nazwy `SOUNDBOX_*` nadal działają.

## Funkcje

**Efekty dźwiękowe i ambienty.** Wpisz materiał, akcję i przestrzeń, a dostaniesz
foley, efekty do gier, dźwięki interfejsu i płynnie zapętlone ambienty jako pliki WAV.
[Posłuchaj próbek](https://mirli.app/pl/sfx/) · [Poradnik pisania promptów](../../docs/GENERATING.md)

**Muzyka i piosenki.** Utwory instrumentalne i pętle z promptu stylu albo całe
piosenki z wokalem na podstawie tekstu. Przedłuż utwór, zrób jego cover w innym
stylu albo wygeneruj na nowo wybrany fragment. [Posłuchaj utworów](https://mirli.app/pl/music/)

**Synteza mowy i klonowanie głosu.** 45 modeli mowy, od Kokoro po Chatterbox,
IndexTTS 2 i Fish Audio S2 Pro. Sklonuj głos z maksymalnie pięciu klipów,
nagranych albo wgranych, i trzymaj go w Voice Lab, żeby używać go wszędzie.
Konwersja głosu zamienia jedno nagranie na inny głos.

**Strumieniowanie mowy.** `POST /api/speak/stream` wysyła dźwięk, zanim kwestia
zostanie w całości wygenerowana, jako zdarzenia server-sent events albo surowy
16-bitowy PCM, do dialogów w grach i agentów czatowych na żywo. VoxCPM2 oddaje
pierwszy dźwięk po około 0,2 sekundy na RTX 5080. [Dokumentacja strumieniowania](../../docs/STREAMING.md)

**Rozdzielanie na stemy.** Rozdziel dowolny utwór na wokal, perkusję, bas i resztę
modelami HTDemucs albo RoFormer.

**Wielościeżkowe studio.** Oś czasu z rackami efektów, MIDI i piano rollem,
miksem i eksportem. Wklej scenariusz, obsadź jego kwestie zapisanymi głosami
i podłóż pod spód muzykę, ambient i efekty.
[Dokumentacja studia](../../docs/STUDIO.md)

**Agenci, MCP i API.** Serwer MCP z 27 narzędziami dla Claude Code, Cursor
i innych klientów, trzy skille dla agentów, w tym pełne udźwiękowienie gry,
lokalne HTTP API oraz zgodne z OpenAI trasy `/v1/audio/speech`
i `/v1/audio/transcriptions`.

**Twoje, na twoim komputerze.** 67 modeli w katalogu, cztery zweryfikowane
i włączone domyślnie, każdy z licencją pokazaną przed pobraniem. Wszystko mieści
się w jednym pliku SQLite i folderze plików WAV w `~/.mirli`. Profile trzymają
osobną bibliotekę dla każdej gry albo klienta. Jeśli chcesz też korzystać z modelu
w chmurze, podłącz własny klucz ElevenLabs lub fal przez niestandardowe endpointy.

<picture>
  <source media="(prefers-color-scheme: light)" srcset="site/public/product/app-dashboard-light.webp">
  <img src="../../site/public/product/app-dashboard.webp" alt="Pulpit Mirli: pasek boczny z ikonami, skróty do Studio, Music i SFX, półka z kafelkami tagów i lista ostatnich dźwięków z plakietkami licencji, modelami i długościami" width="880">
</picture>

<details>
<summary><b>Więcej zrzutów ekranu</b> · biblioteka, muzyka, efekty dźwiękowe, modele, szczegóły, głosy</summary>
<br>

| | |
|---|---|
| <img src="../../site/public/product/app-library.webp" alt="Library: zakładki rodzajów, pole wyszukiwania z filtrami, muzyka, efekty dźwiękowe i mowa na jednej liście z tagami, licencją i modelem, a w odtwarzaczu na dole utwór Low Tide"> | <img src="../../site/public/product/app-music.webp" alt="Strona Music: panel Create z modelem, przełącznikiem tekstu, stylami i tempem, obok siedmiu utworów z licencją, modelem i długością, a w odtwarzaczu motyw główny"> |
| **Library.** Każda wersja na jednej liście, z odtwarzaczem na dole. | **Muzyka.** Panel Create obok utworów, które już powstały. |
| <img src="../../site/public/product/app-sfx.webp" alt="Strona SFX: pole promptu z długością, wariantami, seedem, krokami i CFG, obok dziesięciu efektów dźwiękowych z dwóch modeli z plakietkami licencji i długościami"> | <img src="../../site/public/product/app-models.webp" alt="Strona Models: pakiety Fast, Balanced, Quality i Max, każdy z jednym modelem do efektów dźwiękowych, muzyki i głosu oraz jego rozmiarem"> |
| **Efekty dźwiękowe.** Opisz, ustaw długość, wygeneruj. | **Modele.** Cztery pakiety albo wybór modeli pojedynczo. |
| <img src="../../site/public/product/app-details.webp" alt="Panel szczegółów zadokowany po prawej stronie biblioteki: przebieg fali dla Rain on tin roof z narzędziami przycinania i ustawienia generowania: model, prompt, seed, kroki i długość"> | <img src="../../site/public/product/app-voice-lab.webp" alt="Voice Lab: pięć głosów jako karty i jako tabela z rodzajem, modelem i liczbą odczytów każdego"> |
| **Szczegóły.** Przebieg fali, edycje i dokładne ustawienia, z których powstał dźwięk. | **Voice Lab.** Twoje głosy, sklonowane albo wbudowane, i ile każdy już przeczytał. |
| <img src="../../site/public/product/app-voice-new.webp" alt="Tworzenie głosu: trzy karty, klonowanie z klipów, wbudowany głos z modelu i import pliku głosu"> | <img src="../../site/public/product/app-voice-clone.webp" alt="Klonowanie głosu: pole do wgrania lub nagrania do pięciu klipów, licznik czasu klipu oraz pola na nazwę, model i notatki"> |
| **Nowy głos.** Sklonuj go, wybierz wbudowany albo zaimportuj. | **Klonowanie.** Do pięciu klipów jednego mówcy, nagranych albo wgranych. |

</details>

## Pobieranie

[Strona pobierania](https://mirli.app/pl/download/) wybiera instalator dla twojego systemu. Możesz też pobrać go bezpośrednio:

| Platforma | Instalator |
|---|---|
| **Windows** 10 i 11 (x64) | [`Mirli_x.y.z_x64-setup.exe`](https://mirli.app/pl/download/) |
| **macOS**, Apple silicon | [`Mirli_x.y.z_aarch64.dmg`](https://mirli.app/pl/download/) |
| **macOS**, Intel | [`Mirli_x.y.z_x64.dmg`](https://mirli.app/pl/download/) |
| **Linux** x64 (glibc 2.35+) | [`Mirli_x.y.z_amd64.AppImage` lub `.deb`](https://github.com/mirli-ai/soundbox/releases/latest) |

Instalator ma własne środowisko uruchomieniowe. Wersje nie są jeszcze podpisane,
więc przy pierwszym uruchomieniu system poprosi o potwierdzenie ([gdzie](../../docs/DESKTOP.md#installation)).
Otwórz SFX, opisz materiał, akcję i przestrzeń, i wygeneruj: pierwszy model pobierze
się, gdy go wybierzesz, a najpierw zobaczysz jego licencję.

| Sprzęt | Czego się spodziewać |
|---|---|
| GPU NVIDIA (Windows, Linux) | CUDA. Kilka GB VRAM wystarcza na zweryfikowane modele; MiniMax Music 3 potrzebuje około 10 GB. |
| GPU AMD lub Intel | Działa na CPU, chyba że ustawisz `MIRLI_AUDIOCPP_BACKEND=vulkan` ([jak](../../docs/AUDIOCPP-BINARY.md#choose-a-backend)). Vulkan nie jest jeszcze potwierdzony na zweryfikowanych modelach; zgłoszenia mile widziane. |
| Apple silicon | Metal. |
| Bez dedykowanego GPU | Działa, ale wolno. Klip, który na GPU zajmuje sekundy, na CPU zajmuje minuty. |

Docker i uruchamianie ze źródeł (także Linux arm64) opisuje sekcja [Uruchamianie ze źródeł](#uruchamianie-ze-źródeł).

### Instalacja jednym promptem

Wklej to do Claude Code, Cursor albo Codex:

```text
Install Mirli on this machine and confirm it works, following
https://github.com/mirli-ai/soundbox/blob/main/docs/INSTALL-AGENT.md
```

Przewodnik każe agentowi najpierw sprawdzić GPU i VRAM, pokazać ci rozmiar
i licencję każdego modelu przed pobraniem, nigdy nie akceptować za ciebie licencji
niekomercyjnej, a na koniec wygenerować jeden dźwięk i powiedzieć ci, gdzie jest plik WAV.

## Dla agentów

Uruchom Mirli, a potem dodaj je do swojego klienta.

```bash
claude mcp add --transport http mirli http://127.0.0.1:17494/mcp
```

Cursor i inne klienty MCP przyjmują `{ "type": "http", "url": "http://127.0.0.1:17494/mcp" }`.
Potem poproś: „dodaj do tej gry trzaśnięcie drzwiami i zbieranie monety”, „nagraj
te trzy kwestie jako dwie postacie”, „napisz 20-sekundową pętlę na ekran ładowania”.
Agent dostaje 27 narzędzi do dźwięków, mowy, wielościeżkowych historii i otwartego
studia oraz trzy skille: `soundbox-sfx`, `soundbox-sound-pass` i `soundbox-voice-story`.
Wszystkie narzędzia, mostek stdio i skille opisuje [docs/MCP.md](../../docs/MCP.md).

<img src="../../site/public/product/app-agents.webp" alt="Strona Agents: liczba wywołań z dnia, adres MCP i polecenie Claude Code do skopiowania oraz trzech agentów, którzy się połączyli" width="880">

## Modele

Każdy model działa przez [audio.cpp](../../docs/AUDIOCPP.md), natywne środowisko
uruchomieniowe, więc nie trzeba konfigurować Pythona. Zweryfikowane od początku
do końca i włączone domyślnie:

| Model | Do czego | Licencja | Użytek komercyjny |
|---|---|---|---|
| **Stable Audio 3.0 SFX** | Efekty dźwiękowe, foley, ambienty | Stability AI Community | ⚠️ Poniżej 1 mln USD przychodu |
| **Stable Audio 3.0 Small Music** | Muzyka instrumentalna, pętle | Stability AI Community | ⚠️ Poniżej 1 mln USD przychodu |
| **ACE-Step 1.5 Turbo** | Piosenki z tekstem; przedłużanie, covery, przemalowywanie fragmentów | MIT | ✅ Tak |
| **MiniMax Music 3** | Piosenki z tekstem, około 10 GB VRAM | MiniMax-Music3 Community | ⚠️ Warunkowo |

<details>
<summary><b>63 kolejne w katalogu</b> · 45 syntezy mowy, 6 muzycznych, 2 SFX, 4 do rozdzielania na stemy, 5 do konwersji głosu, 1 do transkrypcji</summary>
<br>

| Rodzaj | Liczba | W tym |
|---|---|---|
| Synteza mowy | 45 | Chatterbox, Fish Audio S2 Pro, IndexTTS 2, VibeVoice, Higgs Audio v3, Qwen3-TTS, CosyVoice 3, Kokoro i inne; kilka klonuje głos z klipu referencyjnego |
| Muzyka | 6 | ACE-Step 1.5 Base i XL, Stable Audio 3.0 Medium, HeartMuLa, MiniMax H3 |
| Efekty dźwiękowe | 2 | MiDashengLM-Gen, ControlFoley |
| Rozdzielanie na stemy | 4 | HTDemucs (4 i 6 stemów), BS-RoFormer, Mel-Band RoFormer |
| Konwersja głosu | 5 | RVC, Seed-VC (dwa modele), MioCodec, MeanVC2 |
| Transkrypcja | 1 | Qwen3-ASR |

VibeVoice 1.5B, MiDashengLM-Gen, HTDemucs 6-stem i Chatterbox Turbo także zostały
uruchomione od początku do końca; pozostałe są oznaczone jako niezweryfikowane,
dopóki ktoś ich nie zgłosi. 19 modeli dodanych w październiku 2026 wymaga
audio.cpp 0.9.2 lub nowszego (`mirli model install audiocpp` pobiera najnowszą wersję).

</details>

Każdy model, którego licencji nie dało się ustalić, jest traktowany jako niekomercyjny.
To podsumowanie, a nie porada prawna: przeczytaj każdą licencję, zanim wydasz coś,
co stworzył model.

## Porównanie z usługą w chmurze

| | W chmurze (ElevenLabs, Suno i podobne) | Mirli |
|---|---|---|
| Działa na | Ich GPU | Twoim komputerze |
| Koszt | Subskrypcja lub kredyty | Twój prąd |
| Konto | Wymagane | Brak |
| Modele | Zamknięte, dopracowane, powtarzalne | Otwarte wagi; jakość zależy od modelu |
| Prawa do wyników | Ich regulamin | Licencja modelu, który je wygenerował, widoczna od razu |
| Offline | Nie | Tak, po pobraniu wag |
| Agenci | HTTP API | HTTP API i serwer MCP |
| Kod źródłowy | Zamknięty | MIT |

## Uruchamianie ze źródeł

<details>
<summary><b>Node, Docker i HTTP API</b></summary>
<br>

Wymaga Node 22.12 lub nowszego. Bez Pythona, bez CUDA Toolkit.

```bash
git clone https://github.com/mirli-ai/soundbox
cd soundbox
npm install
npm run dev
```

To uruchamia serwer na porcie 17494 i interfejs pod <http://localhost:5174>.
`npm run dev:mock` uruchamia interfejs bez GPU i serwera (zobacz [CONTRIBUTING.md](../../CONTRIBUTING.md)).

**Docker.** Serwer i interfejs webowy działają bez interfejsu graficznego w jednym
kontenerze, ze środowiskiem audio.cpp w środku. Domyślnie na CPU; dla GPU dodaj
nakładkę CUDA. Oba warianty pobierają gotowy obraz z GHCR (`:latest`, `:cuda`
albo wersję, np. `:v0.4.0` i `:v0.4.0-cuda`).

```bash
docker compose up -d
docker compose -f docker-compose.yml -f docker-compose.cuda.yml up -d
```

Żeby zamiast tego zbudować obraz z lokalnej kopii, dodaj `-f docker-compose.build.yml`
(i `-f docker-compose.build-cuda.yml` dla CUDA) oraz `--build`; zobacz
[docs/INSTALL.md](../../docs/INSTALL-DOCKER.md).

Bez ustawionego `MIRLI_API_TOKEN` nie ma uwierzytelniania, więc trzymaj port
na localhost albo ustaw token i udostępniaj go przez HTTPS, a w `MIRLI_ALLOWED_HOSTS`
ustaw nazwę, pod którą się z nim łączysz. Szczegóły są w
[docs/INSTALL.md](../../docs/INSTALL-ACCESS.md#access-token).

**HTTP API.** Wszystko, co robi aplikacja, jest dostępne na porcie 17494:

```bash
curl -X POST http://127.0.0.1:17494/api/generate \
  -H 'Content-Type: application/json' \
  -d '{"model":"audiocpp-stable-audio-3-sfx","prompt":"heavy wooden door slamming in a stone corridor","duration_s":3}'
```

Długie zadania zwracają identyfikator ze strumieniem zdarzeń server-sent events.
Wszystkie trasy opisuje [docs/API.md](../../docs/API.md).

Wszystko, co ma ustawienie bazowego URL-a OpenAI, może używać Mirli do mowy: wskaż
`http://127.0.0.1:17494/v1` dla `/v1/audio/speech` i `/v1/audio/transcriptions`.
Zobacz [trasy zgodne z OpenAI](../../docs/API-OPENAI.md).

Aplikacja napisana dla ElevenLabs może używać
`http://127.0.0.1:17494/elevenlabs` jako bazowego URL-a. Zobacz
[trasy zgodne z ElevenLabs](../../docs/API-ELEVENLABS.md).

</details>

## Dokumentacja

| Jeśli chcesz | Przeczytaj |
|---|---|
| Uruchomić aplikację albo naprawić pierwsze uruchomienie | [Uruchamianie ze źródeł](../../docs/INSTALL.md) · [Aplikacja desktopowa](../../docs/DESKTOP.md) · [Rozwiązywanie problemów](../../docs/INSTALL-TROUBLESHOOTING.md) |
| Pisać prompty, na które te modele dobrze odpowiadają | [Generowanie](../../docs/GENERATING.md) |
| Aranżować, miksować i eksportować | [Studio](../../docs/STUDIO.md) · [Biblioteka](../../docs/LIBRARY.md) |
| Sterować nią z agenta albo skryptu | [MCP](../../docs/MCP.md) · [HTTP API](../../docs/API.md) |
| Dodać albo zweryfikować model | [audio.cpp](../../docs/AUDIOCPP.md) · [Współtworzenie](../../CONTRIBUTING.md) |
| Zrozumieć, jak łączą się poszczególne części | [Architektura](../../docs/ARCHITECTURE.md) |

## FAQ

**Czy mogę sprzedawać to, co zrobię?** To zależy od modelu. Stable Audio jest
darmowy poniżej 1 mln USD przychodu, ACE-Step 1.5 jest na licencji MIT, a modele
z nieustaloną licencją są oznaczone jako niekomercyjne. Warunki każdego modelu
są na jego karcie w aplikacji.

**Czy potrzebuję GPU?** Nie, ale generowanie na CPU jest wolne. Tabela sprzętu
powyżej mówi, czego się spodziewać.

**Czy działa na Macu?** Są instalatory dla Apple silicon i Intela, a audio.cpp
działa na Metal.

**Jak odinstalować Mirli?** Usuń aplikację i `~/.mirli`. Nie ma konta do zamknięcia
i nic nie zostało wysłane.

## Historia gwiazdek

<a href="https://www.star-history.com/#mirli-ai/soundbox&Date">
 <picture>
   <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=mirli-ai/soundbox&type=Date&theme=dark" />
   <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=mirli-ai/soundbox&type=Date" />
   <img alt="Wykres historii gwiazdek mirli-ai/soundbox" src="https://api.star-history.com/svg?repos=mirli-ai/soundbox&type=Date" />
 </picture>
</a>

## Licencja

Mirli jest na licencji [MIT](../../LICENSE). Wagi modeli nie są ([szczegóły](../../MODEL-WEIGHTS.md)): każdy model ma własną
licencję, a to, co możesz zrobić z wygenerowanym dźwiękiem, określa licencja modelu,
który go stworzył. Klonuj tylko głosy, na których użycie masz zgodę. Mirli pobiera
wagi na twoje polecenie i ich nie rozpowszechnia. Przykładowe materiały w
`site/public/` zostały wygenerowane modelami innych firm; ich pochodzenie opisuje
[ASSETS.md](../../ASSETS.md).

Nazwa i logo Mirli są znakami towarowymi i nie obejmuje ich licencja MIT.
[TRADEMARK.md](../../TRADEMARK.md) opisuje, jak ich używać; w skrócie: mów o Mirli
swobodnie, a forkowi nadaj własną nazwę.

<div align="center">

# Mirli

**Kostenlose, quelloffene, lokale Alternative zu ElevenLabs und Suno.**

Ein KI-Generator für Soundeffekte, Musik und Songs, mit Text-to-Speech und
Stimmklonen, der Open-Weight-Modelle auf deinem eigenen Computer ausführt. Arrangiere
alles auf einer Mehrspur-Timeline, streame Sprache in ein Spiel oder einen
Chat-Agenten, oder lass Claude Code, Cursor oder jeden anderen MCP-Agenten
steuern. Kein Konto, keine Credits, funktioniert offline. MIT-lizenziert.

[Download](#download) · [Funktionen](#funktionen) · [Für Agenten](#für-agenten) · [Modelle](#modelle) · [Doku](#doku) · [Website](https://mirli.app/de/) · [Patreon](https://patreon.com/soundboxai)

[English](../../README.md) · [Español](README.es.md) · **Deutsch** · [Português (Brasil)](README.pt-br.md) · [简体中文](README.zh-cn.md) · [Français](README.fr.md) · [العربية](README.ar.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Türkçe](README.tr.md) · [Bahasa Indonesia](README.id.md) · [Tiếng Việt](README.vi.md) · [Polski](README.pl.md)

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-mirli-ai-soundbox-07cf9153/badge.svg)](https://www.tensorblock.co/mcp/servers/github-mirli-ai-soundbox-07cf9153)

[![Neuestes Release](https://img.shields.io/github/v/release/mirli-ai/soundbox?label=release)](https://github.com/mirli-ai/soundbox/releases/latest)
[![MIT-Lizenz](https://img.shields.io/badge/licence-MIT-2ea44f)](../../LICENSE)
[![MCP-Server](https://img.shields.io/badge/MCP-27%20tools-6b4fbb)](../../docs/MCP.md)
[![Patreon](https://img.shields.io/badge/Patreon-support-f96854?logo=patreon&logoColor=white)](https://patreon.com/soundboxai)

<img src="../../site/public/product/app-studio.webp" alt="Das Mirli-Studio: ein Skript, verteilt auf drei Stimmen, über einer Timeline mit Erzählung, Dialog, Musikbett, Atmo und Soundeffekten auf fünf Spuren, daneben die Library" width="880">

</div>

> Mirli hieß früher Soundbox, und das Repository behält diesen Namen. Der Befehl
> heißt `mirli` und die MCP-Tools heißen `mirli.*`; der alte Befehl `soundbox`
> und die Tool-Namen `soundbox.*` funktionieren weiterhin. Die
> Umgebungsvariablen heißen `MIRLI_*`; die alten Namen `SOUNDBOX_*`
> funktionieren weiterhin.

## Funktionen

**Soundeffekte und Atmo.** Beschreib Material, Aktion und Raum und bekomm Foley,
Game-SFX, UI-Sounds und nahtlose Atmo-Loops als WAV-Dateien.
[Samples anhören](https://mirli.app/de/sfx/) · [Anleitung zum Prompten](../../docs/GENERATING.md)

**Musik und Songs.** Instrumentals und Loops aus einem Style-Prompt oder ganze
Songs mit Gesang aus einem Songtext. Verlängere einen Track, cover ihn in einem
anderen Stil oder übermale einen Abschnitt. [Tracks anhören](https://mirli.app/de/music/)

**Text-to-Speech und Stimmklonen.** 45 Sprachmodelle, von Kokoro bis
Chatterbox, IndexTTS 2 und Fish Audio S2 Pro. Klone eine Stimme aus bis zu fünf
Clips, aufgenommen oder hochgeladen, und bewahre sie im Voice Lab auf, um sie
überall wiederzuverwenden. Die Stimmkonvertierung macht aus einer Aufnahme eine
andere Stimme.

**Sprach-Streaming.** `POST /api/speak/stream` sendet Audio, während die Zeile
noch generiert wird, als Server-Sent Events oder rohes 16-Bit-PCM, für
Spieldialoge und Live-Chat-Agenten. VoxCPM2 liefert auf einer RTX 5080 das erste
Audio nach etwa 0,2 Sekunden. [Streaming-Doku](../../docs/STREAMING.md)

**Stem-Trennung.** Zerleg jeden Track in Gesang, Drums, Bass und den Rest, mit
HTDemucs- oder RoFormer-Modellen.

**Mehrspur-Studio.** Eine Timeline mit Effekt-Racks, MIDI und Pianoroll,
Mixdown und Export. Füg ein Skript ein, besetze seine Zeilen mit gespeicherten
Stimmen und leg Musik, Atmo und Effekte darunter.
[Studio-Doku](../../docs/STUDIO.md)

**Agenten, MCP und API.** Ein MCP-Server mit 27 Tools für Claude Code, Cursor
und andere Clients, drei Agent-Skills einschließlich eines kompletten
Sound-Passes für Spiele, eine lokale HTTP-API und OpenAI-kompatible Routen
`/v1/audio/speech` und `/v1/audio/transcriptions`.

**Deins, auf deinem Rechner.** 67 Modelle im Katalog, vier davon verifiziert und
standardmäßig aktiv, jedes mit seiner Lizenz, die vor dem Download angezeigt
wird. Alles liegt in einer SQLite-Datei und einem Ordner mit WAVs unter
`~/.mirli`. Profile halten eine eigene Library pro Spiel oder Kunde. Wenn du
zusätzlich ein gehostetes Modell willst, bring deinen eigenen ElevenLabs- oder
fal-Key über Custom Endpoints mit.

<picture>
  <source media="(prefers-color-scheme: light)" srcset="site/public/product/app-dashboard-light.webp">
  <img src="../../site/public/product/app-dashboard.webp" alt="Das Mirli-Dashboard: eine Seitenleiste mit Icons, Verknüpfungen zu Studio, Music und SFX, eine Reihe Tag-Kacheln und eine Liste der letzten Sounds mit Lizenzbadges, Modellen und Längen" width="880">
</picture>

<details>
<summary><b>Weitere Screenshots</b> · Library, Musik, Soundeffekte, Modelle, Details, Stimmen</summary>
<br>

| | |
|---|---|
| <img src="../../site/public/product/app-library.webp" alt="Die Library: Tabs nach Art, ein Suchfeld mit Filtern, Musik, Soundeffekte und Sprache in einer Liste mit Tags, Lizenz und Modell, und unten der Player mit Low Tide"> | <img src="../../site/public/product/app-music.webp" alt="Die Music-Seite: das Create-Panel mit Modell, Songtext-Schalter, Styles und Tempo, daneben sieben Tracks mit Lizenz, Modell und Länge, und das Hauptthema im Player"> |
| **Library.** Jeder Take in einer Liste, mit dem Player unten. | **Musik.** Das Create-Panel neben den Tracks, die es gemacht hat. |
| <img src="../../site/public/product/app-sfx.webp" alt="Die SFX-Seite: ein Prompt-Feld mit Dauer, Variationen, Seed, Steps und CFG, daneben zehn Soundeffekte von zwei Modellen mit Lizenzbadges und Längen"> | <img src="../../site/public/product/app-models.webp" alt="Die Models-Seite: die Pakete Fast, Balanced, Quality und Max, jedes mit einem Modell für Soundeffekte, Musik und Stimme samt Größe"> |
| **Soundeffekte.** Beschreiben, Länge setzen, generieren. | **Modelle.** Vier Pakete, oder Modelle einzeln auswählen. |
| <img src="../../site/public/product/app-details.webp" alt="Das Detail-Panel rechts neben der Library: eine Wellenform für Rain on tin roof mit Trim-Werkzeugen und den Generierungseinstellungen: Modell, Prompt, Seed, Steps und Dauer"> | <img src="../../site/public/product/app-voice-lab.webp" alt="Voice Lab: fünf Stimmen als Karten und als Tabelle mit Art, Modell und Anzahl der Lesungen"> |
| **Details.** Wellenform, Bearbeitung und die genauen Einstellungen, mit denen der Take entstand. | **Voice Lab.** Deine Stimmen, geklont oder eingebaut, und wie viel jede gelesen hat. |
| <img src="../../site/public/product/app-voice-new.webp" alt="Stimme anlegen: drei Karten, Aus Clips klonen, Eingebaute Stimme aus einem Modell und Stimmdatei importieren"> | <img src="../../site/public/product/app-voice-clone.webp" alt="Stimme klonen: ein Bereich zum Hochladen oder Aufnehmen von bis zu fünf Clips, ein Clip-Timer und Felder für Name, Modell und Notizen"> |
| **Neue Stimme.** Klonen, eine eingebaute wählen oder eine importieren. | **Klonen.** Bis zu fünf Clips eines Sprechers, aufgenommen oder hochgeladen. |

</details>

## Download

Die [Download-Seite](https://mirli.app/de/download/) wählt den Installer für dein System. Oder nimm direkt einen:

| Plattform | Installer |
|---|---|
| **Windows** 10 und 11 (x64) | [`Mirli_x.y.z_x64-setup.exe`](https://mirli.app/de/download/) |
| **macOS**, Apple Silicon | [`Mirli_x.y.z_aarch64.dmg`](https://mirli.app/de/download/) |
| **macOS**, Intel | [`Mirli_x.y.z_x64.dmg`](https://mirli.app/de/download/) |
| **Linux** x64 (glibc 2.35+) | [`Mirli_x.y.z_amd64.AppImage` oder `.deb`](https://github.com/mirli-ai/soundbox/releases/latest) |

Der Installer bringt seine eigene Runtime mit. Die Builds sind noch nicht
signiert, deshalb musst du den ersten Start bestätigen ([wo](../../docs/DESKTOP.md#installation)).
Öffne SFX, beschreib Material, Aktion und Raum und generiere: Das erste Modell
wird heruntergeladen, wenn du es auswählst, und vorher wird seine Lizenz angezeigt.

| Hardware | Was dich erwartet |
|---|---|
| NVIDIA-GPU (Windows, Linux) | CUDA. Für die verifizierten Modelle reichen ein paar GB VRAM; MiniMax Music 3 will etwa 10 GB. |
| AMD- oder Intel-GPU | Läuft auf der CPU, außer du setzt `MIRLI_AUDIOCPP_BACKEND=vulkan` ([wie](../../docs/AUDIOCPP-BINARY.md#choose-a-backend)). Vulkan ist für die verifizierten Modelle noch nicht bestätigt; Erfahrungsberichte sind willkommen. |
| Apple Silicon | Metal. |
| Keine eigene GPU | Funktioniert, nur langsam. Ein Clip, der auf einer GPU Sekunden dauert, braucht auf der CPU Minuten. |

Docker und der Start aus dem Quellcode (auch Linux arm64) stehen unter [Aus dem Quellcode starten](#aus-dem-quellcode-starten).

### Mit einem Prompt installieren

Füg das in Claude Code, Cursor oder Codex ein:

```text
Installiere Mirli auf diesem Rechner und prüfe, ob es läuft. Folge dabei
https://github.com/mirli-ai/soundbox/blob/main/docs/INSTALL-AGENT.md
```

Die Anleitung weist den Agenten an, zuerst GPU und VRAM zu prüfen, dir vor jedem
Download Größe und Lizenz des Modells zu zeigen, niemals in deinem Namen eine
nicht kommerzielle Lizenz zu akzeptieren und zum Schluss einen Sound zu
generieren und dir zu sagen, wo die WAV-Datei liegt.

## Für Agenten

Starte Mirli und füg es dann zu deinem Client hinzu.

```bash
claude mcp add --transport http mirli http://127.0.0.1:17494/mcp
```

Cursor und andere MCP-Clients nehmen `{ "type": "http", "url": "http://127.0.0.1:17494/mcp" }`.
Dann frag zum Beispiel: „Füg diesem Spiel ein Türknallen und ein Münzensammeln
hinzu“, „Sprich diese drei Zeilen mit zwei Figuren“, „Schreib einen
20-sekündigen Loop für den Ladebildschirm“. Der Agent bekommt 27 Tools für
Sounds, Sprache, Mehrspur-Stories und das Studio, das du gerade offen hast, und
drei Skills: `soundbox-sfx`, `soundbox-sound-pass` und `soundbox-voice-story`.
Alle Tools, die stdio-Bridge und die Skills stehen in [docs/MCP.md](../../docs/MCP.md).

<img src="../../site/public/product/app-agents.webp" alt="Die Agents-Seite: Aufrufzahlen des Tages, die MCP-Adresse und der Claude-Code-Befehl zum Kopieren, und drei Agenten, die sich verbunden haben" width="880">

## Modelle

Jedes Modell läuft über [audio.cpp](../../docs/AUDIOCPP.md), eine native Runtime,
also musst du kein Python einrichten. Vollständig verifiziert und standardmäßig
aktiv:

| Modell | Geeignet für | Lizenz | Kommerzielle Nutzung |
|---|---|---|---|
| **Stable Audio 3.0 SFX** | Soundeffekte, Foley, Atmo | Stability AI Community | ⚠️ Unter 1 Mio. $ Umsatz |
| **Stable Audio 3.0 Small Music** | Instrumentalmusik, Loops | Stability AI Community | ⚠️ Unter 1 Mio. $ Umsatz |
| **ACE-Step 1.5 Turbo** | Songs mit Text; Extend, Cover, Repaint | MIT | ✅ Ja |
| **MiniMax Music 3** | Songs mit Text, etwa 10 GB VRAM | MiniMax-Music3 Community | ⚠️ Unter Bedingungen |

<details>
<summary><b>63 weitere im Katalog</b> · 45 Text-to-Speech, 6 Musik, 2 SFX, 4 Stem-Trennung, 5 Stimmkonvertierung, 1 Transkription</summary>
<br>

| Art | Anzahl | Darunter |
|---|---|---|
| Text-to-Speech | 45 | Chatterbox, Fish Audio S2 Pro, IndexTTS 2, VibeVoice, Higgs Audio v3, Qwen3-TTS, CosyVoice 3, Kokoro und mehr; einige klonen aus einem Referenzclip |
| Musik | 6 | ACE-Step 1.5 Base und XL, Stable Audio 3.0 Medium, HeartMuLa, MiniMax H3 |
| Soundeffekte | 2 | MiDashengLM-Gen, ControlFoley |
| Stem-Trennung | 4 | HTDemucs (4 und 6 Stems), BS-RoFormer, Mel-Band RoFormer |
| Stimmkonvertierung | 5 | RVC, Seed-VC (zwei Modelle), MioCodec, MeanVC2 |
| Transkription | 1 | Qwen3-ASR |

VibeVoice 1.5B, MiDashengLM-Gen, HTDemucs 6-Stem und Chatterbox Turbo wurden
ebenfalls vollständig ausgeführt; der Rest gilt als nicht verifiziert, bis
jemand berichtet. Die 19 im Oktober 2026 hinzugekommenen Modelle brauchen
audio.cpp 0.9.2 oder neuer (`mirli model install audiocpp` holt die neueste
Version).

</details>

Jedes Modell, dessen Lizenz sich nicht klären ließ, gilt als nicht kommerziell.
Das ist eine Zusammenfassung, keine Rechtsberatung: Lies jede Lizenz, bevor du
veröffentlichst, was ein Modell erzeugt hat.

## Im Vergleich mit einem gehosteten Dienst

| | Gehostet (ElevenLabs, Suno und ähnliche) | Mirli |
|---|---|---|
| Läuft auf | Deren GPUs | Deinem Rechner |
| Kosten | Abo oder Credits | Dein Strom |
| Konto | Erforderlich | Keins |
| Modelle | Geschlossen, abgestimmt, konsistent | Offene Gewichte; Qualität je nach Modell |
| Rechte am Ergebnis | Deren Nutzungsbedingungen | Die Lizenz des Modells, das es erzeugt hat, vorab angezeigt |
| Offline | Nein | Ja, sobald die Gewichte heruntergeladen sind |
| Agenten | HTTP-API | HTTP-API und ein MCP-Server |
| Quellcode | Geschlossen | MIT |

## Aus dem Quellcode starten

<details>
<summary><b>Node, Docker und die HTTP-API</b></summary>
<br>

Braucht Node 22.12 oder neuer. Kein Python, kein CUDA-Toolkit.

```bash
git clone https://github.com/mirli-ai/soundbox
cd soundbox
npm install
npm run dev
```

Das startet den Server auf Port 17494 und die Oberfläche unter <http://localhost:5174>.
`npm run dev:mock` startet die Oberfläche ohne GPU und ohne Server (siehe [CONTRIBUTING.md](../../CONTRIBUTING.md)).

**Docker.** Server und Web-Oberfläche laufen ohne Bildschirm in einem Container,
mit der audio.cpp-Runtime darin. Standardmäßig auf der CPU; für eine GPU kommt
das CUDA-Override dazu. Beide ziehen das fertige Image von GHCR (`:latest`,
`:cuda` oder eine Version wie `:v0.4.0` und `:v0.4.0-cuda`).

```bash
docker compose up -d
docker compose -f docker-compose.yml -f docker-compose.cuda.yml up -d
```

Um stattdessen aus dem Checkout zu bauen, ergänze `-f docker-compose.build.yml`
(und `-f docker-compose.build-cuda.yml` für CUDA) sowie `--build`; siehe
[docs/INSTALL.md](../../docs/INSTALL-DOCKER.md).

Ohne gesetztes `MIRLI_API_TOKEN` gibt es keine Authentifizierung. Lass den Port
also auf localhost, oder setz ein Token und liefere über HTTPS aus, und trag in
`MIRLI_ALLOWED_HOSTS` den Namen ein, unter dem du den Server erreichst. Details
stehen in [docs/INSTALL.md](../../docs/INSTALL-ACCESS.md#access-token).

**HTTP-API.** Alles, was die App kann, ist auf Port 17494 verfügbar:

```bash
curl -X POST http://127.0.0.1:17494/api/generate \
  -H 'Content-Type: application/json' \
  -d '{"model":"audiocpp-stable-audio-3-sfx","prompt":"heavy wooden door slamming in a stone corridor","duration_s":3}'
```

Lange Jobs geben eine ID mit einem Server-Sent-Event-Stream zurück. Alle Routen
stehen in [docs/API.md](../../docs/API.md).

Alles mit einer Einstellung für eine OpenAI-Basis-URL kann Mirli für Sprache
nutzen: Richte es für `/v1/audio/speech` und `/v1/audio/transcriptions` auf
`http://127.0.0.1:17494/v1` aus. Siehe
[OpenAI-kompatible Routen](../../docs/API-OPENAI.md).

Eine für ElevenLabs geschriebene App kann `http://127.0.0.1:17494/elevenlabs`
als Basis-URL verwenden. Siehe [ElevenLabs-kompatible Routen](../../docs/API-ELEVENLABS.md).

</details>

## Doku

| Wenn du … willst | Lies |
|---|---|
| es zum Laufen bringen oder einen ersten Start reparieren | [Aus dem Quellcode starten](../../docs/INSTALL.md) · [Desktop](../../docs/DESKTOP.md) · [Fehlerbehebung](../../docs/INSTALL-TROUBLESHOOTING.md) |
| Prompts schreiben, auf die diese Modelle reagieren | [Generieren](../../docs/GENERATING.md) |
| arrangieren, mischen und exportieren | [Studio](../../docs/STUDIO.md) · [Library](../../docs/LIBRARY.md) |
| es von einem Agenten oder Skript aus steuern | [MCP](../../docs/MCP.md) · [HTTP-API](../../docs/API.md) |
| ein Modell hinzufügen oder verifizieren | [audio.cpp](../../docs/AUDIOCPP.md) · [Mitmachen](../../CONTRIBUTING.md) |
| verstehen, wie die Teile zusammenpassen | [Architektur](../../docs/ARCHITECTURE.md) |

## FAQ

**Darf ich verkaufen, was ich erstelle?** Das hängt vom Modell ab. Stable Audio
ist unter 1 Mio. $ Umsatz kostenlos, ACE-Step 1.5 steht unter MIT, und Modelle
mit ungeklärter Lizenz sind als nicht kommerziell markiert. Die Bedingungen
jedes Modells stehen auf seiner Karte in der App.

**Brauche ich eine GPU?** Nein, aber auf der CPU ist die Generierung langsam.
Die Hardwaretabelle oben sagt, was dich erwartet.

**Läuft es auf einem Mac?** Es gibt Installer für Apple Silicon und Intel, und
audio.cpp läuft auf Metal.

**Wie entferne ich es?** Lösch die App und `~/.mirli`. Es gibt kein Konto zu
schließen, und es wurde nichts hochgeladen.

## Star-Verlauf

<a href="https://www.star-history.com/#mirli-ai/soundbox&Date">
 <picture>
   <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=mirli-ai/soundbox&type=Date&theme=dark" />
   <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=mirli-ai/soundbox&type=Date" />
   <img alt="Diagramm mit dem Star-Verlauf von mirli-ai/soundbox" src="https://api.star-history.com/svg?repos=mirli-ai/soundbox&type=Date" />
 </picture>
</a>

## Lizenz

Mirli steht unter [MIT](../../LICENSE). Die Modellgewichte nicht ([Details](../../MODEL-WEIGHTS.md)): Jedes hat seine
eigene Lizenz, und was du mit generiertem Audio machen darfst, regelt die Lizenz
des Modells, das es erzeugt hat. Klone nur Stimmen, für die du eine Erlaubnis
hast. Mirli lädt die Gewichte auf deine Anweisung herunter und verbreitet sie
nicht weiter. Die Beispielmedien unter `site/public/` wurden mit Modellen
Dritter erzeugt; ihre Herkunft steht in [ASSETS.md](../../ASSETS.md).

Name und Logo von Mirli sind Marken und fallen nicht unter die MIT-Lizenz.
[TRADEMARK.md](../../TRADEMARK.md) erklärt, wie du sie verwenden darfst; kurz gesagt:
Sprich frei über Mirli, und gib einem Fork einen eigenen Namen.

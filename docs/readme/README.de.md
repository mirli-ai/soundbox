<div align="center">

# Mirli

**Soundeffekte, Musik und Sprache auf deinem eigenen Computer erstellen.**

Kostenlos und Open Source. Kein Konto, keine Credits, und es funktioniert offline.

[Installieren](#installieren) · [Agenten](#aus-einem-agenten-nutzen) · [Modelle](#modelle) · [Doku](#doku) · [Website](https://mirli.app/de/) · [Patreon](https://patreon.com/soundboxai)

[![Neueste Version](https://img.shields.io/github/v/release/mirli-ai/soundbox?label=release)](https://github.com/mirli-ai/soundbox/releases/latest)
[![MIT-Lizenz](https://img.shields.io/badge/licence-MIT-2ea44f)](../../LICENSE)
[![Mirli MCP server](https://glama.ai/mcp/servers/mirli-ai/soundbox/badges/score.svg)](https://glama.ai/mcp/servers/mirli-ai/soundbox)
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-mirli-ai-soundbox-07cf9153/badge.svg)](https://www.tensorblock.co/mcp/servers/github-mirli-ai-soundbox-07cf9153)

<img src="../../site/public/product/app-studio.webp" alt="Das Mirli-Studio: ein Skript mit drei Stimmen über einer Timeline mit Erzählung, Dialog, Musik, Atmosphäre und Soundeffekten" width="880">

<sub>[English](../../README.md) · [Español](README.es.md) · **Deutsch** · [Português (Brasil)](README.pt-br.md) · [简体中文](README.zh-cn.md) · [Français](README.fr.md) · [العربية](README.ar.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Türkçe](README.tr.md) · [Bahasa Indonesia](README.id.md) · [Tiếng Việt](README.vi.md) · [Polski](README.pl.md)</sub>

</div>

## Was es kann

- **Soundeffekte.** Beschreibe Material, Aktion und Raum und erhalte eine WAV-Datei. [Anhören](https://mirli.app/de/sfx/)
- **Musik und Songs.** Instrumentals aus einem Stil oder ganze Songs aus deinem Text. Verlängern, covern oder einen Teil neu machen. [Anhören](https://mirli.app/de/music/)
- **Sprache.** 45 Text-to-Speech-Modelle. Klone eine Stimme aus einer kurzen Aufnahme oder [streame Sprache](../../docs/STREAMING.md) in ein Spiel, während sie entsteht.
- **Studio.** Stimmen, Musik, Atmosphäre und Effekte auf einer Timeline, mit Effekt-Racks, MIDI und Piano Roll.
- **Hörbücher.** Importiere ein Buch, gib jeder Figur eine Stimme und exportiere MP3 oder M4B mit Kapiteln.
- **Stems.** Zerlege einen Track in Gesang, Schlagzeug, Bass und den Rest.
- **Agenten.** Claude Code, Cursor und andere MCP-Clients können die Sounds für dich erstellen und anordnen.

Alles, was du erstellst, bleibt auf deiner Festplatte, und die Bibliothek merkt sich Prompt, Modell und Seed zu jedem Sound.

**In der nächsten Version** (schon in `main`): eine Stimme mit Worten beschreiben, nahtlose Loops erstellen, für Godot, Unity und Unreal exportieren und einen Mix mastern.

| | |
|---|---|
| <img src="../../site/public/product/app-sfx.webp" alt="Die SFX-Seite: ein Prompt-Feld neben einer Liste von Soundeffekten"> | <img src="../../site/public/product/app-music.webp" alt="Die Music-Seite: Stil, Text und Tempo neben einer Liste von Tracks"> |
| Soundeffekte | Musik |
| <img src="../../site/public/product/app-audiobook-cast.webp" alt="Der Hörbuch-Editor: Kapitel, Absätze mit Sprechern und die Besetzung"> | <img src="../../site/public/product/app-voice-design.webp" alt="Eine mit Worten beschriebene Stimme und drei Takes zur Auswahl"> |
| Hörbücher | Eine Stimme beschreiben (nächste Version) |

## Installieren

| System | Download |
|---|---|
| **Windows** 10 und 11 | [`Mirli_x.y.z_x64-setup.exe`](https://mirli.app/de/download/) |
| **macOS**, Apple Silicon | [`Mirli_x.y.z_aarch64.dmg`](https://mirli.app/de/download/) |
| **macOS**, Intel | [`Mirli_x.y.z_x64.dmg`](https://mirli.app/de/download/) |
| **Linux** x64, glibc 2.35+ | [`.AppImage` oder `.deb`](https://github.com/mirli-ai/soundbox/releases/latest) |

Öffne SFX, beschreibe einen Sound und klicke auf Generate. Das erste Modell wird geladen, wenn du es auswählst, nachdem du seine Lizenz gesehen hast.

Die macOS-App ist signiert und notarisiert. Der Windows-Installer ist noch nicht signiert, deshalb fragt Windows beim ersten Start nach ([so geht es](../../docs/DESKTOP.md#installation)).

NVIDIA-Karten nutzen CUDA, Apple Silicon nutzt Metal. AMD- und Intel-Karten nutzen die CPU, solange du nicht [Vulkan einschaltest](../../docs/AUDIOCPP-BINARY.md#choose-a-backend). Ohne GPU geht es auch, aber ein Clip, der sonst Sekunden braucht, kann Minuten dauern.

Du kannst Mirli auch [mit Docker](../../docs/INSTALL-DOCKER.md) oder [aus dem Quellcode](../../docs/INSTALL.md) starten, oder das hier in deinen Coding-Agenten einfügen:

```text
Install Mirli on this machine and confirm it works, following
https://github.com/mirli-ai/soundbox/blob/main/docs/INSTALL-AGENT.md
```

## Aus einem Agenten nutzen

Starte Mirli und verbinde dann Claude Code:

```bash
claude mcp add --transport http mirli http://127.0.0.1:17494/mcp
```

Jetzt bitte um etwas: „Füge diesem Spiel ein Türknallen und einen Münzsound hinzu“ oder „Sprich diese drei Zeilen als zwei Figuren“. Andere Clients, alle Tools und die Skills stehen in der [MCP-Anleitung](../../docs/MCP.md).

Es gibt auch eine [HTTP-API](../../docs/API.md) mit [OpenAI-kompatiblen Routen](../../docs/API-OPENAI.md) für Sprache und Transkription.

## Modelle

Jedes Modell läuft über [audio.cpp](../../docs/AUDIOCPP.md), du musst also kein Python einrichten. Diese vier sind von Anfang bis Ende geprüft und standardmäßig aktiv:

| Modell | Gut für | Kommerzielle Nutzung |
|---|---|---|
| Stable Audio 3.0 SFX | Soundeffekte, Atmosphäre | Unter 1 Mio. USD Umsatz |
| Stable Audio 3.0 Small Music | Instrumentals, Loops | Unter 1 Mio. USD Umsatz |
| ACE-Step 1.5 Turbo | Songs mit Text | Ja (MIT) |
| MiniMax Music 3 | Songs mit Text, etwa 10 GB VRAM | Mit Bedingungen |

Der [Katalog](../../docs/AUDIOCPP-CATALOG.md) enthält 63 weitere. Die meisten gelten als ungeprüft, bis jemand berichtet, wie sie laufen. Jedes Modell hat eine eigene Lizenz, die du vor dem Download siehst. Ist eine Lizenz unklar, behandelt Mirli das Modell als nicht kommerziell.

## Doku

[Erste Schritte](../../docs/GET-STARTED.md) · [Prompts schreiben](../../docs/GENERATING.md) · [Studio](../../docs/STUDIO.md) · [Hörbücher](../../docs/AUDIOBOOKS.md) · [Fehlerbehebung](../../docs/TROUBLESHOOTING.md) · [Mitmachen](../../CONTRIBUTING.md)

## Lizenz

Mirli steht unter [MIT](../../LICENSE). Die Modelle nicht ([Details](../../MODEL-WEIGHTS.md)), und was du mit einem Sound tun darfst, bestimmt die Lizenz des Modells, das ihn erzeugt hat. Klone nur Stimmen, die du verwenden darfst.

Mirli hieß früher Soundbox, und das Repository behält diesen Namen. Name und Logo von Mirli sind [Marken](../../TRADEMARK.md).

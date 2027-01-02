<div align="center">

# Mirli

**Créez des effets sonores, de la musique et de la voix sur votre propre ordinateur.**

Gratuit et open source. Sans compte, sans crédits, et il fonctionne hors ligne.

[Installer](#installer) · [Agents](#lutiliser-depuis-un-agent) · [Modèles](#modèles) · [Documentation](#documentation) · [Site web](https://mirli.app/fr/) · [Patreon](https://patreon.com/soundboxai)

[![Dernière version](https://img.shields.io/github/v/release/mirli-ai/soundbox?label=release)](https://github.com/mirli-ai/soundbox/releases/latest)
[![Licence MIT](https://img.shields.io/badge/licence-MIT-2ea44f)](../../LICENSE)
[![Mirli MCP server](https://glama.ai/mcp/servers/mirli-ai/soundbox/badges/score.svg)](https://glama.ai/mcp/servers/mirli-ai/soundbox)
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-mirli-ai-soundbox-07cf9153/badge.svg)](https://www.tensorblock.co/mcp/servers/github-mirli-ai-soundbox-07cf9153)

<img src="../../site/public/product/app-studio.webp" alt="Le studio de Mirli : un script lu par trois voix, au-dessus d'une timeline avec narration, dialogue, musique, ambiance et effets" width="880">

<sub>[English](../../README.md) · [Español](README.es.md) · [Deutsch](README.de.md) · [Português (Brasil)](README.pt-br.md) · [简体中文](README.zh-cn.md) · **Français** · [العربية](README.ar.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Türkçe](README.tr.md) · [Bahasa Indonesia](README.id.md) · [Tiếng Việt](README.vi.md) · [Polski](README.pl.md)</sub>

</div>

## Ce qu'il fait

- **Effets sonores.** Décrivez la matière, l'action et l'espace, et obtenez un WAV. [Écouter](https://mirli.app/fr/sfx/)
- **Musique et chansons.** Des instrumentaux à partir d'un style, ou des chansons entières à partir de vos paroles. Prolongez-les, reprenez-les ou refaites un passage. [Écouter](https://mirli.app/fr/music/)
- **Voix.** 45 modèles de synthèse vocale. Clonez une voix à partir d'un court enregistrement, ou [diffusez la voix en streaming](../../docs/STREAMING.md) dans un jeu pendant qu'elle est générée.
- **Studio.** Voix, musique, ambiances et effets sur une seule timeline, avec racks d'effets, MIDI et piano roll.
- **Livres audio.** Importez un livre, donnez une voix à chaque personnage et exportez en MP3 ou en M4B avec chapitres.
- **Stems.** Séparez un morceau en voix, batterie, basse et le reste.
- **Agents.** Claude Code, Cursor et d'autres clients MCP peuvent créer les sons et les assembler pour vous.

Tout ce que vous créez reste sur votre disque, et la bibliothèque garde le prompt, le modèle et la seed de chaque son.

**Dans la prochaine version** (déjà sur `main`) : décrire une voix avec des mots, créer des boucles sans coupure, exporter pour Godot, Unity et Unreal, et masteriser un mix.

| | |
|---|---|
| <img src="../../site/public/product/app-sfx.webp" alt="La page SFX : un champ de prompt à côté d'une liste d'effets"> | <img src="../../site/public/product/app-music.webp" alt="La page Music : style, paroles et tempo à côté d'une liste de morceaux"> |
| Effets sonores | Musique |
| <img src="../../site/public/product/app-audiobook-cast.webp" alt="L'éditeur de livres audio : chapitres, paragraphes avec leur locuteur et distribution"> | <img src="../../site/public/product/app-voice-design.webp" alt="Une voix décrite avec des mots et trois prises au choix"> |
| Livres audio | Décrire une voix (prochaine version) |

## Installer

| Système | Téléchargement |
|---|---|
| **Windows** 10 et 11 | [`Mirli_x.y.z_x64-setup.exe`](https://mirli.app/fr/download/) |
| **macOS**, Apple silicon | [`Mirli_x.y.z_aarch64.dmg`](https://mirli.app/fr/download/) |
| **macOS**, Intel | [`Mirli_x.y.z_x64.dmg`](https://mirli.app/fr/download/) |
| **Linux** x64, glibc 2.35+ | [`.AppImage` ou `.deb`](https://github.com/mirli-ai/soundbox/releases/latest) |

Ouvrez SFX, décrivez un son et cliquez sur Generate. Le premier modèle se télécharge quand vous le choisissez, après affichage de sa licence.

L'application macOS est signée et notariée. L'installateur Windows n'est pas encore signé, donc Windows vous demande de confirmer le premier lancement ([comment faire](../../docs/DESKTOP.md#installation)).

Les cartes NVIDIA utilisent CUDA et Apple silicon utilise Metal. Les cartes AMD et Intel utilisent le processeur, sauf si vous [activez Vulkan](../../docs/AUDIOCPP-BINARY.md#choose-a-backend). Sans GPU, cela fonctionne aussi, mais un clip qui prend quelques secondes peut prendre des minutes.

Vous pouvez aussi le lancer [avec Docker](../../docs/INSTALL-DOCKER.md) ou [depuis les sources](../../docs/INSTALL.md), ou coller ceci dans votre agent de code :

```text
Install Mirli on this machine and confirm it works, following
https://github.com/mirli-ai/soundbox/blob/main/docs/INSTALL-AGENT.md
```

## L'utiliser depuis un agent

Lancez Mirli, puis connectez Claude Code :

```bash
claude mcp add --transport http mirli http://127.0.0.1:17494/mcp
```

Demandez ensuite quelque chose : « ajoute une porte qui claque et une pièce ramassée à ce jeu », ou « fais dire ces trois répliques par deux personnages ». Les autres clients, tous les outils et les skills sont dans [le guide MCP](../../docs/MCP.md).

Il y a aussi une [API HTTP](../../docs/API.md), avec des [routes compatibles OpenAI](../../docs/API-OPENAI.md) pour la voix et la transcription.

## Modèles

Tous les modèles passent par [audio.cpp](../../docs/AUDIOCPP.md), il n'y a donc pas de Python à installer. Ces quatre-là sont vérifiés de bout en bout et activés par défaut :

| Modèle | Idéal pour | Usage commercial |
|---|---|---|
| Stable Audio 3.0 SFX | Effets sonores, ambiances | Moins de 1 M$ de chiffre d'affaires |
| Stable Audio 3.0 Small Music | Instrumentaux, boucles | Moins de 1 M$ de chiffre d'affaires |
| ACE-Step 1.5 Turbo | Chansons avec paroles | Oui (MIT) |
| MiniMax Music 3 | Chansons avec paroles, environ 10 Go de VRAM | Sous conditions |

Le [catalogue](../../docs/AUDIOCPP-CATALOG.md) en compte 63 de plus. La plupart sont marqués non vérifiés tant que personne n'a dit comment ils tournent. Chaque modèle a sa propre licence, affichée avant le téléchargement. Si une licence n'est pas claire, Mirli considère le modèle comme non commercial.

## Documentation

[Premiers pas](../../docs/GET-STARTED.md) · [Écrire des prompts](../../docs/GENERATING.md) · [Studio](../../docs/STUDIO.md) · [Livres audio](../../docs/AUDIOBOOKS.md) · [Dépannage](../../docs/TROUBLESHOOTING.md) · [Contribuer](../../CONTRIBUTING.md)

## Licence

Mirli est sous licence [MIT](../../LICENSE). Les modèles ne le sont pas ([détails](../../MODEL-WEIGHTS.md)), et c'est la licence du modèle qui a créé un son qui décide de ce que vous pouvez en faire. Ne clonez que des voix que vous avez le droit d'utiliser.

Mirli s'appelait auparavant Soundbox, et le dépôt garde ce nom. Le nom et le logo Mirli sont des [marques](../../TRADEMARK.md).

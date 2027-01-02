<div align="center">

# Mirli

**L'alternative gratuite, open source et locale à ElevenLabs et Suno.**

Un générateur d'effets sonores par IA, un générateur de musique et de chansons,
une application de synthèse vocale et de clonage de voix qui fait tourner des
modèles à poids ouverts sur votre propre ordinateur. Assemblez le tout sur une timeline
multipiste, diffusez de la voix en streaming dans un jeu ou un agent
conversationnel, ou laissez Claude Code, Cursor ou n'importe quel agent MCP le
piloter. Sans compte, sans crédits, fonctionne hors ligne. Sous licence MIT.

[Télécharger](#téléchargement) · [Fonctionnalités](#fonctionnalités) · [Pour les agents](#pour-les-agents) · [Modèles](#modèles) · [Documentation](#documentation) · [Site web](https://mirli.app/fr/) · [Patreon](https://patreon.com/soundboxai)

[English](../../README.md) · [Español](README.es.md) · [Deutsch](README.de.md) · [Português (Brasil)](README.pt-br.md) · [简体中文](README.zh-cn.md) · **Français** · [العربية](README.ar.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Türkçe](README.tr.md) · [Bahasa Indonesia](README.id.md) · [Tiếng Việt](README.vi.md) · [Polski](README.pl.md)

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-mirli-ai-soundbox-07cf9153/badge.svg)](https://www.tensorblock.co/mcp/servers/github-mirli-ai-soundbox-07cf9153)

[![Dernière version](https://img.shields.io/github/v/release/mirli-ai/soundbox?label=release)](https://github.com/mirli-ai/soundbox/releases/latest)
[![Licence MIT](https://img.shields.io/badge/licence-MIT-2ea44f)](../../LICENSE)
[![Serveur MCP](https://img.shields.io/badge/MCP-27%20tools-6b4fbb)](../../docs/MCP.md)
[![Patreon](https://img.shields.io/badge/Patreon-support-f96854?logo=patreon&logoColor=white)](https://patreon.com/soundboxai)

<img src="../../site/public/product/app-studio.webp" alt="Le studio Mirli : un script réparti entre trois voix au-dessus d'une timeline avec narration, dialogues, fond musical, ambiance et effets sonores sur cinq pistes, et la bibliothèque à côté" width="880">

</div>

> Mirli s'appelait auparavant Soundbox, et le dépôt garde ce nom. La commande
> est `mirli` et les outils MCP sont `mirli.*` ; l'ancienne commande `soundbox`
> et les noms d'outils `soundbox.*` fonctionnent toujours. Les variables
> d'environnement sont `MIRLI_*` ; les anciens noms `SOUNDBOX_*` fonctionnent
> toujours.

## Fonctionnalités

**Effets sonores et ambiances.** Décrivez la matière, l'action et l'espace, et
obtenez des bruitages, des effets pour le jeu vidéo, des sons d'interface et des
boucles d'ambiance sans couture, en fichiers WAV.
[Écouter les extraits](https://mirli.app/fr/sfx/) · [Guide des prompts](../../docs/GENERATING.md)

**Musique et chansons.** Des instrumentaux et des boucles à partir d'un prompt de
style, ou des chansons complètes avec voix à partir de paroles. Prolongez un
morceau, reprenez-le dans un autre style ou régénérez-en une section.
[Écouter des morceaux](https://mirli.app/fr/music/)

**Synthèse vocale et clonage de voix.** 45 modèles vocaux, de Kokoro à
Chatterbox, IndexTTS 2 et Fish Audio S2 Pro. Clonez une voix à partir de cinq
extraits au plus, enregistrés ou importés, et gardez-la dans Voice Lab pour la
réutiliser partout. La conversion de voix transforme un enregistrement en une
autre voix.

**Voix en streaming.** `POST /api/speak/stream` envoie l'audio pendant que la
réplique est encore en cours de génération, en server-sent events ou en PCM
16 bits brut, pour les dialogues de jeu et les agents conversationnels en direct.
VoxCPM2 produit ses premiers sons en 0,2 seconde environ sur une RTX 5080.
[Documentation du streaming](../../docs/STREAMING.md)

**Séparation de stems.** Séparez n'importe quel morceau en voix, batterie, basse
et le reste avec les modèles HTDemucs ou RoFormer.

**Studio multipiste.** Une timeline avec racks d'effets, MIDI et piano roll,
mixage et export. Collez un script, distribuez des voix enregistrées sur ses
répliques, et placez dessous la musique, les ambiances et les effets.
[Documentation du studio](../../docs/STUDIO.md)

**Agents, MCP et API.** Un serveur MCP avec 27 outils pour Claude Code, Cursor
et d'autres clients, trois skills d'agent dont une passe sonore complète pour un
jeu, une API HTTP locale, et des routes `/v1/audio/speech` et
`/v1/audio/transcriptions` compatibles OpenAI.

**À vous, sur votre machine.** 67 modèles au catalogue, dont quatre vérifiés et
activés par défaut, chacun avec sa licence affichée avant le téléchargement. Tout
tient dans un fichier SQLite et un dossier de WAV sous `~/.mirli`. Les profils
gardent une bibliothèque séparée par jeu ou par client. Apportez votre propre clé
ElevenLabs ou fal via des points d'accès personnalisés si vous voulez aussi un
modèle hébergé.

<picture>
  <source media="(prefers-color-scheme: light)" srcset="site/public/product/app-dashboard-light.webp">
  <img src="../../site/public/product/app-dashboard.webp" alt="Le tableau de bord Mirli : une barre latérale d'icônes, des raccourcis Studio, Music et SFX, une rangée de tuiles de tags et une liste de sons récents avec badges de licence, modèles et durées" width="880">
</picture>

<details>
<summary><b>Plus de captures d'écran</b> · bibliothèque, musique, effets sonores, modèles, détails, voix</summary>
<br>

| | |
|---|---|
| <img src="../../site/public/product/app-library.webp" alt="Library : des onglets par type, un champ de recherche avec des filtres, musique, effets sonores et voix dans une seule liste avec leurs tags, leur licence et leur modèle, et le lecteur en bas qui joue Low Tide"> | <img src="../../site/public/product/app-music.webp" alt="La page Music : le panneau Create avec modèle, interrupteur de paroles, styles et tempo, à côté de sept morceaux avec leur licence, leur modèle et leur durée, et le thème principal dans le lecteur"> |
| **Library.** Chaque prise dans une seule liste, avec le lecteur en bas. | **Music.** Le panneau Create à côté des morceaux qu'il a créés. |
| <img src="../../site/public/product/app-sfx.webp" alt="La page SFX : un champ de prompt avec durée, variations, seed, étapes et CFG, à côté de dix effets sonores de deux modèles avec leurs badges de licence et leurs durées"> | <img src="../../site/public/product/app-models.webp" alt="La page Models : les packs Fast, Balanced, Quality et Max, chacun indiquant un modèle pour les effets sonores, la musique et la voix, avec sa taille"> |
| **Effets sonores.** Décrivez, choisissez une durée, générez. | **Modèles.** Quatre packs, ou choisissez les modèles un par un. |
| <img src="../../site/public/product/app-details.webp" alt="Le panneau de détails ancré à droite de Library : une forme d'onde pour Rain on tin roof avec des outils de découpe, et ses réglages de génération : modèle, prompt, seed, étapes et durée"> | <img src="../../site/public/product/app-voice-lab.webp" alt="Voice Lab : cinq voix sous forme de cartes et de tableau, avec le type, le modèle et le nombre de lectures de chacune"> |
| **Détails.** La forme d'onde, les retouches et les réglages exacts qui ont produit le son. | **Voice Lab.** Vos voix, clonées ou intégrées, et ce que chacune a lu. |
| <img src="../../site/public/product/app-voice-new.webp" alt="Création d'une voix : trois cartes, Clone from clips, Built-in voice from a model et Import a voice file"> | <img src="../../site/public/product/app-voice-clone.webp" alt="Cloner une voix : une zone d'import ou d'enregistrement pour cinq extraits au plus, un minuteur, et des champs pour le nom, le modèle et les notes"> |
| **Nouvelle voix.** Clonez-la, choisissez une voix intégrée ou importez-en une. | **Clonage.** Jusqu'à cinq extraits d'un même locuteur, enregistrés ou importés. |

</details>

## Téléchargement

La [page de téléchargement](https://mirli.app/fr/download/) choisit l'installateur adapté à votre système. Vous pouvez aussi en prendre un directement :

| Plateforme | Installateur |
|---|---|
| **Windows** 10 et 11 (x64) | [`Mirli_x.y.z_x64-setup.exe`](https://mirli.app/fr/download/) |
| **macOS**, Apple silicon | [`Mirli_x.y.z_aarch64.dmg`](https://mirli.app/fr/download/) |
| **macOS**, Intel | [`Mirli_x.y.z_x64.dmg`](https://mirli.app/fr/download/) |
| **Linux** x64 (glibc 2.35+) | [`Mirli_x.y.z_amd64.AppImage` ou `.deb`](https://github.com/mirli-ai/soundbox/releases/latest) |

L'installateur embarque son propre runtime. Les builds ne sont pas encore
signés : au premier lancement, il vous sera demandé de confirmer
([où](../../docs/DESKTOP.md#installation)). Ouvrez SFX, décrivez la matière, l'action et
l'espace, et générez : le premier modèle se télécharge quand vous le choisissez,
après affichage de sa licence.

| Matériel | À quoi s'attendre |
|---|---|
| GPU NVIDIA (Windows, Linux) | CUDA. Quelques Go de VRAM suffisent pour les modèles vérifiés ; MiniMax Music 3 demande environ 10 Go. |
| GPU AMD ou Intel | Tourne sur le CPU sauf si vous définissez `MIRLI_AUDIOCPP_BACKEND=vulkan` ([comment](../../docs/AUDIOCPP-BINARY.md#choose-a-backend)). Vulkan n'est pas encore confirmé sur les modèles vérifiés ; vos retours sont les bienvenus. |
| Apple silicon | Metal. |
| Sans GPU dédié | Fonctionne, mais lentement. Un extrait qui prend quelques secondes sur un GPU prend plusieurs minutes sur le CPU. |

Docker et le lancement depuis les sources (Linux arm64 compris) sont décrits dans [Lancer depuis les sources](#lancer-depuis-les-sources).

### Installer avec un prompt

Collez ceci dans Claude Code, Cursor ou Codex :

```text
Installez Mirli sur cette machine et vérifiez qu'il fonctionne, en suivant
https://github.com/mirli-ai/soundbox/blob/main/docs/INSTALL-AGENT.md
```

Le guide demande à l'agent de vérifier d'abord le GPU et la VRAM, de vous
montrer la taille et la licence de chaque modèle avant de le télécharger, de ne
jamais accepter une licence non commerciale à votre place, et de terminer en
générant un son et en vous indiquant où se trouve le WAV.

## Pour les agents

Lancez Mirli, puis ajoutez-le à votre client.

```bash
claude mcp add --transport http mirli http://127.0.0.1:17494/mcp
```

Cursor et les autres clients MCP acceptent `{ "type": "http", "url": "http://127.0.0.1:17494/mcp" }`.
Demandez ensuite : « ajoutez un claquement de porte et un bruit de pièce ramassée
à ce jeu », « faites lire ces trois répliques par deux personnages », « écrivez
une boucle de 20 secondes pour l'écran de chargement ». L'agent reçoit 27 outils
pour les sons, la voix, les histoires multipistes et le studio que vous avez
ouvert, ainsi que trois skills : `soundbox-sfx`, `soundbox-sound-pass` et
`soundbox-voice-story`. Tous les outils, le pont stdio et les skills sont décrits
dans [docs/MCP.md](../../docs/MCP.md).

<img src="../../site/public/product/app-agents.webp" alt="La page Agents : le nombre d'appels du jour, l'adresse MCP et la commande Claude Code à copier, et trois agents qui se sont connectés" width="880">

## Modèles

Chaque modèle tourne via [audio.cpp](../../docs/AUDIOCPP.md), un runtime natif : il
n'y a pas de Python à installer. Vérifiés de bout en bout et activés par défaut :

| Modèle | Idéal pour | Licence | Usage commercial |
|---|---|---|---|
| **Stable Audio 3.0 SFX** | Effets sonores, bruitage, ambiances | Stability AI Community | ⚠️ Moins de 1 M$ de revenus |
| **Stable Audio 3.0 Small Music** | Musique instrumentale, boucles | Stability AI Community | ⚠️ Moins de 1 M$ de revenus |
| **ACE-Step 1.5 Turbo** | Chansons avec paroles ; prolonger, reprendre, retoucher | MIT | ✅ Oui |
| **MiniMax Music 3** | Chansons avec paroles, environ 10 Go de VRAM | MiniMax-Music3 Community | ⚠️ Sous conditions |

<details>
<summary><b>63 autres au catalogue</b> · 45 de synthèse vocale, 6 de musique, 2 d'effets sonores, 4 de séparation de stems, 5 de conversion de voix, 1 de transcription</summary>
<br>

| Type | Nombre | Comprend |
|---|---|---|
| Synthèse vocale | 45 | Chatterbox, Fish Audio S2 Pro, IndexTTS 2, VibeVoice, Higgs Audio v3, Qwen3-TTS, CosyVoice 3, Kokoro et d'autres ; plusieurs clonent une voix à partir d'un extrait de référence |
| Musique | 6 | ACE-Step 1.5 Base et XL, Stable Audio 3.0 Medium, HeartMuLa, MiniMax H3 |
| Effets sonores | 2 | MiDashengLM-Gen, ControlFoley |
| Séparation de stems | 4 | HTDemucs (4 et 6 stems), BS-RoFormer, Mel-Band RoFormer |
| Conversion de voix | 5 | RVC, Seed-VC (deux modèles), MioCodec, MeanVC2 |
| Transcription | 1 | Qwen3-ASR |

VibeVoice 1.5B, MiDashengLM-Gen, HTDemucs 6 stems et Chatterbox Turbo ont aussi
été testés de bout en bout ; les autres restent marqués non vérifiés jusqu'à ce
que quelqu'un fasse un retour. Les 19 ajoutés en octobre 2026 nécessitent
audio.cpp 0.9.2 ou plus récent (`mirli model install audiocpp` récupère la
dernière version).

</details>

Tout modèle dont la licence n'a pas pu être établie est traité comme non
commercial. Ceci est un résumé, pas un conseil juridique : lisez chaque licence
avant de publier ce qu'un modèle a créé.

## Comparaison avec un service hébergé

| | Hébergé (ElevenLabs, Suno et autres) | Mirli |
|---|---|---|
| Fonctionne sur | Leurs GPU | Votre machine |
| Coût | Abonnement ou crédits | Votre électricité |
| Compte | Obligatoire | Aucun |
| Modèles | Fermés, optimisés, réguliers | Poids ouverts ; la qualité varie selon le modèle |
| Droits sur les sons créés | Leurs conditions d'utilisation | La licence du modèle qui les a créés, affichée d'emblée |
| Hors ligne | Non | Oui, une fois les poids téléchargés |
| Agents | API HTTP | API HTTP et serveur MCP |
| Code source | Fermé | MIT |

## Lancer depuis les sources

<details>
<summary><b>Node, Docker et l'API HTTP</b></summary>
<br>

Nécessite Node 22.12 ou plus récent. Pas de Python, pas de CUDA toolkit.

```bash
git clone https://github.com/mirli-ai/soundbox
cd soundbox
npm install
npm run dev
```

Cela lance le serveur sur le port 17494 et l'interface sur <http://localhost:5174>.
`npm run dev:mock` lance l'interface sans GPU ni serveur (voir [CONTRIBUTING.md](../../CONTRIBUTING.md)).

**Docker.** Le serveur et l'interface web tournent sans écran dans un seul
conteneur, avec le runtime audio.cpp inclus. CPU par défaut ; ajoutez la
surcharge CUDA pour un GPU. Les deux récupèrent l'image précompilée depuis GHCR
(`:latest`, `:cuda`, ou une version comme `:v0.4.0` et `:v0.4.0-cuda`).

```bash
docker compose up -d
docker compose -f docker-compose.yml -f docker-compose.cuda.yml up -d
```

Pour compiler à partir de votre copie locale, ajoutez plutôt
`-f docker-compose.build.yml` (et `-f docker-compose.build-cuda.yml` pour CUDA)
et `--build` ; voir [docs/INSTALL.md](../../docs/INSTALL-DOCKER.md).

Il n'y a pas d'authentification sauf si vous définissez `MIRLI_API_TOKEN` :
gardez donc le port sur localhost, ou définissez un jeton et servez-le en HTTPS,
et indiquez dans `MIRLI_ALLOWED_HOSTS` le nom par lequel vous y accédez. Les
détails sont dans [docs/INSTALL.md](../../docs/INSTALL-ACCESS.md#access-token).

**API HTTP.** Tout ce que fait l'application est disponible sur le port 17494 :

```bash
curl -X POST http://127.0.0.1:17494/api/generate \
  -H 'Content-Type: application/json' \
  -d '{"model":"audiocpp-stable-audio-3-sfx","prompt":"heavy wooden door slamming in a stone corridor","duration_s":3}'
```

Les tâches longues renvoient un identifiant avec un flux de server-sent events.
Toutes les routes sont dans [docs/API.md](../../docs/API.md).

Tout outil doté d'un réglage d'URL de base OpenAI peut utiliser Mirli pour la
voix : pointez-le vers `http://127.0.0.1:17494/v1` pour `/v1/audio/speech` et
`/v1/audio/transcriptions`. Voir
[Routes compatibles OpenAI](../../docs/API-OPENAI.md).

Une application écrite pour ElevenLabs peut utiliser
`http://127.0.0.1:17494/elevenlabs` comme URL de base. Voir
[Routes compatibles ElevenLabs](../../docs/API-ELEVENLABS.md).

</details>

## Documentation

| Si vous voulez | Lisez |
|---|---|
| Le faire tourner, ou réparer un premier lancement | [Lancer depuis les sources](../../docs/INSTALL.md) · [Application de bureau](../../docs/DESKTOP.md) · [Dépannage](../../docs/INSTALL-TROUBLESHOOTING.md) |
| Écrire des prompts auxquels ces modèles répondent bien | [Génération](../../docs/GENERATING.md) |
| Arranger, mixer et exporter | [Studio](../../docs/STUDIO.md) · [Bibliothèque](../../docs/LIBRARY.md) |
| Le piloter depuis un agent ou un script | [MCP](../../docs/MCP.md) · [API HTTP](../../docs/API.md) |
| Ajouter ou vérifier un modèle | [audio.cpp](../../docs/AUDIOCPP.md) · [Contribuer](../../CONTRIBUTING.md) |
| Comprendre comment les pièces s'assemblent | [Architecture](../../docs/ARCHITECTURE.md) |

## FAQ

**Puis-je vendre ce que je crée ?** Cela dépend du modèle. Stable Audio est
gratuit en dessous de 1 M$ de revenus, ACE-Step 1.5 est sous licence MIT, et les
modèles dont la licence n'est pas établie sont marqués non commerciaux. Les
conditions de chaque modèle figurent sur sa fiche dans l'application.

**Ai-je besoin d'un GPU ?** Non, mais la génération sur CPU est lente. Le
tableau du matériel ci-dessus indique à quoi s'attendre.

**Est-ce que ça marche sur Mac ?** Il existe des installateurs pour Apple
silicon et Intel, et audio.cpp tourne sur Metal.

**Comment le désinstaller ?** Supprimez l'application et `~/.mirli`. Il n'y a
aucun compte à fermer et rien n'a été envoyé en ligne.

## Historique des étoiles

<a href="https://www.star-history.com/#mirli-ai/soundbox&Date">
 <picture>
   <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=mirli-ai/soundbox&type=Date&theme=dark" />
   <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=mirli-ai/soundbox&type=Date" />
   <img alt="Graphique de l'historique des étoiles de mirli-ai/soundbox" src="https://api.star-history.com/svg?repos=mirli-ai/soundbox&type=Date" />
 </picture>
</a>

## Licence

Mirli est sous licence [MIT](../../LICENSE). Les poids des modèles, non ([détails](../../MODEL-WEIGHTS.md)) : chacun a sa
propre licence, et ce que vous pouvez faire de l'audio généré dépend de la
licence du modèle qui l'a créé. Ne clonez que des voix que vous avez
l'autorisation d'utiliser. Mirli télécharge les poids à votre demande et ne les
redistribue pas. Les médias d'exemple sous `site/public/` ont été générés avec
des modèles tiers ; leur provenance est indiquée dans [ASSETS.md](../../ASSETS.md).

Le nom et le logo Mirli sont des marques et ne sont pas couverts par la licence
MIT. [TRADEMARK.md](../../TRADEMARK.md) explique comment les utiliser ; en bref,
parlez librement de Mirli, et donnez un autre nom à votre fork.

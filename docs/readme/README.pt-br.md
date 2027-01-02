<div align="center">

# Mirli

**Crie efeitos sonoros, música e fala no seu próprio computador.**

Gratuito e de código aberto. Sem conta, sem créditos, e funciona offline.

[Instalar](#instalar) · [Agentes](#use-a-partir-de-um-agente) · [Modelos](#modelos) · [Documentação](#documentação) · [Site](https://mirli.app/pt-br/) · [Patreon](https://patreon.com/soundboxai)

[![Versão mais recente](https://img.shields.io/github/v/release/mirli-ai/soundbox?label=release)](https://github.com/mirli-ai/soundbox/releases/latest)
[![Licença MIT](https://img.shields.io/badge/licence-MIT-2ea44f)](../../LICENSE)
[![Mirli MCP server](https://glama.ai/mcp/servers/mirli-ai/soundbox/badges/score.svg)](https://glama.ai/mcp/servers/mirli-ai/soundbox)
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-mirli-ai-soundbox-07cf9153/badge.svg)](https://www.tensorblock.co/mcp/servers/github-mirli-ai-soundbox-07cf9153)

<img src="../../site/public/product/app-studio.webp" alt="O estúdio do Mirli: um roteiro lido por três vozes sobre uma linha do tempo com narração, diálogo, música, ambiente e efeitos" width="880">

<sub>[English](../../README.md) · [Español](README.es.md) · [Deutsch](README.de.md) · **Português (Brasil)** · [简体中文](README.zh-cn.md) · [Français](README.fr.md) · [العربية](README.ar.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Türkçe](README.tr.md) · [Bahasa Indonesia](README.id.md) · [Tiếng Việt](README.vi.md) · [Polski](README.pl.md)</sub>

</div>

## O que ele faz

- **Efeitos sonoros.** Descreva o material, a ação e o espaço e receba um WAV. [Ouça alguns](https://mirli.app/pt-br/sfx/)
- **Música e canções.** Instrumentais a partir de um estilo, ou canções inteiras a partir da sua letra. Estenda, faça um cover ou refaça um trecho. [Ouça algumas](https://mirli.app/pt-br/music/)
- **Fala.** 45 modelos de texto para fala. Clone uma voz a partir de uma gravação curta, ou [transmita a fala](../../docs/STREAMING.md) para um jogo enquanto ela é gerada.
- **Estúdio.** Vozes, música, ambiente e efeitos em uma só linha do tempo, com racks de efeitos, MIDI e piano roll.
- **Audiolivros.** Importe um livro, dê uma voz a cada personagem e exporte MP3 ou M4B com capítulos.
- **Stems.** Separe uma faixa em voz, bateria, baixo e o resto.
- **Agentes.** Claude Code, Cursor e outros clientes MCP podem criar os sons e organizá-los para você.

Tudo o que você cria fica no seu disco, e a biblioteca guarda o prompt, o modelo e a seed de cada som.

**Na próxima versão** (já na `main`): descrever uma voz com palavras, criar loops sem emendas, exportar para Godot, Unity e Unreal, e masterizar uma mixagem.

| | |
|---|---|
| <img src="../../site/public/product/app-sfx.webp" alt="A página SFX: uma caixa de prompt ao lado de uma lista de efeitos"> | <img src="../../site/public/product/app-music.webp" alt="A página Music: estilo, letra e andamento ao lado de uma lista de faixas"> |
| Efeitos sonoros | Música |
| <img src="../../site/public/product/app-audiobook-cast.webp" alt="O editor de audiolivros: capítulos, parágrafos com seus falantes e o elenco"> | <img src="../../site/public/product/app-voice-design.webp" alt="Uma voz descrita com palavras e três takes para escolher"> |
| Audiolivros | Descrever uma voz (próxima versão) |

## Instalar

| Sistema | Download |
|---|---|
| **Windows** 10 e 11 | [`Mirli_x.y.z_x64-setup.exe`](https://mirli.app/pt-br/download/) |
| **macOS**, Apple silicon | [`Mirli_x.y.z_aarch64.dmg`](https://mirli.app/pt-br/download/) |
| **macOS**, Intel | [`Mirli_x.y.z_x64.dmg`](https://mirli.app/pt-br/download/) |
| **Linux** x64, glibc 2.35+ | [`.AppImage` ou `.deb`](https://github.com/mirli-ai/soundbox/releases/latest) |

Abra SFX, descreva um som e clique em Generate. O primeiro modelo é baixado quando você o escolhe, depois de ver a licença.

O app para macOS é assinado e autenticado pela Apple. O instalador do Windows ainda não é assinado, então o Windows pede confirmação na primeira abertura ([como fazer](../../docs/DESKTOP.md#installation)).

Placas NVIDIA usam CUDA e Apple silicon usa Metal. Placas AMD e Intel usam a CPU, a menos que você [ative o Vulkan](../../docs/AUDIOCPP-BINARY.md#choose-a-backend). Sem GPU também funciona, mas um clipe que leva segundos pode levar minutos.

Você também pode rodar [com Docker](../../docs/INSTALL-DOCKER.md) ou [a partir do código-fonte](../../docs/INSTALL.md), ou colar isto no seu agente de programação:

```text
Install Mirli on this machine and confirm it works, following
https://github.com/mirli-ai/soundbox/blob/main/docs/INSTALL-AGENT.md
```

## Use a partir de um agente

Abra o Mirli e conecte o Claude Code:

```bash
claude mcp add --transport http mirli http://127.0.0.1:17494/mcp
```

Agora peça algo: "adicione uma porta batendo e uma moeda sendo coletada neste jogo" ou "dê voz a estas três falas como dois personagens". Outros clientes, todas as ferramentas e as skills estão no [guia de MCP](../../docs/MCP.md).

Há também uma [API HTTP](../../docs/API.md), com [rotas compatíveis com a OpenAI](../../docs/API-OPENAI.md) para fala e transcrição.

## Modelos

Todos os modelos rodam pelo [audio.cpp](../../docs/AUDIOCPP.md), então não é preciso configurar Python. Estes quatro foram verificados de ponta a ponta e vêm ativados:

| Modelo | Bom para | Uso comercial |
|---|---|---|
| Stable Audio 3.0 SFX | Efeitos sonoros, ambiente | Receita abaixo de US$ 1 milhão |
| Stable Audio 3.0 Small Music | Instrumentais, loops | Receita abaixo de US$ 1 milhão |
| ACE-Step 1.5 Turbo | Canções com letra | Sim (MIT) |
| MiniMax Music 3 | Canções com letra, cerca de 10 GB de VRAM | Com condições |

O [catálogo](../../docs/AUDIOCPP-CATALOG.md) tem mais 63. A maioria aparece como não verificada até que alguém conte como ela roda. Cada modelo tem a própria licença, mostrada antes do download. Se a licença não está clara, o Mirli trata o modelo como não comercial.

## Documentação

[Primeiros passos](../../docs/GET-STARTED.md) · [Escrever prompts](../../docs/GENERATING.md) · [Estúdio](../../docs/STUDIO.md) · [Audiolivros](../../docs/AUDIOBOOKS.md) · [Solução de problemas](../../docs/TROUBLESHOOTING.md) · [Contribuir](../../CONTRIBUTING.md)

## Licença

O Mirli é [MIT](../../LICENSE). Os modelos não são ([detalhes](../../MODEL-WEIGHTS.md)), e a licença do modelo que criou um som decide o que você pode fazer com ele. Clone apenas vozes que você tem permissão para usar.

O Mirli se chamava Soundbox, e o repositório mantém esse nome. O nome e o logotipo do Mirli são [marcas comerciais](../../TRADEMARK.md).

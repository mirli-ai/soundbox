<div align="center">

# Mirli

**Alternativa local, gratuita e de código aberto ao ElevenLabs e ao Suno.**

Um app de geração de efeitos sonoros com IA, música e canções com IA, texto
para fala e clonagem de voz que roda modelos de pesos abertos no seu próprio
computador. Organize tudo em uma linha do tempo multipista, transmita fala para um
jogo ou um agente de chat, ou deixe o Claude Code, o Cursor ou qualquer agente
MCP no controle. Sem conta, sem créditos, funciona offline. Licença MIT.

[Download](#download) · [Recursos](#recursos) · [Para agentes](#para-agentes) · [Modelos](#modelos) · [Documentação](#documentação) · [Site](https://mirli.app/pt-br/) · [Patreon](https://patreon.com/soundboxai)

[English](../../README.md) · [Español](README.es.md) · [Deutsch](README.de.md) · **Português (Brasil)** · [简体中文](README.zh-cn.md) · [Français](README.fr.md) · [العربية](README.ar.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Türkçe](README.tr.md) · [Bahasa Indonesia](README.id.md) · [Tiếng Việt](README.vi.md) · [Polski](README.pl.md)

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-mirli-ai-soundbox-07cf9153/badge.svg)](https://www.tensorblock.co/mcp/servers/github-mirli-ai-soundbox-07cf9153)

[![Release mais recente](https://img.shields.io/github/v/release/mirli-ai/soundbox?label=release)](https://github.com/mirli-ai/soundbox/releases/latest)
[![Licença MIT](https://img.shields.io/badge/licence-MIT-2ea44f)](../../LICENSE)
[![Servidor MCP](https://img.shields.io/badge/MCP-27%20tools-6b4fbb)](../../docs/MCP.md)
[![Patreon](https://img.shields.io/badge/Patreon-support-f96854?logo=patreon&logoColor=white)](https://patreon.com/soundboxai)

<img src="../../site/public/product/app-studio.webp" alt="O Studio do Mirli: um roteiro distribuído entre três vozes acima de uma linha do tempo com narração, diálogo, uma base musical, ambiência e efeitos sonoros em cinco faixas, e a biblioteca ao lado" width="880">

</div>

> O Mirli se chamava Soundbox, e o repositório mantém esse nome. O comando é
> `mirli` e as ferramentas MCP são `mirli.*`; o comando antigo `soundbox` e os
> nomes de ferramenta `soundbox.*` continuam funcionando. As variáveis de
> ambiente são `MIRLI_*`; os nomes antigos `SOUNDBOX_*` continuam funcionando.

## Recursos

**Efeitos sonoros e ambiência.** Descreva o material, a ação e o espaço e
receba foley, SFX para jogos, sons de interface e loops de ambiência sem
emendas em arquivos WAV.
[Ouça as amostras](https://mirli.app/pt-br/sfx/) · [Guia de prompts](../../docs/GENERATING.md)

**Música e canções.** Instrumentais e loops a partir de um prompt de estilo, ou
canções completas com vocal a partir de uma letra. Estenda uma faixa, faça um
cover dela em outro estilo ou repinte um trecho. [Ouça as faixas](https://mirli.app/pt-br/music/)

**Texto para fala e clonagem de voz.** 45 modelos de fala, do Kokoro ao
Chatterbox, IndexTTS 2 e Fish Audio S2 Pro. Clone uma voz com até cinco
clipes, gravados ou enviados, e guarde-a no Voice Lab para reutilizar onde
quiser. A conversão de voz transforma uma gravação em outra voz.

**Fala em streaming.** `POST /api/speak/stream` envia o áudio enquanto a fala
ainda está sendo gerada, como server-sent events ou PCM bruto de 16 bits, para
diálogos de jogos e agentes de chat ao vivo. O VoxCPM2 entrega o primeiro áudio
em cerca de 0,2 segundo em uma RTX 5080. [Documentação de streaming](../../docs/STREAMING.md)

**Separação de stems.** Separe qualquer faixa em voz, bateria, baixo e o resto
com os modelos HTDemucs ou RoFormer.

**Estúdio multipista.** Uma linha do tempo com racks de efeitos, MIDI e piano
roll, mixagem e exportação. Cole um roteiro, distribua vozes salvas pelas
falas e coloque música, ambiência e efeitos por baixo.
[Documentação do Studio](../../docs/STUDIO.md)

**Agentes, MCP e API.** Um servidor MCP com 27 ferramentas para o Claude Code,
o Cursor e outros clientes, três skills para agentes (incluindo uma passada de
som completa em um jogo), uma API HTTP local e rotas compatíveis com a OpenAI
em `/v1/audio/speech` e `/v1/audio/transcriptions`.

**Seu, na sua máquina.** 67 modelos no catálogo, quatro verificados e ativados
por padrão, cada um com a licença mostrada antes do download. Tudo fica em um
único arquivo SQLite e uma pasta de WAVs em `~/.mirli`. Os perfis mantêm uma
biblioteca separada por jogo ou cliente. Use sua própria chave do ElevenLabs ou
da fal por meio de endpoints personalizados se quiser também um modelo
hospedado.

<picture>
  <source media="(prefers-color-scheme: light)" srcset="site/public/product/app-dashboard-light.webp">
  <img src="../../site/public/product/app-dashboard.webp" alt="O painel do Mirli: uma barra lateral de ícones, atalhos para Studio, Music e SFX, uma prateleira de blocos de tags e uma lista de sons recentes com selos de licença, modelos e durações" width="880">
</picture>

<details>
<summary><b>Mais capturas de tela</b> · biblioteca, música, efeitos sonoros, modelos, detalhes, vozes</summary>
<br>

| | |
|---|---|
| <img src="../../site/public/product/app-library.webp" alt="A Library: abas por tipo, uma caixa de busca com filtros, música, efeitos sonoros e fala em uma só lista com tags, licença e modelo, e o player na parte de baixo tocando Low Tide"> | <img src="../../site/public/product/app-music.webp" alt="A página Music: o painel Create com modelo, chave de letra, estilos e andamento, ao lado de sete faixas com licença, modelo e duração, e o tema principal no player"> |
| **Library.** Todas as versões em uma lista, com o player embaixo. | **Music.** O painel Create ao lado das faixas que ele gerou. |
| <img src="../../site/public/product/app-sfx.webp" alt="A página SFX: uma caixa de prompt com duração, variações, seed, passos e CFG, ao lado de dez efeitos sonoros de dois modelos com selos de licença e durações"> | <img src="../../site/public/product/app-models.webp" alt="A página Models: os pacotes Fast, Balanced, Quality e Max, cada um indicando um modelo para efeitos sonoros, música e voz, com o tamanho"> |
| **Efeitos sonoros.** Descreva, defina a duração, gere. | **Modelos.** Quatro pacotes, ou escolha os modelos um a um. |
| <img src="../../site/public/product/app-details.webp" alt="O painel de detalhes encaixado à direita da Library: a forma de onda de Rain on tin roof com ferramentas de corte e as configurações de geração: modelo, prompt, seed, passos e duração"> | <img src="../../site/public/product/app-voice-lab.webp" alt="Voice Lab: cinco vozes em cartões e em uma tabela com o tipo, o modelo e o número de leituras de cada uma"> |
| **Detalhes.** Forma de onda, edições e as configurações exatas que geraram o som. | **Voice Lab.** Suas vozes, clonadas ou embutidas, e quanto cada uma já leu. |
| <img src="../../site/public/product/app-voice-new.webp" alt="Criação de voz: três cartões, Clone from clips, Built-in voice from a model e Import a voice file"> | <img src="../../site/public/product/app-voice-clone.webp" alt="Clonar uma voz: uma área para enviar ou gravar até cinco clipes, um cronômetro de clipe e campos de nome, modelo e notas"> |
| **Nova voz.** Clone, escolha uma embutida ou importe uma. | **Clonagem.** Até cinco clipes de uma mesma pessoa, gravados ou enviados. |

</details>

## Download

A [página de download](https://mirli.app/pt-br/download/) escolhe o instalador para o seu sistema. Ou baixe um diretamente:

| Plataforma | Instalador |
|---|---|
| **Windows** 10 e 11 (x64) | [`Mirli_x.y.z_x64-setup.exe`](https://mirli.app/pt-br/download/) |
| **macOS**, Apple silicon | [`Mirli_x.y.z_aarch64.dmg`](https://mirli.app/pt-br/download/) |
| **macOS**, Intel | [`Mirli_x.y.z_x64.dmg`](https://mirli.app/pt-br/download/) |
| **Linux** x64 (glibc 2.35+) | [`Mirli_x.y.z_amd64.AppImage` ou `.deb`](https://github.com/mirli-ai/soundbox/releases/latest) |

O instalador traz o próprio runtime. As versões ainda não são assinadas, então
a primeira abertura pede sua confirmação ([onde](../../docs/DESKTOP.md#installation)).
Abra SFX, descreva o material, a ação e o espaço e gere: o primeiro modelo é
baixado quando você o escolhe, com a licença mostrada antes.

| Hardware | O que esperar |
|---|---|
| GPU NVIDIA (Windows, Linux) | CUDA. Alguns GB de VRAM bastam para os modelos verificados; o MiniMax Music 3 pede cerca de 10 GB. |
| GPU AMD ou Intel | Roda na CPU, a menos que você defina `MIRLI_AUDIOCPP_BACKEND=vulkan` ([como](../../docs/AUDIOCPP-BINARY.md#choose-a-backend)). O Vulkan ainda não foi confirmado nos modelos verificados; relatos são bem-vindos. |
| Apple silicon | Metal. |
| Sem GPU dedicada | Funciona, devagar. Um clipe que leva segundos na GPU leva minutos na CPU. |

Docker e a execução a partir do código-fonte (incluindo Linux arm64) estão em [Rodar a partir do código-fonte](#rodar-a-partir-do-código-fonte).

### Instalar com um prompt

Cole isto no Claude Code, no Cursor ou no Codex:

```text
Install Mirli on this machine and confirm it works, following
https://github.com/mirli-ai/soundbox/blob/main/docs/INSTALL-AGENT.md
```

O guia diz ao agente para verificar primeiro a GPU e a VRAM, mostrar a você o
tamanho e a licença de cada modelo antes de baixá-lo, nunca aceitar uma licença
não comercial por você e terminar gerando um som e dizendo onde está o WAV.

## Para agentes

Abra o Mirli e adicione-o ao seu cliente.

```bash
claude mcp add --transport http mirli http://127.0.0.1:17494/mcp
```

O Cursor e outros clientes MCP recebem `{ "type": "http", "url": "http://127.0.0.1:17494/mcp" }`.
Depois peça: "adicione uma porta batendo e uma moeda sendo coletada a este
jogo", "dê voz a estas três falas como dois personagens", "faça um loop de 20
segundos para a tela de carregamento". O agente recebe 27 ferramentas para
sons, fala, histórias multipista e o Studio que você tem aberto, e três skills:
`soundbox-sfx`, `soundbox-sound-pass` e `soundbox-voice-story`. Todas as
ferramentas, a ponte stdio e as skills estão em [docs/MCP.md](../../docs/MCP.md).

<img src="../../site/public/product/app-agents.webp" alt="A página Agents: contagem de chamadas do dia, o endereço MCP e o comando do Claude Code para copiar, e três agentes que já se conectaram" width="880">

## Modelos

Todos os modelos rodam pelo [audio.cpp](../../docs/AUDIOCPP.md), um runtime nativo,
então não há Python para configurar. Verificados de ponta a ponta e ativados
por padrão:

| Modelo | Bom para | Licença | Uso comercial |
|---|---|---|---|
| **Stable Audio 3.0 SFX** | Efeitos sonoros, foley, ambiência | Stability AI Community | ⚠️ Abaixo de $1M de receita |
| **Stable Audio 3.0 Small Music** | Música instrumental, loops | Stability AI Community | ⚠️ Abaixo de $1M de receita |
| **ACE-Step 1.5 Turbo** | Canções com letra; estender, cover, repintar | MIT | ✅ Sim |
| **MiniMax Music 3** | Canções com letra, cerca de 10 GB de VRAM | MiniMax-Music3 Community | ⚠️ Com condições |

<details>
<summary><b>Mais 63 no catálogo</b> · 45 de texto para fala, 6 de música, 2 de SFX, 4 de separação de stems, 5 de conversão de voz, 1 de transcrição</summary>
<br>

| Tipo | Quantidade | Inclui |
|---|---|---|
| Texto para fala | 45 | Chatterbox, Fish Audio S2 Pro, IndexTTS 2, VibeVoice, Higgs Audio v3, Qwen3-TTS, CosyVoice 3, Kokoro e outros; vários clonam a partir de um clipe de referência |
| Música | 6 | ACE-Step 1.5 Base e XL, Stable Audio 3.0 Medium, HeartMuLa, MiniMax H3 |
| Efeitos sonoros | 2 | MiDashengLM-Gen, ControlFoley |
| Separação de stems | 4 | HTDemucs (4 e 6 stems), BS-RoFormer, Mel-Band RoFormer |
| Conversão de voz | 5 | RVC, Seed-VC (dois modelos), MioCodec, MeanVC2 |
| Transcrição | 1 | Qwen3-ASR |

O VibeVoice 1.5B, o MiDashengLM-Gen, o HTDemucs de 6 stems e o Chatterbox Turbo
também foram rodados de ponta a ponta; os demais ficam marcados como não
verificados até que alguém relate. Os 19 adicionados em outubro de 2026
precisam do audio.cpp 0.9.2 ou mais recente
(`mirli model install audiocpp` baixa a versão mais nova).

</details>

Qualquer modelo cuja licença não pôde ser confirmada é tratado como não
comercial. Isto é um resumo, não aconselhamento jurídico: leia cada licença
antes de publicar o que um modelo gerou.

## Comparado a um serviço hospedado

| | Hospedado (ElevenLabs, Suno e similares) | Mirli |
|---|---|---|
| Roda em | GPUs deles | Sua máquina |
| Custo | Assinatura ou créditos | Sua conta de luz |
| Conta | Obrigatória | Nenhuma |
| Modelos | Fechados, ajustados, consistentes | Pesos abertos; a qualidade varia conforme o modelo |
| Direitos sobre o resultado | Os termos de serviço deles | A licença do modelo que o gerou, mostrada de antemão |
| Offline | Não | Sim, depois que os pesos são baixados |
| Agentes | API HTTP | API HTTP e um servidor MCP |
| Código | Fechado | MIT |

## Rodar a partir do código-fonte

<details>
<summary><b>Node, Docker e a API HTTP</b></summary>
<br>

Requer Node 22.12 ou mais recente. Sem Python, sem CUDA toolkit.

```bash
git clone https://github.com/mirli-ai/soundbox
cd soundbox
npm install
npm run dev
```

Isso inicia o servidor na porta 17494 e a interface em <http://localhost:5174>.
`npm run dev:mock` roda a interface sem GPU nem servidor (veja [CONTRIBUTING.md](../../CONTRIBUTING.md)).

**Docker.** O servidor e a interface web rodam sem interface gráfica em um só
contêiner, com o runtime do audio.cpp dentro. CPU por padrão; adicione o
override de CUDA para usar uma GPU. Os dois baixam a imagem pronta do GHCR
(`:latest`, `:cuda` ou uma versão como `:v0.4.0` e `:v0.4.0-cuda`).

```bash
docker compose up -d
docker compose -f docker-compose.yml -f docker-compose.cuda.yml up -d
```

Para compilar a partir do checkout, adicione `-f docker-compose.build.yml`
(e `-f docker-compose.build-cuda.yml` para CUDA) e `--build`; veja
[docs/INSTALL.md](../../docs/INSTALL-DOCKER.md).

Não há autenticação a menos que você defina `MIRLI_API_TOKEN`, então mantenha
a porta em localhost, ou defina um token e sirva por HTTPS, e defina
`MIRLI_ALLOWED_HOSTS` com o nome pelo qual você o acessa. Os detalhes estão em
[docs/INSTALL.md](../../docs/INSTALL-ACCESS.md#access-token).

**API HTTP.** Tudo o que o app faz está disponível na porta 17494:

```bash
curl -X POST http://127.0.0.1:17494/api/generate \
  -H 'Content-Type: application/json' \
  -d '{"model":"audiocpp-stable-audio-3-sfx","prompt":"heavy wooden door slamming in a stone corridor","duration_s":3}'
```

Jobs longos devolvem um id com um fluxo de server-sent events. Todas as rotas
estão em [docs/API.md](../../docs/API.md).

Qualquer coisa que tenha uma configuração de URL base da OpenAI pode usar o
Mirli para fala: aponte para `http://127.0.0.1:17494/v1` para usar
`/v1/audio/speech` e `/v1/audio/transcriptions`. Veja
[Rotas compatíveis com a OpenAI](../../docs/API-OPENAI.md).

Um app escrito para a ElevenLabs pode usar
`http://127.0.0.1:17494/elevenlabs` como URL base. Veja
[Rotas compatíveis com a ElevenLabs](../../docs/API-ELEVENLABS.md).

</details>

## Documentação

| Se você quer | Leia |
|---|---|
| Colocar para rodar, ou resolver a primeira execução | [Rodar a partir do código-fonte](../../docs/INSTALL.md) · [Desktop](../../docs/DESKTOP.md) · [Solução de problemas](../../docs/INSTALL-TROUBLESHOOTING.md) |
| Escrever prompts a que estes modelos respondem | [Geração](../../docs/GENERATING.md) |
| Organizar, mixar e exportar | [Studio](../../docs/STUDIO.md) · [Library](../../docs/LIBRARY.md) |
| Controlar por um agente ou um script | [MCP](../../docs/MCP.md) · [API HTTP](../../docs/API.md) |
| Adicionar ou verificar um modelo | [audio.cpp](../../docs/AUDIOCPP.md) · [Como contribuir](../../CONTRIBUTING.md) |
| Entender como as peças se encaixam | [Arquitetura](../../docs/ARCHITECTURE.md) |

## Perguntas frequentes

**Posso vender o que eu criar?** Depende do modelo. O Stable Audio é gratuito
abaixo de $1M de receita, o ACE-Step 1.5 é MIT, e modelos com licença não
confirmada são marcados como não comerciais. Os termos de cada modelo estão no
cartão dele no app.

**Preciso de uma GPU?** Não, mas a geração na CPU é lenta. A tabela de hardware
acima diz o que esperar.

**Funciona no Mac?** Há instaladores para Apple silicon e Intel, e o audio.cpp
roda em Metal.

**Como eu removo?** Apague o app e `~/.mirli`. Não há conta para encerrar e
nada foi enviado.

## Histórico de estrelas

<a href="https://www.star-history.com/#mirli-ai/soundbox&Date">
 <picture>
   <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=mirli-ai/soundbox&type=Date&theme=dark" />
   <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=mirli-ai/soundbox&type=Date" />
   <img alt="Gráfico do histórico de estrelas de mirli-ai/soundbox" src="https://api.star-history.com/svg?repos=mirli-ai/soundbox&type=Date" />
 </picture>
</a>

## Licença

O Mirli é [MIT](../../LICENSE). Os pesos dos modelos, não ([detalhes](../../MODEL-WEIGHTS.md)): cada um tem a própria
licença, e o que você pode fazer com o áudio gerado é definido pela licença do
modelo que o produziu. Clone apenas vozes que você tem permissão para usar. O
Mirli baixa os pesos quando você pede e não os redistribui. As mídias de
exemplo em `site/public/` foram geradas com modelos de terceiros; a origem
delas está em [ASSETS.md](../../ASSETS.md).

O nome e o logo do Mirli são marcas registradas e não estão cobertos pela
licença MIT. O [TRADEMARK.md](../../TRADEMARK.md) explica como usá-los; em resumo,
fale do Mirli à vontade e dê outro nome a um fork.

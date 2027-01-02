<div align="center">

# Mirli

**Crea efectos de sonido, música y voz en tu propio ordenador.**

Gratis y de código abierto. Sin cuenta, sin créditos, y funciona sin conexión.

[Instalar](#instalar) · [Agentes](#úsalo-desde-un-agente) · [Modelos](#modelos) · [Documentación](#documentación) · [Sitio web](https://mirli.app/es/) · [Patreon](https://patreon.com/soundboxai)

[![Última versión](https://img.shields.io/github/v/release/mirli-ai/soundbox?label=release)](https://github.com/mirli-ai/soundbox/releases/latest)
[![Licencia MIT](https://img.shields.io/badge/licence-MIT-2ea44f)](../../LICENSE)
[![Mirli MCP server](https://glama.ai/mcp/servers/mirli-ai/soundbox/badges/score.svg)](https://glama.ai/mcp/servers/mirli-ai/soundbox)
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-mirli-ai-soundbox-07cf9153/badge.svg)](https://www.tensorblock.co/mcp/servers/github-mirli-ai-soundbox-07cf9153)

<img src="../../site/public/product/app-studio.webp" alt="El estudio de Mirli: un guion leído por tres voces sobre una línea de tiempo con narración, diálogo, música, ambiente y efectos" width="880">

<sub>[English](../../README.md) · **Español** · [Deutsch](README.de.md) · [Português (Brasil)](README.pt-br.md) · [简体中文](README.zh-cn.md) · [Français](README.fr.md) · [العربية](README.ar.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Türkçe](README.tr.md) · [Bahasa Indonesia](README.id.md) · [Tiếng Việt](README.vi.md) · [Polski](README.pl.md)</sub>

</div>

## Qué hace

- **Efectos de sonido.** Describe el material, la acción y el espacio, y obtén un WAV. [Escucha algunos](https://mirli.app/es/sfx/)
- **Música y canciones.** Instrumentales a partir de un estilo, o canciones completas a partir de tu letra. Alárgalas, versiónalas o rehaz una parte. [Escucha algunas](https://mirli.app/es/music/)
- **Voz.** 45 modelos de texto a voz. Clona una voz a partir de una grabación corta, o [envía voz en streaming](../../docs/STREAMING.md) a un juego mientras se genera.
- **Estudio.** Voces, música, ambientes y efectos en una sola línea de tiempo, con racks de efectos, MIDI y piano roll.
- **Audiolibros.** Importa un libro, dale una voz a cada personaje y exporta MP3 o M4B con capítulos.
- **Stems.** Separa una pista en voz, batería, bajo y el resto.
- **Agentes.** Claude Code, Cursor y otros clientes MCP pueden crear los sonidos y organizarlos por ti.

Todo lo que creas se queda en tu disco, y la biblioteca guarda el prompt, el modelo y la semilla de cada sonido.

**En la próxima versión** (ya en `main`): describir una voz con palabras, crear loops sin cortes, exportar para Godot, Unity y Unreal, y masterizar una mezcla.

| | |
|---|---|
| <img src="../../site/public/product/app-sfx.webp" alt="La página SFX: un cuadro de prompt junto a una lista de efectos"> | <img src="../../site/public/product/app-music.webp" alt="La página Music: estilo, letra y tempo junto a una lista de pistas"> |
| Efectos de sonido | Música |
| <img src="../../site/public/product/app-audiobook-cast.webp" alt="El editor de audiolibros: capítulos, párrafos con su hablante y el reparto"> | <img src="../../site/public/product/app-voice-design.webp" alt="Una voz descrita con palabras y tres tomas para elegir"> |
| Audiolibros | Describir una voz (próxima versión) |

## Instalar

| Sistema | Descarga |
|---|---|
| **Windows** 10 y 11 | [`Mirli_x.y.z_x64-setup.exe`](https://mirli.app/es/download/) |
| **macOS**, Apple silicon | [`Mirli_x.y.z_aarch64.dmg`](https://mirli.app/es/download/) |
| **macOS**, Intel | [`Mirli_x.y.z_x64.dmg`](https://mirli.app/es/download/) |
| **Linux** x64, glibc 2.35+ | [`.AppImage` o `.deb`](https://github.com/mirli-ai/soundbox/releases/latest) |

Abre SFX, describe un sonido y pulsa Generate. El primer modelo se descarga cuando lo eliges, después de mostrarte su licencia.

La app de macOS está firmada y notarizada. El instalador de Windows aún no está firmado, así que Windows te pide confirmar el primer arranque ([cómo](../../docs/DESKTOP.md#installation)).

Las tarjetas NVIDIA usan CUDA y Apple silicon usa Metal. Las tarjetas AMD e Intel usan la CPU salvo que [actives Vulkan](../../docs/AUDIOCPP-BINARY.md#choose-a-backend). Sin GPU también funciona, pero un clip que tarda segundos puede tardar minutos.

También puedes ejecutarlo [con Docker](../../docs/INSTALL-DOCKER.md) o [desde el código fuente](../../docs/INSTALL.md), o pegar esto en tu agente de programación:

```text
Install Mirli on this machine and confirm it works, following
https://github.com/mirli-ai/soundbox/blob/main/docs/INSTALL-AGENT.md
```

## Úsalo desde un agente

Abre Mirli y conecta Claude Code:

```bash
claude mcp add --transport http mirli http://127.0.0.1:17494/mcp
```

Ahora pide algo: "añade un portazo y el sonido de recoger una moneda a este juego" o "pon voz a estas tres líneas como dos personajes". Los demás clientes, todas las herramientas y las skills están en [la guía de MCP](../../docs/MCP.md).

También hay una [API HTTP](../../docs/API.md), con [rutas compatibles con OpenAI](../../docs/API-OPENAI.md) para voz y transcripción.

## Modelos

Todos los modelos se ejecutan con [audio.cpp](../../docs/AUDIOCPP.md), así que no hay que configurar Python. Estos cuatro están verificados de principio a fin y activados por defecto:

| Modelo | Ideal para | Uso comercial |
|---|---|---|
| Stable Audio 3.0 SFX | Efectos de sonido, ambientes | Ingresos por debajo de 1 M USD |
| Stable Audio 3.0 Small Music | Instrumentales, loops | Ingresos por debajo de 1 M USD |
| ACE-Step 1.5 Turbo | Canciones con letra | Sí (MIT) |
| MiniMax Music 3 | Canciones con letra, unos 10 GB de VRAM | Con condiciones |

El [catálogo](../../docs/AUDIOCPP-CATALOG.md) tiene 63 más. La mayoría figura como no verificada hasta que alguien cuente cómo funciona. Cada modelo tiene su propia licencia, que se muestra antes de descargarlo. Si una licencia no está clara, Mirli trata el modelo como no comercial.

## Documentación

[Primeros pasos](../../docs/GET-STARTED.md) · [Escribir prompts](../../docs/GENERATING.md) · [Estudio](../../docs/STUDIO.md) · [Audiolibros](../../docs/AUDIOBOOKS.md) · [Solución de problemas](../../docs/TROUBLESHOOTING.md) · [Contribuir](../../CONTRIBUTING.md)

## Licencia

Mirli es [MIT](../../LICENSE). Los modelos no lo son ([detalles](../../MODEL-WEIGHTS.md)), y la licencia del modelo que creó un sonido decide qué puedes hacer con él. Clona solo voces que tengas permiso para usar.

Mirli antes se llamaba Soundbox, y el repositorio conserva ese nombre. El nombre y el logotipo de Mirli son [marcas comerciales](../../TRADEMARK.md).

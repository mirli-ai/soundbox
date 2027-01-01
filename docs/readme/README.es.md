<div align="center">

# Mirli

**Alternativa local, gratuita y de código abierto a ElevenLabs y Suno.**

Un generador de efectos de sonido con IA, de música y canciones con IA, de texto
a voz y de clonación de voz que ejecuta modelos de pesos abiertos en tu propio
ordenador. Organízalo todo en una línea de tiempo multipista, envía voz en streaming a
un juego o a un agente de chat, o deja que Claude Code, Cursor o cualquier
agente MCP lo controle. Sin cuenta, sin créditos, funciona sin conexión. Licencia
MIT.

[Descarga](#descarga) · [Funciones](#funciones) · [Para agentes](#para-agentes) · [Modelos](#modelos) · [Documentación](#documentación) · [Sitio web](https://mirli.app/es/) · [Patreon](https://patreon.com/soundboxai)

[English](../../README.md) · **Español** · [Deutsch](README.de.md) · [Português (Brasil)](README.pt-br.md) · [简体中文](README.zh-cn.md) · [Français](README.fr.md) · [العربية](README.ar.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Türkçe](README.tr.md) · [Bahasa Indonesia](README.id.md) · [Tiếng Việt](README.vi.md) · [Polski](README.pl.md)

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-mirli-ai-soundbox-07cf9153/badge.svg)](https://www.tensorblock.co/mcp/servers/github-mirli-ai-soundbox-07cf9153)

[![Última versión](https://img.shields.io/github/v/release/mirli-ai/soundbox?label=release)](https://github.com/mirli-ai/soundbox/releases/latest)
[![Licencia MIT](https://img.shields.io/badge/licence-MIT-2ea44f)](../../LICENSE)
[![Servidor MCP](https://img.shields.io/badge/MCP-27%20tools-6b4fbb)](../../docs/MCP.md)
[![Patreon](https://img.shields.io/badge/Patreon-support-f96854?logo=patreon&logoColor=white)](https://patreon.com/soundboxai)

<img src="../../site/public/product/app-studio.webp" alt="El estudio de Mirli: un guion repartido entre tres voces sobre una línea de tiempo con narración, diálogo, una base musical, ambiente y efectos de sonido en cinco pistas, y la biblioteca al lado" width="880">

</div>

> Mirli antes se llamaba Soundbox, y el repositorio conserva ese nombre. El
> comando es `mirli` y las herramientas MCP son `mirli.*`; el comando antiguo
> `soundbox` y los nombres de herramienta `soundbox.*` siguen funcionando. Las
> variables de entorno son `MIRLI_*`; los nombres antiguos `SOUNDBOX_*` siguen
> funcionando.

## Funciones

**Efectos de sonido y ambientes.** Escribe el material, la acción y el espacio,
y obtén foley, efectos para juegos, sonidos de interfaz y loops de ambiente sin
cortes como archivos WAV.
[Escucha las muestras](https://mirli.app/es/sfx/) · [Guía de prompts](../../docs/GENERATING.md)

**Música y canciones.** Instrumentales y loops a partir de un prompt de estilo, o
canciones completas con voz a partir de una letra. Alarga una pista, versiónala
en otro estilo o repinta una sección. [Escucha pistas](https://mirli.app/es/music/)

**Texto a voz y clonación de voz.** 45 modelos de voz, de Kokoro a Chatterbox,
IndexTTS 2 y Fish Audio S2 Pro. Clona una voz a partir de hasta cinco clips,
grabados o subidos, y guárdala en Voice Lab para reutilizarla donde quieras. La
conversión de voz transforma una grabación en otra voz.

**Voz en streaming.** `POST /api/speak/stream` envía audio mientras la línea
todavía se está generando, como server-sent events o PCM de 16 bits sin
procesar, para diálogos de juegos y agentes de chat en directo. VoxCPM2 entrega
el primer audio en unos 0.2 segundos en una RTX 5080.
[Documentación de streaming](../../docs/STREAMING.md)

**Separación de stems.** Divide cualquier pista en voz, batería, bajo y el resto
con modelos HTDemucs o RoFormer.

**Estudio multipista.** Una línea de tiempo con racks de efectos, MIDI y piano
roll, mezcla y exportación. Pega un guion, asigna voces guardadas a sus líneas y
coloca debajo música, ambientes y efectos.
[Documentación del estudio](../../docs/STUDIO.md)

**Agentes, MCP y API.** Un servidor MCP con 27 herramientas para Claude Code,
Cursor y otros clientes, tres skills para agentes (entre ellas un diseño de
sonido completo para un juego), una API HTTP local y rutas
`/v1/audio/speech` y `/v1/audio/transcriptions` compatibles con OpenAI.

**Tuyo, en tu equipo.** 67 modelos en el catálogo, cuatro verificados y
activados por defecto, cada uno con su licencia visible antes de descargarlo.
Todo vive en un archivo SQLite y una carpeta de WAV en `~/.mirli`. Los perfiles
mantienen una biblioteca separada por juego o por cliente. Si también quieres un
modelo en la nube, usa tu propia clave de ElevenLabs o fal mediante endpoints
personalizados.

<picture>
  <source media="(prefers-color-scheme: light)" srcset="site/public/product/app-dashboard-light.webp">
  <img src="../../site/public/product/app-dashboard.webp" alt="El panel principal de Mirli: una barra lateral de iconos, accesos directos a Studio, Music y SFX, una fila de etiquetas y una lista de sonidos recientes con distintivos de licencia, modelos y duraciones" width="880">
</picture>

<details>
<summary><b>Más capturas</b> · biblioteca, música, efectos de sonido, modelos, detalles, voces</summary>
<br>

| | |
|---|---|
| <img src="../../site/public/product/app-library.webp" alt="Library: pestañas por tipo, un cuadro de búsqueda con filtros, música, efectos de sonido y voz en una sola lista con sus etiquetas, licencia y modelo, y el reproductor inferior con Low Tide"> | <img src="../../site/public/product/app-music.webp" alt="La página Music: el panel Create con modelo, interruptor de letra, estilos y tempo, junto a siete pistas con su licencia, modelo y duración, y el tema principal en el reproductor"> |
| **Library.** Todas las tomas en una lista, con el reproductor abajo. | **Music.** El panel Create junto a las pistas que ha creado. |
| <img src="../../site/public/product/app-sfx.webp" alt="La página SFX: un cuadro de prompt con duración, variaciones, semilla, pasos y CFG, junto a diez efectos de sonido de dos modelos con sus distintivos de licencia y duraciones"> | <img src="../../site/public/product/app-models.webp" alt="La página Models: los paquetes Fast, Balanced, Quality y Max, cada uno con un modelo para efectos de sonido, música y voz y su tamaño"> |
| **Efectos de sonido.** Descríbelo, elige una duración y genera. | **Models.** Cuatro paquetes, o elige los modelos uno a uno. |
| <img src="../../site/public/product/app-details.webp" alt="El panel de detalles acoplado a la derecha de Library: la forma de onda de Rain on tin roof con herramientas de recorte y sus ajustes de generación: modelo, prompt, semilla, pasos y duración"> | <img src="../../site/public/product/app-voice-lab.webp" alt="Voice Lab: cinco voces en tarjetas y en una tabla con el tipo, el modelo y el número de lecturas de cada una"> |
| **Detalles.** La forma de onda, las ediciones y los ajustes exactos que la crearon. | **Voice Lab.** Tus voces, clonadas o integradas, y cuánto ha leído cada una. |
| <img src="../../site/public/product/app-voice-new.webp" alt="Creación de voces: tres tarjetas, clonar a partir de clips, voz integrada de un modelo e importar un archivo de voz"> | <img src="../../site/public/product/app-voice-clone.webp" alt="Clonar una voz: una zona para subir o grabar hasta cinco clips, un temporizador de clip y campos de nombre, modelo y notas"> |
| **Nueva voz.** Clónala, elige una integrada o importa una. | **Clonar.** Hasta cinco clips de un mismo hablante, grabados o subidos. |

</details>

## Descarga

La [página de descarga](https://mirli.app/es/download/) elige el instalador para tu sistema. O descárgalo directamente:

| Plataforma | Instalador |
|---|---|
| **Windows** 10 y 11 (x64) | [`Mirli_x.y.z_x64-setup.exe`](https://mirli.app/es/download/) |
| **macOS**, Apple silicon | [`Mirli_x.y.z_aarch64.dmg`](https://mirli.app/es/download/) |
| **macOS**, Intel | [`Mirli_x.y.z_x64.dmg`](https://mirli.app/es/download/) |
| **Linux** x64 (glibc 2.35+) | [`Mirli_x.y.z_amd64.AppImage` o `.deb`](https://github.com/mirli-ai/soundbox/releases/latest) |

El instalador incluye su propio runtime. Las versiones aún no están firmadas, así
que el primer arranque te pide confirmación ([dónde](../../docs/DESKTOP.md#installation)).
Abre SFX, describe el material, la acción y el espacio, y genera: el primer
modelo se descarga cuando lo eliges, y antes se muestra su licencia.

| Hardware | Qué esperar |
|---|---|
| GPU NVIDIA (Windows, Linux) | CUDA. Con unos pocos GB de VRAM bastan los modelos verificados; MiniMax Music 3 pide unos 10 GB. |
| GPU AMD o Intel | Se ejecuta en la CPU salvo que definas `MIRLI_AUDIOCPP_BACKEND=vulkan` ([cómo](../../docs/AUDIOCPP-BINARY.md#choose-a-backend)). Vulkan todavía no está confirmado con los modelos verificados; se agradecen los informes. |
| Apple silicon | Metal. |
| Sin GPU dedicada | Funciona, aunque despacio. Un clip que tarda segundos en una GPU tarda minutos en la CPU. |

Docker y la ejecución desde el código fuente (incluido Linux arm64) están en [Ejecutar desde el código fuente](#ejecutar-desde-el-código-fuente).

### Instalar con un prompt

Pega esto en Claude Code, Cursor o Codex:

```text
Install Mirli on this machine and confirm it works, following
https://github.com/mirli-ai/soundbox/blob/main/docs/INSTALL-AGENT.md
```

La guía le pide al agente que compruebe primero la GPU y la VRAM, que te muestre
el tamaño y la licencia de cada modelo antes de descargarlo, que nunca acepte
por ti una licencia no comercial y que termine generando un sonido y diciéndote
dónde está el WAV.

## Para agentes

Abre Mirli y luego añádelo a tu cliente.

```bash
claude mcp add --transport http mirli http://127.0.0.1:17494/mcp
```

Cursor y otros clientes MCP aceptan `{ "type": "http", "url": "http://127.0.0.1:17494/mcp" }`.
Después pide, por ejemplo: "añade un portazo y el sonido de recoger una moneda a
este juego", "pon voz a estas tres líneas como dos personajes", "escribe un loop
de 20 segundos para una pantalla de carga". El agente recibe 27 herramientas para
sonidos, voz, historias multipista y el estudio que tengas abierto, y tres skills:
`soundbox-sfx`, `soundbox-sound-pass` y `soundbox-voice-story`. Todas las
herramientas, el puente stdio y las skills están en [docs/MCP.md](../../docs/MCP.md).

<img src="../../site/public/product/app-agents.webp" alt="La página Agents: recuento de llamadas del día, la dirección MCP y el comando de Claude Code para copiar, y tres agentes que se han conectado" width="880">

## Modelos

Todos los modelos se ejecutan con [audio.cpp](../../docs/AUDIOCPP.md), un runtime
nativo, así que no hay que configurar Python. Verificados de principio a fin y
activados por defecto:

| Modelo | Ideal para | Licencia | Uso comercial |
|---|---|---|---|
| **Stable Audio 3.0 SFX** | Efectos de sonido, foley, ambientes | Stability AI Community | ⚠️ Por debajo de $1M de ingresos |
| **Stable Audio 3.0 Small Music** | Música instrumental, loops | Stability AI Community | ⚠️ Por debajo de $1M de ingresos |
| **ACE-Step 1.5 Turbo** | Canciones con letra; alargar, versionar, repintar | MIT | ✅ Sí |
| **MiniMax Music 3** | Canciones con letra, unos 10 GB de VRAM | MiniMax-Music3 Community | ⚠️ Con condiciones |

<details>
<summary><b>63 más en el catálogo</b> · 45 de texto a voz, 6 de música, 2 de efectos, 4 de separación de stems, 5 de conversión de voz, 1 de transcripción</summary>
<br>

| Tipo | Cantidad | Incluye |
|---|---|---|
| Texto a voz | 45 | Chatterbox, Fish Audio S2 Pro, IndexTTS 2, VibeVoice, Higgs Audio v3, Qwen3-TTS, CosyVoice 3, Kokoro y más; varios clonan a partir de un clip de referencia |
| Música | 6 | ACE-Step 1.5 Base y XL, Stable Audio 3.0 Medium, HeartMuLa, MiniMax H3 |
| Efectos de sonido | 2 | MiDashengLM-Gen, ControlFoley |
| Separación de stems | 4 | HTDemucs (4 y 6 stems), BS-RoFormer, Mel-Band RoFormer |
| Conversión de voz | 5 | RVC, Seed-VC (dos modelos), MioCodec, MeanVC2 |
| Transcripción | 1 | Qwen3-ASR |

VibeVoice 1.5B, MiDashengLM-Gen, HTDemucs 6-stem y Chatterbox Turbo también se
han ejecutado de principio a fin; el resto se marca como no verificado hasta que
alguien informe. Los 19 añadidos en octubre de 2026 necesitan audio.cpp 0.9.2 o
posterior (`mirli model install audiocpp` descarga la última versión).

</details>

Cualquier modelo cuya licencia no se haya podido confirmar se trata como no
comercial. Esto es un resumen, no asesoramiento legal: lee cada licencia antes
de publicar lo que haya creado un modelo.

## Comparado con un servicio en la nube

| | En la nube (ElevenLabs, Suno y similares) | Mirli |
|---|---|---|
| Funciona en | Sus GPU | Tu equipo |
| Precio | Suscripción o créditos | Tu electricidad |
| Cuenta | Obligatoria | Ninguna |
| Modelos | Cerrados, ajustados, consistentes | Pesos abiertos; la calidad varía según el modelo |
| Derechos sobre el resultado | Sus condiciones de servicio | La licencia del modelo que lo creó, visible desde el principio |
| Sin conexión | No | Sí, una vez descargados los pesos |
| Agentes | API HTTP | API HTTP y un servidor MCP |
| Código | Cerrado | MIT |

## Ejecutar desde el código fuente

<details>
<summary><b>Node, Docker y la API HTTP</b></summary>
<br>

Necesita Node 22.12 o posterior. Sin Python ni CUDA toolkit.

```bash
git clone https://github.com/mirli-ai/soundbox
cd soundbox
npm install
npm run dev
```

Esto arranca el servidor en el puerto 17494 y la interfaz en <http://localhost:5174>.
`npm run dev:mock` ejecuta la interfaz sin GPU ni servidor (consulta [CONTRIBUTING.md](../../CONTRIBUTING.md)).

**Docker.** El servidor y la interfaz web se ejecutan sin pantalla en un
contenedor, con el runtime de audio.cpp dentro. Usa la CPU por defecto; añade el
override de CUDA para una GPU. Ambos descargan la imagen precompilada de GHCR
(`:latest`, `:cuda`, o una versión como `:v0.4.0` y `:v0.4.0-cuda`).

```bash
docker compose up -d
docker compose -f docker-compose.yml -f docker-compose.cuda.yml up -d
```

Para compilar desde tu copia del repositorio, añade `-f docker-compose.build.yml`
(y `-f docker-compose.build-cuda.yml` para CUDA) y `--build`; consulta
[docs/INSTALL.md](../../docs/INSTALL-DOCKER.md).

No hay autenticación a menos que definas `MIRLI_API_TOKEN`, así que mantén el
puerto en localhost, o define un token y sírvelo por HTTPS, y pon en
`MIRLI_ALLOWED_HOSTS` el nombre con el que accedes. Los detalles están en
[docs/INSTALL.md](../../docs/INSTALL-ACCESS.md#access-token).

**API HTTP.** Todo lo que hace la app está disponible en el puerto 17494:

```bash
curl -X POST http://127.0.0.1:17494/api/generate \
  -H 'Content-Type: application/json' \
  -d '{"model":"audiocpp-stable-audio-3-sfx","prompt":"heavy wooden door slamming in a stone corridor","duration_s":3}'
```

Los trabajos largos devuelven un id con un stream de server-sent events. Todas
las rutas están en [docs/API.md](../../docs/API.md).

Cualquier herramienta que permita configurar una URL base de OpenAI puede usar
Mirli para la voz: apúntala a `http://127.0.0.1:17494/v1` para
`/v1/audio/speech` y `/v1/audio/transcriptions`. Consulta
[Rutas compatibles con OpenAI](../../docs/API-OPENAI.md).

Una aplicación escrita para ElevenLabs puede usar
`http://127.0.0.1:17494/elevenlabs` como URL base. Consulta
[Rutas compatibles con ElevenLabs](../../docs/API-ELEVENLABS.md).

</details>

## Documentación

| Si quieres | Lee |
|---|---|
| Ponerlo en marcha o resolver problemas del primer arranque | [Ejecutar desde el código fuente](../../docs/INSTALL.md) · [Escritorio](../../docs/DESKTOP.md) · [Solución de problemas](../../docs/INSTALL-TROUBLESHOOTING.md) |
| Escribir prompts a los que respondan estos modelos | [Generación](../../docs/GENERATING.md) |
| Organizar, mezclar y exportar | [Studio](../../docs/STUDIO.md) · [Library](../../docs/LIBRARY.md) |
| Controlarlo desde un agente o un script | [MCP](../../docs/MCP.md) · [API HTTP](../../docs/API.md) |
| Añadir o verificar un modelo | [audio.cpp](../../docs/AUDIOCPP.md) · [Contribuir](../../CONTRIBUTING.md) |
| Entender cómo encajan las piezas | [Arquitectura](../../docs/ARCHITECTURE.md) |

## Preguntas frecuentes

**¿Puedo vender lo que creo?** Depende del modelo. Stable Audio es gratuito por
debajo de $1M de ingresos, ACE-Step 1.5 es MIT, y los modelos cuya licencia no
se ha podido confirmar se marcan como no comerciales. Las condiciones de cada
modelo están en su ficha dentro de la app.

**¿Necesito una GPU?** No, pero la generación en CPU es lenta. La tabla de
hardware de arriba explica qué esperar.

**¿Funciona en Mac?** Hay instaladores para Apple silicon e Intel, y audio.cpp
funciona con Metal.

**¿Cómo lo desinstalo?** Borra la app y `~/.mirli`. No hay ninguna cuenta que
cerrar y no se subió nada.

## Historial de estrellas

<a href="https://www.star-history.com/#mirli-ai/soundbox&Date">
 <picture>
   <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=mirli-ai/soundbox&type=Date&theme=dark" />
   <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=mirli-ai/soundbox&type=Date" />
   <img alt="Gráfico del historial de estrellas de mirli-ai/soundbox" src="https://api.star-history.com/svg?repos=mirli-ai/soundbox&type=Date" />
 </picture>
</a>

## Licencia

Mirli es [MIT](../../LICENSE). Los pesos de los modelos no lo son ([detalles](../../MODEL-WEIGHTS.md)): cada uno tiene su
propia licencia, y lo que puedes hacer con el audio generado depende de la
licencia del modelo que lo creó. Clona solo voces que tengas permiso para usar.
Mirli descarga los pesos cuando tú se lo indicas y no los redistribuye. Los
archivos de ejemplo de `site/public/` se generaron con modelos de terceros; su
procedencia está en [ASSETS.md](../../ASSETS.md).

El nombre y el logotipo de Mirli son marcas comerciales y no están cubiertos por
la licencia MIT. [TRADEMARK.md](../../TRADEMARK.md) explica cómo usarlos; en resumen,
habla de Mirli libremente y ponle a un fork su propio nombre.

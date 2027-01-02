import type { Messages } from "../en";

const developers: Messages["developers"] = {
  seo: {
    title: "Mirli para desarrolladores y agentes de IA: servidor MCP, API HTTP e instalación",
    description:
      "Todo lo que un agente de IA necesita para instalar y controlar Mirli, en una página: instalación de escritorio, con Docker y desde el código fuente, configuración MCP para Claude Code, Cursor, VS Code y Codex, todas las herramientas MCP, la API HTTP con curl, variables de entorno y límites de hardware.",
  },
  hero: {
    eyebrow: "Desarrolladores · para agentes de IA",
    title: "Todo lo que un agente necesita para usar Mirli",
    summary:
      "Mirli es una app gratuita y de código abierto (MIT) que genera efectos de sonido, música, voz y voces clonadas en tu propio equipo a partir de modelos de pesos abiertos. La inferencia se ejecuta en local con el motor audio.cpp sobre un backend NVIDIA, Apple o CPU, así que no hay cuenta, ni clave de API, ni pago por generación. Un único proceso de servidor local sirve la interfaz de escritorio y web, una API HTTP y un servidor MCP, todo en 127.0.0.1:17494, y cada resultado es un archivo WAV en disco con una ruta absoluta.",
    identifiers:
      "Algunos identificadores conservan el nombre antiguo y son lo que escribes: las herramientas MCP son <code>soundbox.*</code>, la CLI <code>soundbox</code> y la imagen <code>{image}</code>. Las variables de entorno son <code>MIRLI_*</code>; los nombres antiguos <code>SOUNDBOX_*</code> siguen funcionando, y son los únicos que leen la 0.5.0 y anteriores. Versión {version}.",
    connect: "Conectar el servidor MCP",
    markdown: "Esta página en Markdown",
  },
  facts: [
    { label: "Servidor" },
    { label: "Endpoint MCP", value: "`{url}` (Streamable HTTP)" },
    { label: "Comprobación de estado" },
    {
      label: "Autenticación",
      value:
        "Ninguna por defecto; el servidor escucha solo en loopback. Define `MIRLI_API_TOKEN` para exigir `Authorization: Bearer <token>`.",
    },
    { label: "Salida", value: "Archivos WAV en el disco local, devueltos como rutas absolutas" },
    { label: "Licencia", value: "MIT (la app). Cada modelo tiene su propia licencia." },
    { label: "Imagen de Docker", value: "`{image}:latest` (amd64), `:cuda` para NVIDIA" },
    { label: "Código fuente" },
  ],
  nav: {
    label: "En esta página",
  },
  sections: {
    install: "Instalación",
    connect: "Conectar el servidor MCP",
    tools: "Herramientas MCP ({count})",
    api: "API HTTP",
    env: "Variables de entorno",
    limits: "Hardware y límites",
    docs: "Documentación completa",
  },
  copy: {
    step: "Copiar: {title}",
    config: "Copiar la configuración de {client}",
    configFile: "Copiar el archivo de configuración de {client}",
  },
  install: {
    intro:
      "Hay tres formas. Las tres terminan con el mismo servidor en 127.0.0.1:17494, que es también el servidor MCP.",
    paths: {
      desktop: {
        title: "App de escritorio (Windows, macOS)",
        when: "El equipo propio de una persona con Windows 10/11 x64 o macOS (Apple silicon o Intel).",
        steps: [
          "Descarga el instalador para el equipo desde https://mirli.app/download/ (la última versión de GitHub: un `x64-setup.exe`, un `aarch64.dmg` o un `x64.dmg`) y ejecútalo. La app incluye su propio Node y su propio servidor.",
          "El instalador de Windows todavía no está firmado, así que el primer arranque muestra SmartScreen. Un agente no puede pasar ese aviso; pide a la persona que lo confirme. La app de macOS está firmada y certificada por Apple.",
          "Con la app abierta, el servidor responde en `127.0.0.1:17494`:",
        ],
      },
      docker: {
        title: "Docker (servidor Linux, NAS, GPU alquilada)",
        when: "Una máquina sin pantalla. Servidor e interfaz web en un contenedor, sin app de escritorio. Las imágenes precompiladas son solo amd64.",
        steps: [
          "Imagen para CPU, con el puerto publicado solo en loopback:",
          "GPU NVIDIA (necesita NVIDIA Container Toolkit y un driver compatible con CUDA 12.9, la 575 o posterior en GeForce):",
          "El runtime de audio.cpp ya está en la imagen. Descarga un modelo dentro del contenedor:",
          "Cada versión también tiene su etiqueta (`:vX.Y.Z`, `:vX.Y.Z-cuda`). No hay autenticación a menos que definas `MIRLI_API_TOKEN`, así que nunca publiques `0.0.0.0:17494` sin un token o un proxy con autenticación. Para llegar a `/mcp` con cualquier nombre que no sea localhost, ese nombre tiene que estar en `MIRLI_ALLOWED_HOSTS`.",
        ],
      },
      source: {
        title: "Desde el código fuente (Linux o cualquier sistema)",
        when: "Escritorios Linux, desarrollo o arm64. Necesita Node 22.12+ y git. La CLI no está publicada en npm.",
        steps: [
          "Clona, compila, instala el runtime de audio.cpp para este equipo y arranca el servidor:",
          "`npx mirli` arranca el servidor en el puerto 17494 y sirve la app web en la misma dirección. `npx mirli --help` muestra los subcomandos.",
        ],
      },
    },
    rulesTitle: "Reglas para un agente que instala Mirli",
    rules: [
      "Comprueba primero el hardware. `GET /api/health` informa de `device` (`cuda`, `metal` o `cpu`), `gpu_name`, `vram_total_mb` y `vram_free_mb`.",
      "Di lo que cuesta cada modelo antes de descargarlo: `GET /api/models` da `vram_estimate_mb`, `license.name` y `license.commercial` (`yes`, `conditional` o `no`). Espera a que te digan que sí.",
      "Nunca aceptes la licencia de un modelo en nombre de la persona.",
      "Reutiliza los pesos que ya estén instalados; están en `~/.mirli/models` y los comparten todos los perfiles.",
      "No cambies la configuración de red ni del firewall. El servidor escucha en loopback y no necesita abrir nada.",
    ],
    walkthrough: "La guía completa: <link>docs/INSTALL-AGENT.md</link>.",
  },
  connect: {
    intro:
      "Un endpoint, <code>{url}</code>, por Streamable HTTP, sin clave por defecto. La app o el servidor <code>soundbox</code> tiene que estar en marcha.",
    orIn: "O en {where}:",
    source: "Sintaxis tomada de la <docs>documentación de {client}</docs>.",
    clients: {
      "claude-code": {
        where: "Ejecuta en una terminal",
        note: 'Añade `--scope user` para tenerlo disponible en todos los proyectos. Con un token de acceso, añade `--header "Authorization: Bearer <token>"`.',
      },
      cursor: {
        where: "`~/.cursor/mcp.json` (todos los proyectos) o `.cursor/mcp.json` (un proyecto)",
        install: "Añadir a Cursor",
      },
      vscode: {
        where: "Ejecuta en una terminal",
        file: "`.vscode/mcp.json`",
        install: "Añadir a VS Code",
      },
      codex: {
        where: "Ejecuta en una terminal",
        file: "`~/.codex/config.toml`",
      },
      gemini: {
        where: "Ejecuta en una terminal",
        file: "`~/.gemini/settings.json` (`httpUrl` es Streamable HTTP; `url` significaría SSE)",
      },
      zed: {
        where: "El `settings.json` de Zed",
      },
      stdio: {
        where: "`claude_desktop_config.json`, o la propia configuración MCP del cliente",
        note: "El archivo de configuración de Claude Desktop admite servidores stdio, y sus conectores personalizados se conectan desde la nube de Anthropic, que no puede llegar a 127.0.0.1. El puente stdio redirige al servidor en marcha y no carga ningún modelo. Necesita una copia del código fuente después de `npm run build` y una ruta absoluta, y cubre seis herramientas: `generate`, `enhance_prompt`, `list_models`, `list_sounds`, `get_sound` y `delete_sound`. Usa HTTP para el resto. `MIRLI_URL` y `MIRLI_API_TOKEN` lo apuntan a otro servidor.",
      },
    },
    notes: [
      "El servidor MCP se ejecuta dentro del proceso principal de Mirli. No hay un proceso aparte: si la app o el servidor `soundbox` está en marcha, las herramientas están ahí; si no, la conexión falla.",
      "La URL no lleva barra final.",
      "El nombre del servidor en las configuraciones de arriba (`soundbox`) es la etiqueta del lado del cliente; las herramientas se llaman `soundbox.*` lo llames como lo llames.",
      "La generación va en serie: una GPU, un trabajo cada vez. Las llamadas en paralelo hacen cola. Usa `variations` para varias tomas de una misma idea.",
      "Las llamadas a herramientas se bloquean hasta que el audio está en disco y devuelven rutas de archivo absolutas, así que por MCP no hay ningún id de trabajo que consultar.",
      "Las licencias son por modelo. `mirli.list_models` informa de `commercial_use` como yes, conditional o no; compruébalo antes de generar para un trabajo comercial.",
      "El servidor incluye skills opcionales para agentes: `mirli skills install` las copia en `~/.claude/skills/` (`--target cursor` para `~/.cursor/skills/`).",
    ],
  },
  tools: {
    intro:
      "Se leen del código fuente del servidor al compilar, así que esta lista es lo que registra el servidor. Las descripciones son las que el servidor envía al modelo. <code>?</code> marca un argumento opcional. La guía por grupos está en la <reference>referencia MCP</reference>.",
    noArgs: "Sin argumentos.",
  },
  api: {
    intro:
      "El mismo servidor, sin MCP. Útil desde scripts, motores de juego y cualquier cosa que no sea un cliente MCP.",
    rules: [
      "URL base `http://127.0.0.1:17494`, JSON de entrada y de salida.",
      "La cabecera `Host` tiene que ser `localhost`, `127.0.0.1` o `[::1]` (o un nombre de `MIRLI_ALLOWED_HOSTS`); cualquier otra cosa da `403`. Esto bloquea el DNS rebinding.",
      "`POST`, `PUT`, `PATCH` y `DELETE` bajo `/api/` necesitan `Content-Type: application/json` (o un tipo de audio sin procesar al subir archivos) o una cabecera `X-Soundbox`; si no, reciben `403`.",
      "Con `MIRLI_API_TOKEN` definido, `/api/*`, `/v1/*`, `/mcp`, `/files` y `/artwork` necesitan `Authorization: Bearer <token>`; `GET /api/health` sigue abierto.",
    ],
    examples: [
      {
        title: "¿Está en marcha, y en qué hardware?",
        text: "Versión, `device` (`cuda`, `metal` o `cpu`), nombre de la GPU, VRAM, modelo cargado y longitud de la cola. Sigue abierto aunque haya un token definido.",
      },
      {
        title: "¿Qué modelos hay?",
        text: "Todos los modelos activados con su `status` (`installed`, `loaded`, …), licencia, `max_duration_s` y `vram_estimate_mb`.",
      },
      {
        title: "Descargar un modelo",
        text: "Devuelve `202 { job_id }`. Un POST sin cuerpo JSON necesita la cabecera `X-Soundbox`.",
      },
      {
        title: "Generar y recibir el WAV en una sola llamada",
        text: "`POST /api/render` ejecuta un trabajo, espera y responde `200 audio/wav`. El cuerpo es el de `/api/generate` o `/api/speak`. `400` si la entrada no es válida, `429` cuando la cola está llena.",
      },
      {
        title: "Poner una generación en cola y seguir el trabajo",
        text: "`POST /api/generate` devuelve `202 { job_id }`. Consulta `GET /api/jobs/{id}` (o `GET /api/jobs/{id}/events` para server-sent events) hasta que `status` sea `done`, y luego lee `result.sounds`.",
      },
      {
        title: "Buscar un sonido y su archivo",
        text: "`GET /api/sounds` busca en la biblioteca; cada sonido incluye `path` (absoluta) y `duration_s`.",
      },
      {
        title: "Recibir la voz en streaming mientras se genera",
        text: '`POST /api/speak/stream` envía server-sent events con PCM de 16 bits en base64, o PCM sin procesar con `format: "pcm"`. No es un trabajo: ocupa la GPU, nunca hace cola (`409` si está ocupada) y cerrar la conexión lo cancela.',
      },
    ],
    reference: "Todas las rutas, con cuerpos y respuestas: <link>la referencia de la API HTTP</link>.",
  },
  env: {
    intro: "Se lee de la tabla de <link>la página de variables de entorno</link> al compilar.",
  },
  limits: [
    { label: "GPU NVIDIA", value: "CUDA. Con unos pocos GB de VRAM bastan los modelos verificados; MiniMax Music 3 pide unos 10 GB." },
    { label: "Apple silicon", value: "Metal, con instaladores para Apple silicon e Intel." },
    {
      label: "GPU AMD o Intel",
      value: "Se ejecuta en la CPU salvo que definas `MIRLI_AUDIOCPP_BACKEND=vulkan`. Vulkan todavía no está confirmado con los modelos verificados.",
    },
    { label: "Sin GPU", value: "Funciona, aunque despacio: un clip que tarda segundos en una GPU tarda minutos en la CPU." },
    { label: "Disco", value: "Los pesos de cada modelo ocupan de uno a diez gigabytes, en `~/.mirli/models`." },
    { label: "Duración del clip", value: "`duration_s` de 0.5 a 300, limitado al `max_duration_s` de cada modelo (ver `mirli.list_models`)." },
    { label: "Concurrencia", value: "Un trabajo cada vez por GPU; el resto hace cola. Los streams nunca hacen cola y responden `409` cuando la GPU está ocupada." },
    { label: "Generaciones largas", value: "`/api/render` mantiene la petición abierta. Detrás de un proxy con un tiempo de espera de ~100 s, usa `/api/generate` y sigue el trabajo." },
    { label: "Plataformas", value: "Instaladores de escritorio para Windows 10/11 x64, macOS y Linux x64 (AppImage, .deb). Linux arm64 se ejecuta desde el código fuente o con Docker. Las imágenes de Docker son solo amd64." },
  ],
  docs: {
    items: [
      { label: "Instalar con un agente de programación", blurb: "La guía paso a paso escrita para un agente." },
      { label: "Instalación", blurb: "La CLI, los backends de audio.cpp, los modelos, Docker, los tokens de acceso y todas las variables de entorno." },
      { label: "Referencia MCP", blurb: "Todas las herramientas con sus argumentos, el puente stdio, la telemetría y las skills." },
      { label: "API HTTP", blurb: "Todas las rutas, las reglas de las peticiones y la forma de los trabajos y los modelos." },
      { label: "Voz en streaming", blurb: "Streams de voz por SSE y PCM sin procesar, con ejemplos de cliente." },
      { label: "audio.cpp", blurb: "El motor nativo, sus backends y cómo elegir uno." },
      { label: "Modelos", blurb: "Todos los modelos que ejecuta, con su licencia." },
    ],
    filesTitle: "Archivos legibles por máquinas",
    files: [
      "El mismo contenido, en Markdown sin formato.",
      "Un mapa seleccionado del sitio para modelos de lenguaje (llmstxt.org).",
      "Esta página más la documentación de MCP, la API y la instalación en un solo archivo.",
      "La entrada del servidor en el MCP Registry.",
      "Cómo compilar, probar y modificar el código, para agentes de programación.",
    ],
  },
};

export default developers;

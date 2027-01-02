import type { settingsText } from "../../en/app/settings";
import type { TranslationOf } from "../../messages";

const settings: TranslationOf<typeof settingsText> = {
  groups: {
    sound: {
      title: "Sonido y archivos",
      description: "Cómo oyes el audio aquí y cómo es cada archivo generado.",
    },
    performance: {
      title: "Rendimiento",
      description: "Dónde se genera y cuánto tiempo se ocupa la memoria.",
    },
    models: {
      title: "Modelos y motores",
      description: "De dónde vienen los modelos: audio.cpp, tus propios servidores, Hugging Face.",
    },
    helpers: {
      title: "Asistente de prompts e ilustraciones",
      description: "Modelos auxiliares opcionales. Ambos están desactivados por defecto.",
    },
    home: {
      title: "Home Assistant",
      description: "Voz para Home Assistant y otros clientes Wyoming. Desactivado por defecto.",
    },
    setup: {
      title: "Configuración",
      description:
        "Dónde se crean los sonidos: con modelos de este equipo o solo con modelos que funcionan en otro sitio.",
    },
    storage: {
      title: "Almacenamiento",
      description: "En qué parte del disco están los sonidos, los pesos y el índice.",
    },
    interface: {
      title: "Interfaz",
      description: "Se guarda en este navegador, no en el servidor.",
    },
    privacy: {
      title: "Actualizaciones y telemetría",
      description: "Todo lo que puede salir de este equipo y cómo evitarlo.",
    },
    danger: {
      title: "Restablecer",
      description: "Acciones sin vuelta atrás. Cada una pregunta antes de hacer nada.",
    },
  },

  settings: {
    "setup-simple": {
      label: "Configuración sencilla",
      description:
        "Solo modelos que funcionan en otro sitio: un servidor tuyo o una API alojada. No hay nada que descargar, y los ajustes para ejecutar modelos aquí se ocultan.",
    },
    "setup-include-local": {
      label: "Usar también modelos de este equipo",
      description: "En la configuración sencilla, ofrecer también los modelos ya instalados aquí.",
    },
    "output-device": {
      label: "Dispositivo de reproducción",
      description: "Por dónde suena Mirli. Solo la escucha previa; los archivos generados no cambian.",
    },
    "output-format": {
      label: "Formato de archivo",
      description: "WAV conserva toda la calidad. MP3, OGG y Opus necesitan ffmpeg.",
    },
    normalize: {
      label: "Normalizar la sonoridad",
      description: "Lleva todos los sonidos a una misma sonoridad integrada, en LUFS.",
    },
    "trim-silence": {
      label: "Recortar el silencio",
      description: "Quita el silencio del principio y del final del audio generado.",
    },
    "read-numbers": {
      label: "Lectura de números",
      description:
        "Dice números, fechas, importes y unidades con palabras en inglés. Automático omite los modelos que ya lo hacen.",
    },
    pronunciation: {
      label: "Pronunciación",
      description: "Cómo se dicen los nombres y las palabras, salvo en las llamadas. Las reglas de cada libro van primero.",
    },
    device: {
      label: "Dispositivo de cálculo",
      description: "Dónde se genera (GPU o CPU). Automático elige el más rápido disponible.",
    },
    "auto-unload": {
      label: "Quitar el modelo de memoria automáticamente",
      description: "Libera la VRAM tras estos minutos de inactividad. Con 0, el modelo sigue cargado.",
    },
    "audiocpp-mode": {
      label: "Motor de audio",
      description: "Local usa el runtime que gestiona Mirli; Externo usa tu propio audio.cpp.",
    },
    "models-dir": {
      label: "Carpeta de modelos",
      description:
        "Dónde están los pesos de los modelos. Se puede cambiar en modo Externo, para compartir un mismo conjunto de pesos.",
    },
    wyoming: {
      label: "Servidor Wyoming",
      description: "Texto a voz y voz a texto. Sin contraseña: cualquier cosa que llegue al puerto puede usarlo.",
    },
    "wyoming-lan": {
      label: "Permitir otros dispositivos",
      description: "Cualquier dispositivo de tu red, sin contraseña. Desactivado: solo este equipo.",
    },
    "wyoming-port": {
      label: "Puerto",
      description: "De 1024 a 65535.",
    },
    endpoints: {
      label: "Endpoints personalizados",
      description:
        "Envía la generación a un servidor tuyo o a un proveedor con tu propia clave. Cada uno aparece en los selectores de modelo.",
    },
    "hf-token": {
      label: "Token de Hugging Face",
      description:
        "Necesario para los repositorios con acceso restringido. Solo escritura: una vez guardado no se vuelve a mostrar.",
    },
    "hf-endpoint": {
      label: "Espejo de descarga",
      description: "Para redes que bloquean huggingface.co. Si está vacío, se usa Hugging Face.",
    },
    "llm-mode": {
      label: "Asistente de prompts",
      description: "Un modelo pequeño que convierte prompts escuetos en descriptivos.",
    },
    artwork: {
      label: "Ilustraciones",
      description: "Portadas para la música y avatares para las voces, dibujados por un modelo de imagen local y pequeño.",
    },
    "data-dir": {
      label: "Carpeta de datos",
      description: "La carpeta del perfil abierto. Define la raíz de la instalación con MIRLI_DATA_DIR.",
    },
    "sounds-dir": {
      label: "Carpeta de sonidos",
      description:
        "Dónde se escribe el audio generado. Los sonidos existentes se trasladan, así que no se puede cambiar mientras se genera algo.",
    },
    "weights-dir": {
      label: "Pesos de los modelos",
      description: "Los comparten todos los perfiles, y es lo que más ocupa aquí. Se cambia en Carpeta de modelos.",
    },
    language: {
      label: "Idioma",
      description: "Sigue al de tu sistema hasta que elijas uno.",
    },
    "sidebar-keep": {
      label: "Mantener abierta la barra lateral en Studio",
      description:
        "Desactivado: en Studio, Música y Voice Lab, la navegación se reduce a una barra de iconos para dejar sitio a la línea de tiempo.",
    },
    background: {
      label: "Fondo",
      description:
        "Lo que se mueve detrás de los paneles. Humo entra flotando desde una esquina y el puntero lo aparta; Líquido es un color cálido que puedes remover; Degradado es un baño suave del color de acento desde las esquinas; Píxel es una cuadrícula de luces tenues que muestra el espectro de lo que suena. Ninguno deja el fondo liso.",
    },
    "background-reactive": {
      label: "Fondo reactivo",
      description: "El puntero empuja el fondo y lo que suena lo mueve. Desactivado, flota por su cuenta.",
    },
    "update-check": {
      label: "Buscar actualizaciones",
      description: "Pregunta una vez al día si hay una versión más nueva.",
    },
    "otel-endpoint": {
      label: "Telemetría de MCP",
      description:
        "Exporta las llamadas de los agentes a herramientas como trazas y métricas de OpenTelemetry a tu propio colector.",
    },
    "clear-hf-token": {
      label: "Borrar el token de Hugging Face",
      description:
        "Elimina el token guardado. Las descargas con acceso restringido dejan de funcionar hasta que añadas otro.",
    },
    "rerun-setup": {
      label: "Repetir la configuración inicial",
      description:
        "Vuelve a recorrer la elección de modelos. Solo se abre sola cuando no hay modelos instalados.",
    },
  },

  page: {
    title: "Ajustes",
    subtitle: "Se guardan en local junto a tus sonidos. Los cambios se guardan al momento.",
    loadFailed: "No se pudieron cargar los ajustes",
    saveFailed: "No se pudieron guardar los ajustes",
    groupsNav: "Grupos de ajustes",
    search: "Buscar ajustes",
    jumpToGroup: "Ir a un grupo",
    found: { one: "{count} ajuste en {groups}", many: "{count} de ajustes en {groups}", other: "{count} ajustes en {groups}" },
    groupCount: { one: "{count} grupo", many: "{count} de grupos", other: "{count} grupos" },
    noMatch: "Ningún ajuste coincide con “{query}”",
    noMatchHint: "Prueba con una palabra más corta, como “gpu”, “carpeta” o “token”.",
    saved: "Guardado",
    changed: "Modificado",
    changedTitle: "Distinto del valor por defecto",
    resetSetting: "Restablecer {setting} al valor por defecto",
    reset: "Restablecer",
  },

  modes: {
    off: "Desactivado",
    local: "Local",
    external: "Externo",
  },

  form: {
    baseUrl: "URL base",
    apiKeyOptional: "Clave de API (opcional)",
    replaceKey: "Reemplazar la clave guardada",
    keyNotNeeded: "La mayoría de los servidores locales no la necesitan",
    detected: "<name>{name}</name> ya está en marcha en <url>{url}</url>.",
    useIt: "Usarlo",
  },

  home: {
    address: "Dirección",
  },

  sound: {
    targetLoudness: "Sonoridad objetivo en LUFS",
    numbersAuto: "Automático",
    numbersOn: "Activado",
    numbersOff: "Desactivado",
  },

  output: {
    description:
      "Por dónde suena Mirli. Solo afecta a la escucha previa: los archivos generados no cambian.",
    unsupported:
      "Este navegador no permite elegir un dispositivo de salida, así que la reproducción usa el predeterminado del sistema. Chrome y Edge sí lo permiten.",
    output: "Salida",
    systemDefault: "Predeterminado del sistema",
    unnamed: "Salida sin nombre",
    refresh: "Actualizar la lista de dispositivos",
    labelsHidden:
      "Tu navegador oculta los nombres de los dispositivos hasta que concedas una vez el permiso de audio. <show>Mostrar los nombres</show>. No se graba nada; el micrófono se libera al instante.",
    permissionDenied: "Permiso denegado: los nombres de los dispositivos siguen ocultos",
    playTest: "Reproducir tono de prueba",
    playing: "Reproduciendo…",
    testHint: "Un tono de 1 segundo. Confirma que el sonido sale de verdad por este dispositivo.",
    testPlayed: "Tono de prueba reproducido",
    testPlayedDetail: "Esta salida funciona. Si no oíste nada, revisa el volumen.",
    testSilent: "Esta salida no produce sonido",
    testSilentDetail:
      "La reproducción empezó pero no avanzó: el dispositivo aceptó el audio y se detuvo. Suele ser por unos auriculares apagados o desconectados. Elige otra salida.",
    testFailed: "No se pudo reproducir el tono de prueba",
  },

  performance: {
    auto: "Automático",
    gpuFound: "GPU detectada: {name}",
    noGpu: "No se detectó ninguna GPU: se usa la CPU.",
    runningOn: "Funciona en <device>{device}</device>.",
    runningOnFallback:
      "Funciona en <device>{device}</device>: se pidió {requested}, pero no está disponible, así que se usa la CPU.",
    minutes: "min",
  },

  models: {
    using: {
      managed: {
        plain: "Se usa <b>el runtime gestionado {version}</b>.",
        backend: "Se usa <b>el runtime gestionado {version}</b> con el backend {backend}.",
      },
      env: {
        plain: "Se usa <b>tu propio binario (MIRLI_AUDIOCPP_BIN)</b>.",
        backend: "Se usa <b>tu propio binario (MIRLI_AUDIOCPP_BIN)</b> con el backend {backend}.",
        version: "Se usa <b>tu propio binario (MIRLI_AUDIOCPP_BIN), versión {version}</b>.",
        versionBackend:
          "Se usa <b>tu propio binario (MIRLI_AUDIOCPP_BIN), versión {version}</b> con el backend {backend}.",
      },
      path: {
        plain: "Se usa <b>un audiocpp_cli encontrado en tu PATH</b>.",
        backend: "Se usa <b>un audiocpp_cli encontrado en tu PATH</b> con el backend {backend}.",
        version: "Se usa <b>un audiocpp_cli encontrado en tu PATH, versión {version}</b>.",
        versionBackend:
          "Se usa <b>un audiocpp_cli encontrado en tu PATH, versión {version}</b> con el backend {backend}.",
      },
    },
    overrideMissing:
      "No se encontró el runtime audio.cpp: MIRLI_AUDIOCPP_BIN apunta a <path>{path}</path>, pero ahí no hay ningún archivo. Corrige la ruta o quita la variable para que Mirli instale su propia copia.",
    noRuntime:
      "No se encontró el runtime audio.cpp. Se instala con la primera descarga de un modelo, o puedes instalarlo ahora.",
    versionAvailable: "{version} disponible",
    folderExternal:
      "Apunta a la carpeta de modelos de tu audio.cpp y las dos apps verán las mismas descargas. Si lo dejas vacío, vuelve al valor por defecto.",
    folderManaged:
      "La gestiona Mirli. Cambia el motor de audio a Externo para compartir una carpeta con un audio.cpp que ya uses.",
    tokenSaved: "Hay un token guardado.",
    noToken: "No hay ningún token guardado.",
    replaceToken: "Reemplazar el token guardado",
    saveToken: "Guardar token",
  },

  assistant: {
    modesHint:
      "Local ejecuta un modelo pequeño que gestiona Mirli; Externo apunta a tu propio servidor compatible con OpenAI (Ollama, LM Studio, …).",
    detectedModels: {
      one: "<name>{name}</name> ya está en marcha en <url>{url}</url> con {count} modelo cargado.",
      many: "<name>{name}</name> ya está en marcha en <url>{url}</url> con {count} de modelos cargados.",
      other: "<name>{name}</name> ya está en marcha en <url>{url}</url> con {count} modelos cargados.",
    },
    using: "Se usa {model}.",
    install: "Instala el motor y un modelo desde la <link>página Modelos</link>.",
    modelName: "Nombre del modelo",
    apiKeySaved: "Clave de API (opcional) · <note>hay una clave guardada</note>",
    apiKeyNone: "Clave de API (opcional) · <note>no hay clave guardada</note>",
  },

  artwork: {
    description:
      "Portadas para la música que generas y avatares para las voces guardadas, dibujados en local por un modelo de imagen pequeño. Desactivado por defecto: no se descarga nada hasta que lo actives. Los iconos de instrumento de los stems los dibuja la propia app y no necesitan nada de esto.",
    mode: "Modo",
    modeHint:
      "Local ejecuta un modelo de imagen que instala Mirli; Externo apunta a un servidor que ya tengas en marcha (Automatic1111, la API de ComfyUI o cualquiera compatible con OpenAI).",
    detectedCheckpoints: {
      one: "<name>{name}</name> ya está en marcha en <url>{url}</url> con {count} checkpoint.",
      many: "<name>{name}</name> ya está en marcha en <url>{url}</url> con {count} de checkpoints.",
      other: "<name>{name}</name> ya está en marcha en <url>{url}</url> con {count} checkpoints.",
    },
    engine: "Motor",
    engineOwnBuild: "sd-server (tu propia compilación)",
    engineAbout: "stable-diffusion.cpp: un solo binario nativo, sin Python.",
    installed: "Instalado",
    install: "Instalar",
    installing: "Instalando…",
    model: "Modelo",
    api: "API",
    apiHint:
      "Para las imágenes no hay una API común como la que hay para el chat, así que no se puede detectar a partir de la URL.",
    openaiCompatible: "Compatible con OpenAI",
    checkpoint: "Checkpoint (opcional)",
    checkpointPlaceholder: "Déjalo vacío para usar el que tenga cargado",
    keySaved: "Hay una clave guardada.",
    noKey: "No hay ninguna clave guardada.",
    auto: "Dibujar portadas automáticamente",
    autoHint:
      "Pone en cola una portada después de cada generación de música. Desactivado por defecto: el modelo de imagen necesita la misma VRAM que ocupa el modelo de audio, así que se ejecuta cuando tu audio ha terminado, nunca antes.",
    onDisk: "ya está en tu disco",
    sizeAcross: { one: "{size} en {count} archivo", many: "{size} en {count} de archivos", other: "{size} en {count} archivos" },
    custom: "Personalizado",
    recommended: "Recomendado",
    filesNotFound: "Archivos no encontrados",
    download: "Descargar",
    active: "Activo",
    use: "Usar",
    deleteModel: "Eliminar {name}",
  },

  endpoints: {
    description:
      "Envía la generación a un servidor que ya tengas en marcha (LocalAI, un servidor de voz compatible con OpenAI, una pasarela) o a un proveedor como ElevenLabs o fal con tu propia clave, en lugar de ejecutar el modelo aquí. Cada endpoint aparece en los selectores de modelo junto a tus modelos locales.",
    none: "Aún no hay endpoints.",
    tasks: {
      sfx: "Efectos de sonido",
      music: "Música",
      speech: "Voz",
    },
    offNetwork: "Fuera de la red",
    enable: "Activar {name}",
    disable: "Desactivar {name}",
    edit: "Editar {name}",
    remove: "Eliminar {name}",
    removedDetail: "Los sonidos ya creados con él siguen en la biblioteca.",
    add: "Añadir endpoint",
    addTitle: "Añadir un endpoint",
    about:
      "Mirli envía por POST el cuerpo de abajo a la URL y espera audio, o un JSON con el audio o un enlace a él. WAV se lee directamente; MP3, FLAC y otros formatos necesitan ffmpeg en este equipo.",
    startFrom: "Partir de",
    pickPreset: "Elige un preajuste (opcional)",
    presetGroups: {
      own: "Un servidor tuyo",
      hosted: "Tu cuenta con un proveedor (te cobra él)",
    },
    apiDocs: "Docs de la API",
    billed:
      "Esto usa tu propia cuenta en {host}. Te cobran cada generación, incluida la de Probar. Mirli no se lleva nada y nunca ve la factura. <link>Sus precios</link>",
    name: "Nombre",
    usedFor: "Uso",
    id: "Id",
    idTaken: "Otro endpoint ya tiene este id.",
    idInvalid: "Solo letras minúsculas, dígitos y guiones.",
    idHint:
      "Los sonidos creados con él registran el modelo como endpoint:{id}. No se puede cambiar una vez guardado.",
    url: "URL",
    outside:
      "<host>{host}</host> está fuera de este equipo y de tu red local. Los prompts, letras y clips de voz que uses con este endpoint se envían allí, y lo que ese servicio guarde o cobre depende de él.",
    keySaved: "Hay una clave guardada. Déjalo en blanco para conservarla.",
    keySentAs: "Se envía como {header}: {prefix}…",
    keyHeader: "Cabecera de la clave",
    beforeKey: "Antes de la clave",
    beforeKeyNothing: "Nada",
    bodyTemplate: "Plantilla del cuerpo",
    variables: "Variables: un campo que queda vacío se omite de la petición",
    longestClip: "Clip más largo (segundos)",
    responsePath: "Ruta de la respuesta (solo JSON)",
    responsePathPlaceholder: "En blanco si la respuesta es el audio",
    responsePathTitle:
      "En qué parte de una respuesta JSON está el audio en base64 o un enlace al archivo de audio",
    voices: "Voces",
    voicesHint: "Separadas por comas; la primera es la predeterminada. Se insertan en {{voice}}.",
    showInPickers: "Mostrar en los selectores de modelo",
    test: "Probar",
    testedMono: "Se recibieron {seconds} s de audio a {khz} kHz, mono.",
    testedChannels: {
      one: "Se recibieron {seconds} s de audio a {khz} kHz, {count} canal.",
      many: "Se recibieron {seconds} s de audio a {khz} kHz, {count} de canales.",
      other: "Se recibieron {seconds} s de audio a {khz} kHz, {count} canales.",
    },
  },

  storage: {
    copyDataDir: "Copiar la ruta de la carpeta de datos",
    copyFailed: "No se pudo copiar al portapapeles",
    profilesHint:
      "Cambia de perfil con el botón de la cabecera para usar otra biblioteca en la app. Los modelos y runtimes descargados están en la raíz de la instalación y los comparten todos los perfiles.",
    browse: "Examinar",
    soundsPickerHint:
      "Carpetas del equipo que ejecuta Mirli, que es donde se escribe el audio. Si la que eliges no existe todavía, se crea.",
    changeWeights: "Cambiar en Carpeta de modelos",
  },

  folder: {
    title: "Elegir una carpeta",
    home: "Inicio",
    up: "Subir",
    upLabel: "Ir a la carpeta superior",
    readFailed: "No se pudo leer esa carpeta",
    empty: "Aquí no hay carpetas: elígela tal cual, o escribe un nombre abajo para crear una dentro.",
    folder: "Carpeta",
    notWritable: "Puede que el servidor no tenga permiso para escribir aquí.",
    use: "Usar esta carpeta",
    newIn: "Nueva carpeta en {parent}",
    usePath: "Usar {path}",
    add: "Añadir",
  },

  interface: {
    languageSystem: "Sistema ({language})",
    languagePartial: "Traducción parcial",
    languageFailed: "No se pudo cambiar el idioma",
    backgrounds: {
      smoke: "Humo",
      liquid: "Líquido",
      gradient: "Degradado",
      pixel: "Píxel",
      none: "Ninguno",
    },
  },

  updates: {
    title: "Actualizaciones",
    automatic: "Instalar las actualizaciones automáticamente",
    forcedOff: "Desactivado por MIRLI_UPDATE_CHECK=0 en el entorno de este servidor.",
    onByDefault: "Activado por defecto. Si lo desactivas, Mirli no envía nada.",
    sends:
      "<b>Qué envía.</b> Una petición a <code>{host}</code> con dos valores: la versión que usas ({version}) y tu plataforma, por ejemplo <code>win32-x64</code>. Sin cuenta, sin identificador de instalación, sin cookies y sin nada sobre tus sonidos, prompts o archivos. La respuesta indica la versión más nueva. Mientras está activado, Mirli también consulta cada 15 minutos el número de estrellas del proyecto en GitHub, para el botón de estrella de la barra superior; esa petición no lleva ningún dato y no se cuenta.",
    keeps:
      "<b>Qué guarda el proyecto.</b> Un recuento por día, por versión y plataforma, que nos dice más o menos cuántas copias se usan y de qué versiones. Como en cualquier petición web, el servidor puede ver tu dirección IP; no se guarda. Reiniciar no envía una segunda petición el mismo día.",
    available: "Mirli {latest} está disponible. Tienes {current}.",
    seeChanges: "Ver los cambios",
    latest: "Tienes la versión más reciente ({current}).",
    failed: "La última comprobación no se completó.",
    never: "Aún no se ha comprobado.",
    checked: "Última comprobación: {when}.",
    checkNow: "Comprobar ahora",
    checking: "Comprobando…",
  },

  telemetry: {
    endpoint: "Endpoint del colector OTLP/HTTP",
    about:
      "Las trazas van a <code>/v1/traces</code> y las métricas a <code>/v1/metrics</code> (Jaeger, Tempo, Honeycomb y OTel Collector lo admiten). El registro de llamadas está en la página <link>Agentes</link>.",
    exporting: "Exportando a <code>{endpoint}</code>",
    exportingEnv: "Exportando a <code>{endpoint}</code> (de OTEL_EXPORTER_OTLP_ENDPOINT)",
    off: "No se exporta nada: define un endpoint para activarlo.",
    envWins:
      "OTEL_EXPORTER_OTLP_ENDPOINT está definida en el entorno del servidor y tiene prioridad sobre este campo.",
  },

  danger: {
    tokenCleared: "Se borró el token de Hugging Face",
    tokenClearedDetail:
      "Las descargas de repositorios con acceso restringido fallarán hasta que vuelvas a guardar uno.",
    tokenClearFailed: "No se pudo borrar el token",
    setupWillRun: "La configuración inicial se repetirá",
    setupWillRunDetail: "Solo se abre sola cuando no hay modelos instalados.",
    clearToken: "Borrar token",
    runSetup: "Repetir configuración",
    completed: "Completada: {date}.",
    notCompleted: "Aún sin completar.",
  },
};

export default settings;

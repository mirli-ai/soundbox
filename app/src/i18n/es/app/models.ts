import type { modelsText } from "../../en/app/models";
import type { TranslationOf } from "../../messages";

const models: TranslationOf<typeof modelsText> = {
  kinds: {
    sfx: "SFX",
    music: "Música",
    speech: "Voz",
    "voice-change": "Cambio de voz",
    separation: "Separación",
  },
  kindOther: "Otros",
  remote: "Remoto",
  notInList: "No está en tu lista",

  status: {
    not_installed: "Sin instalar",
    needs_runtime: "Falta el runtime",
    installed: "Instalado",
    downloading: "Descargando",
    loaded: "Cargado",
    incomplete: "Incompleto",
    error: "Error",
  },
  statusOutdated: "Necesita actualizarse",
  browserStatus: {
    notInstalled: "Disponible",
    installed: "En caché",
    downloading: "Cargando",
  },

  page: {
    title: "Modelos",
    introLocal:
      "Los modelos de pesos abiertos que crean tus sonidos. Solo cabe uno en la VRAM a la vez; al cargar otro, se quita el anterior.",
    introRemote:
      "Modelos que funcionan en otro sitio: cada generación se les envía, así que no hay nada que descargar.",
    loadFailed: "No se pudieron cargar los modelos",
    emptyLocal: "El backend no informó de ningún modelo.",
    emptyEndpoints:
      "Aún no hay modelos. Añade un servidor tuyo o una API alojada en <settings>Ajustes → Endpoints</settings>.",
    empty: "Aún no hay modelos disponibles aquí.",
    searchLabel: "Buscar modelos",
    searchPlaceholder: "Buscar nombres, autores y descripciones",
    kindLabel: "Tipo",
    allKinds: "Todos",
    installedFilter: "Instalados · {count}",
    commercialFilter: "Uso comercial",
    commercialFilterTitle: "Solo modelos cuya licencia permite el uso comercial sin condiciones.",
    fitsFilter: "Cabe en mi GPU",
    fitsFilterTitle: "VRAM estimada no superior a los {size} de esta GPU.",
    clear: "Borrar",
    clearLabel: "Borrar todos los filtros",
    noMatches: "Ningún modelo coincide.",
    rowLabel: "{model} de {vendor}, {status}. Mostrar detalles",
    rowLabelNotInList: "{model} de {vendor}, no está en tu lista. Mostrar detalles",
    lastDownloadFailed: "La última descarga falló: {reason}",
  },

  actions: {
    resume: "Reanudar",
    resumeNamed: "Reanudar la carga de {model}",
    repair: "Reparar",
    repairNamed: "Reparar {model}: descargar lo que falta",
    load: "Cargar",
    loadNamed: "Cargar {model}",
    firstUseTitle: "El primer uso transfiere {size} a este navegador",
    download: "Descargar",
    downloadNamed: "Descargar {model}",
    unload: "Liberar",
    unloadNamed: "Liberar {model} de la memoria",
    add: "Añadir",
    addNamed: "Añadir {model} a tus modelos",
    deleteNamed: "Eliminar {model}",
  },

  downloadingWeights: "Descargando pesos",

  browserLoad: {
    load: "Cargar modelo",
    loading: "Cargando: {percent}%",
    resume: "Reanudar la carga",
    retry: "Reintentar",
  },

  picker: {
    model: "Modelo",
    choose: "Elige un modelo",
    loaded: "Cargado",
    cached: "En caché",
    loading: "Cargando",
    partial: "Parcial",
    retry: "Reintentar",
    firstUse: "Primer uso",
    browseAll: "Ver todos los modelos de escritorio",
  },

  packs: {
    title: "Paquetes",
    intro:
      "Un modelo para efectos de sonido, otro para música y otro para voz, elegidos para este equipo. Solo licencias de uso comercial; en la lista de abajo está el resto.",
    hide: "Ocultar paquetes",
    show: "Mostrar paquetes",
    tiers: {
      fast: {
        name: "Rápido",
        blurb: "El modelo más ligero para cada cosa: genera rápido y funciona en GPU pequeñas y en la CPU.",
      },
      balanced: { name: "Equilibrado", blurb: "Lo que la configuración inicial elegiría para este equipo." },
      quality: { name: "Calidad", blurb: "El modelo más pesado para cada cosa que aún cabe en tu GPU." },
      max: {
        name: "Máximo",
        blurb: "El modelo más pesado para cada cosa, quepa o no. Para una tarjeta mayor, o con paciencia.",
      },
    },
    intents: { sfx: "Efectos de sonido", music: "Música", voice: "Voz" },
    allHere: "Todo lo de este paquete ya está en este equipo.",
    overBudget: "Una parte supera lo que cabe en tu GPU.",
    installed: "Instalado",
    install: { one: "Instalar {count} modelo", many: "Instalar {count} de modelos", other: "Instalar {count} modelos" },
  },

  assistant: {
    title: "Asistente de prompts",
    intro:
      "Un modelo local pequeño que convierte prompts escuetos en otros a los que los modelos de sonido responden. Desactivado por defecto: actívalo y elige un modo en Ajustes.",
    engine: "Motor",
    engineMissing: "Ejecuta el modelo: instálalo primero.",
    install: "Instalar",
    recommended: "Recomendado",
    active: "Activo",
    use: "Usar",
  },

  detail: {
    label: "Detalles de {model}",
    close: "Cerrar detalles",
    unverified: "Sin verificar",
    unverifiedTitle:
      "Nadie ha generado todavía un sonido con este modelo en Mirli: los valores por defecto e incluso la licencia pueden estar sin confirmar.",
    catalogNote:
      "Un modelo adicional que funciona con el runtime audio.cpp. Añádelo a tu lista y descárgalo igual que los demás.",
    selfTest: "Autoprueba",
    testing: "Probando…",
    selfTestPassed:
      "Se generaron {rendered} s de audio en {elapsed} s en {device}, incluida la carga si la hubo. No se guardó nada.",
    selfTestFailed: "La autoprueba falló en {device}: {error}",
    selfTestFailedUnknown: "La autoprueba falló en {device}: error desconocido",
    unknownDevice: "dispositivo desconocido",
    selfTestNotStarted: "No se pudo iniciar la autoprueba.",
    downloadFailed: "La descarga falló.",
    downloadingModel: "Descargando {model}",
    downloadingModelAt: "Descargando {model}, {date}",
    incomplete:
      "La descarga no terminó, así que estos pesos no se pueden usar. “Reparar” descarga lo que falta; lo que ya está en el disco se conserva.",
    gated:
      "Este repositorio tiene acceso restringido. Para descargar hacen falta <em>los dos</em> pasos: con un token no basta, y si falta cualquiera de los dos falla con un 403.",
    gatedAccept: "Acepta la licencia en <repo>{repo}</repo> con la misma cuenta de Hugging Face.",
    gatedToken: "Añade un token de acceso de lectura en <settings>Ajustes</settings>.",
    gatedTokenDone: "Token de acceso añadido en <settings>Ajustes</settings>: hecho.",
    needsNewerRuntime: "Necesita audio.cpp {version} o posterior.",
    needsNewerRuntimeUnknown: "Necesita una versión más nueva de audio.cpp.",
    needsRuntime:
      "Los pesos están descargados, pero aún no está instalado el runtime audio.cpp que ejecuta {model}. Es una descarga única que comparten todos los modelos.",
    needsVirtualenv: "{model} necesita su propio virtualenv, así que Mirli no puede instalarlo automáticamente.",
    setupGuide: "Consulta <guide>la guía de configuración</guide>.",
    licence: "Licencia",
    specs: "Especificaciones",
    settings: "Ajustes que admite",
    files: "Archivos",
    vramEstimate: "VRAM estimada",
    maxDuration: "Duración máxima",
    sampleRate: "Frecuencia de muestreo",
    channels: "Canales",
    stereo: "Estéreo",
    mono: "Mono",
    endpointNote: "Edita o quita este endpoint en Ajustes → Endpoints.",
    deleteWeights: "Eliminar pesos",
    removeFromList: "Quitar de la lista",
    nonCommercialTitle: "Este modelo prohíbe el uso comercial",
    nonCommercialBody:
      "{model} se publica con la licencia <license>{license}</license>, que no permite el uso comercial. El audio que generes con él no se debe incluir en un producto, en un proyecto para un cliente ni en nada con lo que se gane dinero.",
    nonCommercialConfirm: "Lo entiendo, descargar de todos modos",
    deleteTitle: "¿Eliminar los pesos guardados?",
    deleteBody: "Los pesos de {model} se eliminarán del disco. Puedes volver a descargarlos más adelante.",
  },

  runtime: {
    label: "Runtime audio.cpp",
    updateLabel: "Actualización del runtime audio.cpp",
    installing: "Instalando el runtime audio.cpp",
    updating: "Actualizando el runtime audio.cpp",
    install: "Instalar runtime",
    update: "Actualizar runtime",
    installFailed: "La instalación falló.",
    downloadsOff: "Este servidor no permite descargas, así que audio.cpp tiene que instalarlo quien lo administra.",
    badOverride:
      "<env>MIRLI_AUDIOCPP_BIN</env> apunta a <path>{path}</path>, pero ahí no hay ningún archivo, así que no se puede ejecutar ningún modelo. Corrige la ruta, o quita la variable y reinicia Mirli para que instale su propia copia.",
    missing: "El runtime audio.cpp aún no está instalado",
    missingBody:
      "Todos los modelos de aquí funcionan con él. Al descargar un modelo se instala primero, o puedes instalarlo ahora: es una descarga única que comparten todos los modelos.",
    available: "audio.cpp {version} disponible",
    modelsNeedNewer: "Algunos modelos necesitan un audio.cpp más nuevo",
    installedVersion: "Instalado: {version}",
    neededBy: "Lo necesitan: {models}",
    neededByMore: "Lo necesitan: {models} y {count} más",
  },

  notReady: {
    notInstalled: "{model} aún no está instalado. Descárgalo desde Modelos antes de generar.",
    runtimeOutdated: "{model} necesita audio.cpp {version} o posterior. Actualiza el runtime desde Modelos.",
    runtimeOutdatedUnknown:
      "{model} necesita una versión más nueva de audio.cpp. Actualiza el runtime desde Modelos.",
    needsPackages: "{model} necesita estos paquetes: {packages}. El comando de instalación está en Modelos.",
    runtimeMissing: "A {model} le falta su runtime. El comando de instalación está en Modelos.",
    downloading: "{model} aún está descargando sus pesos. Podrás generar cuando termine.",
    incomplete:
      "La descarga de {model} no terminó, así que sus pesos no se pueden usar. Repáralo desde Modelos; lo que ya está descargado se conserva.",
    error: "{model} está en estado de error y no puede generar ahora mismo.",
    unknown: "{model} no está listo para generar.",
  },

  blocker: {
    loadingModels: "Cargando la lista de modelos.",
    noModel: "Aún no has elegido un modelo.",
    noModelLink: "Elige uno en Modelos",
    browserNotLoaded: "Carga este modelo para empezar a crear.",
    notInstalled: "{model} no está instalado: hay que descargar sus pesos antes de usarlo.",
    notInstalledLink: "Descárgalo en Modelos",
    runtimeOutdated: "{model} necesita audio.cpp {version} o posterior.",
    runtimeOutdatedUnknown: "{model} necesita una versión más nueva de audio.cpp.",
    runtimeOutdatedLink: "Actualiza el runtime en Modelos",
    needsPackages:
      "{model} está descargado, pero este servidor no tiene un runtime para él (necesita {packages}).",
    runtimeMissing: "{model} está descargado, pero este servidor no tiene un runtime para él.",
    runtimeMissingLink: "Ver el comando de instalación en Modelos",
    browserLoading: "El modelo se está cargando en tu navegador.",
    downloading: "{model} aún se está descargando. Podrás generar cuando termine.",
    downloadingLink: "Ver el progreso en Modelos",
    browserPartial: "Cargado en parte. Abre el selector de modelo para reanudar.",
    incomplete:
      "La descarga de {model} no terminó, así que sus pesos aún no se pueden usar. Lo que ya está descargado se conserva.",
    incompleteLink: "Repáralo en Modelos",
    browserError: "No se pudo cargar este modelo. Abre el selector de modelo para reintentar o elegir otro.",
    error: "{model} está en estado de error y no puede generar ahora mismo.",
    openModels: "Abrir Modelos",
    cannotEdit: {
      extend: "{model} no puede alargar un sonido. Elige un modelo que pueda.",
      cover: "{model} no puede versionar un sonido. Elige un modelo que pueda.",
      repaint: "{model} no puede repintar un sonido. Elige un modelo que pueda.",
    },
    cannotEditLink: "Comparar modelos",
    extendTooShort: "Para alargar hace falta una duración mayor que los {seconds} s del original.",
    loopTooShort: "Un bucle necesita al menos {seconds} s.",
    emptySpeech: "Escribe lo que debe decir la voz.",
    emptySound: "Describe el sonido que quieres crear.",
  },
};

export default models;

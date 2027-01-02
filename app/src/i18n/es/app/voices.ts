import type { voicesText } from "../../en/app/voices";
import type { TranslationOf } from "../../messages";

const voices: TranslationOf<typeof voicesText> = {
  name: "Nombre",
  namePlaceholder: "Narrador",
  model: "Modelo",
  voice: "Voz",
  voiceLab: "Voice Lab",
  notes: "Notas",
  pickModel: "Elige un modelo",
  pickVoice: "Elige una voz",
  browseModels: "Explorar modelos",
  saveVoice: "Guardar voz",
  saving: "Guardando…",
  starting: "Iniciando…",
  converting: "Convirtiendo…",
  uploading: "Subiendo…",
  importing: "Importando…",
  loading: "Cargando…",
  stop: "Detener",
  tryIt: "Probar",
  anyModel: "cualquier modelo",
  reads: { one: "{count} lectura", many: "{count} de lecturas", other: "{count} lecturas" },
  voices: { one: "{count} voz", many: "{count} de voces", other: "{count} voces" },
  detailsFor: "Detalles de {name}",
  couldNotReadAudio: "No se pudo leer ese audio.",

  kinds: {
    clone: "Clonada",
    builtin: "Integrada",
    starter: "De inicio",
    onlyWith: "{id} · solo con {model}",
    cloneInline: "clonada",
    builtinInline: "integrada",
    starterInline: "de inicio",
  },

  attributes: {
    labels: {
      gender: "Género",
      age: "Edad",
      accent: "Acento",
      language: "Idioma",
      use_case: "Uso",
    },
    any: {
      gender: "Cualquier género",
      age: "Cualquier edad",
      accent: "Cualquier acento",
      language: "Cualquier idioma",
      use_case: "Cualquier uso",
    },
    accents: {
      american: "Estadounidense",
      british: "Británico",
      brazilian: "Brasileño",
    },
    values: {
      female: "Femenina",
      male: "Masculina",
      neutral: "Neutra",
      child: "Infantil",
      teen: "Adolescente",
      young_adult: "Adulta joven",
      middle_aged: "Mediana edad",
      senior: "Mayor",
      narration: "Narración",
      conversational: "Conversación",
      characters: "Personajes",
      assistant: "Asistente",
      support: "Atención al cliente",
      broadcast: "Radio y TV",
      education: "Educación",
      meditation: "Meditación",
      advertising: "Publicidad",
    },
    notSet: "Sin definir",
    tags: "Etiquetas",
    addTag: "Añadir una etiqueta",
  },

  picker: {
    filters: "Filtros",
    search: "Buscar voces",
  },

  delivery: {
    groups: {
      delivery: { label: "Interpretación", hint: "Cómo se interpreta la frase." },
      sampling: { label: "Variación", hint: "Cuánto puede apartarse el modelo de su lectura más segura." },
      phrasing: { label: "Fraseo", hint: "Dónde corta y respira." },
      quality: { label: "Calidad", hint: "Más tiempo a cambio de más fidelidad." },
      voice: { label: "Voz", hint: "Casi todo esto ya lo cubre la biblioteca de voces de Mirli." },
      advanced: { label: "Avanzado", hint: "Todo lo demás que admite esta familia." },
    },
    none: "Este modelo no admite ajustes de interpretación. Solo se controla con las palabras, la puntuación y la voz que elijas, y conviene saberlo antes de escribir.",
    fewer: "Menos ajustes",
    everythingElse: "Todo lo demás que admite este modelo",
    nothingSet: "Sin ajustes: se lee con los valores por defecto del modelo.",
    nothingSetFrom: {
      book: "Sin ajustes: se lee con los ajustes del libro.",
      story: "Sin ajustes: se lee con la interpretación de la historia.",
    },
    changed: { one: "{count} ajuste en esta lectura.", many: "{count} de ajustes en esta lectura.", other: "{count} ajustes en esta lectura." },
    resetAll: "Restablecer todo",
    reset: "Restablecer {name}",
    turnsOn: "(activa {name})",
  },

  job: {
    failed: "El trabajo falló.",
    cancelled: "Cancelado.",
  },

  clips: {
    count: { one: "{count} clip", many: "{count} de clips", other: "{count} clips" },
    tidy: "Limpiar el clip",
    tidyHint:
      "Recorta el silencio de ambos extremos y baja un pico saturado. Nunca sube el volumen de un clip ni cambia su timbre: eso es la voz.",
    remove: "Quitar el clip {n}",
    needsOne: "Una voz necesita al menos un clip",
    transcriptOf: "Transcripción del clip {n}",
    transcriptPlaceholder: "Añade las palabras exactas que se dicen en este clip",
    joined: "Lo que oye el modelo, unido:",
    full: "Son {max} clips, el máximo por voz. Quita uno para añadir otro.",
    several:
      "Varios clips del mismo hablante dan un clon mejor que uno solo. Con tres a cinco clips cortos es suficiente.",
    newTranscript: "Transcripción del nuevo clip",
    newTranscriptPlaceholder: "Las palabras exactas que se dicen en el clip que añades",
    fishAudio: "Obligatoria para Fish Audio.",
    addFile: "Añadir un archivo",
    stop: "Detener · {seconds} s",
    record: "Grabar",
    recordAgain: "Grabar de nuevo",
    adding: "Añadiendo…",
    addTake: "Añadir esta toma",
  },

  menu: {
    moreFor: "Más para {name}",
    clips: "Clips",
    history: "Historial",
    historyCount: "Historial ({count})",
    redrawAvatar: "Redibujar avatar",
    drawAvatar: "Dibujar avatar",
    export: "Exportar archivo de voz",
    cloneDeleted: "Su clip de referencia también se elimina. Los sonidos ya leídos con ella se conservan.",
    builtinDeleted: "El modelo conserva la voz integrada.",
  },

  list: {
    kind: "Tipo",
    view: "Vista",
    grid: "Cuadrícula",
    list: "Lista",
    play: "Reproducir el clip de referencia de {name}",
    pause: "Pausar el clip de referencia de {name}",
    tryNamed: "Probar {name}",
    notInstalled: "{name} no está instalado",
    install: "Instalar {name}",
    reads: "Lecturas",
    noNotes: "Sin notas",
  },

  panel: {
    label: "Detalles de la voz",
    close: "Cerrar detalles",
    voiceName: "Nombre de la voz",
    builtinNamed: "Integrada {id}",
    notesPlaceholder: "Añade notas: acento, tono, de dónde salió el clip",
    attributes: "Atributos",
    clips: "Clips",
    reads: "Lecturas",
    latest: "últimas {shown} de {total}",
    noReads: "Aún no se ha leído nada con esta voz. Pruébala arriba o asígnala en un guion.",
    showMore: "Mostrar más",
    readsNote:
      "Lecturas de una sola voz y conversiones. Los diálogos con varios hablantes están en la <library>Biblioteca</library>.",
    modelMissing:
      "{model} no está instalado, así que no se puede probar esta voz. <models>Ir a Modelos</models>",
    noModel: "No hay ningún modelo de texto a voz listo. <models>Ir a Modelos</models>",
    readsThrough: "Lee con {model}",
    closeTest: "Cerrar la lectura de prueba",
    linePlaceholder: "Una frase corta para oír esta voz…",
    read: "Leer",
    readsOn: "Modelo de lectura",
    unpinned: "Sin definir: el primer modelo listo",
    pinnedMissing: "{model} (sin instalar)",
    modelHint:
      "Lee esta voz en todas partes: guiones, historias y audiolibros. Solo aparecen los modelos que clonan a partir de un clip.",
  },

  recorder: {
    insecure: "Para grabar hace falta una página segura. Abre Mirli en localhost (o por https) e inténtalo de nuevo.",
    unsupported: "Este navegador no puede grabar audio.",
    inputGone: "Esa entrada ya no está disponible. Se ha vuelto a la predeterminada.",
    denied: "Se denegó el acceso al micrófono. Permítelo en los ajustes del sitio de tu navegador e inténtalo de nuevo.",
    none: "No se encontró ningún micrófono.",
    inUse: "Otra aplicación está usando el micrófono.",
    failed: "No se pudo empezar a grabar.",
    failedWith: "No se pudo empezar a grabar ({error}).",
    empty: "La toma quedó vacía. Revisa el dispositivo de entrada e inténtalo de nuevo.",
  },

  make: {
    noCloneModels:
      "Ninguno de tus modelos de texto a voz instalados puede leer a partir de un clip de referencia. <models>Explorar modelos</models>.",
    notesPlaceholder: "opcional: acento, tono, de dónde salió",
    consent:
      "Clona tu propia voz o la de alguien que haya dicho que sí. Las licencias de la mayoría de estos modelos no exigen consentimiento, así que obtenerlo es responsabilidad tuya.",
    inputLevel: "Nivel de entrada",
    input: "Entrada",
    systemDefault: "Predeterminado del sistema",
    microphone: "Micrófono {n}",
    builtinTied:
      "Las voces integradas que guardas quedan ligadas a {model} y no se pueden usar con otro modelo ni como destino de una conversión.",
    builtinsTied:
      "Las voces integradas quedan ligadas al modelo que las incluye y no se pueden usar con otro ni como destino de una conversión.",
  },

  add: {
    title: "Añadir una voz",
    about: "Clona una a partir de un clip que subas o grabes, o guarda una voz que ya trae un modelo.",
    titleFromSound: "Crear una voz con este sonido",
    aboutFromSound: "“{name}” pasa a ser el clip de referencia. El sonido se conserva tal cual.",
    modelHint:
      "La voz habla con este modelo en todos los sitios donde se usa, así que no habrá que volver a elegirlo.",
    transcript: "Transcripción de referencia",
    transcriptPlaceholder: "Las palabras exactas que se dicen en este clip de referencia",
    transcriptHint:
      "Obligatoria para generar con Fish Audio. Transcribe este audio con exactitud; es distinto del texto nuevo que quieres que diga la voz.",
    cleanHint:
      "Lo que mejor se clona son unos segundos de voz limpia de un solo hablante. La música y el ruido de la sala acaban en el clon. Puedes añadir más clips del mismo hablante una vez guardada.",
    tabs: {
      upload: "Subir clip",
      record: "Grabar",
      builtin: "Integrada",
    },
    chooseFile: "Elegir un archivo de audio",
    chooseAnother: "Elegir otro archivo",
    startRecording: "Empezar a grabar",
    recordAgain: "Grabar de nuevo",
    discard: "Descartar",
    discardTake: "Descartar esta toma",
    noBuiltins:
      "Ninguno de tus modelos de texto a voz instalados incluye voces con nombre. <models>Explorar modelos</models>, o sube un clip.",
  },

  create: {
    title: "Creación de voces",
    intro: "Todas las voces de aquí se crean en tu equipo. Elige cómo empieza esta.",
    range: "Mín. {min} s · Máx. {max} s",
    noAudio: "No hace falta audio",
    create: "Crear",
    clone: "Clonar",
    cloneAbout: "Copia a un hablante a partir de clips que subas o grabes: hasta cinco de la misma persona.",
    describe: "Describir",
    describeAbout: "Escribe cómo suena, escucha tres tomas y quédate con una.",
    builtin: "Integrada",
    builtinAbout: "Guarda una voz con nombre que ya trae un modelo de texto a voz. Queda ligada a ese modelo.",
    import: "Importar",
    importAbout:
      "Trae un .soundbox-voice.json exportado desde Mirli en otro equipo, o una copia de seguridad.",
    oneFile: "Un archivo de voz",
    chooseFile: "Elegir archivo",
    fromLibrary:
      "¿Ya tienes un sonido en tu Biblioteca? <library>Ábrelo</library> y elige <menu>Crear una voz con esto</menu>: llega a Clonar como primer clip.",
  },

  clone: {
    title: "Clonar una voz",
    intro:
      "Lo que mejor se clona es una voz limpia de un solo hablante. La música y el ruido de la sala acaban en el clon.",
    noSpeech: "No se encontró voz en ese clip.",
    transcribeFailed: "La transcripción falló.",
    noTranscriber:
      "No hay ningún modelo de transcripción instalado. Descarga Qwen3-ASR desde la página Modelos.",
    atMost: "Una voz admite {max} clips como máximo.",
    recording: "Grabación {n}",
    tooShort: "El clip {n} dura menos de {min} s.",
    tooLong: "El clip {n} dura más de {max} s.",
    tooLongTogether: "Todos los clips juntos deben durar menos de {max} s.",
    drop: "Sube archivos de audio o graba",
    full: "{max} de {max} clips: quita uno para añadir otro",
    limits: "Cada clip, {min}–{max} s · hasta {clips} clips",
    uploadFiles: "Subir archivos",
    recordAudio: "Grabar audio",
    enough:
      "Con unos segundos de voz clara basta para empezar. Más clips del mismo hablante dan más información al modelo, hasta {max} segundos en total.",
    loadingSound: "Cargando el sonido de la biblioteca…",
    noClips: "Aún no hay clips.",
    transcribe: "Transcribir",
    transcribeClip: "Transcribir el clip {n}",
    transcribing: "Transcribiendo…",
    transcriptFor: "Transcripción del clip {n}",
    transcriptPlaceholder:
      "Transcripción: las palabras exactas que se dicen (opcional; Fish Audio la necesita)",
  },

  builtin: {
    title: "Guardar una voz integrada",
    none: "Ninguno de tus modelos de texto a voz instalados incluye voces con nombre. <models>Explorar modelos</models>, o <clone>clona una</clone>.",
  },

  design: {
    title: "Describir una voz",
    noModel: "No hay ningún modelo de diseño de voz instalado. <models>Explorar modelos</models>",
    description: "Descripción",
    sampleLine: "Frase de muestra",
    generating: "Generando…",
    generate: { one: "Generar {count} toma", many: "Generar {count} de tomas", other: "Generar {count} tomas" },
    takes: "Tomas",
    take: "Toma {n}",
    speaksWith: "Habla con",
    needsCloner:
      "{model} necesita un modelo de clonación para guardar una voz. <models>Explorar modelos</models>",
  },

  lab: {
    singing: "Voces de canto",
    newVoice: "Nueva voz",
    moreActions: "Más acciones de voz",
    importFile: "Importar un archivo de voz",
    catalogFailed: "No se pudo cargar el catálogo de modelos",
    noModel:
      "No hay ningún modelo de texto a voz instalado, así que aquí se pueden guardar voces pero no probarlas. <models>Ir a Modelos</models>.",
    tabs: {
      all: "Todas",
      clone: "Clonadas",
      builtin: "Integradas",
    },
    searchPlaceholder: "Buscar voces…",
    anyModel: "Cualquier modelo",
    loadFailed: "No se pudieron cargar las voces",
    empty: "Aún no hay voces",
    addFirst: "Añade tu primera voz",
    emptyHint:
      "Hay tres formas de conseguir una: <b>subir</b> unos segundos de audio limpio de un solo hablante para clonarlo; <b>grabar</b> un clip con tu micrófono; o guardar una de las voces <b>integradas</b> que ya trae un modelo de texto a voz.",
    noMatches: "Ninguna voz coincide. <clear>Borrar los filtros</clear>.",
  },

  compare: {
    title: "Comparar voces",
    about:
      "Elige de dos a cuatro voces y una frase: cada una la lee con su propio modelo, una tras otra, y las tomas quedan lado a lado. Oírlas seguidas con las mismas palabras es la forma más rápida de elegir.",
    group: "Voces que se comparan",
    modelMissing: "{model} no está instalado",
    noModel: "No hay ningún modelo de texto a voz listo",
    full: "Cuatro como máximo: quita una para añadir {name}",
    linePlaceholder: "Una frase para todas las voces…",
    pickMore: { one: "Elige {count} más", many: "Elige {count} más", other: "Elige {count} más" },
    read: { one: "Leer con {count} voz", many: "Leer con {count} de voces", other: "Leer con {count} voces" },
    clear: "Borrar",
    couldNotStart: "No se pudo iniciar.",
    stopped: "Se detuvo antes de su turno.",
    queued: "En cola: lee después de {letter}.",
  },

  convert: {
    title: "Convertir una voz",
    about:
      "Conserva la interpretación y cambia el hablante: un sonido de tu Biblioteca se vuelve a cantar con una de tus voces clonadas.",
    source: "Sonido de origen",
    pickSound: "Elige un sonido",
    target: "Voz de destino",
    noClones: "No hay voces clonadas",
    hint: "Solo las voces clonadas pueden ser el destino de una conversión: el modelo necesita el clip de referencia para compararse con él, y una voz integrada no tiene nada equivalente.",
    convert: "Convertir",
  },

  tags: {
    insert: "Insertar una pausa o etiqueta",
    notSupported: "No compatible",
    pause: "Pausa",
    sounds: "Sonidos",
    seconds: "{count} s",
    unsupported: "Este modelo no admite: {tags}",
    names: {
      laugh: "Risa",
      chuckle: "Risita",
      sigh: "Suspiro",
      gasp: "Grito ahogado",
      cough: "Tos",
      groan: "Quejido",
      sniff: "Sorbido",
      "clear throat": "Carraspeo",
      shush: "Chistido",
      whisper: "Susurro",
    },
  },
};

export default voices;

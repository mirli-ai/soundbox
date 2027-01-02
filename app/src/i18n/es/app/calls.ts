import type { callsText } from "../../en/app/calls";
import type { TranslationOf } from "../../messages";

const calls: TranslationOf<typeof callsText> = {
  backToCalls: "Volver a Llamadas",
  newCharacter: "Nuevo personaje",
  callName: "Llamar a {name}",
  number: "N.º {number}",

  home: {
    eyebrow: "llamadas",
    title: "Llamadas",
    intro:
      "Llamadas de voz en tiempo real con personajes, en tu propia GPU. Tú hablas, te responden en voz alta con su propia voz, y puedes interrumpir cuando quieras.",
    unreachable: "No se puede conectar con el servidor de Mirli: {error}",
    voiceTag: "voz",
    characterTag: "personaje",
    talkToMirli: "Hablar con Mirli",
    talkToMirliHint: "Una llamada de voz con la propia Mirli, con subtítulos en vivo.",
    newCharacterHint:
      "Escribe quién es y elige una voz. El retrato es opcional: sube uno o deja que Mirli lo dibuje.",
    characters: "Personajes",
    loading: "Cargando…",
    charactersFailed: "No se pudieron cargar los personajes: {error}",
    voiceCall: "Llamada de voz a {name}",
    edit: "Editar {name}",
    recent: "Llamadas recientes",
    free: "Las llamadas en este equipo son gratis e ilimitadas.",
    freeAndTalked:
      "Las llamadas en este equipo son gratis e ilimitadas. {time} de conversación desde que se inició Mirli.",
    when: "cuándo",
    with: "con",
    length: "duración",
    worker: {
      loading: "proceso de voz …",
      unknown: "proceso de voz: desconocido",
      running: "proceso de voz en marcha",
      ready: "proceso de voz listo",
      down: "proceso de voz detenido",
    },
  },

  setup: {
    unsupported: "Las llamadas necesitan Windows y una GPU NVIDIA.",
    notRunning:
      "El proceso de voz no está en marcha. Necesita Windows, una GPU NVIDIA y una <guide>configuración aparte</guide>.",
    begin: "Configurar llamadas",
    running: "Configurando las llamadas",
    progress: "Configuración de llamadas",
    size: "Descarga de {size}",
    sizeUnknown: "Descarga",
  },

  voicePicker: {
    label: "Voz",
    default: "Voz predeterminada",
    saved: "Voz guardada",
  },

  editor: {
    characterTag: "personaje",
    newCharacterTag: "nuevo personaje",
    loadFailed: "No se pudo cargar este personaje: {error}",
    nameMissing: "Ponle un nombre.",
    promptMissing: "Describe el retrato que hay que dibujar.",
    confirmDelete: "¿Eliminar {name}? También se eliminan su personalidad y su retrato.",
    drawnOnSave: "Se dibuja al guardar",
    portrait: "Retrato",
    portraitOptional: "Retrato <optional>(opcional)</optional>",
    sources: {
      keep: "Mantener",
      none: "Ninguno",
      upload: "Subir",
      draw: "Dibujar",
    },
    pickAnother: "Elegir otro",
    replacePortrait: "Reemplazar retrato",
    uploadPortrait: "Subir un retrato",
    clearUpload: "Quitar la imagen subida",
    portraitPrompt: "Descripción del retrato",
    portraitPromptPlaceholder:
      "Foto de una mujer simpática de unos cuarenta años, pelo gris rizado, delantal verde, mirando a la cámara, luz cálida",
    portraitHint: "Se muestra en su tarjeta y durante la llamada. Sin retrato, la tarjeta muestra su inicial.",
    name: "Nombre",
    namePlaceholder: "Rosa",
    persona: "Personalidad",
    personaPlaceholder: "Déjalo vacío para una personalidad amable por defecto",
    personaHint:
      "Quién es, cómo habla, qué pregunta. Todo lo que dice se lee en voz alta, así que pide frases habladas y sencillas: sin listas, sin emojis y sin nada entre paréntesis.",
    voice: "Voz",
    voiceHint:
      "Las llamadas usan tus voces guardadas. Si no eliges ninguna, se usa una voz guardada con su nombre, si la hay.",
    drawAndSave: "Dibujar y guardar",
    drawAndCreate: "Dibujar y crear",
    create: "Crear personaje",
    saved: "Guardado.",
  },

  makeVoice: {
    open: "Crear una voz de llamada desde una predefinida",
    title: "Crear una voz de llamada",
    intro:
      "Una voz predefinida lee tu guion, y ese clip pasa a ser la voz en las llamadas. También copia la interpretación, así que escríbelo como hablaría {name}.",
    introNoName:
      "Una voz predefinida lee tu guion, y ese clip pasa a ser la voz en las llamadas. También copia la interpretación, así que escríbelo como hablaría el personaje.",
    empty:
      "Aún no hay voces predefinidas. Guarda una en Voces (Nueva voz y después Integrada) y vuelve aquí.",
    preset: "Voz predefinida",
    script: "Guion",
    length:
      "Unos {seconds} s. Las llamadas usan los primeros {max} s, así que apunta a entre 8 y {max}: una o dos frases con sus propias palabras, con una pregunta.",
    saveAs: "Guardar como",
    voiceName: "Voz de {name}",
    voiceNameDefault: "Voz de llamada",
    noSound: "La lectura terminó sin sonido.",
    notFinished: "La lectura no terminó.",
    readAgain: "Leer de nuevo",
    use: "Usar esta voz",
    reading: "Leyendo {percent}%",
    read: "Leer",
  },

  call: {
    header: "llamada n.º {number} · {name}",
    states: {
      off: "todo listo para llamar",
      starting: "conectando",
      idle: "tu turno",
      listening: "escuchando",
      thinking: "pensando",
      speaking: "hablando",
      error: "error",
      closed: "llamada terminada",
    },
    saySomething: "Di algo.",
    onNow: "Ahora {name} está en la llamada.",
    switchFailed: "No se pudo cambiar: {error}",
    switchTitle: "poner a otro personaje en la llamada",
    callSomeone: "Llama a {name}.",
    justTalk: "Solo habla.",
    aboutSomeone:
      "Una llamada de voz con {name}: subtítulos en vivo, y puedes interrumpir cuando quieras.",
    aboutMirli: "Una llamada de voz con Mirli: subtítulos en vivo, y puedes interrumpir cuando quieras.",
    connecting: "Conectando…",
    start: "Iniciar llamada de voz",
    mute: "Silenciar",
    muted: "Silenciado",
    type: "Escribir",
    switch: "Cambiar",
    smallerText: "Texto más pequeño",
    biggerText: "Texto más grande",
    end: "Colgar",
    message: "Mensaje",
    messagePlaceholder: "Escribe en lugar de hablar",
    send: "Enviar",
  },

  ended: {
    label: "Llamada terminada",
    title: "Llamada terminada.",
    summary: "llamada con {name} · {time}",
    replies: { one: "{count} respuesta", many: "{count} de respuestas", other: "{count} respuestas" },
    reasons: {
      dropped: "Se cortó la conexión.",
      lapsed: "Se agotó el tiempo de la llamada.",
      ended: "El servidor terminó la llamada.",
      replaced: "Esta llamada continuó en otra pestaña.",
      error: "La llamada se detuvo por un error.",
    },
    again: "Volver a llamar a {name}",
    back: "Volver al inicio",
  },

  problems: {
    serverUnreachable: "No se puede conectar con el servidor de Mirli.",
    workerUnreachable: "No se pudo conectar con el proceso de voz en vivo.",
    workerRefused: "El proceso de voz en vivo rechazó la llamada.",
    notTold: {
      one: "La llamada terminó aquí, pero no se pudo avisar a Mirli ({error}). La línea se libera sola en {count} segundo, más o menos.",
      many:
        "La llamada terminó aquí, pero no se pudo avisar a Mirli ({error}). La línea se libera sola en unos {count} de segundos.",
      other:
        "La llamada terminó aquí, pero no se pudo avisar a Mirli ({error}). La línea se libera sola en unos {count} segundos.",
    },
    newVoice: "Voz: {name}. La primera respuesta con una voz nueva puede tardar unos segundos.",
    micRefusedTyped:
      "Se denegó el acceso al micrófono, así que esta llamada es por escrito. Permite el micrófono y vuelve a llamar para hablar.",
    noMic: "No se encontró ningún micrófono, así que esta llamada es por escrito.",
    micRefused: "Se denegó el acceso al micrófono. Permítelo en esta página e inténtalo de nuevo.",
  },
};

export default calls;

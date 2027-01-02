import type { audiobookFilesText } from "../../en/app/audiobook-files";
import type { TranslationOf } from "../../messages";

const audiobookFiles: TranslationOf<typeof audiobookFilesText> = {
  export: {
    title: "Exportar audiolibro",
    about: "Masteriza cada capítulo, compruébalo con ACX y escribe MP3, M4B, FLAC o WAV.",
    loadingBook: "Cargando el libro…",
    tabs: {
      export: "Exportar",
      check: "Control ACX",
      credits: "Créditos y muestra",
      history: "Historial",
    },
    formatHints: {
      mp3: "Tasa de bits constante. ACX, Spotify y la mayoría de las tiendas.",
      m4b: "Un archivo con marcas de capítulo y portada. Apple Books y reproductores de audiolibros.",
      flac: "Sin pérdida, 16 bits.",
      wav: "16 bits, 44.1 kHz. No necesita ffmpeg.",
    },
    presets: {
      acx: {
        label: "ACX / Audible",
        hint: "Mono, 44.1 kHz, RMS de unos -20 dB, picos por debajo de -3 dB, tono de sala en ambos extremos.",
      },
      podcast: { label: "Podcast", hint: "-16 LUFS, picos por debajo de -1 dBTP." },
      none: { label: "Ninguno", hint: "La mezcla tal cual." },
    },
    fixes: {
      audio: "Narra primero los párrafos de este capítulo.",
      rms: "Usa el preajuste ACX: fija el RMS en unos -20 dB.",
      loudness: "Usa el preajuste Podcast: fija -16 LUFS.",
      peak: "Usa un preajuste de masterización: su limitador mantiene el pico real por debajo del límite.",
      noise_floor:
        "Usa el preajuste ACX, cuyo expansor atenúa las pausas, o vuelve a generar los párrafos con ruido.",
      digital_silence: "Usa el preajuste ACX: pone un tono de sala suave en las pausas.",
      room_tone_head: "Usa el preajuste ACX y pon el tono de sala al inicio en 0.5–1 s, en Ritmo.",
      room_tone_tail: "Usa el preajuste ACX y pon el tono de sala al final en 1–5 s, en Ritmo.",
      sample_rate: "Usa el preajuste ACX o Podcast: ambos escriben a 44.1 kHz.",
      max_length: "Divide este capítulo en dos: ACX permite 120 minutos por archivo.",
      channels: "Usa el preajuste ACX, que escribe todos los capítulos en mono.",
    },
    ffmpegMissing: "ffmpeg no está instalado",
    ffmpegHint: "MP3, FLAC y M4B necesitan ffmpeg. La exportación a WAV funciona sin él.",
    checkAgain: "Comprobar de nuevo",
    started: "Exportación iniciada",
    startFailed: "No se pudo iniciar la exportación",
    format: "Formato",
    needsFfmpeg: "{format} (necesita ffmpeg)",
    mastering: "Masterización",
    files: "Archivos",
    filePerChapter: "Un archivo por capítulo (zip)",
    fileForBook: "Un archivo para el libro",
    m4bHint: "M4B es siempre un solo archivo, con una marca por capítulo.",
    singleHint: "Capítulos unidos en orden.",
    filesHint: "Con nombres al estilo de ACX: 01_Chapter One.mp3.",
    bitrate: "Tasa de bits",
    bitrateLow: "ACX necesita 192 kbps o más.",
    cover: "Incrustar la portada",
    coverNotInWav: "Incrustar la portada (no en WAV)",
    transcripts: "Subtítulos (SRT, VTT) y JSON de texto sincronizado",
    beds: "Incluir música y efectos",
    bedsNone: "Incluir música y efectos (no hay en estos capítulos)",
    chapters: "Capítulos",
    included: "Incluidos",
    all: "Todos",
    silent: "sin audio",
    chosen: {
      one: "{count} capítulo · {duration} de narración",
      many: "{count} de capítulos · {duration} de narración",
      other: "{count} capítulos · {duration} de narración",
    },
    unvoiced: {
      one: "{count} capítulo elegido aún no tiene audio; la exportación se detendrá ahí.",
      many: "{count} de capítulos elegidos aún no tienen audio; la exportación se detendrá ahí.",
      other: "{count} capítulos elegidos aún no tienen audio; la exportación se detendrá ahí.",
    },
    exportFormat: "Exportar {format}",

    checkFailed: "No se pudo comprobar",
    checkWith: "Comprobar tras masterizar con",
    runCheck: "Comprobar",
    passed: {
      one: "Aptos: {passed} de {count} capítulo",
      many: "Aptos: {passed} de {count} de capítulos",
      other: "Aptos: {passed} de {count} capítulos",
    },
    acxRules:
      "ACX: RMS de −23 a −18 dB, pico de −3 dB como máximo, ruido de fondo de −60 dB como máximo, tono de sala de 0.5–1 s al inicio y de 1–5 s al final, 44.1 kHz, hasta 120 minutos por archivo, todo en mono o todo en estéreo.",
    columns: {
      chapter: "Capítulo",
      peak: "Pico",
      floor: "Ruido",
      head: "Inicio",
      tail: "Final",
      length: "Duración",
      result: "Resultado",
    },
    noAudio: "sin audio",
    pass: "Apto",
    toFix: { one: "{count} por corregir", many: "{count} por corregir", other: "{count} por corregir" },

    sampleStarted: "Muestra iniciada",
    creditsAdded: "Créditos añadidos",
    creditsAddedHint: "Nárralos como cualquier capítulo y después exporta.",
    creditsFailed: "No se pudo crear",
    creditsTitle: "Créditos iniciales y finales",
    creditsAbout:
      "ACX quiere el título, el subtítulo, el autor y el narrador en un primer archivo propio, y “The End” en uno último. Se añaden como capítulos que narras como cualquier otro. El narrador figura como voz digital.",
    creditsAboutNamed:
      "ACX quiere el título, el subtítulo, el autor y el narrador en un primer archivo propio, y “The End” en uno último. Se añaden como capítulos que narras como cualquier otro. El narrador figura como voz digital (“{name}, a digital voice”).",
    rewriteCredits: "Reescribir créditos",
    addCredits: "Añadir créditos iniciales y finales",
    creditsIn: {
      both: "Los créditos iniciales y finales están en el libro.",
      opening: "Los créditos iniciales están en el libro.",
      closing: "Los créditos finales están en el libro.",
    },
    sampleTitle: "Muestra comercial",
    sampleAbout:
      "Un fragmento de 1–5 minutos para las páginas de las tiendas: empieza con la narración, termina en un párrafo y deja fuera los créditos y la música. Masterizado para ACX.",
    voiceFirst: "Narra primero un capítulo.",
    from: "De",
    length: "Duración",
    upTo: "hasta {duration}",
    makeSample: "Crear muestra",

    deleteFailed: "No se pudo eliminar",
    loading: "Cargando…",
    nothingYet: "Aún no se ha exportado nada.",
    oneFile: "un archivo",
    perChapter: "por capítulo",
    queued: "En cola",
    failed: "Falló.",
    outsideAcx: {
      one: "{count} capítulo no cumple con ACX",
      many: "{count} de capítulos no cumplen con ACX",
      other: "{count} capítulos no cumplen con ACX",
    },
    passesAcx: "Supera el control ACX",
    download: "Descargar",
    downloadsOff: "Las descargas están desactivadas en la vista previa.",
    deleteExport: "Eliminar exportación",
  },

  import: {
    title: "Importar un manuscrito",
    about:
      "EPUB, PDF, Word, OpenDocument, RTF, FB2, texto, Markdown, HTML, una página web o un clásico de dominio público. Los capítulos, las páginas preliminares y la portada se detectan para que los revises.",
    stepsLabel: "Pasos",
    steps: {
      source: "Texto",
      sections: "Secciones",
      details: "Detalles",
      voice: "Voz",
    },
    createBook: "Crear libro",

    busy: {
      creating: "Creando el libro…",
      readingFile: "Leyendo {name}…",
      readingText: "Leyendo el texto…",
      openingClassic: "Abriendo el clásico…",
      fetchingPage: "Obteniendo la página…",
      removingCover: "Quitando la portada…",
      uploadingCover: "Subiendo la portada…",
    },

    source: {
      file: "Archivo",
      paste: "Pegar texto",
      webPage: "Página web",
      classics: "Clásicos",
      drop: "Suelta aquí un manuscrito o elige un archivo",
      dropHint: "EPUB, PDF, DOCX, ODT, RTF, FB2, TXT, Markdown o HTML, hasta 256 MB",
      title: "Título",
      untitledBook: "Libro sin título",
      text: "Texto",
      textExample: "Capítulo 1\n\nEn un lugar de la Mancha, de cuyo nombre no quiero acordarme…",
      textHint:
        "Las líneas en blanco separan los párrafos. Líneas como “Capítulo 1”, “Prólogo” o “# Primera parte” empiezan una sección nueva.",
      continue: "Continuar",
      address: "Dirección",
      addressHint:
        "Se conserva el texto principal de la página; los menús, las barras laterales y los pies de página se omiten. También sirve un enlace a un archivo EPUB, PDF o Word.",
      fetch: "Obtener",
    },

    sections: {
      found: {
        one: "{count} sección encontrada, incluidas: {included}. La detección no es perfecta: revisa lo que se lee en voz alta, renombra las secciones y combínalas o divídelas donde el texto esté junto.",
        many:
          "{count} de secciones encontradas, incluidas: {included}. La detección no es perfecta: revisa lo que se lee en voz alta, renombra las secciones y combínalas o divídelas donde el texto esté junto.",
        other:
          "{count} secciones encontradas, incluidas: {included}. La detección no es perfecta: revisa lo que se lee en voz alta, renombra las secciones y combínalas o divídelas donde el texto esté junto.",
      },
      list: "Secciones",
      include: "Incluir {title}",
      title: "Título de la sección",
      kind: "Tipo de sección",
      moveUp: "Subir",
      moveDown: "Bajar",
      mergeNext: "Combinar con la siguiente",
      untitled: "Sin título",
      notRead: "No se lee",
      sceneBreakHint: "Aquí se añade una pausa, según el ritmo de cambio de escena del libro",
      sceneBreak: "Cambio de escena",
      splitHere: "Dividir aquí",
      none: "No hay secciones.",
    },

    details: {
      fields: {
        title: "Título",
        subtitle: "Subtítulo",
        author: "Autor",
        language: "Idioma",
        publisher: "Editorial",
        publication_date: "Publicación",
        isbn: "ISBN",
        description: "Descripción",
      },
      cover: "Portada",
      noCover: "Sin portada",
      replaceCover: "Reemplazar portada",
      addCover: "Añadir portada",
      removeCover: "Quitar portada",
      coverHint: "Se guarda con el libro salvo que la reemplaces o la quites.",
    },

    voice: {
      cast: "Reparto",
      single: "Un solo narrador",
      singleHint: "Una voz lee todo el libro.",
      multi: "Varias voces",
      multiHint:
        "Un narrador y una voz para cada personaje. Los personajes se detectan en el editor.",
      model: "Modelo",
      voicesOwnModel: "El modelo propio de cada voz",
      narratorVoice: "Voz del narrador",
      chooseLater: "Elegir más tarde",
      noModel:
        "Aún no hay ningún modelo de voz instalado. El libro se crea igualmente; instala uno desde Modelos antes de narrarlo.",
      summary:
        "Secciones: <b>{sections}</b>. Párrafos: <b>{paragraphs}</b>. Caracteres que se leen: <b>{characters}</b>. Aproximadamente {duration} de audio.",
      durations: {
        hours: "{hours} h {minutes} min",
        minutes: "{minutes} min",
      },
      nothingYet: "Aún no hay nada narrado. Cada capítulo se abre en el editor, listo para generar.",
    },

    classics: {
      forms: {
        all: "Todos",
        story: "Cuentos",
        children: "Infantil",
        novella: "Novelas cortas",
        poem: "Poemas",
      },
      form: {
        story: "Cuento",
        children: "Infantil",
        novella: "Novela corta",
        poem: "Poema",
      },
      aboutMinutes: "aprox. {minutes} min",
      aboutHours: "aprox. {hours} h {minutes} min",
      chapters: { one: "{count} capítulo", many: "{count} de capítulos", other: "{count} capítulos" },
      loadFailed: "No se pudo cargar la biblioteca: {error}",
      about:
        "Cuentos, poemas y novelas cortas de dominio público, listos para narrar. Elige uno para revisar sus secciones y después asígnale voces como a cualquier libro.",
      search: "Buscar en los clásicos",
      searchPlaceholder: "Título, autor, género…",
      noMatches: "Nada en la biblioteca coincide.",
      list: "Clásicos",
      by: "{author} · {year}",
      byTranslated: "{author}, traducción de {translator} · {year}",
      sources:
        "Textos de <standard>Standard Ebooks</standard> (edición publicada con CC0) y <gutenberg>Project Gutenberg</gutenberg>.",
    },
  },
};

export default audiobookFiles;

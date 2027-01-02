import type { toursText } from "../../en/app/tours";
import type { TranslationOf } from "../../messages";

const tours: TranslationOf<typeof toursText> = {
  whatsNew: "Novedades",
  whatsNewCount: "Novedades · {count}",
  walkthroughs: "Recorridos",
  isNew: "Nuevo",
  steps: { one: "{count} paso", many: "{count} de pasos", other: "{count} pasos" },
  take: "Hacer el recorrido",
  replay: "Repetir",
  dialogTitle: "Novedades de Mirli {version}",
  dialogHint:
    "Recorridos breves por lo que ha cambiado. Puedes hacerlos más tarde desde Novedades, en la barra lateral.",
  changelog: "Lista completa de cambios",
  offer: "Nuevo: {title}",
  offerHint: {
    one: "{count} paso breve. También lo encontrarás más tarde en Novedades.",
    many: "{count} de pasos breves. También los encontrarás más tarde en Novedades.",
    other: "{count} pasos breves. También los encontrarás más tarde en Novedades.",
  },
  progress: "{{current}} de {{total}}",

  trash: {
    title: "Deshacer y la papelera",
    summary: "Eliminar no pregunta nada: pulsa Deshacer en el aviso o recupéralo de la papelera.",
    needs: "Abre la Papelera para hacer este recorrido.",
    steps: {
      undo: {
        title: "Deshacer en lugar de “¿Seguro?”",
        body: "Elimina un sonido, un proyecto, una voz, un libro o una pista y desaparece al momento, con Deshacer en el aviso durante ocho segundos. También funciona Ctrl+Z.",
      },
      header: {
        title: "Papelera",
        body: "Los sonidos, sesiones y audiolibros que eliminas se quedan aquí 30 días y después se eliminan para siempre.",
      },
      list: { title: "Lo que eliminaste", body: "Con el tiempo que le queda a cada cosa." },
      actions: {
        title: "Restaurar o eliminar para siempre",
        body: "Restaurar lo devuelve a su sitio. Eliminar para siempre es el único paso que no se puede deshacer.",
      },
    },
  },

  qualityCheck: {
    title: "Cada generación se revisa",
    summary:
      "Se detecta lo que sale en silencio, saturado, ininteligible o demasiado alto, y la voz se compara con su guion.",
    needs: "Abre la Biblioteca para hacer este recorrido.",
    steps: {
      checked: {
        title: "Se revisa al crearse",
        body: "Al guardar cada generación se comprueba si hay silencio, saturación o un nivel excesivo. Un sonido en silencio o saturado se genera una vez más con otra semilla.",
      },
      badge: {
        title: "Una luz roja",
        body: "Marca un sonido que volvió a fallar: En silencio, Saturado, Ininteligible o Demasiado alto. Pasa el puntero por encima para ver qué se encontró. Reparar arregla uno saturado.",
      },
      quiet: {
        title: "Los avisos no molestan",
        body: "Un nivel alto suele ser justo lo que se le pidió al sonido, así que no lleva etiqueta. Los chasquidos sí, con Reparar al lado.",
      },
      speech: {
        title: "La voz frente a su guion",
        body: "Con un modelo de transcripción (Qwen3-ASR) instalado, cada frase leída se compara con lo que escribiste. Una frase ininteligible recibe una segunda toma.",
      },
    },
  },

  studioVideo: {
    title: "Ponle sonido a un video",
    summary: "Añade sonido a un video en Studio y expórtalo.",
    needs: "Crea una historia en Studio para hacer este recorrido.",
    steps: {
      add: {
        title: "Suelta un video aquí",
        body: "Sus fotogramas aparecen encima de las pistas, y su propio sonido recibe una pista. Hasta 15 minutos y 2 GB.",
      },
      marker: {
        title: "Marca un momento",
        body: "Shift+M pone un marcador en el cabezal, y los clips se ajustan a él. Buscar cortes, en el panel Video, marca cada plano nuevo.",
      },
      export: {
        title: "Expórtalo",
        body: "Guarda el video entero con su nuevo sonido, o solo la zona que marcaste.",
      },
    },
  },

  describeVoice: {
    title: "Describe una voz",
    summary: "Crea una voz con unas pocas palabras, sin grabar nada.",
    needs: "Descarga un modelo de diseño de voz, como VoxCPM2, para hacer este recorrido.",
    steps: {
      description: {
        title: "Di quién es",
        body: "Edad, tono, ritmo y acento. Cuanto más preciso seas, más se acerca.",
      },
      line: {
        title: "Dale una frase",
        body: "Las tres tomas la leen, para que puedas compararlas.",
      },
      generate: {
        title: "Quédate con la mejor",
        body: "Escucha las tomas, elige una y ponle nombre. Después funciona como cualquier otra voz.",
      },
    },
  },

  manySounds: {
    title: "Muchos sonidos a la vez",
    summary: "Cambios por lotes y conjuntos de variaciones para juegos.",
    needs: "Crea antes un sonido o dos y abre la Biblioteca para hacer este recorrido.",
    steps: {
      select: {
        title: "Marca los que necesites",
        body: "Después expórtalos, cámbialos juntos o ponlos en un conjunto.",
      },
      batch: {
        title: "Lote",
        body: "Repara, recorta, nivela, convierte o separa hasta 500 sonidos, o una carpeta de archivos. Tus originales no cambian.",
      },
      sets: {
        title: "Conjuntos",
        body: "Un conjunto de variaciones reproduce una pisada distinta cada vez. Expórtalo para Godot, Unity o Unreal.",
      },
    },
  },

  audiobookEditor: {
    title: "El editor de audiolibros",
    summary: "Capítulos, voces para cada personaje, renderizado y exportación.",
    needs: "Empieza o importa un libro, y el recorrido comienza al abrirse.",
    steps: {
      chapters: {
        title: "Capítulos",
        body: "Tu libro, capítulo a capítulo. Arrastra para reordenar y marca las páginas preliminares o finales para que sigan en el libro sin leerse.",
      },
      paragraphs: {
        title: "Párrafos",
        body: "Cada párrafo se narra por separado. Haz clic en el nombre de un párrafo para cambiar quién lo lee y doble clic en el texto para editarlo.",
      },
      voices: {
        title: "Narrador y reparto",
        body: "Elige aquí el narrador, y decide entre una voz para todo el libro o una para cada personaje.",
      },
      cast: {
        title: "Una voz para cada personaje",
        body: "Detecta quién habla en el texto y dale una voz a cada uno. Escribe en una lista de voces para buscar por nombre o modelo.",
      },
      pronounce: {
        title: "Nombres bien dichos",
        body: "Añade un nombre o una palabra inventada y cómo se dice. La regla se aplica en todo el libro.",
      },
      render: {
        title: "Renderizar",
        body: "Narra todo el libro o un capítulo. Ves cuánto tardará antes de empezar y puedes pausarlo.",
      },
      timeline: {
        title: "Línea de tiempo",
        body: "El audio del capítulo, clip a clip. La música, el ambiente y los efectos que añades van en sus propias pistas, bajo la narración.",
      },
      export: {
        title: "Exportar",
        body: "Comprueba los capítulos con los valores de audio que publica ACX y exporta MP3, M4B con marcas de capítulo, FLAC o WAV.",
      },
    },
  },

  audiobookImport: {
    title: "Empieza un libro",
    summary: "Importa un manuscrito o parte de uno de los clásicos incluidos.",
    needs: "Abre Audiolibros para hacer este recorrido.",
    steps: {
      import: {
        title: "Importar un manuscrito",
        body: "EPUB, PDF, Word, OpenDocument, RTF, FB2, texto, Markdown, una página web o texto pegado. Los capítulos, el título, el autor y la portada se leen del archivo.",
      },
      overview: {
        title: "Revisa antes de abrir",
        body: "Renombra, combina, divide o reordena las secciones, y deja fuera las páginas de derechos y los índices. Después elige un narrador y un modelo.",
      },
      classics: {
        title: "Clásicos",
        body: "Mirli incluye 42 cuentos, cuentos de hadas, novelas cortas y poemas de dominio público. Elige uno y se abre en la misma revisión, con los poemas verso a verso.",
      },
      filters: {
        title: "Tu estantería",
        body: "Filtra por estado, tipo, género, duración e idioma, y ordena por lo último que editaste.",
      },
    },
  },

  audiobookBeds: {
    title: "Música y efectos bajo un capítulo",
    summary:
      "Fondos sonoros que se repiten, se funden y se atenúan bajo la narración, y un paisaje sonoro sugerido.",
    needs: "Empieza o importa un libro, y el recorrido comienza al abrirse.",
    steps: {
      beds: {
        title: "Fondos",
        body: "Música, ambiente o un efecto bajo el capítulo que tienes abierto. Haz clic en el nombre de un capítulo, no en un párrafo, para ver sus fondos.",
      },
      bedsAdd: {
        title: "Añadir un fondo",
        body: "Desde tu biblioteca o con un prompt. Un fondo se repite hasta cubrir el capítulo, se funde y se atenúa bajo la narración.",
      },
      soundscape: {
        title: "Sugerir paisaje sonoro",
        body: "Lee el capítulo y propone un fondo para cada escena y un efecto donde el texto nombra un sonido. Acepta, edita o rechaza cada uno.",
      },
      timeline: {
        title: "Sus propias pistas",
        body: "Cada fondo es una pista bajo la narración en la línea de tiempo del capítulo.",
      },
      export: {
        title: "Muestras comerciales",
        body: "Las muestras de ACX no deben contener música. El diálogo de exportación avisa donde un fondo puede no ser adecuado y permite dejar los fondos fuera.",
      },
    },
  },

  audiobookAssistant: {
    title: "El asistente en el editor de audiolibros",
    summary: "Pregunta sobre el libro o di qué cambiar. No se ejecuta nada hasta que lo aceptes.",
    needs: "Activa el asistente de prompts en Ajustes y abre un libro.",
    steps: {
      sideAssistant: {
        title: "Asistente",
        body: "Junto al inspector, mientras el asistente de prompts está activado.",
      },
      input: {
        title: "Pregunta o di qué cambiar",
        body: "Dale una voz a un personaje, añade una pronunciación, narra un capítulo, expórtalo. Usa las mismas herramientas que recibe un agente por MCP.",
      },
      overview: {
        title: "Aceptar, rechazar, retocar",
        body: "Cada paso aparece como una fila. Las consultas se ejecutan al momento; todo lo demás espera a Aceptar. Los pasos que generan audio llevan una marca, y eliminar va en rojo.",
      },
      undo: {
        title: "Deshacer",
        body: "Deshacer revierte lo que puede e indica lo que no.",
      },
    },
  },

  audiobookExport: {
    title: "Exportación y control ACX",
    summary: "MP3, M4B, FLAC o WAV, masterizados con los valores de ACX y comprobados capítulo a capítulo.",
    needs: "Empieza o importa un libro, y el recorrido comienza al abrirse.",
    steps: {
      export: {
        title: "Exportar",
        body: "MP3 con tasa de bits constante, M4B con marcas de capítulo y portada, FLAC o WAV. Un solo archivo, o uno por capítulo con nombres de ACX.",
      },
      acxPreset: {
        title: "El preajuste ACX",
        body: "Masteriza cada capítulo en mono a 44.1 kHz con un RMS de unos -20 dB, picos por debajo de -3 dB y tono de sala en ambos extremos. Los capítulos de más de 120 minutos se dividen.",
      },
      acxCheck: {
        title: "Control ACX",
        body: "Apto o no para cada capítulo: RMS, pico, ruido de fondo y tono de sala, con lo que hay que cambiar cuando uno falla.",
      },
      extras: {
        title: "Créditos, muestra y subtítulos",
        body: "Añade créditos iniciales y finales, extrae una muestra comercial y escribe subtítulos SRT o VTT y texto sincronizado. MP3, M4B y FLAC necesitan ffmpeg.",
      },
    },
  },

  calls: {
    title: "Llama a Santa Claus",
    summary: "Llamadas de voz en vivo con personajes. Están en Herramientas.",
    needs: "Abre Llamadas desde Herramientas para hacer este recorrido.",
    steps: {
      status: {
        title: "Se configura una vez",
        body: "Las llamadas necesitan Windows y una GPU NVIDIA. La primera vez, pulsa Configurar llamadas para descargar los modelos.",
      },
      characters: {
        title: "Elige a quién llamar",
        body: "Santa Claus viene incluido. Pulsa el teléfono de una tarjeta para llamar y usa auriculares para que el personaje no se oiga a sí mismo.",
      },
      new: {
        title: "Crea el tuyo",
        body: "Escribe quién es y elige una de tus voces.",
      },
    },
  },

  listenShelf: {
    title: "Escuchar",
    summary: "Tus audiolibros en una estantería, con búsqueda y filtros.",
    needs: "Abre Escuchar para hacer este recorrido.",
    steps: {
      tabs: {
        title: "Crear, Escuchar, Explorar",
        body: "Crear es el editor. Escuchar reproduce lo que has narrado, y Explorar encuentra qué escuchar después.",
      },
      filters: {
        title: "Filtros",
        body: "Género, etiqueta, idioma y duración.",
      },
      shelves: {
        title: "Estantes",
        body: "Seguir escuchando, terminados recientemente, todos los libros y una fila por cada género y serie. Abre un libro para ver su página.",
      },
      mini: {
        title: "Minirreproductor",
        body: "Sigue visible mientras navegas. Retrocede 15 segundos o avanza 30, pon un temporizador de apagado o abre el reproductor completo.",
      },
    },
  },

  listenPlayer: {
    title: "El reproductor de audiolibros",
    summary: "Texto sincronizado, velocidad, temporizador de apagado y marcadores.",
    needs: "Narra un capítulo de un libro y ábrelo en Escuchar.",
    steps: {
      listen: {
        title: "Escuchar",
        body: "Abre el reproductor completo con el texto al lado. Se resaltan el párrafo y la palabra que se leen; toca un párrafo para reproducir desde ahí.",
      },
      preview: {
        title: "Muestra",
        body: "Reproduce la muestra comercial del libro.",
      },
      toc: {
        title: "Índice",
        body: "Empieza desde cualquier capítulo narrado. La marca indica dónde lo dejaste.",
      },
      bookmarks: {
        title: "Marcadores y notas",
        body: "Los marcadores que añades al escuchar, cada uno con una nota opcional.",
      },
      overview: {
        title: "En el reproductor",
        body: "Velocidad de 0.25x a 4x sin cambiar el tono, temporizador de apagado, marcadores con notas y teclas multimedia. El libro se reanuda donde lo dejaste.",
      },
    },
  },

  listenExplore: {
    title: "Explorar",
    summary: "Encuentra qué escuchar después entre tus libros y los clásicos.",
    needs: "Abre Explorar para hacer este recorrido.",
    steps: {
      header: {
        title: "Explorar",
        body: "Tus libros y los clásicos que aún no has añadido, en un mismo sitio.",
      },
      top: {
        title: "Selección",
        body: "Algunos para empezar. Haz clic en una portada para ver sus detalles.",
      },
      add: {
        title: "Añadir a la biblioteca",
        body: "Añade un clásico a tus libros sin salir de la página. El aviso incluye Abrir y Deshacer.",
      },
      collections: {
        title: "Colecciones",
        body: "Escuchas cortas, poemas, cuentos de hadas, series y más, a partir de lo que tienes.",
      },
    },
  },
};

export default tours;

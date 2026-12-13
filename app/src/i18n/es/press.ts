import type { Messages } from "../en";

/**
 * Strings for the /press page (site/src/routes/press.tsx).
 *
 * The facts (numbers, versions, file sizes, model and font names, addresses)
 * are the page's to fill in or are written as they are; only the words around
 * them are translated. Colour names (Dusk, Paper, Ink, Chalk, Beak) are the
 * brand's own token names and stay in English in the page, and so do the
 * starter voices' names (Juno, Atlas, Sol, Pip, Marisol, Wren, Otis, Dex).
 */
const press: Messages["press"] = {
  seo: {
    title: "Kit de prensa | Mirli",
    description:
      "Descripciones para citar, una ficha técnica, videos, capturas de pantalla y logotipos para quien cubra Mirli, la app gratuita que crea voces, música y efectos de sonido en tu propio equipo.",
    imageAlt: "Kit de prensa de Mirli",
  },
  hero: {
    eyebrow: "Kit de prensa",
    title: "Mirli, para quien escriba o grabe sobre él",
    lede: "Todo lo que hay en esta página se puede usar libremente para hablar de Mirli, y se agradece que se cite la fuente. Las cifras vienen del README, del catálogo de modelos y de pruebas medidas en un solo equipo, y cada archivo de abajo se descarga directamente.",
    films: "Videos",
    facts: "Ficha técnica",
    contact: "Contacto",
  },
  describe: {
    title: "En una frase",
    body: "Cita cualquiera de estas tal como está. Mirli es una sola palabra, con M mayúscula.",
    copy: "Copiar",
    line: {
      label: "Una frase",
      copyLabel: "Copiar la frase",
      text: "Mirli es un estudio gratuito y de código abierto que crea voces, música y efectos de sonido en tu propio equipo, con modelos de IA abiertos, sin cuenta y sin subir nada.",
    },
    short: {
      label: "Párrafo corto",
      copyLabel: "Copiar el párrafo corto",
      text: "Mirli es una app gratuita con licencia MIT para Windows, macOS y Linux que crea voz, voces clonadas, canciones cantadas, instrumentales y efectos de sonido en tu propio equipo. Ejecuta modelos de pesos abiertos sin conexión con un runtime nativo, así que no hay Python ni cuenta. Una alternativa local a ElevenLabs y Suno.",
    },
    paragraph: {
      label: "Párrafo largo",
      copyLabel: "Copiar el párrafo largo",
      /** `{tools}` is the MCP tool count. */
      text: "Mirli es una app gratuita y de código abierto para Windows, macOS y Linux que crea voces, música y efectos de sonido en tu propio equipo. Para voz tiene 45 modelos de texto a voz, ocho voces de inicio ya listas y clonación de voz a partir de hasta cinco clips cortos, con streaming que entrega el primer audio en unos 0.2 segundos en una RTX 5080. Para música compone instrumentales a partir de un prompt de estilo o canciones completas que cantan una letra, y puede alargar una pista, versionarla en otro estilo, rehacer una sección o separarla en stems. Un estudio multipista reúne voces, música y efectos en una sola línea de tiempo, y un editor de audiolibros lleva un manuscrito hasta archivos listos para ACX con una voz para cada personaje. Todos los modelos se ejecutan con audio.cpp, un runtime en C++, así que no hay que instalar Python y nada sale del equipo. Un servidor MCP con {tools} herramientas permite que Claude Code, Cursor y otros agentes creen sonidos directamente en un proyecto. Mirli tiene licencia MIT; cada modelo muestra su propia licencia antes de descargarse.",
    },
    about: {
      label: "Acerca de Mirli, para el final de un artículo",
      copyLabel: "Copiar el párrafo Acerca de Mirli",
      text: "Mirli es un estudio de sonido con IA, gratuito y de código abierto, fundado por Anthony Saviano. Crea voz, música y efectos de sonido con modelos abiertos en el equipo del usuario y tiene licencia MIT. Mirli antes se llamaba Soundbox. mirli.app · github.com/mirli-ai/soundbox",
    },
  },
  films: {
    title: "Videos",
    body: "Cinco videos cortos, cada uno con una sola idea. Úsalos completos o recortados para hablar de Mirli, y se agradece que se cite la fuente. Cada uno es un MP4 H.264 de menos de 10 MB, que X acepta tal cual.",
    vertical: "Vertical",
    poster: "Póster",
    /** The films, by id: the title and what each one is good for. */
    items: {
      tour: {
        title: "Conoce a Mirli",
        goodFor:
          "Un recorrido por la app, pantalla a pantalla: voces, música, efectos de sonido, la línea de tiempo, audiolibros y agentes. Narra Atlas.",
      },
      voices: {
        title: "Conoce al elenco",
        goodFor:
          "Las ocho voces de inicio se presentan, con una frase cada una. Marisol habla en español.",
      },
      music: {
        title: "Escribe una canción",
        goodFor:
          "«Sunday Coat», de nuestra página de música, abierta en el estudio: stems, efectos, un piano roll y la mezcla final.",
      },
      claude: {
        title: "Pídeselo a Claude",
        goodFor:
          "Un chat de Claude instala el plugin de Mirli y monta la escena de Scrooge de A Christmas Carol: primero las voces, luego los sonidos que las rodean.",
      },
      audiobooks: {
        title: "Del manuscrito al audiolibro",
        goodFor:
          "A Christmas Carol en el editor de libros, leído por un narrador, Scrooge y Fred.",
      },
      voicesVertical: {
        title: "Conoce al elenco (vertical)",
        goodFor:
          "Un saludo rápido de las ocho voces, montado para Shorts, Reels y TikTok.",
      },
      musicVertical: {
        title: "Escribe una canción (vertical)",
        goodFor:
          "El estribillo de «Sunday Coat», desmontado y vuelto a montar en 18 segundos.",
      },
    },
  },
  /**
   * The Voice and Music sections. In `points`, `<b>` sets a point's opening
   * words in bold. `film` and `shots` name what to use from this page.
   */
  voice: {
    title: "Voz",
    lead: "Escribe una línea y Mirli la lee con una de las ocho voces de inicio, con una de las más de 50 voces integradas en los modelos o con una voz que clones de tus propias grabaciones. Todo se ejecuta en tu equipo, así que no se cobra por carácter ni se sube nada.",
    points: [
      "<b>Elenco de inicio.</b> Ocho voces están listas en Voice Lab desde el primer arranque: Juno (agente de soporte), Atlas (narrador), Sol (guía para dormir y concentrarse), Pip (cuentacuentos para la hora de dormir), Marisol (conserje, en español), Wren (personaje de videojuego), Otis (locutor de radio) y Dex (agente de programación). Funcionan con Kokoro (Apache 2.0) y Chatterbox (MIT). Wren y Otis están clonadas de hablantes con licencia CC0, así que no se copia la voz real de nadie.",
      "<b>45 modelos de voz.</b> Entre ellos Kokoro, Chatterbox, IndexTTS 2, Fish Audio S2 Pro, VibeVoice, Higgs Audio v3, Qwen3-TTS y CosyVoice 3.",
      "<b>Clonación.</b> De uno a cinco clips de una misma persona, grabados o subidos, que se guardan en Voice Lab y se pueden usar en cualquier parte de la app.",
      '<b>Interpretación.</b> En los modelos que lo permiten, decide cómo se lee una línea: la exageración de Chatterbox, las indicaciones escritas de Qwen3-TTS como "whispering, tense" o la emoción de IndexTTS 2. Para todo el guion o línea por línea.',
      "<b>Comparar voces.</b> Escucha la misma línea en dos, tres o cuatro voces, una al lado de otra.",
      "<b>Guiones y escenas.</b> Pega un guion en el estudio, asigna una voz a cada línea y pon música y efectos por debajo.",
      "<b>Voz en streaming.</b> El primer audio llega en unos 0.2 segundos en una RTX 5080 con VoxCPM2, como server-sent events o PCM sin procesar, para diálogos de juegos y agentes en vivo.",
      "<b>Conversión de voz.</b> Conserva la interpretación de una grabación y cambia quién habla por una de tus voces clonadas (RVC, Seed-VC y otros).",
      "<b>Consentimiento.</b> La página de clonación te recuerda que para clonar a otra persona necesitas su permiso, y la licencia de cada modelo decide si puedes vender el resultado.",
    ],
    film: "Video: Conoce al elenco",
    shots: "Capturas: Voice Lab, Clonar una voz",
  },
  music: {
    title: "Música",
    lead: "Describe un estilo y obtén un instrumental, o añade una letra y obtén una canción completa que la canta. Después puedes seguir trabajándola: alargarla, versionarla en otro género, rehacer una sección o separarla en stems.",
    points: [
      "<b>Instrumentales y loops</b> a partir de un prompt de estilo, con etiquetas para los instrumentos y campos para el tempo y la tonalidad, y hasta cuatro versiones a la vez.",
      "<b>Canciones cantadas</b> a partir de una letra marcada con [verse] y [chorus], con ACE-Step o MiniMax Music 3. El asistente de prompts puede escribir un borrador de la letra a partir del estilo.",
      "<b>Alarga</b> una pista hasta cinco minutos y decide hacia dónde sigue.",
      "<b>Versiona</b> una pista en otro estilo, con un control para decidir cuánto se parece a la original.",
      "<b>Rehaz</b> una sección y conserva el resto.",
      "<b>Stems.</b> Separa cualquier pista en voz, batería, bajo y resto (HTDemucs, RoFormer), directamente en pistas del estudio.",
      '<b>De MIDI a instrumento.</b> Toca o dibuja las notas, describe el instrumento ("solo violin, warm vibrato") y el modelo interpreta tu melodía. Instrumentos sampleados gratuitos de VSCO 2 Community Edition (CC0).',
      "<b>Modelos.</b> ACE-Step 1.5 (Turbo, Base, XL; licencia MIT), Stable Audio 3.0 Small y Medium, MiniMax Music 3, HeartMuLa.",
      "<b>Escúchalo antes.</b> 61 pistas de ejemplo en mirli.app/music, cada una con el prompt que la generó.",
    ],
    film: "Video: Escribe una canción",
    shots: "Captura: Música",
  },
  sfx: {
    title: "Efectos de sonido y la biblioteca de sonidos",
    /** `{sounds}` and `{groups}` are the library's counts. */
    body: "Describe el material, la acción y el espacio, y obtén foley, sonidos para juegos, sonidos de interfaz y ambientes en loop sin cortes como archivos WAV. Cada toma conserva el prompt, el modelo y la semilla que la generaron, y si un resultado sale en silencio o saturado se vuelve a generar automáticamente. Para quien prefiera sonidos ya hechos, mirli.app/sfx/library tiene {sounds} sonidos gratuitos en {groups} grupos con la Mirli Sound Licence, libres para uso comercial y sin necesidad de citar la fuente.",
  },
  studio: {
    title: "Estudio y audiolibros",
    body: "El estudio es una línea de tiempo multipista con rack de efectos, MIDI y piano roll, mezcla y exportación. El editor de audiolibros toma un EPUB, un PDF, un archivo de Word, una página web o uno de los 42 clásicos de dominio público incluidos, le da una voz a cada personaje, corrige pronunciaciones, añade música y ambiente que bajan de volumen bajo la narración, masteriza cada capítulo según los valores de ACX y exporta en MP3, M4B con capítulos, FLAC o WAV. Los libros se reproducen en la app con el texto en pantalla, y se pueden exportar como un reproductor web autónomo o como un feed de podcast.",
  },
  agents: {
    title: "Para agentes y desarrolladores",
    /** `{tools}` is the MCP tool count. */
    body: "Mirli ejecuta un servidor MCP local con {tools} herramientas, así que Claude Code, Cursor o cualquier cliente MCP puede crear un sonido, dar voz a una línea, armar una historia o un audiolibro y guardar los archivos en un proyecto. Incluye tres skills de agente, entre ellas un pase de sonido completo para juegos. Una API HTTP local y las rutas /v1/audio/speech y /v1/audio/transcriptions, compatibles con OpenAI, permiten que las herramientas que ya usas funcionen con Mirli sin cambios.",
  },
  audiences: {
    title: "Para quién es",
    body: "Cinco enfoques, cada uno con el video y las capturas que mejor van con una historia pensada para ese público.",
    caution:
      "Revisa el distintivo de licencia antes de vender algo hecho con un modelo. Los modelos Stable Audio 3.0 tienen la licencia Stability AI Community, que permite el uso comercial por debajo de $1M de ingresos, y varios modelos de voz no permiten el uso comercial.",
    /** The cards, by id. `{total}` is the model count and `{tools}` the MCP tool count. */
    items: {
      games: {
        title: "Desarrolladores de juegos",
        body: "Crea en tu propio equipo todos los sonidos que necesita un juego: pasos, puertas, objetos recogidos, clics de interfaz, ambientes en loop, un tema para el menú y líneas de personajes con una voz como la de Wren. La voz llega en streaming en unos 0.2 segundos para diálogos en vivo, y un agente con la skill de pase de sonido para juegos puede crear un conjunto de sonidos y dejarlos en el proyecto, como muestra el ejemplo de Godot en el blog de Mirli.",
        film: "Video: Pídeselo a Claude",
        shots: "Capturas: Agentes, Efectos de sonido",
      },
      video: {
        title: "YouTubers y creadores de video",
        body: "Locuciones, intros, música de fondo y efectos de sonido para un video, sin créditos que se agoten y sin subir nada. Narra con una voz de inicio como Atlas u Otis, o clona tu propia voz una vez y úsala en cada video. Cada modelo muestra su distintivo de licencia, así que antes de publicar puedes ver si permite el uso comercial.",
        film: "Video: Conoce a Mirli",
        shots: "Captura: Estudio",
      },
      audiobooks: {
        title: "Creadores de audiolibros y podcasts",
        body: "Convierte un manuscrito en un audiolibro terminado: un narrador y una voz para cada personaje, pronunciaciones corregidas una sola vez, música y sonido de sala bajo cada capítulo, y una comprobación de ACX antes de exportar a M4B o MP3. Los podcasts y las ficciones sonoras cuentan con el mismo estudio, además de la exportación como feed de podcast.",
        film: "Video: Del manuscrito al audiolibro",
        shots: "Capturas: Reparto del audiolibro, Comprobación de ACX, Listen",
      },
      musicians: {
        title: "Músicos y compositores",
        body: "Esboza una canción a partir de una letra, pruébala en tres géneros, alarga la versión que te guste y sepárala en stems para retocarla en el estudio. Toca una melodía en un teclado MIDI y haz que un modelo la interprete con cuerdas o metales.",
        film: "Video: Escribe una canción",
        shots: "Captura: Música",
      },
      developers: {
        title: "Desarrolladores de IA local y de agentes",
        body: "{total} modelos abiertos detrás de una sola app y una sola API, todos ejecutados con un runtime nativo en C++ y sin Python. Un servidor MCP con {tools} herramientas, rutas de voz compatibles con OpenAI, Docker para un equipo sin pantalla y una guía de instalación que un agente puede seguir por su cuenta.",
        film: "Video: Pídeselo a Claude",
        shots: "Capturas: Modelos, Agentes",
      },
    },
  },
  facts: {
    title: "Ficha técnica",
    /** The fact sheet's rows, by id: the term and what it says. */
    items: {
      price: { term: "Precio", detail: "Gratis. Sin suscripción, créditos ni cuenta." },
      licence: {
        term: "Licencia",
        detail:
          "Mirli es MIT. Los pesos de cada modelo tienen su propia licencia, que se muestra antes de descargar y que decide lo que puedes hacer con el resultado.",
      },
      makes: {
        term: "Qué crea",
        detail:
          "Voz y voces clonadas, canciones cantadas, instrumentales, efectos de sonido y ambientes en loop, conversión de voz, separación de stems, mezclas multipista y audiolibros.",
      },
      models: {
        term: "Modelos",
        /** `{total}`, `{verified}` and `{optIn}` are the catalog's counts. */
        detail:
          "{total} en el catálogo. {verified} están verificados de principio a fin y activados por defecto (Stable Audio 3.0 SFX, Stable Audio 3.0 Small Music, ACE-Step 1.5 Turbo, MiniMax Music 3); se pueden activar {optIn} más, 45 de ellos de texto a voz.",
      },
      voices: {
        term: "Voces",
        detail:
          "8 voces de inicio listas en Voice Lab, más de 50 voces integradas en los modelos y clonación a partir de 1 a 5 clips.",
      },
      runsOn: {
        term: "Funciona en",
        detail:
          "Tu propio equipo, sin conexión una vez descargado el modelo. Las GPU NVIDIA usan CUDA y Apple silicon usa Metal. Sin una GPU compatible se ejecuta en la CPU, donde un clip tarda minutos en lugar de segundos.",
      },
      runtime: {
        term: "Runtime",
        /** `<link>` goes to the audio.cpp repository. */
        detail:
          "<link>audio.cpp</link>, un runtime nativo en C++. No hay que instalar Python ni el CUDA toolkit.",
      },
      install: {
        term: "Instalación",
        detail:
          "Windows 10 y 11 (x64), macOS (Apple silicon e Intel, firmado y notarizado), Linux x64 como AppImage o .deb, y Docker para un servidor sin pantalla.",
      },
      agents: {
        term: "Para agentes",
        detail:
          "Un servidor MCP con {tools} herramientas, tres skills de agente (entre ellas un pase de sonido completo para juegos), una API HTTP local y rutas de voz y transcripción compatibles con OpenAI.",
      },
      data: {
        term: "Datos",
        detail:
          "El audio se guarda como archivos WAV en ~/.mirli, y la biblioteca es un único archivo SQLite junto a ellos. No se envía nada a ninguna parte.",
      },
      formerly: {
        term: "Antes se llamaba",
        detail: "Soundbox. El repositorio de GitHub es github.com/mirli-ai/soundbox.",
      },
      founder: { term: "Fundador", detail: "Anthony Saviano" },
    },
  },
  timings: {
    title: "Cuánto tarda una generación",
    body: "Medido en una RTX 5080 (16 GB) con audio.cpp 0.9.2. En caliente significa que el modelo ya estaba cargado. Una GPU más pequeña es más lenta, y solo con la CPU el mismo clip tarda minutos.",
    request: "Petición",
    model: "Modelo",
    time: "Tiempo",
    /** The table's rows, by id: what was asked for and how long it took. */
    rows: {
      sfx: { what: "Efecto de sonido de 5 s", time: "1.3 s en caliente, 11.8 s en frío" },
      instrumental: { what: "Instrumental de 10 s", time: "8.0 s" },
      song: { what: "Canción con letra de 15 s", time: "15 s en caliente, 151 s en la primera carga" },
      orchestral: { what: "Pieza orquestal de 15 s", time: "42 s" },
      speech: { what: "Primer audio de una línea en streaming", time: "unos 0.2 s" },
    },
  },
  stills: {
    title: "Capturas de pantalla y GIF",
    body: "Tomadas de la app en funcionamiento. Haz clic en una para ver el archivo a tamaño completo.",
    gifs: "GIF",
    /** The screenshots and GIFs, by id: alt text and caption. */
    items: {
      dashboard: {
        alt: "La página de inicio de Mirli en el tema oscuro: accesos directos al estudio, la música y los efectos de sonido sobre los sonidos más recientes",
        caption: "Inicio, con accesos directos al estudio, la música y los efectos de sonido.",
      },
      dashboardLight: {
        alt: "La página de inicio de Mirli en el tema claro: accesos directos al estudio, la música y los efectos de sonido sobre los sonidos más recientes",
        caption: "Inicio en el tema claro.",
      },
      voiceLab: {
        alt: "Voice Lab: voces guardadas en tarjetas y en una tabla, clonadas de un clip o integradas en un modelo, con el número de lecturas que ha hecho cada una",
        caption: "Voice Lab, donde se guardan las voces de inicio, las integradas y las clonadas.",
      },
      voiceClone: {
        alt: "Clonar una voz: una zona para subir o grabar hasta cinco clips de una misma persona, un temporizador de clip y campos para el nombre, el modelo y las notas de la voz",
        caption: "Clona una voz a partir de hasta cinco clips de una misma persona.",
      },
      studio: {
        alt: "El estudio de Mirli: un guion repartido entre tres voces sobre una línea de tiempo con narración, diálogo, una base musical, ambiente y efectos de sonido en cinco pistas",
        caption: "El estudio, con un guion repartido entre tres voces sobre la línea de tiempo.",
      },
      music: {
        alt: "La página Music: un formulario con modelo, licencia, interruptor de letra, estilos y tempo junto a siete pistas generadas, con una en el reproductor",
        caption: "La página de música acepta un prompt de estilo o una letra.",
      },
      sfx: {
        alt: "La página SFX: el editor de prompts junto a diez efectos de sonido con sus distintivos de licencia, sus modelos y sus duraciones",
        caption: "La página de efectos de sonido. Cada toma conserva su prompt, su modelo y su semilla.",
      },
      audiobookCast: {
        alt: "El editor de audiolibros: una lista de capítulos, los párrafos del capítulo marcados con quién lee cada uno, la pestaña Cast con una voz y un modelo para el narrador y cada personaje, y la línea de tiempo del capítulo",
        caption: "El editor de audiolibros, con una voz para el narrador y para cada personaje.",
      },
      audiobookAcx: {
        alt: "El cuadro de exportación del audiolibro con el ajuste de ACX: el RMS, el pico, el ruido de fondo y el sonido de sala de cada capítulo, marcados como aprobado o no aprobado",
        caption: "La comprobación de ACX antes de exportar un audiolibro.",
      },
      listenPlayer: {
        alt: "El reproductor Listen a pantalla completa: el texto del libro con el párrafo que se está leyendo resaltado, sobre los controles de reproducción",
        caption: "Listen, con el texto en pantalla mientras suena.",
      },
      agents: {
        alt: "La página Agents: recuento de llamadas del día, comandos de conexión para copiar y pegar y los clientes MCP que se han conectado",
        caption: "La página de agentes muestra cada cliente MCP que se ha conectado y lo que ha llamado.",
      },
      models: {
        alt: "La página Models: los paquetes Fast, Balanced, Quality y Max, cada uno con un modelo para efectos de sonido, música y voz y su tamaño",
        caption: "Los paquetes de modelos instalan un modelo de cada tipo: efectos de sonido, música y voz.",
      },
      threeModels: {
        alt: "El mismo prompt y la misma semilla generados con Stable Audio 3.0 Small Music, MiniMax Music 3 y ACE-Step 1.5 Turbo, con los tiempos de generación medidos en una RTX 5080",
        caption: "El mismo prompt en tres modelos de música, con sus tiempos de generación.",
      },
    },
  },
  brand: {
    title: "Marca, colores y tipografía",
    body: "La marca es una M dibujada con un solo trazo que empieza como una onda de sonido, sobre un recuadro redondeado. Usa el recuadro que mejor vaya con tu fondo, y por favor no le cambies el color ni la redibujes.",
    png: "PNG, 1024 px",
    /** The two versions of the mark, by id. */
    marks: {
      dusk: { label: "Recuadro Dusk", alt: "La marca de Mirli, recuadro Dusk" },
      paper: { label: "Recuadro Paper", alt: "La marca de Mirli, recuadro Paper" },
    },
    colours: "Colores",
    /** What each brand colour is for, by id. The names themselves stay English. */
    colourUses: {
      dusk: "El fondo del tema oscuro: un gris oscuro cálido, nunca negro puro.",
      paper: "El fondo del tema claro, y el texto sobre Dusk.",
      ink: "El texto sobre Paper, la marca y los botones.",
      chalk: "Etiquetas y texto secundario sobre Dusk.",
      beak: "Donde está sonando algo: el cursor de reproducción, un modelo en marcha. Un punto o una línea fina, nunca texto.",
    },
    type: "Tipografía",
    /** `<display>`, `<inter>` and `<courier>` set each font's name in that font. */
    typeBody:
      "<display>Big Shoulders Display</display>, una fuente condensada de cartel, solo para la marca, el logotipo y los títulos de página; <inter>Inter</inter> para la interfaz y todo lo que se lee con calma; y <courier>Courier Prime</courier> para las etiquetas y la línea de registro bajo cada sonido. Las tres son gratuitas con la SIL Open Font License.",
  },
  links: {
    title: "Enlaces",
    items: {
      download: "Descargar Mirli",
      source: "Código fuente en GitHub",
      release: "La última versión en GitHub",
      docs: "Documentación",
      voices: "Voces",
      music: "Muestras de música",
      sfx: "Muestras de efectos de sonido",
      sfxLibrary: "La biblioteca de sonidos gratuita",
      studio: "El estudio",
      audiobooks: "Audiolibros",
      models: "Modelos y licencias",
      mcp: "El servidor MCP",
    },
  },
  contact: {
    title: "Contacto",
    /** While a press address is set: `{email}` is it, `{investorEmail}` the investors' address. */
    email:
      "Anthony Saviano es el fundador de Mirli. Para entrevistas, preguntas sobre reseñas o un archivo en otro formato, escribe a <mail>{email}</mail>. Inversores y socios pueden escribir a <invest>{investorEmail}</invest>.",
    /** While there is no press address yet. */
    issue:
      "Para entrevistas, preguntas sobre reseñas o un archivo en otro formato, <issue>abre una incidencia en GitHub</issue>.",
  },
};

export default press;

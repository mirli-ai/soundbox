/** Strings for the feature pages (site/src/features/). */
export default {
  shared: {
    next: "Disponible en la próxima versión",
    notYet: "La descarga actual todavía no lo incluye.",
    guide: "Leer la guía",
    questions: "Preguntas",
    more: "Más",
    loading: "Cargando",
    failed: "No se pudo cargar el sonido. Inténtalo de nuevo.",
  },
  voiceDesign: {
    link: "Describe una voz",
    seo: {
      title: "Diseño de voz con IA: descríbela y escúchala | Mirli",
      description:
        "Escribe cómo debería sonar alguien y escucha tres voces que encajan. Quédate con la que te guste y úsala en todo Mirli. Gratis, de código abierto y en tu ordenador.",
    },
    title: "Describe una voz",
    lede: "Escribe cómo debería sonar alguien. Mirli lee una frase con tres voces distintas y tú te quedas con la que te guste.",
    demo: "Cinco voces que pedimos",
    takes: "Una descripción, tres tomas",
    take: "Toma {n}",
    note: "Son tomas reales de VoxCPM2. Elegimos una de tres para cada descripción e igualamos el volumen.",
    steps: {
      title: "Cómo crear una",
      items: [
        "En Voice Lab, abre Describe y escribe la edad, el tono, el ritmo y el ánimo que buscas.",
        "Escucha las tres tomas. Si ninguna encaja, cambia una palabra y prueba otra vez.",
        "Ponle nombre a la que te guste y guárdala. Podrás elegirla siempre que Mirli pida una voz.",
      ],
    },
    questions: [
      {
        question: "¿Qué modelos pueden hacerlo?",
        answer:
          "VoxCPM2 es el que hemos probado. Habla 30 idiomas y sigue leyendo con la voz que creó. Qwen3 TTS VoiceDesign cubre 10 idiomas, y los modelos Irodori VoiceDesign son para japonés.",
      },
      {
        question: "¿Puedo usar la voz en algo que venda?",
        answer: "Con VoxCPM2, sí. Tiene licencia Apache 2.0, que permite el uso comercial. Otros modelos tienen sus propias condiciones, y la página de cada uno las indica.",
      },
      {
        question: "¿Puede hacerlo mi agente de programación?",
        answer: "Sí. Es la herramienta mirli.design_voice por MCP, o POST /api/voices/design si escribes tu propio código.",
      },
    ],
    links: { voices: "Escucha las voces incluidas" },
  },
  loops: {
    link: "Bucles sin cortes",
    seo: {
      title: "Crea bucles perfectos de efectos y ambientes | Mirli",
      description:
        "Crea sonidos de lluvia, motores y salas que se repiten sin cortes. Compara un bucle con una toma normal y haz los tuyos gratis en tu ordenador.",
    },
    title: "Bucles sin cortes",
    lede: "Lluvia, motores, un fuego en la habitación de al lado. Activa Loop y el final del sonido enlaza con el principio, así que puede sonar todo el tiempo que necesites.",
    demo: {
      sound: "Sonido",
      setting: "Ajuste de bucle",
      on: "Loop activado",
      off: "Loop desactivado",
    },
    sounds: {
      campfire: "Hoguera",
      engine: "Sala de máquinas",
      rain: "Lluvia",
      cave: "Cueva",
    },
    note: "El mismo texto en los dos casos, y los dos en repetición. Con Loop desactivado se oye cómo el sonido se apaga y vuelve a empezar.",
    steps: {
      title: "Cómo crear uno",
      items: [
        "Abre la pestaña SFX y describe un sonido continuo, como el viento o una máquina.",
        "Pon una duración de 2 segundos o más y haz clic en Loop.",
        "Genéralo y haz clic en Repeat this sound en el reproductor para oírlo dar vueltas.",
      ],
    },
    questions: [
      {
        question: "¿Funcionará el bucle en mi motor de juego?",
        answer:
          "El archivo WAV lleva sus puntos de bucle, y los motores que los leen lo repiten al importarlo. En Godot 4, deja Loop Mode en Detect From WAV al importar.",
      },
      {
        question: "¿Por qué mi bucle no dura lo que pedí?",
        answer: "Mirli busca el punto donde el final encaja mejor con el principio, así que puede quedar un poco más corto o más largo. Aquí pedimos 8 segundos de lluvia y salieron 7.",
      },
      {
        question: "¿Puedo hacer un bucle con un sonido que ya tengo?",
        answer: "Sí. Arrastra sobre la forma de onda y haz clic en Set loop para marcar la parte que se repite. Eso solo la marca. No suaviza la unión.",
      },
    ],
    links: { sfx: "Explora efectos de sonido", library: "Biblioteca de sonidos gratis" },
  },
  mastering: {
    link: "Masteriza una canción",
    seo: {
      title: "Masterización gratis en tu propio ordenador | Mirli",
      description:
        "Escucha una canción con tres másteres, cálido, equilibrado y brillante, al mismo volumen. Después masteriza tu mezcla en tu ordenador, sin subir nada.",
    },
    title: "Masteriza una canción",
    lede: "Elige un sonido y el volumen que quieres. Mirli crea una copia masterizada y no toca tu mezcla.",
    demo: {
      song: "Canción de la luz del porche",
      version: "Versión",
    },
    versions: {
      original: { name: "Tu mezcla", does: "La canción tal como se generó." },
      warm: { name: "Warm", does: "Graves más llenos, agudos más suaves y compresión más firme." },
      balanced: { name: "Balanced", does: "Compresión ligera y un poco de amplitud. Cerca de la mezcla." },
      bright: { name: "Bright", does: "Más agudos, una imagen más amplia y graves algo más ligeros." },
    },
    note: "Las cuatro suenan aquí al mismo volumen, para que compares el sonido y no la fuerza. Hicimos la canción en Mirli con ACE-Step 1.5.",
    steps: {
      title: "Cómo se hace",
      items: [
        "Abre el menú de un sonido y elige Master.",
        "Elige Warm, Balanced o Bright, y después el volumen: bajo, medio o alto.",
        "Cambia entre el original y el máster mientras suenan. El estudio tiene las mismas opciones en Export.",
      ],
    },
    questions: [
      {
        question: "¿Qué volumen me conviene?",
        answer:
          "El medio apunta a -14 LUFS, el bajo a -16 y el alto a -11. Elijas el que elijas, el pico real se queda en -1 dBTP o por debajo.",
      },
      {
        question: "¿Es IA?",
        answer: "No. Es un ecualizador, un compresor, un control de amplitud estéreo y un limitador, ya ajustados. Funciona en tu ordenador y no se sube nada.",
      },
      {
        question: "¿Arreglará una mala mezcla?",
        answer: "No. Si la voz está demasiado baja, cambia primero la mezcla. Si la canción ya está terminada, puedes separarla en pistas y volver a equilibrarlas.",
      },
    ],
    links: { stems: "Mezcla las pistas de una canción", music: "Escucha música hecha en Mirli" },
  },
  stems: {
    link: "Mezcla las pistas de una canción",
    seo: {
      title: "Mezclador de stems: sube o baja la voz | Mirli",
      description:
        "Separa una canción en pistas y ajusta el volumen de cada una, siléncialas o escúchalas solas. Prueba el mezclador aquí. Gratis y en tu ordenador.",
    },
    title: "Mezcla las pistas de una canción",
    lede: "Separa una canción y baja la voz, silénciala o escúchala sola. Guarda la mezcla cuando suene bien.",
    demo: {
      song: "Canción de la luz del porche",
      vocals: "Voz",
      instrumental: "Instrumental",
      volume: "Volumen: {stem}",
      mute: "Silenciar",
      solo: "Solo",
    },
    note: "Hicimos esta canción en Mirli con ACE-Step 1.5 y la separamos con Mel-Band RoFormer.",
    steps: {
      title: "Cómo se hace",
      items: [
        "Abre una canción y haz clic en Split into stems.",
        "En Stems, dale a reproducir y ajusta el volumen, el silencio y el solo de cada pista.",
        "Haz clic en Save this mix para crear un sonido nuevo, o en Download stems para un zip con todas las partes.",
      ],
    },
    questions: [
      {
        question: "¿Qué puedo hacer con la versión actual?",
        answer: "Separa una canción y reproduce las pistas juntas, con un botón para silenciar cada una. Lo nuevo es el volumen, el solo, guardar la mezcla y descargar el zip.",
      },
      {
        question: "¿Cuántas pistas obtendré?",
        answer:
          "Depende del modelo. Mel-Band RoFormer separa la voz y todo lo demás. HTDemucs da voz, batería, bajo y otros, pero sus pesos son solo para investigación.",
      },
      {
        question: "¿Puedo usar cualquier canción?",
        answer: "Usa una tuya o una con la que tengas permiso para trabajar. Separar una canción no te da ningún derecho sobre ella.",
      },
    ],
    links: { splitter: "Separador de centro y lados gratis en tu navegador", mastering: "Masteriza una canción" },
  },
  gameExport: {
    link: "Exporta para motores de juego",
    seo: {
      title: "Exporta sonidos para Godot, Unity y Unreal | Mirli",
      description:
        "Escucha cuatro sonidos de juego, mira cómo los exporta Mirli para Godot, Unity, Unreal, la web y el móvil, y descarga los archivos para probarlos en tu proyecto.",
    },
    title: "Sonidos listos para tu motor",
    lede: "Elige un motor y Mirli exporta tus sonidos en un formato que importa bien, con nombres de archivo a juego. Descarga un paquete y pruébalo en tu proyecto.",
    demo: {
      preset: "Preajuste de exportación",
      web: "Web",
      mobile: "Móvil",
      mono: "mono",
      stereo: "los mismos canales que el original",
      ffmpeg: "necesita ffmpeg",
      download: "Descargar los archivos de {preset}",
    },
    note: "Cada zip es exactamente lo que exportó Mirli, con un manifest.json que enumera todos los archivos. Hicimos los sonidos con Stable Audio 3.",
    steps: {
      title: "Cómo se hace",
      items: [
        "En la biblioteca, filtra la lista hasta tener los sonidos que quieres y haz clic en Export.",
        "Elige un preajuste y cambia lo que quieras.",
        "Haz clic en Export. Los archivos quedan juntos en una carpeta nueva.",
      ],
    },
    questions: [
      {
        question: "¿De dónde salen los ajustes?",
        answer:
          "Sobre todo de los manuales de los propios motores. El de Godot aconseja WAV para efectos cortos y dice que la mayoría pueden ser mono, y el de Unreal recomienda archivos de 16 bits.",
      },
      {
        question: "¿Puedo cambiar un preajuste?",
        answer: "Sí. Cambia los ajustes en la ventana de exportación y guárdalos como tu propio preajuste.",
      },
      {
        question: "¿Y la música?",
        answer: "Hay un segundo preajuste de Godot para música que escribe OGG Vorbis y mantiene en estéreo las pistas estéreo.",
      },
      {
        question: "¿Tengo que instalar algo más?",
        answer: "Solo para archivos MP3 y OGG, es decir, los preajustes Web, Móvil y el de música para Godot. Mirli usa ffmpeg para crearlos y no lo incluye. WAV funciona tal cual.",
      },
      {
        question: "¿Mis bucles seguirán repitiéndose?",
        answer: "Los archivos exportados no conservan los puntos de bucle. Para un bucle, descarga el WAV del sonido desde la biblioteca.",
      },
    ],
    links: { loops: "Crea un bucle sin cortes", games: "Mirli para quien hace juegos" },
  },
};

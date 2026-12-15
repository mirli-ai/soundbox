import type { Messages } from "../en";

const models: Messages["models"] = {
  seo: {
    title: "Modelos de audio de pesos abiertos: especificaciones y licencias | Mirli",
    description:
      "Modelos de audio de pesos abiertos ({total}) para efectos de sonido, música, voz y separación de stems, ejecutados en local con audio.cpp, sin Python. Lo que dice la licencia de cada uno, con sus fuentes.",
  },
  title: "Todos los modelos que puede ejecutar Mirli",
  lede: "Mirli no entrena modelos. Ejecuta en tu propio equipo, a través de audio.cpp, {total} modelos de pesos abiertos creados por otras personas (efectos de sonido, música, voz y separación de stems). Esta página recoge lo que encontramos al leer la licencia de cada uno, con un enlace a cada fuente consultada.",
  stats: {
    total: "modelos en el catálogo",
    listed: "activados por defecto; el resto son opcionales",
    nonCommercial: "no comerciales: no puedes vender lo que crean",
    unconfirmed: "con licencias sin confirmar",
  },
  install: "Instalar Mirli",
  whatIs: "Qué es Mirli",
  footer:
    "Categorías: {categories}. Cada ficha enlaza al repositorio y la licencia del propio modelo. Consulta esas fuentes originales antes de fiarte de un resumen de aquí.",
  categories: {
    sfx: {
      label: "Efectos de sonido",
      blurb: "Texto a audio para foley, impactos y ambientes: aquello para lo que se creó Mirli.",
    },
    music: {
      label: "Música",
      blurb:
        "Texto a música, en parte condicionada por letra, y en parte capaz de alargar o volver a generar un clip que ya tienes.",
    },
    voice: {
      label: "Voz",
      blurb:
        "Texto a voz y conversión de voz. Aquí están las licencias más restrictivas del catálogo, y las preguntas sobre consentimiento más delicadas.",
    },
    utility: {
      label: "Utilidades",
      blurb: "No son generadores. Toman audio que ya tienes y lo separan en stems.",
    },
  },
  status: {
    optIn: {
      label: "Opcional",
      title: "Catalogado, pero oculto hasta que lo actives en Settings.",
    },
    verified: {
      label: "Probado aquí",
      title:
        "Alguien de aquí ha ejecutado este modelo de principio a fin con Mirli. No es una afirmación sobre su calidad ni su licencia.",
    },
    untested: {
      label: "Sin probar aquí",
      title: "Catalogado a partir de la ficha del modelo y del cargador, pero nunca ejecutado de principio a fin aquí.",
    },
  },
  licence: {
    yes: { label: "Uso comercial permitido", short: "Uso comercial" },
    conditional: { label: "Uso comercial con condiciones", short: "Con condiciones" },
    no: { label: "Solo uso no comercial", short: "No comercial" },
    unknown: { label: "Condiciones sin confirmar", short: "Sin confirmar" },
  },
  engine: {
    title: "Todos estos modelos funcionan con audio.cpp",
    about:
      "<repo>audio.cpp</repo> es un motor de inferencia en C++ basado en ggml (el equivalente de llama.cpp para audio) con backends para CUDA, HIP/ROCm, Metal, Vulkan y CPU. Tiene licencia Apache-2.0 y es un proyecto independiente sobre el que se construye Mirli.",
    noPython:
      "La consecuencia práctica es la razón de que esta lista sea como es: <strong>no hay Python en la inferencia</strong>. Ni una versión de torch fijada por modelo, ni un virtualenv por modelo, ni una wheel de CUDA que cuadrar con tu driver. Un binario nativo, un archivo GGUF cuantizado por modelo, y añadir un modelo es una entrada en el catálogo y no un nuevo árbol de dependencias. Por eso se puede mantener una lista tan larga.",
    github: "audio.cpp en GitHub",
    gguf: "Las conversiones GGUF en Hugging Face",
    howMirli: "Cómo lo usa Mirli",
  },
  licenceNote:
    "Los detalles de licencia de estas páginas son resúmenes de los documentos enlazados, revisados por última vez el {date}. No son asesoramiento legal, y Mirli no tiene relación con los autores de ningún modelo: los pesos se descargan desde Hugging Face con la cuenta y las condiciones del propio usuario. Los nombres de empresas y modelos identifican de quién es cada trabajo y pertenecen a sus dueños. El texto de la licencia enlazada es el que vale; antes de publicar nada, comprueba el uso comercial con él, modelo por modelo.",
  taglines: {
    "stable-audio-3-sfx":
      "El modelo de efectos de sonido por defecto: estéreo a 44.1 kHz, ocho pasos, unos 2.5 GB de VRAM.",
    "stable-audio-3-small-music":
      "El mismo cargador y el mismo consumo que el modelo de efectos, pero ajustado para música.",
    "ace-step":
      "Genera voces cantadas. Destilado para muestrear en pocos pasos, y el único de la lista que puede alargar, versionar y repintar.",
    "minimax-music3":
      "Condicionado por letra, unos 10 GB de VRAM, y el único que carga un paquete de cinco componentes.",
    "ace-step-base":
      "El modelo del que se destiló el turbo. Más lento, necesita más guía y tiene un techo de calidad más alto.",
    "ace-step-xl-turbo": "El tamaño XL de ACE-Step 1.5, todavía con ocho pasos por generación.",
    "stable-audio-3-medium":
      "El hermano de 2B de los modelos Small: el doble de VRAM, el mismo cargador, la misma licencia.",
    heartmula: "Generación de música con Apache-2.0. Aún no se ha ejecutado aquí.",
    "minimax-h3":
      "Unos 36 GB de VRAM, y una licencia que excluye expresamente a EE. UU., la UE, el Reino Unido y Corea del Sur.",
    "htdemucs-sep": "Cuatro stems: voz, batería, bajo y resto. Código MIT, pesos solo para investigación.",
    "bs-roformer-sep":
      "Código de referencia MIT. La licencia del checkpoint no está declarada en ninguna parte del proyecto original.",
    "mel-band-roformer-sep":
      "El hermano para separar voces. El autor lo marca como MIT, aunque solo en los metadatos del repositorio.",
    vibevoice: "Licencia MIT, hasta diez minutos de voz.",
    kokoro: "49 voces integradas, descarga de 190 MB, Apache-2.0. Sin clonación.",
    chatterbox: "MIT sin más: sin límite de ingresos y sin restricciones de acceso.",
    "fish-audio": "Solo investigación y uso no comercial. El uso comercial requiere un acuerdo por escrito.",
    "index-tts2":
      "El repositorio de Hugging Face no declara licencia. Da por hecho que se aplica el acuerdo de bilibili.",
    "index-tts2-5": "El uso comercial está permitido por debajo de 100 millones de usuarios mensuales o mil millones de RMB de ingresos.",
    "higgs-audio-tts":
      "No comercial por defecto, con una excepción que permite a los creadores monetizar si lo citan.",
    vevo2: "Código MIT, pesos CC-BY-NC-ND. Tú ejecutas los pesos, así que es no comercial.",
    "neutts-2e":
      "Dos fuentes dan dos licencias distintas. Esta página sigue la más estricta: un límite de ingresos de $5M.",
    "supertonic-3": "Unos 800 MB de VRAM, con licencia Open RAIL-M y sus restricciones de uso.",
    dramabox: "Unos 21 GB de VRAM, un límite de ingresos de $10M y resultados con los que no puedes entrenar.",
    omnivoice: "Código Apache-2.0, pesos CC-BY-NC. No comercial.",
    "seed-vc": "El único con copyleft de la lista: GPL-3.0 tanto en el código como en los pesos.",
    rvc: "MIT en el código y en los pesos. Los componentes incluidos no se han revisado por separado.",
    "miocodec-vc": "Unos 700 MB de VRAM. MIT. En origen, es un códec.",
    "confucius4-tts": "Apache-2.0, 14 idiomas, clonación de voz y ninguna cláusula de consentimiento.",
    "inflect-micro-v2": "9.36M de parámetros, unos 400 MB, una única voz sintética fija. Apache-2.0.",
    voxcpm2: "Apache-2.0 en pesos y código, y la ficha dice que el uso comercial está permitido.",
    "moss-tts-local": "La mitad de 4B de la pareja de OpenMOSS. Apache-2.0, unos 8.6 GB de VRAM.",
    "moss-tts-nano": "100M de parámetros, unos 600 MB de VRAM, la misma Apache-2.0 que su hermano de 4B.",
    miotts: "Apache-2.0 sobre una base Apache-2.0, así que no hereda restricciones.",
    "irodori-tts-500m-v3": "El Irodori compacto: MIT, unos 1.5 GB de VRAM.",
    "irodori-tts-600m-v3-voicedesign":
      "Describe la voz con palabras; no hace falta un clip. MIT, y con marca de agua.",
    "irodori-tts-v4-small": "El Irodori más reciente que incluimos. Su ficha remite a uno más nuevo.",
    "dots-tts-soar": "Apache-2.0 y sin restricciones de acceso, una de las tres variantes de dots.tts de aquí.",
    "dots-tts-mf": "Apache-2.0, con el texto de la licencia enlazado desde la ficha.",
    "dots-tts-edit": "Sus hermanos son Apache-2.0. Este declara 'other' y no nombra ninguna.",
    "qwen3-tts-0-6b-base": "El Qwen3 TTS pequeño. Apache-2.0, sin restricciones de acceso, unos 2.5 GB.",
    "qwen3-tts-1-7b-base": "El modelo base grande de Qwen3 TTS. Apache-2.0, sin restricciones de acceso, unos 3.3 GB.",
    "qwen3-tts-1-7b-customvoice":
      "Clona una voz a partir de una referencia. Apache-2.0, sin cláusula de consentimiento.",
    "qwen3-tts-1-7b-voicedesign": "Describe la voz con texto; sin clonación. Apache-2.0, sin restricciones de acceso.",
    "pocket-tts":
      "26 hablantes con nombre, pesos CC-BY-4.0 y una licencia aparte para cada voz.",
    "pocket-tts-german": "El paquete en alemán. La misma licencia de pesos, la misma salvedad por voz.",
    "pocket-tts-italian": "El paquete en italiano. La misma licencia de pesos, la misma salvedad por voz.",
    "pocket-tts-portuguese":
      "El paquete en portugués. La misma licencia de pesos, la misma salvedad por voz.",
    "pocket-tts-spanish": "El paquete en español. La misma licencia de pesos, la misma salvedad por voz.",
  },
};

export default models;

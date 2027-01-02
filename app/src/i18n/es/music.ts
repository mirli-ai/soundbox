import type { Messages } from "../en";

const music: Messages["music"] = {
  seo: {
    title: "Generador gratuito de música con IA: canciones e instrumentales | Mirli",
    description:
      "Crea instrumentales y canciones con letra a partir de un prompt de texto. Mirli es un generador de música con IA gratuito y de código abierto. Escucha {count} pistas completas, del country y el reguetón al K-pop y el drift phonk, con el prompt exacto detrás de cada una.",
    breadcrumb: "Música",
  },
  rail: {
    music: "Música",
    genres: "Géneros",
    links: {
      overview: "Resumen",
      library: "Biblioteca",
      craft: "Cómo escribir el prompt",
    },
    cta: {
      title: "Crea la tuya",
      body: "Puedes copiar, editar y volver a generar cualquier prompt de esta página.",
      action: "Abrir el generador",
    },
  },
  player: {
    play: "Reproducir {title}",
    pause: "Pausar {title}",
    copyCurrent: "Copiar el prompt de esta pista",
  },
  hero: {
    eyebrow: "Gratis · Código abierto · Funciona en tu equipo",
    title: "Generador gratuito de música con IA",
    lede:
      "Describe una pista y obtén un instrumental, o una canción completa que canta tu letra. Cada ejemplo incluye el prompt que lo creó.",
    generate: "Genera la tuya",
    browse: "Explorar la biblioteca",
  },
  listen: {
    title: "Escuchar",
    all: { one: "Ver {count} pista", other: "Ver las {count} pistas" },
    madeWith: "Creadas con {models}.",
  },
  genres: {
    title: "Explorar por género",
  },
  how: {
    title: "Cómo funciona",
    more: "Cómo escribir el prompt",
    steps: {
      describe: {
        label: "Descríbela",
        body: "Género, instrumentos, tempo y ambiente, con palabras sencillas.",
      },
      lyrics: {
        label: "Añade la letra",
        body: "Opcional. Marca la estrofa y el estribillo, y el modelo los canta.",
      },
      render: {
        label: "Genérala",
        body: "En tu propio equipo, gratis, sin cuenta y sin pagar por pista.",
      },
    },
  },
  faq: {
    title: "Preguntas",
    items: {
      free: {
        question: "¿De verdad es gratis?",
        answer:
          "Sí. Mirli tiene licencia MIT y los modelos de música funcionan en tu propio equipo, así que no hay cuenta, suscripción ni sistema de créditos.",
      },
      commercial: {
        question: "¿Puedo usar la música con fines comerciales?",
        answer:
          "Depende del modelo que la generó, y cada pista indica su modelo. ACE-Step 1.5 tiene licencia MIT, sin límite de ingresos. Stable Audio 3.0 Small Music es gratis para uso comercial por debajo de USD $1M de ingresos anuales.",
      },
      vocals: {
        question: "¿Puede cantar mi letra?",
        answer:
          "Sí. ACE-Step 1.5 y MiniMax-Music3 reciben una letra y la cantan. Las canciones de esta página se cantan en inglés, español, portugués y coreano.",
      },
      hardware: {
        question: "¿Qué hardware necesito?",
        answer:
          "Stable Audio 3.0 Small Music necesita unos 2.4 GB de memoria de video y ACE-Step 1.5 Turbo, unos 7.1 GB. Los modelos XL necesitan unos 14 GB. Todos los modelos también funcionan en el procesador, aunque más despacio.",
      },
    },
  },
  closing: {
    body: "La próxima, créala tú.",
    download: "Descargar Mirli",
  },
};

export default music;

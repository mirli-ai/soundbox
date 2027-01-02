import type { onboardingText } from "../../en/app/onboarding";
import type { TranslationOf } from "../../messages";

const onboarding: TranslationOf<typeof onboardingText> = {
  title: "Configurar Mirli",
  introSimple: "No hay nada que descargar: elige adónde se envían las generaciones.",
  introFull: "Unas pocas preguntas y la descarga sigue en segundo plano.",
  steps: {
    where: "Dónde funciona",
    connect: "Conectar",
    intent: "Qué creas",
    licence: "Licencia",
    models: "Modelos",
    extras: "Extras",
  },
  skip: "Omitir configuración",
  start: "Empezar",
  installAndStart: "Instalar y empezar",
  startWithNothing: "Empezar sin nada",
  downloading: "Descargando en segundo plano",
  downloadingHint: "Sigue el progreso en la página Modelos.",
  openModels: "Modelos",

  where: {
    intro:
      "Mirli puede ejecutar modelos en este equipo o enviar cada generación a modelos que funcionan en otro sitio.",
    foundGpu: "Se encontró {gpu}.",
    foundGpuWithMemory: "Se encontró {gpu} con {gb} GB de memoria de video.",
    here: "En este equipo",
    hereSuggested: "En este equipo (sugerido)",
    hereHint: "Gratis y privado. Descarga modelos de 1 a 10 GB y necesita una tarjeta gráfica potente.",
    elsewhere: "En otro sitio",
    elsewhereSuggested: "En otro sitio (sugerido)",
    elsewhereHint:
      "Sin descargas, en cualquier equipo. Usa un servidor tuyo o una API alojada con tu propia clave.",
    elsewhereHintWith:
      "Sin descargas, en cualquier equipo. Usa un servidor tuyo, una API alojada con tu propia clave o {option}.",
    changeLater: "Puedes cambiarlo cuando quieras en Ajustes → Configuración.",
  },

  connect: {
    add: "Añadir un endpoint",
    orAdd: "O añade un endpoint",
    hint: "Conecta Mirli a un servidor tuyo o a una API alojada como ElevenLabs o fal con tu propia clave. El proveedor te cobra cada generación. Tus prompts se envían a ese servicio.",
    setUp: "Configurar un endpoint",
  },

  intent: {
    intro:
      "Mirli ejecuta 46 modelos de pesos abiertos en tu propio equipo, y ninguno está todavía en tu disco. Elige qué quieres crear e instalaremos un modelo para cada cosa; puedes añadir el resto más adelante.",
    many: "Elige todo lo que quieras.",
    labels: { sfx: "Efectos de sonido", music: "Música", voice: "Voz y voces" },
    hints: {
      sfx: "Foley, impactos, clics de interfaz, ambientes",
      music: "Pistas instrumentales, bucles, canciones cantadas",
      voice: "Narración, frases de personajes, voces clonadas",
    },
  },

  usage: {
    intro:
      "Los modelos tienen licencias distintas, y algunas prohíben vender lo que producen. Dinos una vez qué vas a hacer y solo recomendaremos modelos que encajen.",
    personal: "Proyectos personales",
    personalHint: "Aprender, experimentar, cosas que no vendes. Puedes usar cualquier modelo.",
    commercial: "Algo que voy a vender o publicar",
    commercialHint:
      "Un juego, el video de un cliente, cualquier cosa comercial. Omitiremos los modelos que lo prohíben.",
    note: "Esto solo orienta lo que sugerimos; después puedes instalar cualquier modelo desde la página Modelos.",
  },

  models: {
    intro:
      "Un modelo para cada cosa, elegido según tu licencia y tu hardware. Se descargan en segundo plano: puedes cerrar esto y empezar a explorar.",
    hardwareGpu: "{gpu} · {gb} GB de VRAM: la selección está ajustada para que quepa.",
    hardwareOther: "Funciona en {device}: la selección usa la opción más ligera.",
    model: "Modelo",
    install: {
      sfx: "Instalar un modelo de efectos de sonido",
      music: "Instalar un modelo de música",
      voice: "Instalar un modelo de voz",
    },
    noneFit:
      "Ahora mismo nada del catálogo encaja con esa respuesta. La página Modelos los muestra todos, con su licencia.",
    reasons: {
      installed: "Ya está en tu equipo: no hay nada que descargar.",
      licence: "{licence}: puedes vender lo que crees con él.",
      lightest: "La opción más ligera, así que funciona sin GPU.",
      fitsNamed: "Unos {gb} GB de VRAM: cabe con holgura en tu {gpu}.",
      fits: "Unos {gb} GB de VRAM: cabe con holgura en tu GPU.",
    },
  },

  extras: {
    intro:
      "Dos cosas que Mirli puede hacer con una descarga más cada una. Ambas son opcionales y funcionan en local, como todo lo demás.",
    assistant: "Asistente de prompts",
    assistantHint:
      "Convierte “sonido de miedo” en un prompt al que estos modelos responden de verdad, escribe letras y contesta en el chat de Studio.",
    artwork: "Ilustraciones",
    artworkHint:
      "Portadas para las pistas que creas y avatares para las voces que guardas, dibujados por un modelo de imagen local y pequeño.",
    downloaded: "Ya descargado",
    downloads: "Descarga {size}",
    extraDownload: "Descarga adicional",
    later: "Puedes activar cualquiera de los dos más adelante en Ajustes.",
  },
};

export default onboarding;

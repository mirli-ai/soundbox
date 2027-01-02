import type { Messages } from "../en";

const tracks: Messages["tracks"] = {
  player: {
    position: "Posición",
    positionValue: "{time} de {duration}",
    play: "Reproducir {title}",
    pause: "Pausar {title}",
    nowPlaying: "Reproduciendo",
    closePlayer: "Cerrar el reproductor",
    previous: "Anterior",
    next: "Siguiente",
  },
  rail: {
    label: "En esta página",
  },
  shelf: {
    back: "Desplazar hacia atrás",
    forward: "Desplazar hacia adelante",
    backNamed: "Desplazar {title} hacia atrás",
    forwardNamed: "Desplazar {title} hacia adelante",
  },
  voices: {
    search: "Buscar voces",
    filters: "Filtros",
    count: "{shown} de {total} voces",
    none: "No hay voces que coincidan",
    clear: "Borrar filtros",
  },
  samples: {
    placeholder: "Provisional",
    placeholderLog: "provisional",
    placeholderNote: "No lo ha generado un modelo.",
    otherModel: "Escuchar {title} con otro modelo",
    copyPrompt: "Copiar prompt",
    download: "Descargar {title}",
    filter: "Filtrar muestras ({count})",
    filterLabel: "Filtrar muestras",
    byModel: "Por modelo",
    allModels: "Todos los modelos",
    comparedOne:
      "Uno de los prompts de aquí está generado con más de un modelo. Cambia de modelo debajo del prompt para escuchar las mismas palabras con otro.",
    comparedMany:
      "Prompts generados con más de un modelo: {count}. Cambia de modelo debajo de cada prompt para escuchar las mismas palabras con otro.",
    showMore: "Mostrar {count} más",
    none: "Ninguna muestra de esta colección coincide. Cada prompt de la página es un punto de partida: cambia una palabra y genera el que de verdad necesitas.",
  },
};

export default tracks;

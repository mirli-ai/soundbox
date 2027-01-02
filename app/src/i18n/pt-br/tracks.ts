import type { Messages } from "../en";

const tracks: Messages["tracks"] = {
  player: {
    position: "Posição",
    positionValue: "{time} de {duration}",
    play: "Tocar {title}",
    pause: "Pausar {title}",
    nowPlaying: "Tocando agora",
    closePlayer: "Fechar o player",
    previous: "Anterior",
    next: "Próxima",
  },
  rail: {
    label: "Nesta página",
  },
  shelf: {
    back: "Rolar para trás",
    forward: "Rolar para a frente",
    backNamed: "Rolar {title} para trás",
    forwardNamed: "Rolar {title} para a frente",
  },
  voices: {
    search: "Buscar vozes",
    filters: "Filtros",
    count: "{shown} de {total} vozes",
    none: "Nenhuma voz encontrada",
    clear: "Limpar filtros",
  },
  samples: {
    placeholder: "Provisório",
    placeholderLog: "provisório",
    placeholderNote: "Não foi gerado por um modelo.",
    otherModel: "Ouvir {title} em outro modelo",
    copyPrompt: "Copiar prompt",
    download: "Baixar {title}",
    filter: "Filtrar amostras ({count})",
    filterLabel: "Filtrar amostras",
    byModel: "Por modelo",
    allModels: "Todos os modelos",
    comparedOne:
      "Um dos prompts daqui foi gerado em mais de um modelo. Troque o modelo abaixo do prompt para ouvir as mesmas palavras em outro modelo.",
    comparedMany:
      "{count} prompts daqui foram gerados em mais de um modelo. Troque o modelo abaixo do prompt para ouvir as mesmas palavras em outro modelo.",
    showMore: "Mostrar mais {count}",
    none: "Nenhuma amostra desta coleção corresponde a isso. Cada prompt da página é um ponto de partida: troque uma palavra e gere o som de que você realmente precisa.",
  },
};

export default tracks;

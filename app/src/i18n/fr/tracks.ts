import type { Messages } from "../en";

const tracks: Messages["tracks"] = {
  player: {
    position: "Position",
    positionValue: "{time} sur {duration}",
    play: "Lire {title}",
    pause: "Mettre {title} en pause",
    nowPlaying: "En cours de lecture",
    closePlayer: "Fermer le lecteur",
    previous: "Précédent",
    next: "Suivant",
  },
  rail: {
    label: "Sur cette page",
  },
  shelf: {
    back: "Défiler vers l'arrière",
    forward: "Défiler vers l'avant",
    backNamed: "Faire défiler {title} vers l'arrière",
    forwardNamed: "Faire défiler {title} vers l'avant",
  },
  voices: {
    search: "Rechercher une voix",
    filters: "Filtres",
    count: "{shown} voix sur {total}",
    none: "Aucune voix ne correspond",
    clear: "Effacer les filtres",
  },
  samples: {
    placeholder: "Provisoire",
    placeholderLog: "provisoire",
    placeholderNote: "Ce n'est pas un rendu de modèle.",
    otherModel: "Écouter {title} sur un autre modèle",
    copyPrompt: "Copier le prompt",
    download: "Télécharger {title}",
    filter: "Filtrer les extraits ({count})",
    filterLabel: "Filtrer les extraits",
    byModel: "Par modèle",
    allModels: "Tous les modèles",
    comparedOne:
      "Un prompt de cette page est rendu sur plusieurs modèles. Utilisez le sélecteur sous le prompt pour entendre les mêmes mots sur un autre modèle.",
    comparedMany:
      "{count} prompts de cette page sont rendus sur plusieurs modèles. Utilisez le sélecteur sous le prompt pour entendre les mêmes mots sur un autre modèle.",
    showMore: "Afficher {count} de plus",
    none: "Aucun extrait de cette collection ne correspond. Chaque prompt de la page est un point de départ : changez un mot et générez celui dont vous avez vraiment besoin.",
  },
};

export default tracks;

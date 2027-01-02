import type { Messages } from "../en";

const music: Messages["music"] = {
  seo: {
    title: "Générateur de musique IA gratuit : chansons et instrumentaux | Mirli",
    description:
      "Créez des instrumentaux et des chansons avec paroles à partir d'un prompt texte. Mirli est un générateur de musique IA gratuit et open source. Écoutez {count} morceaux complets, de la country et du reggaeton à la K-pop et au drift phonk, avec le prompt exact derrière chacun.",
    breadcrumb: "Musique",
  },
  rail: {
    music: "Musique",
    genres: "Genres",
    links: {
      overview: "Vue d'ensemble",
      library: "Bibliothèque",
      craft: "Rédiger le prompt",
    },
    cta: {
      title: "Créez le vôtre",
      body: "Chaque prompt de cette page est à vous : copiez-le, modifiez-le et relancez le rendu.",
      action: "Ouvrir le générateur",
    },
  },
  player: {
    play: "Lire {title}",
    pause: "Mettre {title} en pause",
    copyCurrent: "Copier le prompt de ce morceau",
  },
  hero: {
    eyebrow: "Gratuit · Open source · Tourne sur votre machine",
    title: "Générateur de musique IA gratuit",
    lede:
      "Décrivez un morceau et obtenez un instrumental, ou une chanson complète qui chante vos paroles. Chaque exemple est accompagné du prompt qui l'a créé.",
    generate: "Générer le vôtre",
    browse: "Parcourir la bibliothèque",
  },
  listen: {
    title: "Écouter",
    all: { one: "Voir {count} morceau", other: "Voir les {count} morceaux" },
    madeWith: "Créés avec {models}.",
  },
  genres: {
    title: "Parcourir par genre",
  },
  how: {
    title: "Comment ça marche",
    more: "Rédiger le prompt",
    steps: {
      describe: {
        label: "Décrivez-le",
        body: "Genre, instruments, tempo et ambiance, avec des mots simples.",
      },
      lyrics: {
        label: "Ajoutez des paroles",
        body: "Facultatif. Balisez le couplet et le refrain, et le modèle les chante.",
      },
      render: {
        label: "Lancez le rendu",
        body: "Sur votre propre machine, gratuitement, sans compte ni facturation au morceau.",
      },
    },
  },
  faq: {
    title: "Questions",
    items: {
      free: {
        question: "C'est vraiment gratuit ?",
        answer:
          "Oui. Mirli est sous licence MIT et les modèles de musique tournent sur votre propre machine : pas de compte, pas d'abonnement, pas de système de crédits.",
      },
      commercial: {
        question: "Puis-je utiliser la musique à des fins commerciales ?",
        answer:
          "Cela dépend du modèle qui l'a générée, et chaque morceau indique son modèle. ACE-Step 1.5 est sous licence MIT, sans plafond de chiffre d'affaires. Stable Audio 3.0 Small Music est gratuit pour un usage commercial en dessous de USD $1M de chiffre d'affaires annuel.",
      },
      vocals: {
        question: "Peut-il chanter mes paroles ?",
        answer:
          "Oui. ACE-Step 1.5 et MiniMax-Music3 prennent une feuille de paroles et la chantent. Les chansons de cette page sont chantées en anglais, en espagnol, en portugais et en coréen.",
      },
      hardware: {
        question: "De quel matériel ai-je besoin ?",
        answer:
          "Stable Audio 3.0 Small Music demande environ 2,4 Go de mémoire vidéo, et ACE-Step 1.5 Turbo environ 7,1 Go. Les modèles XL demandent environ 14 Go. Tous les modèles tournent aussi sur le processeur, plus lentement.",
      },
    },
  },
  closing: {
    body: "À vous de créer le prochain.",
    download: "Télécharger Mirli",
  },
};

export default music;

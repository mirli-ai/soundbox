import type { Messages } from "../en";

const home: Messages["home"] = {
  seo: {
    title:
      "Mirli : alternative locale et gratuite à ElevenLabs et Suno pour les effets sonores, la musique et les voix par IA",
    description:
      "Alternative gratuite et open source à ElevenLabs et Suno qui tourne sur votre propre GPU : effets sonores par IA, musique avec paroles, synthèse vocale et clonage de voix. Sans compte, sans crédits, fonctionne hors ligne, avec un serveur MCP pour Claude Code et Cursor.",
  },
  hero: {
    title: "Créez de la musique, des sons et des voix par IA",
    lede: "Utilisez des modèles ouverts dans votre navigateur, sans compte ni crédits.",
    tryWeb: "Essayer en ligne",
    desktop: "Télécharger Mirli",
    stars: { one: "{count} étoile GitHub", other: "{count} étoiles GitHub" },
    platforms: "Windows, macOS, Linux",
  },
  makes: {
    /** Screen-reader heading for the section; the visible text is `line`. */
    title: "Effets sonores, musique et voix par IA",
    line: "Effets sonores, musique et voix par IA, créés sur votre propre ordinateur.",
    /** The first three link to their pages; the rest are plain facts. */
    chips: {
      sfx: "Effets sonores",
      music: "Musique",
      voices: "Voix",
      audiobooks: "Livres audio",
      gpu: "Tourne sur votre GPU",
      offline: "Fonctionne hors ligne",
      openSource: "Open source",
    },
  },
  studio: {
    eyebrow: "Studio",
    title: "Assemblez tout sur une seule timeline",
    body: "Placez effets sonores, musique et répliques sur une timeline multipiste, ajoutez des effets et mixez le tout en un seul fichier.",
    cta: "Découvrir le studio",
  },
  agents: {
    eyebrow: "Pour les agents",
    title: "Laissez votre agent de code créer les sons",
    body: "Mirli fait tourner un serveur MCP : Claude Code, Cursor ou n'importe quel client MCP peut générer de l'audio et déposer les fichiers directement dans votre projet. Lancez l'application, puis exécutez :",
    connect: "Connecter un agent",
    reference: "Référence de l'API et du MCP",
    skills: "Ou confiez-lui tout le travail. Mirli fournit trois skills d'agent pour Claude Code : une phrase comme « ajoute du son à mon jeu » vous donne la liste des sons nécessaires, chacun généré et branché. Vous relisez ce qu'il a fait. <watch>Regardez Claude Code le faire dans un jeu Godot</watch>.",
  },
  compare: {
    eyebrow: "Comparatif",
    title: "Mirli ou un service hébergé",
    body: "Les modèles ouverts sacrifient un peu de régularité au profit de la maîtrise.",
    hosted: "Hébergé (ElevenLabs, Suno et autres)",
    rows: {
      runsOn: ["Fonctionne sur", "Leurs GPU", "Votre machine"],
      cost: ["Coût", "Abonnement ou crédits", "Votre électricité"],
      models: ["Modèles", "Fermés, optimisés, réguliers", "Poids ouverts ; la qualité varie selon le modèle"],
      rights: [
        "Droits sur les sons créés",
        "Leurs conditions d'utilisation",
        "La licence du modèle qui les a créés, affichée d'emblée",
      ],
      offline: ["Hors ligne", "Non", "Oui, une fois les poids téléchargés"],
      source: ["Code source", "Fermé", "MIT"],
    },
    note: "Les services hébergés diffèrent et changent leurs conditions : cette comparaison reste donc générale. Si vous voulez une seule voix bien réglée sans rien installer, un service hébergé vous conviendra mieux.",
  },
  faq: {
    eyebrow: "FAQ",
    title: "Questions",
    more: "Plus d'informations dans la <docs>documentation</docs> et sur la <models>page des modèles</models>.",
    items: {
      free: {
        question: "C'est vraiment gratuit ?",
        answer:
          "L'application est sous licence MIT. Pas de compte, pas de compteur de crédits. Les poids des modèles sont à part : chacun a sa propre licence, plusieurs interdisent l'usage commercial, et la licence s'affiche avant que vous ne téléchargiez un modèle.",
      },
      gpu: {
        question: "Ai-je besoin d'un GPU ?",
        answer:
          "Quelques Go de VRAM suffisent pour les modèles vérifiés, et MiniMax Music 3 demande environ 10 Go. Sans GPU dédié, ça fonctionne quand même, mais lentement : un extrait qui prend quelques secondes sur un GPU prend plusieurs minutes sur le CPU.",
      },
      offline: {
        question: "Est-ce que ça fonctionne hors ligne ?",
        answer:
          "Oui, une fois les poids téléchargés. La génération se fait sur votre machine et rien n'est envoyé en ligne. La seule requête que l'application fait d'elle-même est une recherche quotidienne de nouvelle version, qui n'envoie que la version et la plateforme. Vous pouvez la désactiver dans Settings.",
      },
      commercial: {
        question: "Puis-je utiliser ce qu'il crée dans un projet commercial ?",
        answer:
          "C'est la licence du modèle qui a créé le son qui en décide, pas l'application. La page Models affiche chaque licence avant le téléchargement, et tout modèle dont la licence n'a pas pu être établie est traité comme non commercial. Ceci n'est pas un conseil juridique : lisez la licence avant de publier.",
      },
      mac: {
        question: "Est-ce que ça tourne sur Mac ?",
        answer:
          "Il existe des installateurs pour les Mac Apple silicon et Intel, ainsi que pour Windows 10 et 11. Il y a aussi des installateurs Linux, en AppImage ou en .deb.",
      },
      models: {
        question: "Quels modèles fait-il tourner ?",
        answer:
          "Quatre sont vérifiés de bout en bout et activés par défaut : Stable Audio 3.0 SFX, Stable Audio 3.0 Small Music, ACE-Step 1.5 Turbo et MiniMax Music 3. 63 autres peuvent être activés depuis la page Models, et la licence de chacun s'affiche avant son téléchargement.",
      },
      renamed: {
        question: "Ça ne s'appelait pas Soundbox ?",
        answer:
          "Si. Mirli, c'est l'ancien Soundbox : la même application sous un nouveau nom. Les installations, réglages et bibliothèques existants continuent comme avant, et la commande soundbox, les outils MCP soundbox.* et le dépôt GitHub gardent l'ancien nom pour l'instant.",
      },
    },
  },
  download: {
    eyebrow: "Téléchargement",
    title: "Télécharger Mirli",
    body: "Un seul installateur pour Windows ou macOS. Les modèles se téléchargent dans l'application la première fois que vous en choisissez un. Les builds ne sont pas encore signés : au premier lancement, il vous sera demandé de confirmer.",
    agentLabel: "Ou laissez votre agent l'installer",
    agentPrompt: "Installez Mirli sur cette machine et vérifiez qu'il fonctionne, en suivant",
    readme: "Lire le README",
    guide: "Guide d'installation",
  },
  cloud: {
    eyebrow: "Mirli Cloud · Bientôt disponible",
    title: "Pas de carte graphique ? Utilisez Mirli Cloud",
    body: "Les modèles, exécutés pour vous. Créez effets sonores, musique et voix depuis votre navigateur ou l'application Mirli, et ne payez que ce que vous créez. Inscrivez-vous sur la liste d'attente : nous vous enverrons un seul e-mail, à l'ouverture.",
    cta: "Rejoindre la liste d'attente",
  },
  footer: {
    licenceLead: "Mirli est sous licence MIT. Les poids des modèles, non.",
    licence:
      "Chaque modèle a sa propre licence et plusieurs interdisent l'usage commercial. Mirli télécharge les poids depuis Hugging Face à votre demande et ne les redistribue pas. Ce que vous pouvez faire d'un son généré dépend de la licence du modèle qui l'a produit.",
    label: "Pied de page",
    elsewhere: "Ailleurs",
    waitlist: "Liste d'attente Mirli Cloud",
    models: "Modèles et licences",
    api: "API et MCP",
    press: "Kit presse",
    investors: "Investisseurs",
    privacy: "Confidentialité",
    install: "Installation",
    guides: "Guides",
    elevenlabs: "Alternative à ElevenLabs",
    suno: "Alternative à Suno",
    sfx: "Générateur d'effets sonores",
    gameAudio: "Audio pour le jeu vidéo",
    games: "Audio gratuit pour jeux vidéo",
    voiceovers: "Synthèse vocale et clonage",
    languages: "Langues",
  },
};

export default home;

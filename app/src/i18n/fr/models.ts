import type { Messages } from "../en";

const models: Messages["models"] = {
  seo: {
    title: "Modèles audio à poids ouverts : caractéristiques et licences | Mirli",
    description:
      "{total} modèles audio à poids ouverts pour les effets sonores, la musique, la voix et la séparation de stems, exécutés en local via audio.cpp, sans Python. Ce que dit la licence de chacun, avec les sources.",
  },
  title: "Tous les modèles que Mirli peut faire tourner",
  lede: "Mirli n'entraîne pas de modèles. Il fait tourner sur votre propre machine, via audio.cpp, {total} modèles à poids ouverts créés par d'autres (effets sonores, musique, voix et séparation de stems). Cette page consigne ce qu'a révélé la lecture de la licence de chacun, avec un lien vers chaque source consultée.",
  stats: {
    total: "modèles au catalogue",
    listed: "activés par défaut ; les autres sont optionnels",
    nonCommercial: "non commerciaux : vous ne pouvez pas vendre ce qu'ils créent",
    unconfirmed: "avec une licence non confirmée",
  },
  install: "Installer Mirli",
  whatIs: "Ce qu'est Mirli",
  footer:
    "Catégories : {categories}. Chaque fiche renvoie au dépôt et à la licence du modèle. Vérifiez ces sources primaires avant de vous fier à un résumé de cette page.",
  categories: {
    sfx: {
      label: "Effets sonores",
      blurb: "Texte vers audio pour le bruitage, les impacts, les ambiances : ce pour quoi Mirli a été conçu.",
    },
    music: {
      label: "Musique",
      blurb:
        "Texte vers musique, parfois guidé par des paroles, parfois capable de prolonger ou de régénérer un extrait existant.",
    },
    voice: {
      label: "Voix",
      blurb:
        "Synthèse vocale et conversion de voix. Les licences y sont les plus restrictives du catalogue, et les questions de consentement les plus délicates.",
    },
    utility: {
      label: "Utilitaires",
      blurb: "Pas des générateurs. Ils prennent un audio existant et le séparent en stems.",
    },
  },
  status: {
    optIn: {
      label: "Optionnel",
      title: "Catalogué mais masqué jusqu'à ce que vous l'activiez dans Settings.",
    },
    verified: {
      label: "Testé ici",
      title:
        "Quelqu'un ici a fait tourner ce modèle de bout en bout dans Mirli. Ce n'est une garantie ni de qualité ni de licence.",
    },
    untested: {
      label: "Non testé ici",
      title: "Catalogué à partir de la fiche du modèle et du chargeur, mais jamais exécuté de bout en bout ici.",
    },
  },
  licence: {
    yes: { label: "Usage commercial autorisé", short: "Commercial OK" },
    conditional: { label: "Usage commercial : sous conditions", short: "Sous conditions" },
    no: { label: "Usage non commercial uniquement", short: "Non commercial" },
    unknown: { label: "Conditions non confirmées", short: "Non confirmé" },
  },
  engine: {
    title: "Tous ces modèles tournent via audio.cpp",
    about:
      "<repo>audio.cpp</repo> est un moteur d'inférence C++ basé sur ggml (l'équivalent audio de llama.cpp) avec des backends CUDA, HIP/ROCm, Metal, Vulkan et CPU. Sous licence Apache-2.0, c'est un projet indépendant sur lequel Mirli s'appuie.",
    noPython:
      "La conséquence pratique explique à elle seule l'allure de cette liste : <strong>il n'y a pas de Python dans le chemin d'inférence</strong>. Pas de version de torch épinglée par modèle, pas de virtualenv par modèle, pas de wheel CUDA à accorder à votre pilote. Un binaire natif, un fichier GGUF quantifié par modèle, et ajouter un modèle revient à ajouter une entrée au catalogue plutôt qu'un nouvel arbre de dépendances. C'est pour cela qu'une liste aussi longue reste maintenable.",
    github: "audio.cpp sur GitHub",
    gguf: "Les conversions GGUF sur Hugging Face",
    howMirli: "Comment Mirli le pilote",
  },
  licenceNote:
    "Les informations de licence de ces pages résument les documents sources liés, vérifiés pour la dernière fois le {date}. Ce ne sont pas des conseils juridiques, et Mirli n'est affilié aux auteurs d'aucun modèle : les poids se téléchargent depuis Hugging Face sous le compte et les conditions de l'utilisateur. Les noms d'entreprises et de modèles indiquent à qui revient le travail et appartiennent à leurs propriétaires. Le texte de licence lié fait foi ; l'usage commercial doit être vérifié par rapport à lui, modèle par modèle, avant toute publication.",
  taglines: {
    "stable-audio-3-sfx":
      "Le modèle d'effets sonores par défaut : stéréo 44,1 kHz, huit étapes, environ 2,5 Go de VRAM.",
    "stable-audio-3-small-music":
      "Même chargeur et même empreinte que le modèle SFX, mais affiné pour la musique.",
    "ace-step":
      "Génère des voix chantées. Distillé pour un échantillonnage en peu d'étapes, et seul modèle de la liste capable de prolonger, de reprendre et de retoucher un passage.",
    "minimax-music3":
      "Guidé par des paroles, ~10 Go de VRAM, et seule entrée qui charge un ensemble de cinq composants.",
    "ace-step-base":
      "Le modèle dont le turbo est distillé. Plus lent, demande un guidage plus fort, plafond de qualité plus élevé.",
    "ace-step-xl-turbo": "La taille XL d'ACE-Step 1.5, toujours huit étapes par rendu.",
    "stable-audio-3-medium":
      "Le grand frère 2B des modèles Small : deux fois plus de VRAM, même chargeur, même licence.",
    heartmula: "Génération musicale sous Apache-2.0. Pas encore testé ici.",
    "minimax-h3":
      "~36 Go de VRAM, et une licence qui exclut nommément les États-Unis, l'UE, le Royaume-Uni et la Corée du Sud.",
    "htdemucs-sep": "Quatre stems : voix, batterie, basse, reste. Code MIT, poids réservés à la recherche.",
    "bs-roformer-sep":
      "Code de référence MIT. La licence du checkpoint n'est déclarée nulle part en amont.",
    "mel-band-roformer-sep":
      "Le cousin dédié à la séparation des voix. Marqué MIT par l'auteur, mais seulement dans les métadonnées du dépôt.",
    vibevoice: "Sous licence MIT, jusqu'à dix minutes de parole.",
    kokoro: "49 voix intégrées, 190 Mo à télécharger, Apache-2.0. Pas de clonage.",
    chatterbox: "MIT pur et simple, sans plafond de revenus ni accès restreint.",
    "fish-audio": "Recherche et usage non commercial uniquement. L'usage commercial exige un accord écrit.",
    "index-tts2":
      "Le dépôt Hugging Face ne déclare aucune licence. Partez du principe que l'accord de bilibili s'applique.",
    "index-tts2-5": "Usage commercial autorisé en dessous de 100 millions d'utilisateurs mensuels ou de 1 milliard de RMB de chiffre d'affaires.",
    "higgs-audio-tts":
      "Non commercial par défaut, avec une exception qui permet aux créateurs de monétiser s'ils le créditent.",
    vevo2: "Code MIT, poids CC-BY-NC-ND. Ce sont les poids que vous exécutez : c'est donc non commercial.",
    "neutts-2e":
      "Deux sources donnent deux licences différentes. Cette page suit la plus stricte : un plafond de revenus de 5 millions de dollars.",
    "supertonic-3": "~800 Mo de VRAM, sous licence Open RAIL-M avec ses restrictions d'usage.",
    dramabox: "~21 Go de VRAM, un plafond de revenus de 10 millions de dollars, et des sorties sur lesquelles vous ne pouvez pas entraîner de modèle.",
    omnivoice: "Code Apache-2.0, poids CC-BY-NC. Non commercial.",
    "seed-vc": "La seule entrée copyleft ici : GPL-3.0 sur le code comme sur les poids.",
    rvc: "MIT sur le code et sur les poids. Composants inclus non vérifiés séparément.",
    "miocodec-vc": "~700 Mo de VRAM. MIT. À l'origine, c'est un codec.",
    "confucius4-tts": "Apache-2.0, 14 langues, clonage de voix, et aucune clause de consentement.",
    "inflect-micro-v2": "9,36 M de paramètres, ~400 Mo, une seule voix synthétique fixe. Apache-2.0.",
    voxcpm2: "Apache-2.0 sur les poids et le code, et la fiche indique que l'usage commercial est autorisé.",
    "moss-tts-local": "La moitié 4B du duo d'OpenMOSS. Apache-2.0, ~8,6 Go de VRAM.",
    "moss-tts-nano": "100 M de paramètres, ~600 Mo de VRAM, même licence Apache-2.0 que son grand frère 4B.",
    miotts: "Apache-2.0 sur une base Apache-2.0 : aucune restriction héritée.",
    "irodori-tts-500m-v3": "L'Irodori compact : MIT, ~1,5 Go de VRAM.",
    "irodori-tts-600m-v3-voicedesign":
      "Décrivez la voix avec des mots, sans extrait. MIT, avec filigrane audio.",
    "irodori-tts-v4-small": "Le plus récent des Irodori proposés ici. Sa fiche renvoie vers un modèle plus récent.",
    "dots-tts-soar": "Apache-2.0 et sans accès restreint, l'une des trois variantes de dots.tts proposées ici.",
    "dots-tts-mf": "Apache-2.0, avec le texte de la licence lié depuis la fiche.",
    "dots-tts-edit": "Ses frères sont sous Apache-2.0. Celui-ci déclare « other » sans rien préciser.",
    "qwen3-tts-0-6b-base": "Le petit Qwen3 TTS. Apache-2.0, sans accès restreint, ~2,5 Go.",
    "qwen3-tts-1-7b-base": "Le plus grand modèle de base Qwen3 TTS. Apache-2.0, sans accès restreint, ~3,3 Go.",
    "qwen3-tts-1-7b-customvoice":
      "Clone une voix à partir d'une référence. Apache-2.0, sans clause de consentement.",
    "qwen3-tts-1-7b-voicedesign": "Décrivez la voix par écrit ; pas de clonage. Apache-2.0, sans accès restreint.",
    "pocket-tts":
      "26 voix nommées, poids CC-BY-4.0, et une licence distincte pour chaque voix.",
    "pocket-tts-german": "Le pack allemand. Même licence de poids, même réserve voix par voix.",
    "pocket-tts-italian": "Le pack italien. Même licence de poids, même réserve voix par voix.",
    "pocket-tts-portuguese":
      "Le pack portugais. Même licence de poids, même réserve voix par voix.",
    "pocket-tts-spanish": "Le pack espagnol. Même licence de poids, même réserve voix par voix.",
  },
};

export default models;

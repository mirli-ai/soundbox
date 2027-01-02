/** Strings for the feature pages (site/src/features/). */
export default {
  shared: {
    next: "Arrive dans la prochaine version",
    notYet: "Le téléchargement actuel ne l'inclut pas encore.",
    guide: "Lire le guide",
    questions: "Questions",
    more: "Plus",
    loading: "Chargement",
    failed: "Le son n'a pas pu être chargé. Réessayez.",
  },
  voiceDesign: {
    link: "Décrire une voix",
    seo: {
      title: "Créer une voix par IA : décrivez-la, écoutez-la | Mirli",
      description:
        "Écrivez à quoi la voix doit ressembler et écoutez trois voix qui conviennent. Gardez celle qui vous plaît et utilisez-la partout dans Mirli. Gratuit, open source, sur votre ordinateur.",
    },
    title: "Décrivez une voix",
    lede: "Écrivez à quoi la voix doit ressembler. Mirli lit une phrase avec trois voix différentes, et vous gardez celle qui vous plaît.",
    demo: "Cinq voix que nous avons demandées",
    takes: "Une description, trois prises",
    take: "Prise {n}",
    note: "Ce sont de vraies prises de VoxCPM2. Pour chaque description, nous en avons choisi une sur trois et égalisé le volume.",
    steps: {
      title: "Comment faire",
      items: [
        "Dans Voice Lab, ouvrez Describe et écrivez l'âge, la hauteur, le débit et l'humeur que vous voulez.",
        "Écoutez les trois prises. Si aucune ne convient, changez un mot et recommencez.",
        "Donnez un nom à celle qui vous plaît et enregistrez-la. Vous pourrez la choisir partout où Mirli demande une voix.",
      ],
    },
    questions: [
      {
        question: "Quels modèles savent le faire ?",
        answer:
          "Celui que nous avons testé est VoxCPM2. Il parle 30 langues et continue de lire avec la voix qu'il a créée. Qwen3 TTS VoiceDesign couvre 10 langues, et les modèles Irodori VoiceDesign sont faits pour le japonais.",
      },
      {
        question: "Puis-je utiliser la voix dans quelque chose que je vends ?",
        answer: "Avec VoxCPM2, oui. Il est sous licence Apache 2.0, qui autorise l'usage commercial. Les autres modèles ont leurs propres conditions, indiquées sur leur page.",
      },
      {
        question: "Mon agent de code peut-il le faire ?",
        answer: "Oui. C'est l'outil mirli.design_voice en MCP, ou POST /api/voices/design si vous écrivez votre propre code.",
      },
    ],
    links: { voices: "Écouter les voix intégrées" },
  },
  loops: {
    link: "Boucles sans coupure",
    seo: {
      title: "Boucles sans coupure pour bruitages et ambiances | Mirli",
      description:
        "Créez des sons de pluie, de moteur et de pièce qui se répètent sans coupure. Comparez une boucle à une prise ordinaire, puis créez les vôtres gratuitement sur votre ordinateur.",
    },
    title: "Des boucles sans coupure",
    lede: "La pluie, un moteur, un feu dans la pièce d'à côté. Activez Loop et la fin du son rejoint le début : il peut tourner aussi longtemps qu'il le faut.",
    demo: {
      sound: "Son",
      setting: "Réglage de boucle",
      on: "Loop activé",
      off: "Loop désactivé",
    },
    sounds: {
      campfire: "Feu de camp",
      engine: "Salle des machines",
      rain: "Pluie",
      cave: "Grotte",
    },
    note: "Le même prompt dans les deux cas, et les deux en répétition. Avec Loop désactivé, on entend le son s'éteindre puis repartir.",
    steps: {
      title: "Comment faire",
      items: [
        "Ouvrez l'onglet SFX et décrivez un son continu, comme le vent ou une machine.",
        "Réglez une durée de 2 secondes ou plus, puis cliquez sur Loop.",
        "Générez-le, puis cliquez sur Repeat this sound dans le lecteur pour l'entendre tourner.",
      ],
    },
    questions: [
      {
        question: "Est-ce que ça bouclera dans mon moteur de jeu ?",
        answer:
          "Le fichier WAV contient ses points de boucle, et les moteurs qui les lisent le mettent en boucle à l'import. Dans Godot 4, laissez Loop Mode sur Detect From WAV à l'import.",
      },
      {
        question: "Pourquoi ma boucle n'a-t-elle pas la durée demandée ?",
        answer: "Mirli cherche l'endroit où la fin rejoint le mieux le début, et la boucle peut donc être un peu plus courte ou plus longue. Ici, nous avons demandé 8 secondes de pluie et obtenu 7.",
      },
      {
        question: "Puis-je mettre en boucle un son que j'ai déjà ?",
        answer: "Oui. Glissez sur la forme d'onde et cliquez sur Set loop pour marquer la partie qui se répète. Cela ne fait que la marquer. Le raccord n'est pas adouci.",
      },
    ],
    links: { sfx: "Parcourir les effets sonores", library: "Bibliothèque de sons gratuite" },
  },
  mastering: {
    link: "Masteriser un morceau",
    seo: {
      title: "Mastering gratuit sur votre ordinateur | Mirli",
      description:
        "Écoutez un morceau avec trois masters, chaud, équilibré et brillant, au même volume. Masterisez ensuite votre mix sur votre ordinateur, sans rien envoyer en ligne.",
    },
    title: "Masterisez un morceau",
    lede: "Choisissez un son et le volume voulu. Mirli crée une copie masterisée et ne touche pas à votre mix.",
    demo: {
      song: "Chanson de la lumière du porche",
      version: "Version",
    },
    versions: {
      original: { name: "Votre mix", does: "Le morceau tel qu'il a été généré." },
      warm: { name: "Warm", does: "Des graves plus pleins, des aigus plus doux, une compression plus ferme." },
      balanced: { name: "Balanced", does: "Une compression légère et un peu de largeur. Proche du mix." },
      bright: { name: "Bright", does: "Plus d'aigus, une image plus large, des graves un peu plus légers." },
    },
    note: "Ici, les quatre passent au même volume : vous comparez le son, pas le niveau. Nous avons créé le morceau dans Mirli avec ACE-Step 1.5.",
    steps: {
      title: "Comment faire",
      items: [
        "Ouvrez le menu d'un son et choisissez Master.",
        "Choisissez Warm, Balanced ou Bright, puis le volume : bas, moyen ou haut.",
        "Passez de l'original au master pendant la lecture. Le studio propose les mêmes choix sous Export.",
      ],
    },
    questions: [
      {
        question: "Quel volume choisir ?",
        answer:
          "Moyen vise -14 LUFS, bas -16 et haut -11. Quel que soit votre choix, le true peak reste à -1 dBTP ou en dessous.",
      },
      {
        question: "Est-ce de l'IA ?",
        answer: "Non. C'est un égaliseur, un compresseur, un réglage de largeur stéréo et un limiteur, déjà préparés. Tout tourne sur votre ordinateur et rien n'est envoyé en ligne.",
      },
      {
        question: "Est-ce que ça rattrape un mauvais mix ?",
        answer: "Non. Si la voix est trop faible, corrigez d'abord le mix. Pour un morceau déjà terminé, vous pouvez le séparer en stems et les rééquilibrer.",
      },
    ],
    links: { stems: "Mixer les stems d'un morceau", music: "Écouter de la musique faite avec Mirli" },
  },
  stems: {
    link: "Mixer les stems d'un morceau",
    seo: {
      title: "Mixeur de stems : montez ou baissez la voix | Mirli",
      description:
        "Séparez un morceau en stems, puis réglez le volume de chacun, coupez-le ou écoutez-le seul. Essayez le mixeur sur cette page. Gratuit, sur votre ordinateur.",
    },
    title: "Mixez les stems d'un morceau",
    lede: "Séparez un morceau, puis baissez la voix, coupez-la ou écoutez-la seule. Enregistrez le mix quand il sonne bien.",
    demo: {
      song: "Chanson de la lumière du porche",
      vocals: "Voix",
      instrumental: "Instrumental",
      volume: "Volume : {stem}",
      mute: "Couper",
      solo: "Solo",
    },
    note: "Nous avons créé ce morceau dans Mirli avec ACE-Step 1.5, puis nous l'avons séparé avec Mel-Band RoFormer.",
    steps: {
      title: "Comment faire",
      items: [
        "Ouvrez un morceau et cliquez sur Split into stems.",
        "Sous Stems, lancez la lecture et réglez le volume, la coupure et le solo de chaque stem.",
        "Cliquez sur Save this mix pour obtenir un nouveau son, ou sur Download stems pour un zip avec toutes les parties.",
      ],
    },
    questions: [
      {
        question: "Que peut-on faire avec la version actuelle ?",
        answer: "Elle sépare un morceau et lit les stems ensemble, avec un bouton pour couper chacun. Les nouveautés : le volume, le solo, l'enregistrement du mix et le téléchargement du zip.",
      },
      {
        question: "Combien de stems vais-je obtenir ?",
        answer:
          "Cela dépend du modèle. Mel-Band RoFormer sépare la voix du reste. HTDemucs donne voix, batterie, basse et reste, mais ses poids sont réservés à la recherche.",
      },
      {
        question: "Puis-je utiliser n'importe quel morceau ?",
        answer: "Prenez un morceau à vous, ou un morceau que vous avez le droit de retravailler. Séparer un morceau ne vous donne aucun droit dessus.",
      },
    ],
    links: { splitter: "Séparateur centre et côtés gratuit dans le navigateur", mastering: "Masteriser un morceau" },
  },
  gameExport: {
    link: "Exporter pour un moteur de jeu",
    seo: {
      title: "Exporter des sons pour Godot, Unity et Unreal | Mirli",
      description:
        "Écoutez quatre sons de jeu, voyez comment Mirli les exporte pour Godot, Unity, Unreal, le web et le mobile, et téléchargez les fichiers pour les essayer dans votre projet.",
    },
    title: "Des sons prêts pour votre moteur",
    lede: "Choisissez un moteur et Mirli exporte vos sons dans un format qu'il importe bien, avec des noms de fichier assortis. Téléchargez un pack et essayez-le dans votre projet.",
    demo: {
      preset: "Préréglage d'export",
      web: "Web",
      mobile: "Mobile",
      mono: "mono",
      stereo: "mêmes canaux que l'original",
      ffmpeg: "nécessite ffmpeg",
      download: "Télécharger les fichiers {preset}",
    },
    note: "Chaque zip est exactement ce que Mirli a exporté, avec un manifest.json qui liste tous les fichiers. Nous avons créé les sons avec Stable Audio 3.",
    steps: {
      title: "Comment faire",
      items: [
        "Dans la bibliothèque, réduisez la liste aux sons voulus et cliquez sur Export.",
        "Choisissez un préréglage et changez ce que vous voulez.",
        "Cliquez sur Export. Les fichiers arrivent ensemble dans un nouveau dossier.",
      ],
    },
    questions: [
      {
        question: "D'où viennent les réglages ?",
        answer:
          "Surtout des manuels des moteurs eux-mêmes. Celui de Godot conseille le WAV pour les effets courts et dit que la plupart peuvent être en mono, et celui d'Unreal recommande des fichiers 16 bits.",
      },
      {
        question: "Puis-je modifier un préréglage ?",
        answer: "Oui. Changez les réglages dans la fenêtre d'export et enregistrez-les comme votre propre préréglage.",
      },
      {
        question: "Et la musique ?",
        answer: "Un second préréglage Godot est prévu pour la musique. Il écrit en OGG Vorbis et garde la stéréo des morceaux stéréo.",
      },
      {
        question: "Faut-il installer autre chose ?",
        answer: "Seulement pour les fichiers MP3 et OGG, donc les préréglages Web, Mobile et musique pour Godot. Mirli les écrit avec ffmpeg, qui n'est pas inclus. Le WAV fonctionne tel quel.",
      },
      {
        question: "Mes boucles tourneront-elles encore ?",
        answer: "Les fichiers exportés ne gardent pas leurs points de boucle. Pour une boucle, téléchargez plutôt le WAV du son depuis la bibliothèque.",
      },
    ],
    links: { loops: "Créer une boucle sans coupure", games: "Mirli pour la création de jeux" },
  },
};

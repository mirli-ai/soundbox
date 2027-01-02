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
};

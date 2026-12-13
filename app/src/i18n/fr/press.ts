import type { Messages } from "../en";

/**
 * Strings for the /press page (site/src/routes/press.tsx).
 *
 * The facts (numbers, versions, file sizes, model and font names, addresses)
 * are the page's to fill in or are written as they are; only the words around
 * them are translated. Colour names (Dusk, Paper, Ink, Chalk, Beak) are the
 * brand's own token names and stay in English in the page, and so do the
 * starter voices' names (Juno, Atlas, Sol, Pip, Marisol, Wren, Otis, Dex).
 */
const press: Messages["press"] = {
  seo: {
    title: "Kit presse | Mirli",
    description:
      "Des descriptions à citer, une fiche technique, des films, des captures d'écran et des logos pour toute personne qui parle de Mirli, l'application gratuite qui crée voix, musique et effets sonores sur votre propre ordinateur.",
    imageAlt: "Kit presse Mirli",
  },
  hero: {
    eyebrow: "Kit presse",
    title: "Mirli, pour qui écrit ou filme à son sujet",
    lede: "Tout le contenu de cette page peut être utilisé librement pour parler de Mirli ; une mention est appréciée. Les chiffres viennent du README, du catalogue de modèles et de mesures effectuées sur une seule machine, et chaque fichier ci-dessous se télécharge directement.",
    films: "Films",
    facts: "Fiche technique",
    contact: "Contact",
  },
  describe: {
    title: "En une phrase",
    body: "Citez n'importe laquelle telle quelle. Mirli s'écrit en un mot, avec un M majuscule.",
    copy: "Copier",
    line: {
      label: "Une phrase",
      copyLabel: "Copier la phrase",
      text: "Mirli est un studio gratuit et open source qui crée des voix, de la musique et des effets sonores sur votre propre ordinateur, à partir de modèles d'IA ouverts, sans compte et sans rien envoyer en ligne.",
    },
    short: {
      label: "Paragraphe court",
      copyLabel: "Copier le paragraphe court",
      text: "Mirli est une application gratuite sous licence MIT, pour Windows, macOS et Linux, qui crée de la voix, des voix clonées, des chansons chantées, des instrumentaux et des effets sonores sur votre propre ordinateur. Elle fait tourner des modèles à poids ouverts hors ligne grâce à un runtime natif : pas de Python, pas de compte. Une alternative locale à ElevenLabs et Suno.",
    },
    paragraph: {
      label: "Paragraphe long",
      copyLabel: "Copier le paragraphe long",
      /** `{tools}` is the MCP tool count. */
      text: "Mirli est une application gratuite et open source, pour Windows, macOS et Linux, qui crée des voix, de la musique et des effets sonores sur votre propre ordinateur. Côté voix, elle propose 45 modèles de synthèse vocale, huit voix de départ prêtes à l'emploi et le clonage de voix à partir de cinq courts extraits au maximum, avec un streaming qui livre le premier son en 0,2 seconde environ sur une RTX 5080. Côté musique, elle compose des instrumentaux à partir d'un prompt de style ou des chansons complètes qui chantent vos paroles, et peut prolonger un morceau, le reprendre dans un autre style, refaire un passage ou le séparer en stems. Un studio multipiste réunit voix, musique et effets sur une même timeline, et un éditeur de livres audio transforme un manuscrit en fichiers prêts pour ACX, avec une voix par personnage. Chaque modèle tourne via audio.cpp, un runtime C++ : il n'y a pas de Python à installer, et rien ne quitte la machine. Un serveur MCP doté de {tools} outils permet à Claude Code, Cursor et d'autres agents de créer des sons directement dans un projet. Mirli est sous licence MIT ; chaque modèle affiche sa propre licence avant le téléchargement.",
    },
    about: {
      label: "À propos de Mirli, pour la fin d'un article",
      copyLabel: "Copier le paragraphe À propos de Mirli",
      text: "Mirli est un studio de son par IA, gratuit et open source, fondé par Anthony Saviano. Il crée de la voix, de la musique et des effets sonores avec des modèles ouverts, sur l'ordinateur de l'utilisateur, et il est sous licence MIT. Mirli s'appelait auparavant Soundbox. mirli.app · github.com/mirli-ai/soundbox",
    },
  },
  films: {
    title: "Films",
    body: "Cinq courts films, une idée chacun. Utilisez-les en entier ou raccourcis pour parler de Mirli ; une mention est appréciée. Chacun est un MP4 H.264 de moins de 10 Mo, que X accepte tel quel.",
    vertical: "Vertical",
    poster: "Affiche",
    /** The films, by id: the title and what each one is good for. */
    items: {
      tour: {
        title: "Découvrez Mirli",
        goodFor:
          "Un tour de l'application, écran par écran : voix, musique, effets sonores, timeline, livres audio et agents. Atlas assure la narration.",
      },
      voices: {
        title: "Découvrez les voix",
        goodFor:
          "Les huit voix de départ se présentent, une phrase chacune. Marisol parle espagnol.",
      },
      music: {
        title: "Écrivez une chanson",
        goodFor:
          "« Sunday Coat », tirée de notre page musique, ouverte dans le studio : stems, effets, piano roll et mixage final.",
      },
      claude: {
        title: "Demandez à Claude",
        goodFor:
          "Une conversation Claude installe le plugin Mirli et construit la scène de Scrooge dans A Christmas Carol : les voix d'abord, puis les sons autour.",
      },
      audiobooks: {
        title: "Du manuscrit au livre audio",
        goodFor:
          "A Christmas Carol dans l'éditeur de livres, lu par un narrateur, Scrooge et Fred.",
      },
      voicesVertical: {
        title: "Découvrez les voix (vertical)",
        goodFor:
          "Un bonjour rapide des huit voix, monté pour Shorts, Reels et TikTok.",
      },
      musicVertical: {
        title: "Écrivez une chanson (vertical)",
        goodFor:
          "Le refrain de « Sunday Coat », démonté et remonté en 18 secondes.",
      },
    },
  },
  /**
   * The Voice and Music sections. In `points`, `<b>` sets a point's opening
   * words in bold. `film` and `shots` name what to use from this page.
   */
  voice: {
    title: "Voix",
    lead: "Tapez une phrase et Mirli la lit, avec l'une des huit voix de départ, l'une des plus de 50 voix intégrées aux modèles ou une voix que vous clonez à partir de vos propres enregistrements. Tout tourne sur votre machine : pas de facturation au caractère, rien à envoyer en ligne.",
    points: [
      "<b>Les voix de départ.</b> Huit voix sont prêtes dans Voice Lab dès le premier lancement : Juno (agente de support), Atlas (narrateur), Sol (guide pour le sommeil et la concentration), Pip (conteur du soir), Marisol (concierge, en espagnol), Wren (personnage de jeu), Otis (animateur radio) et Dex (agent de code). Elles tournent sur Kokoro (Apache 2.0) et Chatterbox (MIT). Wren et Otis sont clonées à partir de locuteurs sous CC0 : la vraie voix de personne n'est copiée.",
      "<b>45 modèles de voix.</b> Parmi eux Kokoro, Chatterbox, IndexTTS 2, Fish Audio S2 Pro, VibeVoice, Higgs Audio v3, Qwen3-TTS et CosyVoice 3.",
      "<b>Clonage.</b> De un à cinq extraits d'une même personne, enregistrés ou importés, conservés dans Voice Lab et réutilisables partout dans l'application.",
      "<b>Interprétation.</b> Sur les modèles qui le permettent, choisissez la façon dont une phrase est lue : l'exagération de Chatterbox, les indications écrites de Qwen3-TTS comme « whispering, tense », l'émotion d'IndexTTS 2. Pour tout le script ou phrase par phrase.",
      "<b>Comparer des voix.</b> Écoutez la même phrase lue par deux à quatre voix, côte à côte.",
      "<b>Scripts et scènes.</b> Collez un script dans le studio, attribuez une voix à chaque réplique, puis ajoutez musique et effets en dessous.",
      "<b>Voix en streaming.</b> Le premier son arrive en 0,2 seconde environ sur une RTX 5080 avec VoxCPM2, en server-sent events ou en PCM brut, pour les dialogues de jeu et les agents en direct.",
      "<b>Conversion de voix.</b> Gardez l'interprétation d'un enregistrement et remplacez la personne qui parle par l'une de vos voix clonées (RVC, Seed-VC et d'autres).",
      "<b>Consentement.</b> La page de clonage vous rappelle que cloner quelqu'un d'autre demande son accord, et c'est la licence de chaque modèle qui décide si vous pouvez vendre le résultat.",
    ],
    film: "Film : Découvrez les voix",
    shots: "Captures d'écran : Voice Lab, Cloner une voix",
  },
  music: {
    title: "Musique",
    lead: "Décrivez un style et obtenez un instrumental, ou ajoutez des paroles et obtenez une chanson complète qui les chante. Continuez ensuite à la travailler : prolongez-la, reprenez-la dans un autre genre, refaites un passage ou séparez-la en stems.",
    points: [
      "<b>Instrumentaux et boucles</b> à partir d'un prompt de style, avec des pastilles pour les instruments et des champs pour le tempo et la tonalité, et jusqu'à quatre versions à la fois.",
      "<b>Chansons chantées</b> à partir de paroles balisées avec [verse] et [chorus], sur ACE-Step ou MiniMax Music 3. L'assistant de prompt peut proposer des paroles à partir du style.",
      "<b>Prolongez</b> un morceau jusqu'à cinq minutes, en orientant la suite.",
      "<b>Reprenez</b> un morceau dans un autre style, avec un curseur pour régler sa fidélité à l'original.",
      "<b>Refaites</b> un passage et gardez le reste.",
      "<b>Stems.</b> Séparez n'importe quel morceau en voix, batterie, basse et reste (HTDemucs, RoFormer), directement sur des pistes du studio.",
      "<b>Du MIDI à l'instrument.</b> Jouez ou dessinez des notes, décrivez l'instrument (« solo violin, warm vibrato »), et le modèle joue votre mélodie. Instruments samplés gratuits issus de VSCO 2 Community Edition (CC0).",
      "<b>Modèles.</b> ACE-Step 1.5 (Turbo, Base, XL ; licence MIT), Stable Audio 3.0 Small et Medium, MiniMax Music 3, HeartMuLa.",
      "<b>Écoutez d'abord.</b> 61 morceaux d'exemple sur mirli.app/music, chacun avec le prompt qui l'a produit.",
    ],
    film: "Film : Écrivez une chanson",
    shots: "Capture d'écran : Musique",
  },
  sfx: {
    title: "Effets sonores et bibliothèque de sons",
    /** `{sounds}` and `{groups}` are the library's counts. */
    body: "Décrivez la matière, l'action et le lieu, et obtenez du bruitage, des sons de jeu, des sons d'interface et des boucles d'ambiance sans raccord, en fichiers WAV. Chaque prise conserve le prompt, le modèle et la seed qui l'ont produite, et un rendu silencieux ou saturé est refait automatiquement. Pour qui préfère des sons tout prêts, mirli.app/sfx/library propose {sounds} sons gratuits répartis en {groups} groupes sous la Mirli Sound Licence, libres d'usage commercial et sans mention obligatoire.",
  },
  studio: {
    title: "Studio et livres audio",
    body: "Le studio est une timeline multipiste avec un rack d'effets, du MIDI et un piano roll, le mixage et l'export. L'éditeur de livres audio part d'un EPUB, d'un PDF, d'un fichier Word, d'une page web ou de l'un des 42 classiques du domaine public fournis, donne une voix à chaque personnage, corrige les prononciations, ajoute de la musique et une ambiance qui s'effacent sous la narration, masterise chaque chapitre aux valeurs d'ACX et exporte en MP3, en M4B avec chapitres, en FLAC ou en WAV. Les livres s'écoutent dans l'application avec le texte qui défile, et peuvent être exportés sous forme de lecteur web autonome ou de flux de podcast.",
  },
  agents: {
    title: "Pour les agents et les développeurs",
    /** `{tools}` is the MCP tool count. */
    body: "Mirli fait tourner un serveur MCP local doté de {tools} outils : Claude Code, Cursor ou tout autre client MCP peut créer un son, faire lire une réplique, monter une histoire ou un livre audio et enregistrer les fichiers dans un projet. Trois skills d'agent l'accompagnent, dont une passe son complète pour un jeu. Une API HTTP locale et les routes /v1/audio/speech et /v1/audio/transcriptions, compatibles OpenAI, permettent aux outils existants d'utiliser Mirli sans modification.",
  },
  audiences: {
    title: "À qui s'adresse Mirli",
    body: "Cinq angles, chacun avec le film et les captures d'écran qui conviennent à un sujet destiné à ce public.",
    caution:
      "Vérifiez le badge de licence avant de vendre quoi que ce soit de créé avec un modèle. Les modèles Stable Audio 3.0 sont sous licence Stability AI Community, qui autorise l'usage commercial en dessous de $1M de chiffre d'affaires, et plusieurs modèles de voix sont réservés à un usage non commercial.",
    /** The cards, by id. `{total}` is the model count and `{tools}` the MCP tool count. */
    items: {
      games: {
        title: "Développeurs de jeux",
        body: "Créez sur votre propre machine tous les sons dont un jeu a besoin : bruits de pas, portes, objets ramassés, clics d'interface, ambiances en boucle, un thème de menu, et des répliques de personnages avec une voix comme celle de Wren. La voix arrive en streaming en 0,2 seconde environ pour les dialogues en direct, et un agent équipé de la skill de passe son pour un jeu peut créer une série de sons et les déposer dans un projet de jeu, comme le montre l'exemple Godot sur le blog de Mirli.",
        film: "Film : Demandez à Claude",
        shots: "Captures d'écran : Agents, Effets sonores",
      },
      video: {
        title: "YouTubeurs et créateurs de vidéos",
        body: "Voix off, intros, musique de fond et effets sonores pour une vidéo, sans crédits qui s'épuisent et sans rien envoyer en ligne. Faites la narration avec une voix de départ comme Atlas ou Otis, ou clonez votre propre voix une fois et utilisez-la pour chaque vidéo. Chaque modèle affiche son badge de licence : vous savez avant de publier s'il autorise l'usage commercial.",
        film: "Film : Découvrez Mirli",
        shots: "Capture d'écran : Studio",
      },
      audiobooks: {
        title: "Créateurs de livres audio et de podcasts",
        body: "Transformez un manuscrit en livre audio terminé : un narrateur et une voix par personnage, des prononciations corrigées une fois pour toutes, de la musique et un fond de pièce sous chaque chapitre, et un contrôle ACX avant l'export en M4B ou en MP3. Les podcasts et les fictions audio profitent du même studio, avec en plus l'export en flux de podcast.",
        film: "Film : Du manuscrit au livre audio",
        shots: "Captures d'écran : Distribution du livre audio, Contrôle ACX, Listen",
      },
      musicians: {
        title: "Musiciens et auteurs-compositeurs",
        body: "Esquissez une chanson à partir de paroles, essayez-la dans trois genres, prolongez la version qui vous plaît et séparez-la en stems pour la retravailler dans le studio. Jouez une mélodie sur un clavier MIDI et faites-la interpréter par un modèle, aux cordes ou aux cuivres.",
        film: "Film : Écrivez une chanson",
        shots: "Capture d'écran : Musique",
      },
      developers: {
        title: "Développeurs d'IA locale et d'agents",
        body: "{total} modèles ouverts derrière une seule application et une seule API, tous exécutés par un runtime C++ natif, sans Python. Un serveur MCP doté de {tools} outils, des routes de synthèse vocale compatibles OpenAI, Docker pour une machine sans écran et un guide d'installation qu'un agent peut suivre tout seul.",
        film: "Film : Demandez à Claude",
        shots: "Captures d'écran : Modèles, Agents",
      },
    },
  },
  facts: {
    title: "Fiche technique",
    /** The fact sheet's rows, by id: the term and what it says. */
    items: {
      price: { term: "Prix", detail: "Gratuit. Sans abonnement, crédits ni compte." },
      licence: {
        term: "Licence",
        detail:
          "Mirli est sous licence MIT. Les poids de chaque modèle ont leur propre licence, affichée avant le téléchargement, et c'est elle qui décide de ce que vous pouvez faire du résultat.",
      },
      makes: {
        term: "Crée",
        detail:
          "Voix et voix clonées, chansons chantées, instrumentaux, effets sonores et boucles d'ambiance, conversion de voix, séparation de stems, mixages multipistes et livres audio.",
      },
      models: {
        term: "Modèles",
        /** `{total}`, `{verified}` and `{optIn}` are the catalog's counts. */
        detail:
          "{total} au catalogue. {verified} sont vérifiés de bout en bout et activés par défaut (Stable Audio 3.0 SFX, Stable Audio 3.0 Small Music, ACE-Step 1.5 Turbo, MiniMax Music 3) ; {optIn} autres peuvent être activés, dont 45 de synthèse vocale.",
      },
      voices: {
        term: "Voix",
        detail:
          "8 voix de départ prêtes dans Voice Lab, plus de 50 voix intégrées aux modèles, et le clonage à partir de 1 à 5 extraits.",
      },
      runsOn: {
        term: "Fonctionne sur",
        detail:
          "Votre propre ordinateur, hors ligne une fois le modèle téléchargé. Les GPU NVIDIA utilisent CUDA et Apple silicon utilise Metal. Sans GPU compatible, il tourne sur le CPU, où un extrait prend des minutes plutôt que des secondes.",
      },
      runtime: {
        term: "Moteur d'exécution",
        /** `<link>` goes to the audio.cpp repository. */
        detail:
          "<link>audio.cpp</link>, un runtime C++ natif. Ni Python ni le CUDA toolkit à installer.",
      },
      install: {
        term: "Installation",
        detail:
          "Windows 10 et 11 (x64), macOS (Apple silicon et Intel, signé et notarisé), Linux x64 en AppImage ou .deb, et Docker pour un serveur sans écran.",
      },
      agents: {
        term: "Pour les agents",
        detail:
          "Un serveur MCP doté de {tools} outils, trois skills d'agent (dont une passe son complète pour un jeu), une API HTTP locale et des routes de synthèse vocale et de transcription compatibles OpenAI.",
      },
      data: {
        term: "Données",
        detail:
          "L'audio est enregistré en fichiers WAV sous ~/.mirli, et la bibliothèque tient dans un seul fichier SQLite à côté. Rien n'est envoyé nulle part.",
      },
      formerly: {
        term: "Ancien nom",
        detail: "Soundbox. Le dépôt GitHub est github.com/mirli-ai/soundbox.",
      },
      founder: { term: "Fondateur", detail: "Anthony Saviano" },
    },
  },
  timings: {
    title: "Durée d'une génération",
    body: "Mesuré sur une RTX 5080 (16 Go) avec audio.cpp 0.9.2. « À chaud » signifie que le modèle était déjà chargé. Un GPU plus modeste est plus lent, et sur le CPU seul le même extrait prend plusieurs minutes.",
    request: "Demande",
    model: "Modèle",
    time: "Durée",
    /** The table's rows, by id: what was asked for and how long it took. */
    rows: {
      sfx: { what: "Effet sonore de 5 s", time: "1,3 s à chaud, 11,8 s à froid" },
      instrumental: { what: "Instrumental de 10 s", time: "8,0 s" },
      song: { what: "Chanson de 15 s avec paroles", time: "15 s à chaud, 151 s au premier chargement" },
      orchestral: { what: "Pièce orchestrale de 15 s", time: "42 s" },
      speech: { what: "Premier son d'une phrase en streaming", time: "environ 0,2 s" },
    },
  },
  stills: {
    title: "Captures d'écran et GIF",
    body: "Prises dans l'application en fonctionnement. Cliquez sur une image pour obtenir le fichier en taille réelle.",
    gifs: "GIF",
    /** The screenshots and GIFs, by id: alt text and caption. */
    items: {
      dashboard: {
        alt: "La page d'accueil de Mirli en thème sombre : des raccourcis vers le studio, la musique et les effets sonores au-dessus des sons les plus récents",
        caption: "L'accueil, avec des raccourcis vers le studio, la musique et les effets sonores.",
      },
      dashboardLight: {
        alt: "La page d'accueil de Mirli en thème clair : des raccourcis vers le studio, la musique et les effets sonores au-dessus des sons les plus récents",
        caption: "L'accueil en thème clair.",
      },
      voiceLab: {
        alt: "Voice Lab : des voix enregistrées, sous forme de cartes et dans un tableau, clonées à partir d'un extrait ou intégrées à un modèle, avec le nombre de lectures de chacune",
        caption: "Voice Lab, où sont rangées les voix de départ, intégrées et clonées.",
      },
      voiceClone: {
        alt: "Cloner une voix : une zone pour importer ou enregistrer jusqu'à cinq extraits d'une même personne, un minuteur d'extrait et des champs pour le nom, le modèle et les notes de la voix",
        caption: "Clonez une voix à partir de cinq extraits au maximum d'une même personne.",
      },
      studio: {
        alt: "Le studio Mirli : un script réparti entre trois voix au-dessus d'une timeline avec narration, dialogues, fond musical, ambiance et effets sonores sur cinq pistes",
        caption: "Le studio, avec un script réparti entre trois voix au-dessus de la timeline.",
      },
      music: {
        alt: "La page Music : un formulaire de demande avec modèle, licence, interrupteur de paroles, styles et tempo, à côté de sept morceaux générés, dont un dans le lecteur",
        caption: "La page musique accepte un prompt de style ou des paroles.",
      },
      sfx: {
        alt: "La page SFX : le compositeur de prompt à côté de dix effets sonores avec leurs badges de licence, leurs modèles et leurs durées",
        caption: "La page des effets sonores. Chaque prise conserve son prompt, son modèle et sa seed.",
      },
      audiobookCast: {
        alt: "L'éditeur de livres audio : une liste de chapitres, les paragraphes du chapitre avec le nom de la voix qui lit chacun, l'onglet Cast avec une voix et un modèle pour le narrateur et chaque personnage, et la timeline du chapitre",
        caption: "L'éditeur de livres audio, avec une voix pour le narrateur et pour chaque personnage.",
      },
      audiobookAcx: {
        alt: "La fenêtre d'export du livre audio avec le préréglage ACX : le RMS, la crête, le bruit de fond et le fond de pièce de chaque chapitre, marqués conformes ou non conformes",
        caption: "Le contrôle ACX avant l'export d'un livre audio.",
      },
      listenPlayer: {
        alt: "Le lecteur Listen en plein écran : le texte du livre, avec le paragraphe en cours de lecture surligné, au-dessus des commandes de lecture",
        caption: "Listen, avec le texte qui défile.",
      },
      agents: {
        alt: "La page Agents : le nombre d'appels du jour, des commandes de connexion à copier-coller et les clients MCP qui se sont connectés",
        caption: "La page Agents liste chaque client MCP qui s'est connecté et ce qu'il a appelé.",
      },
      models: {
        alt: "La page Models : les packs Fast, Balanced, Quality et Max, chacun indiquant un modèle pour les effets sonores, la musique et la voix, avec sa taille",
        caption: "Les packs de modèles installent chacun un modèle pour les effets sonores, la musique et la voix.",
      },
      threeModels: {
        alt: "Le même prompt et la même seed rendus par Stable Audio 3.0 Small Music, MiniMax Music 3 et ACE-Step 1.5 Turbo, avec les temps de rendu mesurés sur une RTX 5080",
        caption: "Le même prompt sur trois modèles musicaux, avec les temps de rendu.",
      },
    },
  },
  brand: {
    title: "Logo, couleurs et typographie",
    body: "Le logo est un M tracé d'un seul trait de plume qui commence comme une onde sonore, sur une tuile arrondie. Utilisez la tuile qui convient à votre fond, et merci de ne pas le recolorer ni le redessiner.",
    png: "PNG, 1024 px",
    /** The two versions of the mark, by id. */
    marks: {
      dusk: { label: "Tuile Dusk", alt: "Le logo Mirli, tuile Dusk" },
      paper: { label: "Tuile Paper", alt: "Le logo Mirli, tuile Paper" },
    },
    colours: "Couleurs",
    /** What each brand colour is for, by id. The names themselves stay English. */
    colourUses: {
      dusk: "Le fond du thème sombre : un gris foncé chaud, jamais du noir pur.",
      paper: "Le fond du thème clair, et le texte sur fond Dusk.",
      ink: "Le texte sur fond Paper, le logo et les boutons.",
      chalk: "Les libellés et le texte secondaire sur fond Dusk.",
      beak: "Là où le son se produit : la tête de lecture, un modèle en cours d'exécution. Un point ou un trait fin, jamais du texte.",
    },
    type: "Typographie",
    /** `<display>`, `<inter>` and `<courier>` set each font's name in that font. */
    typeBody:
      "<display>Big Shoulders Display</display>, une police d'affiche condensée, réservée au logo, au logotype et aux titres de page ; <inter>Inter</inter> pour l'interface et tout ce qui se lit longuement ; et <courier>Courier Prime</courier> pour les libellés et la ligne de journal sous chaque son. Les trois sont gratuites sous SIL Open Font License.",
  },
  links: {
    title: "Liens",
    items: {
      download: "Télécharger Mirli",
      source: "Code source sur GitHub",
      release: "La dernière version sur GitHub",
      docs: "Documentation",
      voices: "Voix",
      music: "Extraits musicaux",
      sfx: "Extraits d'effets sonores",
      sfxLibrary: "La bibliothèque de sons gratuite",
      studio: "Le studio",
      audiobooks: "Livres audio",
      models: "Modèles et licences",
      mcp: "Le serveur MCP",
    },
  },
  contact: {
    title: "Contact",
    /** While a press address is set: `{email}` is it, `{investorEmail}` the investors' address. */
    email:
      "Anthony Saviano est le fondateur de Mirli. Pour une interview, une question en vue d'un test ou un fichier dans un autre format, écrivez à <mail>{email}</mail>. Investisseurs et partenaires peuvent écrire à <invest>{investorEmail}</invest>.",
    /** While there is no press address yet. */
    issue:
      "Pour une interview, une question en vue d'un test ou un fichier dans un autre format, <issue>ouvrez une issue sur GitHub</issue>.",
  },
};

export default press;

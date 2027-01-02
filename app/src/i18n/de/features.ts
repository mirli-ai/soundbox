/** Strings for the feature pages (site/src/features/). */
export default {
  shared: {
    next: "Kommt mit der nächsten Version",
    notYet: "Im aktuellen Download ist das noch nicht dabei.",
    guide: "Anleitung lesen",
    questions: "Fragen",
    more: "Mehr",
    loading: "Wird geladen",
    failed: "Der Sound konnte nicht geladen werden. Versuch es noch einmal.",
  },
  voiceDesign: {
    link: "Stimme beschreiben",
    seo: {
      title: "KI-Stimmdesign: Stimme beschreiben und anhören | Mirli",
      description:
        "Schreib auf, wie jemand klingen soll, und hör dir drei passende Stimmen an. Behalte die beste und nutze sie überall in Mirli. Kostenlos, Open Source, auf deinem Rechner.",
    },
    title: "Beschreib eine Stimme",
    lede: "Schreib auf, wie jemand klingen soll. Mirli liest einen Satz mit drei verschiedenen Stimmen, und du behältst deinen Favoriten.",
    demo: "Fünf Stimmen nach Wunsch",
    takes: "Eine Beschreibung, drei Takes",
    take: "Take {n}",
    note: "Das sind echte Takes von VoxCPM2. Wir haben pro Beschreibung einen von dreien ausgesucht und die Lautstärke angeglichen.",
    steps: {
      title: "So geht's",
      items: [
        "Öffne im Voice Lab Describe und schreib Alter, Tonhöhe, Tempo und Stimmung auf.",
        "Hör dir die drei Takes an. Passt keiner, ändere ein Wort und versuch es noch einmal.",
        "Gib deinem Favoriten einen Namen und speichere ihn. Du kannst ihn überall wählen, wo Mirli nach einer Stimme fragt.",
      ],
    },
    questions: [
      {
        question: "Welche Modelle können das?",
        answer:
          "Getestet haben wir VoxCPM2. Es spricht 30 Sprachen und liest mit der Stimme weiter, die es erfunden hat. Qwen3 TTS VoiceDesign kann 10 Sprachen, und die Irodori-VoiceDesign-Modelle sind für Japanisch.",
      },
      {
        question: "Darf ich die Stimme in etwas verwenden, das ich verkaufe?",
        answer: "Mit VoxCPM2 ja. Es steht unter Apache 2.0, und die Lizenz erlaubt kommerzielle Nutzung. Andere Modelle haben eigene Bedingungen, die auf der jeweiligen Modellseite stehen.",
      },
      {
        question: "Kann mein Coding-Agent das auch?",
        answer: "Ja. Über MCP mit dem Tool mirli.design_voice, oder mit POST /api/voices/design, wenn du eigenen Code schreibst.",
      },
    ],
    links: { voices: "Eingebaute Stimmen anhören" },
  },
  loops: {
    link: "Nahtlose Loops",
    seo: {
      title: "Nahtlose Loops für Soundeffekte und Ambience | Mirli",
      description:
        "Mach Regen-, Motoren- und Raumklänge, die sich ohne Lücke wiederholen. Hör einen Loop neben einem normalen Take und mach dann eigene, kostenlos auf deinem Rechner.",
    },
    title: "Loops ohne Lücke",
    lede: "Regen, Motoren, ein Feuer im Nebenzimmer. Schalte Loop ein, und das Ende des Sounds geht wieder in den Anfang über. So läuft er, solange du ihn brauchst.",
    demo: {
      sound: "Sound",
      setting: "Loop-Einstellung",
      on: "Loop an",
      off: "Loop aus",
    },
    sounds: {
      campfire: "Lagerfeuer",
      engine: "Maschinenraum",
      rain: "Regen",
      cave: "Höhle",
    },
    note: "Beide Male derselbe Prompt, und beide laufen auf Wiederholung. Mit Loop aus hörst du, wie der Sound ausklingt und neu beginnt.",
    steps: {
      title: "So geht's",
      items: [
        "Öffne den Tab SFX und beschreib einen Sound, der weiterläuft, zum Beispiel Wind oder eine Maschine.",
        "Stell eine Dauer von mindestens 2 Sekunden ein und klick auf Loop.",
        "Generiere ihn und klick im Player auf Repeat this sound, um ihn im Kreis laufen zu hören.",
      ],
    },
    questions: [
      {
        question: "Läuft der Loop auch in meiner Game-Engine?",
        answer:
          "Die WAV-Datei enthält ihre Loop-Punkte, und Engines, die sie auslesen, wiederholen den Sound nach dem Import. Lass in Godot 4 beim Import den Loop Mode auf Detect From WAV.",
      },
      {
        question: "Warum ist mein Loop anders lang als gewünscht?",
        answer: "Mirli sucht die Stelle, an der das Ende am besten zum Anfang passt. Deshalb wird er manchmal etwas kürzer oder länger. Hier wollten wir 8 Sekunden Regen und bekamen 7.",
      },
      {
        question: "Kann ich einen Sound loopen, den ich schon habe?",
        answer: "Ja. Zieh über die Wellenform und klick auf Set loop, um den Teil zu markieren, der sich wiederholt. Das markiert ihn nur. Der Übergang wird dabei nicht geglättet.",
      },
    ],
    links: { sfx: "Soundeffekte durchstöbern", library: "Kostenlose Sound-Bibliothek" },
  },
  mastering: {
    link: "Song mastern",
    seo: {
      title: "Kostenloses Mastering auf dem eigenen Rechner | Mirli",
      description:
        "Hör einen Song mit drei Mastern, warm, ausgewogen und hell, alle gleich laut. Dann master deinen eigenen Mix auf deinem Rechner, ganz ohne Upload.",
    },
    title: "Master einen Song",
    lede: "Such dir einen Klang aus und wie laut er sein soll. Mirli macht eine gemasterte Kopie und lässt deinen Mix in Ruhe.",
    demo: {
      song: "Song vom Verandalicht",
      version: "Version",
    },
    versions: {
      original: { name: "Dein Mix", does: "Der Song, wie er generiert wurde." },
      warm: { name: "Warm", does: "Vollere Tiefen, weichere Höhen, kräftigere Kompression." },
      balanced: { name: "Balanced", does: "Leichte Kompression und etwas mehr Breite. Nah am Mix." },
      bright: { name: "Bright", does: "Mehr Höhen, ein breiteres Bild, etwas schlankere Tiefen." },
    },
    note: "Hier laufen alle vier gleich laut, damit du den Klang vergleichst und nicht die Lautstärke. Den Song haben wir in Mirli mit ACE-Step 1.5 gemacht.",
    steps: {
      title: "So geht's",
      items: [
        "Öffne das Menü eines Sounds und wähle Master.",
        "Wähle Warm, Balanced oder Bright und dann die Lautheit: niedrig, mittel oder hoch.",
        "Wechsle beim Abspielen zwischen Original und Master. Im Studio findest du dieselbe Auswahl unter Export.",
      ],
    },
    questions: [
      {
        question: "Wie laut soll es sein?",
        answer:
          "Mittel zielt auf -14 LUFS, niedrig auf -16 und hoch auf -11. Egal was du wählst, der True Peak bleibt bei höchstens -1 dBTP.",
      },
      {
        question: "Ist das KI?",
        answer: "Nein. Es sind ein Equalizer, ein Kompressor, eine Regelung für die Stereobreite und ein Limiter, fertig eingestellt. Alles läuft auf deinem Rechner, und nichts wird hochgeladen.",
      },
      {
        question: "Rettet das einen schlechten Mix?",
        answer: "Nein. Wenn der Gesang zu leise ist, ändere zuerst den Mix. Einen fertigen Song kannst du in Stems zerlegen und neu ausbalancieren.",
      },
    ],
    links: { stems: "Stems eines Songs mischen", music: "Musik aus Mirli anhören" },
  },
  stems: {
    link: "Stems eines Songs mischen",
    seo: {
      title: "Stem-Mixer: Gesang im Song lauter oder leiser | Mirli",
      description:
        "Zerlege einen Song in Stems und stell jeden lauter, leiser, stumm oder auf Solo. Probier den Mixer hier aus. Kostenlos und auf deinem Rechner.",
    },
    title: "Misch die Stems eines Songs",
    lede: "Zerlege einen Song und dreh dann den Gesang leiser, schalte ihn stumm oder hör ihn allein. Speichere den Mix, wenn er passt.",
    demo: {
      song: "Song vom Verandalicht",
      vocals: "Gesang",
      instrumental: "Instrumental",
      volume: "Lautstärke: {stem}",
      mute: "Stumm",
      solo: "Solo",
    },
    note: "Den Song haben wir in Mirli mit ACE-Step 1.5 gemacht und mit Mel-Band RoFormer zerlegt.",
    steps: {
      title: "So geht's",
      items: [
        "Öffne einen Track und klick auf Split into stems.",
        "Drück unter Stems auf Play und stell für jeden Stem Lautstärke, Stumm und Solo ein.",
        "Klick auf Save this mix für einen neuen Sound oder auf Download stems für ein Zip mit allen Teilen.",
      ],
    },
    questions: [
      {
        question: "Was geht schon mit der aktuellen Version?",
        answer: "Sie zerlegt einen Song und spielt die Stems zusammen ab, jeder lässt sich stumm schalten. Neu sind Lautstärke, Solo, das Speichern des Mixes und der Zip-Download.",
      },
      {
        question: "Wie viele Stems bekomme ich?",
        answer:
          "Das hängt vom Modell ab. Mel-Band RoFormer trennt den Gesang von allem anderen. HTDemucs liefert Gesang, Schlagzeug, Bass und Rest, seine Gewichte sind aber nur für die Forschung gedacht.",
      },
      {
        question: "Kann ich jeden Song nehmen?",
        answer: "Nimm deinen eigenen oder einen, für den du eine Erlaubnis hast. Durch das Zerlegen bekommst du keine Rechte an einem Song.",
      },
    ],
    links: { splitter: "Kostenloser Mitte-Seiten-Splitter im Browser", mastering: "Song mastern" },
  },
  gameExport: {
    link: "Export für Game-Engines",
    seo: {
      title: "Sounds für Godot, Unity und Unreal exportieren | Mirli",
      description:
        "Hör vier Game-Sounds, sieh, wie Mirli sie für Godot, Unity, Unreal, Web und Mobile exportiert, und lade die Dateien für dein eigenes Projekt herunter.",
    },
    title: "Sounds, fertig für deine Engine",
    lede: "Wähle eine Engine, und Mirli exportiert deine Sounds in einem Format, das sie gut importiert, mit passenden Dateinamen. Lade ein Paket herunter und probier es in deinem Projekt aus.",
    demo: {
      preset: "Export-Preset",
      web: "Web",
      mobile: "Mobile",
      mono: "mono",
      stereo: "Kanäle wie im Original",
      ffmpeg: "braucht ffmpeg",
      download: "{preset}-Dateien herunterladen",
    },
    note: "Jedes Zip ist genau das, was Mirli exportiert hat, mit einer manifest.json, in der alle Dateien stehen. Die Sounds haben wir mit Stable Audio 3 gemacht.",
    steps: {
      title: "So geht's",
      items: [
        "Grenze in der Bibliothek die Liste auf die gewünschten Sounds ein und klick auf Export.",
        "Wähle ein Preset und ändere, was du möchtest.",
        "Klick auf Export. Die Dateien landen zusammen in einem neuen Ordner.",
      ],
    },
    questions: [
      {
        question: "Woher kommen die Einstellungen?",
        answer:
          "Meist aus den Handbüchern der Engines. Das von Godot rät bei kurzen Effekten zu WAV und sagt, dass die meisten mono sein können. Das von Unreal empfiehlt 16-Bit-Dateien.",
      },
      {
        question: "Kann ich ein Preset ändern?",
        answer: "Ja. Ändere die Einstellungen im Exportfenster und speichere sie als eigenes Preset.",
      },
      {
        question: "Und Musik?",
        answer: "Für Musik gibt es ein zweites Godot-Preset. Es schreibt OGG Vorbis und lässt Stereo-Tracks in Stereo.",
      },
      {
        question: "Muss ich noch etwas installieren?",
        answer: "Nur für MP3- und OGG-Dateien, also für die Presets Web, Mobile und Godot-Musik. Mirli schreibt sie mit ffmpeg und bringt es nicht mit. WAV geht ohne.",
      },
      {
        question: "Laufen meine Loops danach noch als Loop?",
        answer: "Exportierte Dateien behalten ihre Loop-Punkte nicht. Lade für einen Loop stattdessen die WAV-Datei des Sounds aus der Bibliothek herunter.",
      },
    ],
    links: { loops: "Nahtlosen Loop machen", games: "Mirli für Spieleentwickler" },
  },
};

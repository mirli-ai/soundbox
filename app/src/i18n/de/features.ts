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
};

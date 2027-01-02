import type { voicesText } from "../../en/app/voices";
import type { TranslationOf } from "../../messages";

const voices: TranslationOf<typeof voicesText> = {
  name: "Name",
  namePlaceholder: "Erzähler",
  model: "Modell",
  voice: "Stimme",
  voiceLab: "Voice Lab",
  notes: "Notizen",
  pickModel: "Modell wählen",
  pickVoice: "Stimme wählen",
  browseModels: "Modelle ansehen",
  saveVoice: "Stimme speichern",
  saving: "Wird gespeichert…",
  starting: "Startet…",
  converting: "Wird umgewandelt…",
  uploading: "Wird hochgeladen…",
  importing: "Wird importiert…",
  loading: "Wird geladen…",
  stop: "Stopp",
  tryIt: "Testen",
  anyModel: "jedes Modell",
  reads: { one: "{count} Lesung", other: "{count} Lesungen" },
  voices: { one: "{count} Stimme", other: "{count} Stimmen" },
  detailsFor: "Details zu {name}",
  couldNotReadAudio: "Dieses Audio konnte nicht gelesen werden.",

  kinds: {
    clone: "Klon",
    builtin: "Integriert",
    starter: "Starter",
    onlyWith: "{id} · nur mit {model}",
    cloneInline: "Klon",
    builtinInline: "integriert",
    starterInline: "Starter",
  },

  attributes: {
    labels: {
      gender: "Geschlecht",
      age: "Alter",
      accent: "Akzent",
      language: "Sprache",
      use_case: "Einsatz",
    },
    any: {
      gender: "Jedes Geschlecht",
      age: "Jedes Alter",
      accent: "Jeder Akzent",
      language: "Alle Sprachen",
      use_case: "Jeder Einsatz",
    },
    accents: {
      american: "Amerikanisch",
      british: "Britisch",
      brazilian: "Brasilianisch",
    },
    values: {
      female: "Weiblich",
      male: "Männlich",
      neutral: "Neutral",
      child: "Kind",
      teen: "Teenager",
      young_adult: "Jung",
      middle_aged: "Mittleres Alter",
      senior: "Älter",
      narration: "Erzählung",
      conversational: "Gespräch",
      characters: "Figuren",
      assistant: "Assistent",
      support: "Kundendienst",
      broadcast: "Rundfunk",
      education: "Bildung",
      meditation: "Meditation",
      advertising: "Werbung",
    },
    notSet: "Nicht festgelegt",
    tags: "Tags",
    addTag: "Tag hinzufügen",
  },

  picker: {
    filters: "Filter",
    search: "Stimmen suchen",
  },

  tags: {
    insert: "Pause oder Tag einfügen",
    notSupported: "Nicht unterstützt",
    pause: "Pause",
    sounds: "Laute",
    seconds: "{count} s",
    unsupported: "Von diesem Modell nicht unterstützt: {tags}",
    names: {
      laugh: "Lachen",
      chuckle: "Kichern",
      sigh: "Seufzen",
      gasp: "Aufkeuchen",
      cough: "Husten",
      groan: "Stöhnen",
      sniff: "Schniefen",
      "clear throat": "Räuspern",
      shush: "Psst",
      whisper: "Flüstern",
    },
  },

  delivery: {
    groups: {
      delivery: { label: "Vortrag", hint: "Wie die Zeile gesprochen wird." },
      sampling: { label: "Variation", hint: "Wie weit das Modell von seiner sichersten Lesung abweichen darf." },
      phrasing: { label: "Phrasierung", hint: "Wo es absetzt und atmet." },
      quality: { label: "Qualität", hint: "Zeitaufwand gegen Klangtreue." },
      voice: { label: "Stimme", hint: "Größtenteils durch die Stimmbibliothek von Mirli ersetzt." },
      advanced: { label: "Erweitert", hint: "Alles andere, was diese Modellfamilie annimmt." },
    },
    none: "Dieses Modell hat keine Einstellungen für den Vortrag. Nur die Wörter, die Zeichensetzung und die gewählte Stimme steuern es. Gut zu wissen, bevor du den Text schreibst.",
    fewer: "Weniger Einstellungen",
    everythingElse: "Alles andere, was dieses Modell annimmt",
    nothingSet: "Nichts eingestellt. Gelesen wird mit den Standardwerten des Modells.",
    nothingSetFrom: {
      book: "Nichts eingestellt. Gelesen wird mit den Einstellungen des Buchs.",
      story: "Nichts eingestellt. Gelesen wird mit dem Vortrag der Story.",
    },
    changed: {
      one: "{count} Einstellung bei dieser Lesung.",
      other: "{count} Einstellungen bei dieser Lesung.",
    },
    resetAll: "Alles zurücksetzen",
    reset: "{name} zurücksetzen",
    turnsOn: "(schaltet {name} ein)",
  },

  job: {
    failed: "Der Job ist fehlgeschlagen.",
    cancelled: "Abgebrochen.",
  },

  clips: {
    count: { one: "{count} Clip", other: "{count} Clips" },
    tidy: "Clip bereinigen",
    tidyHint:
      "Schneidet Stille an beiden Enden ab und nimmt übersteuerte Spitzen zurück. Macht einen Clip nie lauter und ändert nie seinen Klang, denn der ist die Stimme.",
    remove: "Clip {n} entfernen",
    needsOne: "Eine Stimme braucht mindestens einen Clip",
    transcriptOf: "Transkript von Clip {n}",
    transcriptPlaceholder: "Genauen Wortlaut dieses Clips eingeben",
    joined: "Was das Modell hört, aneinandergefügt:",
    full: "Das sind {max} Clips, mehr fasst eine Stimme nicht. Entferne einen, um einen anderen hinzuzufügen.",
    several:
      "Mehrere Clips desselben Sprechers ergeben einen besseren Klon als einer. Drei bis fünf kurze Clips reichen völlig.",
    newTranscript: "Transkript des neuen Clips",
    newTranscriptPlaceholder: "Der genaue Wortlaut des Clips, den du hinzufügst",
    fishAudio: "Für Fish Audio erforderlich.",
    addFile: "Datei hinzufügen",
    stop: "Stopp · {seconds} s",
    record: "Aufnehmen",
    recordAgain: "Neu aufnehmen",
    adding: "Wird hinzugefügt…",
    addTake: "Diesen Take hinzufügen",
  },

  menu: {
    moreFor: "Mehr zu {name}",
    clips: "Clips",
    history: "Verlauf",
    historyCount: "Verlauf ({count})",
    redrawAvatar: "Avatar neu zeichnen",
    drawAvatar: "Avatar zeichnen",
    export: "Stimmdatei exportieren",
    cloneDeleted: "Der Referenzclip wird mit gelöscht. Damit gelesene Sounds bleiben.",
    builtinDeleted: "Die integrierte Stimme selbst bleibt im Modell.",
  },

  list: {
    kind: "Art",
    view: "Ansicht",
    grid: "Raster",
    list: "Liste",
    play: "Referenzclip von {name} abspielen",
    pause: "Referenzclip von {name} pausieren",
    tryNamed: "{name} testen",
    notInstalled: "{name} ist nicht installiert",
    install: "{name} installieren",
    reads: "Lesungen",
    noNotes: "Keine Notizen",
  },

  panel: {
    label: "Stimmdetails",
    close: "Details schließen",
    voiceName: "Name der Stimme",
    builtinNamed: "Integriert: {id}",
    notesPlaceholder: "Notizen hinzufügen: Akzent, Klang, Herkunft des Clips",
    attributes: "Merkmale",
    clips: "Clips",
    reads: "Lesungen",
    latest: "neueste {shown} von {total}",
    noReads: "Mit dieser Stimme wurde noch nichts gelesen. Teste sie oben oder besetz sie in einem Skript.",
    showMore: "Mehr anzeigen",
    readsNote:
      "Lesungen und Umwandlungen mit einer Stimme. Dialoge mit mehreren Sprechern sind in der <library>Bibliothek</library>.",
    modelMissing:
      "{model} ist nicht installiert, deshalb gibt es für diese Stimme keine Vorschau. <models>Zu den Modellen</models>",
    noModel: "Kein Text-to-Speech-Modell ist bereit. <models>Zu den Modellen</models>",
    readsThrough: "Liest mit {model}",
    closeTest: "Testlesung schließen",
    linePlaceholder: "Eine kurze Zeile, die diese Stimme sagen soll…",
    read: "Vorlesen",
    readsOn: "Liest mit",
    unpinned: "Nicht festgelegt: das erste bereite Modell",
    pinnedMissing: "{model} (nicht installiert)",
    modelHint:
      "Liest diese Stimme überall: Skripte, Storys und Hörbücher. Aufgeführt sind nur Modelle, die aus einem Clip klonen.",
  },

  recorder: {
    insecure: "Zum Aufnehmen ist eine sichere Seite nötig. Öffne Mirli über localhost (oder https) und versuch es noch einmal.",
    unsupported: "Dieser Browser kann kein Audio aufnehmen.",
    inputGone: "Dieser Eingang ist nicht mehr verfügbar. Es wird wieder der Standardeingang verwendet.",
    denied: "Der Mikrofonzugriff wurde verweigert. Erlaube ihn in den Website-Einstellungen deines Browsers und versuch es noch einmal.",
    none: "Kein Mikrofon gefunden.",
    inUse: "Das Mikrofon wird von einer anderen App verwendet.",
    failed: "Die Aufnahme konnte nicht gestartet werden.",
    failedWith: "Die Aufnahme konnte nicht gestartet werden ({error}).",
    empty: "Der Take ist leer. Prüf das Eingabegerät und versuch es noch einmal.",
  },

  make: {
    noCloneModels:
      "Keines deiner installierten Text-to-Speech-Modelle kann mit einem Referenzclip lesen. <models>Modelle ansehen</models>.",
    notesPlaceholder: "optional: Akzent, Klang, Herkunft",
    consent:
      "Klon deine eigene Stimme oder die von jemandem, der zugestimmt hat. Die Lizenzen der meisten Modelle verlangen keine Einwilligung, sie einzuholen liegt also bei dir.",
    inputLevel: "Eingangspegel",
    input: "Eingang",
    systemDefault: "Systemstandard",
    microphone: "Mikrofon {n}",
    builtinTied:
      "Gespeicherte integrierte Stimmen bleiben an {model} gebunden und lassen sich weder mit einem anderen Modell noch als Ziel einer Umwandlung verwenden.",
    builtinsTied:
      "Integrierte Stimmen bleiben an das Modell gebunden, das sie mitbringt, und lassen sich weder mit einem anderen noch als Ziel einer Umwandlung verwenden.",
  },

  add: {
    title: "Stimme hinzufügen",
    about:
      "Klon eine aus einem hochgeladenen oder aufgenommenen Clip, oder speichere eine, die ein Modell schon mitbringt.",
    titleFromSound: "Stimme aus diesem Sound machen",
    aboutFromSound: "„{name}“ wird zum Referenzclip. Der Sound selbst bleibt, wie er ist.",
    modelHint: "Die Stimme spricht überall über dieses Modell, sonst muss also nichts danach fragen.",
    transcript: "Referenztranskript",
    transcriptPlaceholder: "Der genaue Wortlaut dieses Referenzclips",
    transcriptHint:
      "Zum Generieren mit Fish Audio erforderlich. Schreib dieses Audio wortgetreu auf. Das ist nicht der neue Text, den die Stimme sagen soll.",
    cleanHint:
      "Ein paar Sekunden saubere Sprache von einer einzigen Person klonen am besten. Musik und Raumgeräusche landen im Klon. Nach dem Speichern kannst du weitere Clips desselben Sprechers hinzufügen.",
    tabs: {
      upload: "Hochladen",
      record: "Aufnehmen",
      builtin: "Integriert",
    },
    chooseFile: "Audiodatei auswählen",
    chooseAnother: "Andere Datei auswählen",
    startRecording: "Aufnahme starten",
    recordAgain: "Neu aufnehmen",
    discard: "Verwerfen",
    discardTake: "Diesen Take verwerfen",
    noBuiltins:
      "Keines deiner installierten Text-to-Speech-Modelle bringt benannte Stimmen mit. <models>Modelle ansehen</models>, oder lad stattdessen einen Clip hoch.",
  },

  create: {
    title: "Stimme erstellen",
    intro: "Jede Stimme hier entsteht auf deinem Rechner. Wähl, womit diese beginnt.",
    range: "Min. {min} s · Max. {max} s",
    noAudio: "Kein Audio nötig",
    create: "Erstellen",
    clone: "Klonen",
    cloneAbout:
      "Kopiere einen Sprecher aus hochgeladenen oder aufgenommenen Clips, bis zu fünf von derselben Person.",
    describe: "Beschreiben",
    describeAbout: "Schreib, wie sie klingt, hör dir drei Takes an und behalt einen.",
    builtin: "Integriert",
    builtinAbout:
      "Speichere eine benannte Stimme, die ein Text-to-Speech-Modell schon mitbringt. Sie bleibt an dieses Modell gebunden.",
    import: "Importieren",
    importAbout:
      "Hol eine .soundbox-voice.json herein, die Mirli auf einem anderen Rechner exportiert hat, oder ein Backup.",
    oneFile: "Eine Stimmdatei",
    chooseFile: "Datei auswählen",
    fromLibrary:
      "Du hast schon einen Sound in deiner Bibliothek? <library>Öffne ihn</library> und wähl <menu>Stimme daraus machen</menu>. Er landet als erster Clip unter „Klonen“.",
  },

  clone: {
    title: "Stimme klonen",
    intro:
      "Saubere Sprache von einer einzigen Person klont am besten. Musik und Raumgeräusche landen im Klon.",
    noSpeech: "In diesem Clip wurde keine Sprache gefunden.",
    transcribeFailed: "Transkription fehlgeschlagen.",
    noTranscriber:
      "Es ist kein Transkriptionsmodell installiert. Lad Qwen3-ASR auf der Modellseite herunter.",
    atMost: "Eine Stimme fasst höchstens {max} Clips.",
    recording: "Aufnahme {n}",
    tooShort: "Clip {n} ist kürzer als {min} s.",
    tooLong: "Clip {n} ist länger als {max} s.",
    tooLongTogether: "Alle Clips zusammen müssen unter {max} s bleiben.",
    drop: "Audiodateien hochladen oder aufnehmen",
    full: "{max} von {max} Clips. Entferne einen, um einen anderen hinzuzufügen",
    limits: "Jeder Clip {min}–{max} s · bis zu {clips} Clips",
    uploadFiles: "Dateien hochladen",
    recordAudio: "Audio aufnehmen",
    enough:
      "Ein paar Sekunden klare Sprache reichen für den Anfang. Mehr Clips desselben Sprechers geben dem Modell mehr Material, insgesamt bis zu {max} Sekunden.",
    loadingSound: "Sound aus der Bibliothek wird geladen…",
    noClips: "Noch keine Clips.",
    transcribe: "Transkribieren",
    transcribeClip: "Clip {n} transkribieren",
    transcribing: "Wird transkribiert…",
    transcriptFor: "Transkript für Clip {n}",
    transcriptPlaceholder: "Transkript: der genaue Wortlaut (optional, Fish Audio braucht es)",
  },

  builtin: {
    title: "Integrierte Stimme speichern",
    none: "Keines deiner installierten Text-to-Speech-Modelle bringt benannte Stimmen mit. <models>Modelle ansehen</models> oder stattdessen <clone>eine klonen</clone>.",
  },

  design: {
    title: "Stimme beschreiben",
    noModel: "Kein Modell für Stimmentwurf installiert. <models>Modelle ansehen</models>",
    description: "Beschreibung",
    sampleLine: "Beispielzeile",
    generating: "Wird generiert…",
    generate: { one: "{count} Take generieren", other: "{count} Takes generieren" },
    takes: "Takes",
    take: "Take {n}",
    speaksWith: "Spricht mit",
    needsCloner:
      "{model} braucht ein Klonmodell, um eine Stimme zu speichern. <models>Modelle ansehen</models>",
  },

  lab: {
    singing: "Singstimmen",
    newVoice: "Neue Stimme",
    moreActions: "Weitere Aktionen für Stimmen",
    importFile: "Stimmdatei importieren",
    catalogFailed: "Modellkatalog konnte nicht geladen werden",
    noModel:
      "Es ist kein Text-to-Speech-Modell installiert. Stimmen lassen sich hier also speichern, aber nicht anhören. <models>Zu den Modellen</models>.",
    tabs: {
      all: "Alle",
      clone: "Geklont",
      builtin: "Integriert",
    },
    searchPlaceholder: "Stimmen suchen…",
    anyModel: "Alle Modelle",
    loadFailed: "Stimmen konnten nicht geladen werden",
    empty: "Noch keine Stimmen",
    addFirst: "Erste Stimme hinzufügen",
    emptyHint:
      "Es gibt drei Wege zu einer Stimme: <b>Lad</b> ein paar Sekunden sauberes Audio mit nur einem Sprecher zum Klonen hoch, <b>nimm</b> einen Clip direkt mit dem Mikrofon auf, oder speichere eine der <b>integrierten</b> Stimmen, die ein Text-to-Speech-Modell schon mitbringt.",
    noMatches: "Keine passenden Stimmen. <clear>Filter zurücksetzen</clear>.",
  },

  compare: {
    title: "Stimmen vergleichen",
    about:
      "Wähl zwei bis vier Stimmen und eine Zeile. Jede liest sie mit ihrem eigenen Modell, eine nach der anderen, und die Takes landen nebeneinander. Dieselben Worte direkt hintereinander zu hören ist der schnellste Weg zur Entscheidung.",
    group: "Stimmen zum Vergleichen",
    modelMissing: "{model} ist nicht installiert",
    noModel: "Kein Text-to-Speech-Modell ist bereit",
    full: "Höchstens vier. Nimm eine heraus, um {name} hinzuzufügen",
    linePlaceholder: "Eine Zeile, die jede Stimme sagen soll…",
    pickMore: { one: "Noch {count} wählen", other: "Noch {count} wählen" },
    read: { one: "Mit {count} Stimme lesen", other: "Mit {count} Stimmen lesen" },
    clear: "Zurücksetzen",
    couldNotStart: "Konnte nicht gestartet werden.",
    stopped: "Gestoppt, bevor sie dran war.",
    queued: "Wartet, liest nach {letter}.",
  },

  convert: {
    title: "Stimme umwandeln",
    about:
      "Behalt die Performance, wechsle den Sprecher: Ein Sound aus deiner Bibliothek wird mit einer deiner geklonten Stimmen neu gesungen.",
    source: "Ausgangssound",
    pickSound: "Sound wählen",
    target: "Zielstimme",
    noClones: "Keine Klone",
    hint: "Nur geklonte Stimmen können Ziel einer Umwandlung sein. Das Modell braucht den Referenzclip zum Abgleich, und den hat eine integrierte Stimme nicht.",
    convert: "Umwandeln",
  },
};

export default voices;

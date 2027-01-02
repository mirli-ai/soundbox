import type { callsText } from "../../en/app/calls";
import type { TranslationOf } from "../../messages";

const calls: TranslationOf<typeof callsText> = {
  backToCalls: "Zurück zu den Anrufen",
  newCharacter: "Neue Figur",
  callName: "{name} anrufen",
  number: "Nr. {number}",

  home: {
    eyebrow: "Anrufe",
    title: "Anrufe",
    intro:
      "Sprachanrufe mit Figuren in Echtzeit, auf deiner eigenen GPU. Du redest, sie antworten laut mit ihrer eigenen Stimme, und du kannst ihnen jederzeit ins Wort fallen.",
    unreachable: "Der Mirli-Server ist nicht erreichbar: {error}",
    voiceTag: "Stimme",
    characterTag: "Figur",
    talkToMirli: "Mit Mirli sprechen",
    talkToMirliHint: "Ein Sprachanruf mit Mirli persönlich, mit Live-Untertiteln.",
    newCharacterHint:
      "Schreib, wer die Figur ist, und wähl eine Stimme. Ein Porträt ist optional: Lad eines hoch oder lass Mirli es zeichnen.",
    characters: "Figuren",
    loading: "Wird geladen…",
    charactersFailed: "Figuren konnten nicht geladen werden: {error}",
    voiceCall: "Sprachanruf mit {name}",
    edit: "{name} bearbeiten",
    recent: "Letzte Anrufe",
    free: "Anrufe auf diesem Rechner sind kostenlos und unbegrenzt.",
    freeAndTalked:
      "Anrufe auf diesem Rechner sind kostenlos und unbegrenzt. Gesprächszeit seit dem Start von Mirli: {time}.",
    when: "wann",
    with: "mit",
    length: "Länge",
    worker: {
      loading: "Voice-Worker …",
      unknown: "Voice-Worker: Status unbekannt",
      running: "Voice-Worker läuft",
      ready: "Voice-Worker bereit",
      down: "Voice-Worker läuft nicht",
    },
  },

  setup: {
    unsupported: "Anrufe brauchen Windows und eine NVIDIA-GPU.",
    notRunning:
      "Der Voice-Worker läuft nicht. Er braucht Windows, eine NVIDIA-GPU und eine <guide>eigene Einrichtung</guide>.",
    begin: "Anrufe einrichten",
    running: "Anrufe werden eingerichtet",
    progress: "Einrichtung der Anrufe",
    size: "{size} Download",
    sizeUnknown: "Download",
  },

  voicePicker: {
    label: "Stimme",
    default: "Standardstimme",
    saved: "Gespeicherte Stimme",
  },

  editor: {
    characterTag: "Figur",
    newCharacterTag: "neue Figur",
    loadFailed: "Diese Figur konnte nicht geladen werden: {error}",
    nameMissing: "Gib der Figur einen Namen.",
    promptMissing: "Beschreib das Porträt, das gezeichnet werden soll.",
    confirmDelete: "{name} löschen? Persona und Porträt werden mit gelöscht.",
    drawnOnSave: "Wird beim Speichern gezeichnet",
    portrait: "Porträt",
    portraitOptional: "Porträt <optional>(optional)</optional>",
    sources: {
      keep: "Behalten",
      none: "Keins",
      upload: "Hochladen",
      draw: "Zeichnen",
    },
    pickAnother: "Anderes wählen",
    replacePortrait: "Porträt ersetzen",
    uploadPortrait: "Porträt hochladen",
    clearUpload: "Upload entfernen",
    portraitPrompt: "Beschreibung des Porträts",
    portraitPromptPlaceholder:
      "Foto einer freundlichen Frau in den Vierzigern, lockiges graues Haar, grüne Schürze, Blick in die Kamera, warmes Licht",
    portraitHint: "Erscheint auf der Karte und während des Anrufs. Ohne Porträt zeigt die Karte den Anfangsbuchstaben.",
    name: "Name",
    namePlaceholder: "Rosa",
    persona: "Persona",
    personaPlaceholder: "Leer lassen für einen freundlichen Standard",
    personaHint:
      "Wer die Figur ist, wie sie redet, wonach sie fragt. Alles, was sie sagt, wird laut gesprochen, also verlang einfache gesprochene Sätze: keine Listen, keine Emojis, nichts in Klammern.",
    voice: "Stimme",
    voiceHint:
      "Anrufe nutzen deine gespeicherten Stimmen. Ist keine gewählt, wird eine gespeicherte Stimme mit dem Namen der Figur verwendet, falls es eine gibt.",
    drawAndSave: "Zeichnen und speichern",
    drawAndCreate: "Zeichnen und erstellen",
    create: "Figur erstellen",
    saved: "Gespeichert.",
  },

  makeVoice: {
    open: "Anrufstimme aus einem Preset machen",
    title: "Anrufstimme machen",
    intro:
      "Eine Preset-Stimme liest dein Skript, und dieser Clip wird zur Stimme bei Anrufen. Auch der Vortrag wird übernommen, also schreib so, wie {name} reden würde.",
    introNoName:
      "Eine Preset-Stimme liest dein Skript, und dieser Clip wird zur Stimme bei Anrufen. Auch der Vortrag wird übernommen, also schreib so, wie die Figur reden würde.",
    empty:
      "Noch keine Preset-Stimmen. Speichere eine unter „Stimmen“ („Neue Stimme“, dann „Integriert“) und komm dann zurück.",
    preset: "Preset-Stimme",
    script: "Skript",
    length:
      "Etwa {seconds} s. Anrufe nutzen die ersten {max} s, ziel also auf 8 bis {max}: ein, zwei Zeilen in eigenen Worten, mit einer Frage.",
    saveAs: "Speichern als",
    voiceName: "Stimme: {name}",
    voiceNameDefault: "Anrufstimme",
    noSound: "Die Lesung endete ohne Sound.",
    notFinished: "Die Lesung wurde nicht fertig.",
    readAgain: "Noch einmal lesen",
    use: "Diese Stimme verwenden",
    reading: "Wird gelesen: {percent} %",
    read: "Vorlesen",
  },

  call: {
    header: "Anruf Nr. {number} · {name}",
    states: {
      off: "bereit",
      starting: "verbindet",
      idle: "du bist dran",
      listening: "hört zu",
      thinking: "denkt nach",
      speaking: "spricht",
      error: "Fehler",
      closed: "Anruf beendet",
    },
    saySomething: "Sag etwas.",
    onNow: "{name} ist jetzt am Apparat.",
    switchFailed: "Wechsel fehlgeschlagen: {error}",
    switchTitle: "jemand anderen ans Telefon holen",
    callSomeone: "{name} anrufen.",
    justTalk: "Red einfach los.",
    aboutSomeone: "Ein Sprachanruf mit {name}: Live-Untertitel, und du kannst jederzeit dazwischenreden.",
    aboutMirli: "Ein Sprachanruf mit Mirli: Live-Untertitel, und du kannst jederzeit dazwischenreden.",
    connecting: "Verbindet…",
    start: "Sprachanruf starten",
    mute: "Stumm",
    muted: "Stumm an",
    type: "Tippen",
    switch: "Wechseln",
    smallerText: "Kleinerer Text",
    biggerText: "Größerer Text",
    end: "Auflegen",
    message: "Nachricht",
    messagePlaceholder: "Tippen statt reden",
    send: "Senden",
  },

  ended: {
    label: "Anruf beendet",
    title: "Anruf beendet.",
    summary: "Anruf mit {name} · {time}",
    replies: { one: "{count} Antwort", other: "{count} Antworten" },
    reasons: {
      dropped: "Die Verbindung ist abgebrochen.",
      lapsed: "Zeitüberschreitung beim Anruf.",
      ended: "Der Server hat den Anruf beendet.",
      replaced: "Dieser Anruf wurde in einem anderen Tab fortgesetzt.",
      error: "Der Anruf wurde durch einen Fehler beendet.",
    },
    again: "{name} noch einmal anrufen",
    back: "Zurück zum Anfang",
  },

  problems: {
    serverUnreachable: "Der Mirli-Server ist nicht erreichbar.",
    workerUnreachable: "Der Voice-Worker für Live-Anrufe ist nicht erreichbar.",
    workerRefused: "Der Voice-Worker für Live-Anrufe hat den Anruf abgelehnt.",
    notTold: {
      one: "Der Anruf ist hier beendet, aber Mirli konnte nicht benachrichtigt werden ({error}). Die Leitung wird in etwa {count} Sekunde von selbst frei.",
      other:
        "Der Anruf ist hier beendet, aber Mirli konnte nicht benachrichtigt werden ({error}). Die Leitung wird in etwa {count} Sekunden von selbst frei.",
    },
    newVoice: "Stimme: {name}. Die erste Antwort mit einer neuen Stimme kann ein paar Sekunden dauern.",
    micRefusedTyped:
      "Der Mikrofonzugriff wurde verweigert, deshalb läuft dieser Anruf per Tastatur. Erlaub das Mikrofon und ruf noch einmal an, um zu sprechen.",
    noMic: "Kein Mikrofon gefunden, deshalb läuft dieser Anruf per Tastatur.",
    micRefused: "Der Mikrofonzugriff wurde verweigert. Erlaub ihn für diese Seite und versuch es noch einmal.",
  },
};

export default calls;

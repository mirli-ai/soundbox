import type { consoleText } from "../../en/app/console";
import type { TranslationOf } from "../../messages";

const consoleDesk: TranslationOf<typeof consoleText> = {
  title: "Konsole",
  meter: "Fortschritt: {percent} %",
  tagline: "Konsole · Mk I · Text-to-SFX-Rack",

  lamps: {
    power: "Power",
    ready: "Bereit",
    busy: "Belegt",
    error: "Fehl.",
  },

  phases: {
    queued: "WARTET",
    installing: "INSTALL",
    loading: "LÄDT",
    downloading: "HOLT",
    generating: "RENDERT",
    encoding: "KODIERT",
    done: "FERTIG",
    busy: "BELEGT",
    error: "FEHLER",
    ready: "BEREIT",
    starting: "STARTET",
  },

  session: "Sitzung {id}",
  newSession: "neue Sitzung",
  switchToChat: "Zur Chatansicht wechseln",
  chatHint: "Chatansicht (gleiche Sitzung)",

  model: {
    title: "Modell",
    mono: "mono",
    stereo: "stereo",
    scanning: "Suche läuft…",
    none: "Keine Modelle gemeldet",
    tooltip: "{name} · {status} · max. {seconds} s · {licence}",
    statuses: {
      not_installed: "nicht installiert",
      needs_runtime: "braucht Runtime",
      installed: "installiert",
      downloading: "lädt herunter",
      loaded: "geladen",
      incomplete: "unvollständig",
      error: "Fehler",
    },
    install: "unter „Modelle“ installieren →",
  },

  program: {
    title: "Programm",
    hint: "Material · Aktion · Raum",
    enhance: "verbessern",
    enhancing: "verbessert…",
    undo: "rückgängig",
    placeholder: "schwere Holzkiste fällt auf einen Betonboden, nah mikrofoniert, trockener Raum",
    prompt: "Prompt",
    reject: "Ohne",
    rejectHint: "Negativer Prompt: was vermieden werden soll",
    rejectUnsupported: "Dieses Modell unterstützt keinen negativen Prompt",
    negativePlaceholder: "Hall, Musik, Stimmen",
    notWired: "bei diesem Modell nicht belegt",
    negativePrompt: "Negativer Prompt",
  },

  transport: {
    title: "Transport",
    gen: "Gen",
    generate: "Generieren",
    queueAnother: "Weitere Generierung einreihen",
    stop: "Stopp",
    stopLabel: "Laufenden Job stoppen",
    estimate: "Ca.",
    takes: "Varianten",
    out: "Out",
    queuePosition: "Nr. {position} in der Warteschlange",
  },

  parameters: {
    title: "Parameter",
    hint: "{model} · Doppelklick auf einen Regler setzt ihn zurück",
    length: "Länge",
    takes: "Varianten",
    steps: "Steps",
    guidance: "Guidance",
    seed: "Seed",
    random: "ZUFALL",
    roll: "Neuen Seed würfeln",
    rollHint: "Neuen Seed würfeln und sperren",
    lock: "Sperre",
    lockHint: "Gesperrt: jedes Mal derselbe Seed. Entsperrt: ein neuer Seed pro Generierung.",
  },

  controls: {
    drag: "Ziehen",
    dragReset: "Ziehen · Doppelklick setzt zurück",
    turn: "Hoch/runter ziehen · Shift für fein",
    turnReset: "Hoch/runter ziehen · Shift für fein · Doppelklick setzt zurück",
  },

  patches: {
    title: "Patch-Speicher",
    store: "Store",
    storeHint: "Aktivieren, dann einen Platz drücken, um ihn mit dem aktuellen Panel zu überschreiben",
    clear: "Clr",
    clearHint: "Aktivieren, dann einen Platz drücken, um ihn zu leeren",
    pressToOverwrite: "Drücken zum Überschreiben",
    pressToClear: "Drücken zum Leeren",
    pressToRecall: "Drücken zum Abrufen",
    emptyHint: "Leer: drücken, um das aktuelle Panel zu speichern",
    empty: "leer",
    unnamed: "ohne Namen",
    about:
      "Ein Platz speichert jeden Regler samt Prompt. Leerer Platz: drücken zum Speichern. Belegter Platz: drücken zum Abrufen. Aktiviere vorher „Store“ oder „Clr“, um ihn zu überschreiben oder zu leeren. Nur in diesem Browser gespeichert.",
  },

  monitor: {
    title: "Monitor",
    sounds: { one: "{count} Sound", other: "{count} Sounds" },
    none: "leer",
    empty: "Hier erscheint die Ausgabe. Alles, was du renderst, liegt auch in der Bibliothek.",
    lostContact: "Verbindung zum Job-Stream verloren: {error}",
    recall: "Ins Panel laden",
    recallLabel: "Diese Einstellungen ins Panel laden",
    failed: "Der Job ist fehlgeschlagen.",
    cancelled: "Abgebrochen",
  },

  summary: {
    seed: "Seed {seed}",
    steps: "{steps} Steps",
    without: "ohne „{prompt}“",
  },

  instruments: {
    drums: "Schlagzeug",
    vocals: "Gesang",
    bass: "Bass",
    guitar: "Gitarre",
    keys: "Keys",
    other: "Rest",
  },
};

export default consoleDesk;

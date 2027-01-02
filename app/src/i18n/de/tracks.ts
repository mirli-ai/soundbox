import type { Messages } from "../en";

const tracks: Messages["tracks"] = {
  player: {
    position: "Position",
    positionValue: "{time} von {duration}",
    play: "{title} abspielen",
    pause: "{title} pausieren",
    nowPlaying: "Läuft gerade",
    closePlayer: "Player schließen",
    previous: "Zurück",
    next: "Weiter",
  },
  rail: {
    label: "Auf dieser Seite",
  },
  shelf: {
    back: "Zurückscrollen",
    forward: "Weiterscrollen",
    backNamed: "{title} zurückscrollen",
    forwardNamed: "{title} weiterscrollen",
  },
  voices: {
    search: "Stimmen suchen",
    filters: "Filter",
    count: "{shown} von {total} Stimmen",
    none: "Keine passenden Stimmen",
    clear: "Filter löschen",
  },
  samples: {
    placeholder: "Platzhalter",
    placeholderLog: "platzhalter",
    placeholderNote: "Kein Modell-Render.",
    otherModel: "{title} auf einem anderen Modell anhören",
    copyPrompt: "Prompt kopieren",
    download: "{title} herunterladen",
    filter: "Samples filtern (insgesamt {count})",
    filterLabel: "Samples filtern",
    byModel: "Nach Modell",
    allModels: "Alle Modelle",
    comparedOne:
      "Ein Prompt hier ist auf mehr als einem Modell gerendert. Schalte unter dem Prompt um, um dieselben Worte auf einem anderen Modell zu hören.",
    comparedMany:
      "Prompts, die hier auf mehr als einem Modell gerendert sind: {count}. Schalte unter dem Prompt um, um dieselben Worte auf einem anderen Modell zu hören.",
    showMore: "{count} weitere anzeigen",
    none: "Kein Sample in dieser Sammlung passt dazu. Jeder Prompt auf der Seite ist ein Ausgangspunkt: Ändere ein Wort und generier genau den Sound, den du brauchst.",
  },
};

export default tracks;

import type { modelsText } from "../../en/app/models";
import type { TranslationOf } from "../../messages";

const models: TranslationOf<typeof modelsText> = {
  kinds: {
    sfx: "SFX",
    music: "Musik",
    speech: "Sprache",
    "voice-change": "Stimmwechsel",
    separation: "Trennung",
  },
  kindOther: "Sonstiges",
  remote: "Extern",
  notInList: "Nicht in deiner Liste",

  status: {
    not_installed: "Nicht installiert",
    needs_runtime: "Runtime fehlt",
    installed: "Installiert",
    downloading: "Lädt herunter",
    loaded: "Geladen",
    incomplete: "Unvollständig",
    error: "Fehler",
  },
  statusOutdated: "Update nötig",
  browserStatus: {
    notInstalled: "Verfügbar",
    installed: "Im Cache",
    downloading: "Wird geladen",
  },

  page: {
    title: "Modelle",
    introLocal:
      "Die Open-Weight-Modelle, die deine Sounds erzeugen. Es liegt immer nur eines im VRAM, ein anderes zu laden entlädt es.",
    introRemote:
      "Modelle, die woanders laufen: Jeder Render wird dorthin geschickt, es gibt also nichts herunterzuladen.",
    loadFailed: "Modelle konnten nicht geladen werden",
    emptyLocal: "Das Backend hat keine Modelle gemeldet.",
    emptyEndpoints:
      "Noch keine Modelle. Füg unter <settings>Einstellungen → Endpunkte</settings> einen eigenen Server oder eine gehostete API hinzu.",
    empty: "Hier sind noch keine Modelle verfügbar.",
    searchLabel: "Modelle suchen",
    searchPlaceholder: "Namen, Anbieter und Beschreibungen suchen",
    kindLabel: "Art",
    allKinds: "Alle",
    installedFilter: "Installiert · {count}",
    commercialFilter: "Kommerziell nutzbar",
    commercialFilterTitle: "Nur Modelle, deren Lizenz kommerzielle Nutzung ohne Bedingungen erlaubt.",
    fitsFilter: "Passt auf meine GPU",
    fitsFilterTitle: "Geschätzter VRAM höchstens so groß wie der dieser GPU ({size}).",
    clear: "Zurücksetzen",
    clearLabel: "Alle Filter zurücksetzen",
    noMatches: "Keine passenden Modelle.",
    rowLabel: "{model} von {vendor}, {status}. Details anzeigen",
    rowLabelNotInList: "{model} von {vendor}, nicht in deiner Liste. Details anzeigen",
    lastDownloadFailed: "Letzter Download fehlgeschlagen: {reason}",
  },

  actions: {
    resume: "Fortsetzen",
    resumeNamed: "Laden von {model} fortsetzen",
    repair: "Reparieren",
    repairNamed: "{model} reparieren: Fehlendes herunterladen",
    load: "Laden",
    loadNamed: "{model} laden",
    firstUseTitle: "Bei der ersten Nutzung werden {size} in diesen Browser übertragen",
    download: "Herunterladen",
    downloadNamed: "{model} herunterladen",
    unload: "Entladen",
    unloadNamed: "{model} entladen",
    add: "Hinzufügen",
    addNamed: "{model} zu deinen Modellen hinzufügen",
    deleteNamed: "{model} löschen",
  },

  downloadingWeights: "Gewichte werden heruntergeladen",

  browserLoad: {
    load: "Modell laden",
    loading: "Wird geladen: {percent} %",
    resume: "Laden fortsetzen",
    retry: "Erneut versuchen",
  },

  picker: {
    model: "Modell",
    choose: "Modell auswählen",
    loaded: "Geladen",
    cached: "Im Cache",
    loading: "Wird geladen",
    partial: "Teilweise",
    retry: "Erneut versuchen",
    firstUse: "Erste Nutzung",
    browseAll: "Alle Desktop-Modelle ansehen",
  },

  packs: {
    title: "Pakete",
    intro:
      "Je ein Modell für Soundeffekte, Musik und Stimme, passend zu diesem Rechner. Nur mit Lizenzen für kommerzielle Nutzung, alle anderen stehen in der Liste unten.",
    hide: "Pakete ausblenden",
    show: "Pakete anzeigen",
    tiers: {
      fast: {
        name: "Schnell",
        blurb: "Jeweils das leichteste Modell: schnelle Renders, läuft auf kleinen GPUs und auf der CPU.",
      },
      balanced: { name: "Ausgewogen", blurb: "Was die Ersteinrichtung für diesen Rechner wählen würde." },
      quality: { name: "Qualität", blurb: "Jeweils das größte Modell, das noch auf deine GPU passt." },
      max: {
        name: "Max",
        blurb: "Jeweils das größte Modell, ob es passt oder nicht. Für eine größere Karte oder viel Geduld.",
      },
    },
    intents: { sfx: "Soundeffekte", music: "Musik", voice: "Stimme" },
    allHere: "Alles in diesem Paket ist schon auf diesem Rechner.",
    overBudget: "Ein Teil davon ist größer, als deine GPU fassen kann.",
    installed: "Installiert",
    install: { one: "{count} Modell installieren", other: "{count} Modelle installieren" },
  },

  assistant: {
    title: "Prompt-Assistent",
    intro:
      "Ein kleines lokales Modell, das knappe Prompts so umschreibt, dass die Soundmodelle etwas damit anfangen können. Standardmäßig aus: Schalt es in den Einstellungen ein und wähl dort einen Modus.",
    engine: "Engine",
    engineMissing: "Führt das Modell aus, installiere sie zuerst.",
    install: "Installieren",
    recommended: "Empfohlen",
    active: "Aktiv",
    use: "Verwenden",
  },

  detail: {
    label: "Details zu {model}",
    close: "Details schließen",
    unverified: "Ungetestet",
    unverifiedTitle:
      "Noch niemand hat mit diesem Modell über Mirli einen Sound generiert: Standardwerte und sogar die Lizenz sind möglicherweise unbestätigt.",
    catalogNote:
      "Ein zusätzliches Modell, das über die audio.cpp-Runtime läuft. Füg es deiner Liste hinzu und lad es dann wie die anderen herunter.",
    selfTest: "Selbsttest",
    testing: "Wird getestet…",
    selfTestPassed:
      "{rendered} s Audio in {elapsed} s auf {device} gerendert, inklusive Laden. Es wurde nichts gespeichert.",
    selfTestFailed: "Der Selbsttest auf {device} ist fehlgeschlagen: {error}",
    selfTestFailedUnknown: "Der Selbsttest auf {device} ist fehlgeschlagen: unbekannter Fehler",
    unknownDevice: "unbekannt",
    selfTestNotStarted: "Der Selbsttest konnte nicht gestartet werden.",
    downloadFailed: "Der Download ist fehlgeschlagen.",
    downloadingModel: "Download von {model}",
    downloadingModelAt: "Download von {model}, {date}",
    incomplete:
      "Der Download wurde nicht abgeschlossen, diese Gewichte sind also nicht nutzbar. „Reparieren“ lädt das Fehlende herunter, was schon auf der Festplatte ist, bleibt erhalten.",
    gated:
      "Das ist ein zugangsbeschränktes Repository. Der Download braucht <em>beide</em> Schritte: Ein Token allein reicht nicht, und fehlt einer davon, kommt ein 403.",
    gatedAccept: "Akzeptiere die Lizenz auf <repo>{repo}</repo> mit demselben Hugging-Face-Konto.",
    gatedToken: "Füg in den <settings>Einstellungen</settings> ein Zugriffstoken mit Leserechten hinzu.",
    gatedTokenDone: "Zugriffstoken in den <settings>Einstellungen</settings> hinzugefügt: erledigt.",
    needsNewerRuntime: "Braucht audio.cpp {version} oder neuer.",
    needsNewerRuntimeUnknown: "Braucht eine neuere Version von audio.cpp.",
    needsRuntime:
      "Die Gewichte sind heruntergeladen, aber die audio.cpp-Runtime, auf der {model} läuft, ist noch nicht installiert. Es ist ein einmaliger Download, den sich alle Modelle teilen.",
    needsVirtualenv:
      "{model} braucht ein eigenes Virtualenv, deshalb kann Mirli es nicht automatisch installieren.",
    setupGuide: "Siehe <guide>Einrichtungsanleitung</guide>.",
    licence: "Lizenz",
    specs: "Technische Daten",
    settings: "Unterstützte Einstellungen",
    files: "Dateien",
    vramEstimate: "VRAM (geschätzt)",
    maxDuration: "Max. Dauer",
    sampleRate: "Abtastrate",
    channels: "Kanäle",
    stereo: "Stereo",
    mono: "Mono",
    endpointNote: "Bearbeite oder entferne diesen Endpunkt unter Einstellungen → Endpunkte.",
    deleteWeights: "Gewichte löschen",
    removeFromList: "Aus Liste entfernen",
    nonCommercialTitle: "Dieses Modell verbietet kommerzielle Nutzung",
    nonCommercialBody:
      "{model} steht unter <license>{license}</license>, kommerzielle Nutzung ist damit nicht erlaubt. Audio, das du damit generierst, darf nicht in einem Produkt, einem Kundenprojekt oder irgendetwas Monetarisiertem landen.",
    nonCommercialConfirm: "Verstanden, trotzdem laden",
    deleteTitle: "Gespeicherte Gewichte löschen?",
    deleteBody:
      "Die Gewichte für {model} werden von der Festplatte entfernt. Du kannst sie später erneut herunterladen.",
  },

  runtime: {
    label: "audio.cpp-Runtime",
    updateLabel: "Update der audio.cpp-Runtime",
    installing: "Die audio.cpp-Runtime wird installiert",
    updating: "Die audio.cpp-Runtime wird aktualisiert",
    install: "Runtime installieren",
    update: "Runtime aktualisieren",
    installFailed: "Die Installation ist fehlgeschlagen.",
    downloadsOff:
      "Dieser Server erlaubt keine Downloads. Wer ihn betreibt, muss audio.cpp selbst installieren.",
    badOverride:
      "<env>MIRLI_AUDIOCPP_BIN</env> steht auf <path>{path}</path>, aber dort liegt keine Datei, deshalb kann kein Modell laufen. Korrigiere den Pfad, oder entferne die Variable und starte Mirli neu, damit es eine eigene Kopie installiert.",
    missing: "Die audio.cpp-Runtime ist noch nicht installiert",
    missingBody:
      "Jedes Modell hier läuft darauf. Beim Herunterladen eines Modells wird sie zuerst installiert, oder du installierst sie jetzt: Es ist ein einmaliger Download, den sich alle Modelle teilen.",
    available: "audio.cpp {version} verfügbar",
    modelsNeedNewer: "Einige Modelle brauchen ein neueres audio.cpp",
    installedVersion: "Installiert: {version}",
    neededBy: "Gebraucht von {models}",
    neededByMore: "Gebraucht von {models} und {count} weiteren",
  },

  notReady: {
    notInstalled: "{model} ist noch nicht installiert. Lad es vor dem Generieren unter „Modelle“ herunter.",
    runtimeOutdated: "{model} braucht audio.cpp {version} oder neuer. Aktualisiere die Runtime unter „Modelle“.",
    runtimeOutdatedUnknown:
      "{model} braucht eine neuere Version von audio.cpp. Aktualisiere die Runtime unter „Modelle“.",
    needsPackages: "Für {model} muss Folgendes installiert sein: {packages}. Den Installationsbefehl findest du unter „Modelle“.",
    runtimeMissing: "Für {model} fehlt die Runtime. Den Installationsbefehl findest du unter „Modelle“.",
    downloading:
      "Die Gewichte für {model} werden noch heruntergeladen. „Generieren“ ist verfügbar, sobald das fertig ist.",
    incomplete:
      "Der Download von {model} wurde nicht abgeschlossen, die Gewichte sind also nicht nutzbar. Repariere es unter „Modelle“, was schon da ist, bleibt erhalten.",
    error: "{model} ist in einem Fehlerzustand und kann gerade nichts generieren.",
    unknown: "{model} ist nicht bereit zum Generieren.",
  },

  blocker: {
    loadingModels: "Die Modellliste wird geladen.",
    noModel: "Noch kein Modell ausgewählt.",
    noModelLink: "Unter „Modelle“ auswählen",
    browserNotLoaded: "Lad dieses Modell, um loszulegen.",
    notInstalled: "{model} ist nicht installiert: Vor dem ersten Lauf müssen die Gewichte heruntergeladen werden.",
    notInstalledLink: "Unter „Modelle“ herunterladen",
    runtimeOutdated: "{model} braucht audio.cpp {version} oder neuer.",
    runtimeOutdatedUnknown: "{model} braucht eine neuere Version von audio.cpp.",
    runtimeOutdatedLink: "Runtime unter „Modelle“ aktualisieren",
    needsPackages:
      "{model} ist heruntergeladen, aber dieser Server hat keine Runtime dafür (nötig: {packages}).",
    runtimeMissing: "{model} ist heruntergeladen, aber dieser Server hat keine Runtime dafür.",
    runtimeMissingLink: "Installationsbefehl unter „Modelle“ ansehen",
    browserLoading: "Das Modell wird in deinem Browser geladen.",
    downloading: "{model} wird noch heruntergeladen. Danach wird „Generieren“ freigeschaltet.",
    downloadingLink: "Fortschritt unter „Modelle“ ansehen",
    browserPartial: "Teilweise geladen. Öffne die Modellauswahl, um fortzufahren.",
    incomplete:
      "Der Download von {model} wurde nicht abgeschlossen, die Gewichte sind also noch nicht nutzbar. Was schon da ist, bleibt erhalten.",
    incompleteLink: "Unter „Modelle“ reparieren",
    browserError:
      "Dieses Modell konnte nicht geladen werden. Öffne die Modellauswahl, um es erneut zu versuchen oder ein anderes zu wählen.",
    error: "{model} ist in einem Fehlerzustand und kann gerade nichts generieren.",
    openModels: "Modelle öffnen",
    cannotEdit: {
      extend: "{model} kann keine Sounds verlängern. Wähl ein Modell, das es kann.",
      cover: "{model} kann keine Sounds covern. Wähl ein Modell, das es kann.",
      repaint: "{model} kann keine Ausschnitte neu generieren. Wähl ein Modell, das es kann.",
    },
    cannotEditLink: "Modelle vergleichen",
    extendTooShort: "Zum Verlängern muss die Dauer über den {seconds} s des Originals liegen.",
    loopTooShort: "Ein Loop braucht mindestens {seconds} s.",
    emptySpeech: "Gib ein, was die Stimme sagen soll.",
    emptySound: "Beschreib den Sound, den du willst.",
  },
};

export default models;

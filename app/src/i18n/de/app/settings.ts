import type { settingsText } from "../../en/app/settings";
import type { TranslationOf } from "../../messages";

const settings: TranslationOf<typeof settingsText> = {
  groups: {
    sound: {
      title: "Sound & Dateien",
      description: "Wie du hier Audio hörst und wie jede generierte Datei aussieht.",
    },
    performance: {
      title: "Leistung",
      description: "Wo die Generierung läuft und wie lange sie Speicher belegt.",
    },
    models: {
      title: "Modelle & Engines",
      description: "Woher Modelle kommen: audio.cpp, deine eigenen Server, Hugging Face.",
    },
    helpers: {
      title: "Prompt-Assistent & Artwork",
      description: "Optionale Hilfsmodelle. Beide sind standardmäßig aus.",
    },
    home: {
      title: "Home Assistant",
      description: "Sprache für Home Assistant und andere Wyoming-Clients. Standardmäßig aus.",
    },
    setup: {
      title: "Einrichtung",
      description:
        "Wo Sounds entstehen: mit Modellen auf diesem Computer oder nur mit Modellen, die woanders laufen.",
    },
    storage: {
      title: "Speicher",
      description: "Wo Sounds, Gewichte und der Index auf der Festplatte liegen.",
    },
    interface: {
      title: "Oberfläche",
      description: "Wird in diesem Browser gespeichert, nicht auf dem Server.",
    },
    privacy: {
      title: "Updates & Telemetrie",
      description: "Alles, was diesen Rechner verlassen kann, und wie du es abstellst.",
    },
    danger: {
      title: "Zurücksetzen",
      description: "Aktionen, die sich nicht rückgängig machen lassen. Jede fragt nach, bevor sie etwas tut.",
    },
  },

  settings: {
    "setup-simple": {
      label: "Einfache Einrichtung",
      description:
        "Nur Modelle, die woanders laufen: ein eigener Server oder eine gehostete API. Nichts herunterzuladen, und die Einstellungen für lokale Modelle sind ausgeblendet.",
    },
    "setup-include-local": {
      label: "Auch Modelle auf diesem Computer verwenden",
      description: "Bietet in der einfachen Einrichtung auch die hier schon installierten Modelle an.",
    },
    "output-device": {
      label: "Wiedergabegerät",
      description: "Wo Mirli Audio abspielt. Nur für die Vorschau, generierte Dateien bleiben unverändert.",
    },
    "output-format": {
      label: "Dateiformat",
      description: "WAV behält die volle Qualität. MP3, OGG und Opus brauchen ffmpeg.",
    },
    normalize: {
      label: "Lautheit normalisieren",
      description: "Bringt jeden Sound auf eine einheitliche integrierte Lautheit in LUFS.",
    },
    "trim-silence": {
      label: "Stille abschneiden",
      description: "Entfernt Stille am Anfang und Ende von generiertem Audio.",
    },
    "read-numbers": {
      label: "Zahlen in Sprache",
      description:
        "Liest Zahlen, Datumsangaben, Geldbeträge und Einheiten als englische Wörter. „Automatisch“ überspringt Modelle, die das selbst tun.",
    },
    pronunciation: {
      label: "Aussprache",
      description: "Wie Namen und Wörter gesprochen werden, außer in Anrufen. Die Regeln eines Buchs kommen zuerst.",
    },
    device: {
      label: "Rechengerät",
      description: "Wo die Generierung läuft. „Automatisch“ wählt das schnellste verfügbare Gerät.",
    },
    "auto-unload": {
      label: "Modell automatisch entladen",
      description: "Gibt den VRAM nach so vielen Minuten Leerlauf frei. Bei 0 bleibt das Modell geladen.",
    },
    "audiocpp-mode": {
      label: "Audio-Engine",
      description: "„Lokal“ nutzt die von Mirli verwaltete Runtime, „Extern“ dein eigenes audio.cpp.",
    },
    "models-dir": {
      label: "Modellordner",
      description:
        "Wo die Modellgewichte liegen. Im Modus „Extern“ änderbar, um dieselben Gewichte gemeinsam zu nutzen.",
    },
    wyoming: {
      label: "Wyoming-Server",
      description: "Text-to-Speech und Spracherkennung. Kein Passwort: Alles, was den Port erreicht, kann ihn nutzen.",
    },
    "wyoming-lan": {
      label: "Andere Geräte zulassen",
      description: "Jedes Gerät in deinem Netzwerk, ohne Passwort. Aus: nur dieser Computer.",
    },
    "wyoming-port": {
      label: "Port",
      description: "1024 bis 65535.",
    },
    endpoints: {
      label: "Eigene Endpunkte",
      description:
        "Schickt die Generierung an einen eigenen Server oder mit deinem eigenen Key an einen Anbieter. Jeder Endpunkt erscheint in der Modellauswahl.",
    },
    "hf-token": {
      label: "Hugging-Face-Token",
      description: "Nötig für zugangsbeschränkte Repositorys. Wird nach dem Speichern nie wieder angezeigt.",
    },
    "hf-endpoint": {
      label: "Download-Mirror",
      description: "Für Netzwerke, die huggingface.co sperren. Leer nutzt Hugging Face.",
    },
    "llm-mode": {
      label: "Prompt-Assistent",
      description: "Ein kleines Modell, das knappe Prompts in anschauliche umschreibt.",
    },
    artwork: {
      label: "Artwork",
      description: "Cover für Musik und Avatare für Stimmen, gezeichnet von einem kleinen lokalen Bildmodell.",
    },
    "data-dir": {
      label: "Datenverzeichnis",
      description: "Der Ordner des geöffneten Profils. Das Installationsverzeichnis legst du mit MIRLI_DATA_DIR fest.",
    },
    "sounds-dir": {
      label: "Sound-Ordner",
      description:
        "Wohin generiertes Audio geschrieben wird. Vorhandene Sounds ziehen mit um, also nicht, während etwas generiert wird.",
    },
    "weights-dir": {
      label: "Modellgewichte",
      description: "Von allen Profilen geteilt und das Größte hier. Änderbar unter „Modellordner“.",
    },
    language: {
      label: "Sprache",
      description: "Folgt deinem System, bis du eine auswählst.",
    },
    "sidebar-keep": {
      label: "Seitenleiste im Studio offen lassen",
      description:
        "Aus: Auf den Seiten Studio, Musik und Voice Lab klappt die Navigation zu einer Symbolleiste ein, damit die Timeline die Breite bekommt.",
    },
    background: {
      label: "Hintergrund",
      description:
        "Was sich hinter den Panels bewegt. „Rauch“ zieht aus einer Ecke herein und dein Mauszeiger bläst ihn weg, „Flüssig“ ist warme Farbe zum Umrühren, „Verlauf“ ein ruhiger Schimmer der Akzentfarbe aus den Ecken, „Pixel“ ein Raster weicher Lichter, das das Spektrum der Wiedergabe zeigt. „Keiner“ lässt die Fläche schlicht.",
    },
    "background-reactive": {
      label: "Reaktiver Hintergrund",
      description:
        "Der Mauszeiger schiebt den Hintergrund an und die Wiedergabe bewegt ihn. Ausgeschaltet treibt er nur vor sich hin.",
    },
    "update-check": {
      label: "Nach Updates suchen",
      description: "Fragt einmal am Tag, ob es eine neuere Version gibt.",
    },
    "otel-endpoint": {
      label: "MCP-Telemetrie",
      description:
        "Exportiert Tool-Aufrufe von Agenten als OpenTelemetry-Traces und -Metriken an deinen eigenen Collector.",
    },
    "clear-hf-token": {
      label: "Hugging-Face-Token löschen",
      description:
        "Entfernt das gespeicherte Token. Zugangsbeschränkte Downloads funktionieren erst wieder, wenn du ein neues hinzufügst.",
    },
    "rerun-setup": {
      label: "Ersteinrichtung erneut ausführen",
      description:
        "Führt noch einmal durch die Modellauswahl. Von selbst öffnet sie sich nur, wenn keine Modelle installiert sind.",
    },
  },

  page: {
    title: "Einstellungen",
    subtitle: "Lokal neben deinen Sounds gespeichert. Änderungen werden sofort gesichert.",
    loadFailed: "Einstellungen konnten nicht geladen werden",
    saveFailed: "Einstellungen konnten nicht gespeichert werden",
    groupsNav: "Gruppen der Einstellungen",
    search: "Einstellungen suchen",
    jumpToGroup: "Zur Gruppe springen",
    found: { one: "{count} Einstellung in {groups}", other: "{count} Einstellungen in {groups}" },
    groupCount: { one: "{count} Gruppe", other: "{count} Gruppen" },
    noMatch: "Keine Einstellungen passen zu „{query}“",
    noMatchHint: "Versuch ein kürzeres Wort, etwa „vram“, „ordner“ oder „token“.",
    saved: "Gespeichert",
    changed: "Geändert",
    changedTitle: "Weicht vom Standard ab",
    resetSetting: "{setting} auf Standard zurücksetzen",
    reset: "Auf Standard zurücksetzen",
  },

  modes: {
    off: "Aus",
    local: "Lokal",
    external: "Extern",
  },

  form: {
    baseUrl: "Basis-URL",
    apiKeyOptional: "API-Key (optional)",
    replaceKey: "Gespeicherten Key ersetzen",
    keyNotNeeded: "Die meisten lokalen Server brauchen keinen",
    detected: "<name>{name}</name> läuft bereits unter <url>{url}</url>.",
    useIt: "Verwenden",
  },

  home: {
    address: "Adresse",
  },

  sound: {
    targetLoudness: "Ziellautheit in LUFS",
    numbersAuto: "Automatisch",
    numbersOn: "An",
    numbersOff: "Aus",
  },

  output: {
    description:
      "Wo Mirli Audio abspielt. Das betrifft nur die Vorschau, generierte Dateien bleiben unverändert.",
    unsupported:
      "Dieser Browser kann kein Ausgabegerät wählen, die Wiedergabe folgt also deinem Systemstandard. Chrome und Edge können es.",
    output: "Ausgabe",
    systemDefault: "Systemstandard",
    unnamed: "Unbenannte Ausgabe",
    refresh: "Geräteliste aktualisieren",
    labelsHidden:
      "Dein Browser verbirgt Gerätenamen, bis du einmal eine Medienberechtigung erteilst. <show>Gerätenamen anzeigen</show>. Es wird nichts aufgenommen, das Mikrofon wird sofort wieder freigegeben.",
    permissionDenied: "Berechtigung verweigert, Gerätenamen bleiben verborgen",
    playTest: "Testton abspielen",
    playing: "Wird abgespielt…",
    testHint: "Ein Ton von 1 Sekunde. Bestätigt, dass aus diesem Gerät wirklich Ton kommt.",
    testPlayed: "Testton abgespielt",
    testPlayedDetail: "Diese Ausgabe funktioniert. Wenn du nichts gehört hast, prüf die Lautstärke.",
    testSilent: "Diese Ausgabe gibt keinen Ton aus",
    testSilentDetail:
      "Die Wiedergabe wurde gestartet, kam aber nicht voran: Das Gerät hat das Audio angenommen und dann gestoppt. Meist ist es ein Headset, das ausgeschaltet oder getrennt ist. Wähl eine andere Ausgabe.",
    testFailed: "Testton konnte nicht abgespielt werden",
  },

  performance: {
    auto: "Automatisch",
    gpuFound: "GPU erkannt: {name}",
    noGpu: "Keine GPU erkannt, stattdessen wird die CPU verwendet.",
    runningOn: "Läuft auf <device>{device}</device>.",
    runningOnFallback:
      "Läuft auf <device>{device}</device>: {requested} war eingestellt, ist aber nicht verfügbar, deshalb wird die CPU verwendet.",
    minutes: "Min.",
  },

  models: {
    using: {
      managed: {
        plain: "Verwendet wird <b>die verwaltete Runtime {version}</b>.",
        backend: "Verwendet wird <b>die verwaltete Runtime {version}</b> mit dem Backend {backend}.",
      },
      env: {
        plain: "Verwendet wird <b>dein eigenes Binary (MIRLI_AUDIOCPP_BIN)</b>.",
        backend: "Verwendet wird <b>dein eigenes Binary (MIRLI_AUDIOCPP_BIN)</b> mit dem Backend {backend}.",
        version: "Verwendet wird <b>dein eigenes Binary (MIRLI_AUDIOCPP_BIN), Version {version}</b>.",
        versionBackend:
          "Verwendet wird <b>dein eigenes Binary (MIRLI_AUDIOCPP_BIN), Version {version}</b> mit dem Backend {backend}.",
      },
      path: {
        plain: "Verwendet wird <b>ein audiocpp_cli aus deinem PATH</b>.",
        backend: "Verwendet wird <b>ein audiocpp_cli aus deinem PATH</b> mit dem Backend {backend}.",
        version: "Verwendet wird <b>ein audiocpp_cli aus deinem PATH, Version {version}</b>.",
        versionBackend:
          "Verwendet wird <b>ein audiocpp_cli aus deinem PATH, Version {version}</b> mit dem Backend {backend}.",
      },
    },
    overrideMissing:
      "Keine audio.cpp-Runtime gefunden: MIRLI_AUDIOCPP_BIN steht auf <path>{path}</path>, aber dort liegt keine Datei. Korrigiere den Pfad oder entferne die Variable, damit Mirli eine eigene Kopie installiert.",
    noRuntime:
      "Keine audio.cpp-Runtime gefunden. Sie wird mit dem ersten Modell-Download installiert, oder du installierst sie jetzt.",
    versionAvailable: "{version} verfügbar",
    folderExternal:
      "Gib hier den Modellordner deines audio.cpp an, dann sehen beide Apps dieselben Downloads. Leer stellt den Standard wieder her.",
    folderManaged:
      "Von Mirli verwaltet. Stell die Audio-Engine auf „Extern“, um einen Ordner mit einem vorhandenen audio.cpp zu teilen.",
    tokenSaved: "Ein Token ist gespeichert.",
    noToken: "Kein Token gespeichert.",
    replaceToken: "Gespeichertes Token ersetzen",
    saveToken: "Token speichern",
  },

  assistant: {
    modesHint:
      "„Lokal“ führt ein kleines, von Mirli verwaltetes Modell aus, „Extern“ nutzt deinen eigenen OpenAI-kompatiblen Server (Ollama, LM Studio, …).",
    detectedModels: {
      one: "<name>{name}</name> läuft bereits unter <url>{url}</url>, {count} Modell ist geladen.",
      other: "<name>{name}</name> läuft bereits unter <url>{url}</url>, {count} Modelle sind geladen.",
    },
    using: "Verwendet wird {model}.",
    install: "Installiere die Engine und ein Modell auf der <link>Modellseite</link>.",
    modelName: "Modellname",
    apiKeySaved: "API-Key (optional) · <note>ein Key ist gespeichert</note>",
    apiKeyNone: "API-Key (optional) · <note>kein Key gespeichert</note>",
  },

  artwork: {
    description:
      "Cover für generierte Musik und Avatare für gespeicherte Stimmen, lokal gezeichnet von einem kleinen Bildmodell. Standardmäßig aus: Es wird nichts heruntergeladen, bis du es einschaltest. Die Instrumentsymbole der Stems zeichnet die App selbst und braucht dafür nichts davon.",
    mode: "Modus",
    modeHint:
      "„Lokal“ führt ein von Mirli installiertes Bildmodell aus, „Extern“ nutzt einen Server, der bei dir schon läuft (Automatic1111, die API von ComfyUI, alles OpenAI-Kompatible).",
    detectedCheckpoints: {
      one: "<name>{name}</name> läuft bereits unter <url>{url}</url>, mit {count} Checkpoint.",
      other: "<name>{name}</name> läuft bereits unter <url>{url}</url>, mit {count} Checkpoints.",
    },
    engine: "Engine",
    engineOwnBuild: "sd-server (dein eigener Build)",
    engineAbout: "stable-diffusion.cpp: ein natives Binary, kein Python.",
    installed: "Installiert",
    install: "Installieren",
    installing: "Wird installiert…",
    model: "Modell",
    api: "API",
    apiHint:
      "Für Bilder gibt es keine gemeinsame API wie für Chats, deshalb lässt sich das nicht an der URL erkennen.",
    openaiCompatible: "OpenAI-kompatibel",
    checkpoint: "Checkpoint (optional)",
    checkpointPlaceholder: "Leer lassen, um den geladenen zu verwenden",
    keySaved: "Ein Key ist gespeichert.",
    noKey: "Kein Key gespeichert.",
    auto: "Cover automatisch zeichnen",
    autoHint:
      "Stellt nach jedem Musik-Render ein Cover in die Warteschlange. Standardmäßig aus: Das Bildmodell braucht denselben VRAM, den das Audiomodell belegt, deshalb läuft es erst, wenn dein Audio fertig ist, nie davor.",
    onDisk: "schon auf deiner Festplatte",
    sizeAcross: { one: "{size} in {count} Datei", other: "{size} in {count} Dateien" },
    custom: "Eigenes",
    recommended: "Empfohlen",
    filesNotFound: "Dateien nicht gefunden",
    download: "Herunterladen",
    active: "Aktiv",
    use: "Verwenden",
    deleteModel: "{name} löschen",
  },

  endpoints: {
    description:
      "Schickt die Generierung an einen Server, der bei dir schon läuft (LocalAI, ein OpenAI-kompatibler Sprachserver, ein Gateway), oder mit deinem eigenen Key an einen Anbieter wie ElevenLabs oder fal, statt das Modell hier auszuführen. Jeder Endpunkt erscheint in der Modellauswahl neben deinen lokalen Modellen.",
    none: "Noch keine Endpunkte.",
    tasks: {
      sfx: "Soundeffekte",
      music: "Musik",
      speech: "Sprache",
    },
    offNetwork: "Außerhalb des Netzwerks",
    enable: "{name} aktivieren",
    disable: "{name} deaktivieren",
    edit: "{name} bearbeiten",
    remove: "{name} löschen",
    removedDetail: "Damit erstellte Sounds bleiben in der Bibliothek.",
    add: "Endpunkt hinzufügen",
    addTitle: "Endpunkt hinzufügen",
    about:
      "Mirli schickt den Body unten per POST an die URL und erwartet Audio zurück, oder JSON mit dem Audio oder einem Link darauf. WAV wird direkt gelesen, MP3, FLAC und andere Formate brauchen ffmpeg auf diesem Rechner.",
    startFrom: "Vorlage",
    pickPreset: "Preset wählen (optional)",
    presetGroups: {
      own: "Ein eigener Server",
      hosted: "Dein Konto bei einem Anbieter (der rechnet ab)",
    },
    apiDocs: "API-Doku",
    billed:
      "Das nutzt dein eigenes Konto bei {host}. Dort wird dir jeder Render berechnet, auch „Testen“. Mirli verdient nichts daran und sieht die Rechnung nie. <link>Preise dort</link>",
    name: "Name",
    usedFor: "Verwendet für",
    id: "ID",
    idTaken: "Ein anderer Endpunkt hat diese ID schon.",
    idInvalid: "Nur Kleinbuchstaben, Ziffern und Bindestriche.",
    idHint: "Damit erstellte Sounds speichern als Modell endpoint:{id}. Nach dem Speichern nicht mehr änderbar.",
    url: "URL",
    outside:
      "<host>{host}</host> liegt außerhalb dieses Rechners und deines lokalen Netzwerks. Prompts, Songtexte und Stimmclips, die du mit diesem Endpunkt verwendest, werden dorthin geschickt. Was der Dienst speichert oder berechnet, liegt bei ihm.",
    keySaved: "Ein Key ist gespeichert. Leer lassen, um ihn zu behalten.",
    keySentAs: "Wird gesendet als {header}: {prefix}…",
    keyHeader: "Key-Header",
    beforeKey: "Vor dem Key",
    beforeKeyNothing: "Nichts",
    bodyTemplate: "Body-Vorlage",
    variables: "Variablen: Ein Feld, das leer bleibt, wird in der Anfrage weggelassen",
    longestClip: "Längster Clip (Sekunden)",
    responsePath: "Antwortpfad (nur JSON)",
    responsePathPlaceholder: "Leer, wenn die Antwort das Audio ist",
    responsePathTitle: "Wo in einer JSON-Antwort das Base64-Audio oder ein Link zur Audiodatei steht",
    voices: "Stimmen",
    voicesHint: "Mit Kommas getrennt, die erste ist der Standard. Wird in {{voice}} eingesetzt.",
    showInPickers: "In der Modellauswahl anzeigen",
    test: "Testen",
    testedMono: "{seconds} s Audio mit {khz} kHz erhalten, mono.",
    testedChannels: {
      one: "{seconds} s Audio mit {khz} kHz erhalten, {count} Kanal.",
      other: "{seconds} s Audio mit {khz} kHz erhalten, {count} Kanäle.",
    },
  },

  storage: {
    copyDataDir: "Pfad des Datenverzeichnisses kopieren",
    copyFailed: "Konnte nicht in die Zwischenablage kopiert werden",
    profilesHint:
      "Wechsle das Profil über den Chip in der Kopfzeile, um die App mit einer anderen Bibliothek zu verwenden. Heruntergeladene Modelle und Runtimes liegen im Installationsverzeichnis und werden von allen Profilen geteilt.",
    browse: "Durchsuchen",
    soundsPickerHint:
      "Ordner auf dem Rechner, auf dem Mirli läuft, denn dort wird das Audio geschrieben. Was du auswählst, wird erstellt, falls es noch nicht existiert.",
    changeWeights: "Unter „Modellordner“ ändern",
  },

  folder: {
    title: "Ordner auswählen",
    home: "Home-Ordner",
    up: "Nach oben",
    upLabel: "Zum übergeordneten Ordner",
    readFailed: "Ordner konnte nicht gelesen werden",
    empty: "Hier sind keine Ordner. Wähl diesen so, wie er ist, oder gib unten einen Namen ein, um darin einen zu erstellen.",
    folder: "Ordner",
    notWritable: "Der Server kann hier möglicherweise nicht schreiben.",
    use: "Diesen Ordner verwenden",
    newIn: "Neuer Ordner in {parent}",
    usePath: "{path} verwenden",
    add: "Hinzufügen",
  },

  interface: {
    languageSystem: "System ({language})",
    languagePartial: "Teilweise übersetzt",
    languageFailed: "Sprache konnte nicht geändert werden",
    backgrounds: {
      smoke: "Rauch",
      liquid: "Flüssig",
      gradient: "Verlauf",
      pixel: "Pixel",
      none: "Keiner",
    },
  },

  updates: {
    title: "Updates",
    automatic: "Updates automatisch installieren",
    forcedOff: "Durch MIRLI_UPDATE_CHECK=0 in der Umgebung dieses Servers ausgeschaltet.",
    onByDefault: "Standardmäßig an. Schalt es aus, dann sendet Mirli gar nichts.",
    sends:
      "<b>Was gesendet wird.</b> Eine Anfrage an <code>{host}</code> mit zwei Werten: der laufenden Version ({version}) und deiner Plattform, zum Beispiel <code>win32-x64</code>. Kein Konto, keine Installations-ID, keine Cookies und nichts über deine Sounds, Prompts oder Dateien. Die Antwort nennt die neueste Version. Solange das an ist, fragt Mirli außerdem alle 15 Minuten die Zahl der GitHub-Sterne des Projekts ab, für den Stern-Button in der oberen Leiste. Diese Anfrage enthält nichts und wird nicht gezählt.",
    keeps:
      "<b>Was das Projekt speichert.</b> Eine Zahl pro Tag, je Version und Plattform. Daran sehen wir ungefähr, wie viele Kopien laufen und in welchen Versionen. Wie bei jeder Webanfrage kann der Server deine IP-Adresse sehen, sie wird nicht gespeichert. Ein Neustart sendet am selben Tag keine zweite Anfrage.",
    available: "Mirli {latest} ist verfügbar. Du hast {current}.",
    seeChanges: "Änderungen ansehen",
    latest: "Du hast die neueste Version ({current}).",
    failed: "Die letzte Prüfung hat nicht geklappt.",
    never: "Noch nicht geprüft.",
    checked: "Geprüft {when}.",
    checkNow: "Jetzt prüfen",
    checking: "Wird geprüft…",
  },

  telemetry: {
    endpoint: "OTLP/HTTP-Collector-Endpunkt",
    about:
      "Traces gehen an <code>/v1/traces</code>, Metriken an <code>/v1/metrics</code> (Jaeger, Tempo, Honeycomb und der OTel Collector verstehen das alle). Das Aufrufprotokoll selbst steht auf der Seite <link>Agenten</link>.",
    exporting: "Export an <code>{endpoint}</code>",
    exportingEnv: "Export an <code>{endpoint}</code> (aus OTEL_EXPORTER_OTLP_ENDPOINT)",
    off: "Kein Export. Leg einen Endpunkt fest, um ihn einzuschalten.",
    envWins:
      "OTEL_EXPORTER_OTLP_ENDPOINT ist in der Umgebung des Servers gesetzt und hat Vorrang vor diesem Feld.",
  },

  danger: {
    tokenCleared: "Hugging-Face-Token gelöscht",
    tokenClearedDetail:
      "Downloads aus zugangsbeschränkten Repositorys schlagen fehl, bis du wieder eines speicherst.",
    tokenClearFailed: "Token konnte nicht gelöscht werden",
    setupWillRun: "Die Einrichtung wird erneut ausgeführt",
    setupWillRunDetail: "Von selbst öffnet sie sich nur, wenn keine Modelle installiert sind.",
    clearToken: "Token löschen",
    runSetup: "Einrichtung erneut ausführen",
    completed: "Abgeschlossen am {date}.",
    notCompleted: "Noch nicht abgeschlossen.",
  },
};

export default settings;

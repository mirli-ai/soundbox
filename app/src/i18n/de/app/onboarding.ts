import type { onboardingText } from "../../en/app/onboarding";
import type { TranslationOf } from "../../messages";

const onboarding: TranslationOf<typeof onboardingText> = {
  title: "Mirli einrichten",
  introSimple: "Nichts herunterzuladen: Wähl nur, wohin die Renders gehen.",
  introFull: "Ein paar Fragen, dann läuft der Download im Hintergrund.",
  steps: {
    where: "Wo es läuft",
    connect: "Verbinden",
    intent: "Was du machst",
    licence: "Lizenz",
    models: "Modelle",
    extras: "Extras",
  },
  skip: "Überspringen",
  start: "Starten",
  installAndStart: "Installieren und starten",
  startWithNothing: "Ohne Modelle starten",
  downloading: "Download läuft im Hintergrund",
  downloadingHint: "Den Fortschritt siehst du auf der Modellseite.",
  openModels: "Modelle",

  where: {
    intro:
      "Mirli kann Modelle auf diesem Computer ausführen oder jeden Render an Modelle schicken, die woanders laufen.",
    foundGpu: "Gefunden: {gpu}.",
    foundGpuWithMemory: "Gefunden: {gpu} mit {gb} GB Grafikspeicher.",
    here: "Auf diesem Computer",
    hereSuggested: "Auf diesem Computer (empfohlen)",
    hereHint: "Kostenlos und privat. Lädt Modelle von 1 bis 10 GB herunter und braucht eine leistungsfähige Grafikkarte.",
    elsewhere: "Woanders",
    elsewhereSuggested: "Woanders (empfohlen)",
    elsewhereHint:
      "Nichts herunterzuladen, läuft auf jedem Computer. Nutz einen eigenen Server oder eine gehostete API mit deinem eigenen Key.",
    elsewhereHintWith:
      "Nichts herunterzuladen, läuft auf jedem Computer. Nutz einen eigenen Server, eine gehostete API mit deinem eigenen Key oder {option}.",
    changeLater: "Du kannst das jederzeit unter Einstellungen → Einrichtung ändern.",
  },

  connect: {
    add: "Endpunkt hinzufügen",
    orAdd: "Oder Endpunkt hinzufügen",
    hint: "Verbinde Mirli mit einem eigenen Server oder über deinen eigenen Key mit einer gehosteten API wie ElevenLabs oder fal. Der Anbieter berechnet dir jeden Render. Deine Prompts gehen an diesen Dienst.",
    setUp: "Endpunkt einrichten",
  },

  intent: {
    intro:
      "Mirli führt 46 Open-Weight-Modelle auf deinem eigenen Rechner aus, und noch ist keines davon auf deiner Festplatte. Wähl, was du machen willst, dann installieren wir je ein Modell dafür. Den Rest kannst du später hinzufügen.",
    many: "Wähl so viele, wie du willst.",
    labels: { sfx: "Soundeffekte", music: "Musik", voice: "Sprache & Stimmen" },
    hints: {
      sfx: "Foley, Impacts, UI-Klicks, Atmo",
      music: "Instrumentals, Loops, Songs mit Gesang",
      voice: "Erzählung, Figurentexte, geklonte Stimmen",
    },
  },

  usage: {
    intro:
      "Die Modelle hier haben verschiedene Lizenzen, und manche verbieten es, die Ergebnisse zu verkaufen. Sag es uns einmal, dann empfehlen wir nur passende Modelle.",
    personal: "Private Projekte",
    personalHint: "Lernen, Experimente, Dinge, die du nicht verkaufst. Jedes Modell kommt infrage.",
    commercial: "Etwas, das ich verkaufe oder veröffentliche",
    commercialHint: "Ein Spiel, ein Kundenvideo, alles Kommerzielle. Modelle, die das verbieten, lassen wir weg.",
    note: "Das beeinflusst nur unsere Vorschläge. Auf der Modellseite kannst du später trotzdem alles installieren.",
  },

  models: {
    intro:
      "Je ein Modell, passend zu deiner Lizenzantwort und deiner Hardware. Der Download läuft im Hintergrund, du kannst das hier schließen und dich schon umsehen.",
    hardwareGpu: "{gpu} · {gb} GB VRAM: Die Auswahl passt darauf.",
    hardwareOther: "Läuft auf {device}: Ausgewählt ist jeweils die leichteste Option.",
    model: "Modell",
    install: {
      sfx: "Modell für Soundeffekte installieren",
      music: "Modell für Musik installieren",
      voice: "Modell für Sprache & Stimmen installieren",
    },
    noneFit:
      "Im Katalog passt gerade nichts zu dieser Antwort. Die Modellseite listet alles mit der jeweiligen Lizenz auf.",
    reasons: {
      installed: "Schon auf deinem Rechner, nichts herunterzuladen.",
      licence: "{licence}: Du darfst verkaufen, was du damit machst.",
      lightest: "Die leichteste Option hier, läuft also auch ohne GPU.",
      fitsNamed: "Etwa {gb} GB VRAM, problemlos auf deiner {gpu}.",
      fits: "Etwa {gb} GB VRAM, problemlos auf deiner GPU.",
    },
  },

  extras: {
    intro:
      "Zwei Dinge, für die Mirli je einen weiteren Download braucht. Beide sind optional und laufen wie alles andere lokal.",
    assistant: "Prompt-Assistent",
    assistantHint:
      "Macht aus „gruseliger Sound“ einen Prompt, mit dem diese Modelle wirklich etwas anfangen können, schreibt Songtexte und antwortet im Studio-Chat.",
    artwork: "Artwork",
    artworkHint:
      "Cover für deine Tracks und Avatare für deine gespeicherten Stimmen, gezeichnet von einem kleinen lokalen Bildmodell.",
    downloaded: "Bereits heruntergeladen",
    downloads: "{size} Download",
    extraDownload: "Zusätzlicher Download",
    later: "Beides kannst du später in den Einstellungen einschalten.",
  },
};

export default onboarding;

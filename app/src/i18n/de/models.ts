import type { Messages } from "../en";

const models: Messages["models"] = {
  seo: {
    title: "Open-Weight-Audiomodelle: Daten und Lizenzen | Mirli",
    description:
      "Open-Weight-Audiomodelle (insgesamt {total}) für Soundeffekte, Musik, Sprache und Stem-Trennung, lokal ausgeführt über audio.cpp, ganz ohne Python. Lizenzbefunde zu jedem, mit Quellen.",
  },
  title: "Jedes Modell, das Mirli ausführen kann",
  lede: "Mirli trainiert keine Modelle. Es führt {total} Open-Weight-Modelle anderer Leute (Soundeffekte, Musik, Sprache und Stem-Trennung) über audio.cpp auf deinem eigenen Rechner aus. Diese Seite hält fest, was eine Prüfung der jeweiligen Lizenz ergeben hat, mit einem Link zu jeder herangezogenen Quelle.",
  stats: {
    total: "Modelle im Katalog",
    listed: "standardmäßig aktiv; der Rest ist optional",
    nonCommercial: "nicht kommerziell: Was sie erzeugen, darfst du nicht verkaufen",
    unconfirmed: "mit unbestätigter Lizenz",
  },
  install: "Mirli installieren",
  whatIs: "Was Mirli ist",
  footer:
    "Kategorien: {categories}. Jeder Eintrag verlinkt auf das Repository und die Lizenz des Modells. Prüf diese Primärquellen, bevor du dich auf eine Zusammenfassung hier verlässt.",
  categories: {
    sfx: {
      label: "Soundeffekte",
      blurb: "Text-to-Audio für Foley, Impacts und Atmo, genau wofür Mirli gebaut wurde.",
    },
    music: {
      label: "Musik",
      blurb:
        "Text-to-Music, teils mit Songtext, teils in der Lage, einen vorhandenen Clip zu verlängern oder neu zu rendern.",
    },
    voice: {
      label: "Stimme",
      blurb:
        "Text-to-Speech und Stimmkonvertierung. Die Lizenzen sind hier die strengsten im Katalog, und die Fragen zur Einwilligung die heikelsten.",
    },
    utility: {
      label: "Werkzeuge",
      blurb: "Keine Generatoren. Sie nehmen vorhandenes Audio und zerlegen es in Stems.",
    },
  },
  status: {
    optIn: {
      label: "Optional",
      title: "Im Katalog, aber verborgen, bis du es in den Einstellungen einschaltest.",
    },
    verified: {
      label: "Hier getestet",
      title:
        "Jemand hier hat dieses Modell vollständig über Mirli laufen lassen. Keine Aussage über Qualität oder Lizenz.",
    },
    untested: {
      label: "Hier ungetestet",
      title: "Aus Model Card und Loader katalogisiert, aber hier nie vollständig ausgeführt.",
    },
  },
  licence: {
    yes: { label: "Kommerzielle Nutzung erlaubt", short: "Kommerziell OK" },
    conditional: { label: "Kommerzielle Nutzung: Bedingungen gelten", short: "Bedingt" },
    no: { label: "Nur nicht kommerziell", short: "Nicht kommerziell" },
    unknown: { label: "Bedingungen unbestätigt", short: "Unbestätigt" },
  },
  engine: {
    title: "Jedes Modell hier läuft über audio.cpp",
    about:
      "<repo>audio.cpp</repo> ist eine auf ggml basierende C++-Inferenz-Engine, sozusagen das Audio-Gegenstück zu llama.cpp, mit Backends für CUDA, HIP/ROCm, Metal, Vulkan und CPU. Es steht unter Apache-2.0 und ist ein unabhängiges Projekt, auf dem Mirli aufbaut.",
    noPython:
      "Die praktische Folge ist der ganze Grund, warum diese Liste so aussieht: <strong>Im Inferenzpfad steckt kein Python</strong>. Kein Torch-Pin pro Modell, kein Virtualenv pro Modell, kein CUDA-Wheel, das zu deinem Treiber passen muss. Ein natives Binary, eine quantisierte GGUF-Datei pro Modell, und ein neues Modell ist ein Katalogeintrag statt eines neuen Abhängigkeitsbaums. Nur deshalb lässt sich eine so lange Liste überhaupt pflegen.",
    github: "audio.cpp auf GitHub",
    gguf: "Die GGUF-Konvertierungen auf Hugging Face",
    howMirli: "Wie Mirli es ansteuert",
  },
  licenceNote:
    "Die Lizenzangaben auf diesen Seiten fassen die verlinkten Quelldokumente zusammen, zuletzt geprüft am {date}. Sie sind keine Rechtsberatung, und Mirli steht mit keinem der Modellautoren in Verbindung: Die Gewichte werden über das eigene Konto und zu den eigenen Bedingungen der Nutzer von Hugging Face heruntergeladen. Firmen- und Modellnamen zeigen, wessen Arbeit es ist, und gehören ihren Inhabern. Maßgeblich ist der verlinkte Lizenztext; kommerzielle Nutzung sollte für jedes Modell daran geprüft werden, bevor etwas veröffentlicht wird.",
  taglines: {
    "stable-audio-3-sfx":
      "Das Standardmodell für Soundeffekte: 44,1 kHz Stereo, acht Steps, etwa 2,5 GB VRAM.",
    "stable-audio-3-small-music":
      "Gleicher Loader und gleicher Bedarf wie das SFX-Modell, aber auf Musik feinabgestimmt.",
    "ace-step":
      "Erzeugt gesungene Vocals. Für Sampling mit wenigen Steps destilliert und das einzige gelistete Modell, das Extend, Cover und Repaint kann.",
    "minimax-music3":
      "Mit Songtext, ~10 GB VRAM und der einzige Eintrag, der ein Paket aus fünf Komponenten lädt.",
    "ace-step-base":
      "Das Modell, aus dem Turbo destilliert wurde. Langsamer, braucht mehr Guidance, höhere Qualitätsobergrenze.",
    "ace-step-xl-turbo": "Die XL-Größe von ACE-Step 1.5, weiterhin acht Steps pro Render.",
    "stable-audio-3-medium":
      "Der 2B-Bruder der Small-Modelle: doppelter VRAM-Bedarf, gleicher Loader, gleiche Lizenz.",
    heartmula: "Musikgenerierung unter Apache-2.0. Hier noch nicht ausgeführt.",
    "minimax-h3":
      "~36 GB VRAM und eine Lizenz, die die USA, die EU, Großbritannien und Südkorea namentlich ausschließt.",
    "htdemucs-sep": "Vier Stems: Vocals, Drums, Bass, Rest. MIT-Code, Gewichte nur für die Forschung.",
    "bs-roformer-sep":
      "Referenzcode unter MIT. Die Lizenz des Checkpoints ist nirgends upstream angegeben.",
    "mel-band-roformer-sep":
      "Das Geschwistermodell für Gesangstrennung. Vom Autor als MIT getaggt, aber nur in den Repo-Metadaten.",
    vibevoice: "MIT-lizenziert, bis zu zehn Minuten Sprache.",
    kokoro: "54 integrierte Stimmen, 190 MB Download, Apache-2.0. Kein Klonen.",
    chatterbox: "Schlichtes MIT, keine Umsatzgrenze, kein Gate.",
    "fish-audio": "Nur für Forschung und nicht kommerzielle Zwecke. Kommerzielle Nutzung braucht eine schriftliche Vereinbarung.",
    "index-tts2":
      "Das Hugging-Face-Repo nennt keine Lizenz. Geh davon aus, dass die bilibili-Vereinbarung gilt.",
    "index-tts2-5": "Kommerzielle Nutzung ist unter 100 Mio. monatlichen Nutzern oder 1 Mrd. RMB Umsatz in Ordnung.",
    "higgs-audio-tts":
      "Standardmäßig nicht kommerziell, mit einer Ausnahme, die Creatorn die Monetarisierung erlaubt, wenn sie es nennen.",
    vevo2: "MIT-Code, Gewichte unter CC-BY-NC-ND. Du führst die Gewichte aus, also ist es nicht kommerziell.",
    "neutts-2e":
      "Zwei Quellen nennen zwei verschiedene Lizenzen. Diese Seite folgt der strengeren: eine Umsatzgrenze von 5 Mio. $.",
    "supertonic-3": "~800 MB VRAM, lizenziert unter Open RAIL-M mit deren Nutzungsbeschränkungen.",
    dramabox: "~21 GB VRAM, eine Umsatzgrenze von 10 Mio. $ und Ergebnisse, mit denen du nicht trainieren darfst.",
    omnivoice: "Code unter Apache-2.0, Gewichte unter CC-BY-NC. Nicht kommerziell.",
    "seed-vc": "Der einzige Copyleft-Eintrag hier: GPL-3.0 für Code und Gewichte gleichermaßen.",
    rvc: "MIT für Code und Gewichte. Mitgelieferte Komponenten nicht gesondert geprüft.",
    "miocodec-vc": "~700 MB VRAM. MIT. Upstream ist es ein Codec.",
    "confucius4-tts": "Apache-2.0, 14 Sprachen, Stimmklonen und keine Einwilligungsklausel.",
    "inflect-micro-v2": "9,36 Mio. Parameter, ~400 MB, eine feste synthetische Stimme. Apache-2.0.",
    voxcpm2: "Apache-2.0 für Gewichte und Code, und laut Model Card ist kommerzielle Nutzung in Ordnung.",
    "moss-tts-local": "Die 4B-Hälfte des OpenMOSS-Paars. Apache-2.0, ~8,6 GB VRAM.",
    "moss-tts-nano": "100 Mio. Parameter, ~600 MB VRAM, dieselbe Apache-2.0 wie der 4B-Bruder.",
    miotts: "Apache-2.0 auf einer Apache-2.0-Basis, also keine geerbten Einschränkungen.",
    "irodori-tts-500m-v3": "Das kompakte Irodori: MIT, ~1,5 GB VRAM.",
    "irodori-tts-600m-v3-voicedesign":
      "Beschreib die Stimme in Worten; kein Clip nötig. MIT und mit Wasserzeichen.",
    "irodori-tts-v4-small": "Das neueste Irodori, das hier geführt wird. Seine Model Card verweist auf ein noch neueres.",
    "dots-tts-soar": "Apache-2.0 und ohne Gate, eine von drei dots.tts-Varianten hier.",
    "dots-tts-mf": "Apache-2.0, mit dem Lizenztext in der Model Card verlinkt.",
    "dots-tts-edit": "Die Geschwister stehen unter Apache-2.0. Dieses gibt „other“ an und nennt nichts.",
    "qwen3-tts-0-6b-base": "Das kleine Qwen3 TTS. Apache-2.0, ohne Gate, ~2,5 GB.",
    "qwen3-tts-1-7b-base": "Das größere Qwen3-TTS-Basismodell. Apache-2.0, ohne Gate, ~3,3 GB.",
    "qwen3-tts-1-7b-customvoice":
      "Klont eine Stimme aus einer Referenz. Apache-2.0, ohne Einwilligungsklausel.",
    "qwen3-tts-1-7b-voicedesign": "Beschreib die Stimme in Text; kein Klonen. Apache-2.0, ohne Gate.",
    "pocket-tts":
      "26 benannte Sprecher, Gewichte unter CC-BY-4.0 und eine eigene Lizenz für jede Stimme.",
    "pocket-tts-german": "Das deutsche Paket. Gleiche Gewichtslizenz, gleicher Vorbehalt pro Stimme.",
    "pocket-tts-italian": "Das italienische Paket. Gleiche Gewichtslizenz, gleicher Vorbehalt pro Stimme.",
    "pocket-tts-portuguese":
      "Das portugiesische Paket. Gleiche Gewichtslizenz, gleicher Vorbehalt pro Stimme.",
    "pocket-tts-spanish": "Das spanische Paket. Gleiche Gewichtslizenz, gleicher Vorbehalt pro Stimme.",
  },
};

export default models;

import type { Messages } from "../en";

/**
 * Strings for the /press page (site/src/routes/press.tsx).
 *
 * The facts (numbers, versions, file sizes, model and font names, addresses)
 * are the page's to fill in or are written as they are; only the words around
 * them are translated. Colour names (Dusk, Paper, Ink, Chalk, Beak) are the
 * brand's own token names and stay in English in the page, and so do the
 * starter voices' names (Juno, Atlas, Sol, Pip, Marisol, Wren, Otis, Dex).
 */
const press: Messages["press"] = {
  seo: {
    title: "Pressekit | Mirli",
    description:
      "Zitierfähige Beschreibungen, ein Datenblatt, Filme, Screenshots und Logos für alle, die über Mirli berichten, die kostenlose App, die Stimmen, Musik und Soundeffekte auf deinem eigenen Computer erzeugt.",
    imageAlt: "Pressekit von Mirli",
  },
  hero: {
    eyebrow: "Pressekit",
    title: "Mirli, für alle, die darüber schreiben oder filmen",
    lede: "Alles auf dieser Seite darfst du für Berichte über Mirli frei verwenden, über eine Quellenangabe freuen wir uns. Die Zahlen stammen aus dem README, dem Modellkatalog und Messungen auf einem einzigen Rechner, und jede Datei unten lässt sich direkt herunterladen.",
    films: "Filme",
    facts: "Datenblatt",
    contact: "Kontakt",
  },
  describe: {
    title: "In einem Satz",
    body: "Zitier jede dieser Beschreibungen so, wie sie dasteht. Mirli ist ein Wort, mit großem M.",
    copy: "Kopieren",
    line: {
      label: "Ein Satz",
      copyLabel: "Den einen Satz kopieren",
      text: "Mirli ist ein kostenloses Open-Source-Studio, das mit offenen KI-Modellen Stimmen, Musik und Soundeffekte auf deinem eigenen Computer erzeugt, ohne Konto und ohne dass etwas hochgeladen wird.",
    },
    short: {
      label: "Kurzer Absatz",
      copyLabel: "Den kurzen Absatz kopieren",
      text: "Mirli ist eine kostenlose, MIT-lizenzierte App für Windows, macOS und Linux, die Sprache, geklonte Stimmen, Songs mit Gesang, Instrumentals und Soundeffekte auf deinem eigenen Computer erzeugt. Sie führt Open-Weight-Modelle offline über eine native Runtime aus, es gibt also kein Python und kein Konto. Eine lokale Alternative zu ElevenLabs und Suno.",
    },
    paragraph: {
      label: "Langer Absatz",
      copyLabel: "Den langen Absatz kopieren",
      /** `{tools}` is the MCP tool count. */
      text: "Mirli ist eine kostenlose Open-Source-App für Windows, macOS und Linux, die Stimmen, Musik und Soundeffekte auf deinem eigenen Computer erzeugt. Für Sprache gibt es 45 Text-to-Speech-Modelle, acht fertige Starterstimmen und Stimmklonen aus bis zu fünf kurzen Clips, dazu Streaming, das auf einer RTX 5080 nach etwa 0,2 Sekunden das erste Audio liefert. Für Musik schreibt Mirli Instrumentals aus einem Style-Prompt oder ganze Songs, die einen Songtext singen, und kann einen Track verlängern, in einem neuen Stil covern, einen Abschnitt neu erzeugen oder ihn in Stems zerlegen. Ein Mehrspur-Studio legt Stimmen, Musik und Effekte auf eine Timeline, und ein Hörbuch-Editor macht aus einem Manuskript ACX-fertige Dateien mit einer Stimme für jede Figur. Jedes Modell läuft über audio.cpp, eine C++-Runtime, es muss also kein Python installiert werden, und nichts verlässt den Rechner. Ein MCP-Server mit {tools} Tools lässt Claude Code, Cursor und andere Agenten Sounds direkt in einem Projekt erstellen. Mirli steht unter der MIT-Lizenz; jedes Modell zeigt seine eigene Lizenz, bevor es heruntergeladen wird.",
    },
    about: {
      label: "Über Mirli, für das Ende eines Artikels",
      copyLabel: "Den Absatz „Über Mirli“ kopieren",
      text: "Mirli ist ein kostenloses Open-Source-Soundstudio mit KI, gegründet von Anthony Saviano. Es erzeugt Sprache, Musik und Soundeffekte mit offenen Modellen auf dem eigenen Computer und steht unter der MIT-Lizenz. Mirli hieß früher Soundbox. mirli.app · github.com/mirli-ai/soundbox",
    },
  },
  films: {
    title: "Filme",
    body: "Fünf kurze Filme mit je einer Idee. Verwende sie ganz oder gekürzt in Berichten über Mirli, über eine Quellenangabe freuen wir uns. Jeder ist ein H.264-MP4 unter 10 MB, das X unverändert annimmt.",
    vertical: "Hochformat",
    poster: "Poster",
    /** The films, by id: the title and what each one is good for. */
    items: {
      tour: {
        title: "Das ist Mirli",
        goodFor:
          "Ein Gang durch die App, Bildschirm für Bildschirm: Stimmen, Musik, Soundeffekte, die Timeline, Hörbücher und Agenten. Atlas erzählt.",
      },
      voices: {
        title: "Das ist die Besetzung",
        goodFor:
          "Die acht Starterstimmen stellen sich vor, jede mit einem Satz. Marisol spricht Spanisch.",
      },
      music: {
        title: "Schreib einen Song",
        goodFor:
          "„Sunday Coat“ von unserer Musikseite, im Studio geöffnet: Stems, Effekte, eine Piano Roll und der fertige Mix.",
      },
      claude: {
        title: "Frag einfach Claude",
        goodFor:
          "Ein Claude-Chat installiert das Mirli-Plugin und baut die Scrooge-Szene aus A Christmas Carol, erst die Stimmen, dann die Geräusche drumherum.",
      },
      audiobooks: {
        title: "Vom Manuskript zum Hörbuch",
        goodFor:
          "A Christmas Carol im Bucheditor, gelesen von einem Erzähler, Scrooge und Fred.",
      },
      voicesVertical: {
        title: "Das ist die Besetzung (Hochformat)",
        goodFor:
          "Ein kurzes Hallo von allen acht Stimmen, geschnitten für Shorts, Reels und TikTok.",
      },
      musicVertical: {
        title: "Schreib einen Song (Hochformat)",
        goodFor:
          "Der Refrain von „Sunday Coat“, in 18 Sekunden zerlegt und wieder zusammengesetzt.",
      },
    },
  },
  /**
   * The Voice and Music sections. In `points`, `<b>` sets a point's opening
   * words in bold. `film` and `shots` name what to use from this page.
   */
  voice: {
    title: "Stimme",
    lead: "Tipp eine Zeile ein, und Mirli liest sie vor: mit einer der acht Starterstimmen, einer von mehr als 50 eingebauten Modellstimmen oder einer Stimme, die du aus deinen eigenen Aufnahmen klonst. Alles läuft auf deinem Rechner, es gibt also keine Abrechnung pro Zeichen und keinen Upload.",
    points: [
      "<b>Starterbesetzung.</b> Acht Stimmen stehen ab dem ersten Start im Voice Lab bereit: Juno (Support-Agentin), Atlas (Erzähler), Sol (Begleitung für Schlaf und Fokus), Pip (Gutenachtgeschichten), Marisol (Concierge, auf Spanisch), Wren (Spielfigur), Otis (Radiomoderator) und Dex (Coding-Agent). Sie laufen auf Kokoro (Apache 2.0) und Chatterbox (MIT). Wren und Otis sind von CC0-Sprechern geklont, es wird also niemandes echte Stimme kopiert.",
      "<b>45 Sprachmodelle.</b> Darunter Kokoro, Chatterbox, IndexTTS 2, Fish Audio S2 Pro, VibeVoice, Higgs Audio v3, Qwen3-TTS und CosyVoice 3.",
      "<b>Klonen.</b> Ein bis fünf Clips einer Person, aufgenommen oder hochgeladen, im Voice Lab gespeichert und überall in der App wiederverwendbar.",
      "<b>Vortrag.</b> Bei Modellen, die das anbieten, legst du fest, wie eine Zeile gelesen wird: die Übertreibung bei Chatterbox, geschriebene Regieanweisungen wie „whispering, tense“ bei Qwen3-TTS, die Emotion bei IndexTTS 2. Für das ganze Skript oder für einzelne Zeilen.",
      "<b>Stimmen vergleichen.</b> Hör dieselbe Zeile in zwei bis vier Stimmen nebeneinander.",
      "<b>Skripte und Szenen.</b> Füg ein Skript ins Studio ein, gib jeder Zeile eine Stimme und leg Musik und Effekte darunter.",
      "<b>Sprache im Stream.</b> Erstes Audio nach etwa 0,2 Sekunden auf einer RTX 5080 mit VoxCPM2, als Server-Sent Events oder rohes PCM, für Spieldialoge und Live-Agenten.",
      "<b>Stimmkonvertierung.</b> Behalte die Performance einer Aufnahme und tausch den Sprecher gegen eine deiner geklonten Stimmen (RVC, Seed-VC und andere).",
      "<b>Einwilligung.</b> Die Klonseite erinnert dich daran, dass du für das Klonen einer anderen Person deren Erlaubnis brauchst, und die Lizenz des jeweiligen Modells entscheidet, ob du das Ergebnis verkaufen darfst.",
    ],
    film: "Film: Das ist die Besetzung",
    shots: "Screenshots: Voice Lab, Stimme klonen",
  },
  music: {
    title: "Musik",
    lead: "Beschreib einen Stil und du bekommst ein Instrumental, oder gib einen Songtext dazu und du bekommst einen ganzen Song, der ihn singt. Danach arbeitest du weiter daran: verlängern, in einem anderen Genre covern, einen Abschnitt neu machen oder in Stems zerlegen.",
    points: [
      "<b>Instrumentals und Loops</b> aus einem Style-Prompt, mit Chips für Instrumente und Feldern für Tempo und Tonart, und bis zu vier Versionen auf einmal.",
      "<b>Songs mit Gesang</b> aus einem Songtext mit [verse] und [chorus], auf ACE-Step oder MiniMax Music 3. Der Prompt-Assistent kann aus dem Stil einen Songtext entwerfen.",
      "<b>Verlängere</b> einen Track auf bis zu fünf Minuten und lenke, wohin er sich entwickelt.",
      "<b>Covere</b> einen Track in einem neuen Stil, mit einem Regler dafür, wie nah er am Original bleibt.",
      "<b>Erzeuge</b> einen Abschnitt neu und behalte den Rest.",
      "<b>Stems.</b> Zerleg jeden Track in Gesang, Schlagzeug, Bass und Rest (HTDemucs, RoFormer), direkt auf Spuren im Studio.",
      "<b>MIDI zu Instrument.</b> Spiel oder zeichne Noten, beschreib das Instrument („solo violin, warm vibrato“), und das Modell spielt deine Melodie. Kostenlose gesampelte Instrumente aus der VSCO 2 Community Edition (CC0).",
      "<b>Modelle.</b> ACE-Step 1.5 (Turbo, Base, XL; MIT-Lizenz), Stable Audio 3.0 Small und Medium, MiniMax Music 3, HeartMuLa.",
      "<b>Erst reinhören.</b> 61 Beispieltracks auf mirli.app/music, jeder mit dem Prompt, aus dem er entstanden ist.",
    ],
    film: "Film: Schreib einen Song",
    shots: "Screenshot: Musik",
  },
  sfx: {
    title: "Soundeffekte und die Soundbibliothek",
    /** `{sounds}` and `{groups}` are the library's counts. */
    body: "Beschreib das Material, die Aktion und den Raum, und du bekommst Foley, Spielsounds, UI-Sounds und nahtlose Atmo-Loops als WAV-Dateien. Jeder Take behält den Prompt, das Modell und den Seed, aus denen er entstanden ist, und ein Render, der stumm oder übersteuert herauskommt, wird automatisch neu erzeugt. Wer lieber fertige Sounds möchte, findet auf mirli.app/sfx/library {sounds} kostenlose Sounds in {groups} Gruppen unter der Mirli Sound Licence, frei für kommerzielle Nutzung und ohne Quellenangabe.",
  },
  studio: {
    title: "Studio und Hörbücher",
    body: "Das Studio ist eine Mehrspur-Timeline mit Effekt-Rack, MIDI und Pianorolle, Mixdown und Export. Der Hörbuch-Editor nimmt ein EPUB, ein PDF, eine Word-Datei, eine Webseite oder einen von 42 mitgelieferten gemeinfreien Klassikern, gibt jeder Figur eine Stimme, korrigiert Aussprachen, legt Musik und Atmo darunter, die unter der Erzählung leiser werden, mastert jedes Kapitel auf die ACX-Werte und exportiert MP3, M4B mit Kapiteln, FLAC oder WAV. Bücher lassen sich in der App mit mitlaufendem Text anhören und als eigenständiger Webplayer oder als Podcast-Feed exportieren.",
  },
  agents: {
    title: "Für Agenten und Entwickler",
    /** `{tools}` is the MCP tool count. */
    body: "Mirli betreibt einen lokalen MCP-Server mit {tools} Tools, sodass Claude Code, Cursor oder jeder andere MCP-Client einen Sound erstellen, eine Zeile vertonen, eine Story oder ein Hörbuch bauen und die Dateien in einem Projekt speichern kann. Drei Agent-Skills sind dabei, darunter ein kompletter Sound-Durchgang für Spiele. Über eine lokale HTTP-API und die OpenAI-kompatiblen Routen /v1/audio/speech und /v1/audio/transcriptions nutzen vorhandene Tools Mirli ohne Änderungen.",
  },
  audiences: {
    title: "Für wen es ist",
    body: "Fünf Blickwinkel, jeweils mit dem Film und den Screenshots, die zu einer Geschichte für diese Leserschaft passen.",
    caution:
      "Schau auf das Lizenzbadge, bevor du etwas verkaufst, das mit einem Modell entstanden ist. Die Stable-Audio-3.0-Modelle stehen unter der Stability AI Community-Lizenz, die kommerzielle Nutzung bei einem Umsatz unter $1M erlaubt, und mehrere Stimmmodelle sind nicht kommerziell nutzbar.",
    /** The cards, by id. `{total}` is the model count and `{tools}` the MCP tool count. */
    items: {
      games: {
        title: "Spieleentwickler",
        body: "Erstell jeden Sound, den ein Spiel braucht, auf deinem eigenen Rechner: Schritte, Türen, Pickups, UI-Klicks, Atmo-Loops, ein Menüthema und Figurenzeilen mit einer Stimme wie der von Wren. Sprache streamt für Live-Dialoge nach etwa 0,2 Sekunden, und ein Agent mit dem Skill für den Sound-Durchgang kann einen Satz Sounds erstellen und in ein Spielprojekt legen, wie das Godot-Beispiel im Mirli-Blog zeigt.",
        film: "Film: Frag einfach Claude",
        shots: "Screenshots: Agents, Soundeffekte",
      },
      video: {
        title: "YouTuber und Video-Creator",
        body: "Voiceover, Intros, Hintergrundmusik und Soundeffekte für ein Video, ohne Credits, die ausgehen, und ohne Upload. Sprich mit einer Starterstimme wie Atlas oder Otis, oder klon deine eigene Stimme einmal und nutz sie für jedes Video. Jedes Modell zeigt sein Lizenzbadge, du siehst also vor dem Veröffentlichen, ob es kommerzielle Nutzung erlaubt.",
        film: "Film: Das ist Mirli",
        shots: "Screenshot: Studio",
      },
      audiobooks: {
        title: "Hörbuch- und Podcast-Macher",
        body: "Mach aus einem Manuskript ein fertiges Hörbuch: ein Erzähler und eine Stimme für jede Figur, Aussprachen einmal korrigiert, Musik und Raumton unter jedem Kapitel und ein ACX-Check vor dem Export als M4B oder MP3. Podcasts und Hörspiele bekommen dasselbe Studio, dazu den Export als Podcast-Feed.",
        film: "Film: Vom Manuskript zum Hörbuch",
        shots: "Screenshots: Hörbuch-Besetzung, ACX-Check, Listen",
      },
      musicians: {
        title: "Musiker und Songwriter",
        body: "Skizzier einen Song aus einem Songtext, probier ihn in drei Genres aus, verlängere die Version, die dir gefällt, und zerleg sie in Stems, um im Studio weiterzuarbeiten. Spiel eine Melodie auf einem MIDI-Keyboard und lass ein Modell sie als Streicher oder Bläser spielen.",
        film: "Film: Schreib einen Song",
        shots: "Screenshot: Musik",
      },
      developers: {
        title: "Entwickler für lokale KI und Agenten",
        body: "{total} offene Modelle hinter einer App und einer API, alle über eine native C++-Runtime ohne Python. Ein MCP-Server mit {tools} Tools, OpenAI-kompatible Sprachrouten, Docker für einen Rechner ohne Bildschirm und eine Installationsanleitung, der ein Agent allein folgen kann.",
        film: "Film: Frag einfach Claude",
        shots: "Screenshots: Models, Agents",
      },
    },
  },
  facts: {
    title: "Datenblatt",
    /** The fact sheet's rows, by id: the term and what it says. */
    items: {
      price: { term: "Preis", detail: "Kostenlos. Ohne Abo, Credits oder Konto." },
      licence: {
        term: "Lizenz",
        detail:
          "Mirli steht unter MIT. Die Gewichte jedes Modells haben ihre eigene Lizenz, die vor dem Download angezeigt wird, und diese Lizenz entscheidet, was du mit dem Ergebnis machen darfst.",
      },
      makes: {
        term: "Erzeugt",
        detail:
          "Sprache und geklonte Stimmen, Songs mit Gesang, Instrumentals, Soundeffekte und Atmo-Loops, Stimmkonvertierung, Stem-Trennung, Mehrspur-Mixe und Hörbücher.",
      },
      models: {
        term: "Modelle",
        /** `{total}`, `{verified}` and `{optIn}` are the catalog's counts. */
        detail:
          "{total} im Katalog. {verified} sind vollständig verifiziert und standardmäßig aktiv (Stable Audio 3.0 SFX, Stable Audio 3.0 Small Music, ACE-Step 1.5 Turbo, MiniMax Music 3); weitere {optIn} lassen sich einschalten, 45 davon Text-to-Speech.",
      },
      voices: {
        term: "Stimmen",
        detail:
          "8 Starterstimmen stehen im Voice Lab bereit, dazu mehr als 50 eingebaute Modellstimmen und Klonen aus 1 bis 5 Clips.",
      },
      runsOn: {
        term: "Läuft auf",
        detail:
          "Deinem eigenen Computer, offline, sobald ein Modell heruntergeladen ist. NVIDIA-GPUs nutzen CUDA und Apple Silicon nutzt Metal. Ohne unterstützte GPU läuft es auf der CPU, wo ein Clip Minuten statt Sekunden dauert.",
      },
      runtime: {
        term: "Runtime",
        /** `<link>` goes to the audio.cpp repository. */
        detail:
          "<link>audio.cpp</link>, eine native C++-Runtime. Weder Python noch das CUDA-Toolkit müssen installiert werden.",
      },
      install: {
        term: "Installation",
        detail:
          "Windows 10 und 11 (x64), macOS (Apple Silicon und Intel, signiert und notarisiert), Linux x64 als AppImage oder .deb und Docker für einen Server ohne Bildschirm.",
      },
      agents: {
        term: "Für Agenten",
        detail:
          "Ein MCP-Server mit {tools} Tools, drei Agent-Skills (darunter ein kompletter Sound-Durchgang für Spiele), eine lokale HTTP-API und OpenAI-kompatible Routen für Sprache und Transkription.",
      },
      data: {
        term: "Daten",
        detail:
          "Audio wird als WAV-Dateien unter ~/.mirli gespeichert, und die Library ist eine einzige SQLite-Datei daneben. Nichts wird irgendwohin gesendet.",
      },
      formerly: {
        term: "Früherer Name",
        detail: "Soundbox. Das GitHub-Repository ist github.com/mirli-ai/soundbox.",
      },
      founder: { term: "Gründer", detail: "Anthony Saviano" },
    },
  },
  timings: {
    title: "Wie lange eine Generierung dauert",
    body: "Gemessen auf einer RTX 5080 (16 GB) mit audio.cpp 0.9.2. Warm heißt, das Modell war bereits geladen. Eine kleinere GPU ist langsamer, und nur auf der CPU dauert derselbe Clip Minuten.",
    request: "Anfrage",
    model: "Modell",
    time: "Zeit",
    /** The table's rows, by id: what was asked for and how long it took. */
    rows: {
      sfx: { what: "5 s Soundeffekt", time: "1,3 s warm, 11,8 s kalt" },
      instrumental: { what: "10 s Instrumental", time: "8,0 s" },
      song: { what: "15 s Song mit Text", time: "15 s warm, 151 s beim ersten Laden" },
      orchestral: { what: "15 s Orchesterstück", time: "42 s" },
      speech: { what: "Erstes Audio einer gestreamten Zeile", time: "etwa 0,2 s" },
    },
  },
  stills: {
    title: "Screenshots und GIFs",
    body: "Aufgenommen in der laufenden App. Klick auf ein Bild für die Datei in voller Größe.",
    gifs: "GIFs",
    /** The screenshots and GIFs, by id: alt text and caption. */
    items: {
      dashboard: {
        alt: "Die Startseite von Mirli im dunklen Design: Shortcuts zum Studio, zu Musik und zu Soundeffekten über den neuesten Sounds",
        caption: "Die Startseite, mit Shortcuts zum Studio, zu Musik und zu Soundeffekten.",
      },
      dashboardLight: {
        alt: "Die Startseite von Mirli im hellen Design: Shortcuts zum Studio, zu Musik und zu Soundeffekten über den neuesten Sounds",
        caption: "Die Startseite im hellen Design.",
      },
      voiceLab: {
        alt: "Das Voice Lab: gespeicherte Stimmen als Karten, aus einem Clip geklont oder in ein Modell eingebaut, darunter ein Feld zum Vergleichen mehrerer Stimmen mit derselben Zeile",
        caption: "Das Voice Lab, in dem Starterstimmen, eingebaute und geklonte Stimmen liegen.",
      },
      voiceClone: {
        alt: "Stimme klonen: ein Bereich zum Hochladen oder Aufnehmen von bis zu fünf Clips einer Person, ein Clip-Timer und Felder für Name, Modell und Notizen der Stimme",
        caption: "Klon eine Stimme aus bis zu fünf Clips einer Person.",
      },
      studio: {
        alt: "Das Mirli-Studio: ein Skript, verteilt auf drei Stimmen, über einer Timeline mit Erzählung, Dialog, Musikbett, Atmo und Soundeffekten auf fünf Spuren",
        caption: "Das Studio, mit einem auf drei Stimmen verteilten Skript über der Timeline.",
      },
      music: {
        alt: "Die Music-Seite: ein Formular mit Modell, Lizenz, Songtext-Schalter, Styles und Tempo neben sieben generierten Tracks, einer davon im Player",
        caption: "Die Musikseite nimmt einen Style-Prompt oder einen Songtext.",
      },
      sfx: {
        alt: "Die SFX-Seite: der Prompt-Editor neben elf Soundeffekten mit Modellen, Tags und Längen",
        caption: "Die Soundeffekt-Seite. Jeder Take behält Prompt, Modell und Seed.",
      },
      audiobookCast: {
        alt: "Der Hörbuch-Editor: eine Kapitelliste, die Absätze des Kapitels mit der Angabe, wer sie liest, der Tab Cast mit Stimme und Modell für den Erzähler und jede Figur, und die Timeline des Kapitels",
        caption: "Der Hörbuch-Editor, mit einer Stimme für den Erzähler und jede Figur.",
      },
      audiobookAcx: {
        alt: "Der Exportdialog für Hörbücher mit dem ACX-Preset: RMS, Spitzenpegel, Grundrauschen und Raumton jedes Kapitels, als bestanden oder nicht bestanden markiert",
        caption: "Der ACX-Check, bevor ein Hörbuch exportiert wird.",
      },
      listenPlayer: {
        alt: "Der Listen-Player im Vollbild: der Text des Buchs mit dem hervorgehobenen Absatz, der gerade gelesen wird, über den Wiedergabe-Steuerelementen",
        caption: "Listen, mit mitlaufendem Text.",
      },
      agents: {
        alt: "Die Agents-Seite: Aufrufzahlen des Tages, Verbindungsbefehle zum Kopieren und die MCP-Clients, die sich verbunden haben",
        caption: "Die Agents-Seite listet jeden verbundenen MCP-Client und was er aufgerufen hat.",
      },
      models: {
        alt: "Die Models-Seite: die Pakete Fast, Balanced, Quality und Max, jedes mit einem Modell für Soundeffekte, Musik und Stimme samt Größe",
        caption: "Modellpakete installieren je ein Modell für Soundeffekte, Musik und Stimme.",
      },
      threeModels: {
        alt: "Derselbe Prompt und Seed, gerendert von Stable Audio 3.0 Small Music, MiniMax Music 3 und ACE-Step 1.5 Turbo, mit gemessenen Renderzeiten auf einer RTX 5080",
        caption: "Derselbe Prompt auf drei Musikmodellen, mit Renderzeiten.",
      },
    },
  },
  brand: {
    title: "Logo, Farben und Schrift",
    body: "Das Logo ist ein M, gezeichnet in einer einzigen Linie, die als Schallwelle beginnt, auf einer abgerundeten Kachel. Nimm die Kachel, die zu deinem Hintergrund passt, und bitte färbe das Logo nicht um und zeichne es nicht neu.",
    png: "PNG, 1024 px",
    /** The two versions of the mark, by id. */
    marks: {
      dusk: { label: "Dusk-Kachel", alt: "Das Mirli-Logo, Dusk-Kachel" },
      paper: { label: "Paper-Kachel", alt: "Das Mirli-Logo, Paper-Kachel" },
    },
    colours: "Farben",
    /** What each brand colour is for, by id. The names themselves stay English. */
    colourUses: {
      dusk: "Der Hintergrund des dunklen Designs: ein warmes Dunkelgrau, nie reines Schwarz.",
      paper: "Der Hintergrund des hellen Designs und Text im dunklen Design.",
      ink: "Text auf Paper, das Logo und Buttons.",
      chalk: "Beschriftungen und Sekundärtext im dunklen Design.",
      beak: "Dort, wo Klang passiert: der Playhead, ein laufendes Modell. Ein Punkt oder eine dünne Linie, nie Text.",
    },
    type: "Schrift",
    /** `<display>`, `<inter>` and `<courier>` set each font's name in that font. */
    typeBody:
      "<display>Big Shoulders Display</display>, eine schmale Plakatschrift, nur für Logo, Wortmarke und Seitentitel; <inter>Inter</inter> für die Oberfläche und alles, was man länger liest; und <courier>Courier Prime</courier> für Beschriftungen und die Log-Zeile unter jedem Sound. Alle drei sind kostenlos unter der SIL Open Font License.",
  },
  links: {
    title: "Links",
    items: {
      download: "Mirli herunterladen",
      source: "Quellcode auf GitHub",
      release: "Das neueste Release auf GitHub",
      docs: "Dokumentation",
      voices: "Stimmen",
      music: "Musik-Samples",
      sfx: "Soundeffekt-Samples",
      sfxLibrary: "Die kostenlose Soundbibliothek",
      studio: "Das Studio",
      audiobooks: "Hörbücher",
      models: "Modelle und Lizenzen",
      mcp: "Der MCP-Server",
    },
  },
  contact: {
    title: "Kontakt",
    /** While a press address is set: `{email}` is it, `{investorEmail}` the investors' address. */
    email:
      "Anthony Saviano hat Mirli gegründet. Für Interviews, Fragen zu Rezensionen oder eine Datei in einem anderen Format schreib an <mail>{email}</mail>. Investoren und Partner erreichen uns unter <invest>{investorEmail}</invest>.",
    /** While there is no press address yet. */
    issue:
      "Für Interviews, Fragen zu Rezensionen oder eine Datei in einem anderen Format <issue>eröffne ein Issue auf GitHub</issue>.",
  },
};

export default press;

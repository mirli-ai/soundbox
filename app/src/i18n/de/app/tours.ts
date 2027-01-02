import type { toursText } from "../../en/app/tours";
import type { TranslationOf } from "../../messages";

const tours: TranslationOf<typeof toursText> = {
  whatsNew: "Neuigkeiten",
  whatsNewCount: "Neuigkeiten · {count}",
  walkthroughs: "Touren",
  isNew: "Neu",
  steps: { one: "{count} Schritt", other: "{count} Schritte" },
  take: "Tour starten",
  replay: "Wiederholen",
  dialogTitle: "Neu in Mirli {version}",
  dialogHint:
    "Kurze Touren zu dem, was sich geändert hat. Du findest sie auch später unter „Neuigkeiten“ in der Seitenleiste.",
  changelog: "Vollständige Liste der Änderungen",
  offer: "Neu: {title}",
  offerHint: {
    one: "{count} kurzer Schritt. Du findest die Tour auch später unter „Neuigkeiten“.",
    other: "{count} kurze Schritte. Du findest die Tour auch später unter „Neuigkeiten“.",
  },
  progress: "{{current}} von {{total}}",

  trash: {
    title: "Rückgängig und der Papierkorb",
    summary:
      "Löschen fragt nicht nach: „Rückgängig“ in der Benachrichtigung, oder hol es aus dem Papierkorb zurück.",
    needs: "Öffne den Papierkorb, um diese Tour zu starten.",
    steps: {
      undo: {
        title: "„Rückgängig“ statt „Bist du sicher?“",
        body: "Lösch einen Sound, ein Projekt, eine Stimme, ein Buch oder eine Spur, und es ist sofort weg. Acht Sekunden lang steht „Rückgängig“ in der Benachrichtigung. Ctrl+Z geht auch.",
      },
      header: {
        title: "Papierkorb",
        body: "Gelöschte Sounds, Sitzungen und Hörbücher bleiben 30 Tage hier und werden dann endgültig gelöscht.",
      },
      list: { title: "Was du gelöscht hast", body: "Mit der Zeit, die jedem Objekt noch bleibt." },
      actions: {
        title: "Wiederherstellen oder endgültig löschen",
        body: "„Wiederherstellen“ legt es dorthin zurück, wo es war. „Endgültig löschen“ ist der einzige Schritt, der nicht rückgängig gemacht werden kann.",
      },
    },
  },

  qualityCheck: {
    title: "Jeder Render wird geprüft",
    summary:
      "Stumme, übersteuerte, unverständliche oder zu laute Renders fallen auf, und Sprache wird mit ihrem Skript verglichen.",
    needs: "Öffne die Bibliothek, um diese Tour zu starten.",
    steps: {
      checked: {
        title: "Geprüft, sobald es entsteht",
        body: "Jeder Render wird beim Speichern auf Stille, Übersteuerung und überhöhten Pegel geprüft. Ein stummer oder übersteuerter Sound wird einmal mit neuem Seed wiederholt.",
      },
      badge: {
        title: "Ein rotes Licht",
        body: "Markiert einen Sound, der erneut durchgefallen ist: „Stumm“, „Übersteuert“, „Unverständlich“ oder „Zu laut“. Fahr mit der Maus darüber, um den Befund zu sehen. „Reparieren“ behebt eine Übersteuerung.",
      },
      quiet: {
        title: "Warnungen bleiben still",
        body: "Ein hoher Pegel ist oft gewollt und bekommt deshalb keine Markierung. Knackser bekommen eine, mit „Reparieren“ daneben.",
      },
      speech: {
        title: "Sprache gegen ihr Skript",
        body: "Mit einem installierten Transkriptionsmodell (Qwen3-ASR) wird jede gesprochene Zeile mit deinem Text verglichen. Eine unverständliche Zeile bekommt einen zweiten Take.",
      },
    },
  },

  studioVideo: {
    title: "Ein Video vertonen",
    summary: "Gib einem Video im Studio Ton und exportiere es.",
    needs: "Erstell eine Story im Studio, um diese Tour zu starten.",
    steps: {
      add: {
        title: "Video hier ablegen",
        body: "Die Bilder erscheinen über den Spuren, der Originalton bekommt eine eigene Spur. Bis zu 15 Minuten und 2 GB.",
      },
      marker: {
        title: "Einen Moment markieren",
        body: "Shift+M setzt einen Marker an der Abspielposition, und Clips rasten daran ein. „Schnitte finden“ im Video-Panel markiert jede neue Einstellung.",
      },
      export: {
        title: "Exportieren",
        body: "Speichere das ganze Video mit dem neuen Ton oder nur den markierten Bereich.",
      },
    },
  },

  describeVoice: {
    title: "Eine Stimme beschreiben",
    summary: "Mach eine Stimme aus ein paar Worten, ganz ohne Aufnahme.",
    needs: "Lade ein Modell für Stimmentwurf herunter, zum Beispiel VoxCPM2, um diese Tour zu starten.",
    steps: {
      description: {
        title: "Sag, wer es ist",
        body: "Alter, Klang, Tempo und Akzent. Je genauer, desto näher kommt das Ergebnis.",
      },
      line: {
        title: "Gib der Stimme eine Zeile",
        body: "Alle drei Takes lesen sie, damit du sie vergleichen kannst.",
      },
      generate: {
        title: "Behalt den besten Take",
        body: "Hör dir die Takes an, wähl einen und gib ihm einen Namen. Danach funktioniert er wie jede andere Stimme.",
      },
    },
  },

  manySounds: {
    title: "Viele Sounds auf einmal",
    summary: "Batch-Änderungen und Varianten-Sets für Spiele.",
    needs: "Mach zuerst ein, zwei Sounds und öffne dann die Bibliothek, um diese Tour zu starten.",
    steps: {
      select: {
        title: "Auswählen, was du brauchst",
        body: "Exportiere die Sounds dann, ändere sie gemeinsam oder leg sie in ein Set.",
      },
      batch: {
        title: "Batch",
        body: "Bis zu 500 Sounds oder einen Ordner mit Dateien reparieren, zuschneiden, angleichen, umwandeln oder zerlegen. Deine Originale bleiben, wie sie sind.",
      },
      sets: {
        title: "Sets",
        body: "Ein Varianten-Set spielt jedes Mal ein anderes Schrittgeräusch. Exportiere es für Godot, Unity oder Unreal.",
      },
    },
  },

  audiobookEditor: {
    title: "Der Hörbuch-Editor",
    summary: "Kapitel, Stimmen für jede Figur, Rendern und Export.",
    needs: "Fang ein Buch an oder importiere eines. Die Tour beginnt, wenn es sich öffnet.",
    steps: {
      chapters: {
        title: "Kapitel",
        body: "Dein Buch, Kapitel für Kapitel. Zieh sie in eine andere Reihenfolge, und markiere Titelei oder Anhang, damit sie im Buch bleiben, ohne gelesen zu werden.",
      },
      paragraphs: {
        title: "Absätze",
        body: "Jeder Absatz wird einzeln vertont. Klick auf den Namen an einem Absatz, um zu ändern, wer ihn liest, und doppelklick auf den Text, um ihn zu bearbeiten.",
      },
      voices: {
        title: "Erzähler und Besetzung",
        body: "Wähl hier den Erzähler und entscheide dich zwischen einer Stimme für das ganze Buch oder einer Stimme für jede Figur.",
      },
      cast: {
        title: "Eine Stimme für jede Figur",
        body: "Erkenne die Sprecher im Text und gib dann jedem eine Stimme. Tipp in eine Stimmenliste, um nach Name oder Modell zu suchen.",
      },
      pronounce: {
        title: "Namen richtig gesprochen",
        body: "Füg einen Namen oder ein erfundenes Wort hinzu und wie man es ausspricht. Die Regel gilt überall, wo das Wort im Buch vorkommt.",
      },
      render: {
        title: "Rendern",
        body: "Vertone das ganze Buch oder ein Kapitel. Du siehst vorher, wie lange es dauert, und kannst es pausieren.",
      },
      timeline: {
        title: "Timeline",
        body: "Das Audio des Kapitels, Clip für Clip. Musik, Atmo und Effekte, die du hinzufügst, liegen auf eigenen Spuren unter der Erzählung.",
      },
      export: {
        title: "Exportieren",
        body: "Prüf die Kapitel anhand der veröffentlichten Audiowerte von ACX und exportiere MP3, M4B mit Kapitelmarken, FLAC oder WAV.",
      },
    },
  },

  audiobookImport: {
    title: "Ein Buch anfangen",
    summary: "Importiere ein Manuskript oder beginn mit einem der mitgelieferten Klassiker.",
    needs: "Öffne „Hörbücher“, um diese Tour zu starten.",
    steps: {
      import: {
        title: "Manuskript importieren",
        body: "EPUB, PDF, Word, OpenDocument, RTF, FB2, Text, Markdown, eine Webseite oder eingefügter Text. Kapitel, Titel, Autor und Cover werden aus der Datei gelesen.",
      },
      overview: {
        title: "Prüfen, bevor es sich öffnet",
        body: "Benenne Abschnitte um, verbinde, teile oder verschieb sie, und lass Impressum und Inhaltsverzeichnis weg. Wähl dann einen Erzähler und ein Modell.",
      },
      classics: {
        title: "Klassiker",
        body: "42 gemeinfreie Geschichten, Märchen, Novellen und Gedichte sind bei Mirli dabei. Wähl eines, und es öffnet sich in derselben Prüfung, Gedichte Zeile für Zeile erhalten.",
      },
      filters: {
        title: "Dein Regal",
        body: "Filtere nach Status, Typ, Genre, Länge und Sprache, und sortiere nach dem, was du zuletzt bearbeitet hast.",
      },
    },
  },

  audiobookBeds: {
    title: "Musik und Effekte unter einem Kapitel",
    summary:
      "Klangbetten, die sich wiederholen, ein- und ausblenden und unter der Erzählung leiser werden, dazu eine vorgeschlagene Klangkulisse.",
    needs: "Fang ein Buch an oder importiere eines. Die Tour beginnt, wenn es sich öffnet.",
    steps: {
      beds: {
        title: "Klangbetten",
        body: "Musik, Atmo oder ein Effekt unter dem geöffneten Kapitel. Klick auf den Namen eines Kapitels, nicht auf einen Absatz, um seine Klangbetten zu sehen.",
      },
      bedsAdd: {
        title: "Klangbett hinzufügen",
        body: "Aus deiner Bibliothek oder aus einem Prompt. Ein Klangbett läuft über die Länge des Kapitels in Schleife, blendet ein und aus und wird unter der Erzählung abgesenkt.",
      },
      soundscape: {
        title: "Klangkulisse vorschlagen",
        body: "Liest das Kapitel und schlägt für jede Szene ein Klangbett vor, und einen Effekt, wo der Text einen Klang nennt. Nimm jeden Vorschlag an, bearbeite ihn oder lehn ihn ab.",
      },
      timeline: {
        title: "Eigene Spuren",
        body: "Jedes Klangbett ist eine Spur unter der Erzählung in der Timeline des Kapitels.",
      },
      export: {
        title: "Hörproben",
        body: "ACX-Hörproben dürfen keine Musik enthalten. Der Exportdialog warnt, wo ein Klangbett vielleicht nicht hingehört, und kann Klangbetten weglassen.",
      },
    },
  },

  audiobookAssistant: {
    title: "Der Assistent im Hörbuch-Editor",
    summary: "Frag etwas zum Buch oder sag, was sich ändern soll. Nichts läuft, bevor du es annimmst.",
    needs: "Schalt den Prompt-Assistenten in den Einstellungen ein und öffne dann ein Buch.",
    steps: {
      sideAssistant: {
        title: "Assistent",
        body: "Neben dem Inspektor, solange der Prompt-Assistent an ist.",
      },
      input: {
        title: "Fragen oder sagen, was sich ändern soll",
        body: "Gib einer Figur eine Stimme, füg eine Aussprache hinzu, vertone ein Kapitel, exportiere es. Der Assistent nutzt dieselben Tools, die ein Agent über MCP bekommt.",
      },
      overview: {
        title: "Annehmen, ablehnen, anpassen",
        body: "Jeder Schritt erscheint als Zeile. Lesen läuft sofort, alles andere wartet auf „Annehmen“. Schritte, die Audio erzeugen, sind markiert, und Löschen ist rot.",
      },
      undo: {
        title: "Rückgängig",
        body: "„Rückgängig“ macht ungeschehen, was geht, und sagt, was nicht geht.",
      },
    },
  },

  audiobookExport: {
    title: "Export und der ACX-Check",
    summary: "MP3, M4B, FLAC oder WAV, nach den Werten von ACX gemastert und Kapitel für Kapitel geprüft.",
    needs: "Fang ein Buch an oder importiere eines. Die Tour beginnt, wenn es sich öffnet.",
    steps: {
      export: {
        title: "Exportieren",
        body: "MP3 mit konstanter Bitrate, M4B mit Kapitelmarken und Cover, FLAC oder WAV. Eine Datei oder eine pro Kapitel mit ACX-Namen.",
      },
      acxPreset: {
        title: "Das ACX-Preset",
        body: "Mastert jedes Kapitel in Mono mit 44,1 kHz bei etwa -20 dB RMS, Spitzen unter -3 dB, mit Raumton an beiden Enden. Kapitel über 120 Minuten werden geteilt.",
      },
      acxCheck: {
        title: "ACX-Check",
        body: "Bestanden oder nicht, für jedes Kapitel: RMS, Spitzenpegel, Grundrauschen und Raumton, und was zu ändern ist, wenn eines durchfällt.",
      },
      extras: {
        title: "Vor- und Abspann, Hörprobe, Untertitel",
        body: "Füg Vor- und Abspann hinzu, schneid eine Hörprobe und schreib SRT- oder VTT-Untertitel und Mitlesetext. MP3, M4B und FLAC brauchen ffmpeg.",
      },
    },
  },

  calls: {
    title: "Ruf den Weihnachtsmann an",
    summary: "Live-Sprachanrufe mit Figuren. Du findest sie unter „Tools“.",
    needs: "Öffne „Anrufe“ unter „Tools“, um diese Tour zu starten.",
    steps: {
      status: {
        title: "Einmal einrichten",
        body: "Anrufe brauchen Windows und eine NVIDIA-GPU. Drück beim ersten Mal „Anrufe einrichten“, um die Modelle herunterzuladen.",
      },
      characters: {
        title: "Wähl, wen du anrufst",
        body: "Der Weihnachtsmann ist schon dabei. Drück auf das Telefon auf einer Karte, um anzurufen, und trag Kopfhörer, damit sich die Figur nicht selbst hört.",
      },
      new: {
        title: "Mach deine eigene Figur",
        body: "Schreib, wer sie ist, und wähl eine deiner Stimmen.",
      },
    },
  },

  listenShelf: {
    title: "Hören",
    summary: "Deine Hörbücher in einem Regal, mit Suche und Filtern.",
    needs: "Öffne „Hören“, um diese Tour zu starten.",
    steps: {
      tabs: {
        title: "Erstellen, Hören, Entdecken",
        body: "„Erstellen“ ist der Editor. „Hören“ spielt, was du vertont hast, und „Entdecken“ findet, was du als Nächstes hören kannst.",
      },
      filters: {
        title: "Filter",
        body: "Genre, Tag, Sprache und Länge.",
      },
      shelves: {
        title: "Regale",
        body: "Weiterhören, kürzlich beendet, alle Bücher und eine Reihe für jedes Genre und jede Buchreihe. Öffne ein Buch, um seine Seite zu sehen.",
      },
      mini: {
        title: "Mini-Player",
        body: "Bleibt da, während du stöberst. Spring 15 Sekunden zurück oder 30 vor, stell einen Schlaftimer oder öffne den großen Player.",
      },
    },
  },

  listenPlayer: {
    title: "Der Hörbuch-Player",
    summary: "Text zum Mitlesen, Tempo, Schlaftimer und Lesezeichen.",
    needs: "Vertone ein Kapitel eines Buchs und öffne es dann unter „Hören“.",
    steps: {
      listen: {
        title: "Anhören",
        body: "Öffnet den großen Player mit dem Text daneben. Der gelesene Absatz und das gelesene Wort sind hervorgehoben. Tipp auf einen Absatz, um ab dort zu hören.",
      },
      preview: {
        title: "Hörprobe",
        body: "Spielt die Hörprobe des Buchs.",
      },
      toc: {
        title: "Inhaltsverzeichnis",
        body: "Beginn bei jedem vertonten Kapitel. Die Markierung zeigt, wo du aufgehört hast.",
      },
      bookmarks: {
        title: "Lesezeichen und Notizen",
        body: "Lesezeichen, die du beim Hören setzt, jeweils mit einer optionalen Notiz.",
      },
      overview: {
        title: "Im Player",
        body: "Tempo von 0,25x bis 4x bei gleicher Tonhöhe, Schlaftimer, Lesezeichen mit Notizen und Medientasten. Das Buch geht dort weiter, wo du aufgehört hast.",
      },
    },
  },

  listenExplore: {
    title: "Entdecken",
    summary: "Finde in deinen Büchern und den Klassikern, was du als Nächstes hören kannst.",
    needs: "Öffne „Entdecken“, um diese Tour zu starten.",
    steps: {
      header: {
        title: "Entdecken",
        body: "Deine Bücher und die Klassiker, die du noch nicht hinzugefügt hast, an einem Ort.",
      },
      top: {
        title: "Empfehlungen",
        body: "Ein paar für den Anfang. Klick auf ein Cover, um Details zu sehen.",
      },
      add: {
        title: "In die Bibliothek",
        body: "Fügt einen Klassiker zu deinen Büchern hinzu, ohne die Seite zu verlassen. „Öffnen“ und „Rückgängig“ stehen in der Benachrichtigung.",
      },
      collections: {
        title: "Sammlungen",
        body: "Kurzes zum Hören, Gedichte, Märchen, Buchreihen und mehr, zusammengestellt aus dem, was du hast.",
      },
    },
  },
};

export default tours;

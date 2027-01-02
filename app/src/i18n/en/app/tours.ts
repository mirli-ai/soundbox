import type { Plural } from "../../format";
import { area } from "../../messages";

/** What's new: the list of walkthroughs, the cards they show, and the tours themselves. */
export const toursText = area("tours", {
  whatsNew: "What's new",
  /** The same, with how many are new, as a tooltip. */
  whatsNewCount: "What's new · {count}",
  /** Heading over the list of tours. */
  walkthroughs: "Walkthroughs",
  /** The dot on a tour not taken yet, for screen readers. */
  isNew: "New",
  steps: { one: "{count} step", other: "{count} steps" } as Plural,
  /** Buttons. */
  take: "Take the tour",
  replay: "Replay",
  dialogTitle: "What's new in Mirli {version}",
  dialogHint: "Short walkthroughs of what changed. You can take them later from What's new in the sidebar.",
  changelog: "Full list of changes",
  /** Toast. `{title}` is a tour's title. */
  offer: "New: {title}",
  offerHint: {
    one: "{count} short step. You can also find it later under What's new.",
    other: "{count} short steps. You can also find it later under What's new.",
  } as Plural,
  /** On the tour's card: "2 of 5". Keep the double braces. */
  progress: "{{current}} of {{total}}",

  trash: {
    title: "Undo and the trash",
    summary: "Deleting asks nothing: Undo on the toast, or bring it back from the trash.",
    needs: "Open Trash to take this tour.",
    steps: {
      undo: {
        title: 'Undo instead of "Are you sure?"',
        body: "Delete a sound, project, voice, book or track and it goes at once, with Undo on the toast for eight seconds. Ctrl+Z works too.",
      },
      header: {
        title: "Trash",
        body: "Sounds, sessions and audiobooks you delete stay here for 30 days, then are deleted for good.",
      },
      list: { title: "What you deleted", body: "With how long each one has left." },
      actions: {
        title: "Restore or delete forever",
        body: "Restore puts it back where it was. Delete forever is the one step that can't be undone.",
      },
    },
  },

  qualityCheck: {
    title: "Every render is checked",
    summary: "Silent, clipped, garbled or too loud renders are caught, and speech is checked against its script.",
    needs: "Open the Library to take this tour.",
    steps: {
      checked: {
        title: "Checked as it's made",
        body: "Each render is listened to for silence, clipping and a blown-out level as it's saved. A silent or clipped sound is made once more with a new seed.",
      },
      badge: {
        title: "A red light",
        body: "Marks a sound that failed again: Silent, Clipped, Garbled or Too loud. Hover it for what was found. Repair mends a clipped one.",
      },
      quiet: {
        title: "Warnings stay quiet",
        body: "A hot level is often the sound doing what it was asked, so it gets no label. More than a few clicks do, with Repair beside it.",
      },
      speech: {
        title: "Speech against its script",
        body: "With a transcription model (Qwen3-ASR) installed, each spoken line is compared with what you wrote. A garbled line gets a second take.",
      },
    },
  },

  studioVideo: {
    title: "Score a video",
    summary: "Put sound to a video in the studio and export it.",
    needs: "Open a story in the studio, with its timeline in view, to take this tour.",
    steps: {
      add: {
        title: "Drop a video here",
        body: "Its frames show above the tracks, and its own sound gets a track. Up to 15 minutes and 2 GB.",
      },
      marker: {
        title: "Mark a moment",
        body: "Shift+M marks the playhead, and clips snap to it. Find cuts, in the Video panel, finds the cuts to mark for you.",
      },
      export: {
        title: "Export it",
        body: "Save the whole video with its new sound, or only the region you marked.",
      },
    },
  },

  describeVoice: {
    title: "Describe a voice",
    summary: "Make a voice from a few words, with no recording.",
    needs: "Download a voice design model, such as VoxCPM2, to take this tour.",
    steps: {
      description: {
        title: "Say who it is",
        body: "Age, tone, pace and accent. The more exact, the closer it gets.",
      },
      line: {
        title: "Give them a line",
        body: "All three takes read it, so you can compare them.",
      },
      generate: {
        title: "Keep the best one",
        body: "Listen to the takes, pick one and name it. It then works like any other voice.",
      },
    },
  },

  manySounds: {
    title: "Many sounds at once",
    summary: "Batch changes, and variation sets for games.",
    needs: "Make a sound or two first, then open the Library to take this tour.",
    steps: {
      select: {
        title: "Tick what you need",
        body: "Then export the sounds, change them together or put them in a set.",
      },
      batch: {
        title: "Batch",
        body: "Repair, trim, level, convert or split up to 500 sounds, or a folder of files. Your originals stay as they are.",
      },
      sets: {
        title: "Sets",
        body: "A variation set plays a different footstep each time. Export it for Godot, Unity or Unreal.",
      },
    },
  },

  audiobookEditor: {
    title: "The audiobook editor",
    summary: "Chapters, voices for each character, rendering and export.",
    needs: "Start or import a book, and the tour begins when it opens.",
    steps: {
      chapters: {
        title: "Chapters",
        body: "Your book, chapter by chapter. Drag to reorder, and mark front or back matter so it stays in the book without being read.",
      },
      paragraphs: {
        title: "Paragraphs",
        body: "Each paragraph is voiced on its own. Click the name on a paragraph to change who reads it, and double-click the text to edit it.",
      },
      voices: {
        title: "Narrator and cast",
        body: "Pick the narrator here, and choose between one voice for the whole book or a voice for each character.",
      },
      cast: {
        title: "A voice for each character",
        body: "Detect the speakers in the text, then give each one a voice. Type in a voice list to search it by name or model.",
      },
      pronounce: {
        title: "Names said right",
        body: "Add a name or an invented word and how to say it. The rule applies everywhere the word appears in the book.",
      },
      render: {
        title: "Render",
        body: "Voice the whole book or one chapter. You see how long it will take before it starts, and you can pause it.",
      },
      timeline: {
        title: "Timeline",
        body: "The chapter's audio, clip by clip. Music, ambience and effects you add sit on their own tracks under the narration.",
      },
      export: {
        title: "Export",
        body: "Check the chapters against ACX's published audio figures and export MP3, M4B with chapter markers, FLAC or WAV.",
      },
    },
  },

  audiobookImport: {
    title: "Start a book",
    summary: "Import a manuscript, or start from one of the bundled classics.",
    needs: "Open Audiobooks to take this tour.",
    steps: {
      import: {
        title: "Import a manuscript",
        body: "EPUB, PDF, Word, OpenDocument, RTF, FB2, text, Markdown, a web page, or pasted text. Chapters, title, author and cover are read from the file.",
      },
      overview: {
        title: "Review before it opens",
        body: "Rename, merge, split or reorder the sections, and leave out copyright pages and tables of contents. Then pick a narrator and a model.",
      },
      classics: {
        title: "Classics",
        body: "42 public-domain stories, fairy tales, novellas and poems ship with Mirli. Pick one and it opens in the same review, poems kept line by line.",
      },
      filters: {
        title: "Your shelf",
        body: "Filter by status, type, genre, length and language, and sort by what you edited last.",
      },
    },
  },

  audiobookBeds: {
    title: "Music and effects under a chapter",
    summary: "Beds that loop, fade and duck under the narration, and a suggested soundscape.",
    needs: "Start or import a book, and the tour begins when it opens.",
    steps: {
      beds: {
        title: "Beds",
        body: "Music, ambience or an effect under the chapter you have open. Click a chapter's name, not a paragraph, to see its beds.",
      },
      bedsAdd: {
        title: "Add a bed",
        body: "From your library or from a prompt. A bed loops to the chapter's length, fades, and ducks under the narration.",
      },
      soundscape: {
        title: "Suggest soundscape",
        body: "Reads the chapter and proposes a bed for each scene and an effect where the text names a sound. Accept, edit or reject each one.",
      },
      timeline: {
        title: "Their own tracks",
        body: "Each bed is a track under the narration in the chapter's timeline.",
      },
      export: {
        title: "Retail samples",
        body: "ACX samples must not contain music. The export dialog warns where a bed may not belong and can leave beds out.",
      },
    },
  },

  audiobookAssistant: {
    title: "The assistant in the audiobook editor",
    summary: "Ask about the book or say what to change. Nothing runs until you accept it.",
    needs: "Turn on the prompt assistant in Settings, then open a book.",
    steps: {
      sideAssistant: {
        title: "Assistant",
        body: "Beside the inspector, while the prompt assistant is on.",
      },
      input: {
        title: "Ask or say what to change",
        body: "Give a character a voice, add a pronunciation, voice a chapter, export it. It uses the same tools an agent gets over MCP.",
      },
      overview: {
        title: "Accept, reject, tweak",
        body: "Each step shows as a row. Reading runs at once; everything else waits for Accept. Steps that make audio are marked, and deleting is red.",
      },
      undo: {
        title: "Undo",
        body: "Undo reverses what it can and says what it can't.",
      },
    },
  },

  audiobookExport: {
    title: "Export and the ACX check",
    summary: "MP3, M4B, FLAC or WAV, mastered to ACX's figures and checked chapter by chapter.",
    needs: "Start or import a book, and the tour begins when it opens.",
    steps: {
      export: {
        title: "Export",
        body: "MP3 at a constant bitrate, M4B with chapter markers and cover, FLAC or WAV. One file, or one per chapter with ACX names.",
      },
      acxPreset: {
        title: "The ACX preset",
        body: "Masters each chapter to mono 44.1 kHz at about -20 dB RMS, peaks under -3 dB, with room tone at both ends. Chapters over 120 minutes are split.",
      },
      acxCheck: {
        title: "ACX check",
        body: "Pass or fail for each chapter: RMS, peak, noise floor and room tone, with what to change when one fails.",
      },
      extras: {
        title: "Credits, sample, captions",
        body: "Add opening and closing credits, cut a retail sample, and write SRT or VTT captions and read-along text. MP3, M4B and FLAC need ffmpeg.",
      },
    },
  },

  calls: {
    title: "Call Santa",
    summary: "Live voice calls with characters. Find it under Tools.",
    needs: "Open Calls from Tools to take this tour.",
    steps: {
      status: {
        title: "Set up once",
        body: "Calls need Windows and an NVIDIA GPU. The first time, press Set up calls to download the models.",
      },
      characters: {
        title: "Pick who to call",
        body: "Santa is built in. Press the phone on a card to call, and wear headphones so they don't hear themselves.",
      },
      new: {
        title: "Make your own",
        body: "Write who they are and pick one of your voices.",
      },
    },
  },

  listenShelf: {
    title: "Listen",
    summary: "Your audiobooks on a shelf, with search and filters.",
    needs: "Open Listen to take this tour.",
    steps: {
      tabs: {
        title: "Make, Listen, Explore",
        body: "Make is the editor. Listen plays what you've voiced, and Explore finds what to listen to next.",
      },
      filters: {
        title: "Filters",
        body: "Genre, tag, language and length.",
      },
      shelves: {
        title: "Shelves",
        body: "Continue listening, recently finished, every book, and a row for each genre and series. Open a book for its page.",
      },
      mini: {
        title: "Mini player",
        body: "Stays up while you browse. Skip back 15 or forward 30 seconds, set a sleep timer, or open the full player.",
      },
    },
  },

  listenPlayer: {
    title: "The audiobook player",
    summary: "Read-along text, speed, a sleep timer and bookmarks.",
    needs: "Voice a chapter of a book, then open it in Listen.",
    steps: {
      listen: {
        title: "Listen",
        body: "Opens the full player with the text alongside. The paragraph and word being read are highlighted; tap a paragraph to play from it.",
      },
      preview: {
        title: "Preview",
        body: "Plays the book's retail sample.",
      },
      toc: {
        title: "Table of contents",
        body: "Start from any voiced chapter. The marker shows where you stopped.",
      },
      bookmarks: {
        title: "Bookmarks and notes",
        body: "Bookmarks you add while listening, each with an optional note.",
      },
      overview: {
        title: "In the player",
        body: "Speed from 0.25x to 4x with the pitch kept, a sleep timer, bookmarks with notes, and media keys. The book resumes where you left it.",
      },
    },
  },

  listenExplore: {
    title: "Explore",
    summary: "Find what to listen to next among your books and the classics.",
    needs: "Open Explore to take this tour.",
    steps: {
      header: {
        title: "Explore",
        body: "Your books and the classics you haven't added yet, in one place.",
      },
      top: {
        title: "Top picks",
        body: "A few to start with. Click a cover for its details.",
      },
      add: {
        title: "Add to library",
        body: "Adds a classic to your books without leaving the page. Open or Undo are on the toast.",
      },
      collections: {
        title: "Collections",
        body: "Short listens, poems, fairy tales, series and more, built from what you have.",
      },
    },
  },
});

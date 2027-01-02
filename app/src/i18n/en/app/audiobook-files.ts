import type { Plural } from "../../format";
import { area } from "../../messages";

/** Audiobooks in and out: importing a manuscript, and exporting the finished
 *  book. See `audiobook.ts` for what "voiced" means. */
export const audiobookFilesText = area("audiobookFiles", {
  /** The window that exports a book. ACX is Audible's publishing site, which
   *  has rules for audio; RMS, LUFS and the file formats stay as they are. */
  export: {
    title: "Export audiobook",
    about: "Master each chapter, check it against ACX, and write MP3, M4B, FLAC or WAV.",
    loadingBook: "Loading book…",
    tabs: {
      export: "Export",
      check: "ACX check",
      credits: "Credits & sample",
      history: "History",
    },
    formatHints: {
      mp3: "Constant bitrate. ACX, Spotify and most stores.",
      m4b: "One file with chapter markers and cover. Apple Books and audiobook players.",
      flac: "Lossless, 16-bit.",
      wav: "16-bit, 44.1 kHz. Needs no ffmpeg.",
    },
    /** Mastering presets: loudness set for a place to publish. */
    presets: {
      acx: {
        label: "ACX / Audible",
        hint: "Mono, 44.1 kHz, RMS about -20 dB, peaks under -3 dB, room tone at both ends.",
      },
      podcast: { label: "Podcast", hint: "-16 LUFS, peaks under -1 dBTP." },
      none: { label: "None", hint: "The mix as it is." },
    },
    /** What to do about a failed check. "Pacing" is a section in the editor. */
    fixes: {
      audio: "Voice this chapter's paragraphs first.",
      rms: "Use the ACX preset: it sets RMS to about -20 dB.",
      loudness: "Use the podcast preset: it sets -16 LUFS.",
      peak: "Use a mastering preset: its limiter holds the true peak under the limit.",
      noise_floor: "Use the ACX preset, whose expander lowers pauses, or regenerate the noisy paragraphs.",
      digital_silence: "Use the ACX preset: it lays quiet room tone under the pauses.",
      room_tone_head: "Use the ACX preset, and set room tone at start to 0.5–1 s under Pacing.",
      room_tone_tail: "Use the ACX preset, and set room tone at end to 1–5 s under Pacing.",
      sample_rate: "Use the ACX or podcast preset: both write 44.1 kHz.",
      max_length: "Split this chapter in two: ACX allows 120 minutes per file.",
      channels: "Use the ACX preset, which writes every chapter in mono.",
    },
    ffmpegMissing: "ffmpeg is not installed",
    ffmpegHint: "MP3, FLAC and M4B need ffmpeg. WAV export works without it.",
    checkAgain: "Check again",
    started: "Export started",
    startFailed: "Export failed to start",
    format: "Format",
    needsFfmpeg: "{format} (needs ffmpeg)",
    mastering: "Mastering",
    files: "Files",
    filePerChapter: "One file per chapter (zip)",
    fileForBook: "One file for the book",
    m4bHint: "M4B is always one file, with a marker per chapter.",
    singleHint: "Chapters joined in order.",
    /** The file name is an example of what ACX asks for. */
    filesHint: "Named the ACX way: 01_Chapter One.mp3.",
    bitrate: "Bitrate",
    bitrateLow: "ACX needs 192 kbps or more.",
    cover: "Embed the cover",
    coverNotInWav: "Embed the cover (not in WAV)",
    transcripts: "Captions (SRT, VTT) and read-along JSON",
    beds: "Include music & effects",
    bedsNone: "Include music & effects (none in these chapters)",
    chapters: "Chapters",
    /** Button: tick the chapters that are marked as included in the book. */
    included: "Included",
    /** Button: tick every chapter. */
    all: "All",
    /** A chapter with no audio. */
    silent: "silent",
    chosen: { one: "{count} chapter · {duration} voiced", other: "{count} chapters · {duration} voiced" } as Plural,
    unvoiced: {
      one: "{count} chosen chapter has no audio yet; the export will stop there.",
      other: "{count} chosen chapters have no audio yet; the export will stop there.",
    } as Plural,
    /** Button. {format} is MP3, M4B, FLAC or WAV. */
    exportFormat: "Export {format}",

    checkFailed: "Check failed",
    /** Label of the list of presets. */
    checkWith: "Check after mastering with",
    runCheck: "Run check",
    passed: { one: "{passed} of {count} chapters pass", other: "{passed} of {count} chapters pass" } as Plural,
    acxRules:
      "ACX: RMS −23 to −18 dB, peak at most −3 dB, noise floor at most −60 dB, 0.5–1 s room tone at the start and 1–5 s at the end, 44.1 kHz, up to 120 minutes per file, all mono or all stereo.",
    /** Table headings. Floor is the noise floor; Head and Tail are the room
     *  tone before and after the chapter. */
    columns: {
      chapter: "Chapter",
      peak: "Peak",
      floor: "Floor",
      head: "Head",
      tail: "Tail",
      length: "Length",
      result: "Result",
    },
    noAudio: "no audio",
    pass: "Pass",
    toFix: { one: "{count} to fix", other: "{count} to fix" } as Plural,

    sampleStarted: "Sample started",
    creditsAdded: "Credits added",
    creditsAddedHint: "Voice them like any chapter, then export.",
    creditsFailed: "Couldn't make that",
    creditsTitle: "Opening and closing credits",
    /** The credits Mirli writes are in English: “The End” and “a digital
     *  voice” are words it puts in the book. */
    creditsAbout:
      "ACX wants the title, subtitle, author and narrator in their own first file, and “The End” in a last one. These are added as chapters you voice like any other. The narrator is credited as a digital voice.",
    creditsAboutNamed:
      "ACX wants the title, subtitle, author and narrator in their own first file, and “The End” in a last one. These are added as chapters you voice like any other. The narrator is credited as a digital voice (“{name}, a digital voice”).",
    rewriteCredits: "Rewrite credits",
    addCredits: "Add opening and closing credits",
    creditsIn: {
      both: "Opening and closing credits are in the book.",
      opening: "Opening credits are in the book.",
      closing: "closing credits are in the book.",
    },
    sampleTitle: "Retail sample",
    sampleAbout:
      "A 1–5 minute excerpt for store pages: it starts with the narration, ends on a paragraph, and leaves out credits and music. Mastered for ACX.",
    voiceFirst: "Voice a chapter first.",
    /** Label: the chapter the sample is taken from. */
    from: "From",
    length: "Length",
    upTo: "up to {duration}",
    makeSample: "Make sample",

    deleteFailed: "Couldn't delete",
    loading: "Loading…",
    nothingYet: "Nothing exported yet.",
    oneFile: "one file",
    perChapter: "per chapter",
    queued: "Queued",
    failed: "Failed.",
    outsideAcx: { one: "{count} chapter outside ACX", other: "{count} chapters outside ACX" } as Plural,
    passesAcx: "Passes ACX check",
    download: "Download",
    downloadsOff: "Downloads are off in the preview.",
    deleteExport: "Delete export",
  },

  /** Importing a manuscript: the window and its four steps. */
  import: {
    title: "Import a manuscript",
    about:
      "EPUB, PDF, Word, OpenDocument, RTF, FB2, text, Markdown, HTML, a web page, or a public-domain classic. Chapters, front matter and the cover are detected for you to check.",
    stepsLabel: "Steps",
    steps: {
      source: "Text",
      sections: "Sections",
      details: "Details",
      voice: "Voice",
    },
    createBook: "Create book",

    /** What the window is busy with. */
    busy: {
      creating: "Creating the book…",
      readingFile: "Reading {name}…",
      readingText: "Reading the text…",
      openingClassic: "Opening the classic…",
      fetchingPage: "Fetching the page…",
      removingCover: "Removing the cover…",
      uploadingCover: "Uploading the cover…",
    },

    /** Where the text comes from. */
    source: {
      file: "File",
      paste: "Paste text",
      webPage: "Web page",
      classics: "Classics",
      drop: "Drop a manuscript here, or choose a file",
      dropHint: "EPUB, PDF, DOCX, ODT, RTF, FB2, TXT, Markdown or HTML, up to 256 MB",
      title: "Title",
      untitledBook: "Untitled book",
      text: "Text",
      /** An example of a chapter: a heading, a blank line, and some text. */
      textExample: "Chapter 1\n\nIt is a truth universally acknowledged…",
      /** Headings Mirli knows. Use ones your language's books have. */
      textHint:
        "Blank lines separate paragraphs. Lines like “Chapter 1”, “Prologue” or “# Part One” start a new section.",
      continue: "Continue",
      address: "Address",
      addressHint:
        "The page's main text is kept; menus, sidebars and footers are left out. A link to an EPUB, PDF or Word file works too.",
      /** Button: get the web page. */
      fetch: "Fetch",
    },

    /** The parts found in the manuscript. */
    sections: {
      found: {
        one: "{count} sections found, {included} included. Detection isn't perfect: check what's read aloud, rename sections, and merge or split them where the text runs together.",
        other:
          "{count} sections found, {included} included. Detection isn't perfect: check what's read aloud, rename sections, and merge or split them where the text runs together.",
      } as Plural,
      list: "Sections",
      include: "Include {title}",
      title: "Section title",
      kind: "Section kind",
      moveUp: "Move up",
      moveDown: "Move down",
      mergeNext: "Merge with next",
      untitled: "Untitled",
      /** A section that is left out of the audio. */
      notRead: "Not read",
      sceneBreakHint: "A pause is added here, using the book's scene-break pacing",
      sceneBreak: "Scene break",
      splitHere: "Split here",
      none: "No sections.",
      /** Title of the second half of a split section. */
      continued: "{title} (continued)",
    },

    details: {
      fields: {
        title: "Title",
        subtitle: "Subtitle",
        author: "Author",
        language: "Language",
        publisher: "Publisher",
        /** The date the book was published. */
        publication_date: "Published",
        isbn: "ISBN",
        description: "Description",
      },
      cover: "Cover",
      noCover: "No cover",
      replaceCover: "Replace cover",
      addCover: "Add cover",
      removeCover: "Remove cover",
      coverHint: "Kept with the book unless you replace or remove it.",
    },

    voice: {
      cast: "Cast",
      single: "Single narrator",
      singleHint: "One voice reads the whole book.",
      multi: "Multi-cast",
      multiHint: "A narrator plus a voice for each character. Characters are detected in the editor.",
      model: "Model",
      voicesOwnModel: "Each voice's own model",
      narratorVoice: "Narrator voice",
      chooseLater: "Choose later",
      noModel:
        "No speech model is installed yet. The book is created either way; install one from Models before voicing it.",
      /** {characters} counts letters, {duration} is one of `durations`. */
      summary:
        "<b>{sections}</b> sections, <b>{paragraphs}</b> paragraphs, <b>{characters}</b> characters to read: roughly {duration} of audio.",
      durations: {
        hours: "{hours} h {minutes} min",
        minutes: "{minutes} min",
      },
      nothingYet: "Nothing is voiced yet. Each chapter opens in the editor, ready to generate.",
    },

    /** The public-domain books that come with Mirli. */
    classics: {
      forms: {
        all: "All",
        story: "Short stories",
        children: "For children",
        novella: "Novellas",
        poem: "Poems",
      },
      /** One work's form. */
      form: {
        story: "Short story",
        children: "For children",
        novella: "Novella",
        poem: "Poem",
      },
      aboutMinutes: "about {minutes} min",
      aboutHours: "about {hours} h {minutes} min",
      chapters: { one: "{count} chapter", other: "{count} chapters" } as Plural,
      loadFailed: "Could not load the library: {error}",
      about:
        "Public-domain short stories, poems and novellas, ready to voice. Pick one to review its sections, then cast it like any book.",
      search: "Search the classics",
      searchPlaceholder: "Title, author, genre…",
      noMatches: "Nothing in the library matches that.",
      list: "Classics",
      by: "{author} · {year}",
      byTranslated: "{author}, translated by {translator} · {year}",
      sources:
        "Texts from <standard>Standard Ebooks</standard> (editing released under CC0) and <gutenberg>Project Gutenberg</gutenberg>.",
    },
  },
});

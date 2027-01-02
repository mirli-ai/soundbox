import type { Plural } from "../../format";
import { area } from "../../messages";

/**
 * Audiobooks: the shelf, and the parts of the book editor that do one job each
 * (beds, cast, pronunciation, takes, render). The editor around them is in
 * `audiobook-editor.ts`; import and export are in `audiobook-files.ts`.
 *
 * To "voice" a paragraph is to have a model read it aloud. A "stale"
 * paragraph was voiced, and then its text or voice changed.
 */
export const audiobookText = area("audiobook", {
  audiobooks: "Audiobooks",

  /** What a chapter is. Front and back matter: the pages before and after the
   *  story. Credits: the spoken title and "The End". Retail sample: the
   *  excerpt a shop plays. */
  kinds: {
    chapter: "Chapter",
    front_matter: "Front matter",
    back_matter: "Back matter",
    opening_credits: "Opening credits",
    closing_credits: "Closing credits",
    retail_sample: "Retail sample",
  },

  /** The page of all books. */
  shelf: {
    project: "Project: {name}",
    everyProject: "Show books from every project",
    intro: "Turn a manuscript into a narrated book, chapter by chapter, with a voice for every character.",
    /** {duration} is a length of audio, like 1:20. */
    introVoiced:
      "Turn a manuscript into a narrated book, chapter by chapter, with a voice for every character. {duration} voiced so far.",
    /** Button: the public-domain books that come with Mirli. */
    classics: "Classics",
    importManuscript: "Import manuscript",
    newBook: "New book",
    filters: "Filters",
    status: "Status",
    allBooks: "All books ({count})",
    /** A choice in a filter, and how many books it has. */
    option: "{label} ({count})",
    type: "Type",
    allTypes: "All types",
    genre: "Genre",
    allGenres: "All genres",
    length: "Length",
    anyLength: "Any length",
    language: "Language",
    allLanguages: "All languages",
    /** Button: clear the filters. */
    clear: "Clear",
    sortBy: "Sort by",
    search: "Search books",
    searchPlaceholder: "Search title, author, genre…",
    /** {count} is all books, {shown} the ones that match the filters. */
    shown: { one: "{shown} of {count} books", other: "{shown} of {count} books" } as Plural,
    loadFailed: "Could not load the shelf",
    noMatches: "No matches",
    noMatchesHint: "No book matches those filters.",
    clearFilters: "Clear filters",
    empty: "No books yet",
    emptyHint:
      "Import an EPUB, DOCX, PDF or text file, start from a public-domain classic, or start a blank book and write it here.",
    startFromClassic: "Start from a classic",
    /** Under "Deleted …" in a toast. */
    deletedHint: "With its chapters and voiced audio. In the trash for 30 days.",

    types: {
      novel: "Novels",
      novella: "Novellas",
      story: "Short stories",
      poem: "Poetry",
      children: "Children's",
    },
    /** How much of a book is voiced. */
    statuses: {
      new: "Not started",
      progress: "In progress",
      voiced: "Voiced",
    },
    sorts: {
      edited: "Recently edited",
      added: "Recently added",
      title: "Title",
      author: "Author",
      length: "Shortest first",
      /** By year of publication. */
      year: "Oldest first",
      voiced: "Most voiced",
    },
  },

  /** One book on the shelf. */
  card: {
    noAuthor: "No author",
    chapters: { one: "{count} chapter", other: "{count} chapters" } as Plural,
    moreFor: "More for {title}",
    duplicate: "Duplicate",
    moveToProject: "Move to project",
    noProject: "No project",
    deleteBook: "Delete book",
    /** Screen reader name of the progress bar. */
    progress: "{title}: voiced",
    voiced: "{percent}% voiced",
    /** Paragraphs that need voicing again. */
    stale: { one: "{count} stale", other: "{count} stale" } as Plural,
  },

  /** Rows in the command palette. */
  commands: {
    newBook: "New audiobook",
    importManuscript: "Import manuscript…",
    importDetail: "EPUB, DOCX, PDF, text or a web page",
    open: "Open {title}",
    /** In place of the author, when a book has none. */
    audiobook: "Audiobook",
    /** {author} may be "Audiobook". */
    detail: "{author} · {percent}% voiced",
  },

  /** Toasts after saving, adding or deleting something in a book. */
  requests: {
    moveBook: "Could not move the book",
    createBook: "Could not create the book",
    duplicated: "Made “{title}”",
    duplicateBook: "Could not duplicate the book",
    saveBook: "Could not save the book",
    deleteBook: "Could not delete the book",
    setCover: "Could not set the cover",
    addChapter: "Could not add the chapter",
    makeChapter: "Could not make the chapter",
    updateChapter: "Could not update the chapter",
    reorderChapters: "Could not reorder the chapters",
    deleteChapter: "Could not delete the chapter",
    addParagraph: "Could not add the paragraph",
    saveParagraph: "Could not save the paragraph",
    deleteParagraph: "Could not delete the paragraph",
    splitParagraph: "Could not split the paragraph",
    mergeParagraphs: "Could not merge the paragraphs",
    reorderParagraphs: "Could not reorder the paragraphs",
    assignCharacter: "Could not assign the character",
    /** Versions: saved states of the whole book. */
    saveVersion: "Could not save the version",
    restoreVersion: "Could not restore the version",
    deleteVersion: "Could not delete the version",
    /** Notes: review notes on a paragraph. */
    addNote: "Could not add the note",
    updateNote: "Could not update the note",
    deleteNote: "Could not delete the note",
    replace: "Find and replace failed",
  },

  /** A bed is music, ambience or a sound effect that plays under the
   *  narration of a chapter. */
  beds: {
    kinds: {
      music: "Music",
      ambience: "Ambience",
      sfx: "SFX",
    },
    /** Where in the chapter a bed plays. */
    modes: {
      full: "Whole chapter",
      intro: "Intro only",
      outro: "Outro only",
      intro_outro: "Intro and outro",
      scene: "One scene",
    },
    title: "Beds",
    titleCount: "Beds · {count}",
    add: "Add",
    /** Button: lay the beds out again, as the chapter's length changed. */
    fit: "Fit to chapter",
    empty:
      "No beds yet. Add music, ambience or an effect under the narration; each one is its own track in the timeline.",
    sampleWarning: "ACX retail samples must not contain music. Leave beds out when you export this chapter.",
    loading: "Loading beds…",
    /** Where an effect plays. {number} may be "?". */
    atParagraph: "At paragraph {number}",
    paragraphRange: "Paragraphs {from}–{to}",
    generating: "Generating",
    /** The chapter's length changed since this bed was laid out. */
    stale: "Stale",
    preview: "Preview {name}",
    stopPreview: "Stop preview of {name}",
    remove: "Remove {name}",
    /** A setting and its unit: "Fade in (s)". */
    withUnit: "{label} ({unit})",
    gainValue: "{label}: {value} dB",
    gain: "Gain",
    offset: "Offset from paragraph",
    /** Label of the list of `modes`: where the bed plays. */
    plays: "Plays",
    introLength: "Intro/outro length",
    loop: "Loop to fill",
    fadeIn: "Fade in",
    fadeOut: "Fade out",
    /** Ducking: lowering the bed while the narrator speaks. */
    duck: "Duck under narration",
    duckDepth: "Ducking depth",
    attack: "Attack",
    release: "Release",
    lookahead: "Lookahead",
    promptUsed: "Prompt: {prompt}",
    kind: "Bed kind",
    atParagraphLabel: "At paragraph",
    chapterStart: "Chapter start",
    generate: "Generate",
    library: "Library",
    prompt: "Bed prompt",
    /** Examples in the empty prompt box. */
    promptExamples: {
      music: "Slow solo piano, warm and sparse",
      ambience: "Light rain on a window, distant thunder",
      sfx: "Heavy wooden door creaking shut",
    },
    generateKind: {
      music: "Generate music",
      ambience: "Generate ambience",
      sfx: "Generate sfx",
    },
    searchSounds: "Search sounds",
    noSounds: "No sounds match.",
    addFailed: "Could not add the bed",
    updateFailed: "Could not update the bed",
    removeFailed: "Could not remove the bed",
    fitFailed: "Could not fit the beds",
    previewFailed: "Could not play the preview",
    loadFailed: "Could not load {name}",
  },

  /** Beds proposed from the chapter's text. */
  soundscape: {
    suggest: "Suggest soundscape",
    again: "Suggest again",
    nothing: "Nothing to suggest",
    failed: "Could not suggest a soundscape",
    list: "Soundscape suggestions",
    acceptAll: "Accept all ({count})",
    dismiss: "Dismiss",
    /** A bed's name: its kind (Music, Ambience, SFX) and what it is. */
    bedName: "{kind}: {name}",
    /** The kind on its own, before the name. */
    kindPrefix: "{kind}:",
    editPrompt: "Edit the prompt for {name}",
    accept: "Accept {name}",
    reject: "Reject {name}",
    promptFor: "Prompt for {name}",
    gain: "{gain} dB",
    gainDucked: "{gain} dB, ducked {duck} dB",
  },

  /** Who reads the book: the narrator and the characters. */
  cast: {
    /** Toast: {parts} is the phrases below, joined by `separator`. */
    found: "Found {parts}.",
    separator: ", ",
    foundCharacters: { one: "{count} character", other: "{count} characters" } as Plural,
    /** Paragraphs given to a character. */
    foundCast: { one: "{count} paragraph cast", other: "{count} paragraphs cast" } as Plural,
    /** Lines of dialogue made into paragraphs of their own. */
    foundSplit: { one: "{count} split out", other: "{count} split out" } as Plural,
    foundVoices: { one: "{count} voice suggested", other: "{count} voices suggested" } as Plural,
    detectFailed: "Detection failed: {error}",
    suggested: {
      one: "Suggested voices for {count} character.",
      other: "Suggested voices for {count} characters.",
    } as Plural,
    nothingToSuggest: "Every character already has a voice.",
    suggestFailed: "Could not suggest voices: {error}",
    updateFailed: "Could not update the character: {error}",
    deleteFailed: "Could not delete the character: {error}",
    addFailed: "Could not add the character: {error}",
    merged: "Merged into {name}.",
    mergeFailed: "Could not merge: {error}",
    /** A part is the narrator or a character. */
    replaced: {
      one: "Replaced on {count} part. Voiced paragraphs are marked stale.",
      other: "Replaced on {count} parts. Voiced paragraphs are marked stale.",
    } as Plural,
    nothingReplaced: "No part used that voice.",
    replaceFailed: "Could not replace the voice: {error}",
    searchVoicesAndModels: "Search voices and models",
    searchVoices: "Search voices",
    previewLine: "Preview on a line from the book",
    narrator: "Narrator",
    narratorVoice: "Narrator voice",
    noVoice: "No voice",
    /** Choice for a character with no voice of their own. */
    narratorsVoice: "Narrator's voice",
    characters: "Characters",
    charactersCount: "Characters · {count}",
    /** Button: find the characters in the text. */
    detect: "Detect",
    more: "More",
    moreForCast: "More for the cast",
    suggestVoices: "Suggest voices",
    replaceVoiceChoose: "Replace a voice…",
    splitDialogue: "Detect splits dialogue into its own paragraphs",
    singleCast: "Single cast is on, so the narrator reads every part.",
    empty: "No characters yet. Detect them from the text, or add one below.",
    /** A character's other names. */
    also: "Also: {names}",
    moreFor: "More for {name}",
    /** Opens a list of the other characters. */
    mergeInto: "Merge into",
    deleteHint: "Their paragraphs go back to the narrator",
    voiceOf: "{name} voice",
    descriptionOf: "{name} description",
    describe: "Describe them: age, accent, temperament",
    addCharacter: "Add a character",
    newName: "New character name",
    add: "Add",
    replaceVoice: "Replace a voice",
    replaceAbout: "Every part that uses the first voice gets the second. Paragraphs already voiced are marked stale.",
    /** Two fields: replace this voice, with that one. */
    replace: "Replace",
    with: "With",
    voiceToReplace: "Voice to replace",
    replacement: "Replacement voice",
    aVoiceInBook: "A voice in this book",
    anyVoice: "Any voice",
    /** Button: do the replacing. */
    replaceButton: "Replace",
  },

  /** How names and unusual words are said. */
  pronounce: {
    alias: "Alias",
    /** The same kind of rule as Alias, in a menu: the word spelled as it sounds. */
    respelling: "Respelling",
    placeholders: {
      alias: "Read as… (e.g. her-MY-oh-nee)",
      ipa: "IPA, e.g. hɝˈmaɪəni",
      cmu: "CMU, e.g. HH ER0 M AY1 AH0 N IY0",
    },
    stale: {
      one: "{count} voiced paragraph marked stale.",
      other: "{count} voiced paragraphs marked stale.",
    } as Plural,
    addFailed: "Could not add the rule: {error}",
    saveFailed: "Could not save the rule: {error}",
    deleteFailed: "Could not delete the rule: {error}",
    reorderFailed: "Could not reorder: {error}",
    /** The form follows {added} + {updated}. */
    imported: {
      one: "Imported {added} new and {updated} updated rule.",
      other: "Imported {added} new and {updated} updated rules.",
    } as Plural,
    importFailed: "Import failed: {error}",
    /** Which dictionary is shown: this book's, or the one all books share. */
    thisBook: "This book",
    allBooks: "All books",
    more: "More",
    moreForDictionary: "More for the dictionary",
    suggestTerms: "Suggest terms from the text",
    import: "Import .pls or .txt",
    exportPls: "Export as PLS",
    exportTxt: "Export as TXT",
    empty:
      "No rules yet. Add a name or word and how to say it; the first rule that matches a word wins, and this book's rules come before the shared ones.",
    rules: "Pronunciation rules",
    addWord: "Add a word or name",
    term: "Term",
    /** Field: how to say the term. */
    replacement: "Replacement",
    replacementOf: "{term} replacement",
    playDraft: "Play the draft rule in context",
    add: "Add",
    unusualWords: "Names and unusual words in this book",
    hide: "Hide",
    nothingNew: "Nothing new to suggest.",
    addRule: "Add rule",
    ruleType: "Rule type",
    /** Play the term in a sentence from the book. */
    play: "Play {term} in context",
    playHint: "Play in context",
    moreFor: "More for {term}",
    matchCase: "Match case",
    wholeWord: "Whole word only",
    moveUp: "Move up",
    moveDown: "Move down",
  },

  /** A paragraph's takes: every recording made of it is kept. */
  takes: {
    title: "Takes",
    /** How a take was made: on its own, in a render of the book, or by
     *  replacing some of its words. */
    origins: {
      generate: "Generated",
      render: "Render",
      selection: "Edited",
    },
    minutesAgo: "{count} min ago",
    hoursAgo: "{count} h ago",
    restoreFailed: "Could not restore the take: {error}",
    deleteFailed: "Could not delete the take: {error}",
    regenerated: "Regenerated the selected words.",
    regenerateFailed: "Could not regenerate: {error}",
    kept: { one: "{count} kept", other: "{count} kept" } as Plural,
    empty: "Not voiced yet. Each generation will be kept here.",
    take: "Take {number}",
    play: "Play take {number}",
    delete: "Delete take {number}",
    /** After the take that is in the book now. */
    onTimeline: "on timeline",
    seed: "seed {seed}",
    selected: "Selected",
    /** Button: put this take in the book. */
    use: "Use",
    regeneratePart: "Regenerate part of it",
    selectWords: "Select words above.",
    regenerateWords: "Regenerate words",
  },

  /** Playing a take, a voice preview or a term. */
  clip: {
    playFailed: "Could not play this clip",
    readFailed: "The read failed",
    startFailed: "Could not start the read",
  },

  /** Render: voice the whole book or one chapter in one run. */
  render: {
    render: "Render",
    /** A run's state, followed by its percentage. */
    statuses: {
      queued: "Queued",
      running: "Rendering",
      paused: "Paused",
    },
    startFailed: "Could not start the render: {error}",
    what: "What to render",
    searchChapters: "Search chapters",
    wholeBook: "Whole book",
    untitledChapter: "Untitled chapter",
    chapters: "Chapters",
    overwrite: "Re-voice paragraphs that have audio",
    overwriteHint: "Locked paragraphs are never touched",
    checkWords: "Check the words with speech recognition",
    checkWordsHint: "Slower: the models swap per paragraph.",
    estimating: "Estimating…",
    nothingToVoice: "Nothing to voice · {audio} of audio",
    /** {audio} and {render} are durations: how long the audio will be, and
     *  how long making it will take. */
    estimate: {
      one: "{count} paragraph · about {audio} of audio · about {render} to render",
      other: "{count} paragraphs · about {audio} of audio · about {render} to render",
    } as Plural,
    estimateGuess: {
      one: "{count} paragraph · about {audio} of audio · about {render} to render (a first guess; it improves once some paragraphs are voiced)",
      other:
        "{count} paragraphs · about {audio} of audio · about {render} to render (a first guess; it improves once some paragraphs are voiced)",
    } as Plural,
    start: "Start render",
    progress: "Render progress",
    /** {count} is all the run's paragraphs, {handled} the ones it has got to. */
    handled: {
      one: "{handled} of {count} paragraphs · {voiced} voiced",
      other: "{handled} of {count} paragraphs · {voiced} voiced",
    } as Plural,
    skipped: { one: "{count} skipped", other: "{count} skipped" } as Plural,
    /** QC: the quality check on each paragraph's audio. */
    failedQc: { one: "{count} failed QC", other: "{count} failed QC" } as Plural,
    resume: "Resume",
    pause: "Pause",
    /** How the last run ended. */
    lastRun: {
      done: "Last run finished",
      failed: "Last run failed",
      cancelled: "Last run cancelled",
    },
    /** Follow `lastRun` directly: "Last run failed, 3 failed QC: out of memory". */
    lastRunFailedQc: { one: ", {count} failed QC", other: ", {count} failed QC" } as Plural,
    lastRunError: ": {error}",
    log: "QC log",
    retries: { one: "{count} retry", other: "{count} retries" } as Plural,
    checksTitle: "Quality checks",
    retry: "Retry {number}",
    /** All three tries failed the check, so the best one was kept. */
    keptBest: "Kept best of 3",
    note: "Note",
    /** What a quality check found wrong. */
    checks: {
      silence: "silence",
      clipping: "clipping",
      length: "length",
      words: "word check",
      error: "error",
    },
    /** Durations. {minutes} has two digits beside hours. */
    durations: {
      hours: "{hours} h {minutes} min",
      minutesSeconds: "{minutes} min {seconds} s",
      minutes: "{minutes} min",
      seconds: "{seconds} s",
    },
  },
});

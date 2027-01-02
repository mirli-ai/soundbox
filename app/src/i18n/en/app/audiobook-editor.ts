import type { Plural } from "../../format";
import { area } from "../../messages";

/**
 * The audiobook editor: the page, its header, the chapter list, the
 * paragraphs, the inspector and the timeline. See `audiobook.ts` for what
 * "voiced" and "stale" mean, and for the panels inside it.
 */
export const audiobookEditorText = area("audiobookEditor", {
  narrator: "Narrator",
  /** Menu button, and its tooltip. */
  more: "More",
  chapters: "Chapters",
  chapterHeading: "Chapter heading",
  lock: "Lock",
  unlock: "Unlock",
  generate: "Generate",
  moveUp: "Move up",
  moveDown: "Move down",
  mergeNext: "Merge with next",
  pauseAfter: "Pause after",
  addParagraph: "Add paragraph",
  addChapter: "Add chapter",
  readFailed: "The read failed",
  readNotStarted: "Could not start the read",

  page: {
    /** For screen readers. {message} is a toast, like: Deleted “Chapter 2”. */
    undidToast: "Undid: {message}",
    /** {edit} is one of `edits`, or `lastEdit`. */
    undid: "Undid {edit}",
    lastEdit: "the last edit",
    nothingToUndo: "Nothing to undo",
    nothingToRedo: "Nothing to redo",
    redone: "Redone",
    /** Menu item. {edit} is one of `edits`. */
    undoEdit: "Undo {edit}",
    redo: "Redo",
    /** Stands for a paragraph in the assistant's sentences. */
    emptyParagraph: "an empty paragraph",
    notFound: "Book not found",
    maybeDeleted: "It may have been deleted.",
    backToShelf: "Back to the shelf",
    skip: "Skip to paragraphs",
    paragraphs: "Paragraphs",
    openNotes: { one: "{count} open note", other: "{count} open notes" } as Plural,
    openNotesHint: "Show only paragraphs with open review notes",
    noChapters: "This book has no chapters. Add one on the left.",
    assistant: "Assistant",
    inspector: "Inspector",
    sidePanel: "Side panel",
    /** Shown with a capital first letter. */
    tabs: {
      inspector: "inspector",
      assistant: "assistant",
    },
  },

  /** Names of edits, as they follow "Undo" in a menu. */
  edits: {
    text: "edit text",
    /** Give paragraphs to a character. */
    cast: "cast",
    lock: "lock",
    unlock: "unlock",
    split: "split",
    merge: "merge",
    addPause: "add pause",
    addParagraph: "add paragraph",
    deleteParagraph: "delete paragraph",
    reorderParagraphs: "reorder paragraphs",
    reorderChapters: "reorder chapters",
    mute: "mute",
    unmute: "unmute",
    addClip: "add clip",
    insertSound: "insert sound",
    paste: "paste",
    fade: "fade",
    trim: "trim",
    record: "record",
    import: "import",
  },
  deleteParagraphs: { one: "delete {count} paragraph", other: "delete {count} paragraphs" } as Plural,

  /** Read to screen-reader users when an edit lands. */
  said: {
    text: "Text saved",
    cast: "Character assigned",
    lock: "Locked",
    unlock: "Unlocked",
    split: "Paragraph split in two",
    merge: "Merged with the next paragraph",
    addPause: "Pause added",
    addParagraph: "Paragraph added",
    deleteParagraph: "Paragraph deleted",
    reorderParagraphs: "Paragraph moved",
    reorderChapters: "Chapter moved",
  },
  saidDeleteParagraphs: { one: "Deleted {count} paragraph", other: "Deleted {count} paragraphs" } as Plural,

  failed: {
    undo: "Undo failed",
    redo: "Redo failed",
    save: "Could not save the paragraph",
    cast: "Could not assign the character",
    lock: "Could not change the lock",
    split: "Could not split the paragraph",
    merge: "Could not merge the paragraphs",
    add: "Could not add the paragraph",
    delete: "Could not delete",
    reorderParagraphs: "Could not reorder the paragraphs",
    reorderChapters: "Could not reorder the chapters",
  },

  header: {
    changeCover: "Change cover",
    title: "Title",
    author: "Author",
    addAuthor: "Add author",
    chapters: { one: "{count} chapters", other: "{count} chapters" } as Plural,
    voiced: "{percent}% voiced",
    stale: { one: "{count} stale", other: "{count} stale" } as Plural,
    voicesHint: "Narrator, cast and pacing for the whole book",
    voiceNotInstalled: "Voice not installed",
    noNarrator: "No narrator",
    /** One voice for the whole book, or one for each character. */
    multiCast: "multi cast",
    singleCast: "single cast",
    narratorVoice: "Narrator voice",
    searchVoices: "Search voices and models",
    noNarratorVoice: "No narrator voice",
    /** Who reads: Single or Multi. */
    cast: "Cast",
    single: "Single",
    multi: "Multi",
    singleHint: "The narrator reads everything.",
    multiHint: "Each character reads in their own voice.",
    pacing: "Pacing, in seconds",
    pacingFields: {
      paragraph_gap_s: { label: "Between paragraphs", hint: "Silence after each paragraph." },
      heading_gap_s: { label: "After a heading", hint: "Extra pause after a chapter title." },
      /** Room tone: the quiet sound of a room, in place of digital silence. */
      head_room_tone_s: { label: "Room tone at start", hint: "ACX asks for 0.5–1 s." },
      tail_room_tone_s: { label: "Room tone at end", hint: "ACX asks for 1–5 s." },
      scene_break_s: { label: "Scene break", hint: "Pause at a scene break (* * *) on import." },
    },
    find: "Find and replace",
    findHint: "Find and replace (Ctrl+F)",
    moreForBook: "More for this book",
    bookDetails: "Book details",
    versions: "Versions",
    tour: "Take the tour",
    export: "Export",
  },

  details: {
    title: "Book details",
    about: "Used in credits, file metadata and the listening shelf.",
    fields: {
      title: "Title",
      subtitle: "Subtitle",
      author: "Author",
      narrator: "Narrated by",
      series: "Series",
      series_index: "Number in series",
      genres: "Genres",
      language: "Language",
      publisher: "Publisher",
      /** The date the book was published. */
      publication_date: "Published",
      isbn: "ISBN",
      description: "Description",
    },
    /** An example. Keep the plain comma between the two: it is what separates genres. */
    genresExample: "Mystery, Coastal",
  },

  fromText: {
    title: "Chapter from text",
    about:
      "Paste a chapter. Blank lines separate paragraphs; wrapped lines are joined and broken words mended. A heading line at the top becomes the chapter title.",
    chapterTitle: "Title (optional)",
    titlePlaceholder: "From the first heading line",
    text: "Chapter text",
    textPlaceholder: "Paste the chapter here…",
    markdown: "The text is Markdown",
    addAbout: {
      one: "Add chapter (about {count} paragraph)",
      other: "Add chapter (about {count} paragraphs)",
    } as Plural,
  },

  /** The bar the timeline docks into. */
  dock: {
    label: "Chapter timeline",
    resize: "Resize the timeline",
    title: "Timeline",
    hide: "Hide the timeline",
    show: "Show the timeline",
  },

  chapterList: {
    /** How much of a chapter is done. */
    statuses: {
      empty: "Not voiced",
      partial: "Partly voiced",
      voiced: "Voiced",
      mastered: "Mastered",
    },
    /** The status before the title, for screen readers. */
    statusPrefix: "{status}: ",
    deleted: "Deleted “{title}”",
    deletedAudio: "And its voiced audio.",
    /** For screen readers. */
    saidDeleted: "Deleted {title}",
    deleteFailed: "Could not delete the chapter",
    /** Title a new chapter gets. */
    newTitle: "Chapter {number}",
    chapterTitle: "Chapter title",
    moved: "{title} moved to position {position} of {total}",
    notes: { one: "{count} note", other: "{count} notes" } as Plural,
    notesHint: "Open review notes",
    exclude: "Exclude {title}",
    include: "Include {title}",
    included: "Included in render and export",
    excluded: "Excluded from render and export",
    moreFor: "More for {title}",
    kind: "Kind",
    deleteChapter: "Delete chapter",
    fromText: "Chapter from text…",
  },

  /** Review notes on a paragraph. */
  notes: {
    title: "Review notes",
    add: "Add a review note",
    /** Screen reader name of the button, then its tooltip. {count} is all notes. */
    label: { one: "{count} notes, {open} open", other: "{count} notes, {open} open" } as Plural,
    hint: { one: "{open} open of {count} notes", other: "{open} open of {count} notes" } as Plural,
    playFrom: "Play from here",
    reopenNote: "Reopen note",
    resolveNote: "Resolve note",
    reopen: "Reopen",
    resolve: "Resolve",
    delete: "Delete note",
    placeholder: "What needs another look?",
    newNote: "New note",
    /** Where the new note points. {time} is like 0:04.2. */
    at: "At {time} <clear>clear</clear>",
    wholeParagraph: "Whole paragraph",
    /** Button: save the new note. */
    addNote: "Add note",
  },

  pane: {
    noModel: "No text-to-speech model is installed.",
    noModelHint: "Install one from the Models page to voice paragraphs.",
    alreadyFirst: "Already the first paragraph",
    alreadyLast: "Already the last paragraph",
    moved: "Moved to position {position} of {total}",
    /** For screen readers, after a render: one or both, joined by `separator`. */
    nowVoiced: { one: "{count} paragraph voiced", other: "{count} paragraphs voiced" } as Plural,
    nowStale: { one: "{count} now stale", other: "{count} now stale" } as Plural,
    separator: ", ",
    selected: { one: "{count} selected", other: "{count} selected" } as Plural,
    assign: "Assign character",
    clearSelection: "Clear selection",
    stop: "Stop",
    play: "Play",
    playHint: "Play from the selected paragraph to the end of the chapter",
    moreForChapter: "More for this chapter",
    openInTimeline: "Open in timeline",
    shortcuts: "Keyboard shortcuts",
    list: "{title} paragraphs",
    noMatches: "No paragraphs match the filter in this chapter.",
    empty: "This chapter has no paragraphs yet.",
    addPause: "Add pause",
    /** What a key does, in the list of shortcuts. */
    keys: {
      move: "Next / previous paragraph",
      edit: "Edit",
      split: "Split at the cursor",
      play: "Play",
      reorder: "Move up / down",
      find: "Find",
    },
    /** What a key does, read to screen readers after the key. */
    keysSaid: {
      move: "move",
      edit: "edit",
      split: "split",
      merge: "merge",
      pause: "pause",
      play: "play",
      lock: "lock",
      generate: "generate",
      undo: "undo",
      find: "find",
    },
  },

  timeline: {
    duplicateAbove: "Duplicate a paragraph in the text above",
    splitAbove: "Split a paragraph in the text above",
    addAbove: "Add a paragraph in the text above",
    followsText: "The narration lane follows the text.",
    voicing: "Voicing the paragraph",
    /** Name of a recording. {time} is the time of day. */
    take: "Take {time}",
    recordingFailed: "The recording could not be saved",
    importedSound: "Imported sound",
    imported: "Imported {name}",
    importFailed: "That file could not be imported",
    openInStudio: "Open the chapter in the studio for the library and the prompt panels.",
    laneStays: "The narration lane stays.",
  },

  inspector: {
    tabs: {
      inspect: "Inspect",
      cast: "Cast",
      pronounce: "Pronounce",
    },
    paragraph: "Paragraph {number}",
    noVoice: "No voice set",
    modelNotInstalled: "{model}, which is not installed",
    noModel: "no text-to-speech model is installed",
    singleCast: "single cast, so the narrator reads it",
    searchCast: "Search the cast",
    locked: "Locked",
    /** How a paragraph is performed: speed, emotion and so on. */
    delivery: "Delivery",
    deliveryFailed: "Could not save the delivery",
    deliveryNoModel: "Install a text-to-speech model to set how this paragraph is read.",
    model: "Model",
    modelOverridden: "Model · overridden",
    modelForParagraph: "Model for this paragraph",
    overriddenHint: "A cloned voice may not sound like itself on another model.",
    modelHint: "Change this only for a line the voice's model gets wrong.",
    searchModels: "Search models",
    voicesOwnModel: "The voice's own model",
    /** {count} is all the chapter's paragraphs. */
    voiced: { one: "{voiced}/{count} voiced", other: "{voiced}/{count} voiced" } as Plural,
    lockedCount: { one: "{count} locked", other: "{count} locked" } as Plural,
    /** Letters in the text, not people. */
    characters: { one: "{count} characters", other: "{count} characters" } as Plural,
    kind: "Kind",
    chapterKind: "Chapter kind",
    searchKinds: "Search kinds",
    include: "Include in render and export",
    selected: { one: "{count} paragraphs selected", other: "{count} paragraphs selected" } as Plural,
    selectedHint: "Use the bar above the paragraphs to assign a character, or lock them all.",
    castPlaceholder: "Characters and their voices appear here.",
    pronouncePlaceholder: "The pronunciation dictionary appears here.",
  },

  /** Who reads a paragraph. */
  readBy: "Read by",
  /** Screen reader name of the button that changes it. */
  readByChange: "Read by {name}. Change",

  find: {
    find: "Find",
    replaceWith: "Replace with",
    matchCase: "Match case",
    wholeWord: "Whole word",
    regex: "Regular expression",
    /** Where to look: one of the next two. */
    scope: "Scope",
    wholeBook: "Whole book",
    thisChapter: "This chapter",
    replaceAll: "Replace all",
    close: "Close find and replace",
    invalid: "Invalid pattern",
    /** {count} is paragraphs, {matches} the words replaced in them. */
    replaced: {
      one: "Replaced {matches} in {count} paragraph.",
      other: "Replaced {matches} in {count} paragraphs.",
    } as Plural,
    /** Follows `replaced`: locked paragraphs are never changed. */
    lockedLeft: { one: " {count} locked left alone.", other: " {count} locked left alone." } as Plural,
    /** {matches} is `matches`. */
    found: { one: "{matches} in {count} paragraph", other: "{matches} in {count} paragraphs" } as Plural,
    matches: { one: "{count} match", other: "{count} matches" } as Plural,
    /** Follows `found`. */
    lockedMatches: { one: " (+{count} in locked)", other: " (+{count} in locked)" } as Plural,
  },

  /** One paragraph. */
  row: {
    statuses: {
      unvoiced: "Unvoiced",
      voiced: "Voiced",
      stale: "Stale",
      locked: "Locked",
    },
    /** The same, as a small label. */
    statusesInline: {
      unvoiced: "unvoiced",
      voiced: "voiced",
      stale: "stale",
      locked: "locked",
    },
    text: "Paragraph text",
    textHint: "Alt+Enter splits at the cursor",
    moreActions: "More paragraph actions",
    splitAtCursor: "Split at cursor…",
    paragraphAfter: "Paragraph after",
    dragHint: "Drag to reorder (or Alt+↑/↓)",
    /** For screen readers. */
    pauseLabel: "Paragraph {number}: pause, {seconds} seconds",
    pauseLabelEmpty: "Paragraph {number}: pause, no length",
    /** A silence between paragraphs. */
    pause: "Pause",
    pauseLength: "Pause {seconds}s",
    /** For screen readers. {status} is one of `statuses` or `andLocked`. */
    label: "Paragraph {number}. Read by {name}. {status}.",
    labelHeading: "Paragraph {number}, heading. Read by {name}. {status}.",
    andLocked: "{status}, locked",
    select: "Select paragraph {number}",
    empty: "Empty paragraph",
    stop: "Stop",
    play: "Play paragraph",
    playHint: "Play (Space)",
    notVoiced: "Not voiced yet",
    regenerate: "Regenerate paragraph",
    generate: "Generate paragraph",
    unlockFirst: "Unlock to regenerate",
    generateHint: "Generate (G)",
  },

  /** Choosing a voice. */
  voices: {
    /** A voice with no model of its own. */
    firstReadyModel: "first ready model",
    firstReadyModelGroup: "First ready model",
    notInstalledNamed: "{name} (not installed)",
    notInstalled: "Voice not installed",
  },

  /** Saved states of the whole book. */
  versions: {
    title: "Versions",
    about: "Save the book's text, cast and chosen takes, and go back to them later.",
    compareWith: "Compare with “{name}”",
    compareAbout: "Changes since this version: removed words struck through, new words highlighted.",
    restored: "Restored “{name}”",
    restoredHint: "Saved the previous state as “{name}”.",
    undone: "Put the book back as it was",
    all: "All versions",
    restoreThis: "Restore this version",
    compareFailed: "Could not compare.",
    namePlaceholder: "Version name (optional)",
    name: "Version name",
    save: "Save version",
    empty: "No saved versions yet.",
    chapters: { one: "{count} chapters", other: "{count} chapters" } as Plural,
    paragraphs: { one: "{count} paragraphs", other: "{count} paragraphs" } as Plural,
    compare: "Compare",
    restore: "Restore",
    delete: "Delete {name}",
    same: "The book matches this version.",
    /** The form follows the sum of the three numbers. */
    summary: {
      one: "From “{name}” to now: {edited} changed, {added} added, {removed} removed paragraph.",
      other: "From “{name}” to now: {edited} changed, {added} added, {removed} removed paragraphs.",
    } as Plural,
    bookDetails: "Book details",
    /** Names of the book's fields. */
    fields: {
      title: "title",
      subtitle: "subtitle",
      author: "author",
      narrator: "narrator",
      description: "description",
      language: "language",
      genres: "genres",
      series: "series",
      series_index: "series index",
      isbn: "isbn",
      publisher: "publisher",
      publication_date: "publication date",
      cover_path: "cover path",
      settings: "settings",
    },
    fieldPrefix: "{field}: ",
    /** A field that changed, when its value can't be shown as text. */
    changed: "changed",
    newChapter: "new chapter",
    chapterRemoved: "chapter removed",
    /** A renamed chapter's old title. */
    was: "was “{title}”",
    /** What happened to a paragraph since the version. */
    statuses: {
      added: "Added since",
      removed: "Removed since",
      changed: "Changed",
    },
  },
});

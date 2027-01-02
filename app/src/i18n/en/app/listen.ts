import { area } from "../../messages";
import type { Plural } from "../../format";

/** Listen: the shelf of audiobooks, Explore, a book's page and the player. */
export const listenText = area("listen", {
  /** The three tabs over the audiobook pages. */
  tabs: {
    label: "Audiobooks",
    /** The editor, where audiobooks are made. */
    make: "Make",
    listen: "Listen",
    explore: "Explore",
  },

  unknownAuthor: "Unknown author",
  notVoiced: "Not voiced yet",
  notFound: "Not found",
  /** A book's length on its own page. `hoursMinutes` joins the two counts. */
  length: {
    hours: { one: "{count} hr", other: "{count} hrs" } as Plural,
    minutes: { one: "{count} min", other: "{count} mins" } as Plural,
    seconds: { one: "{count} sec", other: "{count} secs" } as Plural,
    hoursMinutes: "{hours} {minutes}",
  },
  /** The same in little space, on a card: 10h 9m. */
  short: {
    hours: "{h}h {m}m",
    minutes: "{m}m",
    seconds: "{s}s",
  },
  /** An estimated length: "about 42m". */
  about: "about {length}",

  /** The row of filters on the shelf and on Explore. */
  filters: {
    label: "Filters",
    genre: "Genre",
    allGenres: "All genres",
    tag: "Tag",
    tags: "Tags",
    anyTag: "Any tag",
    language: "Language",
    allLanguages: "All languages",
    length: "Length",
    anyLength: "Any length",
    narratedBy: "Narrated by",
    anyNarration: "Any narration",
    /** The book has audio. */
    voiced: "Voiced",
    sortBy: "Sort by",
    /** Button: turn every filter off. */
    clear: "Clear",
    noMatches: "No matches",
  },

  shelf: {
    title: "Listen",
    searchPlaceholder: "Search title, author, series…",
    searchLabel: "Search books",
    lengths: {
      short: "Under 1 hour",
      medium: "1–5 hours",
      long: "5–10 hours",
      epic: "Over 10 hours",
    },
    loadFailed: "Could not load the shelf",
    empty: "Nothing to listen to yet",
    emptyHint: "Books you make in Audiobooks appear here once a chapter is voiced.",
    openAudiobooks: "Open Audiobooks",
    noMatches: "Nothing on the shelf matches those filters.",
    books: { one: "{count} book", other: "{count} books" } as Plural,
    continuing: "Continue listening",
    finished: "Recently finished",
    all: "All books",
    seeAll: "See all",
    series: "Series: {name}",
  },

  tile: {
    resume: "Resume {title}",
    play: "Play {title}",
    /** You have listened to the end of this book. */
    finished: "Finished",
    left: "{length} left · {percent}%",
  },

  explore: {
    title: "Explore",
    searchPlaceholder: "Search title, author, genre…",
    searchLabel: "Search Explore",
    loadFailed: "Could not load Explore",
    empty: "Nothing to explore yet",
    emptyHint: "Books you make in Audiobooks and the bundled classics appear here.",
    gone: "That list is gone",
    goneHint: "It may have emptied since you opened it.",
    noMatchesHere: "Nothing here matches those filters.",
    noMatches: "Nothing matches those filters.",
    matches: { one: "{count} match", other: "{count} matches" } as Plural,
    topPicks: "Top picks",
    collections: "Collections",
    collectionsHint: "Browse by form, mood and length",
    toListenTo: { other: "{count} to listen to" } as Plural,
    viewAll: "View all",
    lengths: {
      short: "Under 30 min",
      hour: "30 min – 1 hour",
      medium: "1–5 hours",
      long: "Over 5 hours",
    },
    sorts: {
      recommended: "Recommended",
      added: "Recently added",
      listened: "Recently listened",
      /** The book's title. */
      title: "Title",
      author: "Author",
      length: "Shortest first",
    },
    /** An author line: "Homer, tr. Samuel Butler". */
    translatedBy: "{author}, tr. {translator}",
    collection: {
      short: { title: "Short listens", blurb: "Under half an hour: one sitting, one cup of tea." },
      poems: { title: "Poems aloud", blurb: "Verse read stanza by stanza, line breaks kept." },
      children: { title: "Fairy tales and fables", blurb: "Grimm, Aesop, Wilde and Kipling for bedtime." },
      dark: { title: "Something dark for tonight", blurb: "Horror and the uncanny, from Poe to Jacobs." },
      mystery: { title: "Mysteries", blurb: "Detectives, secrets and locked rooms." },
      novellas: { title: "Novellas in chapters", blurb: "Longer reads, split into chapters to listen through." },
      unvoiced: { title: "Ready to voice", blurb: "Your books with text but no audio yet." },
    },
    seriesBlurb: "A series, in order.",
    yourBooks: "Your books",
    newestFirst: "Newest first",
    classics: "Classics to add",
    classicsHint: "Public domain, free to voice",
  },

  /** A book or a classic in Explore, as a card or in the carousel. */
  card: {
    /** Badge: a public-domain classic that can be added. */
    classic: "Classic",
    inLibrary: "In library",
    inYourLibrary: "In your library",
    addToLibrary: "Add to library",
    adding: "Adding…",
    details: "{title}: details",
    isInLibrary: "{title} is in your library",
    add: "Add {title} to your library",
  },

  carousel: {
    /** What screen readers call this kind of control. */
    role: "carousel",
    label: "Featured",
    open: "Open {title}",
    show: "Show {title}",
    previous: "Previous",
    next: "Next",
    play: "Play",
    details: "Details",
    /** Button: open the book in the editor to give it audio. */
    voiceIt: "Voice it",
  },

  /** A classic's details, in the panel beside Explore. */
  classic: {
    label: "Classic details",
    labelFor: "Details for {title}",
    close: "Close details",
    notFound: "This classic isn't in the bundled library.",
    translatedBy: "{author}, translated by {translator}",
    firstPublished: "First published {year}",
    chapters: { other: "{count} chapters" } as Plural,
    forms: {
      story: "Short story",
      children: "For children",
      novella: "Novella",
      poem: "Poem",
    },
    edit: "Edit in Audiobooks",
    open: "Open",
    /** The website the text came from. */
    source: "Source: {name}",
  },

  /** Notices after adding a classic. */
  add: {
    added: "Added “{title}” to your library",
    addedHint: "Cast a narrator and voice it in Audiobooks.",
    open: "Open",
    removed: "Removed “{title}”",
    removeFailed: "Couldn't remove it again",
    failed: "Couldn't add “{title}”",
  },

  /** One book's page. */
  book: {
    openFailed: "Could not open this book",
    breadcrumb: "Breadcrumb",
    by: "By {author}",
    narratedBy: "Narrated by {narrator}",
    narratedByMore: {
      one: "Narrated by {narrator} and {count} more voice",
      other: "Narrated by {narrator} and {count} more voices",
    } as Plural,
    /** Stands in for a narrator with no name. */
    narrator: "Narrator",
    /** Button: start playing this book. */
    listen: "Listen",
    resume: "Resume · {length} left",
    /** Button: play the book's sample. */
    preview: "Preview",
    edit: "Edit book",
    more: "More",
    markNotStarted: "Mark as not started",
    markFinished: "Mark as finished",
    resetProgress: "Reset progress",
    /** How far in you are: 12:04 of 3:10:22. */
    position: "{position} of {total}",
    noAudio: "No chapter has audio yet. Voice it in the editor, and it plays here.",
    about: "About this audiobook",
    contents: "Table of contents",
    youAreHere: "You are here",
    showFewer: "Show fewer",
    showAll: { other: "Show all {count} chapters" } as Plural,
    bookmarks: "Bookmarks and notes",
    moreInSeries: "More in {series}",
    /** Its place in the series. */
    number: "Book {number}",
    moreFromAuthor: "More from {author}",
    details: "Audiobook details",
    detail: {
      length: "Length",
      narratedBy: "Narrated by",
      genre: "Genre",
      language: "Language",
      /** The publication date. */
      published: "Published",
      publisher: "Publisher",
      format: "Format",
      series: "Series",
    },
    /** `voices` is a list of names. */
    narratorWith: "{narrator}, with {voices}",
    formatValue: "Audiobook with read-along text",
    inSeries: "{series}, book {number}",
    /** Who voices each character. */
    cast: "Cast",
    defaultVoice: "Default voice",
  },

  bookmarks: {
    deleted: "Bookmark deleted",
    empty: "No bookmarks yet. Add one from the player.",
    /** Stands in for a chapter with no title. */
    chapter: "Chapter",
    editNote: "Edit note",
    addNote: "Add note",
    delete: "Delete bookmark",
    placeholder: "Write a note…",
    saveNote: "Save note",
  },

  player: {
    failed: "This chapter's audio could not be played.",
    label: "Audiobook player",
    nowPlaying: "Now playing: {title}",
    openFull: "Open the full player",
    close: "Close player",
    collapse: "Collapse player",
    stop: "Stop and close",
    /** The book's sample is playing, not the book. */
    preview: "Preview · {chapter}",
    chaptersAndBookmarks: "Chapters and bookmarks",
    chapters: "Chapters",
    bookmarks: "Bookmarks ({count})",
    chapterCount: { other: "{count} chapters" } as Plural,
    back: { other: "Back {count} seconds" } as Plural,
    forward: { other: "Forward {count} seconds" } as Plural,
    play: "Play",
    pause: "Pause",
    previousChapter: "Previous chapter",
    nextChapter: "Next chapter",
    position: "Position in chapter",
    /** Read out by a screen reader for that slider: "1:00 of 5:00". */
    elapsed: "{elapsed} of {total}",
    timeLeft: "Time left in this chapter at the current speed",
    speedNow: "Speed {speed}x",
    speed: "Speed",
    slower: "Slower",
    faster: "Faster",
    playbackSpeed: "Playback speed",
    pitchKept: "Pitch is kept at every speed.",
    /** Stops playing after a while, for listening in bed. */
    sleepTimer: "Sleep timer",
    minutes: { other: "{count} minutes" } as Plural,
    endOfChapter: "End of chapter",
    turnOff: "Turn off",
    addBookmark: "Add bookmark",
    /** Button: bookmark this spot. */
    bookmark: "Bookmark",
    bookmarked: "Bookmarked",
    /** Scroll the text back to what is being read. */
    backToNarrator: "Back to narrator",
  },

  publish: {
    title: "Publish and share",
    intro: "What each route asks for, checked against this book. Exports are written to your data folder.",
    /** The book meets everything this store requires. */
    ready: "Ready",
    /** After an item on a store's checklist that isn't required. */
    recommended: "(recommended)",
    source: "Requirements source",
    /** Buttons for the two exports: a web page that plays the book, and an RSS feed. */
    webPlayer: "Web player",
    podcastFeed: "Podcast feed",
    exporting: "Exporting…",
    webPlayerExported: "Web player exported",
    podcastFeedExported: "Podcast feed exported",
    /** `chapters` and `files` are the two counts below. */
    webPlayerResult: "Web player: {chapters}, {files}",
    podcastFeedResult: "Podcast feed: {chapters}, {files}",
    chapters: { other: "{count} chapters" } as Plural,
    files: { other: "{count} files" } as Plural,
    downloadZip: "Download zip",
    feedTitle: "Export a podcast feed",
    feedAbout:
      "One episode per chapter, in order. Upload the folder to any static host; feed and audio links point at the address below.",
    feedAddress: "Where the folder will be hosted",
    exportFeed: "Export feed",
  },

  /** Error notices. */
  failed: {
    addBookmark: "Could not add the bookmark",
    saveNote: "Could not save the note",
    deleteBookmark: "Could not delete the bookmark",
    updateBook: "Could not update the book",
    saveTags: "Could not save tags",
    exportWebPlayer: "Could not export the web player",
    exportPodcastFeed: "Could not export the podcast feed",
  },
});

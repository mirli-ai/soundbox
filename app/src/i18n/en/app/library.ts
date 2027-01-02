import type { Plural } from "../../format";
import { area } from "../../messages";

/** The Library page and its rows, projects, the trash, and the studio's library pane. */
export const libraryText = area("library", {
  /** Tabs and filter buttons: which kind of sound to list. SFX is sound effects. */
  kinds: {
    label: "Kind",
    all: "All",
    sfx: "SFX",
    music: "Music",
    voice: "Speech",
    /** Groups of variations of one sound; see `sets`. */
    sets: "Sets",
  },

  page: {
    title: "Library",
    /** Page titles when the Library shows one kind only. */
    titles: {
      sfx: "SFX",
      music: "Music",
      voice: "Text to Speech",
    },
    /** Under the page title. */
    total: { one: "{count} sound", other: "{count} sounds" } as Plural,
    savedInBrowser: {
      one: "{count} sound saved in this browser.",
      other: "{count} sounds saved in this browser.",
    } as Plural,
    searchPlaceholder: "Search names, prompts and tags",
    sort: {
      newest: "Newest first",
      oldest: "Oldest first",
      longest: "Longest first",
      shortest: "Shortest first",
      name: "Name A–Z",
    },
    /** Filter buttons above the list. */
    /** On a phone: one button that opens the filters below. */
    filters: "Filters",
    /** For a screen reader, after "Filters". */
    filtersOn: { one: "{count} on", other: "{count} on" } as Plural,
    tag: "Tag",
    anyTag: "Any tag",
    model: "Model",
    anyModel: "Any model",
    favourites: "Favourites",
    /** Filter: only sounds an AI agent made. */
    byAgents: "By agents",
    projectFilter: "Project: {name}",
    clearFilters: "Clear all filters",
    /** Button: clears the filters. */
    clear: "Clear",
    /** Button: opens the export window for the listed sounds. */
    export: "Export",
    /** Button: tick sounds in the list to act on several at once. */
    select: "Select",
    /** Button: leave that mode. */
    doneSelecting: "Done",
    selected: { one: "{count} selected", other: "{count} selected" } as Plural,
    selectAll: "Select all",
    /** In place of Select all and Export when the list is longer than one export takes. */
    selectFirst: "Select first {n}",
    exportFirst: "Export first {n}",
    /** Beside the number selected: why Add to set, or Export and Batch, are off. */
    exportLimit: "Up to {n} in an export or batch",
    setLimit: "Up to {n} sounds in a set",
    /** Button: change many sounds at once. */
    batch: "Batch",
    loadFailed: "Could not load the library",
    /** `clear` is a button that clears the filters. */
    noMatches: "No sounds match these filters. <clear>Clear them</clear>.",
    empty: "Nothing here yet",
    emptyBrowser: "Create a sound to save it here.",
    /** An example for the form on the same page. */
    emptyExample: {
      sfx: "For example: gravel footsteps, slow walk, close mic",
      music: "For example: slow piano waltz, soft strings, rainy evening",
      voice: "For example: Welcome back. The kettle is still warm.",
    },
    /** Button: goes to that form's text box. */
    emptyStart: {
      sfx: "Describe a sound",
      music: "Describe a track",
      voice: "Write a line",
    },
    /** Button: opens the page where sounds are made. */
    create: "Create",
    /** Stands for a sound being made that has no prompt. */
    newSound: "New sound",
    /** Screen reader name of the list. */
    list: "Sounds",
  },

  shelves: {
    /** Screen reader name of the Sounds / Projects / Voices tabs. */
    sections: "Library sections",
    sounds: "Sounds",
    projects: "Projects",
    voices: "Voices",
    /** Under the tile of Mirli's own ready-made sounds, where others show a count. */
    sampleCatalogue: "Sample catalogue",
    showAll: "Show all",
    /** Heading over a row of tags. */
    byTag: "By tag",
    /** Small label over a project's name. */
    project: "Project",
    /** Button: plays the project's first sound. */
    play: "Play",
    allProjects: "All projects",
  },

  /** Arrow buttons beside a sideways row of covers. {title} is the row's heading. */
  coverRow: {
    back: "Scroll {title} back",
    on: "Scroll {title} on",
  },

  /** The library beside the studio's timeline. {name} is a sound's name. */
  pane: {
    stop: "Stop {name}",
    preview: "Preview {name}",
    seek: "Seek {name}",
    searchPlaceholder: "Search your library…",
    search: "Search your library",
    noMatches: "Nothing matches that.",
    empty: "Nothing in this part of your library yet.",
    dragHint: "Drag a sound onto a track to place it where you drop it.",
  },

  /** A sound still being made, at the top of a list. */
  pending: {
    queued: "Queued",
    loading: "Loading model",
    generating: "Generating",
    encoding: "Encoding",
    done: "Done",
    /** {position} is an `ordinal`, e.g. "3rd". */
    inQueue: "{position} in queue",
    inQueueWait: "{position} in queue, ~{time} ahead of you",
    /** A place in a queue: 1st, 2nd, 3rd, 4th. Each form is the language's ordinal plural. */
    ordinal: { one: "{count}st", two: "{count}nd", few: "{count}rd", other: "{count}th" } as Plural,
  },

  newProject: {
    placeholder: "New project…",
    name: "New project name",
    adding: "Adding…",
    /** Button: creates the project. */
    add: "Add",
  },

  projects: {
    title: "Projects",
    total: { one: "{count} project", other: "{count} projects" } as Plural,
    newProject: "New project",
    searchPlaceholder: "Search projects…",
    namePlaceholder: "Project name",
    newName: "New project name",
    loadFailed: "Could not load projects",
    noMatches: "No projects match that",
    noMatchesHint: "Try a different name, or clear the search.",
    empty: "No projects yet",
    emptyHint: "Projects group sounds and sessions together — create one to get started.",
    delete: "Delete project {name}",
    /** In the toast after a project is deleted. */
    unfiled: {
      one: "Its {count} sound stay in the library, unfiled.",
      other: "Its {count} sounds stay in the library, unfiled.",
    } as Plural,
  },

  /** The page of sounds most like one sound. */
  similar: {
    title: "Similar sounds",
    includeVersions: "Include its versions",
    empty: "Nothing similar",
    /** The sound itself has no audio to compare. */
    notComparable: "Nothing to compare",
    loadFailed: "Couldn't find similar sounds",
    /** Sounds in the library not compared yet. Shown while it works through them. */
    pending: { one: "{count} sound left to check", other: "{count} sounds left to check" } as Plural,
  },

  trash: {
    title: "Trash",
    about: {
      one: "Sounds, sessions and audiobooks you delete stay here for {count} days, then are deleted for good.",
      other: "Sounds, sessions and audiobooks you delete stay here for {count} days, then are deleted for good.",
    } as Plural,
    kinds: {
      sound: "Sound",
      session: "Session",
      book: "Audiobook",
    },
    /** {when} is a time like "5m ago". Follows the item's kind and size. */
    deletedToday: "deleted {when}, deleted for good today",
    deletedInDays: {
      one: "deleted {when}, deleted for good in {count} day",
      other: "deleted {when}, deleted for good in {count} days",
    } as Plural,
    restore: "Restore",
    deleteForever: "Delete forever",
    /** Asked in place, before the Delete and Keep buttons. */
    cannotUndo: "Can't be undone.",
    /** Button: don't delete after all. */
    keep: "Keep",
    emptyTrash: "Empty trash",
    emptyQuestion: {
      one: "Delete all {count} for good?",
      other: "Delete all {count} for good?",
    } as Plural,
    readFailed: "Couldn't read the trash",
    isEmpty: "The trash is empty",
    isEmptyHint: "Things you delete come here first, so you can bring them back.",
    /** Screen reader name of the list. */
    list: "Deleted items",
  },

  /** A page that makes the same changes to many sounds, or to a folder of files. */
  batch: {
    title: "Batch",
    library: "Library",
    nothingPicked: "No sounds selected",
    /** Button: pick a folder of files instead of the selected sounds. */
    useFolder: "Use a folder",
    folder: "Folder",
    browse: "Browse…",
    /** Switches, one for each change. */
    repair: "Repair clicks and clipping",
    trim: "Trim silence",
    loudness: "Loudness",
    targetLoudness: "Target loudness in LUFS",
    loudnessRange: "Loudness from {min} to {max} LUFS",
    split: "Split into stems",
    stems: { all: "All stems", vocals: "Vocals", vocalsAndRest: "Vocals and the rest" },
    saveTo: "Save to",
    /** The two places to save to. */
    files: "Files",
    start: "Start",
    waiting: "Waiting",
    progress: "{done} of {total}",
    stop: "Stop",
    stopping: "Stopping…",
    stopped: "Stopped",
    done: { one: "{count} done", other: "{count} done" } as Plural,
    /** Screen reader words for the icon in a sound's row. */
    rowRunning: "In progress",
    rowDone: "Done",
    unchangedCount: { one: "{count} unchanged", other: "{count} unchanged" } as Plural,
    failedCount: { one: "{count} failed", other: "{count} failed" } as Plural,
    another: "New batch",
    failed: "The batch failed",
    gone: "This batch is gone",
    tooMany: "Up to {max} sounds",
    /** Button in the "Batch: done" toast. */
    open: "Open",
    /** Screen reader name of the list, a row for each sound. */
    results: "Results",
    /** In a sound's row: what was done to it. */
    repairedCount: { one: "{count} repair", other: "{count} repairs" } as Plural,
    trimmed: "{seconds} s trimmed",
    unchanged: "No change needed",
    notDone: "Not done",
  },

  /** Variation sets: variations of one sound (six footsteps, say) that a game plays
   *  at random so that it never sounds the same twice. */
  sets: {
    title: "Sets",
    set: "Set",
    newSet: "New set",
    setName: "Set name",
    addToSet: "Add to set",
    add: "Add",
    addedTo: "Added to {name}",
    /** Button in that toast. */
    open: "Open",
    empty: "No sets yet",
    emptySet: "No sounds in this set",
    loadFailed: "Could not load the set",
    delete: "Delete {name}",
    /** Under "deleted" in the Undo toast. */
    soundsStay: "Its sounds stay in the library.",
    /** Screen reader name of the list of sounds in a set. */
    takes: "Variations",
    remove: "Remove from set",
    removeFromSet: "Remove {name} from the set",
    export: "Export",
    /** Button: play one variation, as the game would. */
    playNext: "Play next",
    playFailed: "That audio could not be played.",
    /** How the next one is picked. */
    order: "Order",
    modes: {
      /** Random, but never the same one twice in a row. */
      shuffle: "Random, no repeats",
      random: "Random",
      sequence: "In order",
    },
    randomPitch: "Random pitch",
    randomVolume: "Random volume",
    /** Window title: copies of a sound with small random changes. */
    makeVariants: "Make variations",
    variants: "Variations",
    /** Button. */
    makeCount: { one: "Make {count} variation", other: "Make {count} variations" } as Plural,
    pitch: "Pitch",
    volume: "Volume",
    /** Brighter or darker. */
    tone: "Tone",
    semitones: { one: "±{count} semitone", other: "±{count} semitones" } as Plural,
    decibels: "±{amount} dB",
  },

  /** One sound's row. {name} is the sound's name. */
  card: {
    /** Checkbox on a row. */
    select: "Select {name}",
    /** Menu items. */
    makeVariants: "Make variations…",
    addToSet: "Add to set…",
    play: "Play {name}",
    detailsFor: "Details for {name}",
    moreActions: "More actions for {name}",
    /** Screen reader name of a row's button: what it does, then the sound. */
    actionOn: "{action}: {name}",
    addedTo: "Added to “{title}”",
    addFailed: "Could not add it to “{title}”",
    separatorNeeded: "Splitting into stems needs a separator model",
    separatorHint: "Install HTDemucs from Models (a small download), then split any sound here.",
    openModels: "Open Models",
    splitAbout: "Each stem you keep becomes its own sound in the library, under “{name}”.",
    /** Tooltip on the number a sound was generated from. */
    seed: "Seed",
    seedValue: "seed {seed}",
    byAgent: "Generated by an agent over MCP",
    /** {client} is the program that asked for the sound. */
    byClient: "by {client}",
    /** Folder button. {project} is a project's name. */
    inProject: "In {project}",
    inProjectMove: "In project {project}. Move sound.",
    project: "Project",
    inherited: "Inherited from its session. Moving it here sets a direct override.",
    openInStudioChoose: "Open in Studio…",
    /** Menu item: make this music track longer. */
    extendTrack: "Extend this track",
    /** Menu item: remake this music track in another style. */
    coverTrack: "Cover in a new style",
    fullPage: "Open full page",
    sharePrompt: "Share prompt with Mirli…",
    export: "Export…",
    /** By the file manager of the computer Mirli runs on. */
    openInFileManager: {
      finder: "Open in Finder",
      explorer: "Open in File Explorer",
      other: "Open in file manager",
    },
    addToStory: "Add to a story",
    /** Short buttons on the row. */
    splitStems: "Split stems",
    extend: "Extend",
    reuseInGenerate: "Reuse this prompt in Generate",
  },
});

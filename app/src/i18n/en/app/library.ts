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
    loadFailed: "Could not load the library",
    /** `clear` is a button that clears the filters. */
    noMatches: "No sounds match these filters. <clear>Clear them</clear>.",
    empty: "Nothing here yet",
    emptyBrowser: "Create a sound to save it here.",
    emptyAll: "Generated sounds are saved automatically — head to Generate and describe something.",
    emptyKind: {
      sfx: "Generated sound effects are saved automatically — start one in the Music Builder.",
      music: "Generated tracks are saved automatically — start one in the Music Builder.",
      voice: "Spoken reads are saved automatically — write one in the Script Builder.",
    },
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
    notComparableHint: "This sound is silent or can't be read.",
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

  /** One sound's row. {name} is the sound's name. */
  card: {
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
    openInFinder: "Open in Finder",
    addToStory: "Add to a story",
    /** Short buttons on the row. */
    splitStems: "Split stems",
    extend: "Extend",
    reuseInGenerate: "Reuse this prompt in Generate",
  },
});

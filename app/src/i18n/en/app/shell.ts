import type { Plural } from "../../format";
import { area } from "../../messages";

/** The app around its pages: sidebar, header, player, palette, profiles, and the small pages (Home, Tools, Activity). */
export const shellText = area("shell", {
  /** The names of the places in the app, as the sidebar, tab bar and header show them. */
  pages: {
    home: "Home",
    /** Making something new: a verb, drawn as a button. */
    create: "Create",
    tools: "Tools",
    library: "Library",
    sfx: "SFX",
    music: "Music",
    textToSpeech: "Text to Speech",
    studio: "Studio",
    voiceLab: "Voice Lab",
    /** The phone's short name for Voice Lab. */
    voices: "Voices",
    audiobooks: "Audiobooks",
    convertVocals: "Convert Vocals",
    singingVoices: "Singing Voices",
    projects: "Projects",
    models: "Models",
    agents: "Agents",
    settings: "Settings",
    activity: "Activity",
    trash: "Trash",
    stemSplitter: "Stem splitter",
    /** Groups of takes of one sound, for games. */
    variationSets: "Sets",
    batch: "Batch",
    console: "Console",
    generate: "Generate",
    dubs: "Video Dubbing",
    calls: "Calls",
    newCharacter: "New Character",
    voiceCreation: "Voice Creation",
    cloneVoice: "Clone a Voice",
    describeVoice: "Describe a Voice",
    builtInVoice: "Built-in Voice",
    catalogue: "Mirli catalogue",
    listen: "Listen",
    explore: "Explore",
    scriptBuilder: "Script Builder",
    musicBuilder: "Music Builder",
  },

  cantReachServer: "Mirli can't reach its server.",

  /** The screen that asks for an access token before the app opens. */
  signIn: {
    title: "Sign in to Mirli",
    /** `<code>` holds the name of a setting. */
    hint: "This Mirli asks for its access token. It is the value of <code>MIRLI_API_TOKEN</code> on the machine running the server. This browser stays signed in for 30 days.",
    token: "Access token",
    /** Button. */
    submit: "Sign in",
  },

  sidebar: {
    /** Heading over the work pages in the browser version. */
    workspace: "Workspace",
    homeLink: "Mirli home",
    about: "About Mirli",
    theme: "Theme",
    hide: "Hide sidebar",
    show: "Show sidebar",
    /** Heading over the latest sessions. */
    recent: "Recent",
    searchRecent: "Search recent",
    closeSearch: "Close search",
    deleteSession: "Delete session {title}",
    /** Under "deleted" in the Undo toast: what went with the session. */
    deletedWith: {
      one: "With its {count} sound. In the trash for 30 days.",
      other: "With its {count} sounds. In the trash for 30 days.",
    } as Plural,
    updateAvailable: "Mirli {version} is available",
    updateTo: "Update to {version}",
  },

  /** The graphics card's row at the foot of the sidebar, and its details. */
  device: {
    offline: "Backend offline",
    startServer: "Start the server",
    offlineHint:
      "The app cannot reach the Mirli server. Start it (or the desktop app) and this row turns green on its own; nothing in the library is affected.",
    /** For screen readers. `{title}` is the card's name, `{subtitle}` the memory in use. */
    label: "Device: {title}, {subtitle}. Show details.",
    /** `{device}` is a code such as cuda. */
    runningOn: "Running on {device}",
    noGpu: "No discrete GPU reported",
    vramInUse: "VRAM in use",
    /** `{amount}` is a size, such as 6.2 GB. */
    free: "{amount} free",
    noVram: "No VRAM readout on this device.",
    loadedModel: "Loaded model",
    /** No model is loaded. */
    none: "None",
    unloading: "Unloading…",
    /** Button. */
    unload: "Unload (frees VRAM)",
    busy: {
      one: "{count} job running: the model stays loaded until they finish.",
      other: "{count} jobs running: the model stays loaded until they finish.",
    } as Plural,
    loadsAgain: "The next generation loads it again, which takes a few seconds.",
    loadsFirst: "The first generation loads whichever model it needs.",
  },

  header: {
    breadcrumb: "Breadcrumb",
    website: "Mirli website",
    /** Browser-style history button, beside Back. */
    forward: "Forward",
    /** The main navigation, for screen readers. */
    mainNav: "Main",
    openMenu: "Open menu",
    /** A link past the navigation, shown on the first press of Tab. */
    skipToContent: "Skip to content",
    searchHint: "Search (Ctrl K)",
  },

  /** The window's own buttons in the desktop app. */
  window: {
    minimize: "Minimize",
    maximize: "Maximize",
    restore: "Restore",
  },

  /** The sheet behind the profile button on phones and tablets. */
  you: {
    title: "You",
    description: "Your profile, settings and the rest of Mirli",
    /** The list of pages in it, for screen readers. */
    more: "More",
    star: "Star on GitHub",
    /** Beside Mirli Cloud, which is not open yet. */
    waitlist: "Waitlist",
  },

  star: {
    /** Button: give the project a star on GitHub. */
    button: "Star",
    title: "Mirli is free and open source. A star on GitHub helps other people find it.",
    /** Read out straight after the button's word, so it starts with a space. */
    rest: " Mirli on GitHub",
  },

  /** A profile is a separate library with its own folder. */
  profiles: {
    title: "Profiles",
    description:
      "Each profile is its own library — sounds, voices, stories and settings, in its own folder. Downloaded models and runtimes are shared, so switching is quick and costs no extra disk.",
    /** Under the open profile's name. */
    profile: "Profile",
    current: "Profile: {name}",
    /** Heading over the list of profiles to switch to. */
    library: "Library",
    nameLabel: "Profile name",
    /** Tag on the profile in use. */
    open: "Open",
    rename: "Rename {name}",
    delete: "Delete {name}",
    /** The browser's own OK / Cancel box. `{folder}` is a path. */
    confirmDelete:
      'Delete "{name}"?\n\nOK also deletes its folder and every sound in it ({folder}).\nCancel just removes it from this list, leaving the folder on disk.',
    newLabel: "New profile",
    /** Opens the dialog. */
    newAction: "New profile…",
    /** An example name in the empty field. */
    namePlaceholder: "Demo",
    /** Button. */
    create: "Create",
  },

  /** The list of sounds being made and waiting. */
  queue: {
    title: "Queue",
    hint: "One renders at a time — the rest wait their turn.",
    jobs: { one: "{count} job in the queue", other: "{count} jobs in the queue" } as Plural,
    /** On the button: how many are waiting. */
    queued: { other: "{count} queued" } as Plural,
    rendering: "Rendering",
    waiting: "Waiting",
    waitingEta: "Waiting · about {seconds}s once it starts",
    /** `{name}` is the job's prompt. */
    stop: "Stop {name}",
    remove: "Remove {name} from the queue",
    stopHint: "Stop this render",
    removeHint: "Remove from the queue",
    /** What a job is, when it has no prompt to show. */
    kinds: {
      generate: "Generation",
      speak: "Spoken read",
      convert: "Voice conversion",
      separate: "Stem separation",
      selftest: "Model self-test",
      design: "Voice design",
      dub: "Video dub",
      clean: "Speech clean-up",
      batch: "Batch",
    },
  },

  /** Said by screen readers as renders start and end. `{name}` is the prompt. */
  spoken: {
    rendering: "Rendering: {name}",
    finished: "Finished: {name}",
    failed: "Failed: {name}",
    /** A run of script lines or audiobook paragraphs. */
    renderingLines: "Rendering lines",
    linesFinished: { one: "Finished: {count} line", other: "Finished: {count} lines" } as Plural,
    linesSomeFailed: {
      one: "Finished: {count} line, {failed} failed",
      other: "Finished: {count} lines, {failed} failed",
    } as Plural,
    linesFailed: { one: "Failed: {count} line", other: "Failed: {count} lines" } as Plural,
  },

  player: {
    nowPlaying: "Now playing",
    /** The timeline's slider. */
    position: "Position",
    /** `{time}` and `{total}` are clock times: "0:12 of 1:30". */
    timeOf: "{time} of {total}",
    /** The number a sound was made from (its seed), like a print's number. */
    number: "No. {seed}",
    autoplay: "Autoplay the next sound",
    autoplayOn: "Autoplay is on: the next sound plays when this one ends",
    autoplayOff: "Autoplay is off",
    /** The previous and next sound. */
    previous: "Previous",
    next: "Next",
    play: "Play",
    pause: "Pause",
    repeat: "Repeat this sound",
    repeatOn: "Repeat is on: this sound loops",
    repeatOff: "Repeat is off",
    showTotal: "Showing time remaining. Show total length.",
    showRemaining: "Showing total length. Show time remaining.",
    remaining: "Time remaining",
    total: "Total length",
    close: "Close player",
    moreActions: "More actions for {name}",
    /** Menu items for the playing sound. */
    details: "Details",
    openPage: "Open full page",
    favourite: "Favourite",
    unfavourite: "Unfavourite",
    download: "Download",
    downloadFailed: "Could not download this sound",
  },

  createPanel: {
    title: "Create",
    /** The tabs (Music, SFX, Speech), for screen readers. */
    kind: "Kind",
    kinds: { music: "Music", sfx: "SFX", voice: "Speech" },
    /** `<speech>` is a link. */
    needsWebGpu: "This model needs WebGPU. Try Chrome or Edge, or <speech>make speech on the CPU</speech>.",
  },

  /** The command palette (Ctrl K): a search box over a list of actions. */
  palette: {
    title: "Commands",
    noMatches: "No matches.",
    searchPanels: "Search panels…",
    /** `{shortcut}` is a key combination. */
    placeholder: "Sounds, stories, voices, models, pages…  ({shortcut})",
    goTo: {
      dashboard: "Go to Dashboard",
      generate: "Go to Generate",
      console: "Go to Console",
      tools: "Go to Tools",
      calls: "Go to Calls",
      library: "Go to Library",
      batch: "Go to Batch",
      sfx: "Go to SFX",
      music: "Go to Music",
      textToSpeech: "Go to Text to Speech",
      studio: "Go to Studio",
      voiceLab: "Go to Voice Lab",
      convertVocals: "Go to Convert Vocals",
      singingVoices: "Go to Singing Voices",
      projects: "Go to Projects",
      models: "Go to Models",
      agents: "Go to Agents",
      activity: "Go to Activity",
      settings: "Go to Settings",
    },
    /** Rows that open a part of Settings. */
    settings: {
      outputFormat: "Output format",
      loudness: "Loudness and silence",
      assistant: "Prompt assistant",
      device: "Device and auto-unload",
      artwork: "Artwork",
      endpoints: "Endpoints",
      storage: "Storage and folders",
      huggingFace: "Hugging Face token",
      telemetry: "MCP telemetry",
    },
    /** Headings over groups of rows. */
    groups: {
      profiles: "Profiles",
      pages: "Pages",
      sounds: "Sounds",
      stories: "Stories",
      voices: "Voices",
      models: "Models",
      settings: "Settings",
    },
    cancelJob: "Cancel the running job",
    cancelJobHint: "Stops the last generation you started",
    /** Starts making the sound described in the page's text box. */
    generate: "Generate",
    /** The text in that box, in quotation marks. */
    quoted: "“{text}”",
    emptyBox: "Nothing in the box yet",
    newSound: "New sound…",
    shortcuts: "Keyboard shortcuts",
    openProfile: "Open {name}",
    clonedVoice: "Cloned voice · Voice Lab",
    builtInVoice: "Built-in voice · Voice Lab",
    /** Load a model into memory, or take it out. */
    loadModel: "Load {name}",
    unloadModel: "Unload {name}",
    loadHint: "Loads it into memory now",
    unloadHint: "Frees its VRAM",
    notInstalled: "Not installed · open in Models to download",
    openInModels: "Open in Models",
  },

  shortcuts: {
    title: "Keyboard shortcuts",
    /** `<key>` draws a key. */
    hint: "Press <key>?</key> anywhere outside a text box to open this.",
    /** Shown as a key: dragging with the mouse while holding Alt. */
    drag: "drag",
    everywhere: {
      title: "Everywhere",
      palette: "Open the command palette",
      sidebar: "Show or hide the sidebar",
      sheet: "Show this sheet",
      close: "Close a dialog or panel",
    },
    composer: {
      title: "Composer",
      where: "SFX, Text to Speech, Console",
      generate: "Generate, or speak, what is in the box",
    },
    studio: {
      title: "Studio",
      where: "Script Builder and Music Builder",
      play: "Play or pause the timeline",
      palette: "The studio's own palette: panels and actions",
      chat: "Chat panel",
      script: "Script panel (Script Builder)",
      prompt: "Prompt panel",
      library: "Library panel",
      history: "History panel",
      sample: "Sample panel",
      devices: "Devices panel",
      midi: "MIDI panel",
      pianoRoll: "Piano roll",
      logs: "Logs panel",
      timeline: "Timeline",
      video: "Video panel",
      marker: "Add a marker at the playhead",
      noSnap: "Move a clip without snapping",
    },
  },

  /** Asks which builder a new piece of work starts in. */
  newStudio: {
    title: "What are you making?",
    description: "The two builders share a timeline, a library and the chat — this picks what you start from.",
    script: {
      label: "Voice & dialogue",
      hint: "Write a script, cast it, arrange the read on a timeline.",
    },
    music: {
      label: "Music & SFX",
      hint: "Describe a track or an effect, then arrange the takes.",
    },
  },

  /** The server's log. */
  log: {
    notShared: "This server doesn't share its log.",
    filter: "Filter lines…",
    filterLabel: "Filter log lines",
    levelLabel: "Level filter",
    everything: "Everything",
    problems: "Warnings & errors",
    /** Button: new lines are being followed, or the log is paused. */
    following: "Following",
    paused: "Paused",
    /** Followed by the job's id. */
    oneJob: "Showing one job:",
    clearJob: "Clear job filter",
    onlyThisJob: "Show only this job",
    /** Button. `{lines}` is how many lines were read. */
    errors: {
      one: "{count} error in the last {lines} lines — show only problems",
      other: "{count} errors in the last {lines} lines — show only problems",
    } as Plural,
    readFailed: "Could not read the log: {error}",
    /** Used in place of `{error}`, and on its own under a failed restart. */
    unknownError: "unknown error",
    empty: "Nothing logged yet. Generate something and it will show up here.",
    noMatch: "No lines match these filters.",
    /** `<file>` holds the file's name. */
    footer:
      "Showing {shown} of {total} lines. The full log lives in your data directory as <file>soundbox.log</file> and survives restarts.",
  },

  activity: {
    description:
      "The server’s own log, newest last. Every generation tags its lines with a job id — click one to follow just that job.",
    backendChecking: "Backend checking…",
    backendRunning: "Backend running",
    backendDown: "Backend not responding",
    /** Button, then the toasts it leads to. */
    restart: "Restart backend",
    restarted: "Backend restarted",
    restartFailed: "Could not restart the backend",
  },

  dashboard: {
    title: "Welcome back",
    description: "Pick up where you left off, or start something new.",
    /** Button. */
    newSound: "New sound",
    noModels: "No models installed yet",
    noModelsHint: "Mirli cannot make anything until one is on your disk.",
    pickModel: "Pick a model",
    studioHint: "Everything you have started",
    musicHint: "Tracks you have made",
    sfxHint: "Effects you have made",
    recent: "Recent",
    recentLabel: "Recent sounds",
    seeAll: "See all",
    /** `<make>` is a button. */
    empty: "Nothing generated yet — <make>make something</make>.",
  },

  /** The Tools page: a card for each thing Mirli does. */
  tools: {
    search: "Search tools",
    beta: "Beta",
    items: {
      music: { name: "Music", blurb: "Songs and instrumentals from a prompt" },
      sfx: { name: "Sound Effects", blurb: "Effects, foley and ambience from a prompt" },
      speech: { name: "Text to Speech", blurb: "Text read in any voice" },
      "script-builder": { name: "Script Builder", blurb: "Cast a script and lay it on a timeline" },
      "music-builder": { name: "Music Builder", blurb: "Arrange takes, stems and effects on a timeline" },
      "clone-voice": { name: "Clone a Voice", blurb: "A new voice from a short recording" },
      audiobooks: { name: "Audiobooks", blurb: "A manuscript narrated chapter by chapter" },
      "convert-vocals": { name: "Convert Vocals", blurb: "A vocal re-sung in another voice" },
      "singing-voices": { name: "Singing Voices", blurb: "Train a voice that sings" },
      dubbing: { name: "Video Dubbing", blurb: "A video or subtitles in 28 languages" },
      calls: { name: "Calls", blurb: "Live voice calls with characters" },
      console: { name: "Console", blurb: "Generate from a hardware-style front panel" },
      chat: { name: "Chat", blurb: "Describe a sound and refine it in a thread" },
    },
  },

  /** The toast and window for a new version of the app. */
  update: {
    /** The corner the toast appears in, for screen readers. */
    label: "Updates",
    toast: "Mirli {version} is out",
    /** Button on the toast. */
    action: "Update",
    /** Read by screen readers under the version number. */
    whatsNew: "What's new in this version",
    checkFailed: "Update check failed.",
    notHereYet: "Not available to install here yet.",
    downloading: "Downloading… {percent}%",
    installing: "Installing…",
    progress: "Update progress",
    failed: "The update did not install. Try again, or get it from the release page.",
    stopsJobs: {
      one: "Restarting stops {count} job in progress.",
      other: "Restarting stops {count} jobs in progress.",
    } as Plural,
    releasePage: "Release page",
    downloadAndRestart: "Download and restart",
    tryAgain: "Try again",
  },
});

/** A page's name, by key: what the navigation tables hold in place of the words. */
export type PageKey = keyof (typeof shellText)["en"]["pages"];

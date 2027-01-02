import type { Plural } from "../../format";
import { area } from "../../messages";

/** The studio: the Script Builder and the Music Builder, and the list of pieces made in them. */
export const studioText = area("studio", {
  /** The studio's panels, as named on their headers, tabs and in the Panels menu. */
  panels: {
    chat: "Chat",
    script: "Script",
    /** The form where you describe a sound to generate. */
    insert: "Prompt",
    video: "Video",
    library: "Library",
    history: "History",
    /** The sound behind the selected clip. */
    sample: "Sample",
    /** Audio effects on a track. */
    devices: "Devices",
    midi: "MIDI",
    roll: "Piano roll",
    logs: "Logs",
    timeline: "Timeline",
  },

  /** The list of pieces. */
  index: {
    title: "Studio",
    intro:
      "Two builders over one timeline. Write and cast a script in the Script Builder, or describe a track and arrange the results in the Music Builder.",
    /** Button: start a new piece. */
    new: "New",
    /** Which builder a piece was made in, before its details. */
    builders: {
      script: "Script",
      music: "Music & SFX",
    },
    /** Tabs over the list. {count} is how many pieces each holds. */
    tabs: {
      all: "All ({count})",
      script: "Script ({count})",
      music: "Music & SFX ({count})",
    },
    search: "Search…",
    nothingMatches: "Nothing matches that.",
    emptyScript: "Nothing in the Script Builder yet.",
    emptyMusic: "Nothing in the Music & SFX Builder yet.",
    empty: "Nothing started yet. Pick a builder and give it its first line.",
    /** Lines of a script. */
    lines: { one: "{count} line", other: "{count} lines" } as Plural,
    clips: { one: "{count} clip", other: "{count} clips" } as Plural,
    tracks: { one: "{count} track", other: "{count} tracks" } as Plural,
    /** {when} is a time such as "3 hours ago". */
    edited: "Edited {when}",
  },

  /** The bar at the top of the studio, and its menus. */
  header: {
    storyTitle: "Story title",
    /** Button, a verb. */
    export: "Export",
    useColumns: "Use the column layout",
    useCanvas: "Use the canvas layout",
    /** Tooltips of the same button: the layout it switches to. */
    columnsTip: "Columns",
    canvasTip: "Canvas: place panels anywhere",
    /** Button that opens the menu of panels. */
    panels: "Panels",
    ownWindow: "In its own window",
    /** Heading over the two layouts. */
    layout: "Layout",
    columns: "Columns",
    /** A free surface to place panels on. */
    canvas: "Canvas",
    tidyCanvas: "Tidy the canvas",
    windowsBack: "Put every window back",
    storyOptions: "Story options",
    deleteKeepAudio: "Delete story, keep audio",
    deleteWithAudio: "Delete story and its audio",
  },

  /** Shown while an AI agent edits the story. {doing} comes from the server in
   *  English, e.g. "writing lines". {count} is how many things it is doing, 2 or more. */
  agent: {
    working: "An agent is working on this story. Editing is paused until it finishes.",
    workingMany: "An agent is working on this story ({count} in flight). Editing is paused until it finishes.",
    doing: "An agent is {doing}. Editing is paused until it finishes.",
    doingMany: "An agent is {doing} ({count} in flight). Editing is paused until it finishes.",
  },

  page: {
    gone: "That story no longer exists.",
    popupBlocked: "The browser blocked the new window. Allow pop-ups for Mirli and try again.",
    jobLost: "Lost track of the job",
    /** Button under the prompt: makes the sound and puts it on the timeline. */
    generateInsert: "Generate & insert",
    /** The Script and Timeline headers: lines in the story, and how many have been read aloud. */
    lines: { one: "{count} line", other: "{count} lines" } as Plural,
    linesVoiced: {
      one: "{count} line, {voiced} voiced",
      other: "{count} lines, {voiced} voiced",
    } as Plural,
    /** The History header: how many entries it holds. */
    recorded: "{count} recorded",
    nothingRecorded: "Nothing yet",
    /** The Logs header: the log of one job, or of the whole server. */
    oneJob: "one job · {id}",
    serverLog: "the server’s own",
    /** {edits} is the number of edits the assistant made. */
    applied: { one: "Applied {count} edits", other: "Applied {count} edits" } as Plural,
    /** Pasting a script stopped part of the way. */
    addedSome: "Added {added} of {total} lines. The rest were not added; paste them again to continue.",
    generationFailed: "Generation failed.",
    /** Screen reader name of the tabs over the left column. */
    chatAndPrompt: "Chat and prompt",
    resizeLeft: "Resize the left panels",
    resizeRight: "Resize the panels",
    allInWindows: "Every open panel is in a window of its own. Close a window to bring its panel back here.",
    /** {shortcut} is a key combination, e.g. Ctrl+L. */
    allClosed: "Every panel is closed. {shortcut} brings the timeline back.",
    openTimeline: "Open the timeline",
  },

  /** Takes played on the MIDI keyboard or drawn in the piano roll. "Dry" is the
   *  plain synth sound; the cover is the same take played by an AI instrument. */
  take: {
    placed: "Placed on a new track — right-click it to edit its notes.",
    notSaved: "That take could not be saved",
    gone: "That take is no longer on the timeline — press again to place it as new.",
    /** "Re-render instrument" is a button. */
    dryOnly:
      "Dry take re-rendered. Its cover still plays the old notes — Re-render instrument to update it.",
    dry: "Dry take re-rendered.",
    instrument: "Instrument re-rendered from the edited notes.",
    /** Stands in for the name of a take that has none. */
    thisTake: "this take",
    editing: {
      one: "Editing {count} note in the piano roll",
      other: "Editing {count} notes in the piano roll",
    } as Plural,
    putAway: "The take you had not placed was put away.",
    bringBack: "Bring it back",
  },

  /** What an edit was, lower case: shown after "Undo" on the undo button. */
  edits: {
    placeTake: "place take",
    rerenderTake: "re-render take",
    rerenderInstrument: "re-render instrument",
    /** Lines added to the script. */
    add: "add",
    addMany: { one: "add {count} clip", other: "add {count} clips" } as Plural,
    addClip: "add clip",
    editClip: "edit clip",
    repaint: "repaint",
    splitStems: "split into stems",
    import: "import",
    mute: "mute",
    unmute: "unmute",
    insertSound: "insert sound",
    paste: "paste",
    trim: "trim",
    record: "record",
    fadeIn: "fade in",
    fadeOut: "fade out",
  },

  /** Reading a line aloud. */
  read: {
    noModel: "No text-to-speech model is installed.",
    otherModel: "{voice} was made on {model}, which is not installed — reading on {other} instead.",
    failed: "The read failed",
  },

  /** Repainting: rendering part of a clip again. {span} is a time range, e.g. 0:04–0:09. */
  repaint: {
    running: "Repainting {span}",
    /** Waiting for its turn to render. */
    queued: "Queued",
    /** {place} is an ordinal, e.g. 2nd. */
    queuedAt: "Queued — {place} in line",
    nothing: "The repaint produced nothing",
    done: "Repainted {span}",
    failed: "Repaint failed",
    about:
      "{span} of “{name}” is rendered again. The rest of it, and where the clip sits, are untouched.",
    /** Stands in for {name} when the clip has none. */
    thisClip: "this clip",
  },

  /** Splitting a clip into its stems: vocals, drums, bass and so on. */
  stems: {
    nothing: "The split produced nothing",
    done: { one: "Split into {count} track", other: "Split into {count} tracks" } as Plural,
    failed: "Stem separation failed",
    confirm: "Split into tracks",
    about: "“{name}” is replaced by one lane per stem you keep, all starting where it starts.",
    /** Stands in for {name} when the clip has none. */
    thisClip: "This clip",
  },

  /** Audio files dropped on the timeline. */
  import: {
    done: "Imported {name}",
    failed: "That file could not be imported",
  },

  /** The Sample panel's header: what plays, and its buttons. */
  nowPlaying: {
    wholeStory: "The whole story",
    playAll: "Play the whole arrangement",
    download: "Download {name}",
    open: "Open {name}",
    stop: "Stop",
    playLine: "Play this line",
    playStory: "Play the story",
  },

  /** The script editor. */
  script: {
    emptyTitle: "No lines yet",
    /** "Auto-cast" gives each character a voice; see `paste`. */
    empty:
      "Write a line, paste a scene and let Auto-cast hand out the voices, or load a short sample to hear how it works.",
    addFirst: "Add first line",
    paste: "Paste a script",
    loadSample: "Load sample",
    /** <key> marks a key to press; leave what is inside as it is. */
    hint: "Type <key>/</key> to set a voice, <key>#</key> for a pause, <key>Enter</key> for a new line.",
    /** Button: how the voice reads, e.g. its speed and emotion. */
    delivery: "Delivery",
    deliveryAll: "How {model} reads every line",
    deliveryAllNoModel: "How this model reads every line",
    deliveryAllAbout: "Applies to every line that has no setting of its own.",
    deliveryLine: "How {model} reads this line",
    deliveryLineNoModel: "How this model reads this line",
    deliveryLineAbout: "Overrides the story's delivery for this line only.",
    writeAnother: "Write another line…",
    writeLine: "Write the line…",
    /** On the button that picks a line's voice, when it has none. */
    voice: "voice",
    seek: "Seek this line",
    stop: "Stop",
    play: "Play this line",
    readAgain: "Read this line again",
    read: "Read this line",
    deleteLine: "Delete this line",
    /** In the voice menu: no voice of its own, the model's default one. */
    modelDefault: "Model default",
    /** After a voice that came with the model. */
    builtIn: "built-in",
    /** <use> is a button. {query} is what was typed. */
    noVoiceNamed: "No voice matches “{query}”. <use>Use it as a speaker name</use>",
    noVoicesMatch: "No voices match.",
    noVoices: "No voices yet — make one in the Voice Lab.",
    changePause: "Click to change the length",
    deletePause: "Delete this pause",
  },

  /** The box that turns pasted text into lines. */
  paste: {
    title: "Paste a script",
    /** The app finds speakers by "NAME:" and by the English "said Mara". Keep
     *  the names in Latin letters. */
    placeholder:
      "MARA: You said the door would be open.\nTHEO: I said it might be.\n\nOr a passage of prose: it is split into lines, and quoted dialogue with “said Mara” is cast to Mara.",
    field: "Script or passage to turn into lines",
    /** Label of the choice of how to cut the text, `modes`. */
    into: "Into",
    modes: {
      /** Finds who speaks each line and gives each speaker a voice. */
      cast: "Auto-cast speakers",
      sentence: "Split by sentence",
      paragraph: "Split by paragraph",
      chapter: "Split by chapter",
    },
    longestLine: "Longest line",
    /** Unit after the number in "Longest line". */
    characters: "characters",
    nothing: "Nothing to add yet.",
    lines: { one: "{count} line", other: "{count} lines" } as Plural,
    /** After "→", the voice a speaker gets when none is set: the story's own. */
    storyDefault: "story default",
    /** Last in the list of speakers and their voices. */
    narration: "narration → story default",
    /** After the number of lines and a "·". */
    noSpeakers: "no speakers found, so every line reads in the story's default voice",
    linesStay: "Lines already in the script stay as they are.",
    add: { one: "Add {count} line", other: "Add {count} lines" } as Plural,
    addNone: "Add lines",
  },

  /** The History panel. */
  history: {
    /** Link to the log of the job behind an entry. */
    logs: "logs",
    reading: "Reading the history…",
    empty:
      "Nothing yet. Ask the assistant for something, or generate from the Prompt panel — everything that happens in this studio is recorded here, in order, and stays after a reload.",
  },

  /** Panels placed freely, and panels in windows of their own. {panel} is a panel's name. */
  frame: {
    /** Read by screen readers as what the header is. */
    movable: "movable panel header",
    keys: "{panel}. Arrow keys move it, Shift and arrow keys resize it.",
    release: "Release to open in a new window",
    putBack: "Put {panel} back in the studio",
    putBackTip: "Put back in the studio",
  },

  /**
   * One line per edit the assistant plans or made. {clip} is filled by `clip`
   * or `clipUnnamed`, {track} by `track` or `trackNamed`, and {time} is
   * seconds, e.g. 1.50s.
   */
  actions: {
    commandFailed: "The studio assistant returned HTTP {status}.",
    clip: "“{label}” on track {track}",
    clipUnnamed: "clip on track {track}",
    track: "track {track}",
    trackNamed: "track {track} ({name})",
    renameTrack: "Rename {track} to “{name}”",
    /** Between the items of a list. */
    comma: ", ",
    /** {changes} is a list made from `changes`, e.g. "mute, set gain to 3 dB". */
    setTrack: "{changes} {track}",
    /** The same list, with its first letter made a capital. */
    setClip: "{changes} — {clip}",
    changes: {
      mute: "mute",
      unmute: "unmute",
      /** Play only this track. */
      solo: "solo",
      unsolo: "unsolo",
      gain: "set gain to {gain} dB",
      fadeIn: "fade in over {time}",
      fadeOut: "fade out over {time}",
      play: "play {time} of it",
      start: "start {time} in",
      /** When none of the others apply. */
      other: "change",
    },
    move: "Move {clip}",
    moveTo: "Move {clip} to {time}",
    moveOnto: "Move {clip} onto track {track}",
    moveToOnto: "Move {clip} to {time} onto track {track}",
    rewrite: "Rewrite {clip} as “{text}”",
    delete: "Delete {clip}",
    addClip: "Add “{text}” to track {track} at {time}",
    /** Script lines written. {cast} is a list of names, {pauses} is `pauses`. */
    write: { one: "Write {count} line", other: "Write {count} lines" } as Plural,
    writeFor: { one: "Write {count} line for {cast}", other: "Write {count} lines for {cast}" } as Plural,
    writeAnd: { one: "Write {count} line and {pauses}", other: "Write {count} lines and {pauses}" } as Plural,
    writeForAnd: {
      one: "Write {count} line for {cast} and {pauses}",
      other: "Write {count} lines for {cast} and {pauses}",
    } as Plural,
    pauses: { one: "{count} pause", other: "{count} pauses" } as Plural,
    readAloud: { one: "Read {count} line aloud", other: "Read {count} lines aloud" } as Plural,
    /** {device} is one of `devices`. */
    addDevice: "Add {device} to {track}",
    removeDevice: "Remove {device} from {track}",
    /** {knobs} is a list of `knobs` and their values, e.g. "threshold -20, ratio 4". */
    setDevice: "Set {device} on {track}: {knobs}",
    generate: "Generate “{prompt}” onto track {track} at {time}",
    /** {panel} is one of `panels`. */
    showPanel: "Show the {panel} panel",
    hidePanel: "Hide the {panel} panel",
    record: "Start recording onto a new track",
    /** Audio effects. */
    devices: {
      compressor: "compressor",
      eq: "eq",
      reverb: "reverb",
      delay: "delay",
      distortion: "distortion",
      gate: "gate",
      limiter: "limiter",
      autotune: "autotune",
    },
    /** The effects' controls, by their names in the code. */
    knobs: {
      threshold: "threshold",
      ratio: "ratio",
      attack: "attack",
      release: "release",
      low: "low",
      mid: "mid",
      high: "high",
      /** Where low meets mid. */
      lowFrequency: "lowFrequency",
      /** Where mid meets high. */
      highFrequency: "highFrequency",
      decay: "decay",
      preDelay: "preDelay",
      /** How much of the effect is mixed in. */
      wet: "wet",
      delayTime: "delayTime",
      feedback: "feedback",
      distortion: "distortion",
      smoothing: "smoothing",
      /** The musical key. */
      tuneKey: "tuneKey",
      /** The musical scale. */
      scale: "scale",
      retune: "retune",
      amount: "amount",
    },
    /** The studio's panels, inside a sentence. */
    panels: {
      chat: "chat",
      script: "script",
      insert: "Prompt",
      video: "video",
      library: "library",
      history: "history",
      sample: "sample",
      devices: "devices",
      midi: "midi",
      roll: "roll",
      logs: "logs",
      timeline: "timeline",
    },
  },
});

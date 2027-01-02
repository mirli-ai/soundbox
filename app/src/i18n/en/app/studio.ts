import type { Plural } from "../../format";
import { area } from "../../messages";

/** The studio: the Script Builder and the Music Builder, and the list of pieces made in them. */
export const studioText = area("studio", {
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

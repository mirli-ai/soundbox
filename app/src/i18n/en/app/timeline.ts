import type { Plural } from "../../format";
import { area } from "../../messages";

/**
 * The studio's timeline, which the audiobook editor shows too: its toolbar,
 * clips and tracks, the story's video and markers, and the device rack (the
 * effects each track plays through).
 *
 * A "clip" is one piece of audio or one line of script on the timeline. A
 * "track" is one horizontal lane of clips. A "take" is one recording or
 * reading. The "playhead" is the line that marks the current time.
 */
export const timelineText = area("timeline", {
  toolbar: {
    play: "Play",
    stop: "Stop",
    record: "Record onto a new track at the playhead",
    /** {time} is how long it has been recording, e.g. "0:12". */
    stopRecording: "Stop recording ({time})",
    savingTake: "Saving the take…",
    importing: "Importing…",
    /** Shown on the Split button. Generated: made by a model, so it has audio. */
    split: "Split the selected clip at the playhead",
    splitUnavailable: "Select a generated clip to split it",
    splitArmed: "Click a generated clip where you want it cut. Press Escape to cancel.",
    addMarker: "Add a marker at the playhead (Shift+M)",
    duplicate: "Duplicate the selected clip",
    mute: "Mute the selected clip",
    unmute: "Unmute the selected clip",
    delete: "Delete the selected clip",
    stopLooping: "Stop looping",
    loopRegion: "Loop the marked region",
    loopClip: "Loop the selected clip. Shift-drag the ruler for any other span.",
    loopUnavailable: "Select a clip to loop it, or shift-drag the ruler to mark a span",
    /** {edit} is one of the names under `edits`, e.g. "Undo move". */
    undo: "Undo {edit}",
    undoLast: "Undo the last edit",
    nothingToUndo: "Nothing to undo",
    redo: "Redo",
    nothingToRedo: "Nothing to redo",
    /** Label before the two zoom buttons. */
    zoom: "Zoom",
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    /** For screen readers: the ruler that counts bars of music. */
    barRuler: "Bar ruler",
    timeRuler: "Time ruler",
  },

  /** Toasts. */
  importFailed: "{file} could not be imported",
  couldNotLoad: "Couldn't load {name} — playing without it",
  couldNotLoadUnnamed: "Couldn't load a clip — playing without it",
  couldNotLoadMany: {
    one: "Couldn't load {count} clip — playing without it",
    other: "Couldn't load {count} clips — playing without them",
  } as Plural,
  notAudio: "That file couldn't be decoded as audio. Try a WAV, MP3 or M4A.",

  clip: {
    /** For screen readers: who reads the clip, then its words. */
    named: "{speaker}: {text}",
    /** In place of {speaker} when nobody is cast: a line of script. */
    line: "Line",
    /** In place of {text} when the line has no words. */
    noText: "empty",
    emptyLine: "Empty line",
    actions: "Clip actions",
    fadeIn: "Fade in",
    fadeOut: "Fade out",
    trimStart: "Trim the start",
    trimEnd: "Trim the end",
    /** {prompt} is what was asked for. */
    generating: "Generating: {prompt}",
    generatingSound: "Generating: sound",
  },

  /** The menu on a clip. */
  clipMenu: {
    /** Read the line aloud again, for a new take. */
    regenerate: "Regenerate",
    read: "Read this line",
    /** The notes of a clip played from MIDI. */
    editNotes: "Edit notes",
    split: "Split at playhead",
    /** Stems: the vocals, drums, bass and the rest as separate sounds. */
    stems: "Split into stems…",
    duplicate: "Duplicate",
    /** Make the music longer. Track here means a piece of music. */
    extend: "Extend this track",
    /** Render the same music again in another style. */
    cover: "Cover in a new style",
    /** Generate part of the clip again. {from} and {to} are times. */
    repaintSpan: "Repaint {from}–{to}",
    repaint: "Repaint this clip",
    mute: "Mute",
    unmute: "Unmute",
    delete: "Delete",
  },

  /** The menu on an empty part of a track. */
  laneMenu: {
    /** Where it was opened: "0:12 · track 3". */
    place: "{time} · track {track}",
    voiceLine: "Create voice line",
    record: "New recording",
    recording: "Recording…",
    prompt: "New prompt",
    insert: "Insert sample",
    import: "Import from computer…",
    splitAll: "Split all at playhead",
    /** {n} is how many clips it would split. */
    splitAllCount: "Split all at playhead ({n})",
    paste: "Paste here",
    addTrack: "Add track",
    /** The small form for writing a line. */
    linePlaceholder: "What does this line say?",
    addLine: "Add line here",
  },

  track: {
    /** A track nobody has named. */
    unnamed: "Track {n}",
    /** In place of the name when a track has no clips. */
    empty: "empty",
    rename: "Rename this track",
    mute: "Mute track {n}",
    unmute: "Unmute track {n}",
    /** Solo: hear only this track. */
    solo: "Solo track {n}",
    unsolo: "Unsolo track {n}",
    volume: "Volume for track {n}",
    actions: "Track {n} actions",
    remove: "Remove track {n}",
    add: "Add track",
    /** Toast. {name} is the track's name, or "Track 3". */
    removed: {
      one: "Removed {name} and its {count} clip",
      other: "Removed {name} and its {count} clips",
    } as Plural,
    audioStays: "The audio stays in your library.",
    undoOthersFirst: "Undo the edits after it first (Ctrl+Z).",
  },

  /** The markers' row above the tracks: named points in time. */
  markers: {
    title: "Markers",
    add: "Add a marker at the playhead",
    name: "Marker name",
    /** {name} is the marker's name. */
    deleteNamed: "Delete {name}",
    delete: "Delete",
    addFailed: "Could not add the marker",
    addManyFailed: "Could not add the markers",
    deleteFailed: "Could not delete the marker",
    deleteManyFailed: "Could not delete the markers",
    changeFailed: "Could not change the marker",
  },

  /** Lowering a track's volume by itself whenever someone speaks (ducking). */
  duck: {
    title: "Lower under speech",
    lowerTrack: "Lower track {n} under speech",
    /** How many decibels quieter it gets. */
    lowerBy: "Lower by",
    /** Stay low through short pauses in the speech, for this long. */
    hold: "Hold through pauses",
    /** Speech quieter than this doesn't count. */
    ignoreBelow: "Ignore sound below",
    decibels: "{n} dB",
    seconds: "{n} s",
    /** Over checkboxes: the tracks that count as speech. */
    speechTracks: "Speech tracks",
    noOthers: "No other tracks",
  },

  /** Finding the cuts in the video: where one shot changes to the next. */
  cuts: {
    title: "Cuts",
    find: "Find cuts",
    readFailed: "Could not read the video",
    reading: "Reading frames",
    sensitivity: "Sensitivity",
    none: "No new cuts",
    /** More cuts chosen than the story can hold markers for. */
    tooMany: "{cuts} cuts, room for {room} markers",
    add: { one: "Add {count} marker", other: "Add {count} markers" } as Plural,
    cutAt: "Cut at {time}",
  },

  /** Finding a tempo for the music whose beats land on the video's markers. */
  tempo: {
    title: "Tempos",
    find: "Find a tempo",
    findLong: "Find a tempo that lands on the markers",
    startsAt: "Music starts at",
    searchMarkers: "Search markers",
    beginning: "The beginning",
    /** Before the choice of `anyBeat` or `bars`. */
    landOn: "Land on",
    anyBeat: "Any beat",
    /** The first beat of a bar, four beats to a bar. */
    bars: "Bars of 4",
    bpm: "BPM",
    bpmValue: "{bpm} BPM",
    range: "Tempo range",
    none: "No markers after the start",
    frames: { one: "{count} frame", other: "{count} frames" } as Plural,
    /** How far the beats miss the markers: on average, and the worst one. Each is like "2 frames". */
    off: "{mean} off, {worst} at most",
    each: "Each marker",
    /** A beat lands exactly on the marker. */
    onIt: "on it",
    early: "{miss} early",
    late: "{miss} late",
    use: "Use {bpm} BPM in the prompt",
  },

  /** The story's video: its panel, and adding or removing it. */
  video: {
    none: "No video",
    formats: "MP4, MOV, WebM or MKV, up to 15 minutes",
    choose: "Choose a video",
    replace: "Replace",
    replaceVideo: "Replace the video",
    remove: "Remove",
    removeVideo: "Remove the video",
    /** Before a progress bar, while the file uploads. */
    adding: "Adding video",
    /** While the video's own sound is taken out of the file. */
    readingSound: "Reading sound",
    playOrStop: "Play or stop",
    cannotPlay: "This browser can't play this video",
    cannotPlayFile: "This browser can't play that video. Try an H.264 MP4.",
    tooBig: "Videos can be up to 2 GB.",
    addFailed: "Could not add the video",
    removeFailed: "Could not remove the video",
    restoreFailed: "Could not put the video back",
    soundFailed: "Could not read the video's sound",
    cannotReadSound: "This browser can't read the video's sound.",
  },

  videoExport: {
    startFailed: "Could not start the export",
    exported: "Video exported",
    /** Each track as its own file, in one zip. */
    stemsExported: "Stems exported",
    failed: "Could not export the video",
    /** Over a progress bar. */
    encoding: "Encoding video",
    /** The mix: the story's tracks as one sound. */
    mixFailed: "The mix could not be read.",
    cannotRead: "This browser can't read the video.",
    cannotWrite: "This browser can't write video.",
    cannotExport: "This video's picture can't be exported here.",
  },

  /** Names of edits, as they follow "Undo" in a tooltip. */
  edits: {
    move: "move",
    delete: "delete",
    split: "split",
    duplicate: "duplicate",
    renameTrack: "rename track",
    muteTrack: "mute track",
    unmuteTrack: "unmute track",
    soloTrack: "solo track",
    unsoloTrack: "unsolo track",
    trackVolume: "track volume",
    removeTrack: "remove track",
    addVideo: "add the video",
    replaceVideo: "replace the video",
    removeVideo: "remove the video",
    addMarker: "add marker",
    moveMarker: "move marker",
    renameMarker: "rename marker",
    deleteMarker: "delete marker",
    markCuts: "mark the cuts",
    /** Lower the track whenever someone speaks, or stop doing that. */
    duckTrack: "lower under speech",
    unduckTrack: "stop lowering under speech",
    /** Count the track as speech, or not. */
    speechTrack: "speech track",
  },
  /** The same, for an edit to several clips at once. */
  editsMany: {
    move: { one: "move {count} clip", other: "move {count} clips" } as Plural,
    delete: { one: "delete {count} clip", other: "delete {count} clips" } as Plural,
    split: { one: "split {count} clip", other: "split {count} clips" } as Plural,
    duplicate: { one: "duplicate {count} clip", other: "duplicate {count} clips" } as Plural,
    /** Any other edit. {edit} is its name, e.g. "add". */
    any: { one: "{edit} {count} clip", other: "{edit} {count} clips" } as Plural,
  },

  /** The device rack: the audio effects on one track, in order (a "chain"). */
  rack: {
    title: "Devices",
    /** {track} is a track's name, or "Track 3". */
    devicesOn: "Devices on {track}",
    addTo: "Add a device to {track}",
    add: "Add device",
    nothingOn:
      "Nothing on {track} yet. Devices are heard while the timeline plays and are in the export too.",
    /** {device} is one of the names under `devices`. Bypass: leave it in the chain, but off. */
    enable: "Enable {device}",
    bypass: "Bypass {device}",
    earlier: "Move {device} earlier in the chain",
    later: "Move {device} later in the chain",
    remove: "Remove {device}",
    /** For screen readers: a device, then one of its controls, e.g. "Reverb Mix". */
    control: "{device} {control}",
    saveFailed: "Could not save the device rack",
  },

  /**
   * The devices: a name, one line on what it is for, and its controls. Use
   * the words music software uses in your language. The controls sit under
   * small dials, so keep them to about eight letters.
   */
  devices: {
    compressor: {
      name: "Compressor",
      blurb: "Evens out a take that swings between a whisper and a shout.",
      /** Short for threshold. */
      threshold: "Thresh",
      ratio: "Ratio",
      attack: "Attack",
      release: "Release",
    },
    eq: {
      name: "EQ",
      blurb: "Three bands: lift the body, cut the mud, open the top.",
      /** The low, middle and high frequencies. */
      low: "Low",
      mid: "Mid",
      high: "High",
      /** The frequency where the low band meets the middle one. */
      lowFrequency: "Lo × Mid",
      /** The frequency where the middle band meets the high one. */
      highFrequency: "Mid × Hi",
    },
    reverb: {
      name: "Reverb",
      blurb: "Puts the line in a room instead of against a dry wall.",
      decay: "Decay",
      /** Short for pre-delay. */
      preDelay: "Pre",
      /** How much of the effect is mixed in. */
      wet: "Mix",
    },
    delay: {
      name: "Delay",
      blurb: "Repeats, fed back on themselves. Depth for free, rhythm if you time it.",
      delayTime: "Time",
      feedback: "Feedback",
      wet: "Mix",
    },
    distortion: {
      name: "Distortion",
      blurb: "Grit, from a warm edge to a radio that has given up.",
      distortion: "Drive",
      wet: "Mix",
    },
    gate: {
      name: "Gate",
      blurb: "Shuts the track between phrases, so room tone stops piling up.",
      threshold: "Thresh",
      /** Short for smoothing. */
      smoothing: "Smooth",
    },
    limiter: {
      name: "Limiter",
      blurb: "A ceiling nothing gets over. Last in the chain, or it is decoration.",
      threshold: "Ceiling",
    },
    autotune: {
      name: "Autotune",
      blurb: "Pulls a sung take onto the nearest note. Fast retune is the famous sound.",
      /** The musical key: C, D, E… */
      tuneKey: "Key",
      /** The musical scale: one of `scales`. */
      scale: "Scale",
      /** How fast a note is pulled into tune. */
      retune: "Retune",
      amount: "Amount",
    },
  },
  /** Musical scales. */
  scales: {
    chromatic: "Chromatic",
    major: "Major",
    minor: "Minor",
  },
});

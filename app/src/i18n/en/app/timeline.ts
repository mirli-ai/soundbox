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
    failed: "Could not export the video",
    /** Over a progress bar. */
    encoding: "Encoding video",
    download: "Download",
    dismiss: "Dismiss",
    /** The mix: the story's tracks as one sound. */
    mixFailed: "The mix could not be read.",
    cannotRead: "This browser can't read the video.",
    cannotWrite: "This browser can't write video.",
    cannotExport: "This video's picture can't be exported here.",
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

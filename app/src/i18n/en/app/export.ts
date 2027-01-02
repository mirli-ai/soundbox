import type { Plural } from "../../format";
import { area } from "../../messages";

/** Getting audio out: the export window, mastering, stems and captions. */
export const exportText = area("export", {
  /** The window that exports sounds as files. */
  dialog: {
    /** Window title and button, a verb. */
    export: "Export",
    /** Window title once the files are written. */
    exported: "Exported",
    exportCount: { one: "Export {count} sound", other: "Export {count} sounds" } as Plural,
    /** {count} of the {total} sounds are ticked. */
    picked: { one: "{count} of {total} sounds", other: "{count} of {total} sounds" } as Plural,
    /** Screen reader name of the list of written files. */
    files: "Files",
    download: "Download",
    downloadZip: "Download ZIP",
    openFolder: "Open folder",
    openFolderFailed: "Could not open the folder",
    /** A preset is a saved set of export settings. */
    preset: "Preset",
    /** Headings in the preset list: the ones Mirli comes with, and the user's own. */
    presets: "Presets",
    yours: "Yours",
    /** After a preset's name when its settings were changed. */
    edited: "edited",
    saved: "Saved {name}",
    /** Choice: also write a file that plays the sounds at random in a game
     *  engine. The options are engine names, and none. */
    playbackFile: "Random playback file",
    noPlaybackFile: "None",
    /** After a Godot export with random volume, which goes up as well as down.
     *  Volume dB is the field's name in Godot. */
    godotVolume: "Volume dB on the player in Godot: -{amount}",
    /** After an Unreal export: what the Sound Cue doesn't have. Sound Cue and
     *  Modulator are Unreal's own names. */
    unrealVariation: "Random pitch and volume in Unreal: Modulator node",
    unrealOrder: "Order in the Sound Cue: random",
    format: "Format",
    sampleRate: "Sample rate",
    bitDepth: "Bit depth",
    bits: "{bits}-bit",
    /** Audio channels. */
    channels: "Channels",
    channelOptions: {
      source: "Original channels",
      mono: "Mono",
      stereo: "Stereo",
    },
    peakCeiling: "Peak ceiling (dBTP)",
    /** No peak ceiling. */
    off: "Off",
    /** How file names are written: as they are, or in snake_case and so on. */
    nameStyle: "Name style",
    asNamed: "As named",
    /** {name}, {index} and {id} are typed by the user as they are: do not translate them. */
    fileName: "File name: {name} {index} {id}",
    fileNamePattern: "File name pattern",
    /** {token} is what was typed, in braces. */
    unknownToken: "Unknown naming token {token}",
    /** {name}, {index} and {id} are typed by the user as they are: do not translate them. */
    tokenNeeded: "The file name needs {name}, {index} or {id}",
    badCharacters: 'A file name can\'t contain < > : " / \\ | ? or *',
    presetName: "Preset name",
    saveAsPreset: "Save as preset",
    updatePreset: "Update preset",
    deletePreset: "Delete preset",
    sounds: "Sounds",
    /** Buttons: tick every sound, or none. */
    all: "All",
    none: "None",
    soundsToExport: "Sounds to export",
  },

  /** Mastering: finishing a sound's tone and loudness. */
  master: {
    /** Window title and button. */
    master: "Master",
    /** The button while it runs. */
    mastering: "Mastering",
    failed: "Mastering failed",
    open: "Open master",
    /** The tone of the master: one of `characters`. */
    character: "Character",
    characters: {
      warm: "Warm",
      balanced: "Balanced",
      bright: "Bright",
    },
    loudness: "Loudness",
    /** What a story with a video is exported as. */
    format: "Format",
    video: "Video",
    /** The span of the video marked on the timeline's ruler. */
    region: "Marked region",
    audio: "Audio",
    /** Each track as its own file. */
    stems: "Stems",
    /** The kind of audio file: WAV, MP3 or OGG. */
    file: "File",
    /** Under a file format this computer can't write. */
    needsFfmpeg: "Needs ffmpeg",
    download: "Download",
    /** Opens the folder the exported file is in. */
    showFile: "Show file",
    /** Where the browser put a file: its downloads folder. */
    downloads: "Downloads folder",
    dismiss: "Dismiss",
    fileFailed: "In the library, but the file could not be written",
    folderFailed: "Could not open the folder",
    /** The video's own sound is still being read. */
    readingSound: "Reading sound",
    withoutOriginal: "Without the original sound",
    /** How loud the master is. */
    levels: {
      low: "Low",
      medium: "Medium",
      high: "High",
    },
    /** Title and button of the studio's export window. */
    export: "Export",
    /** Export without mastering. */
    off: "Off",
    // Measured readings of a master.
    integrated: "Integrated",
    truePeak: "True peak",
    loudnessRange: "Loudness range",
    // Switching between the master and the sound it came from.
    playFailed: "That audio could not be played.",
    loadFailed: "That audio could not be loaded.",
    playComparison: "Play comparison",
    pauseComparison: "Pause comparison",
    compareMatched: "Compare at matched loudness",
    matched: "Matched loudness",
    original: "Original",
    /** Noun: the mastered version, beside Original. */
    mastered: "Master",
    seek: "Seek comparison",
  },

  /** Stems: the separate parts (vocals, drums…) a track is split into. */
  stems: {
    title: "Split into stems",
    /** Button: start the split. */
    split: "Split",
    /** Names of the parts. Each is shown with a capital first letter. */
    names: {
      vocals: "vocals",
      drums: "drums",
      bass: "bass",
      rest: "rest",
      /** Everything that is not one of the named parts. */
      remaining: "other",
      guitar: "guitar",
      piano: "piano",
      center: "center",
      sides: "sides",
    },
    stereoAbout:
      "Separate the center and sides locally. Vocals, drums and bass may share the center. Both tracks are saved in your library.",
    /** Button: split into the middle and the sides of the stereo image. */
    centerAndSides: "Center & sides",
    researchOnly: "HTDemucs · Research only",
    permission: "I have permission to process this recording and use the resulting stems.",
    openInStudio: "Open in Studio",
    opensOn: "“{name}” opens on a new timeline.",
    /** Choice: open the sound unsplit. */
    whole: "Whole",
    wholeHint: "One track, as it is.",
    splitHint: "A lane per stem you keep.",
    needsModel: "Splitting needs a separator model. HTDemucs is a small download.",
    openModels: "Open Models",
    open: "Open",
    splitAndOpen: "Split and open",
    notPicked: "The stems you didn’t pick",
    scrap: "Scrap them",
    scrapHint: "Never written. Only what you picked comes back.",
    keepAsOne: "Keep as one",
    keepAsOneHint: "Summed into a “rest” track — the original minus what you took out.",
  },

  /** Volume, mute and solo for each stem. {name} is the stem's name. */
  mixer: {
    mute: "Mute {name}",
    unmute: "Unmute {name}",
    solo: "Solo {name}",
    unsolo: "Unsolo {name}",
    /** One letter on the button: Mute. */
    muteLetter: "M",
    /** One letter on the button: Solo. */
    soloLetter: "S",
    volume: "Volume for {name}",
    loadFailed: "Couldn't load the stems",
    play: "Play stems",
    pause: "Pause stems",
    download: "Download stems",
    saved: "Mix saved",
    /** Button in the "Mix saved" toast. */
    open: "Open",
    save: "Save this mix",
    /** Screen reader name of the list. */
    list: "Stems",
  },

  /** A story's spoken lines as a caption file. */
  captions: {
    title: "Captions",
    export: "Export captions",
    failed: "Could not export the captions",
    /** Checkbox: put who is speaking in the captions. */
    speakerNames: "Speaker names",
  },
});

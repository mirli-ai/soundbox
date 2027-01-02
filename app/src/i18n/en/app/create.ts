import type { Plural } from "../../format";
import { area } from "../../messages";

/** The forms that make a sound (the composer, the music form) and the stack of panels beside them. */
export const createText = area("create", {
  /** Tooltip on the time estimate. {count} is how many variations will be made. */
  estimateMeasured: {
    one: "Measured from this model's recent runs.",
    other: "Measured from this model's recent runs, times {count} variations.",
  } as Plural,

  /** The one-box composer: SFX, text to speech, and the phone layout. */
  composer: {
    /** A setting's name before its value, for screen readers and over the field: "Seed:". */
    pill: "{label}:",
    /** Category tabs in the model picker. SFX is sound effects. */
    categories: {
      sfx: "SFX",
      music: "Music",
      voice: "Voice",
      utility: "Utility",
    },
    noModelsIn: {
      sfx: "No sfx models available.",
      music: "No music models available.",
      voice: "No voice models available.",
      utility: "No utility models available.",
    },

    /** The main button: make a sound, or read a script aloud. */
    generate: "Generate",
    speak: "Speak",
    /** On the main button while its job waits. */
    queued: "Queued",
    /** {stage} is what the running job is doing, e.g. "Loading model". */
    generateAgain: "{stage}. Generate again to queue another.",
    speakAgain: "{stage}. Speak again to queue another.",
    /** {reason} is a whole sentence. */
    generateUnavailable: "Generate is unavailable: {reason}",
    speakUnavailable: "Speak is unavailable: {reason}",
    cancelJob: "Cancel the running job",
    progress: "Job progress",
    estimate: "Estimated time to generate.",
    generateHint: "Press Control or Command plus Enter to generate.",
    speakHint: "Type the words to be spoken. Press Control or Command plus Enter to read them aloud.",

    /** The text box: a script to read, or a prompt. */
    script: "Script",
    prompt: "Prompt",
    scriptPlaceholder: "What should this voice say?",
    /** The synth matches these English words, so keep the three names in English. */
    synthPlaceholder: "Try a bright chime, deep boom or laser zap",
    promptPlaceholder: "heavy wooden door slam, dry room, close mic",
    musicPlaceholder: "90 BPM boom bap, dusty Rhodes chords, vinyl crackle",
    synthSwitch: "Matches your prompt to one of nine effects. <switch>Switch to Stable Audio for other sounds</switch>",
    synthOnly: "Matches your prompt to one of nine effects. Other sounds need a WebGPU browser or Mirli Desktop.",

    voice: "Voice",
    voiceNamed: "Voice: {name}. Change voice.",
    voiceDefault: "Voice: the model's default. Change voice.",
    defaultVoice: "Default voice",
    /** In the voice list: no voice picked, the model uses its own. */
    modelDefault: "Model default",
    /** Under a voice that is not tied to one model. */
    anyModel: "Any model",
    voicePicksModel: "Choosing a voice also selects its model.",
    voiceNeeded: "This model has no default voice — clone one from a reference clip in the Voice Lab first.",
    noVoices: "No saved voices yet — it will read in the model's own default voice.",
    voiceCarriesModel: "A voice carries its model with it. Make more in the Voice Lab.",

    model: "Model",
    modelNamed: "Model: {name}. Change model.",
    loading: "Loading…",
    noModel: "No model",
    noModels: "No models reported by the backend.",
    /** The longest clip a model makes. */
    maxSeconds: "max {seconds}s",
    maxOnModel: "max {seconds}s on this model",

    rewrite: "Rewrite this prompt",
    showVariations: "Show prompt rewrites",
    /** Rewritten versions of the prompt. */
    promptVariations: "Rewrites",
    noVariations: "No rewrites yet.",
    restorePrompt: "Restore the previous prompt",

    project: "Project",
    noProject: "No project",
    projectNamed: "Project: {name}. Change project.",
    projectNone: "Project: none. Add one.",
    projectHint: "Everything generated in this thread files into the project automatically.",

    duration: "Duration",
    durationNamed: "Duration: {seconds} seconds. Change duration.",
    durationSeconds: "Duration in seconds",

    /** How many sounds one click makes. */
    variations: "Variations",
    variationsNamed: "Variations: {number}. Change how many are generated.",
    variationsHint: "Same prompt, different seeds — and the wait multiplies with it.",

    loop: "Loop",
    seamlessLoop: "Seamless loop",
    noLoop: "No loop",

    seed: "Seed",
    /** The seed's value when it is not fixed. */
    random: "Random",
    seedLocked: "Seed locked to {seed}. Change seed.",
    seedRandom: "Seed: random each run. Change seed.",
    seedPlaceholder: "random each run",
    randomiseSeed: "Randomise seed",
    unlockSeed: "Unlock seed",
    lockSeed: "Lock seed to reuse it",
    seedLockedHint: "Seed is locked — reused every run",
    seedUnlockedHint: "Lock to reuse",

    steps: "Steps",
    stepsValue: "{steps} steps",
    stepsNamed: "Sampling steps: {steps}. Change steps.",
    samplingSteps: "Sampling steps",
    stepsHint: "More steps, more detail, longer wait. Blank uses this model’s default ({steps}).",

    cfg: "Guidance",
    cfgNamed: "Guidance: {cfg}. Change it.",
    cfgHint: "How tightly the model follows the prompt (CFG scale). Too high and it gets brittle.",
    cfgLimit:
      "{model} is a distilled model tuned for guidance {cfg}. Above {max} the output degrades into noise, so Mirli won’t render past it.",

    negativePrompt: "Negative prompt",
    /** The negative prompt's value when it has text in it: things are being avoided. */
    avoiding: "Avoiding",
    /** The value of an empty setting: no negative prompt, no tags. */
    none: "None",
    negativeNamed: "Negative prompt: {prompt}. Edit it.",
    negativeNone: "Negative prompt: none. Add one.",
    negativePlaceholder: "music, voice, reverb",
    negativeHint: "What to steer away from.",

    lyrics: "Lyrics",
    /** The lyrics setting's value: sung, or no singing. */
    vocal: "Vocal",
    instrumental: "Instrumental",
    lyricsNamed: "Lyrics: {lyrics}. Edit them.",
    lyricsNone: "Lyrics: none — generates instrumental. Add lyrics to sing.",
    writeSheet: "Write a full lyric sheet",
    writeLyrics: "Write lyrics",
    writeLyricsHint: "Expands the theme above into a full lyric sheet with structure tags",
    /** Keep [verse]: the model reads the tag. */
    lyricsPlaceholder: "[verse]\nWords the vocal should sing...",
    trackNameOptional: "Track name (optional)",
    trackName: "Track name",
    trackNamePlaceholder: "Song title",
    lyricsHint: "Leave blank for instrumental. With lyrics, {model} sings them over the generated music.",

    tags: "Tags",
    tagsNamed: "Tags: {tags}. Edit tags.",
    tagsNone: "Tags: none. Add tags.",
    /** The tag box splits on "," and on the full-width "，". */
    tagsLabel: "Tags, comma separated",
    tagsPlaceholder: "impact, wood, ui",
    tagsHint: "Comma separated. Applied to everything this run produces, and searchable in the Library.",
  },

  /** The music form: the Create panel's Music tab and the studio's Prompt panel. */
  music: {
    model: "Model",
    loading: "Loading…",
    noModel: "No model",

    /** Changing a track that exists. Repaint makes one part of it again. */
    editing: {
      extend: "Extending",
      cover: "Covering",
      repaint: "Repainting",
    },
    /** The same edits on the main button. */
    edit: {
      extend: "Extend",
      cover: "Cover",
      repaint: "Repaint",
    },
    cannotEdit: {
      extend: "{model} can't extend an existing track.",
      cover: "{model} can't cover an existing track.",
      repaint: "{model} can't repaint an existing track.",
    },
    pickModel: "Pick a model first.",
    switchTo: "Switch to {model}",
    /** After a length: "0:30 · same length as the original". */
    sameLength: "same length as the original",
    stopEditing: "Stop editing this track",
    coverStrength: "Stay close to the original",

    lyrics: "Lyrics",
    lyricsDisabled: "Lyrics disabled",
    instrumental: "Instrumental",
    cannotSing: "{model} has no vocal path — it cannot sing words.",
    cannotSingUnknown: "This model cannot sing words.",
    /** Keep [verse]: the model reads the tag. */
    lyricsPlaceholder: "[verse]\nWords to sing, one line at a time",
    writeLyrics: "Write lyrics",
    lyricsHint:
      "Sung verbatim. A short render only has room for a few lines — two or four, tagged [verse] or [chorus], is what fits.",

    /** The prompt box: what the music should sound like. */
    styles: "Styles",
    rewrite: "Rewrite this into a prompt the model responds to",
    enhance: "Enhance the prompt",
    stylesPlaceholder:
      "Name instruments, tempo and production — 90 BPM boom bap, dusty Rhodes chords, upright bass, vinyl crackle",
    characters: "{used} / {max} characters",
    dealStyles: "Deal five different styles",
    /** Labels of the style buttons. Clicking one adds the English to the prompt. */
    styleNames: {
      "Brass Section": "Brass Section",
      "Atmospheric": "Atmospheric",
      "80s Pop": "80s Pop",
      "R&B": "R&B",
      "Keys": "Keys",
      "Analog Synth": "Analog Synth",
      "Fingerpicked Acoustic": "Fingerpicked Acoustic",
      "Lo-fi Tape Hiss": "Lo-fi Tape Hiss",
      "Gated Reverb Drums": "Gated Reverb Drums",
      "Upright Bass": "Upright Bass",
      "String Ensemble": "String Ensemble",
      "Trap Hi-Hats": "Trap Hi-Hats",
      "Dub Delay": "Dub Delay",
      "Hammond Organ": "Hammond Organ",
      "Boom Bap Break": "Boom Bap Break",
      "Ambient Pads": "Ambient Pads",
      "Muted Funk Guitar": "Muted Funk Guitar",
      "Taiko Drums": "Taiko Drums",
      "Detuned Saw Lead": "Detuned Saw Lead",
      "Bossa Nova Guitar": "Bossa Nova Guitar",
      "Choir Swell": "Choir Swell",
      "Four-on-the-floor": "Four-on-the-floor",
      "Slide Guitar": "Slide Guitar",
      "Rhodes Piano": "Rhodes Piano",
      "Sub Bass": "Sub Bass",
      "Marimba": "Marimba",
      "Distorted Power Chords": "Distorted Power Chords",
      "Shuffled Breakbeat": "Shuffled Breakbeat",
      "Pizzicato Strings": "Pizzicato Strings",
      "Vinyl Crackle": "Vinyl Crackle",
    },

    tempo: "Tempo",
    addTempo: "Add tempo to the styles",
    frequency: "Frequency",
    frequencyPlaceholder: "80Hz sub-bass",
    addFrequency: "Add frequency to the styles",
    /** The musical key. */
    key: "Key",
    addKey: "Add key to the styles",
    keys: {
      "C major": "C major",
      "A minor": "A minor",
      "G major": "G major",
      "E minor": "E minor",
      "D major": "D major",
      "B minor": "B minor",
      "F major": "F major",
      "D minor": "D minor",
      "Bb major": "Bb major",
      "G minor": "G minor",
      "Eb major": "Eb major",
      "C minor": "C minor",
    },

    songName: "Song name",
    songNamePlaceholder: "Song name (optional)",
    length: "Length",
    /** Label of the length slider when a track is being made longer. */
    extendTo: "Extend to",
    fitRegion: "Fit to marked region",
    /** Under it, when the region is longer than the model can fill: "Longest: 3:00". */
    fitLongest: "Longest: {length}",
    /** The same, when it is too short: "Shortest: 0.5s". */
    fitShortest: "Shortest: {seconds}s",

    /** Tracks here are stems: vocals, drums, bass and so on. */
    split: "Split into tracks",
    splitHint:
      "Runs the track through the separator before it comes back. You get the stems you pick, not the mix. The mix stays in your library.",

    hideSettings: "Hide settings",
    moreSettings: "More settings",
    steps: "Steps",
    /** How closely the model follows the prompt (CFG). */
    guidance: "Guidance",
    seed: "Seed",
    random: "Random",
    unlockSeed: "Unlock the seed",
    lockSeed: "Lock the seed",
    tags: "Tags",
    /** The tag box splits on "," and on the full-width "，". */
    tagsPlaceholder: "Comma separated",
    project: "Project",
    noProject: "No project",

    /** Before the number of variations to make. */
    quantity: "Quantity:",
    fewer: "One fewer variation",
    more: "One more variation",
    /** The main button. */
    create: "Create",
    /** The main button while a track is being made: adds one more to the queue. */
    queueAnother: "Queue another",
    cancel: "Cancel this render",
    estimate: "About {seconds}s on this machine",
  },

  /** A column of panels that open, close and resize. {panel} is a panel's name. */
  stack: {
    resize: "Resize {above} and {below}",
    collapse: "Collapse {panel}",
    expand: "Expand {panel}",
    popOut: "Open {panel} in a new window",
    popOutTitle: "Open in a new window",
    close: "Close {panel}",
    /** The row of tabs on a phone, one per open panel. */
    panels: "Panels",
  },

  /** The studio timeline's +: sounds from the library, and what isn't there. */
  clips: {
    add: "Add a clip at the playhead",
    sounds: "Sounds",
    search: "Search your library",
    /** Over a list too long to show whole: "60 of 412". */
    shown: "{shown} of {total}",
    loading: "Loading…",
    loadFailed: "Could not load your library",
    none: "No sounds yet",
    import: "Import",
    generate: "Generate",
    /** A line for a voice to read. */
    voiceLine: "Voice line",
    /** Buttons on a timeline with nothing on it. */
    addSound: "Add a sound",
    addVideo: "Add a video",
    /** When a second video is dropped. */
    videoBusy: "Another video is still being added",
    /** The menu of timeline tools there is no room for. */
    more: "More tools",
    /** The Timeline header. */
    count: { one: "{count} clip", other: "{count} clips" } as Plural,
  },
});

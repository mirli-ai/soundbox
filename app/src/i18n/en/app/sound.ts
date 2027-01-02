import type { Plural } from "../../format";
import { area } from "../../messages";

/** One sound: its page, its panel, the waveform editor, repair, and a played-in take. */
export const soundText = area("sound", {
  /** What you can do with a sound, in its row's menu and on its page. */
  actions: {
    soundName: "Sound name",
    /** Button in a toast: opens the thing just made. */
    open: "Open",
    details: "Details",
    /** Menu item: opens the sounds in the library that sound most like this one. */
    findSimilar: "Find similar",
    openInStudio: "Open in Studio",
    splitIntoStemsChoose: "Split into stems…",
    /** Menu item, a verb: master this sound (finish its loudness and tone). */
    master: "Master…",
    /** Menu item: take noise, hum and echo out of a recording of speech. */
    clean: "Clean up speech…",
    makeVoice: "Make a voice from this",
    reusePrompt: "Reuse prompt",
    addToProject: "Add to a project",
    noProject: "No project",
    addFavourite: "Add to favourites",
    removeFavourite: "Remove from favourites",
    drawCover: "Draw cover",
    redrawCover: "Redraw cover",
    download: "Download",
    downloadFailed: "Download failed",
    downloadedAsWav: "Downloaded as WAV — mp3 needs ffmpeg on the server",
    downloadedAsWavHint: "Install ffmpeg and it'll transcode automatically next time.",
    splitDone: { one: "Split into {count} stem", other: "Split into {count} stems" } as Plural,
    stemsReady: "Stems ready",
    splitFailed: "Stem separation failed",
    studioFailed: "Could not open this in the studio",
    /** Stands for the program that made a sound, when it gave no name. */
    agent: "agent",
  },

  /** The window that cleans up a recording of speech. */
  clean: {
    title: "Clean up speech",
    noise: "Background noise",
    /** Beside "Background noise" until its model is here. `{size}` is "11 MB". */
    noiseDownload: "Downloads {size} once",
    /** Beside "Background noise" when it is off, by what audio.cpp lacks. */
    noiseNeeds: {
      missing: "Needs audio.cpp",
      outdated: "Needs audio.cpp 0.8.0",
    },
    hum: "Mains hum",
    echo: "Room echo",
    /** Button that starts it. */
    start: "Clean up",
    done: "Recording cleaned up",
    failed: "Could not clean up the recording",
  },

  /** The sound's own page. */
  page: {
    /** Small label above the sound's name: what kind of sound it is. */
    kinds: {
      speech: "Speech",
      song: "Song",
      music: "Music",
      soundEffect: "Sound effect",
      sound: "Sound",
    },
    /** As above, for a sound made from another. `parent` is replaced by the other sound's name. */
    stemOf: "Stem of <parent>original</parent>",
    versionOf: "Version of <parent>original</parent>",
    copyPrompt: "Copy prompt",
    /** Tooltip after copying. */
    copied: "Copied",
    showLess: "Show less",
    showFullPrompt: "Show full prompt",
    lyrics: "Lyrics",
    copyLyrics: "Copy lyrics",
    /** How a version was made from its original. */
    edits: {
      extend: "extend",
      cover: "cover",
      repaint: "repaint",
    },
    /** Tooltips on the star: it is a favourite, or click to make it one. */
    favourited: "Favourited",
    favourite: "Favourite",
    downloadSound: "Download {name}",
    splitAgain: "Split again",
    splitIntoStems: "Split into stems",
    moreOptions: "More options for {name}",
    moveToProject: "Move to another project",
    /** Screen reader name of the waveform section. */
    timeline: "Timeline",
    /** {character} is Warm, Balanced or Bright; {loudness} is Low, Medium or High. */
    masterTitle: "{character} master · {loudness}",
    stems: "Stems",
    openStemsInStudio: "Open stems in Studio",
    splitting: "Splitting into stems",
    splittingThenOpening: "Splitting into stems, then opening the Studio",
    versions: "Versions",
    versionsAbout: "Edits made from this sound. The original is never overwritten.",
    /** {count} is how many are not shown, {shown} how many are. */
    hiddenVersions: {
      one: "Showing the newest {shown}. {count} older one is in the Library.",
      other: "Showing the newest {shown}. {count} older ones are in the Library.",
    } as Plural,
    splitAbout:
      "Each stem you keep becomes its own sound under “{name}”. Open them in the studio now, or later from this page.",
    /** Button: start the split. */
    split: "Split",
    splitAndOpen: "Split and open in Studio",
  },

  /** The facts about a sound, as label and value, on its page and in its panel. */
  facts: {
    recipeCopied: "Recipe copied",
    /** A recipe is the prompt and settings that made the sound. */
    copyRecipe: "Copy recipe",
    /** Heading over the model and its settings. */
    madeWith: "Made with",
    model: "Model",
    seed: "Seed",
    /** How many steps the model took. */
    steps: "Steps",
    cfgScale: "Guidance",
    cfg: "Guidance",
    prompt: "Prompt",
    negativePrompt: "Negative prompt",
    /** Short for negative prompt: what to keep out of the sound. */
    negative: "Negative",
    madeFrom: "Made from",
    /** Heading. */
    audio: "Audio",
    length: "Length",
    duration: "Duration",
    loop: "Loop",
    format: "Format",
    sampleRate: "Sample rate",
    /** {rate} is a sample rate, e.g. "44.1 kHz". */
    stereo: "{rate} stereo",
    mono: "{rate} mono",
    fileSize: "File size",
    file: "File",
    /** Heading over when it was made, by whom, and its project. */
    filed: "Filed",
    created: "Created",
    madeBy: "Made by",
    anAgent: "an agent",
    theApi: "the API",
    youInTheApp: "you, in the app",
    project: "Project",
    /** The sound is in no project. */
    noProject: "None",
    licence: "Licence",
    source: "Source",
    /** Where the request for the sound came from. */
    sources: {
      app: "app",
      api: "api",
    },
  },

  /** A sound's settings on one line, and as the text "Copy recipe" copies. */
  recipe: {
    /** One line of the copied text. */
    line: "{label}: {value}",
    edit: "Edit",
    by: "By",
    /** Value of "Lyrics" in the copied text: the sound has sung words. */
    sung: "sung",
    extended: "extended",
    covered: "covered",
    repainted: "repainted",
    // Parts of a line such as "Stable Audio · 5.0s · seed 1000 · 8 steps · guidance 3".
    seedValue: "seed {value}",
    stepsValue: "{value} steps",
    guidanceValue: "guidance {value}",
    withLyrics: "with lyrics",
    byValue: "by {value}",
    /** Heading over the lyrics in the copied text. */
    lyricsHeading: "Lyrics:",
  },

  /** The panel beside the page or the studio's timeline. */
  panel: {
    title: "Sound details",
    titleFor: "Details for {name}",
    gone: "This sound is gone. It may have been deleted.",
    close: "Close details",
    /** {seed} is the number the sound was generated from. */
    number: "No. {seed}",
    nothingSelected:
      "Select a clip on the timeline to see the sample behind it — its waveform, its stems, and the prompt that made it.",
    generationDetails: "Generation details",
    /** Link to the sound's own page. */
    fullPage: "Full page",
  },

  /** Screen reader name of a strip you click to move through a sound. */
  seek: "Seek",

  /** The waveform editor. */
  editor: {
    label: "{name} editor. Space plays, the arrow keys seek, Escape clears the selection.",
    unavailable: "Audio unavailable",
    backToStart: "Back to the start",
    backToSelection: "Back to the selection's start",
    pause: "Pause",
    play: "Play",
    playSelection: "Play selection",
    loop: "Loop",
    loopOn: "Loop is on",
    loopSelection: "Loop the selection",
    loopClip: "Loop the clip",
    clearSelection: "Clear selection",
    dragToSelect: "Drag across the waveform to select",
    /** {mod} is the Ctrl or ⌘ key. */
    selectAll: "{mod}+A selects all",
    /** Heading over the tools that act on the selection. */
    selection: "Selection",
    selectFirst: "select a range first",
    /** Heading over the tools that act on all of it. */
    wholeClip: "Whole clip",
    // Tool buttons, all verbs unless noted.
    trim: "Trim",
    setLoop: "Set loop",
    clearLoop: "Clear loop",
    reverse: "Reverse",
    /** Noun: opens the gain and loudness controls. */
    volume: "Volume",
    gain: "Gain",
    applyGain: "Apply gain",
    normalizeTo: "Normalize loudness to",
    normalizeHint: "-16 LUFS is what generation normalises to. Closer to 0 is louder and may clip.",
    normalize: "Normalize",
    eq: "EQ",
    highPass: "High-pass (cut rumble below)",
    applyHighPass: "Apply high-pass",
    lowPass: "Low-pass (cut hiss above)",
    applyLowPass: "Apply low-pass",
    pitchAndSpeed: "Pitch & speed",
    pitchShift: "Pitch shift",
    semitones: { one: "{count} semitone", other: "{count} semitones" } as Plural,
    applyPitchShift: "Apply pitch shift",
    speed: "Speed",
    speedHint: "Above 1× is faster and shorter; below 1× slower and longer. Pitch is preserved.",
    applySpeed: "Apply speed",
    repaintRange: "Regenerates {start}–{end} and keeps the rest of the clip untouched.",
    repaintHighlighted: "Regenerates the highlighted range and keeps the rest of the clip untouched.",
    repaintSelection: "Repaint selection",
    repaintFailed: "Repaint failed",
    repainting: "Repainting…",
    repaintingPercent: "Repainting… {percent}%",
    rendering: "Rendering…",
    footnote: "Edits save a new version. This clip's audio is never overwritten.",
  },

  /** Repaint: generate one stretch of a sound again. */
  repaint: {
    /** Button and heading, a verb. */
    repaint: "Repaint",
    prompt: "What should be there",
    promptPlaceholder: "Leave empty to reroll the same description",
    strength: "Strength",
    strengthHint: "Low keeps the original performance and varies it; high replaces what was there.",
    mode: "Mode",
    conservative: "Conservative — follow the surrounding bars",
    balanced: "Balanced",
    aggressive: "Aggressive — follow the new description",
  },

  /** The automatic check of a generated sound. */
  quality: {
    // One or two words in red beside the sound.
    silent: "Silent",
    empty: "Empty",
    /** Peaks cut off by the volume limit. */
    clipped: "Clipped",
    garbled: "Garbled",
    tooLoud: "Too loud",
    failed: "Check failed",
    /** Noun: the sound has clicking noises in it. */
    clicks: "Clicks",
    /** {found} is a list of faults, in English from the server. */
    failedRetried:
      "Quality check failed: {found}. Mirli already made it twice; generate again with another seed.",
    failedOnce: "Quality check failed: {found}. Generate it again.",
    /** Button. */
    repair: "Repair",
    repairSound: "Repair {name}",
    saved: "Saved “{name}”",
  },

  /** A take is a performance played in on a MIDI keyboard, waiting to become a clip. */
  take: {
    /** Name given to the clip. {instrument} is e.g. "Solo violin". */
    clipName: "{instrument} take",
    /** Stands for an instrument whose own name is not known. */
    sampled: "Sampled",
    /** {error} is a full sentence without its full stop. */
    renderedOnSynth: "{error}. Rendered on the synth instead.",
    renderFailed: "That take could not be rendered",
    editing:
      "Editing <name>{name}</name>. Re-rendering replaces its audio in place; Undo puts the old take back.",
    placeAsNew: "Place as new instead",
    instrument: "Instrument",
    /** Heading over the synthesizer sounds. */
    synth: "Synth",
    /** Heading over recorded instruments; VSCO 2 CE is their name. */
    sampleSet: "Samples · VSCO 2 CE",
    notInstalled: "{instrument} (not installed)",
    /** Button: recorded instruments to download. */
    samples: "Samples",
    /** Label of a text box: what the model should play the notes as. */
    playItAs: "Play it as",
    playItAsPlaceholder: "solo violin, warm vibrato, large concert hall",
    /** Label of a slider: how closely the model follows the notes. */
    keepTheNotes: "Keep the notes",
    /** Musical notes; {length} is how long they last. */
    replaces: {
      one: "{count} note · {length} → replaces the take in place",
      other: "{count} notes · {length} → replaces the take in place",
    } as Plural,
    /** {time} is a place on the timeline. */
    landsAt: {
      one: "{count} note · {length} → lands at {time}",
      other: "{count} notes · {length} → lands at {time}",
    } as Plural,
    nothingYet: "Nothing to place yet",
    rendering: "Rendering…",
    /** Dry: the synth's own sound, with no model involved. */
    placeDry: "Place dry",
    rerenderDry: "Re-render dry",
    generateInstrument: "Generate instrument",
    rerenderInstrument: "Re-render instrument",
    noCoverModel:
      "No installed model can cover a clip, so the take can only be placed dry. ACE-Step is the one that can — install it from Models.",
  },
});

import type { Plural } from "../../format";
import { area } from "../../messages";

/** Voice Lab: making, listing, comparing and editing voices, and the voice pickers and delivery settings other pages share. */
export const voicesText = area("voices", {
  /** Words several parts of the Voice Lab use. */
  name: "Name",
  /** Example name in an empty name field. */
  namePlaceholder: "Narrator",
  model: "Model",
  voice: "Voice",
  voiceLab: "Voice Lab",
  notes: "Notes",
  pickModel: "Pick a model",
  pickVoice: "Pick a voice",
  browseModels: "Browse models",
  /** Buttons, and what they say while working. */
  saveVoice: "Save voice",
  saving: "Saving…",
  starting: "Starting…",
  converting: "Converting…",
  uploading: "Uploading…",
  importing: "Importing…",
  loading: "Loading…",
  /** Button: stops a recording or a run. */
  stop: "Stop",
  /** Button and menu item: opens a short test read of a voice. */
  tryIt: "Try it",
  /** Stands where a model's name goes, for a voice that is not tied to one. */
  anyModel: "any model",
  /** How many times a voice has been used to read something. */
  reads: { one: "{count} read", other: "{count} reads" } as Plural,
  voices: { one: "{count} voice", other: "{count} voices" } as Plural,
  /** {name} is a voice's name. */
  detailsFor: "Details for {name}",
  couldNotReadAudio: "Could not read that audio.",

  /** What kind of voice it is, as a small tag. Starter: one of the voices Mirli comes with. */
  kinds: {
    clone: "Clone",
    builtin: "Built-in",
    starter: "Starter",
    /** For a built-in voice: its id in the model, and the one model it works with. */
    onlyWith: "{id} · only with {model}",
    /** The same three inside a line of small text. */
    cloneInline: "clone",
    builtinInline: "built-in",
    starterInline: "starter",
  },

  /** What a voice sounds like, and what it suits. `any` is the choice that turns a filter off. */
  attributes: {
    labels: {
      gender: "Gender",
      age: "Age",
      accent: "Accent",
      language: "Language",
      use_case: "Use case",
    },
    any: {
      gender: "Any gender",
      age: "Any age",
      accent: "Any accent",
      language: "Any language",
      use_case: "Any use case",
    },
    /** Accents the built-in voices have. Any other is shown as typed. */
    accents: {
      american: "American",
      british: "British",
      brazilian: "Brazilian",
    },
    /** Values, of a voice: "Female", "Young adult", suited to "Narration". */
    values: {
      female: "Female",
      male: "Male",
      neutral: "Neutral",
      child: "Child",
      teen: "Teen",
      young_adult: "Young adult",
      middle_aged: "Middle aged",
      senior: "Senior",
      narration: "Narration",
      conversational: "Conversational",
      characters: "Characters",
      assistant: "Assistant",
      /** Customer support. */
      support: "Support",
      broadcast: "Broadcast",
      education: "Education",
      meditation: "Meditation",
      advertising: "Advertising",
    },
    notSet: "Not set",
    tags: "Tags",
    addTag: "Add a tag",
  },

  /** Voice pickers and their filters. */
  picker: {
    filters: "Filters",
    search: "Search voices",
  },

  /** Marks written inside a line for how it is performed, such as [laugh]. */
  tags: {
    insert: "Insert a pause or tag",
    notSupported: "Not supported",
    /** Headings in the menu. */
    pause: "Pause",
    sounds: "Sounds",
    styles: "Style",
    /** {count} is a number of seconds, such as 0.5. */
    seconds: "{count} s",
    /** Under a line. {tags} is a list of the names below. */
    unsupported: "Not supported by this model: {tags}",
    names: {
      laugh: "Laugh",
      chuckle: "Chuckle",
      sigh: "Sigh",
      gasp: "Gasp",
      cough: "Cough",
      groan: "Groan",
      sniff: "Sniff",
      "clear throat": "Clear throat",
      shush: "Shush",
      whisper: "Whisper",
      angry: "Angry",
      happy: "Happy",
      sad: "Sad",
      scared: "Scared",
      surprised: "Surprised",
      sarcastic: "Sarcastic",
      normal: "Back to normal",
    },
  },

  /** A model's own settings for how a line is read. */
  delivery: {
    /** Headings, with a line under each. */
    groups: {
      delivery: { label: "Delivery", hint: "How the line is performed." },
      sampling: { label: "Variation", hint: "How far the model may wander from its safest read." },
      phrasing: { label: "Phrasing", hint: "Where it breaks and breathes." },
      quality: { label: "Quality", hint: "Time spent against fidelity." },
      voice: { label: "Voice", hint: "Mostly superseded by Mirli's own voice library." },
      advanced: { label: "Advanced", hint: "Everything else this family accepts." },
    },
    none: "This model takes no delivery settings. The words, the punctuation and the voice you cast are its only controls — which is worth knowing before you write around it.",
    fewer: "Fewer settings",
    everythingElse: "Everything else this model accepts",
    nothingSet: "Nothing set — reading with the model's defaults.",
    /** The same, when the settings come from the whole book or story instead. */
    nothingSetFrom: {
      book: "Nothing set — reading with the book's settings.",
      story: "Nothing set — reading with the story's delivery.",
    },
    changed: { one: "{count} setting on this read.", other: "{count} settings on this read." } as Plural,
    resetAll: "Reset all",
    /** {name} is a setting's name. */
    reset: "Reset {name}",
    /** After a setting that needs another one switched on. {name} is that setting's id. */
    turnsOn: "(turns on {name})",
  },

  /** A job started from a voice page. */
  job: {
    failed: "The job failed.",
    cancelled: "Cancelled.",
  },

  /** The recordings a cloned voice is made from. */
  clips: {
    count: { one: "{count} clip", other: "{count} clips" } as Plural,
    tidy: "Tidy the clip",
    tidyHint:
      "Cuts silence off both ends and pulls a clipping peak back. It never makes a clip louder or changes its tone — that is the voice.",
    remove: "Remove clip {n}",
    needsOne: "A voice needs at least one clip",
    transcriptOf: "Transcript of clip {n}",
    transcriptPlaceholder: "Add the exact words spoken in this clip",
    joined: "What the model hears, joined:",
    full: "That is {max} clips, the most a voice holds. Remove one to add another.",
    several: "Several clips of the same speaker clone better than one. Three to five short clips is plenty.",
    newTranscript: "Transcript of the new clip",
    newTranscriptPlaceholder: "The exact words spoken in the clip you are adding",
    fishAudio: "Required for Fish Audio.",
    addFile: "Add a file",
    /** Button while recording; {seconds} counts up. */
    stop: "Stop · {seconds}s",
    record: "Record",
    recordAgain: "Record again",
    adding: "Adding…",
    /** Button: adds the recording just made. */
    addTake: "Add this take",
  },

  /** A voice's ··· menu. */
  menu: {
    moreFor: "More for {name}",
    clips: "Clips",
    history: "History",
    historyCount: "History ({count})",
    redrawAvatar: "Redraw avatar",
    drawAvatar: "Draw avatar",
    export: "Export voice file",
    /** Under "Deleted …", in a toast with Undo. */
    cloneDeleted: "Its reference clip goes too. Sounds already read in it stay.",
    builtinDeleted: "The model keeps the built-in voice itself.",
  },

  /** The grid and list of voices. */
  list: {
    kind: "Kind",
    /** Screen reader name of the grid/list switch. */
    view: "View",
    grid: "Cast grid",
    list: "List",
    play: "Play {name}'s reference clip",
    pause: "Pause {name}'s reference clip",
    /** Button on a built-in voice's picture: opens its test read. */
    tryNamed: "Try {name}",
    /** {name} is a model. */
    notInstalled: "{name} isn't installed",
    install: "Install {name}",
    /** Column heading over how many times each voice was used. */
    reads: "Reads",
    noNotes: "No notes",
  },

  /** A voice's details, docked beside the list. */
  panel: {
    label: "Voice details",
    close: "Close details",
    voiceName: "Voice name",
    /** {id} is the voice's id in its model, e.g. "af_heart". */
    builtinNamed: "Built-in {id}",
    notesPlaceholder: "Add notes: accent, tone, where the clip came from",
    attributes: "Attributes",
    clips: "Clips",
    reads: "Reads",
    /** After "Reads": how many are shown. */
    latest: "latest {shown} of {total}",
    noReads: "Nothing read in this voice yet. Try it above, or cast it in a script.",
    showMore: "Show more",
    /** `library` links to the Library. */
    readsNote: "Single-voice reads and conversions. A dialogue with several speakers is in the <library>Library</library>.",
    /** {model} is a model's id. `models` links to the Models page. */
    modelMissing: "{model} isn't installed, so this voice can't be previewed. <models>Go to Models</models>",
    noModel: "No text-to-speech model is ready. <models>Go to Models</models>",
    readsThrough: "Reads through {model}",
    closeTest: "Close test read",
    linePlaceholder: "A short line to hear this voice say…",
    /** Button: has the voice read the line. */
    read: "Read it",
    /** Screen reader name of the model picker: the model this voice reads on. */
    readsOn: "Reads on",
    unpinned: "Not set: the first ready model",
    /** {model} is a model's id, in a picker. */
    pinnedMissing: "{model} (not installed)",
    modelHint:
      "Reads this voice everywhere: scripts, stories and audiobooks. Only models that clone from a clip are listed.",
  },

  /** Making a voice: the parts the dialog and the pages share. */
  /** Why a recording did not start, or came to nothing. */
  recorder: {
    insecure: "Recording needs a secure page. Open Mirli on localhost (or over https) and try again.",
    unsupported: "This browser can't record audio.",
    inputGone: "That input is no longer available — switched back to the default.",
    denied: "Microphone access was denied. Allow it in your browser's site settings, then try again.",
    none: "No microphone was found.",
    inUse: "The microphone is in use by another app.",
    failed: "Could not start recording.",
    /** {error} is the browser's own error name. */
    failedWith: "Could not start recording ({error}).",
    empty: "That take came back empty. Check the input device and try again.",
  },

  make: {
    noCloneModels:
      "None of your installed text-to-speech models can read from a reference clip. <models>Browse models</models>.",
    notesPlaceholder: "optional — accent, tone, where it came from",
    consent:
      "Clone your own voice, or someone who has said yes. Most of these models' licences do not ask for consent, so getting it is on you.",
    /** Screen reader name of the microphone's level meter. */
    inputLevel: "Input level",
    /** Label of the microphone picker. */
    input: "Input",
    systemDefault: "System default",
    /** A microphone the browser gives no name for. */
    microphone: "Microphone {n}",
    /** {model} is a model's name. */
    builtinTied:
      "Saved built-ins stay tied to {model} and can't be used with another model, or as a conversion target.",
    builtinsTied:
      "Built-ins stay tied to the model that ships them, and can't be used with another one, or as a conversion target.",
  },

  /** The dialog that adds a voice. */
  add: {
    title: "Add a voice",
    about: "Clone one from a clip you upload or record, or save a voice a model already ships.",
    titleFromSound: "Make a voice from this sound",
    aboutFromSound: "“{name}” becomes the reference clip. The sound itself is kept as it is.",
    modelHint: "The voice speaks through this model wherever it is used, so nothing else has to ask which one.",
    /** Field label. An error message quotes it (requests: transcriptNeeded). */
    transcript: "Reference Transcript",
    transcriptPlaceholder: "The exact words spoken in this reference clip",
    transcriptHint:
      "Required to generate with Fish Audio. Transcribe this audio exactly; this is separate from the new text you want the voice to say.",
    cleanHint:
      "A few seconds of clean, single-speaker speech clones best. Music and room noise end up in the clone. You can add more clips of the same speaker once it is saved.",
    /** Tabs: three ways to add a voice. */
    tabs: {
      upload: "Upload clip",
      record: "Record",
      builtin: "Built-in",
    },
    chooseFile: "Choose an audio file",
    chooseAnother: "Choose a different file",
    startRecording: "Start recording",
    recordAgain: "Record again",
    discard: "Discard",
    discardTake: "Discard this take",
    noBuiltins:
      "None of your installed text-to-speech models ship named voices. <models>Browse models</models>, or upload a clip instead.",
  },

  /** The page that offers the ways to make a voice. */
  create: {
    title: "Voice creation",
    intro: "Every voice here is made on your machine. Pick how this one starts.",
    /** How much audio is needed. */
    range: "Min {min} sec · Max {max} sec",
    noAudio: "No audio needed",
    /** Button on a card: starts that way. */
    create: "Create",
    clone: "Clone",
    cloneAbout: "Copy a speaker from clips you upload or record — up to five of the same person.",
    describe: "Describe",
    describeAbout: "Write what it sounds like, hear three takes and keep one.",
    builtin: "Built-in",
    builtinAbout: "Save a named voice a text-to-speech model already ships. Tied to that model.",
    import: "Import",
    importAbout: "Bring in a .soundbox-voice.json exported from Mirli on another machine, or a backup.",
    oneFile: "One voice file",
    chooseFile: "Choose file",
    /** `library` links to the Library. `menu` quotes a sound's menu item (sound: makeVoice); "Clone" is the card above. */
    fromLibrary:
      "Have a sound in your Library already? <library>Open it</library> and choose <menu>Make a voice from this</menu> — it lands in Clone as the first clip.",
  },

  /** The page that clones a voice from clips. */
  clone: {
    title: "Clone a voice",
    intro: "Clean, single-speaker speech clones best. Music and room noise end up in the clone.",
    noSpeech: "No speech found in that clip.",
    transcribeFailed: "Transcription failed.",
    noTranscriber: "No transcription model is installed. Download Qwen3-ASR from the Models page.",
    atMost: "A voice holds at most {max} clips.",
    /** Name given to a clip recorded here. */
    recording: "Recording {n}",
    tooShort: "Clip {n} is under {min}s.",
    tooLong: "Clip {n} is over {max}s.",
    tooLongTogether: "All clips together must stay under {max}s.",
    drop: "Upload audio files or record audio",
    full: "{max} of {max} clips — remove one to add another",
    limits: "Each clip {min}–{max} sec · up to {clips} clips",
    uploadFiles: "Upload files",
    recordAudio: "Record audio",
    enough:
      "A few seconds of clear speech is enough to start. More clips of the same speaker give the model more to go on, up to {max} seconds in all.",
    loadingSound: "Loading the library sound…",
    noClips: "No clips yet.",
    /** Button: writes down the words spoken in a clip. */
    transcribe: "Transcribe",
    transcribeClip: "Transcribe clip {n}",
    transcribing: "Transcribing…",
    transcriptFor: "Transcript for clip {n}",
    transcriptPlaceholder: "Transcript — the exact words spoken (optional; Fish Audio needs it)",
  },

  /** The page that saves a voice a model comes with. */
  builtin: {
    title: "Save a built-in voice",
    none: "None of your installed text-to-speech models ship named voices. <models>Browse models</models>, or <clone>clone one</clone> instead.",
  },

  /** The page that makes a voice from a written description. */
  design: {
    title: "Describe a voice",
    noModel: "No voice design model installed. <models>Browse models</models>",
    description: "Description",
    sampleLine: "Sample line",
    generating: "Generating…",
    generate: { one: "Generate {count} take", other: "Generate {count} takes" } as Plural,
    /** The versions of the voice to choose from. */
    takes: "Takes",
    take: "Take {n}",
    /** Label of a model picker: the model the saved voice will speak with. */
    speaksWith: "Speaks with",
    /** {model} is a model's name. */
    needsCloner: "{model} needs a cloning model to save a voice. <models>Browse models</models>",
  },

  /** The Voice Lab page. */
  lab: {
    singing: "Singing voices",
    newVoice: "New voice",
    moreActions: "More voice actions",
    importFile: "Import a voice file",
    catalogFailed: "Could not load the model catalog",
    noModel:
      "No text-to-speech model is installed, so voices can be saved but not previewed here. <models>Go to Models</models>.",
    /** Tabs over the list. */
    tabs: {
      all: "All",
      clone: "Cloned",
      builtin: "Built-in",
    },
    searchPlaceholder: "Search voices…",
    anyModel: "Any model",
    loadFailed: "Could not load voices",
    empty: "No voices yet",
    addFirst: "Add your first voice",
    /** `b` is bold. */
    emptyHint:
      "There are three ways to get one: <b>upload</b> a few seconds of clean, single-speaker audio to clone; <b>record</b> a clip straight from your microphone; or save one of the <b>built-in</b> voices a text-to-speech model already ships.",
    /** `clear` is a button. */
    noMatches: "No voices match. <clear>Clear the filters</clear>.",
  },

  /** One line read by several voices, side by side. */
  compare: {
    title: "Compare voices",
    about:
      "Pick two to four voices and one line — each reads it through its own model, one after another, and the takes land side by side. Hearing them back to back on the same words is the quickest way to choose.",
    group: "Voices to compare",
    /** {model} is a model's id. */
    modelMissing: "{model} isn't installed",
    noModel: "No text-to-speech model is ready",
    full: "Four at most — drop one to add {name}",
    linePlaceholder: "One line for every voice to say…",
    /** Button, disabled until enough voices are picked. */
    pickMore: { other: "Pick {count} more" } as Plural,
    read: { other: "Read it in {count} voices" } as Plural,
    /** Button: unpicks every voice. */
    clear: "Clear",
    couldNotStart: "Could not start.",
    stopped: "Stopped before its turn.",
    /** {letter} is the voice before it: A, B or C. */
    queued: "Queued — reads after {letter}.",
  },

  /** Giving an existing sound a different speaker. */
  convert: {
    title: "Convert a voice",
    about:
      "Keep the performance, change the speaker: a sound from your Library is re-sung in one of your cloned voices.",
    source: "Source sound",
    pickSound: "Pick a sound",
    target: "Target voice",
    /** In the voice picker, when there are no cloned voices. */
    noClones: "No clones",
    hint: "Only cloned voices can be a conversion target — the model needs the reference clip to match against, which a built-in voice has no equivalent of.",
    convert: "Convert",
  },
});

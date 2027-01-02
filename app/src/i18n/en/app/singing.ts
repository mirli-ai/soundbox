import type { Plural } from "../../format";
import { area } from "../../messages";

/** Singing voices: the recording booth and its coach, training, a voice's own page, and Convert vocals. */
export const singingText = area("singing", {
  /** Lengths of audio, used inside other strings as {time}. */
  seconds: "{n} s",
  minutes: "{n} min",
  starting: "Starting…",
  /** Title of the error panel on the singing voices pages. */
  loadFailed: "Could not load your singing voices",
  newVoice: "New singing voice",
  singingVoices: "Singing voices",
  /** Tooltip on a sound's details button; its screen-reader name has the sound's name. */
  details: "Details",
  detailsFor: "Details for {name}",
  /** Search field of a picker that lists library sounds. */
  searchLibrary: "Search your library",
  couldNotAddTakes: "Couldn't add the takes",

  /** Musical keys. {note} is a note name such as C#. */
  keys: {
    named: { major: "{note} major", minor: "{note} minor" },
    /** The two kinds of key, on their own: a picker group and a switch. */
    modes: { major: "Major", minor: "Minor" },
  },

  /** The exercises of a recording session, and the report on each take. */
  plan: {
    /** Groups of exercises, in order. */
    sections: {
      slides: "Slides",
      scales: "Scales",
      holds: "Held notes",
      songs: "Songs",
      along: "Sing along",
      extras: "Extras",
    },
    /** “ah”, “oo” and “oh” are the vowel to sing; the brackets say how it sounds. */
    slideAh: {
      title: "Slide on “ah”",
      how: "Slide from your low note up to your high note and back down on “ah” (as in father). Follow the line. Soft this time.",
    },
    slideOo: {
      title: "Slide on “oo”",
      how: "Slide from your low note up to your high note and back down on “oo” (as in moon). Follow the line. Full voice.",
    },
    /** A major scale over the whole range, one note at a time. A rung is one of its notes. */
    ladderUp: {
      title: "Ladder up on “ah”",
      how: "From your lowest note to your highest on “ah” (as in father), holding each note for two seconds. Steady and easy; skip a rung that strains rather than push it.",
    },
    ladderDown: {
      title: "Ladder down on “oh”",
      how: "From your highest note back down on “oh” (as in go), holding each note for two seconds. Steady and easy; skip a rung that strains rather than push it.",
    },
    holdTitles: { low: "Hold a low note", middle: "Hold a middle note", high: "Hold a high note" },
    holdHow: "Hold {note} on “ah” for 5 seconds, full voice, without straining.",
    /** The four practice songs: a letter and the style. */
    songTitles: {
      A: "A. Slow ballad",
      B: "B. Upbeat pop",
      C: "C. Low and soulful",
      D: "D. Fast and rhythmic",
    },
    songHow:
      "Make up any melody. Sing it twice in one take: once gently, once full voice. Words up high matter most: they are what thin voices lack.",
    along1: {
      title: "Sing along with a track",
      how: "Pick a song from your library and sing the lead over it, with headphones on. Sing the style you want the voice to do: if you want it to belt, belt here.",
    },
    along2: {
      title: "Another track, another style",
      how: "A second song, in a different range or mood from the first.",
    },
    own: {
      title: "A song you know",
      how: "Optional. A minute or two of something you like singing, no track playing out loud.",
    },
    read: {
      title: "Speaking voice",
      how: "Optional. Read the text out loud at an easy pace. It helps the model with consonants.",
    },
  },

  /** What a finished take's report says. {db} is a peak level, {low} and {high} are notes. */
  review: {
    nothing: "Nothing was recorded. Check the mic and try again.",
    clipped: "Clipped (peak {db} dB). Back off the mic or turn the input down, then redo.",
    quiet: "Very quiet (peak {db} dB). Move closer or turn the input up.",
    level: "Level is good (peak {db} dB).",
    sang: "Sang {low} to {high}.",
    noNotes: "No clear notes were heard. Is it singing?",
    voiced: "{seconds} s of actual singing ({percent}% of the take). That's what the model learns from.",
  },

  /** Short cues over the pitch roll while a take runs. */
  banner: {
    getReady: "Get ready",
    listen: "Listen",
    yourTurn: "Your turn…",
    /** Told to sing now. */
    sing: "Sing",
    done: "Done",
    recording: "Recording {time}",
  },

  /** Getting a sing-along track's melody. */
  along: {
    gettingReady: "Getting the track ready…",
    noMelody: "No melody line: {error}",
    noSeparator: "No stem separation model is installed.",
    noVocal: "The separation returned no vocal.",
    separationFailed: "The separation failed.",
    pulling: "Pulling the vocal out of the track…",
    pullingPercent: "Pulling the vocal out of the track… {percent}%",
    reading: "Reading the melody…",
  },

  /** The recording booth. */
  coach: {
    micFailed: "Couldn't open the mic: {error}",
    pickTrackFirst: "Pick a track to sing along with first.",
    keepFailed: "Couldn't keep the take",
    /** {n} counts down 3, 2, 1. */
    holdLowest: "Hold your lowest comfortable note… {n}",
    holdHighest: "Hold your highest comfortable note… {n}",
    noSteadyNote: "Couldn't hear a steady note. Try again a little louder.",
    gotNote: "Got {note}.",
    /** The line under an exercise. Space, Enter, R and L are keys. */
    hints: {
      training: "Paused while the voice trains.",
      followLine: "Follow the line. Space to stop.",
      recording: "Recording. Space to stop.",
      review: "Enter keeps it, R redoes it, or listen back.",
      unusable: "Redo this one: a clipped or empty take would teach the model the wrong thing.",
      kept: "Kept. Record again to replace it.",
      listenFirst: "Listen first (L), then record (Space).",
      record: "Space to record.",
    },
    yourRange: "Your range",
    comfortableRange: "Your comfortable range",
    lowest: "Lowest",
    highest: "Highest",
    lowestNote: "Lowest note",
    highestNote: "Highest note",
    /** Button: listens to you and sets the note. */
    singToFind: "Sing to find it",
    rangeHint: "Hold your lowest or highest comfortable note for 3 seconds. Every exercise is built from this range.",
    turnOnMic: "Turn on the mic",
    headphonesHelp: "Headphones help: the guide plays in your ears and never lands in the take.",
    /** Above an exercise: its group, and which one of how many. {time} is the kept take's length. */
    position: "{section} · {index} of {total}",
    positionKept: "{section} · {index} of {total}<kept> · kept {time}</kept>",
    trackLabel: "Track to sing along with",
    loading: "Loading…",
    pickTrack: "Pick a track",
    bleed: "Without headphones the track bleeds into the take.",
    findingKey: "Finding the key…",
    /** The musical key of a song. */
    key: "Key",
    trackKey: "The track's key",
    searchKeys: "Search keys",
    /** Beside the key the app detected in the track. */
    heard: "heard",
    /** The detected key only just won. */
    closeCall: "a close call",
    skip: "Skip this one",
    linesFollow: "Lines follow the track, timed to where its vocal sings. Close, not exact.",
    noWords: "This exercise has no words: sing the vowel it names.",
    /** Parts of your range with too little singing yet, as notes: "C4–E4, F4–A4". */
    thin: "Thin: {bands}",
    /** Singing recorded so far, of the goal. */
    sung: "<time>{time}</time> of {goal} sung",
    sungThin: "<time>{time}</time> of {goal} sung · thin: {bands}",
    /** Panel names. Session is the whole run of exercises. */
    exercise: "Exercise",
    lyrics: "Lyrics",
    session: "Session",
    stop: "Stop",
    stopSpace: "Stop (Space)",
    stopL: "Stop (L)",
    redo: "Redo",
    redoR: "Redo (R)",
    /** Button: plays back the take you just sang. */
    listen: "Listen",
    listenBack: "Listen back",
    keep: "Keep",
    keepEnter: "Keep (Enter)",
    keeping: "Keeping…",
    stopListening: "Stop listening",
    listenFirst: "Listen first",
    listenFirstL: "Listen first (L)",
    record: "Record",
    recordAgain: "Record again",
    recordSpace: "Record (Space)",
    previous: "Previous exercise",
    next: "Next exercise",
    nOfTotal: "{index} of {total}",
    micSettings: "Microphone settings",
    microphone: "Microphone",
    microphoneN: "Microphone {n}",
    headphonesOn: "Headphones on",
    phonesOn: "The guide plays quietly while you sing along.",
    phonesOff: "The guide plays first, then you sing it back, so it never lands in the take.",
    micHint:
      "A dry room, 15–20 cm from the mic. Peaks around −12 dB, never in the red. Echo cancelling, noise suppression and auto gain are off: the model would learn them as your voice.",
  },

  /** The booth's panels around the pitch roll. */
  layout: {
    resize: {
      left: "Resize the left panels",
      right: "Resize the right panels",
      bottom: "Resize the bottom panels",
    },
    /** While dragging a panel: where it lands. {panel} is its name. */
    lands: {
      left: "{panel} goes on the left",
      right: "{panel} goes on the right",
      bottom: "{panel} goes along the bottom",
    },
  },

  /** Meters and charts. */
  visuals: {
    /** The level meter's reading when the mic is off, and when it is too loud (clipping). */
    micOff: "off",
    clip: "CLIP",
    keySung: "{note}: {seconds} s sung",
    keyNotSung: "{note}: not sung yet",
    perNote: "Seconds sung per note from {low} to {high}",
    take: "{seconds} s",
    takeSung: "{seconds} s, {sung} s sung",
    epoch: "Epoch {done} of {total}",
    roll: "Live pitch on a piano roll, with the notes you have sung lit on the keyboard",
  },

  /** Making a voice: record or import, train, sing. */
  booth: {
    backToVoices: "Back to your singing voices",
    allVoices: "All voices (Esc)",
    panels: "Panels",
    resetPanels: "Put the panels back",
    /** {time} is how much audio the voice has. */
    ofTakes: "{time} of takes",
    takes: "Takes",
    trained: "“{name}” is trained",
    /** The three steps, and the note in each one's tooltip. */
    steps: {
      label: "Steps",
      record: "Record or import",
      train: "Check & train",
      sing: "Sing",
      sung: "{time} sung",
      epochs: "{n} epochs",
      readyToStart: "Ready to start",
      orUpload: "Or upload takes",
      ready: "Ready",
      afterTraining: "After training",
    },
    sourceLabel: "Where the singing comes from",
    /** Switch: sing here, or bring recordings in. */
    record: "Record",
    import: "Import",
    trainingPercent: "Training {percent}%",
    /** Buttons that go to a step. */
    sing: "Sing",
    train: "Train",
  },

  import: {
    adding: { one: "Adding {count} take…", other: "Adding {count} takes…" } as Plural,
    addingModel: "Bringing the model in…",
    readyToSing: "{name} is ready to sing",
    modelFailed: "Couldn't import the model",
    title: "Takes you already have",
    drop: "Drop audio files here",
    formats: "WAV, MP3, FLAC, OGG or M4A",
    alreadyTrained: "Already trained it?",
    bringModel: "Bring in a voice model",
    chooseFolder: "Choose the model's folder",
    folderTitle: "The voice model's folder",
    folderAbout: "The folder that holds the model's .pth file, and its .index if it has one.",
    /** Button to the next step. */
    check: { one: "Check these {count} take", other: "Check these {count} takes" } as Plural,
    checkNone: "Check the takes",
  },

  train: {
    title: "What it learns from",
    takes: "{n} takes",
    sung: "{time} sung",
    checking: "checking {n}…",
    where: "Where the singing is",
    clipped: "{n} clipped",
    training: "Training",
    /** The trainer's four stages, in order. */
    stages: { slice: "Slice", features: "Features", train: "Train", save: "Save" },
    /** What the trainer says it is doing. */
    working: "{message}…",
    startingShort: "Starting",
    retrain: "Retrain",
    train: "Train",
    about: "About {n} minutes",
    notEnough: "Not enough singing yet",
    length: "Training length",
    lengths: { standard: "Standard", longer: "Longer", longest: "Longest" },
    epochs: "{n} epochs",
    stop: "Stop training",
    retrainVoice: "Retrain voice",
    trainVoice: "Train voice",
    /** What has to be in place before training. */
    checklist: {
      singing: "At least a minute of singing",
      recorded: "{time} recorded",
      moreToGo: "{time} more to go",
      trainer: "The voice trainer",
      installing: "Installing",
      installed: "Installed",
      trainerSize: "About 7 GB: PyTorch and the pretrained weights",
      install: "Install",
      rvc: "RVC voice conversion",
      rvcInstalled: "Installed, for singing in the voice",
      downloading: "Downloading",
      rvcSize: "1.3 GB, needed to sing in the voice",
      /** Button: downloads the model. */
      get: "Get",
      models: "Models",
    },
  },

  /** The list of a voice's recordings. */
  takes: {
    title: "Takes",
    recordMore: "Record more",
    upload: "Upload",
    /** Button: adds every recording in a folder. */
    folder: "Folder",
    none: "No takes yet",
    stop: "Stop",
    play: "Play take {n}",
    take: "Take {n}",
    remove: "Remove take {n}",
    /** How much of a take is singing. */
    percentSung: "{percent}% sung",
    uploaded: "uploaded",
    folderTitle: "Add a folder of takes",
    folderAbout: "Every .wav in the folder is added as a training clip, in name order.",
    added: { one: "Added {count} take", other: "Added {count} takes" } as Plural,
    skipped: "Skipped {files}",
    /** Each change to the list: while it runs, and when it fails. */
    work: {
      clips: { busy: "Adding clips…", failed: "Adding clips failed" },
      folder: { busy: "Adding the folder…", failed: "Adding the folder failed" },
      remove: { busy: "Removing…", failed: "Removing failed" },
    },
  },

  sing: {
    trainFirst: "Train it first",
    goToTrain: "Go to Train",
    /** Over the note the voice is centred on, such as A3. */
    singsAround: "Sings around",
    ready: "{name} is ready to sing.",
    where: "Where it sings",
    singVocal: "Sing a vocal in it",
    retrain: "Retrain",
    hear: "Hear {name}",
  },

  /** Before there is a voice. */
  intro: {
    title: "Sing in your own voice.",
    record: {
      title: "Record",
      body: "A coach runs slides, scales, held notes and songs on a live pitch roll, and checks every take.",
    },
    train: {
      title: "Train",
      body: "About 20 minutes on your NVIDIA GPU for 7 minutes of singing. Nothing leaves this computer.",
    },
    sing: {
      title: "Sing",
      body: "Pick the voice in Convert vocals, and any vocal comes back in it, moved into your range.",
    },
    start: "Make your first singing voice",
  },

  /** The new voice dialog. */
  create: {
    about: "Give it a name. You record and train it next.",
    name: "Name",
    namePlaceholder: "e.g. My voice",
    notes: "Notes",
    notesPlaceholder: "optional: range, style, where it was recorded",
    consent: "This is my own voice, or the singer has agreed to me training a model of it.",
    consentNote:
      "The licences behind training do not ask for consent, so getting it is on you. <docs>About consent</docs>",
    creating: "Creating…",
    create: "Create voice",
  },

  /** The list of every singing voice. */
  index: {
    ready: "Ready",
    training: "Training",
    inBooth: "In the booth · {time} of takes",
    fresh: "New · no takes yet",
    voices: "Voices",
    newVoice: "New voice",
    recentlySung: "Recently sung",
  },

  /** One voice's page. */
  page: {
    /** The name its demo song has in the player. */
    demoName: "{name}: demo",
    demo: "Demo",
    demoLog: "The song {name} came with",
    voiceOnly: "Voice only",
    majorOrMinor: "Major or minor",
    /** The note a key is built on. */
    homeNote: "Home note",
    startFailed: "Couldn't start singing",
    failed: "Singing failed",
    /** Stands in for the first line of the lyrics. */
    newSong: "New song",
    kicker: "Singing voice",
    singsAround: "sings around {note}",
    learnedFrom: "learned from {time} of singing",
    retrain: "Retrain",
    hear: "Hear {name}",
    /** The lyrics field: its placeholder and its name. */
    words: "Words",
    wordsToSing: "Words to sing",
    style: "Style",
    hearIt: "Hear it",
    hearItKeys: "Hear it (Ctrl+Enter)",
    singing: "Singing…",
    takes: "Takes",
    noTakes: "No takes yet",
    working: "{message}…",
    reSing: "Re-sing a recording",
    reSingInVoice: "Re-sing it in this voice",
  },

  /** Convert vocals: a recorded vocal, sung again in another voice. */
  convert: {
    title: "Convert vocals",
    /** Where a voice comes from: groups in the voice picker. */
    sources: { trained: "Trained", clone: "Cloned", model: "Built in" },
    unreadable: "Could not read that audio.",
    /** The library name of a vocal recorded here. */
    /** Button: picks a different vocal. */
    change: "Change",
    tooLong: "This is {length} long; the singing models take up to {max}. Trim it first.",
    inputLevel: "Input level",
    stop: "Stop",
    reading: "Reading the audio…",
    drop: "Drop a vocal",
    limits: "wav · mp3 · flac · ogg · m4a · up to {n} min",
    upload: "Upload",
    record: "Record",
    librarySound: "A sound from your library",
    fromLibrary: "From your library",
    pitch: "Pitch",
    down: "Down a semitone",
    up: "Up a semitone",
    shiftLabel: "Pitch shift in semitones",
    octave: "12 = one octave",
    strength: "Strength",
    /** Button: back to the model's own setting. */
    default: "Default",
    strengthLabel: "Conversion strength",
    takeDeleted: "This take was deleted.",
    failed: "The conversion failed.",
    cancelled: "Cancelled.",
    lost: "Lost track of this one: {error}",
    waiting: "Waiting to start",
    star: "Star in the library",
    unstar: "Unstar",
    download: "Download",
    downloadFailed: "Download failed",
    open: "Open in the library",
    deleteTake: "Delete this take",
    removeFromList: "Remove from the list",
    /** A result's name: the vocal, the voice, and how the pitch moved ({shift} is like +3; st is semitones). */
    result: "{sound} in {voice}",
    resultOctave: "{sound} in {voice}, octave matched",
    resultShift: "{sound} in {voice}, {shift} st",
    /** The two panels: what goes in, and what comes out. */
    in: "In",
    inNote: "the vocal you have",
    out: "Out",
    /** Above the voice picker. */
    outNote: "sung by",
    hasMusic: "It has music behind it",
    needsSeparator: "Needs a stem-separation model. <models>Get one from Models</models>",
    noModel: "No singing model installed",
    /** Between model names: "RVC or Seed-VC". */
    or: " or ",
    installModels: "Install {models} from Models. <models>Open Models</models>",
    enableModels: "Enable Seed-VC singing or RVC in Models, then download it. <models>Open Models</models>",
    noVoices: "No voices yet",
    noVoicesHint:
      "Clone a voice in the <lab>Voice Lab</lab>, or <singing>train a singing voice</singing>, and it can sing here.",
    voice: "Voice",
    /** On the chosen voice: picks another. */
    switch: "Switch",
    pickVoice: "Pick a voice",
    searchVoices: "Search voices",
    settings: "Settings",
    matchOctave: "Match the voice's octave",
    addVocal: "Add a vocal",
    singAs: "Sing it as {name}",
  },
});

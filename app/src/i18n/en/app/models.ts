import { area } from "../../messages";
import type { Plural } from "../../format";

/**
 * The app's Models page and its details panel, and why a model cannot run
 * (also shown where sounds are made). "Weights" are a model's downloaded
 * files. "Runtime" is the program that runs a model; audio.cpp is its name.
 * `{model}` is always a model's name.
 */
export const modelsText = area("models", {
  /** What a model makes or does: filter buttons and a row's details. */
  kinds: {
    /** Sound effects, short form. */
    sfx: "SFX",
    music: "Music",
    speech: "Speech",
    /** Turns one voice into another. */
    "voice-change": "Voice change",
    /** Splits a mixed track into its parts. */
    separation: "Separation",
  },
  /** The last of the kinds above. */
  kindOther: "Other",
  /** In place of a memory size: the model runs on another server. */
  remote: "Remote",
  notInList: "Not in your list",

  /** A model's state, as a label beside a coloured dot. */
  status: {
    not_installed: "Not installed",
    needs_runtime: "Runtime missing",
    installed: "Installed",
    downloading: "Downloading",
    loaded: "Loaded",
    incomplete: "Incomplete",
    error: "Error",
  },
  /** In place of "Runtime missing" when the runtime is there but too old. */
  statusOutdated: "Needs update",
  /** The same label for a model that runs inside the web browser. */
  browserStatus: {
    notInstalled: "Available",
    installed: "Cached",
    downloading: "Loading",
  },

  page: {
    title: "Models",
    introLocal:
      "The open-weight models that make your sounds. One sits in VRAM at a time; loading another unloads it.",
    introRemote:
      "Models that run elsewhere: each render is sent to them, so there is nothing to download.",
    loadFailed: "Could not load models",
    emptyLocal: "The backend reported no models.",
    emptyEndpoints:
      "No models yet. Add a server you run or a hosted API in <settings>Settings → Endpoints</settings>.",
    empty: "No models are available here yet.",
    searchLabel: "Search models",
    searchPlaceholder: "Search names, makers and descriptions",
    /** Names the group of kind buttons, for screen readers. */
    kindLabel: "Kind",
    /** Every kind of model. */
    allKinds: "All",
    /** Filter button: models on this computer. `{count}` is how many. */
    installedFilter: "Installed · {count}",
    /** Filter button. */
    commercialFilter: "Commercial use",
    commercialFilterTitle: "Only models whose licence allows commercial use without conditions.",
    /** Filter button. */
    fitsFilter: "Fits my GPU",
    /** `{size}` is an amount of memory, like "8.0 GB". */
    fitsFilterTitle: "Estimated VRAM no more than this GPU's {size}.",
    /** Button: turns every filter off. */
    clear: "Clear",
    clearLabel: "Clear all filters",
    noMatches: "No models match.",
    /** A row, for screen readers. `{status}` is one of the `status` labels. */
    rowLabel: "{model} by {vendor}, {status}. Show details",
    rowLabelNotInList: "{model} by {vendor}, not in your list. Show details",
    /** `{reason}` is a short title from the server. */
    lastDownloadFailed: "Last download failed: {reason}",
  },

  /** Buttons on a model. The `…Named` ones are for screen readers. */
  actions: {
    /** Carry on with a download that stopped part-way. */
    resume: "Resume",
    resumeNamed: "Resume loading {model}",
    repair: "Repair",
    repairNamed: "Repair {model}: download what is missing",
    /** Put the model in memory, ready to use. */
    load: "Load",
    loadNamed: "Load {model}",
    /** `{size}` is a download size, like "350 MB". */
    firstUseTitle: "First use transfers {size} to this browser",
    download: "Download",
    downloadNamed: "Download {model}",
    /** Take the model out of memory. */
    unload: "Unload",
    unloadNamed: "Unload {model}",
    /** Put a catalogue model in your list. */
    add: "Add",
    addNamed: "Add {model} to your models",
    deleteNamed: "Delete {model}",
  },

  /** The button in place of Generate until a browser model is loaded. */
  browserLoad: {
    load: "Load model",
    loading: "Loading {percent}%",
    resume: "Resume loading",
    retry: "Retry",
  },
  downloadingWeights: "Downloading weights",

  /** The menu that picks a model running in the web browser. */
  picker: {
    /** Before the chosen model's name. */
    model: "Model",
    choose: "Choose a model",
    /** A model's state, before its size. */
    loaded: "Loaded",
    cached: "Cached",
    loading: "Loading",
    /** Only part of it has been downloaded. */
    partial: "Partial",
    retry: "Retry",
    /** Not downloaded yet: the first use downloads it. */
    firstUse: "First use",
    browseAll: "Browse all desktop models",
  },

  /** Ready-made sets of models, installed with one button. */
  packs: {
    title: "Packs",
    intro:
      "One model each for sound effects, music and voice, picked for this machine. Commercial-use licences only; the list below has the rest.",
    hide: "Hide packs",
    show: "Show packs",
    tiers: {
      fast: {
        name: "Fast",
        blurb: "The lightest model for each: quick renders, runs on small GPUs and on the CPU.",
      },
      balanced: { name: "Balanced", blurb: "What first-run setup would pick for this machine." },
      quality: { name: "Quality", blurb: "The heaviest model for each that still fits your GPU." },
      max: {
        name: "Max",
        blurb: "The heaviest model for each, whether or not it fits. For a bigger card, or patience.",
      },
    },
    /** What each model in a pack is for. */
    intents: { sfx: "Sound effects", music: "Music", voice: "Voice" },
    allHere: "Everything in this pack is already on this machine.",
    downloadSize: "About {size} GB to download.",
    downloadSizeOverBudget: "About {size} GB to download. Some of it is more than your GPU holds.",
    /** On the button when there is nothing left to install. */
    installed: "Installed",
    /** Button. */
    install: { one: "Install {count} model", other: "Install {count} models" } as Plural,
  },

  /** The prompt assistant's own downloads, at the foot of the page. */
  assistant: {
    title: "Prompt assistant",
    intro:
      "A small local model that rewrites terse prompts into ones the sound models respond to. Off by default — turn it on and pick a mode in Settings.",
    /** The program that runs the assistant's model. */
    engine: "Engine",
    engineMissing: "Runs the model — install this first.",
    /** Button. */
    install: "Install",
    /** Tag on a model. */
    recommended: "Recommended",
    /** Tag on the model in use. */
    active: "Active",
    /** Button: make this the model in use. */
    use: "Use",
  },

  detail: {
    label: "Details for {model}",
    close: "Close details",
    /** Tag on a model. */
    unverified: "Unverified",
    unverifiedTitle:
      "Nobody has generated a sound with this model through Mirli yet: defaults and even the licence may be unconfirmed.",
    catalogNote:
      "An extra model run through the audio.cpp runtime. Add it to your list, then download it the same way as the rest.",
    /** Button: makes a short sound to check that the model works. */
    selfTest: "Self-test",
    testing: "Testing…",
    /** `{rendered}` and `{elapsed}` are seconds; `{device}` is a GPU or CPU name. */
    selfTestPassed:
      "Rendered {rendered}s of audio in {elapsed}s on {device}, including any load. Nothing was saved.",
    selfTestFailed: "The self-test failed on {device}: {error}",
    selfTestFailedUnknown: "The self-test failed on {device}: unknown error",
    /** Fills `{device}` when the test never reached one. */
    unknownDevice: "unknown",
    selfTestNotStarted: "The self-test could not start.",
    downloadFailed: "The download failed.",
    /** Under a failed download: what was being done, and when. */
    downloadingModel: "Downloading {model}",
    downloadingModelAt: "Downloading {model}, {date}",
    incomplete:
      "The download did not finish, so these weights can’t be used. Repair downloads what is missing; what is already on disk is kept.",
    /** Hugging Face asks for these two steps before some downloads. */
    gated:
      "This is a gated repository. Downloading needs <em>both</em> steps: a token alone is not enough, and missing either one fails with a 403.",
    gatedAccept: "Accept the licence on <repo>{repo}</repo> with the same Hugging Face account.",
    gatedToken: "Add a read access token in <settings>Settings</settings>.",
    gatedTokenDone: "Access token added in <settings>Settings</settings>: done.",
    needsNewerRuntime: "Needs audio.cpp {version} or newer.",
    needsNewerRuntimeUnknown: "Needs a newer version of audio.cpp.",
    needsRuntime:
      "The weights are downloaded, but the audio.cpp runtime that runs {model} isn’t installed yet. It is a one-off download that every model shares.",
    needsVirtualenv: "{model} needs its own virtualenv, so Mirli can't install it automatically.",
    setupGuide: "See <guide>the setup guide</guide>.",
    /** Section headings. */
    licence: "Licence",
    specs: "Specs",
    settings: "Settings it accepts",
    files: "Files",
    vramEstimate: "VRAM estimate",
    maxDuration: "Max duration",
    sampleRate: "Sample rate",
    /** Audio channels: stereo or mono. */
    channels: "Channels",
    stereo: "Stereo",
    mono: "Mono",
    endpointNote: "Edit or remove this endpoint in Settings → Endpoints.",
    /** Button. */
    deleteWeights: "Delete weights",
    /** Button. */
    removeFromList: "Remove from list",
    nonCommercialTitle: "This model forbids commercial use",
    /** `{license}` is the licence's name. */
    nonCommercialBody:
      "{model} is released under <license>{license}</license>, which does not permit commercial use. Audio you generate with it must not be shipped in a product, a client project, or anything monetised.",
    /** Button. */
    nonCommercialConfirm: "I understand, download anyway",
    deleteTitle: "Delete cached weights?",
    deleteBody: "The weights for {model} will be removed from disk. You can download them again later.",
  },

  runtime: {
    /** Names the box, for screen readers. */
    label: "audio.cpp runtime",
    updateLabel: "audio.cpp runtime update",
    installing: "Installing the audio.cpp runtime",
    updating: "Updating the audio.cpp runtime",
    /** Buttons. */
    install: "Install runtime",
    update: "Update runtime",
    installFailed: "The install failed.",
    downloadsOff: "This server doesn’t allow downloads, so whoever runs it has to install audio.cpp.",
    /** `<env>` is the name of a setting, left as it is; `{path}` is a file path. */
    badOverride:
      "<env>MIRLI_AUDIOCPP_BIN</env> is set to <path>{path}</path>, but there is no file there, so no model can run. Fix the path, or unset it and restart Mirli to have Mirli install its own copy.",
    missing: "The audio.cpp runtime isn't installed yet",
    missingBody:
      "Every model here runs on it. Downloading a model installs it first, or install it now: it is a one-off download that every model shares.",
    available: "audio.cpp {version} available",
    modelsNeedNewer: "Some models need a newer audio.cpp",
    installedVersion: "Installed: {version}",
    /** `{models}` is a list of model names. */
    neededBy: "Needed by {models}",
    neededByMore: "Needed by {models} and {count} more",
  },

  /** Why a model cannot make a sound, shown on a request that was refused. */
  notReady: {
    notInstalled: "{model} isn't installed yet. Download it from Models before generating.",
    runtimeOutdated: "{model} needs audio.cpp {version} or newer. Update the runtime from Models.",
    runtimeOutdatedUnknown:
      "{model} needs a newer version of audio.cpp. Update the runtime from Models.",
    /** `{packages}` is a list of software package names. */
    needsPackages: "{model} needs {packages} installed. See Models for the install command.",
    runtimeMissing: "{model} is missing its runtime. See Models for the install command.",
    downloading:
      "{model} is still downloading its weights. Generate will be available once that finishes.",
    incomplete:
      "{model}'s download did not finish, so its weights can't be used. Repair it from Models; what is already there is kept.",
    error: "{model} is in an error state and can't generate right now.",
    unknown: "{model} isn't ready to generate.",
  },

  /** Why the Generate button is off: one sentence, and often a link that fixes it. */
  blocker: {
    loadingModels: "Loading the model list.",
    noModel: "No model chosen yet.",
    noModelLink: "Choose one in Models",
    browserNotLoaded: "Load this model to start creating.",
    notInstalled: "{model} isn't installed: its weights need downloading before it can run.",
    notInstalledLink: "Download it in Models",
    runtimeOutdated: "{model} needs audio.cpp {version} or newer.",
    runtimeOutdatedUnknown: "{model} needs a newer version of audio.cpp.",
    runtimeOutdatedLink: "Update the runtime in Models",
    /** `{packages}` is a list of software package names. */
    needsPackages:
      "{model} is downloaded, but this server has no runtime for it (needs {packages}).",
    runtimeMissing: "{model} is downloaded, but this server has no runtime for it.",
    runtimeMissingLink: "See the install command in Models",
    browserLoading: "The model is loading in your browser.",
    downloading: "{model} is still downloading. Generate unlocks when it finishes.",
    downloadingLink: "Watch progress in Models",
    browserPartial: "Partially loaded. Open the model selector to resume.",
    incomplete:
      "{model}'s download did not finish, so its weights can't be used yet. What is already there is kept.",
    incompleteLink: "Repair it in Models",
    browserError:
      "Couldn’t load this model. Open the model selector to retry or choose another.",
    error: "{model} is in an error state and can't generate right now.",
    openModels: "Open Models",
    /** What the model cannot do to an existing sound: make it longer, re-record it in another style, or redo one part. */
    cannotEdit: {
      extend: "{model} can't extend a sound. Pick a model that can.",
      cover: "{model} can't cover a sound. Pick a model that can.",
      repaint: "{model} can't repaint a sound. Pick a model that can.",
    },
    cannotEditLink: "Compare models",
    extendTooShort: "Extending needs a duration longer than the source's {seconds}s.",
    loopTooShort: "A loop needs at least {seconds}s.",
    emptySpeech: "Type what the voice should say.",
    emptySound: "Describe the sound to make.",
  },
});

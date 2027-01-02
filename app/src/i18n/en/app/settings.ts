import { area } from "../../messages";
import type { Plural } from "../../format";

/** The Settings page (`#/settings`): its rows, its panels and its folder picker. */
export const settingsText = area("settings", {
  /** The cards the page is divided into, in the side menu and as headings. */
  groups: {
    sound: {
      title: "Sound & files",
      description: "How you hear audio here, and what every generated file is like.",
    },
    performance: {
      title: "Performance",
      description: "Where generation runs and how long it holds onto memory.",
    },
    models: {
      title: "Models & engines",
      description: "Where models come from: audio.cpp, your own servers, Hugging Face.",
    },
    helpers: {
      title: "Prompt assistant & artwork",
      description: "Optional helper models. Both are off by default.",
    },
    home: {
      title: "Home Assistant",
      description: "Speech for Home Assistant and other Wyoming clients. Off by default.",
    },
    setup: {
      title: "Setup",
      description: "Where sounds are made: with models on this computer, or only with models that run elsewhere.",
    },
    storage: {
      title: "Storage",
      description: "Where sounds, weights and the index live on disk.",
    },
    interface: {
      title: "Interface",
      description: "Kept in this browser, not on the server.",
    },
    privacy: {
      title: "Updates & telemetry",
      description: "Everything that can leave this machine, and how to stop it.",
    },
    danger: {
      title: "Reset",
      description: "One-way actions. Each asks before it does anything.",
    },
  },

  /** One entry per row: its name, and the line under it. Search reads both. */
  settings: {
    "setup-simple": {
      label: "Simple setup",
      description:
        "Only models that run elsewhere: a server you run or a hosted API. Nothing to download, and the settings for running models here are hidden.",
    },
    "setup-include-local": {
      label: "Also use models on this computer",
      description: "In the simple setup, offer the models already installed here too.",
    },
    "output-device": {
      label: "Playback device",
      description: "Where Mirli plays audio. Previews only; generated files are unchanged.",
    },
    "output-format": {
      label: "File format",
      description: "WAV keeps full quality. MP3, OGG and Opus need ffmpeg.",
    },
    normalize: {
      label: "Normalise loudness",
      description: "Bring every sound to a consistent integrated loudness, in LUFS.",
    },
    "trim-silence": {
      label: "Trim silence",
      description: "Strip leading and trailing silence from generated audio.",
    },
    "read-numbers": {
      label: "Numbers in speech",
      /** "Auto" is the option `sound.numbersAuto`. */
      description: "Say numbers, dates, money and units as English words. Auto skips models that do it themselves.",
    },
    pronunciation: {
      label: "Pronunciation",
      description: "How names and words are said, except in calls. A book's own rules come first.",
    },
    device: {
      label: "Compute device",
      /** "Auto" is the option `performance.auto`. */
      description: "Where generation runs. Auto picks the fastest available.",
    },
    "auto-unload": {
      label: "Auto-unload model",
      description: "Free VRAM after this many idle minutes. 0 keeps the model resident.",
    },
    "audiocpp-mode": {
      label: "Audio engine",
      /** "Local" and "External" are the options in `modes`. */
      description: "Local uses the runtime Mirli manages; External uses your own audio.cpp.",
    },
    "models-dir": {
      label: "Models folder",
      description: "Where model weights live. Editable in External mode, to share one set of weights.",
    },
    endpoints: {
      label: "Custom endpoints",
      description:
        "Send generation to a server you run, or to a provider with your own key. Each shows up in the model pickers.",
    },
    "hf-token": {
      label: "Hugging Face token",
      description: "Needed for gated repositories. Write-only: never shown again once saved.",
    },
    "hf-endpoint": {
      label: "Download mirror",
      description: "For networks that block huggingface.co. Empty uses Hugging Face.",
    },
    "llm-mode": {
      label: "Prompt assistant",
      description: "A small model that rewrites terse prompts into descriptive ones.",
    },
    artwork: {
      label: "Artwork",
      description: "Cover art for music and avatars for voices, drawn by a small local image model.",
    },
    "data-dir": {
      label: "Data directory",
      description: "The open profile's folder. Set the install root with MIRLI_DATA_DIR.",
    },
    "sounds-dir": {
      label: "Sounds folder",
      description:
        "Where generated audio is written. Existing sounds move across, so not while something is generating.",
    },
    "weights-dir": {
      label: "Model weights",
      /** "Models folder" is the row `models-dir`. */
      description: "Shared by every profile, and the largest thing here. Changed under Models folder.",
    },
    language: {
      label: "Language",
      description: "Follows your system until you pick one.",
    },
    "sidebar-keep": {
      label: "Keep the sidebar open in the studio",
      description:
        "Off: on studio, Music and Voice Lab pages the navigation folds to an icon rail so the timeline gets the width.",
    },
    background: {
      label: "Background",
      /** Smoke, Liquid, Gradient, Pixel and None are the options in `interface.backgrounds`. */
      description:
        "What moves behind the panels. Smoke drifts in from a corner and your pointer blows it away; Liquid is warm colour you can stir; Gradient is a quiet wash of the accent from the corners; Pixel is a grid of soft lights that shows the spectrum of what is playing. None keeps the plain ground.",
    },
    "background-reactive": {
      label: "Reactive background",
      description: "The pointer pushes the background and whatever is playing moves it. Off, it just drifts on its own.",
    },
    wyoming: {
      label: "Wyoming server",
      description: "Text to speech and speech to text. No password: anything that can reach the port can use it.",
    },
    "wyoming-lan": {
      label: "Allow other devices",
      description: "Any device on your network, without a password. Off: this computer only.",
    },
    "wyoming-port": {
      label: "Port",
      description: "1024 to 65535.",
    },
    "update-check": {
      label: "Check for updates",
      description: "Ask once a day whether a newer version is out.",
    },
    "otel-endpoint": {
      label: "MCP telemetry",
      description: "Export agent tool calls as OpenTelemetry traces and metrics to your own collector.",
    },
    "clear-hf-token": {
      label: "Clear Hugging Face token",
      description: "Removes the saved token. Gated downloads stop working until you add one again.",
    },
    "rerun-setup": {
      label: "Run first-run setup again",
      description: "Walks through the model picks again. It only opens on its own when no models are installed.",
    },
  },

  /** The page around the rows: heading, search box, and what each row says about itself. */
  page: {
    title: "Settings",
    subtitle: "Stored locally alongside your sounds. Changes save as you make them.",
    loadFailed: "Could not load settings",
    saveFailed: "Could not save settings",
    /** Screen-reader name of the side menu. */
    groupsNav: "Settings groups",
    search: "Search settings",
    /** Screen-reader name of the menu that replaces the side menu on narrow windows. */
    jumpToGroup: "Jump to group",
    /** Under the search box: "3 settings in 2 groups". {groups} is `groupCount`. */
    found: { one: "{count} setting in {groups}", other: "{count} settings in {groups}" } as Plural,
    groupCount: { one: "{count} group", other: "{count} groups" } as Plural,
    noMatch: "No settings match “{query}”",
    /** Pick example words that find something in your translation of the rows above. */
    noMatchHint: "Try a shorter word, like “gpu”, “folder” or “token”.",
    /** Beside a row for two seconds after its change is stored. */
    saved: "Saved",
    /** Beside a row whose value is not the default. */
    changed: "Changed",
    changedTitle: "Differs from the default",
    /** {setting} is the row's name. */
    resetSetting: "Reset {setting} to default",
    reset: "Reset to default",
  },

  /** Where a helper or engine runs: options in several menus. */
  modes: {
    off: "Off",
    /** Mirli installs it and runs it on this computer. */
    local: "Local",
    /** One the user already runs. */
    external: "External",
  },

  /** Form words that more than one panel uses. */
  form: {
    baseUrl: "Base URL",
    apiKeyOptional: "API key (optional)",
    replaceKey: "Replace saved key",
    keyNotNeeded: "Most local servers don't need one",
    /** {name} is a program such as Ollama or Automatic1111, {url} its address. */
    detected: "<name>{name}</name> is already running at <url>{url}</url>.",
    /** Button: switch to the server that was found running. */
    useIt: "Use it",
  },

  /** The "Home Assistant" panel. */
  home: {
    address: "Address",
  },

  sound: {
    targetLoudness: "Target loudness in LUFS",
    numbersAuto: "Auto",
    numbersOn: "On",
    numbersOff: "Off",
  },

  /** The "Playback device" panel. */
  output: {
    description: "Where Mirli plays audio. This affects previews only — generated files are unchanged.",
    unsupported:
      "This browser can't choose an output device, so playback follows your system default. Chrome and Edge support it.",
    /** Label of the speaker menu. */
    output: "Output",
    systemDefault: "System default",
    /** A speaker the browser gives no name for. */
    unnamed: "Unnamed output",
    refresh: "Refresh device list",
    /** <show> is a button. */
    labelsHidden:
      "Your browser hides device names until you grant a media permission once. <show>Show device names</show>. Nothing is recorded; the microphone is released immediately.",
    permissionDenied: "Permission denied — device names stay hidden",
    playTest: "Play test tone",
    playing: "Playing…",
    testHint: "A 1-second tone. Confirms sound actually leaves this device.",
    testPlayed: "Test tone played",
    testPlayedDetail: "This output works. If you heard nothing, check the volume.",
    testSilent: "This output is not producing sound",
    testSilentDetail:
      "Playback started but never advanced — the device accepted the audio and stopped. This usually means a headset that is powered off or disconnected. Pick another output.",
    testFailed: "Could not play the test tone",
  },

  performance: {
    /** Menu option: let Mirli choose the device. */
    auto: "Auto",
    gpuFound: "GPU detected: {name}",
    noGpu: "No GPU detected — falling back to CPU.",
    /** {device} is "cuda", "mps" or "cpu". */
    runningOn: "Running on <device>{device}</device>.",
    /** {requested} is "CUDA" or "MPS". */
    runningOnFallback:
      "Running on <device>{device}</device> — {requested} was requested but isn't available, so this fell back to CPU.",
    /** Minutes, beside a number field. */
    minutes: "min",
  },

  models: {
    /** Which audio.cpp program is in use. {backend} is "cuda", "vulkan", "cpu"… <b> is brighter text. */
    using: {
      managed: {
        plain: "Using <b>the managed runtime {version}</b>.",
        backend: "Using <b>the managed runtime {version}</b> on the {backend} backend.",
      },
      env: {
        plain: "Using <b>your own binary (MIRLI_AUDIOCPP_BIN)</b>.",
        backend: "Using <b>your own binary (MIRLI_AUDIOCPP_BIN)</b> on the {backend} backend.",
        version: "Using <b>your own binary (MIRLI_AUDIOCPP_BIN), version {version}</b>.",
        versionBackend: "Using <b>your own binary (MIRLI_AUDIOCPP_BIN), version {version}</b> on the {backend} backend.",
      },
      path: {
        plain: "Using <b>an audiocpp_cli found on your PATH</b>.",
        backend: "Using <b>an audiocpp_cli found on your PATH</b> on the {backend} backend.",
        version: "Using <b>an audiocpp_cli found on your PATH, version {version}</b>.",
        versionBackend: "Using <b>an audiocpp_cli found on your PATH, version {version}</b> on the {backend} backend.",
      },
    },
    overrideMissing:
      "No audio.cpp runtime found: MIRLI_AUDIOCPP_BIN is set to <path>{path}</path>, but there is no file there. Fix the path, or unset it to have Mirli install its own copy.",
    noRuntime: "No audio.cpp runtime found. A model’s first download installs it, or install it now.",
    /** A newer runtime: "0.4.2 available". */
    versionAvailable: "{version} available",
    folderExternal:
      "Point this at your audio.cpp models folder and both apps see the same downloads. Empty goes back to the default.",
    folderManaged:
      "Managed by Mirli. Switch the audio engine to External to share a folder with an audio.cpp you already run.",
    tokenSaved: "A token is saved.",
    noToken: "No token saved.",
    replaceToken: "Replace saved token",
    saveToken: "Save token",
  },

  /** The "Prompt assistant" row. */
  assistant: {
    modesHint:
      "Local runs a small model Mirli manages; External points at your own OpenAI-compatible server (Ollama, LM Studio, …).",
    /** `form.detected`, when the program has models loaded. */
    detectedModels: {
      one: "<name>{name}</name> is already running at <url>{url}</url> with {count} model loaded.",
      other: "<name>{name}</name> is already running at <url>{url}</url> with {count} models loaded.",
    } as Plural,
    using: "Using {model}.",
    /** <link> goes to the Models page. */
    install: "Install the engine and a model from the <link>Models page</link>.",
    modelName: "Model name",
    apiKeySaved: "API key (optional) · <note>a key is saved</note>",
    apiKeyNone: "API key (optional) · <note>no key saved</note>",
  },

  /** The "Artwork" panel. */
  artwork: {
    description:
      "Cover art for music you generate, and avatars for saved voices, drawn locally by a small image model. Off by default — nothing is downloaded until you turn it on. Stem instrument icons are drawn by the app itself and need none of this.",
    mode: "Mode",
    modeHint:
      "Local runs an image model Mirli installs; External points at a server you already run (Automatic1111, ComfyUI's API, anything OpenAI-compatible).",
    /** `form.detected`, when the program has checkpoints (image model files). */
    detectedCheckpoints: {
      one: "<name>{name}</name> is already running at <url>{url}</url> with {count} checkpoint.",
      other: "<name>{name}</name> is already running at <url>{url}</url> with {count} checkpoints.",
    } as Plural,
    /** The program that runs the image model. */
    engine: "Engine",
    engineOwnBuild: "sd-server (your own build)",
    engineAbout: "stable-diffusion.cpp — one native binary, no Python.",
    installed: "Installed",
    /** Button. */
    install: "Install",
    installing: "Installing…",
    model: "Model",
    api: "API",
    apiHint:
      "There is no common image API the way there is for chat, so this can't be detected from the URL.",
    openaiCompatible: "OpenAI-compatible",
    checkpoint: "Checkpoint (optional)",
    checkpointPlaceholder: "Leave empty to use whatever it has loaded",
    keySaved: "A key is saved.",
    noKey: "No key saved.",
    auto: "Draw covers automatically",
    autoHint:
      "Queue a cover after each music render. Off by default: the image model wants the same VRAM the audio model is holding, so this runs after your audio is finished, never before it.",
    /** In place of a download size: the user supplied the files. */
    onDisk: "already on your disk",
    /** {size} is the total, "11.6 GB". */
    sizeAcross: { one: "{size} across {count} file", other: "{size} across {count} files" } as Plural,
    /** Tag on a model the user added. */
    custom: "Custom",
    /** Tag on the suggested model. */
    recommended: "Recommended",
    filesNotFound: "Files not found",
    /** Button. */
    download: "Download",
    /** The model in use. */
    active: "Active",
    /** Button: make this model the one in use. */
    use: "Use",
    /** {name} is a model. */
    deleteModel: "Delete {name}",
  },

  /** The "Custom endpoints" panel, and the form that adds or edits one. */
  endpoints: {
    description:
      "Send generation to a server you already run — LocalAI, an OpenAI-compatible speech server, a gateway — or to a provider such as ElevenLabs or fal with your own key, instead of running the model here. Each endpoint appears in the model pickers alongside your local models.",
    none: "No endpoints yet.",
    /** What an endpoint makes. */
    tasks: {
      sfx: "Sound effects",
      music: "Music",
      speech: "Speech",
    },
    /** Tag: the address is outside the local network. */
    offNetwork: "Off-network",
    /** {name} is an endpoint, in these four. */
    enable: "Enable {name}",
    disable: "Disable {name}",
    edit: "Edit {name}",
    remove: "Delete {name}",
    removedDetail: "Sounds already made with it stay in the library.",
    /** Button. */
    add: "Add endpoint",
    addTitle: "Add an endpoint",
    about:
      "Mirli POSTs the body below to the URL and expects audio back, or JSON holding the audio or a link to it. WAV is read directly; MP3, FLAC and other formats need ffmpeg on this machine.",
    /** Label of the preset menu. */
    startFrom: "Start from",
    pickPreset: "Pick a preset (optional)",
    /** Headings in the preset menu. */
    presetGroups: {
      own: "A server you run",
      hosted: "Your account with a provider (billed by them)",
    },
    apiDocs: "API docs",
    /** {host} is the provider's address. "Test" is the button `test`. */
    billed:
      "This uses your own account with {host}. They charge you for each render, including Test. Mirli takes no cut and never sees the bill. <link>Their prices</link>",
    name: "Name",
    usedFor: "Used for",
    id: "Id",
    idTaken: "Another endpoint already has this id.",
    idInvalid: "Lower-case letters, digits and hyphens only.",
    idHint: "Sounds made with it record the model as endpoint:{id}. Fixed once saved.",
    url: "URL",
    outside:
      "<host>{host}</host> is outside this machine and your local network. Prompts, lyrics and voice clips you use with this endpoint are sent there, and what that service keeps or charges is up to it.",
    keySaved: "A key is saved. Leave this blank to keep it.",
    /** The HTTP header the key travels in: "Sent as Authorization: Bearer …". */
    keySentAs: "Sent as {header}: {prefix}…",
    keyHeader: "Key header",
    /** Label: text put in front of the key. */
    beforeKey: "Before the key",
    /** Placeholder of that field when it is empty. */
    beforeKeyNothing: "Nothing",
    bodyTemplate: "Body template",
    variables: "Variables — a field that comes out empty is left out of the request",
    longestClip: "Longest clip (seconds)",
    responsePath: "Response path (JSON only)",
    responsePathPlaceholder: "Blank when the response is the audio",
    responsePathTitle: "Where the base64 audio, or a link to the audio file, sits in a JSON answer",
    voices: "Voices",
    /** Keep {{voice}} exactly as written: it is code. */
    voicesHint: "Comma-separated; the first is the default. Filled into {{voice}}.",
    showInPickers: "Show in the model pickers",
    /** Button: try the endpoint. */
    test: "Test",
    testedMono: "Got {seconds}s of audio at {khz} kHz, mono.",
    testedChannels: {
      one: "Got {seconds}s of audio at {khz} kHz, {count} channel.",
      other: "Got {seconds}s of audio at {khz} kHz, {count} channels.",
    } as Plural,
  },

  storage: {
    copyDataDir: "Copy data directory path",
    copyFailed: "Could not copy to the clipboard",
    profilesHint:
      "Switch profiles from the chip in the header to point the app at a different library. Downloaded models and runtimes live in the install root and are shared by every profile.",
    /** Button: open the folder picker. */
    browse: "Browse",
    soundsPickerHint:
      "Folders on the machine running Mirli — that is where the audio is written. Anything you pick is created if it does not exist yet.",
    /** Link. "Models folder" is the row `models-dir`. */
    changeWeights: "Change it under Models folder",
  },

  /** The dialog that picks a folder. */
  folder: {
    title: "Choose a folder",
    /** Button: the user's home folder. */
    home: "Home",
    /** Button: one folder up. */
    up: "Up",
    upLabel: "Go to the parent folder",
    readFailed: "Could not read that folder",
    empty: "No folders in here — pick it as it is, or type a name below to create one inside it.",
    /** Label of the path field. */
    folder: "Folder",
    notWritable: "The server may not be able to write here.",
    use: "Use this folder",
    /** {parent} is a path. */
    newIn: "New folder in {parent}",
    /** Tooltip of the button `add`. {path} is the folder it would make. */
    usePath: "Use {path}",
    add: "Add",
  },

  interface: {
    /** First option of the language menu. {language} is the system's, in its own name. */
    languageSystem: "System ({language})",
    /** Beside the language menu, while some pages in that language are still English. */
    languagePartial: "Partly translated",
    languageFailed: "Could not change the language",
    /** What moves behind the panels. */
    backgrounds: {
      smoke: "Smoke",
      liquid: "Liquid",
      gradient: "Gradient",
      pixel: "Pixel",
      none: "None",
    },
  },

  /** The "Check for updates" panel. */
  updates: {
    title: "Updates",
    /** Switch, desktop app only. */
    automatic: "Install updates automatically",
    forcedOff: "Turned off by MIRLI_UPDATE_CHECK=0 in this server's environment.",
    onByDefault: "On by default. Turn it off and Mirli sends nothing at all.",
    /** {host} is mirli.app. */
    sends:
      "<b>What it sends.</b> One request to <code>{host}</code> with two values: the version you are running ({version}) and your platform, for example <code>win32-x64</code>. No account, no install ID, no cookies and nothing about your sounds, prompts or files. The answer names the newest version. While this is on, Mirli also asks every 15 minutes for the project's GitHub star count, for the star button in the top bar; that request carries nothing and is not counted.",
    keeps:
      "<b>What the project keeps.</b> A count per day, per version and platform, which tells us roughly how many copies are running and which versions. As with any web request, the server can see your IP address; it is not stored. A restart does not send a second request the same day.",
    available: "Mirli {latest} is available. You have {current}.",
    seeChanges: "See what changed",
    latest: "You are on the latest version ({current}).",
    failed: "The last check did not go through.",
    never: "Not checked yet.",
    /** {when} is a relative time: "5m ago". */
    checked: "Checked {when}.",
    /** Button. */
    checkNow: "Check now",
    checking: "Checking…",
  },

  /** The "MCP telemetry" row. */
  telemetry: {
    endpoint: "OTLP/HTTP collector endpoint",
    /** <link> goes to the Agents page. */
    about:
      "Traces go to <code>/v1/traces</code>, metrics to <code>/v1/metrics</code> (Jaeger, Tempo, Honeycomb and the OTel Collector all speak this). The call log itself is on the <link>Agents</link> page.",
    exporting: "Exporting to <code>{endpoint}</code>",
    exportingEnv: "Exporting to <code>{endpoint}</code> (from OTEL_EXPORTER_OTLP_ENDPOINT)",
    off: "Not exporting — set an endpoint to turn this on.",
    envWins:
      "OTEL_EXPORTER_OTLP_ENDPOINT is set in the server's environment, which takes priority over this field.",
  },

  /** The "Reset" card: its buttons, and the toasts after them. */
  danger: {
    tokenCleared: "Cleared the Hugging Face token",
    tokenClearedDetail: "Downloads from gated repositories fail until you save one again.",
    tokenClearFailed: "Could not clear the token",
    setupWillRun: "Setup will run again",
    setupWillRunDetail: "It opens by itself only when no models are installed.",
    clearToken: "Clear token",
    runSetup: "Run setup again",
    /** When first-run setup was finished. {date} is a short date. */
    completed: "Completed {date}.",
    notCompleted: "Not completed yet.",
  },
});

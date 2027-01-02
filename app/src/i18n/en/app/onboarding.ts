import { area } from "../../messages";

/** First-run setup: the dialog a fresh install opens with. */
export const onboardingText = area("onboarding", {
  title: "Set up Mirli",
  introSimple: "Nothing to download: choose where renders should go.",
  introFull: "A few questions, then it downloads in the background.",
  /** The names of the steps, in a row across the top. */
  steps: {
    where: "Where it runs",
    connect: "Connect",
    intent: "What you make",
    licence: "Licence",
    models: "Models",
    extras: "Extras",
  },
  /** Buttons. */
  skip: "Skip setup",
  start: "Start",
  installAndStart: "Install and start",
  startWithNothing: "Start with nothing",
  /** Toast once setup closes, with a button that opens the Models page. */
  downloading: "Downloading in the background",
  downloadingHint: "Track progress on the Models page.",
  openModels: "Models",

  /** Where it runs. The two cards are "On this computer" and "Elsewhere". */
  where: {
    intro: "Mirli can run models on this computer, or send each render to models that run somewhere else.",
    /** `{gpu}` is the graphics card's name. */
    foundGpu: "We found {gpu}.",
    foundGpuWithMemory: "We found {gpu} with {gb} GB of video memory.",
    here: "On this computer",
    hereSuggested: "On this computer (suggested)",
    hereHint: "Free and private. Downloads models of 1 to 10 GB and needs a capable graphics card.",
    elsewhere: "Elsewhere",
    elsewhereSuggested: "Elsewhere (suggested)",
    elsewhereHint:
      "Nothing to download, works on any computer. Use a server you run or a hosted API with your own key.",
    /** `{option}` is the name of another service the app can use. */
    elsewhereHintWith:
      "Nothing to download, works on any computer. Use a server you run, a hosted API with your own key or {option}.",
    changeLater: "You can change this any time in Settings → Setup.",
  },

  /** Connect. An endpoint is the address of a server that makes the sounds. */
  connect: {
    add: "Add an endpoint",
    /** The same heading when other choices are listed above it. */
    orAdd: "Or add an endpoint",
    hint: "Point Mirli at a server you run, or at a hosted API such as ElevenLabs or fal with your own key. The provider bills you for each render. Your prompts go to that service.",
    /** Button. */
    setUp: "Set up an endpoint",
  },

  /** What you make. */
  intent: {
    intro:
      "Mirli runs 46 open-weight models on your own machine, and none of them are on your disk yet. Pick what you are here to make and we will install one model for each — you can add the rest later.",
    many: "Pick as many as you like.",
    labels: { sfx: "Sound effects", music: "Music", voice: "Speech & voices" },
    hints: {
      sfx: "Foley, impacts, UI clicks, ambience",
      music: "Instrumental tracks, loops, songs with vocals",
      voice: "Narration, character lines, cloned voices",
    },
  },

  /** Licence. */
  usage: {
    intro:
      "Models here come with different licences — some of them forbid selling what they produce. Tell us once and we will only recommend models that fit.",
    personal: "Personal projects",
    personalHint: "Learning, experiments, things you are not selling. Every model is on the table.",
    commercial: "Something I'll sell or ship",
    commercialHint: "A game, a client's video, anything commercial. We will skip the models that forbid it.",
    note: "This only steers what we suggest — you can still install anything from the Models page later.",
  },

  /** Models: one suggested model for each thing picked before. */
  models: {
    intro:
      "One model each, chosen for your licence answer and your hardware. They download in the background — you can close this and start looking around.",
    /** `{gpu}` is the graphics card's name. */
    hardwareGpu: "{gpu} · {gb} GB VRAM — picks are sized to fit it.",
    /** `{device}` is a code such as CPU. */
    hardwareOther: "Running on {device} — picks are sized for the lightest option.",
    /** The switch on each row, for screen readers. */
    install: {
      sfx: "Install a sound effects model",
      music: "Install a music model",
      voice: "Install a speech & voices model",
    },
    /** The menu of other models on each row, for screen readers. */
    model: "Model",
    noneFit: "Nothing in the catalog fits that answer right now. The Models page lists everything, with its licence.",
    /** Why a model was picked, under its name. */
    reasons: {
      installed: "Already on your machine — nothing to download.",
      /** `{licence}` is the licence's name, such as Apache 2.0. */
      licence: "{licence} — you can sell what you make with it.",
      lightest: "The lightest option here, so it runs without a GPU.",
      fitsNamed: "About {gb} GB of VRAM — comfortable on your {gpu}.",
      fits: "About {gb} GB of VRAM — comfortable on your GPU.",
    },
  },

  /** Extras: two optional downloads, each with a switch. */
  extras: {
    intro:
      "Two things Mirli can do that need one more download each. Both are optional, and both run locally like everything else.",
    assistant: "Prompt assistant",
    assistantHint:
      "Turns “scary sound” into the kind of prompt these models actually respond to, writes lyrics, and answers in the studio chat.",
    artwork: "Artwork",
    artworkHint:
      "Cover art for the tracks you make and avatars for the voices you save, drawn by a small local image model.",
    downloaded: "Already downloaded",
    /** `{size}` is a file size, such as 1.2 GB. */
    downloads: "Downloads {size}",
    extraDownload: "Extra download",
    later: "You can turn either of these on later in Settings.",
  },
});

/** What every translated page shares: the nav, the rail, the panel bar and the download button. */
export default {
  nav: {
    create: "Create",
    developers: "Developers",
    sfx: { label: "Sound effects", blurb: "Foley, impacts, UI and ambience from a prompt." },
    music: { label: "Music", blurb: "Instrumentals and sung tracks, with the prompt behind each." },
    voices: { label: "Voices", blurb: "Narration and dialogue from cloned or designed voices." },
    audiobooks: { label: "Audiobooks", blurb: "A manuscript to a cast, checked, exported audiobook." },
    forAgents: {
      label: "For AI agents",
      blurb: "Install, MCP config, every tool and the API on one page.",
    },
    models: { label: "Models", blurb: "Every open model it runs, with its licence." },
    mcp: { label: "MCP", blurb: "Let Claude Code or Cursor make sound for you." },
    docs: { label: "Docs", blurb: "Install, the API, and how each part works." },
    studio: "Studio",
    blog: "Blog",
    explore: "Explore",
    library: "Library",
    press: "Press",
    download: "Download",
    cloud: "Mirli Cloud",
    waitlist: "Waitlist",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    primary: "Primary",
  },
  rail: {
    home: "Mirli home",
    downloadMirli: "Download Mirli",
    theme: "Theme",
  },
  panel: {
    back: "Back",
    forward: "Forward",
    breadcrumb: "Breadcrumb",
    reference: "Reference",
  },
  language: {
    label: "Language",
    /** Shown on a page that has no translation yet. */
    englishOnly: "This page is in English.",
  },
  downloadCta: {
    downloadFor: "Download for {os}",
    download: "Download",
    allPlatforms: "Windows, macOS, Linux",
    otherPlatforms: "other platforms",
    pickPlatform: "pick a platform",
    yourSystem: "Your system",
    downloadForLabel: "Download for {platform}",
    linux:
      "On Linux, get the AppImage or .deb from the <latest>latest release</latest>. Older builds are on the <releases>releases page</releases>.",
  },
  /** `PLATFORMS` in lib/installers.ts, by id. */
  platforms: {
    windows: { label: "Windows", short: "Windows", detail: "Windows 10 and 11, x64" },
    "mac-arm": { label: "macOS", short: "Mac", detail: "Apple silicon, M1 and later" },
    "mac-intel": { label: "macOS Intel", short: "Intel Mac", detail: "Older Macs, x64" },
  },
  /**
   * The titles of the example renders in content/examples.ts, by id. The
   * prompts and the words a voice reads stay in English: they are what was
   * actually typed and what the audio actually says.
   */
  examples: {
    "door-heavy-vault": "Vault door",
    "laser-plasma-bolt": "Plasma bolt",
    "gameover-sad-trombone": "Sad trombone",
    "chip-impact": "Crate drop",
    "chip-footsteps": "Boots on gravel",
    "chip-machinery": "Freight lift",
    "chip-ambience": "Rain on a tin roof",
    "chip-ui": "Button clicks",
    "chip-whoosh": "Blade swing",
    "coin-chime": "Coin pickup",
    "song-own-machine": "Own Machine",
    "inst-lofi": "Lo-fi beat",
    "inst-trailer": "Trailer build",
    "voice-intro": "Mirli in 13 seconds",
    "voice-narrator-carol": "A Christmas Carol, narrated",
  },
  clips: {
    kinds: { sfx: "Sound effect", music: "Music", voice: "Voice" },
    play: "Play: {title}",
    pause: "Pause: {title}",
    failedLabel: "{title}: the audio did not load",
    failed: "The audio did not load.",
    lyrics: "Lyrics",
    list: "Sounds made with Mirli",
    /** The word in a hero card's corner: short, since the cards are small. */
    cardKinds: { sfx: "SFX", music: "Music", voice: "Voice" },
    copyPrompt: "Copy what was typed to make this",
  },
  /** The pictures on the hero cards (content/example-stills.ts), by example id. */
  stills: {
    alt: {
      "chip-impact": "A wooden crate landing on a warehouse floor",
      "door-heavy-vault": "A round steel vault door swinging open",
      "chip-footsteps": "Boots on a wet gravel path at night",
      "laser-plasma-bolt": "A plasma bolt down a dark spaceship corridor",
      "chip-ambience": "A tin-roofed shed in heavy rain",
      "chip-machinery": "An old freight lift in a brick shaft",
      "song-own-machine": "A guitar against an amplifier on an empty stage",
      "inst-lofi": "A record player on a desk by a rainy window",
      "voice-intro": "A microphone in a dark recording booth",
      "voice-narrator-carol": "A foggy cobbled street at night under one gas lamp",
    },
    /** A card's corner word where the still names more than one kind. */
    tag: {
      "voice-narrator-carol": "Voice · SFX · Music",
    },
  },
  /** The app screenshots in components/product-shots.tsx, by id. */
  shots: {
    tablist: "Screens",
    library: {
      label: "Library",
      alt: "The Mirli library: kind tabs, a search box with tag, model, favourites and agent filters, music, sound effects and speech in one list, each with its tags, licence badge, model and length, and the bottom player holding Low Tide.",
      caption:
        "Everything generated, in one list, with the prompt, model and seed kept beside it. A row marked with an agent's name was made over MCP.",
    },
    create: {
      label: "Create",
      alt: "The Music page: the Create panel with a model picker, an instrumental switch, a styles prompt with suggestion chips, tempo and a Create button, beside seven tracks and the player holding the main theme.",
      caption: "Music, SFX and Speech in one panel, beside the takes it has already made.",
    },
    details: {
      label: "Details",
      alt: "The details panel docked beside the library: a waveform for Rain on tin roof with trim and effect tools, and its generation settings: model, prompt, seed, steps, CFG and duration.",
      caption: "Open any take for its waveform, quick edits and the exact settings that made it.",
    },
    "voice-clone": {
      label: "Clone a voice",
      alt: "Clone a voice: an area to upload or record up to five clips of one speaker, a clip timer, and fields for the voice's name, model and notes.",
      caption: "A few seconds of one clear speaker is enough to start a cloned voice.",
    },
    "voice-lab": {
      label: "Voice Lab",
      alt: "Voice Lab: five voices as cards, and a table of every voice with its kind, its model and how many reads it has made.",
      caption: "Every voice you have cloned or picked from a model, with the reads behind it.",
    },
  },
  /** Alt text for the pictures in components/site-art.tsx. */
  art: {
    sfx: "Rain streaking down a dark window, one amber light behind it.",
    music: "Taut strings in close-up, one blurred as it vibrates.",
    voice: "Rings spreading across still water at dusk.",
    agents: "Thin lines of light across a dark ground, one of them amber.",
    compare: "Two soft lights side by side, one slate and dim, one amber and bright.",
    questions: "A thin beam of light curving through fog.",
    download: "A single drop falling toward still water.",
    cloud: "Soft bands of cloud at dusk, out of focus.",
  },
  skipToContent: "Skip to content",
};

import type { Plural } from "../format";

/** Strings for the homepage, `/` (app/src/routes/welcome.tsx). */
export default {
  seo: {
    title: "Mirli | Free AI Music, Sound Effects & Text to Speech",
    description: "Generate AI music, sound effects and speech in your browser with free, open models. Explore sample prompts or download Mirli for more models and desktop GPU support.",
  },
  hero: {
    title: "Create AI music, sound effects and voices",
    lede: "Run open models in your browser. No account or credits needed.",
    tryWeb: "Try in browser",
    desktop: "Download desktop",
    /** Under the buttons; the count is live (/api/stars) and left out when it is not known. */
    stars: { one: "{count} GitHub star", other: "{count} GitHub stars" } as Plural,
    platforms: "Windows, macOS, Linux",
  },
  makes: {
    /** Screen-reader heading for the section; the visible text is `line`. */
    title: "AI sound effects, music and voices",
    line: "AI sound effects, music and voices, made on your own computer.",
    /** The first four link to their pages; the rest are plain facts. */
    chips: {
      sfx: "Sound effects",
      music: "Music",
      voices: "Voices",
      audiobooks: "Audiobooks",
      gpu: "Runs on your GPU",
      offline: "Works offline",
      openSource: "Open source",
    },
  },
  studio: {
    eyebrow: "Studio",
    title: "Arrange it all on one timeline",
    body: "Lay sound effects, music and spoken lines on a multi-track timeline, add effects and mix down to one file.",
    cta: "See the studio",
  },
  agents: {
    eyebrow: "For agents",
    title: "Let your coding agent make the sounds",
    body: "Mirli runs an MCP server, so Claude Code, Cursor or any MCP client can generate audio and put the files straight into your project. Start the app, then run:",
    connect: "Connect an agent",
    reference: "API and MCP reference",
    skills: "Or hand it the whole job. Mirli ships three agent skills for Claude Code, so one sentence like “add sound to my game” gets you a list of the sounds it needs, each one generated and wired in. You review what it did. <watch>Watch Claude Code do it in a Godot game</watch>.",
  },
  compare: {
    eyebrow: "Compare",
    title: "Mirli or a hosted service",
    body: "Open models trade consistency for ownership.",
    hosted: "Hosted (ElevenLabs, Suno and similar)",
    /** The rows of content/comparison.ts the homepage shows: row, hosted, Mirli. */
    rows: {
      runsOn: ["Runs on", "Their GPUs", "Your machine"],
      cost: ["Cost", "Subscription or credits", "Your electricity"],
      models: ["Models", "Closed, tuned, consistent", "Open weights; quality varies by model"],
      rights: [
        "Output rights",
        "Their terms of service",
        "The licence of the model that made it, shown up front",
      ],
      offline: ["Offline", "No", "Yes, once the weights are downloaded"],
      source: ["Source", "Closed", "MIT"],
    },
    note: "Hosted services differ and change their terms, so this compares them in general. If you want one tuned voice with no setup, a hosted service is the better fit.",
  },
  faq: {
    eyebrow: "FAQ",
    title: "Questions",
    more: "More in the <docs>docs</docs> and on the <models>models page</models>.",
    /** content/faq.ts, the entries the homepage shows. */
    items: {
      free: {
        question: "Is it really free?",
        answer:
          "The app is MIT licensed. There is no account and no credit meter. The model weights are separate: each carries its own licence, several forbid commercial use, and the licence is shown before you download one.",
      },
      gpu: {
        question: "Do I need a GPU?",
        answer:
          "Speech runs on a CPU in your browser. Music and Stable Audio need WebGPU. The desktop app can use your GPU directly for faster rendering.",
      },
      offline: {
        question: "Does it work offline?",
        answer:
          "Yes, once the weights are downloaded. Generation runs on your machine and nothing is uploaded. The one request it makes on its own is a daily check for a newer version, which sends the version and the platform and nothing else. You can turn it off in Settings.",
      },
      commercial: {
        question: "Can I use what it makes in a commercial project?",
        answer:
          "That is decided by the licence of the model that made the sound, not by the app. The Models page shows each licence before you download, and any model whose licence could not be established is treated as non-commercial. This is not legal advice: read the licence before you ship.",
      },
      mac: {
        question: "Does it run on a Mac?",
        answer:
          "There are installers for Apple silicon and Intel Macs, and for Windows 10 and 11. There are Linux installers too, as an AppImage or a .deb.",
      },
      models: {
        question: "Which models does it run?",
        answer:
          "Mirli Web offers ACE-Step for music, Stable Audio for effects, and Kokoro and Phonon for speech. The desktop app adds models including MiniMax Music 3. Check each model’s licence before commercial use.",
      },
      renamed: {
        question: "Wasn't this called Soundbox?",
        answer:
          "Yes. Mirli is formerly Soundbox: the same app under a new name. Existing installs, settings and libraries carry on as they were, and the soundbox command, the soundbox.* MCP tools and the GitHub repository keep the old name for now.",
      },
    },
  },
  download: {
    eyebrow: "Download",
    title: "Download Mirli",
    body: "One installer for Windows or macOS. Models download inside the app the first time you pick one. The builds are not signed yet, so the first launch asks you to confirm.",
    agentLabel: "Or let your agent install it",
    /** The prompt an agent is given; the link after it is added by the page. */
    agentPrompt: "Install Mirli on this machine and confirm it works, following",
    readme: "Read the README",
    guide: "Install guide",
  },
  cloud: {
    eyebrow: "Mirli Cloud · Coming soon",
    title: "No graphics card? Use Mirli Cloud",
    body: "The models, run for you. Make sound effects, music and voices from your browser or the Mirli app and pay only for what you make. Join the waitlist and we'll email you once, when it opens.",
    cta: "Join the waitlist",
  },
  footer: {
    licenceLead: "Mirli is MIT licensed. The model weights are not.",
    licence:
      "Each model carries its own licence and several forbid commercial use. Mirli downloads weights from Hugging Face at your direction and does not redistribute them. What you may do with a generated sound is governed by the licence of the model that produced it.",
    label: "Footer",
    elsewhere: "Elsewhere",
    waitlist: "Mirli Cloud waitlist",
    models: "Models & licences",
    api: "API & MCP",
    press: "Press kit",
    investors: "Investors",
    privacy: "Privacy",
    install: "Install",
    guides: "Guides",
    elevenlabs: "ElevenLabs alternative",
    suno: "Suno alternative",
    sfx: "Sound effects generator",
    gameAudio: "Game audio",
    games: "Free audio for games",
    voiceovers: "Text to speech and cloning",
    languages: "Languages",
  },
};

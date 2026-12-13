/**
 * Strings for the /press page (site/src/routes/press.tsx).
 *
 * The facts (numbers, versions, file sizes, model and font names, addresses)
 * are the page's to fill in or are written as they are; only the words around
 * them are translated. Colour names (Dusk, Paper, Ink, Chalk, Beak) are the
 * brand's own token names and stay in English in the page, and so do the
 * starter voices' names (Juno, Atlas, Sol, Pip, Marisol, Wren, Otis, Dex).
 */
export default {
  seo: {
    title: "Press kit | Mirli",
    description:
      "Descriptions to quote, a fact sheet, films, screenshots and logos for anyone covering Mirli, the free app that makes voices, music and sound effects on your own computer.",
    imageAlt: "Mirli press kit",
  },
  hero: {
    eyebrow: "Press kit",
    title: "Mirli, for anyone writing or filming about it",
    lede: "Everything on this page is free to use in coverage of Mirli, and a credit is appreciated. The numbers come from the README, the model catalog and runs measured on one machine, and each file below downloads directly.",
    films: "Films",
    facts: "Fact sheet",
    contact: "Contact",
  },
  describe: {
    title: "In a sentence",
    body: "Quote any of these as written. Mirli is one word, with a capital M.",
    copy: "Copy",
    line: {
      label: "One sentence",
      copyLabel: "Copy the one sentence",
      text: "Mirli is a free, open-source studio that makes voices, music and sound effects on your own computer, from open AI models, with no account and nothing uploaded.",
    },
    short: {
      label: "Short paragraph",
      copyLabel: "Copy the short paragraph",
      text: "Mirli is a free, MIT-licensed app for Windows, macOS and Linux that makes speech, cloned voices, songs with vocals, instrumentals and sound effects on your own computer. It runs open-weight models offline through a native runtime, so there is no Python and no account. A local alternative to ElevenLabs and Suno.",
    },
    paragraph: {
      label: "Long paragraph",
      copyLabel: "Copy the long paragraph",
      /** `{tools}` is the MCP tool count. */
      text: "Mirli is a free, open-source app for Windows, macOS and Linux that makes voices, music and sound effects on your own computer. For speech it has 45 text-to-speech models, eight ready-made starter voices, and voice cloning from up to five short clips, with streaming that gets first audio out in about 0.2 seconds on an RTX 5080. For music it writes instrumentals from a style prompt or full songs that sing a lyric sheet, and can extend a track, cover it in a new style, repaint a section or split it into stems. A multi-track studio lays voices, music and effects on one timeline, and an audiobook editor takes a manuscript to ACX-ready files with a voice for each character. Every model runs through audio.cpp, a C++ runtime, so there is no Python to install, and nothing leaves the machine. An MCP server with {tools} tools lets Claude Code, Cursor and other agents make sounds straight into a project. Mirli is MIT licensed; each model shows its own licence before it downloads.",
    },
    about: {
      label: "About Mirli, for the end of an article",
      copyLabel: "Copy the About Mirli paragraph",
      text: "Mirli is a free, open-source AI sound studio founded by Anthony Saviano. It makes speech, music and sound effects with open models on the user's own computer and is MIT licensed. Mirli was formerly called Soundbox. mirli.app · github.com/mirli-ai/soundbox",
    },
  },
  films: {
    title: "Films",
    body: "Five short films, one idea each. Use them whole or cut down in coverage of Mirli, and a credit is appreciated. Each is an H.264 MP4 under 10 MB, which X accepts as it is.",
    vertical: "Vertical",
    poster: "Poster",
    /** The films, by id: the title and what each one is good for. */
    items: {
      tour: {
        title: "Meet Mirli",
        goodFor:
          "A walk through the app, one screen at a time: voices, music, sound effects, the timeline, audiobooks and agents. Atlas narrates.",
      },
      voices: {
        title: "Meet the cast",
        goodFor:
          "The eight starter voices introduce themselves, one line each. Marisol speaks Spanish.",
      },
      music: {
        title: "Write a song",
        goodFor:
          "\"Sunday Coat\" from our music page, opened up in the studio: stems, effects, a piano roll and the final mix.",
      },
      claude: {
        title: "Just ask Claude",
        goodFor:
          "A Claude chat installs the Mirli plugin and builds the Scrooge scene from A Christmas Carol, voices first, then the sounds around them.",
      },
      audiobooks: {
        title: "From manuscript to audiobook",
        goodFor:
          "A Christmas Carol in the book editor, read by a narrator, Scrooge and Fred.",
      },
      voicesVertical: {
        title: "Meet the cast (vertical)",
        goodFor:
          "A quick hello from all eight voices, cut for Shorts, Reels and TikTok.",
      },
      musicVertical: {
        title: "Write a song (vertical)",
        goodFor:
          "The \"Sunday Coat\" chorus pulled apart and put back together in 18 seconds.",
      },
    },
  },
  /**
   * The Voice and Music sections. In `points`, `<b>` sets a point's opening
   * words in bold. `film` and `shots` name what to use from this page.
   */
  voice: {
    title: "Voice",
    lead: "Type a line and Mirli reads it, in one of eight starter voices, one of more than 50 built-in model voices, or a voice you clone from your own recordings. Everything runs on your machine, so there is no per-character bill and no upload.",
    points: [
      "<b>Starter cast.</b> Eight voices are ready in Voice Lab from the first launch: Juno (support agent), Atlas (narrator), Sol (sleep and focus guide), Pip (bedtime storyteller), Marisol (concierge, in Spanish), Wren (game character), Otis (radio host) and Dex (coding agent). They run on Kokoro (Apache 2.0) and Chatterbox (MIT). Wren and Otis are cloned from CC0 speakers, so nobody's real voice is copied.",
      "<b>45 speech models.</b> Kokoro, Chatterbox, IndexTTS 2, Fish Audio S2 Pro, VibeVoice, Higgs Audio v3, Qwen3-TTS and CosyVoice 3 among them.",
      "<b>Cloning.</b> One to five clips of one speaker, recorded or uploaded, saved in Voice Lab and reusable anywhere in the app.",
      '<b>Delivery.</b> On models that offer it, set how a line is read: Chatterbox\'s exaggeration, Qwen3-TTS\'s written direction such as "whispering, tense", IndexTTS 2\'s emotion. Per script or per line.',
      "<b>Compare voices.</b> Read the same line in two to four voices side by side.",
      "<b>Scripts and scenes.</b> Paste a script into the studio, cast a voice on each line, and lay music and effects underneath.",
      "<b>Streaming speech.</b> First audio in about 0.2 seconds on an RTX 5080 with VoxCPM2, as server-sent events or raw PCM, for game dialogue and live agents.",
      "<b>Voice conversion.</b> Keep a recording's performance and change the speaker to one of your cloned voices (RVC, Seed-VC and others).",
      "<b>Consent.</b> The clone page reminds you that cloning someone else needs their permission, and each model's licence decides whether you may sell the result.",
    ],
    film: "Film: Meet the cast",
    shots: "Screenshots: Voice Lab, Clone a voice",
  },
  music: {
    title: "Music",
    lead: "Describe a style and get an instrumental, or add a lyric sheet and get a full song that sings it. Then keep working on it: make it longer, cover it in another genre, redo one section, or pull it apart into stems.",
    points: [
      "<b>Instrumentals and loops</b> from a style prompt, with chips for instruments and fields for tempo and key, and up to four versions at once.",
      "<b>Songs with vocals</b> from a lyric sheet tagged [verse] and [chorus], on ACE-Step or MiniMax Music 3. The prompt assistant can draft lyrics from the style.",
      "<b>Extend</b> a track up to five minutes, steering where it goes next.",
      "<b>Cover</b> a track in a new style, with a slider for how close it stays to the original.",
      "<b>Repaint</b> one section and keep the rest.",
      "<b>Stems.</b> Split any track into vocals, drums, bass and other (HTDemucs, RoFormer), straight onto studio lanes.",
      '<b>MIDI to instrument.</b> Play or draw notes, describe the instrument ("solo violin, warm vibrato"), and the model plays your melody. Free sampled instruments from VSCO 2 Community Edition (CC0).',
      "<b>Models.</b> ACE-Step 1.5 (Turbo, Base, XL; MIT licence), Stable Audio 3.0 Small and Medium, MiniMax Music 3, HeartMuLa.",
      "<b>Hear it first.</b> 61 example tracks on mirli.app/music, each with the prompt that made it.",
    ],
    film: "Film: Write a song",
    shots: "Screenshot: Music",
  },
  sfx: {
    title: "Sound effects and the sound library",
    /** `{sounds}` and `{groups}` are the library's counts. */
    body: "Describe the material, the action and the space, and get foley, game sounds, UI sounds and seamless ambience loops as WAV files. Every take keeps the prompt, model and seed that made it, and a render that comes out silent or clipped is made again automatically. For anyone who wants ready-made sounds, mirli.app/sfx/library has {sounds} free sounds in {groups} groups under the Mirli Sound Licence, free for commercial use with no credit needed.",
  },
  studio: {
    title: "Studio and audiobooks",
    body: "The studio is a multi-track timeline with an effects rack, MIDI and a piano roll, mixdown and export. The audiobook editor takes an EPUB, PDF, Word file, web page or one of 42 bundled public-domain classics, gives each character a voice, fixes pronunciations, adds music and ambience that duck under the narration, masters each chapter to ACX's numbers and exports MP3, M4B with chapters, FLAC or WAV. Books play back in the app with read-along text, and can be exported as a self-contained web player or a podcast feed.",
  },
  agents: {
    title: "For agents and developers",
    /** `{tools}` is the MCP tool count. */
    body: "Mirli runs a local MCP server with {tools} tools, so Claude Code, Cursor or any MCP client can make a sound, voice a line, build a story or an audiobook, and save the files into a project. Three agent skills come with it, including a full game sound pass. A local HTTP API and OpenAI-compatible /v1/audio/speech and /v1/audio/transcriptions routes let existing tools use Mirli without changes.",
  },
  audiences: {
    title: "Who it's for",
    body: "Five angles, each with the film and screenshots that suit a story aimed at that reader.",
    caution:
      "Check the licence badge before selling anything made with a model. Stable Audio 3.0 models are under the Stability AI Community licence, which allows commercial use under $1M in revenue, and several voice models are non-commercial.",
    /** The cards, by id. `{total}` is the model count and `{tools}` the MCP tool count. */
    items: {
      games: {
        title: "Game developers",
        body: "Make every sound a game needs on your own machine: footsteps, doors, pickups, UI clicks, looping ambience, a menu theme, and character lines in a voice like Wren's. Speech streams in about 0.2 seconds for live dialogue, and an agent with the game sound pass skill can make a set of sounds and drop them into a game project, as the Godot example on the Mirli blog shows.",
        film: "Film: Just ask Claude",
        shots: "Screenshots: Agents, Sound effects",
      },
      video: {
        title: "YouTubers and video creators",
        body: "Voiceovers, intros, background music and sound effects for a video, with no credits to run out of and nothing uploaded. Narrate in a starter voice such as Atlas or Otis, or clone your own voice once and use it for every upload. Each model shows its licence badge, so you can see before you publish whether it allows commercial use.",
        film: "Film: Meet Mirli",
        shots: "Screenshot: Studio",
      },
      audiobooks: {
        title: "Audiobook and podcast makers",
        body: "Turn a manuscript into a finished audiobook: a narrator and a voice for each character, pronunciations fixed once, music and room tone under each chapter, and an ACX check before export to M4B or MP3. Podcasts and audio dramas get the same studio, plus a podcast feed export.",
        film: "Film: From manuscript to audiobook",
        shots: "Screenshots: Audiobook cast, ACX check, Listen",
      },
      musicians: {
        title: "Musicians and songwriters",
        body: "Sketch a song from a lyric sheet, try it in three genres, extend the version you like, and split it into stems to rework in the studio. Play a melody on a MIDI keyboard and have a model perform it as strings or brass.",
        film: "Film: Write a song",
        shots: "Screenshot: Music",
      },
      developers: {
        title: "Local-AI and agent developers",
        body: "{total} open models behind one app and one API, all running through a native C++ runtime with no Python. An MCP server with {tools} tools, OpenAI-compatible speech routes, Docker for a headless box, and an install guide an agent can follow by itself.",
        film: "Film: Just ask Claude",
        shots: "Screenshots: Models, Agents",
      },
    },
  },
  facts: {
    title: "Fact sheet",
    /** The fact sheet's rows, by id: the term and what it says. */
    items: {
      price: { term: "Price", detail: "Free. No subscription, credits or account." },
      licence: {
        term: "Licence",
        detail:
          "Mirli is MIT. Each model's weights carry their own licence, shown before download, and that licence decides what you may do with the output.",
      },
      makes: {
        term: "Makes",
        detail:
          "Speech and cloned voices, songs with vocals, instrumentals, sound effects and ambience loops, voice conversion, stem separation, multi-track mixes and audiobooks.",
      },
      models: {
        term: "Models",
        /** `{total}`, `{verified}` and `{optIn}` are the catalog's counts. */
        detail:
          "{total} in the catalog. {verified} are verified end to end and on by default (Stable Audio 3.0 SFX, Stable Audio 3.0 Small Music, ACE-Step 1.5 Turbo, MiniMax Music 3); {optIn} more can be switched on, 45 of them text-to-speech.",
      },
      voices: {
        term: "Voices",
        detail:
          "8 starter voices ready in Voice Lab, more than 50 built-in model voices, and cloning from 1 to 5 clips.",
      },
      runsOn: {
        term: "Runs on",
        detail:
          "Your own computer, offline once a model is downloaded. NVIDIA GPUs use CUDA and Apple silicon uses Metal. Without a supported GPU it runs on the CPU, where a clip takes minutes instead of seconds.",
      },
      runtime: {
        term: "Runtime",
        /** `<link>` goes to the audio.cpp repository. */
        detail: "<link>audio.cpp</link>, a native C++ runtime. No Python or CUDA toolkit to install.",
      },
      install: {
        term: "Install",
        detail:
          "Windows 10 and 11 (x64), macOS (Apple silicon and Intel, signed and notarized), Linux x64 as AppImage or .deb, and Docker for a headless server.",
      },
      agents: {
        term: "For agents",
        detail:
          "An MCP server with {tools} tools, three agent skills (including a full game sound pass), a local HTTP API, and OpenAI-compatible speech and transcription routes.",
      },
      data: {
        term: "Data",
        detail:
          "Audio is saved as WAV files under ~/.mirli, with the library in one SQLite file beside them. Nothing is sent anywhere.",
      },
      formerly: {
        term: "Formerly called",
        detail: "Soundbox. The GitHub repository is github.com/mirli-ai/soundbox.",
      },
      founder: { term: "Founder", detail: "Anthony Saviano" },
    },
  },
  timings: {
    title: "How long a generation takes",
    body: "Measured on an RTX 5080 (16 GB) with audio.cpp 0.9.2. Warm means the model was already loaded. A smaller GPU is slower, and on the CPU alone the same clip takes minutes.",
    request: "Request",
    model: "Model",
    time: "Time",
    /** The table's rows, by id: what was asked for and how long it took. */
    rows: {
      sfx: { what: "5 s sound effect", time: "1.3 s warm, 11.8 s cold" },
      instrumental: { what: "10 s instrumental", time: "8.0 s" },
      song: { what: "15 s song with lyrics", time: "15 s warm, 151 s first load" },
      orchestral: { what: "15 s orchestral piece", time: "42 s" },
      speech: { what: "First audio of a streamed line", time: "about 0.2 s" },
    },
  },
  stills: {
    title: "Screenshots and GIFs",
    body: "Taken from the running app. Click one for the full-size file.",
    gifs: "GIFs",
    /** The screenshots and GIFs, by id: alt text and caption. */
    items: {
      dashboard: {
        alt: "The Mirli home page in the dark theme: shortcuts to the studio, music and sound effects above the most recent sounds",
        caption: "Home, with shortcuts to the studio, music and sound effects.",
      },
      dashboardLight: {
        alt: "The Mirli home page in the light theme: shortcuts to the studio, music and sound effects above the most recent sounds",
        caption: "Home in the light theme.",
      },
      voiceLab: {
        alt: "The Voice Lab: saved voices as cards and in a table, cloned from a clip or built into a model, with the number of reads each has made",
        caption: "Voice Lab, where starter, built-in and cloned voices are kept.",
      },
      voiceClone: {
        alt: "Clone a voice: an area to upload or record up to five clips of one speaker, a clip timer, and fields for the voice's name, model and notes",
        caption: "Clone a voice from up to five clips of one speaker.",
      },
      studio: {
        alt: "The Mirli studio: a script cast across three voices above a timeline with narration, dialogue, a music bed, ambience and sound effects on five lanes",
        caption: "The studio, with a script cast across three voices above the timeline.",
      },
      music: {
        alt: "The Music page: a request form with model, licence, lyrics switch, styles and tempo beside seven generated tracks, with one in the player",
        caption: "The music page takes a style prompt or a lyric sheet.",
      },
      sfx: {
        alt: "The SFX page: the prompt composer beside ten sound effects with their licence badges, models and lengths",
        caption: "The sound effects page. Each take keeps its prompt, model and seed.",
      },
      audiobookCast: {
        alt: "The audiobook editor: a chapter list, the chapter's paragraphs tagged with who reads each one, the Cast tab with a voice and model for the narrator and each character, and the chapter's timeline",
        caption: "The audiobook editor, with a voice for the narrator and each character.",
      },
      audiobookAcx: {
        alt: "The audiobook export dialog with the ACX preset: each chapter's RMS, peak, noise floor and room tone, marked pass or fail",
        caption: "The ACX check before an audiobook is exported.",
      },
      listenPlayer: {
        alt: "The Listen player in full screen: the book's text with the paragraph being read highlighted, above the playback controls",
        caption: "Listen, with read-along text.",
      },
      agents: {
        alt: "The Agents page: call counts for the day, copy-paste connection commands and the MCP clients that have connected",
        caption: "The agents page lists each MCP client that has connected and what it called.",
      },
      models: {
        alt: "The Models page: the Fast, Balanced, Quality and Max packs, each naming one model for sound effects, music and voice with its size",
        caption: "Model packs install one model each for sound effects, music and voice.",
      },
      threeModels: {
        alt: "The same prompt and seed rendered by Stable Audio 3.0 Small Music, MiniMax Music 3 and ACE-Step 1.5 Turbo, with measured render times on an RTX 5080",
        caption: "The same prompt on three music models, with render times.",
      },
    },
  },
  brand: {
    title: "Mark, colours and type",
    body: "The mark is an M drawn in one pen line that starts as a sound wave, on a rounded tile. Use whichever tile suits your background, and please don't recolour or redraw it.",
    png: "PNG, 1024 px",
    /** The two versions of the mark, by id. */
    marks: {
      dusk: { label: "Dusk tile", alt: "The Mirli mark, dusk tile" },
      paper: { label: "Paper tile", alt: "The Mirli mark, paper tile" },
    },
    colours: "Colours",
    /** What each brand colour is for, by id. The names themselves stay English. */
    colourUses: {
      dusk: "The dark theme's background: a warm dark grey, never pure black.",
      paper: "The light theme's background, and text at dusk.",
      ink: "Text on paper, the mark and buttons.",
      chalk: "Labels and secondary text at dusk.",
      beak: "Where sound is happening: the playhead, a running model. A dot or a thin line, never text.",
    },
    type: "Type",
    /** `<display>`, `<inter>` and `<courier>` set each font's name in that font. */
    typeBody:
      "<display>Big Shoulders Display</display>, a condensed poster face, for the mark, the wordmark and page titles only; <inter>Inter</inter> for the interface and everything read at length; and <courier>Courier Prime</courier> for labels and the log line under every sound. All three are free under the SIL Open Font License.",
  },
  links: {
    title: "Links",
    items: {
      download: "Download Mirli",
      source: "Source code on GitHub",
      release: "The latest release on GitHub",
      docs: "Documentation",
      voices: "Voices",
      music: "Music samples",
      sfx: "Sound effect samples",
      sfxLibrary: "The free sound library",
      studio: "The studio",
      audiobooks: "Audiobooks",
      models: "Models and licences",
      mcp: "The MCP server",
    },
  },
  contact: {
    title: "Contact",
    /** While a press address is set: `{email}` is it, `{investorEmail}` the investors' address. */
    email:
      "Anthony Saviano is Mirli's founder. For interviews, review questions or a file in another format, email <mail>{email}</mail>. Investors and partners can write to <invest>{investorEmail}</invest>.",
    /** While there is no press address yet. */
    issue:
      "For interviews, review questions or a file in another format, <issue>open an issue on GitHub</issue>.",
  },
};

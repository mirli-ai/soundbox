/**
 * Search landing pages: one per thing a person types into a search box before
 * they know the product exists ("elevenlabs alternative", "ai sound effect
 * generator"). They are real pages with real content, reachable from each
 * other and from the footer, and deliberately not in the top navigation.
 *
 * Every factual line here is lifted from the README (the model table, the
 * hardware table, "Compared with a hosted service") or from copy already on
 * the site. The comparison table is the README's, verbatim, and says
 * "hosted services" in general: nothing here states what a named competitor
 * charges or allows, because nobody has checked that. Where the product falls
 * short (quality varies by model, no Mac confirmation yet) the page says so.
 */

import type { ExampleId } from "@/content/examples";
import { MCP_TOOLS } from "@/content/mcp/tools";
import { COMMERCIAL, FREE, GPU, MAC, OFFLINE, type Faq } from "@/content/faq";

import { GAME_LANDERS } from "./games";
import type { LanderPath } from "./paths";

export interface Trick {
  title: string;
  body: string;
  /** A real render that shows this off. */
  sample?: ExampleId;
  /** A page that shows it being done, linked after the body. */
  link?: { to: string; label: string };
}

/** A page to listen to, with how much is on it. */
export interface ListenLink {
  to: string;
  label: string;
  count: string;
}

export interface Lander {
  slug: string;
  /** Under `/alternatives/`, `/make/` or `/games`, no leading slash. Add it to `paths.ts` too. */
  path: LanderPath;
  /** `<title>`, under about 60 characters. */
  seoTitle: string;
  seoDescription: string;
  eyebrow: string;
  headline: string;
  lede: string;
  /** Played in the hero. */
  hero?: ExampleId;
  /** Only the sample's title, for a reading too long to print. */
  heroCompact?: boolean;
  tricksTitle: string;
  /** The small label over the list. Defaults to "What it does". */
  tricksLabel?: string;
  tricks: Trick[];
  /** A real screenshot under the tricks. */
  shot?: { src: string; alt: string };
  /**
   * A second hero button. With `lead` it goes first and is the filled one,
   * for a page whose main offer is not the app.
   */
  button?: { to: string; label: string; lead?: boolean };
  /** The share card, 1200x630 (scripts/gen-og-cards.py). */
  image?: string;
  imageAlt?: string;
  /** The licence question, answered right under the hero. */
  licence?: { title: string; body: string; link: { to: string; label: string } };
  /** A film, under the hero. */
  film?: { src: string; poster: string; title: string; label: string; caption: string };
  /** A command to copy, with what to do before and after it. */
  command?: {
    title: string;
    intro: string;
    code: string;
    /** What the copy button says it copies. */
    label: string;
    after: string;
    link: { to: string; label: string };
  };
  /**
   * Pages to listen to, as a grid, with an optional second group. It sits
   * above the numbered list, or below it with `last`.
   */
  listen?: {
    title: string;
    links: ListenLink[];
    more?: { title: string; links: ListenLink[] };
    last?: boolean;
  };
  /**
   * Lead with the headline across the full width, the lede and download on
   * the left and the sample on the right, instead of the centred hero.
   */
  heroWide?: boolean;
  /** In the wide hero, the read-along scene in place of the sample. */
  readAlong?: boolean;
  /** Show the README's comparison table, headed by this sentence. */
  compare?: string;
  faq: Faq[];
  related: string[];
}

export const LANDERS: Lander[] = [
  {
    slug: "elevenlabs",
    path: "alternatives/elevenlabs",
    seoTitle: "6 Free ElevenLabs Alternatives for Local Text to Speech | Mirli",
    seoDescription:
      "Compare six free ElevenLabs alternatives. Hear an original audio thriller and see how Mirli brings voice cloning, music and sound effects together offline.",
    eyebrow: "Alternatives · ElevenLabs",
    headline: "6 free ElevenLabs alternatives you can run offline",
    lede: "Mirli generates voices, music and sound effects on your computer. Cast your script, score the scene and mix it all on one timeline. Free, open source and offline after setup.",
    shot: {
      src: "/product/app-studio.webp",
      alt: 'The Mirli studio: a script cast across three voices above a timeline with narration, dialogue, a music bed, ambience and sound effects on five lanes.',
    },
    tricksTitle: "How to build a scene like Six Knocks in Mirli",
    tricksLabel: "Inside the mix",
    tricks: [
      {
        title: "Cast the diver and the captain",
        body: "Six Knocks casts Kokoro’s Heart as the diver, George as the captain and Fenrir as the voice on the radio. You can also clone a voice with permission or describe a new one in Qwen3-TTS VoiceDesign.",
        link: { to: "/voices", label: "Audition voices" },
      },
      {
        title: "Direct a single line",
        body: "Our first take rushed the reveal. We changed it to “Wait. Six? I knocked three times.” In Mirli you can regenerate just that line and keep the captain’s take.",
      },
      {
        title: "Make steel sound like steel",
        body: "Start with one hammer strike on a hollow steel hull. Repeat it three times, then slow the second set down so it sounds like a reply from inside the wreck.",
        link: { to: "/sfx", label: "Explore sound effects" },
      },
      {
        title: "Score the silence",
        body: "We asked for a slow bass pulse in D minor and bowed strings. The strings build under the distress call and cut out for the captain’s final word. For a song, give Mirli lyrics as well as a style.",
        link: { to: "/music", label: "Hear songs and scores" },
      },
      {
        title: "Mix on one timeline",
        body: "Lay underwater ambience beneath the dialogue. Give the knocks their own track so you can move the reply a fraction later without shifting the score. Export the mix as a WAV.",
        link: { to: "/studio", label: "Explore the studio" },
      },
      {
        title: "Try a different ending",
        body: "Ask your coding agent to make one last knock and place it after the music fades. Mirli’s MCP tools let the agent generate audio and arrange clips in the studio.",
        link: { to: "/mcp", label: "Connect an agent" },
      },
    ],
    compare: "Mirli next to a hosted service",
    faq: [
      FREE,
      {
        question: "Is the quality the same as ElevenLabs?",
        answer:
          "It varies by model and voice. Choose Voices in the Six Knocks player to hear the three Kokoro performances without the score or effects. Try your own script before committing to a long recording.",
      },
      GPU,
      OFFLINE,
      COMMERCIAL,
      MAC,
    ],
    related: ["alternatives/suno", "make/voiceovers", "make/sound-effects", "games"],
  },
  {
    slug: "suno",
    path: "alternatives/suno",
    seoTitle: "Open-Source Suno Alternative You Can Run Offline | Mirli",
    seoDescription:
      "Make instrumentals and songs with lyrics from open-weight music models on your own GPU. No account, no credits, works offline. MIT licensed.",
    eyebrow: "Alternatives · Suno",
    headline: "A free, open-source alternative to Suno",
    lede: "Write a style prompt for an instrumental, or add a lyric sheet for a song. The models run on your own machine, so there is no account, no credit meter and no queue.",
    hero: "song-own-machine",
    shot: {
      src: "/product/app-music.webp",
      alt: 'The Music page: a request form with model, licence, lyrics switch, styles and tempo beside a list of seven tracks, each with its model and length.',
    },
    tricksTitle: "How the music side works",
    tricks: [
      {
        title: "Instrumentals from a style prompt",
        body: "Stable Audio 3.0 Small Music turns a description of genre, instruments and tempo into a track. It has no vocal path.",
        sample: "inst-lofi",
      },
      {
        title: "Songs from a lyric sheet",
        body: "ACE-Step 1.5 is the lyrics-conditioned model: give it a style prompt and a [verse] / [chorus] lyric block and it sings.",
        sample: "song-own-machine",
      },
      {
        title: "Same prompt, three models",
        body: "Run one prompt and seed through Stable Audio 3.0 Small Music, MiniMax Music 3 and ACE-Step 1.5 Turbo, and compare the takes and their render times.",
      },
      {
        title: "Extend, cover and split into stems",
        body: "Make a take longer, re-render it in another style, or pull a mixed track apart into vocals, drums, bass and other. Extend and cover work on models that support them, ACE-Step among them.",
      },
      {
        title: "Arrange it with the rest",
        body: "Drop the music onto the timeline beside sound effects and voices, or let an agent do it over MCP.",
      },
    ],
    compare: "Mirli next to a hosted service",
    faq: [
      FREE,
      {
        question: "Can it make songs with vocals?",
        answer:
          "Yes, through ACE-Step 1.5, which takes a lyric sheet. Stable Audio 3.0 Small Music makes instrumentals only. Vocal quality depends on the model, so listen to the real renders on the music page, each with its prompt, before you decide.",
      },
      {
        question: "How long are the tracks?",
        answer:
          "The renders on this site are short clips. Models that support extending can make a take longer, and each model's page lists its maximum clip length.",
      },
      GPU,
      COMMERCIAL,
    ],
    related: ["alternatives/elevenlabs", "make/game-audio", "make/sound-effects", "games/music"],
  },
  {
    slug: "sound-effects",
    path: "make/sound-effects",
    seoTitle: "Free AI sound effects generator, offline | Mirli",
    seoDescription:
      "Describe a sound and get a WAV, generated on your own machine. Hundreds of real examples with the exact prompts. No account, no credits. MIT licensed.",
    eyebrow: "Make · Sound effects",
    headline: "Generate sound effects on your own machine",
    lede: "Describe the sound and get a WAV file. No account, no credits, no upload. Every example on this site shows the exact prompt that made it, so you can learn what works before you install.",
    hero: "chip-impact",
    shot: {
      src: "/product/app-sfx.webp",
      alt: 'The SFX page: a prompt box with duration, variations, seed, steps and CFG beside a list of eleven sounds, each with its model, tags and length.',
    },
    tricksTitle: "What a good prompt names",
    tricks: [
      {
        title: "A material",
        body: "Not “a crash”: a wooden crate, a steel door, a glass bottle. Materials decide the whole character of a sound.",
        sample: "chip-impact",
      },
      {
        title: "An action",
        body: "Smashing apart, dragging, trudging, boring, swinging past the microphone. The verb sets the shape over time.",
        sample: "chip-footsteps",
      },
      {
        title: "A space",
        body: "Warehouse reverb, a close mic, a dry room, a stone corridor. The space is half of what you hear.",
        sample: "chip-machinery",
      },
      {
        title: "Loops and ambience",
        body: "Ask for a seamless loop and get a bed: rain, a factory floor, a subway platform.",
        sample: "chip-ambience",
      },
      {
        title: "Browse hundreds more",
        body: "The sound effects section has hundreds of real renders across dozens of categories, each with its prompt and model.",
      },
    ],
    faq: [
      {
        question: "How long can a sound effect be?",
        answer:
          "Each model lists its maximum clip length on its page. You choose a duration when you generate, up to that limit.",
      },
      {
        question: "What file do I get?",
        answer:
          "A WAV file on your disk, with the prompt, model and seed kept alongside it in the library so you can reproduce it.",
      },
      FREE,
      GPU,
      OFFLINE,
      COMMERCIAL,
    ],
    related: ["games/sound-effects", "games", "make/game-audio", "alternatives/elevenlabs", "make/voiceovers"],
  },
  {
    slug: "game-audio",
    path: "make/game-audio",
    seoTitle: "AI game audio generator for developers | Mirli",
    seoDescription:
      "Generate game sound effects and music locally, then let Claude Code or Cursor add them to your project over MCP. A library per game. MIT licensed.",
    eyebrow: "Make · Game audio",
    headline: "Game audio that your agent can add for you",
    lede: "Generate sound effects, loops and music on your own machine, one library per game. Or point Claude Code, Cursor or any MCP client at it and ask for “a door slam and a coin pickup”.",
    hero: "laser-plasma-bolt",
    shot: {
      src: "/product/app-agents.webp",
      alt: 'The Agents page: call counts for the day, the MCP address and the Claude Code command to copy, and the three agents that have connected.',
    },
    tricksTitle: "Built for a project with a lot of small sounds",
    tricks: [
      {
        title: "The sounds a game is made of",
        body: "Weapons, pickups, UI, ambience, impacts and stings, from a one-line description each.",
        sample: "laser-plasma-bolt",
      },
      {
        title: "The small gestures",
        body: "A jump, a power-up, a defeat. Short, dry sounds are what the SFX model is good at.",
        sample: "coin-chime",
      },
      {
        title: "Tone, including the silly",
        body: "Describe the mood. Not every game over wants a dirge.",
        sample: "gameover-sad-trombone",
      },
      {
        title: "Music for the level, too",
        body: "A trailer build, a boss theme, a loop for a menu. Instrumentals come from Stable Audio 3.0 Small Music, from a description of genre, instruments and tempo.",
        sample: "inst-trailer",
      },
      {
        title: "A sound pass, by an agent",
        body: "A bundled skill reads your project, works out which events need a sound, generates each one and wires the files in. You review what it did.",
        link: { to: "/blog/bring-your-games-to-life", label: "Watch Claude Code do it" },
      },
      {
        title: "A library per game",
        body: "Profiles keep one library per game or client in a single install, switched from the header without a restart. The models are shared.",
      },
    ],
    faq: [
      {
        question: "How does the agent connect?",
        answer:
          `Start Mirli, then add it to your client with one command: claude mcp add --transport http mirli http://127.0.0.1:17494/mcp. Cursor and other MCP clients take the same URL. The agent gets ${MCP_TOOLS.length} tools for sounds, speech, multi-track stories and audiobooks.`,
      },
      {
        question: "Can I ship these sounds in a commercial game?",
        answer:
          "It depends on the licence of the model that made each sound. The Models page shows every licence before you download, and some models forbid commercial use. This is not legal advice: read the licence first.",
      },
      FREE,
      GPU,
      OFFLINE,
    ],
    related: ["games", "games/vibe-coding", "make/sound-effects", "alternatives/suno", "alternatives/elevenlabs"],
  },
  {
    slug: "voiceovers",
    path: "make/voiceovers",
    seoTitle: "Local text to speech and voice cloning | Mirli",
    seoDescription:
      "Read a script aloud, clone a voice from a short clip and cast voices onto script lines, all on your own machine. No account, no credits. MIT licensed.",
    eyebrow: "Make · Voiceovers",
    headline: "Text to speech and voice cloning, on your machine",
    lede: "Read text aloud, clone a voice from a short clip, and cast saved voices onto the lines of a script. It runs locally, so your script and voice samples stay on your computer while you generate.",
    hero: "voice-intro",
    shot: {
      src: "/product/app-voice-lab.webp",
      alt: 'The Voice Lab: five saved voices as cards, two built into a model and three cloned, above a box that reads one line in several voices to compare them.',
    },
    tricksTitle: "From one read to a whole script",
    tricks: [
      {
        title: "One read, or a whole script",
        body: "Speak a single line, or write a script with several speakers and voice it line by line.",
        sample: "voice-intro",
      },
      {
        title: "Clone from a short clip",
        body: "Save a cloned voice in the Voice Lab and reuse it. Only clone a voice you have permission to use, and check the model's licence.",
      },
      {
        title: "Fix one line, keep the rest",
        body: "Generation is per line. When a read is wrong, regenerate that line and leave the rest of the script alone.",
      },
      {
        title: "On a timeline",
        body: "Each line is a clip on its speaker's lane. Move clips, split them, mute a lane, then export one mixed WAV.",
      },
      {
        title: "Under music and effects",
        body: "Put the dialogue on the same timeline as a music bed and sound effects.",
        sample: "door-heavy-vault",
      },
    ],
    faq: [
      {
        question: "Which models read the text?",
        answer:
          "Several open-weight speech models run through audio.cpp, Chatterbox among them. The Models page lists each with its licence, size and what it can do.",
      },
      {
        question: "Can I clone any voice?",
        answer:
          "Cloning is built in, but you are responsible for having permission to use a voice, and each model's licence sets its own limits. The licence is shown before you download a model.",
      },
      FREE,
      GPU,
      OFFLINE,
    ],
    related: ["audiobooks", "games/voices", "alternatives/elevenlabs", "make/game-audio", "make/sound-effects"],
  },
  {
    // Every line is from docs/AUDIOBOOKS.md. This is the site's /audiobooks
    // page: the header links here, and the steps from routes/audiobooks.tsx
    // sit under the read-along in place of `tricks`.
    slug: "audiobooks",
    path: "audiobooks",
    seoTitle: "Free multi-voice audiobook maker from EPUB or PDF | Mirli Audiobooks",
    seoDescription:
      "Make an audiobook from an EPUB, PDF or Word manuscript with AI narration: a narrator and a text-to-speech voice for each character, ACX checks and MP3, M4B, FLAC or WAV export. Free and MIT licensed.",
    eyebrow: "Audiobooks",
    headline: "Give every character in your audiobook their own voice",
    lede: "A free audiobook maker for EPUB, PDF and Word manuscripts. It runs on your own machine.",
    hero: "voice-intro",
    heroWide: true,
    readAlong: true,
    shot: {
      src: "/product/app-audiobook-cast.webp",
      alt: "The Mirli audiobook editor: a chapter list, the chapter's paragraphs tagged with who reads each one (Narrator, Tomas, Mara), the Cast tab with a voice and model for the narrator and each character, and the chapter's timeline.",
    },
    tricksTitle: "From manuscript to finished files",
    // The steps are screenshots: AudiobookFlow in routes/audiobooks.tsx.
    tricks: [],
    faq: [
      {
        question: "Which file types can it turn into an audiobook?",
        answer:
          "EPUB, PDF, Word (DOCX), OpenDocument (ODT), RTF, FB2, plain text, Markdown and HTML files. It also reads a web page by its address, and text you paste in.",
      },
      {
        question: "Will ACX accept the audiobook?",
        answer:
          "Mirli checks each chapter against the audio figures ACX publishes. Passing them does not mean ACX will accept a book: ACX also reviews the audio by ear, and its narration policy applies.",
      },
      FREE,
      GPU,
    ],
    related: ["make/epub-to-audiobook", "make/pdf-to-audiobook", "make/voiceovers"],
  },
  {
    // From server/src/audiobook/import/epub.ts and drm.ts, and docs/AUDIOBOOKS.md.
    slug: "epub-to-audiobook",
    path: "make/epub-to-audiobook",
    seoTitle: "EPUB to Audiobook Converter, Free and Offline | Mirli",
    seoDescription:
      "Turn an EPUB into an M4B or MP3 audiobook on your own computer, with chapters, cover and a voice for each character. No account, no upload. MIT licensed.",
    eyebrow: "Make · EPUB to audiobook",
    headline: "Turn an EPUB into an audiobook",
    lede: "Free, on your own computer. Chapters and cover come with it.",
    hero: "audiobook-carol",
    heroCompact: true,
    shot: {
      src: "/product/app-audiobook-import.webp",
      alt: "Importing Pride and Prejudice: the sections Mirli found in the file, each marked as a chapter or as front or back matter, with a switch to include it.",
    },
    tricksTitle: "Three steps",
    tricks: [
      {
        title: "Open the EPUB",
        body: "Chapters come from the book's table of contents, with the title, author and cover. Leave out the copyright page and anything else you don't want read.",
      },
      {
        title: "Pick the voices",
        body: "One narrator for the whole book, or a voice for each character.",
      },
      {
        title: "Export",
        body: "M4B with chapter markers and the cover, or MP3, FLAC or WAV.",
      },
    ],
    faq: [
      {
        question: "Does it work with Kindle books or DRM?",
        answer:
          "No. Kindle files and DRM-protected EPUBs are refused, and Mirli says why. Use a DRM-free EPUB, a PDF or a Word copy.",
      },
      {
        question: "Which EPUB versions does it read?",
        answer: "EPUB 2 and EPUB 3.",
      },
      FREE,
      GPU,
    ],
    related: ["audiobooks", "make/pdf-to-audiobook"],
  },
  {
    // From server/src/audiobook/import/pdf.ts and docs/AUDIOBOOKS.md.
    slug: "pdf-to-audiobook",
    path: "make/pdf-to-audiobook",
    seoTitle: "PDF to Audiobook Converter, Free and Offline | Mirli",
    seoDescription:
      "Turn a PDF into an MP3 or M4B audiobook on your own computer. Page numbers and running headers are left out of the reading. No account, no upload.",
    eyebrow: "Make · PDF to audiobook",
    headline: "Turn a PDF into an audiobook",
    lede: "Free, on your own computer. It skips the page numbers and running headers.",
    hero: "audiobook-carol",
    heroCompact: true,
    shot: {
      src: "/product/app-audiobook-cast.webp",
      alt: "The Mirli audiobook editor: paragraphs tagged with who reads each one, and a voice for the narrator and each character.",
    },
    tricksTitle: "Three steps",
    tricks: [
      {
        title: "Open the PDF",
        body: "Broken lines are joined back into paragraphs, words split by a hyphen are mended, and headings become chapters you can check first.",
      },
      {
        title: "Pick a voice",
        body: "Any voice you have saved. Fix a wrong paragraph without redoing the rest.",
      },
      {
        title: "Export",
        body: "One MP3, a file per chapter, or an M4B with chapter markers.",
      },
    ],
    faq: [
      {
        question: "Does it read scanned PDFs?",
        answer:
          "Not directly. A scan is a picture of the page with no text in it, so run it through OCR first. Mirli tells you when a PDF, or some of its pages, has no text.",
      },
      {
        question: "Is my PDF uploaded anywhere?",
        answer:
          "No. The file is read and voiced on your own machine, unless you choose to add a text-to-speech endpoint that runs somewhere else.",
      },
      FREE,
      GPU,
    ],
    related: ["audiobooks", "make/epub-to-audiobook"],
  },
  ...GAME_LANDERS,
];

export function getLander(path: string): Lander | undefined {
  return LANDERS.find((l) => l.path === path);
}

/** Where a lander sits: `Games / Music` for the pages under /games, and the
 *  eyebrow alone for the rest, which have no parent page. */
export function landerTrail(lander: Lander): { label: string; to: string }[] {
  const [group, leaf] = lander.eyebrow.split(" · ");
  const to = `/${lander.path}`;
  return leaf && lander.path.startsWith("games/")
    ? [{ label: group, to: "/games" }, { label: leaf, to }]
    : [{ label: lander.eyebrow, to }];
}

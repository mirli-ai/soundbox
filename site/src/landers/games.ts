/**
 * The game pages: `/games` and the five pages under it.
 *
 * Every claim here is checked against the repo:
 *
 * - The sound library's terms are the Mirli Sound Licence
 *   (app/src/routes/sfx/library-licence.tsx). They cover the files under
 *   /sfx/library and nothing else. The other samples on the site, and anything
 *   made in the app, go by the licence of the model that made them
 *   (content/models/models.ts), and the copy keeps the two apart.
 * - Counts are read from the content at build time, never typed.
 * - What the sound pass does is server/skills/soundbox-sound-pass/SKILL.md,
 *   including what it leaves out (speech and music).
 *
 * Roblox's import limits are from https://create.roblox.com/docs/audio/assets,
 * read January 1, 2027.
 *
 * A link to a page that stops existing throws, which fails the site build.
 */

import { FREE, GPU, OFFLINE, type Faq } from "@/content/faq";
import { MCP_TOOLS } from "@/content/mcp/tools";
import { familyBySlug, familySize } from "@/content/music/families";
import { SFX_CATEGORIES } from "@/content/sfx/categories";
import { gameMusic } from "@/content/sfx/game-music";
import {
  getLibrarySub,
  LIBRARY,
  LICENCE_PATH,
  libraryCount,
  libraryPath,
} from "@/content/sfx/library";
import { isPublished } from "@/content/sfx/types";
import { VOICE_AGENTS, clipsIn } from "@/content/voices/clips";
import { KOKORO_CLIPS } from "@/content/voices/kokoro";

import type { Lander, ListenLink } from "./content";

const TOTAL = LIBRARY.count.toLocaleString("en-US");

/** One subcategory of the sound library, with its count. */
function fromLibrary(category: string, slug: string, label: string): ListenLink {
  const found = getLibrarySub(category, slug);
  if (!found) throw new Error(`No library group ${category}/${slug}`);
  return { to: libraryPath(category, slug), label, count: libraryCount(category, found.sub.count) };
}

/** One sample collection under /sfx, with its count. */
function fromCollection(slug: string, label: string): ListenLink {
  const category = SFX_CATEGORIES.filter(isPublished).find((c) => c.slug === slug);
  if (!category) throw new Error(`No published collection ${slug}`);
  return { to: `/sfx/${slug}`, label, count: `${category.content.samples.length} samples` };
}

/** One music genre page, with its count. */
function fromGenre(slug: string, label: string): ListenLink {
  const family = familyBySlug(slug);
  if (!family) throw new Error(`No music genre ${slug}`);
  return { to: `/music/genre/${slug}`, label, count: `${familySize(family, gameMusic().length)} tracks` };
}

const MCP_COMMAND = "claude mcp add --transport http mirli http://127.0.0.1:17494/mcp";

export const LIBRARY_TERMS =
  "Yes. Every sound in the library is free for commercial use, with no credit needed, and we never register them with Content ID. You can't resell the sounds on their own or use them to train an audio model.";

/** The Community License, section III: free under the threshold, and
 *  commercial users "must register with Stability AI". */
export const STABILITY_TERMS =
  "Stable Audio 3.0, which makes the sound effects, is free for commercial use while you make under US$1 million a year, and Stability AI asks commercial users to register with it.";

const GENERATED: Faq = {
  question: "Are these recordings?",
  answer:
    "No. Every sound in the library was generated with Stable Audio 3 Small SFX, and no one else's recordings went in. Each sound's page shows the prompt that made it.",
};

const FORMATS: Faq = {
  question: "What format are the files?",
  answer: "Library downloads are MP3. Sounds you make in the app are saved as WAV.",
};

export const GAME_LANDERS: Lander[] = [
  {
    slug: "games",
    path: "games",
    seoTitle: "Free Audio for Games: Sound Effects, Music, Voices | Mirli",
    seoDescription: `${TOTAL} free sound effects for games, no credit needed, plus a free app that makes music, character voices and any sound you can't find. Commercial use.`,
    eyebrow: "Games",
    headline: "Free audio for your game",
    lede: `Download from ${TOTAL} free sound effects. Make the music, the voices and anything missing with Mirli, a free app for your own computer.`,
    hero: "game-chest-open",
    button: { to: "/sfx/library", label: `Browse ${TOTAL} free sounds` },
    image: "/og/games.jpg",
    imageAlt: "Free audio for your game: sound effects, music and voices, from Mirli",
    licence: {
      title: "Can I use it in a game I sell?",
      body: `${LIBRARY_TERMS} What you make in the app goes by the licence of the model you pick, shown before you download it.`,
      link: { to: LICENCE_PATH, label: "Read the sound licence" },
    },
    tricksLabel: "Pick one",
    tricksTitle: "What does your game need?",
    tricks: [
      {
        title: "Sound effects",
        body: "Footsteps, doors, weapons, pickups, UI and ambience to download, or make your own.",
        sample: "laser-plasma-bolt",
        link: { to: "/games/sound-effects", label: "Free game sound effects" },
      },
      {
        title: "Music",
        body: "Menu themes, level loops, boss fights and victory jingles.",
        sample: "8bit-shop-menu-loop",
        link: { to: "/games/music", label: "Free game music" },
      },
      {
        title: "Character voices",
        body: "Quest givers, announcers, guards and narrators, from lines you type.",
        sample: "quest-giver",
        link: { to: "/games/voices", label: "Free character voices" },
      },
      {
        title: "8-bit and retro",
        body: "Jumps, coins, extra lives and chiptune themes.",
        sample: "8bit-item-get",
        link: { to: "/games/retro-sounds", label: "Free retro game sounds" },
      },
      {
        title: "Building it with AI?",
        body: "Claude Code can read your game, make the sound effects it needs and put them in.",
        link: { to: "/games/vibe-coding", label: "Let Claude add the sound" },
      },
    ],
    listen: {
      title: "Play and download",
      last: true,
      links: [
        fromLibrary("oneshot", "games", "Game sounds"),
        fromLibrary("oneshot", "user-interface", "User interface"),
        fromLibrary("oneshot", "footsteps", "Footsteps"),
        fromLibrary("oneshot", "guns", "Guns"),
        fromLibrary("oneshot", "magic", "Magic"),
        fromLibrary("ambience", "fantasy", "Fantasy ambience"),
        fromGenre("game-music", "Game music"),
        { to: "/voices/#characters", label: "Character voices", count: `${clipsIn("characters").length} clips` },
      ],
    },
    faq: [
      {
        question: "Do I have to credit Mirli?",
        answer: "No. A mention is welcome, never required.",
      },
      GENERATED,
      FORMATS,
      FREE,
      GPU,
    ],
    related: [
      "games/sound-effects",
      "games/music",
      "games/voices",
      "games/retro-sounds",
      "games/vibe-coding",
    ],
  },
  {
    slug: "games-sound-effects",
    path: "games/sound-effects",
    seoTitle: "Free Game Sound Effects, No Credit Needed | Mirli",
    seoDescription: `Download ${TOTAL} free sound effects for your game: footsteps, guns, doors, UI, magic and ambience. Commercial use, no credit. Works in Godot, Unity and Roblox.`,
    eyebrow: "Games · Sound effects",
    headline: "Free sound effects for your game",
    lede: `${TOTAL} sounds to download. Free for commercial use, no credit needed, no account.`,
    hero: "game-chest-open",
    button: { to: "/sfx/library", label: `Browse ${TOTAL} free sounds`, lead: true },
    image: "/og/games-sound-effects.jpg",
    imageAlt: "Free sound effects for your game: commercial use, no credit needed",
    licence: {
      title: "Can I use them in a game I sell?",
      body: LIBRARY_TERMS,
      link: { to: LICENCE_PATH, label: "Read the sound licence" },
    },
    listen: {
      title: "Start with these",
      links: [
        fromLibrary("oneshot", "games", "Game sounds"),
        fromLibrary("oneshot", "user-interface", "User interface"),
        fromLibrary("oneshot", "footsteps", "Footsteps"),
        fromLibrary("oneshot", "doors", "Doors"),
        fromLibrary("oneshot", "guns", "Guns"),
        fromLibrary("oneshot", "fight", "Fighting"),
        fromLibrary("oneshot", "explosions", "Explosions"),
        fromLibrary("oneshot", "magic", "Magic"),
        fromLibrary("oneshot", "creatures", "Creatures"),
        fromLibrary("oneshot", "lasers", "Lasers"),
        fromLibrary("ambience", "underground", "Underground ambience"),
        fromLibrary("ambience", "forest", "Forest ambience"),
      ],
    },
    sections: [
      {
        id: "starter",
        label: "New game?",
        title: "Start with ten sounds",
        intro: "These ten cover the basics of most small games.",
        ordered: true,
        items: [
          { name: "Menu:", body: "a click and a back sound, from User interface." },
          { name: "Movement:", body: "three or four footstep takes, so steps don't repeat." },
          { name: "Jump and land:", body: "one of each, from Game sounds." },
          { name: "Pickup:", body: "a short, bright chime." },
          { name: "Attack:", body: "a swing or a shot, from Fighting, Guns or Lasers." },
          { name: "Hit:", body: "one for the player and one for enemies." },
          { name: "Door or chest:", body: "something the player opens." },
          { name: "Win:", body: "a short rising sound." },
          { name: "Lose:", body: "a short falling one." },
          { name: "Background:", body: "one ambience loop per area, such as Forest or Underground." },
        ],
      },
      {
        id: "engines",
        label: "Godot, Unity, Roblox",
        title: "Add them to your engine",
        items: [
          {
            name: "Godot:",
            body: "drag the MP3 into your project's FileSystem panel, then play it with an AudioStreamPlayer.",
          },
          { name: "Unity:", body: "drop the MP3 into your Assets folder and add it to an Audio Source." },
          {
            name: "Roblox:",
            body: "import the MP3 as an audio asset. Files must be under 20 MB and 7 minutes, and Roblox reviews each one.",
          },
        ],
        after:
          "MP3 files can have a tiny gap at the start and end. For a loop, listen to the join in your engine and trim it if you hear a click.",
      },
      {
        id: "variety",
        label: "Less repetition",
        title: "Make the same sound feel different",
        items: [
          { name: "Swap takes:", body: "use a few takes of the same footstep or hit and pick one at random each time." },
          { name: "Shift the pitch:", body: "move it up or down slightly on each play." },
        ],
      },
    ],
    tricksLabel: "Make your own",
    tricksTitle: "Can't find it? Make it",
    tricks: [
      {
        title: "Type what you want to hear",
        body: "Say what it is made of, what it does and where it is. The free app makes the sound on your own computer.",
        sample: "door-heavy-vault",
      },
      {
        title: "Make a few versions",
        body: "Ask for several takes at once, so the same footstep or hit doesn't repeat all game.",
        sample: "chip-footsteps",
      },
      {
        title: "Keep each game separate",
        body: "Profiles give every game its own library in one install.",
      },
    ],
    shot: {
      src: "/product/app-sfx.webp",
      alt: "The SFX page: a prompt box with duration, variations, seed, steps and CFG beside a list of ten generated sounds, each with its licence badge, model and duration.",
    },
    faq: [
      {
        question: "Do I have to credit Mirli?",
        answer: "No. A mention is welcome, never required.",
      },
      {
        question: "Do these work in Godot, Unity and Roblox?",
        answer: "Yes. The downloads are MP3, and all three accept MP3 files.",
      },
      {
        question: "Do I need an account to download?",
        answer: "No. Open a sound and download it.",
      },
      {
        question: "Can I sell a game that uses the sounds I make myself?",
        answer: `That depends on the model. ${STABILITY_TERMS} Above that you need a licence from Stability AI. Other models have their own terms, shown before you download one. This is not legal advice.`,
      },
      {
        question: "Will my trailer get a Content ID claim?",
        answer:
          "Not from us: we never register library sounds with Content ID. You can't register them either.",
      },
      GENERATED,
      FORMATS,
      {
        question: `Are there really ${TOTAL} different sounds?`,
        answer:
          "That number counts every file. Many one-shots come in several takes of the same sound, and each take is counted.",
      },
      GPU,
    ],
    related: ["games", "games/retro-sounds", "games/music", "games/vibe-coding", "make/sound-effects", "alternatives/elevenlabs-sound-effects"],
  },
  {
    slug: "games-music",
    path: "games/music",
    seoTitle: "Free Music for Indie Games, Commercial Use | Mirli",
    seoDescription:
      "Make free music for your indie game: menu themes, level loops, boss fights and jingles. Runs on your own computer, with models that allow commercial use.",
    eyebrow: "Games · Music",
    headline: "Free music for your indie game",
    lede: "Type the style you want and get a track: a menu theme, a level loop, a boss fight. No account and no charge per track.",
    hero: "nes-title-screen-theme",
    button: { to: "/music/genre/game-music", label: "Hear the game music" },
    image: "/og/games-music.jpg",
    imageAlt: "Free music for your indie game, made with Mirli",
    licence: {
      title: "Can I use it in a game I sell?",
      body: "Yes, with the right model. ACE-Step 1.5 is MIT licensed: commercial use is allowed with no revenue limit. Stable Audio 3.0 Small Music is free for commercial use while you make under US$1 million a year, and Stability AI asks commercial users to register with it.",
      link: { to: "/models", label: "Every model's licence" },
    },
    listen: {
      title: "Listen first",
      links: [
        fromGenre("game-music", "Game music"),
        fromGenre("cinematic-ambient", "Cinematic and ambient"),
        fromGenre("dance-electronic", "Dance and electronic"),
        fromGenre("rock-folk-country", "Rock, folk and country"),
        fromCollection("chiptune-music", "Chiptune"),
        fromCollection("8bit-music", "8-bit music"),
      ],
    },
    tricksTitle: "Music for each part of the game",
    tricks: [
      {
        title: "Menus and shops",
        body: "Name the instruments, the tempo and the mood.",
        sample: "8bit-shop-menu-loop",
      },
      {
        title: "Boss fights",
        body: "Faster, heavier, in a minor key. Ask for a loop and say so in the prompt.",
        sample: "8bit-boss-theme-loop",
      },
      {
        title: "Trailers",
        body: "A slow build into a hit, for the store page.",
        sample: "inst-trailer",
      },
      {
        title: "Songs with words",
        body: "Give ACE-Step a lyric sheet and it sings it, for a credits song or an in-game radio.",
        sample: "song-own-machine",
      },
      {
        title: "Make a track longer",
        body: "ACE-Step can carry on from the end of a track you already like.",
      },
    ],
    shot: {
      src: "/product/app-music.webp",
      alt: "The Music page: a request form with model, licence, lyrics switch, styles and tempo beside seven generated tracks, each with its licence, model and length.",
    },
    faq: [
      {
        question: "Can I use the tracks on this site in my game?",
        answer:
          "Every track names the model that made it, and that model's licence applies. Mirli adds no terms of its own. The free sound library's licence covers the library only, not these tracks.",
      },
      {
        question: "Do the loops loop cleanly?",
        answer:
          "Not always. You can ask for a seamless loop in the prompt, but check the join in your engine and trim it if you hear it.",
      },
      {
        question: "How long can a track be?",
        answer: "Up to 60 seconds in one go on ACE-Step 1.5 Turbo and 120 on Stable Audio 3.0 Small Music.",
      },
      FREE,
      GPU,
      OFFLINE,
    ],
    related: ["games", "games/retro-sounds", "games/sound-effects", "alternatives/suno"],
  },
  {
    slug: "games-voices",
    path: "games/voices",
    seoTitle: "Free AI Voices for Game Characters | Mirli",
    seoDescription:
      "Type a line and hear your game character say it. Free voices for NPCs, narrators and announcers, with models that allow commercial use. No account.",
    eyebrow: "Games · Voices",
    headline: "Free voices for your game's characters",
    lede: "Type the line, pick a voice and get the audio. Good for NPCs, narrators, announcers and barks, with no charge per line.",
    hero: "quest-giver",
    button: { to: "/voices/#characters", label: "Hear the characters" },
    image: "/og/games-voices.jpg",
    imageAlt: "Free voices for your game's characters, made with Mirli",
    licence: {
      title: "Can I use them in a game I sell?",
      body: "Yes, with the right model. Kokoro is Apache 2.0, and Chatterbox and Chatterbox Turbo are MIT, so all three allow commercial use. Some other voice models don't, or set conditions.",
      link: { to: "/models", label: "Every model's licence" },
    },
    listen: {
      title: "Listen first",
      links: [
        { to: "/voices/#characters", label: "Characters", count: `${clipsIn("characters").length} clips` },
        { to: "/voices/#conversations", label: "Conversations", count: `${clipsIn("conversations").length} clips` },
        { to: "/voices/#cast", label: "Starter voices", count: `${VOICE_AGENTS.length} voices` },
        { to: "/voices/languages", label: "Kokoro voices", count: `${KOKORO_CLIPS.length} voices` },
      ],
    },
    tricksTitle: "Casting your game",
    tricks: [
      {
        title: "Start with a ready voice",
        body: `Mirli comes with ${VOICE_AGENTS.length} starter voices. Kokoro has ${KOKORO_CLIPS.length} more to pick from, in seven languages.`,
        sample: "ship-computer",
      },
      {
        title: "Push the performance",
        body: "Chatterbox has an exaggeration setting. This announcer has it turned up.",
        sample: "arena-announcer",
      },
      {
        title: "Clone your own voice",
        body: "Record a short clip and use it for a character. Only clone a voice you have permission to use.",
      },
      {
        title: "Voice a whole scene",
        body: "Give each line its own speaker. If one read is wrong, redo that line and keep the rest.",
      },
    ],
    shot: {
      src: "/product/app-voice-lab.webp",
      alt: "The Voice Lab: five saved voices as cards and in a table, three cloned from clips and two built into a model, each with its number of reads and a Try it button.",
    },
    faq: [
      {
        question: "Does it sound as good as a voice actor?",
        answer:
          "No. It suits prototypes, small parts and games with no voice budget. Listen to the clips here and decide.",
      },
      {
        question: "Can players tell it is AI?",
        answer:
          "Sometimes by ear. Chatterbox also puts a watermark in everything it makes, which its makers say survives MP3 compression and editing.",
      },
      {
        question: "Which languages can it speak?",
        answer:
          "Kokoro's voices cover English, Spanish, French, Italian, Brazilian Portuguese, Mandarin and Hindi. Other models add German, Japanese, Korean, Arabic and more.",
      },
      {
        question: "Is there anything else to install?",
        answer: "Kokoro needs eSpeak NG, a free program, installed first. Chatterbox doesn't.",
      },
      FREE,
      GPU,
    ],
    related: ["games", "games/sound-effects", "games/music", "make/voiceovers"],
  },
  {
    slug: "games-retro-sounds",
    path: "games/retro-sounds",
    seoTitle: "Free 8-Bit and Retro Game Sounds | Mirli",
    seoDescription:
      "Free 8-bit and retro game sounds to play and download: jumps, coins, power-ups, lasers, game overs and chiptune loops. Use them in your game, or make your own.",
    eyebrow: "Games · Retro sounds",
    headline: "Free 8-bit and retro game sounds",
    lede: "Jumps, coins, power-ups, lasers, game overs and chiptune loops. Play them here, download the MP3, or make your own.",
    hero: "retro-extra-life",
    button: { to: libraryPath("oneshot", "games"), label: "Browse free game sounds", lead: true },
    image: "/og/games-retro-sounds.jpg",
    imageAlt: "Free 8-bit and retro game sounds, from Mirli",
    licence: {
      title: "Can I use them in a game I sell?",
      body: "Sounds from the library: yes, free, with no credit needed. The sample collections go by the model that made each one. The effects are free for commercial use while you make under US$1 million a year and register with Stability AI. The chiptune music was made with ACE-Step 1.5, which is MIT licensed with no revenue limit.",
      link: { to: LICENCE_PATH, label: "Read the sound licence" },
    },
    listen: {
      title: "From the free library",
      links: [
        fromLibrary("oneshot", "games", "Game sounds"),
        fromLibrary("oneshot", "beeps", "Beeps"),
        fromLibrary("oneshot", "lasers", "Lasers"),
      ],
      more: {
        title: "Sample collections, each with its prompt",
        links: [
          fromCollection("8bit", "8-bit"),
          fromCollection("retro-game", "Retro game"),
          fromCollection("coin-pickup", "Coin pickup"),
          fromCollection("power-up", "Power-up"),
          fromCollection("game-over", "Game over"),
          fromCollection("laser", "Laser"),
          fromCollection("8bit-music", "8-bit music"),
          fromCollection("chiptune-music", "Chiptune music"),
        ],
      },
    },
    tricksLabel: "In the app",
    tricksTitle: "Make your own",
    tricks: [
      {
        title: "Effects",
        body: "Name the wave and the movement: “rising square wave notes, bright, dry”.",
        sample: "8bit-item-get",
      },
      {
        title: "Music",
        body: "Name the parts of the chip: square wave lead, triangle bass, noise drums.",
        sample: "nes-title-screen-theme",
      },
      {
        title: "Boss themes",
        body: "Ask for a loop, then check the join in your engine.",
        sample: "8bit-boss-theme-loop",
      },
    ],
    faq: [
      {
        question: "Are these ripped from old games?",
        answer:
          "No. They were all generated from a written prompt, and each sound's page shows it. A name like “NES” describes the style.",
      },
      {
        question: "Is it real chip audio?",
        answer:
          "No. It is a recording in that style, not a file you can load into a tracker or play on the original hardware.",
      },
      FORMATS,
      FREE,
      GPU,
    ],
    related: ["games", "games/sound-effects", "games/music", "games/vibe-coding"],
  },
  {
    slug: "games-vibe-coding",
    path: "games/vibe-coding",
    seoTitle: "Vibe Coding a Game? Let Claude Add the Sound | Mirli",
    seoDescription:
      "Connect Claude Code to Mirli with one command and ask for sound. It reads your game, lists the sound effects it needs, makes them and wires them in. Free.",
    eyebrow: "Games · Vibe coding",
    headline: "Vibe coding a game? Let Claude add the sound",
    lede: "Connect Claude Code to Mirli, then ask it to add sound to your game. It makes the files on your computer and puts them in your project.",
    hero: "coin-chime",
    button: { to: "/blog/bring-your-games-to-life", label: "Read how the film was made" },
    image: "/og/games-vibe-coding.jpg",
    imageAlt: "Vibe coding a game? Let Claude add the sound, with Mirli",
    film: {
      src: "/media/godot.mp4",
      poster: "/media/posters/godot.jpg",
      title: "Claude Code adds sound to a Godot game",
      label:
        "A Godot platformer playing its six generated sounds, then the Mirli library and Agents page showing the calls that made them.",
      caption:
        "Six sounds from one request. The win jingle came out wrong the first time and was made again. The music under the film is from an earlier Mirli film.",
    },
    command: {
      title: "Connect it",
      intro: "Download Mirli and open it, then run this in your terminal:",
      code: MCP_COMMAND,
      label: "Copy the connect command",
      after:
        "Then open the Agents page in Mirli and click Install all skills. Now ask Claude: “Add sound to my game.”",
      link: { to: "/mcp", label: "Cursor, Codex and other clients" },
    },
    licence: {
      title: "Can I sell the game?",
      body: `That depends on the model that made the sounds. ${STABILITY_TERMS} The licence is shown before you download a model.`,
      link: { to: "/models", label: "Every model's licence" },
    },
    tricksTitle: "What the sound pass does",
    tricks: [
      {
        title: "Reads your game",
        body: "It goes through the code and lists every moment that should make a sound.",
      },
      {
        title: "Shows you the list",
        body: "You approve or change it before anything is made.",
      },
      {
        title: "Makes each sound",
        body: "Several versions for things that repeat, like footsteps and coins.",
        sample: "chip-footsteps",
      },
      {
        title: "Puts them in the game",
        body: "It copies the files into your project and hooks each one up to the code that triggers it.",
      },
      {
        title: "Tells you what it did",
        body: "You get a list of files, the model and licence behind them, and anything it skipped.",
      },
    ],
    shot: {
      src: "/product/app-agents.webp",
      alt: "The Agents page: call counts for the day, the MCP address and the Claude Code command to copy, and the three agents that have connected.",
    },
    faq: [
      {
        question: "Does it do music and voices too?",
        answer: `The sound pass covers sound effects and ambience only. For music or character lines, ask for them separately: Claude gets ${MCP_TOOLS.length} tools, for music and speech as well.`,
      },
      {
        question: "Can Claude hear the sounds?",
        answer: "No. Play them yourself before you ship. If one is wrong, ask for another take.",
      },
      {
        question: "Does it only work with Godot?",
        answer:
          "No. It works from your project's code and saves the files in the format your project uses, whether that is Godot, Unity, Unreal or the web.",
      },
      {
        question: "Do I need Claude Code?",
        answer:
          "No. Cursor and Codex take the same skills, and any MCP client can connect and make sounds.",
      },
      FREE,
      GPU,
    ],
    related: ["games", "games/sound-effects", "games/music", "make/game-audio"],
  },
];

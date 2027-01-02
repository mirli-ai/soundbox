/**
 * Strings for the /music landing page (app/src/routes/music/hub.tsx), and for
 * the rail, play button and dock prompt it shares with /music/library and
 * /music/genre/* (app/src/routes/music/shared.tsx). Those two pages are not
 * translated and always read the English here.
 *
 * Track titles, artist names, genres, genre family names, model names, lyrics
 * and prompts come from content/music/* and content/sfx/game-music.ts and stay
 * in English: they are catalogue data, and what the audio actually says.
 */

import type { Plural } from "../format";

export default {
  seo: {
    title: "Free AI music generator: songs and instrumentals | Mirli",
    description:
      "Make instrumentals and songs with lyrics from a text prompt. Mirli is a free, open-source AI music generator. Hear {count} full-length tracks, from country and reggaeton to K-pop and drift phonk, with the exact prompt behind each one.",
    /** The breadcrumb name in the page's structured data. */
    breadcrumb: "Music",
  },
  /** The left rail, shared by every music page. */
  rail: {
    music: "Music",
    genres: "Genres",
    links: {
      overview: "Overview",
      library: "Library",
      craft: "How to prompt",
    },
    cta: {
      title: "Make your own",
      body: "Every prompt here is yours to copy, edit and render again.",
      action: "Open the generator",
    },
  },
  player: {
    play: "Play {title}",
    pause: "Pause {title}",
    copyCurrent: "Copy this track's prompt",
  },
  hero: {
    eyebrow: "Free · Open source · Runs on your machine",
    title: "Free AI music generator",
    lede: "Describe a track and get an instrumental, or a full song that sings your lyrics. Every example comes with the prompt that made it.",
    generate: "Generate your own",
    browse: "Browse the library",
  },
  /** The shelf of tracks under the hero. */
  listen: {
    title: "Listen",
    /** The link to the library beside the heading. */
    all: { one: "All {count} track", other: "All {count} tracks" } as Plural,
    /** `{models}` is the list of model names, each a link, joined by the page: "A, B and C". */
    madeWith: "Made with {models}.",
  },
  genres: {
    title: "Browse by genre",
  },
  how: {
    title: "How it works",
    /** The link to the prompting guide beside the heading. */
    more: "How to prompt",
    steps: {
      describe: {
        label: "Describe it",
        body: "Genre, instruments, tempo and mood, in plain words.",
      },
      lyrics: {
        label: "Add lyrics",
        body: "Optional. Tag the verse and chorus and the model sings them.",
      },
      render: {
        label: "Render it",
        body: "On your own machine, free, with no account and no per-track bill.",
      },
    },
  },
  faq: {
    title: "Questions",
    items: {
      free: {
        question: "Is it really free?",
        answer:
          "Yes. Mirli is MIT-licensed and the music models run on your own machine, so there is no account, subscription or credit system.",
      },
      commercial: {
        question: "Can I use the music commercially?",
        answer:
          "That depends on the model that rendered it, and every track names its model. ACE-Step 1.5 is MIT, with no revenue threshold. Stable Audio 3.0 Small Music is free for commercial use below USD $1M in annual revenue.",
      },
      vocals: {
        question: "Can it sing my lyrics?",
        answer:
          "Yes. ACE-Step 1.5 and MiniMax-Music3 take a lyric sheet and sing it. The songs here are sung in English, Spanish, Portuguese and Korean.",
      },
      hardware: {
        question: "What hardware do I need?",
        answer:
          "Stable Audio 3.0 Small Music needs about 2.4 GB of video memory and ACE-Step 1.5 Turbo about 7.1 GB. The XL models need about 14 GB. Every model also runs on the processor, more slowly.",
      },
    },
  },
  /** The closing line and button at the foot of the page. */
  closing: {
    body: "Make the next one yourself.",
    download: "Download Mirli",
  },
};

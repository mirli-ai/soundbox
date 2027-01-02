/**
 * The tool registry: every self-contained thing Mirli can do, once.
 *
 * The Tools page draws its grid from this list, and a new tool gets onto that
 * page by adding an entry and a picture here, its words in
 * i18n/en/app/shell.ts and a lazy route in App.tsx.
 * Nothing else has to know it exists. A tool behind a build flag (lib/features.ts) is left out
 * of the list entirely, so the grid never shows a card that leads nowhere.
 */

import audiobooksImage from "@/assets/tools/audiobooks.webp";
import callsImage from "@/assets/tools/calls.webp";
import chatImage from "@/assets/tools/chat.webp";
import cloneVoiceImage from "@/assets/tools/clone-voice.webp";
import consoleImage from "@/assets/tools/console.webp";
import convertVocalsImage from "@/assets/tools/convert-vocals.webp";
import dubbingImage from "@/assets/tools/dubbing.webp";
import musicImage from "@/assets/tools/music.webp";
import musicBuilderImage from "@/assets/tools/music-builder.webp";
import scriptBuilderImage from "@/assets/tools/script-builder.webp";
import sfxImage from "@/assets/tools/sfx.webp";
import singingVoicesImage from "@/assets/tools/singing-voices.webp";
import speechImage from "@/assets/tools/speech.webp";
import { CALLS_ENABLED, SING_ENABLED } from "@/lib/features";
import { getText } from "@/i18n/app";
import { shellText } from "@/i18n/en/app/shell";

export type ToolId = keyof (typeof shellText)["en"]["tools"]["items"];

export interface Tool {
  /** Also where its name and its one-line blurb are, in `shellText.tools.items`. */
  id: ToolId;
  /** Where the tool opens: a route inside the shell. */
  to: string;
  /** The card's picture, 16:10 (scripts/gen-tool-covers.py). */
  image: string;
  /** Not released yet: the card carries a tag. */
  beta?: boolean;
  /** Extra words search should find it by. */
  keywords?: string;
}

export const TOOLS: Tool[] = [
  {
    id: "music",
    to: "/library/music",
    image: musicImage,
    keywords: "song track lyrics generate",
  },
  {
    id: "sfx",
    to: "/library/sfx",
    image: sfxImage,
    keywords: "sfx foley ambience generate",
  },
  {
    id: "speech",
    to: "/library/speech",
    image: speechImage,
    keywords: "tts narration voiceover read",
  },
  {
    id: "script-builder",
    to: "/studio?builder=script",
    image: scriptBuilderImage,
    keywords: "studio dialogue scene story podcast",
  },
  {
    id: "music-builder",
    to: "/studio?builder=music",
    image: musicBuilderImage,
    keywords: "studio daw arrange mix",
  },
  {
    id: "clone-voice",
    to: "/voice/new/clone",
    image: cloneVoiceImage,
    keywords: "voice lab clone record",
  },
  {
    id: "audiobooks",
    to: "/audiobooks",
    image: audiobooksImage,
    keywords: "book narrate chapters listen",
  },
  {
    id: "dubbing",
    to: "/dubs",
    image: dubbingImage,
    beta: true,
    keywords: "dub translate translation language spanish subtitles movie film",
  },
  ...(SING_ENABLED
    ? ([
        {
          id: "convert-vocals",
          to: "/voice/convert",
          image: convertVocalsImage,
          beta: true,
          keywords: "singing voice swap cover",
        },
        {
          id: "singing-voices",
          to: "/voice/singing",
          image: singingVoicesImage,
          beta: true,
          keywords: "sing train vocals",
        },
      ] satisfies Tool[])
    : []),
  ...(CALLS_ENABLED
    ? ([
        {
          id: "calls",
          to: "/calls",
          image: callsImage,
          beta: true,
          keywords: "real-time talk character conversation",
        },
      ] satisfies Tool[])
    : []),
  {
    id: "console",
    to: "/console",
    image: consoleImage,
    keywords: "knobs panel generate",
  },
  {
    id: "chat",
    to: "/chat",
    image: chatImage,
    keywords: "generate assistant conversation",
  },
];

/** The tools whose name, blurb (here or in English) or keywords contain every word typed. */
export function searchTools(query: string, tools: Tool[] = TOOLS): Tool[] {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return tools;
  const here = getText(shellText).tools.items;
  const en = shellText.en.tools.items;
  return tools.filter((t) => {
    const hay = [here[t.id].name, here[t.id].blurb, en[t.id].name, en[t.id].blurb, t.keywords ?? ""].join(" ").toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}

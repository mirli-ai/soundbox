/**
 * The tool registry: every self-contained thing Mirli can do, once.
 *
 * The Tools page draws its grid from this list, and a new tool gets onto that
 * page by adding an entry and a picture here and a lazy route in App.tsx.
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

export interface Tool {
  id: string;
  name: string;
  /** One line, shown on the card. Search matches it too. */
  blurb: string;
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
    name: "Music",
    blurb: "Songs and instrumentals from a prompt",
    to: "/library/music",
    image: musicImage,
    keywords: "song track lyrics generate",
  },
  {
    id: "sfx",
    name: "Sound Effects",
    blurb: "Effects, foley and ambience from a prompt",
    to: "/library/sfx",
    image: sfxImage,
    keywords: "sfx foley ambience generate",
  },
  {
    id: "speech",
    name: "Text to Speech",
    blurb: "Text read in any voice",
    to: "/library/speech",
    image: speechImage,
    keywords: "tts narration voiceover read",
  },
  {
    id: "script-builder",
    name: "Script Builder",
    blurb: "Cast a script and lay it on a timeline",
    to: "/studio?builder=script",
    image: scriptBuilderImage,
    keywords: "studio dialogue scene story podcast",
  },
  {
    id: "music-builder",
    name: "Music Builder",
    blurb: "Arrange takes, stems and effects on a timeline",
    to: "/studio?builder=music",
    image: musicBuilderImage,
    keywords: "studio daw arrange mix",
  },
  {
    id: "clone-voice",
    name: "Clone a Voice",
    blurb: "A new voice from a short recording",
    to: "/voice/new/clone",
    image: cloneVoiceImage,
    keywords: "voice lab clone record",
  },
  {
    id: "audiobooks",
    name: "Audiobooks",
    blurb: "A manuscript narrated chapter by chapter",
    to: "/audiobooks",
    image: audiobooksImage,
    keywords: "book narrate chapters listen",
  },
  {
    id: "dubbing",
    name: "Video Dubbing",
    blurb: "A short video spoken in Spanish",
    to: "/dubs",
    image: dubbingImage,
    beta: true,
    keywords: "dub translate translation language spanish subtitles movie film",
  },
  ...(SING_ENABLED
    ? [
        {
          id: "convert-vocals",
          name: "Convert Vocals",
          blurb: "A vocal re-sung in another voice",
          to: "/voice/convert",
          image: convertVocalsImage,
          beta: true,
          keywords: "singing voice swap cover",
        },
        {
          id: "singing-voices",
          name: "Singing Voices",
          blurb: "Train a voice that sings",
          to: "/voice/singing",
          image: singingVoicesImage,
          beta: true,
          keywords: "sing train vocals",
        },
      ]
    : []),
  ...(CALLS_ENABLED
    ? [
        {
          id: "calls",
          name: "Calls",
          blurb: "Live voice calls with characters",
          to: "/calls",
          image: callsImage,
          beta: true,
          keywords: "real-time talk character conversation",
        },
      ]
    : []),
  {
    id: "console",
    name: "Console",
    blurb: "Generate from a hardware-style front panel",
    to: "/console",
    image: consoleImage,
    keywords: "knobs panel generate",
  },
  {
    id: "chat",
    name: "Chat",
    blurb: "Describe a sound and refine it in a thread",
    to: "/chat",
    image: chatImage,
    keywords: "generate assistant conversation",
  },
];

/** The tools whose name, blurb or keywords contain every word typed. */
export function searchTools(query: string, tools: Tool[] = TOOLS): Tool[] {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return tools;
  return tools.filter((t) => {
    const hay = `${t.name} ${t.blurb} ${t.keywords ?? ""}`.toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}

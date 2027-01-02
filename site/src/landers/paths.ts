/**
 * The address of every landing page, apart from their words: the router needs
 * the addresses on every page of the site, and the words only on their own.
 */
export const LANDER_PATHS = [
  "alternatives/elevenlabs",
  "alternatives/elevenlabs-sound-effects",
  "alternatives/suno",
  "make/sound-effects",
  "make/game-audio",
  "make/voiceovers",
  "audiobooks",
  "make/epub-to-audiobook",
  "make/pdf-to-audiobook",
  "games",
  "games/sound-effects",
  "games/music",
  "games/voices",
  "games/retro-sounds",
  "games/vibe-coding",
] as const;

export type LanderPath = (typeof LANDER_PATHS)[number];

/**
 * Content for the `/voices` landing page: the starter voices and the spoken
 * clips they read.
 *
 * Each is a voice and a model with a name and a job, saved in Voice Lab on first
 * launch (`server/src/voices/starters.ts`; a test keeps the two in step).
 * Clones are made only from reference clips we are free to use: the GLOBE_V2
 * speakers (a Common Voice derivative, CC0-1.0). Nobody's real voice is copied.
 *
 * Audio lives in `site/public/voices/<slug>.mp3` with durations in
 * `site/public/voices/manifest.json`, both written by
 * `scripts/gen-voice-clips.ts`, which imports this file. Change a line here and
 * re-run that script for the slug.
 */

export type VoiceModelId =
  | "audiocpp-kokoro"
  | "audiocpp-chatterbox"
  | "audiocpp-chatterbox-turbo";

export const VOICE_MODEL_NAMES: Record<VoiceModelId, string> = {
  "audiocpp-kokoro": "Kokoro 82M",
  "audiocpp-chatterbox": "Chatterbox",
  "audiocpp-chatterbox-turbo": "Chatterbox Turbo",
};

export interface VoiceAgent {
  slug: string;
  name: string;
  /** What the agent does, in a few words. */
  role: string;
  model: VoiceModelId;
  /** The voice name Mirli resolves: a model's own preset or a saved clone. */
  voice: string;
  kind: "preset" | "clone";
  /** Request options for this voice on every line it reads. */
  delivery?: Record<string, string>;
  /** Portrait under `site/public/voices/cast/`. */
  portrait: string;
  alt: string;
}

export const VOICE_AGENTS: VoiceAgent[] = [
  {
    slug: "juno",
    name: "Juno",
    role: "Support agent",
    model: "audiocpp-kokoro",
    voice: "af_heart",
    kind: "preset",
    portrait: "juno.webp",
    alt: "A small white ceramic desk robot tilting its head, one amber eye.",
  },
  {
    slug: "atlas",
    name: "Atlas",
    role: "Narrator",
    model: "audiocpp-kokoro",
    voice: "bm_george",
    kind: "preset",
    portrait: "atlas.webp",
    alt: "An old wooden valve radio standing upright, its dial glowing amber.",
  },
  {
    slug: "wren",
    name: "Wren",
    role: "Game character",
    model: "audiocpp-chatterbox",
    voice: "NF Wren",
    kind: "clone",
    delivery: { exaggeration: "0.8" },
    portrait: "wren.webp",
    alt: "A brass clockwork bird perched on a twig, one amber eye.",
  },
  {
    slug: "otis",
    name: "Otis",
    role: "Radio host",
    model: "audiocpp-chatterbox",
    voice: "NF Otis",
    kind: "clone",
    delivery: { exaggeration: "0.7" },
    portrait: "otis.webp",
    alt: "A vintage broadcast microphone, an amber on-air lamp behind it.",
  },
  {
    slug: "sol",
    name: "Sol",
    role: "Sleep and focus guide",
    model: "audiocpp-kokoro",
    voice: "af_nicole",
    kind: "preset",
    portrait: "sol.webp",
    alt: "A smooth stone robot resting with its eyes closed, a faint amber glow.",
  },
  {
    slug: "pip",
    name: "Pip",
    role: "Bedtime storyteller",
    model: "audiocpp-kokoro",
    voice: "am_puck",
    kind: "preset",
    portrait: "pip.webp",
    alt: "A tiny tin wind-up robot with an amber bulb on its antenna.",
  },
  {
    slug: "dex",
    name: "Dex",
    role: "Coding agent",
    model: "audiocpp-chatterbox-turbo",
    voice: "default",
    kind: "preset",
    portrait: "dex.webp",
    alt: "A dark graphite robot head in profile with a thin amber visor.",
  },
  {
    slug: "marisol",
    name: "Marisol",
    role: "Concierge",
    model: "audiocpp-kokoro",
    voice: "ef_dora",
    kind: "preset",
    portrait: "marisol.webp",
    alt: "A terracotta clay robot in a woven scarf beside an amber lantern.",
  },
];

export function agentBySlug(slug: string): VoiceAgent | undefined {
  return VOICE_AGENTS.find((a) => a.slug === slug);
}

export type ClipSection = "intro" | "narration" | "assistants" | "characters" | "conversations" | "languages";

export interface ClipLine {
  /** A cast member, whose voice and model read the line. */
  agent?: string;
  /** Or a voice of its own (the Kokoro samples in `kokoro.ts`). */
  voice?: { model: VoiceModelId; voice: string; kind: "preset" | "clone" };
  speaker?: string;
  text: string;
}

export interface VoiceClip {
  slug: string;
  title: string;
  section: ClipSection;
  lines: ClipLine[];
  /** Kokoro samples: the language's own name, and a short code for the tile. */
  language?: { name: string; code: string };
  /** Overrides the agent's delivery for this clip. */
  delivery?: Record<string, string>;
}

export const VOICE_CLIPS: VoiceClip[] = [
  /* --------------------------------------------- each agent says hello */
  {
    slug: "juno-hello",
    title: "Juno says hello",
    section: "intro",
    lines: [
      {
        agent: "juno",
        text: "Hi, I'm Juno. I found your order. It left the warehouse this morning, and it should be with you on Thursday. Anything else I can help with?",
      },
    ],
  },
  {
    slug: "atlas-hello",
    title: "Atlas says hello",
    section: "intro",
    lines: [
      {
        agent: "atlas",
        text: "My name is Atlas. Give me a chapter, a script or a long article, and I'll read it to you properly, all the way to the end.",
      },
    ],
  },
  {
    slug: "wren-hello",
    title: "Wren says hello",
    section: "intro",
    lines: [
      {
        agent: "wren",
        text: "Oh, you're new here. I'm Wren. I know where the key is, but I'm not going to make it easy for you.",
      },
    ],
  },
  {
    slug: "otis-hello",
    title: "Otis says hello",
    section: "intro",
    lines: [
      {
        agent: "otis",
        text: "Good evening, and welcome back. I'm Otis, it's a quarter past midnight, and we've got the whole night ahead of us.",
      },
    ],
  },
  {
    slug: "sol-hello",
    title: "Sol says hello",
    section: "intro",
    lines: [
      {
        agent: "sol",
        text: "Hello. I'm Sol. Find somewhere comfortable, let your shoulders drop, and we'll take this slowly.",
      },
    ],
  },
  {
    slug: "pip-hello",
    title: "Pip says hello",
    section: "intro",
    lines: [
      {
        agent: "pip",
        text: "Hi! I'm Pip! I know a story about a robot who wanted to touch the moon. Do you want to hear it?",
      },
    ],
  },
  {
    slug: "dex-hello",
    title: "Dex says hello",
    section: "intro",
    lines: [
      {
        agent: "dex",
        text: "Hey, I'm Dex. The build is green, I fixed the flaky test, and I left you a note about the one change I wasn't sure about.",
      },
    ],
  },
  {
    slug: "marisol-hello",
    title: "Marisol says hello",
    section: "intro",
    lines: [
      {
        agent: "marisol",
        text: "Hola, soy Marisol. Bienvenidos al hotel. Su habitación ya está lista, y el desayuno se sirve en la terraza hasta las diez.",
      },
    ],
  },

  /* -------------------------------------------------------- narration */
  {
    slug: "audiobook-opening",
    title: "Audiobook opening",
    section: "narration",
    lines: [
      {
        agent: "atlas",
        text: "The lighthouse keeper had not spoken to anyone in eleven days. On the twelfth, a letter arrived, addressed to a man who had been dead for forty years.",
      },
    ],
  },
  {
    slug: "documentary",
    title: "Documentary voiceover",
    section: "narration",
    lines: [
      {
        agent: "atlas",
        text: "Every spring, the river climbs three metres in a single week. The town stopped fighting it a long time ago. Now, it simply moves upstairs.",
      },
    ],
  },
  {
    slug: "podcast-cold-open",
    title: "Podcast cold open",
    section: "narration",
    lines: [
      {
        agent: "otis",
        text: "Welcome back to Low Tide. Tonight, the sounds you stop hearing. The fridge, the traffic, the clock in the hallway. And what happens when they stop.",
      },
    ],
  },
  {
    slug: "sleep-story",
    title: "Sleep story",
    section: "narration",
    lines: [
      {
        agent: "sol",
        text: "Breathe in slowly, and out. Somewhere far away, rain is starting on a tin roof. There is nowhere you need to be.",
      },
    ],
  },

  /* ------------------------------------------- assistants and agents */
  {
    slug: "voicemail-greeting",
    title: "Voicemail greeting",
    section: "assistants",
    lines: [
      {
        agent: "juno",
        text: "You've reached the front desk at Harbour Dental. We're with a patient right now. Leave your name and number, and we'll call you back within the hour.",
      },
    ],
  },
  {
    slug: "appointment-reminder",
    title: "Appointment reminder",
    section: "assistants",
    lines: [
      {
        agent: "juno",
        text: "Just a reminder that your appointment is tomorrow at half past nine. If you need to move it, reply to this message and I'll find you a new time.",
      },
    ],
  },
  {
    slug: "build-report",
    title: "Coding agent status",
    section: "assistants",
    lines: [
      {
        agent: "dex",
        text: "Three tests were failing on main. Two were a typo in the fixture, so I fixed those. The third looks like a real bug in the date parser, and I'd like you to look at it before I touch it.",
      },
    ],
  },
  {
    slug: "daily-briefing",
    title: "Daily briefing",
    section: "assistants",
    lines: [
      {
        agent: "dex",
        text: "Morning. You've got three meetings today. The two o'clock moved to Thursday, so there's a free hour after lunch. It's going to rain around five.",
      },
    ],
  },

  /* ------------------------------------------- characters and games */
  {
    slug: "quest-giver",
    title: "Quest giver",
    section: "characters",
    lines: [
      {
        agent: "wren",
        text: "You came all this way for the key? Then find the river first. Follow the lanterns, and whatever you do, don't stop for anything that calls your name.",
      },
    ],
  },
  {
    slug: "ship-computer",
    title: "Ship's computer",
    section: "characters",
    lines: [
      {
        agent: "dex",
        text: "Hull breach on deck four. Sealing the doors in ten seconds. I'd move quickly, if I were you.",
      },
    ],
  },
  {
    slug: "arena-announcer",
    title: "Arena announcer",
    section: "characters",
    delivery: { exaggeration: "1.3" },
    lines: [
      {
        agent: "otis",
        text: "Ladies and gentlemen! In the blue corner, undefeated in forty rounds, the one, the only, the Iron Kettle!",
      },
    ],
  },
  {
    slug: "bedtime-story",
    title: "Bedtime story",
    section: "characters",
    lines: [
      {
        agent: "pip",
        text: "And the little robot climbed to the very top of the hill, looked up at all the stars, and said, I think that one is mine.",
      },
    ],
  },

  /* ---------------------------------------------------- conversations */
  {
    slug: "support-call",
    title: "A support call",
    section: "conversations",
    lines: [
      { agent: "otis", speaker: "Caller", text: "Hi. My parcel says delivered, but it isn't here." },
      {
        agent: "juno",
        speaker: "Juno",
        text: "Sorry about that. I can see the driver left it by the back door at ten past two. Could you have a look there?",
      },
      { agent: "otis", speaker: "Caller", text: "Oh. Yes, it's there. Thank you." },
      { agent: "juno", speaker: "Juno", text: "No problem at all. Enjoy it." },
    ],
  },
  {
    slug: "game-scene",
    title: "A scene from a game",
    section: "conversations",
    lines: [
      { agent: "atlas", speaker: "Narrator", text: "The tower door was already open." },
      { agent: "wren", speaker: "Wren", text: "You're late. The lanterns went out an hour ago." },
      { agent: "dex", speaker: "Guard", text: "Nobody goes up tonight. Captain's orders." },
      { agent: "wren", speaker: "Wren", text: "Then it's a good thing I'm not nobody." },
    ],
  },
];

export function clipsIn(section: ClipSection): VoiceClip[] {
  return VOICE_CLIPS.filter((c) => c.section === section);
}

/** The agents heard in a clip, in order of first appearance. */
export function clipAgents(clip: VoiceClip): VoiceAgent[] {
  const seen: VoiceAgent[] = [];
  for (const line of clip.lines) {
    const agent = line.agent ? agentBySlug(line.agent) : undefined;
    if (agent && !seen.includes(agent)) seen.push(agent);
  }
  return seen;
}

/** The models a clip was read on, for its row. */
export function clipModels(clip: VoiceClip): VoiceModelId[] {
  const models = new Set<VoiceModelId>();
  for (const line of clip.lines) {
    const model = line.voice?.model ?? (line.agent ? agentBySlug(line.agent)?.model : undefined);
    if (model) models.add(model);
  }
  return [...models];
}

/** The words of a clip as one string: the script, with speakers for a dialogue. */
export function clipScript(clip: VoiceClip): string {
  return clip.lines.map((l) => (l.speaker ? `${l.speaker}: ${l.text}` : l.text)).join("\n");
}

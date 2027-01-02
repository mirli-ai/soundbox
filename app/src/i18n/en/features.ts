/**
 * Strings for the feature pages (site/src/features/). Prompts, the lines voices read and model names stay English.
 */
export default {
  shared: {
    /** The label on a page whose feature is on main but not in a release. */
    next: "Coming in the next version",
    /** Under the download button on the same pages. */
    notYet: "The current download doesn't have this yet.",
    guide: "Read the guide",
    questions: "Questions",
    more: "More",
    loading: "Loading",
    failed: "The sound didn't load. Try again.",
  },
  voiceDesign: {
    /** The link to this page from others. */
    link: "Describe a voice",
    seo: {
      title: "AI voice design: describe a voice, then hear it | Mirli",
      description:
        "Write what someone should sound like and hear three voices that fit. Keep the one you like and use it anywhere in Mirli. Free, open source, on your own computer.",
    },
    title: "Describe a voice",
    lede: "Write what someone should sound like. Mirli reads a line in three different voices, and you keep the one you like.",
    demo: "Five voices we asked for",
    takes: "One description, three takes",
    take: "Take {n}",
    note: "These are real takes from VoxCPM2. We picked one of three for each description and evened out the volume.",
    steps: {
      title: "How to make one",
      items: [
        "In Voice Lab, open Describe and write the age, pitch, pace and mood you want.",
        "Play the three takes. If none of them fits, change a word and try again.",
        "Name the one you like and save it. You can pick it wherever Mirli asks for a voice.",
      ],
    },
    questions: [
      {
        question: "Which models can do this?",
        answer:
          "VoxCPM2 is the one we've tested. It speaks 30 languages and keeps reading in the voice it made. Qwen3 TTS VoiceDesign covers 10 languages, and the Irodori VoiceDesign models are for Japanese.",
      },
      {
        question: "Can I use the voice in something I sell?",
        answer: "With VoxCPM2, yes. It's Apache 2.0, which allows commercial use. Other models have their own terms, and each model's page lists them.",
      },
      {
        question: "Can my coding agent do it?",
        answer: "Yes. It's the mirli.design_voice tool over MCP, or POST /api/voices/design if you're writing your own code.",
      },
    ],
    links: { voices: "Hear the built-in voices" },
  },
  loops: {
    link: "Seamless loops",
    seo: {
      title: "Seamless loop maker for sound effects and ambience | Mirli",
      description:
        "Make rain, engine and room sounds that repeat with no gap. Hear a loop next to an ordinary take, then make your own on your computer for free.",
    },
    title: "Loops with no gap",
    lede: "Rain, engines, a fire in the next room. Turn on Loop and the end of the sound runs back into the start, so it can play for as long as you need.",
    demo: {
      sound: "Sound",
      setting: "Loop setting",
      on: "Loop on",
      off: "Loop off",
    },
    sounds: {
      campfire: "Campfire",
      engine: "Engine room",
      rain: "Rain",
      cave: "Cave",
    },
    note: "Same prompt both times, and both set to repeat. With Loop off you can hear the sound fade and start over.",
    steps: {
      title: "How to make one",
      items: [
        "Open the SFX tab and describe a sound that carries on, like wind or a machine.",
        "Set a duration of 2 seconds or more, then click Loop.",
        "Generate it, and click Repeat this sound in the player to hear it go round.",
      ],
    },
    questions: [
      {
        question: "Will it loop in my game engine?",
        answer:
          "The WAV file carries its loop points, and engines that read them will loop it on import. In Godot 4, leave the import's Loop Mode on Detect From WAV.",
      },
      {
        question: "Why is my loop a different length from what I asked for?",
        answer: "Mirli looks for the spot where the end best meets the start, so it can land a little early or late. We asked for 8 seconds of rain here and got 7.",
      },
      {
        question: "Can I loop a sound I already have?",
        answer: "Yes. Drag across its waveform and click Set loop to mark the part that repeats. That only marks it. It doesn't smooth the join.",
      },
    ],
    links: { sfx: "Browse sound effects", library: "Free sound library" },
  },
};

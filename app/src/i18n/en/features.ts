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
  mastering: {
    link: "Master a song",
    seo: {
      title: "Free music mastering on your own computer | Mirli",
      description:
        "Hear one song with three masters, warm, balanced and bright, all at the same loudness. Then master your own mix on your computer, with nothing to upload.",
    },
    title: "Master a song",
    lede: "Pick a sound and how loud it should be. Mirli makes a mastered copy and leaves your mix alone.",
    demo: {
      song: "Porch light song",
      version: "Version",
    },
    versions: {
      original: { name: "Your mix", does: "The song as it was generated." },
      warm: { name: "Warm", does: "Fuller lows, softer highs, firmer compression." },
      balanced: { name: "Balanced", does: "Light compression and a little width. Close to the mix." },
      bright: { name: "Bright", does: "More top end, a wider image, slightly leaner lows." },
    },
    note: "All four play at the same loudness here, so you're comparing the sound and not the volume. We made the song in Mirli with ACE-Step 1.5.",
    steps: {
      title: "How to do it",
      items: [
        "Open a sound's menu and choose Master.",
        "Pick Warm, Balanced or Bright, then how loud: low, medium or high.",
        "Switch between the original and the master as they play. The studio has the same choices under Export.",
      ],
    },
    questions: [
      {
        question: "How loud should I go?",
        answer:
          "Medium aims for -14 LUFS, low for -16 and high for -11. Whichever you pick, the true peak stays at or under -1 dBTP.",
      },
      {
        question: "Is it AI?",
        answer: "No. It's an equaliser, a compressor, a stereo width control and a limiter, set up for you. It runs on your computer and nothing is uploaded.",
      },
      {
        question: "Will it fix a bad mix?",
        answer: "No. If the vocal is too quiet, change the mix first. For a song that's already finished, you can split it into stems and rebalance those.",
      },
    ],
    links: { stems: "Mix a song's stems", music: "Listen to music made in Mirli" },
  },
  stems: {
    link: "Mix a song's stems",
    seo: {
      title: "Stem mixer: turn the vocals up or down in a song | Mirli",
      description:
        "Split a song into stems, then set the volume of each, mute it or play it alone. Try the mixer on this page. Free, and it runs on your computer.",
    },
    title: "Mix a song's stems",
    lede: "Split a song, then turn the vocals down, mute them or hear them on their own. Save the mix when it sounds right.",
    demo: {
      song: "Porch light song",
      vocals: "Vocals",
      instrumental: "Instrumental",
      /** The slider's name: `Vocals volume`. */
      volume: "{stem} volume",
      mute: "Mute",
      solo: "Solo",
    },
    note: "We made this song in Mirli with ACE-Step 1.5 and split it with Mel-Band RoFormer.",
    steps: {
      title: "How to do it",
      items: [
        "Open a track and click Split into stems.",
        "Under Stems, press play and set the volume, mute and solo for each one.",
        "Click Save this mix for a new sound, or Download stems for a zip with every part.",
      ],
    },
    questions: [
      {
        question: "What can I do with the current version?",
        answer: "It splits a song and plays the stems together, with a mute for each. New here are volume, solo, saving the mix and the zip download.",
      },
      {
        question: "How many stems will I get?",
        answer:
          "It depends on the model. Mel-Band RoFormer splits a song into vocals and everything else. HTDemucs gives you vocals, drums, bass and other, but its weights are for research only.",
      },
      {
        question: "Can I use any song?",
        answer: "Use your own, or one you have permission to work on. Splitting a song doesn't give you any rights to it.",
      },
    ],
    links: { splitter: "Free centre and side splitter in your browser", mastering: "Master a song" },
  },
  gameExport: {
    link: "Export for game engines",
    seo: {
      title: "Export sounds for Godot, Unity and Unreal | Mirli",
      description:
        "Hear four game sounds, see how Mirli exports them for Godot, Unity, Unreal, the web and mobile, and download the files to try in your own project.",
    },
    title: "Sounds ready for your engine",
    lede: "Pick an engine and Mirli exports your sounds in a format it imports well, with file names to match. Download a pack and try it in your project.",
    demo: {
      preset: "Export preset",
      web: "Web",
      mobile: "Mobile",
      mono: "mono",
      stereo: "same channels as the original",
      ffmpeg: "needs ffmpeg",
      /** `{preset}` is Godot, Unity, Unreal, Web or Mobile. */
      download: "Download the {preset} files",
    },
    note: "Each zip is exactly what Mirli exported, with a manifest.json that lists every file. We made the sounds with Stable Audio 3.",
    steps: {
      title: "How to do it",
      items: [
        "In the library, narrow the list to the sounds you want and click Export.",
        "Pick a preset and change anything you like.",
        "Click Export. The files land together in one new folder.",
      ],
    },
    questions: [
      {
        question: "Where do the settings come from?",
        answer:
          "Mostly from the engines' own manuals. Godot's suggests WAV for short effects and says most of them can be mono, and Unreal's recommends 16-bit files.",
      },
      {
        question: "Can I change a preset?",
        answer: "Yes. Change the settings in the export window and save them as your own preset.",
      },
      {
        question: "What about music?",
        answer: "There's a second Godot preset for music that writes OGG Vorbis and keeps stereo tracks in stereo.",
      },
      {
        question: "Do I need to install anything else?",
        answer: "Only for MP3 and OGG files, so the Web, Mobile and Godot music presets. Mirli uses ffmpeg to write those and doesn't include it. WAV works as it is.",
      },
      {
        question: "Will my loops still loop?",
        answer: "Exported files don't keep their loop points. For a loop, download the sound's WAV from the library instead.",
      },
    ],
    links: { loops: "Make a seamless loop", games: "Mirli for game makers" },
  },
};

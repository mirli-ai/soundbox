/**
 * Strings for the /models page (app/src/routes/models-hub.tsx, with
 * components/models-list.tsx, models-disclaimer.tsx and the licence chip in
 * models-license.tsx).
 *
 * Model names, vendors and licence names stay in English. The per-model pages
 * are English only and read content/models/models.ts directly.
 */
export default {
  seo: {
    title: "Open-weight audio models: specs and licences | Mirli",
    description:
      "{total} open-weight audio models for sound effects, music, speech and stem separation, run locally through audio.cpp with no Python. Licence findings for each, with sources.",
  },
  title: "Every model Mirli can run",
  lede: "Mirli does not train models. It runs {total} open-weight models made by other people (sound effects, music, speech and stem separation) on your own machine through audio.cpp. This page records what a reading of each one's licence found, with a link to every source consulted.",
  stats: {
    total: "models in the catalog",
    listed: "on by default; the rest are opt-in",
    nonCommercial: "non-commercial: you may not sell what they make",
    unconfirmed: "with unconfirmed licences",
  },
  install: "Install Mirli",
  whatIs: "What Mirli is",
  /** `{categories}` is the category names joined with " · ". */
  footer:
    "Categories: {categories}. Every entry links to the model's own repository and licence. Check those primary sources before you rely on a summary here.",
  categories: {
    sfx: {
      label: "Sound effects",
      blurb: "Text-to-audio for foley, impacts, ambience — the thing Mirli was built for.",
    },
    music: {
      label: "Music",
      blurb:
        "Text-to-music, some of it lyrics-conditioned, some able to extend or re-render a clip you already have.",
    },
    voice: {
      label: "Voice",
      blurb:
        "Text-to-speech and voice conversion. The licences here are the most restrictive in the catalog, and the consent questions are the sharpest.",
    },
    utility: {
      label: "Utility",
      blurb: "Not generators. These take audio you already have and pull it apart into stems.",
    },
  },
  /** The tags on each row; `title` is the tooltip. */
  status: {
    optIn: {
      label: "Opt-in",
      title: "Catalogued but hidden until you switch it on in Settings.",
    },
    verified: {
      label: "Run here",
      title:
        "Someone here has run this model end-to-end through Mirli. Not a quality or licence claim.",
    },
    untested: {
      label: "Untested here",
      title: "Catalogued from the model card and the loader, but never run end-to-end here.",
    },
  },
  /** The licence chip: `short` on each row, `label` as its tooltip and on the model pages. */
  licence: {
    yes: { label: "Commercial use permitted", short: "Commercial OK" },
    conditional: { label: "Commercial use: conditions apply", short: "Conditional" },
    no: { label: "Non-commercial only", short: "Non-commercial" },
    unknown: { label: "Terms unconfirmed", short: "Unconfirmed" },
  },
  engine: {
    title: "Every model here runs through audio.cpp",
    about:
      "<repo>audio.cpp</repo> is a ggml-based C++ inference engine — the audio equivalent of llama.cpp — with CUDA, HIP/ROCm, Metal, Vulkan and CPU backends. It is Apache-2.0 licensed, an independent project that Mirli builds on.",
    noPython:
      "The practical consequence is the whole reason this list looks the way it does: <strong>there is no Python in the inference path</strong>. No per-model torch pin, no virtualenv per model, no CUDA wheel to match against your driver. One native binary, one quantised GGUF file per model, and adding a model is a catalog entry rather than a new dependency tree. That is why a list this long is maintainable at all.",
    github: "audio.cpp on GitHub",
    gguf: "The GGUF conversions on Hugging Face",
    howMirli: "How Mirli drives it",
  },
  /** `{date}` is the day the licences were last checked, written out in the page's language. */
  licenceNote:
    "Licence details on these pages are summaries of the linked source documents, last checked {date}. They are not legal advice, and Mirli is not affiliated with any model's authors — weights download from Hugging Face under the user's own account and terms. Company and model names identify whose work it is, and belong to their owners. The linked licence text is authoritative; commercial use should be checked against it, per model, before anything ships.",
  /**
   * The one-line tagline on each model's row, by slug, from
   * content/models/models.ts. A model missing here shows its English tagline.
   */
  taglines: {
    "stable-audio-3-sfx":
      "The default sound-effect model: 44.1kHz stereo, eight steps, about 2.5 GB of VRAM.",
    "stable-audio-3-small-music":
      "Same loader and footprint as the SFX model, fine-tuned for music instead.",
    "ace-step":
      "Generates sung vocals. Distilled for few-step sampling, and the only listed model that can extend, cover and repaint.",
    "minimax-music3":
      "Lyrics-conditioned, ~10 GB of VRAM, and the only entry that loads a package of five components.",
    "ace-step-base":
      "The model the turbo was distilled from. Slower, needs higher guidance, higher quality ceiling.",
    "ace-step-xl-turbo": "The XL size of ACE-Step 1.5, still eight steps a render.",
    "stable-audio-3-medium":
      "The 2B sibling of the Small models: twice the VRAM, same loader, same licence.",
    heartmula: "Apache-2.0 music generation. Not yet run here.",
    "minimax-h3":
      "~36 GB of VRAM, and a licence that excludes the US, EU, UK and South Korea by name.",
    "htdemucs-sep": "Four stems: vocals, drums, bass, other. MIT code, research-only weights.",
    "bs-roformer-sep":
      "MIT reference code. The checkpoint's licence is not declared anywhere upstream.",
    "mel-band-roformer-sep":
      "The vocal-separation sibling. Author-tagged MIT, though only as repo metadata.",
    vibevoice: "MIT-licensed, up to ten minutes of speech.",
    kokoro: "49 built-in voices, a 190 MB download, Apache-2.0. No cloning.",
    chatterbox: "Plain MIT, no revenue cap, no gate.",
    "fish-audio": "Research and non-commercial only. Commercial use needs a written agreement.",
    "index-tts2":
      "The Hugging Face repo declares no licence. Assume the bilibili agreement applies.",
    "index-tts2-5": "Commercial use is fine below 100M monthly users or RMB 1bn revenue.",
    "higgs-audio-tts":
      "Non-commercial by default, with a carve-out that lets creators monetise if they credit it.",
    vevo2: "MIT code, CC-BY-NC-ND weights. You run the weights, so it is non-commercial.",
    "neutts-2e":
      "Two sources give two different licences. This page follows the stricter one: a $5M revenue cap.",
    "supertonic-3": "~800 MB of VRAM, licensed Open RAIL-M with its use restrictions.",
    dramabox: "~21 GB of VRAM, a $10M revenue cap, and outputs you may not train on.",
    omnivoice: "Apache-2.0 code, CC-BY-NC weights. Non-commercial.",
    "seed-vc": "The only copyleft entry here: GPL-3.0 on the code and the weights alike.",
    rvc: "MIT on both code and weights. Bundled components not separately checked.",
    "miocodec-vc": "~700 MB of VRAM. MIT. Upstream, it is a codec.",
    "confucius4-tts": "Apache-2.0, 14 languages, voice cloning, and no consent clause.",
    "inflect-micro-v2": "9.36M parameters, ~400 MB, one fixed synthetic voice. Apache-2.0.",
    voxcpm2: "Apache-2.0 on weights and code, and the card says commercial use is fine.",
    "moss-tts-local": "The 4B half of OpenMOSS's pair. Apache-2.0, ~8.6 GB of VRAM.",
    "moss-tts-nano": "100M parameters, ~600 MB of VRAM, same Apache-2.0 as its 4B sibling.",
    miotts: "Apache-2.0 on an Apache-2.0 base, so no inherited restrictions.",
    "irodori-tts-500m-v3": "The compact Irodori: MIT, ~1.5 GB of VRAM.",
    "irodori-tts-600m-v3-voicedesign":
      "Describe the voice in words; no clip needed. MIT, and watermarked.",
    "irodori-tts-v4-small": "The newest Irodori carried here. Its card points to a newer one.",
    "dots-tts-soar": "Apache-2.0 and ungated, one of three dots.tts variants here.",
    "dots-tts-mf": "Apache-2.0, with the licence text linked from the card.",
    "dots-tts-edit": "Its siblings are Apache-2.0. This one declares 'other' and names nothing.",
    "qwen3-tts-0-6b-base": "The small Qwen3 TTS. Apache-2.0, ungated, ~2.5 GB.",
    "qwen3-tts-1-7b-base": "The larger Qwen3 TTS base model. Apache-2.0, ungated, ~3.3 GB.",
    "qwen3-tts-1-7b-customvoice":
      "Clones a voice from a reference. Apache-2.0, with no consent clause.",
    "qwen3-tts-1-7b-voicedesign": "Describe the voice in text; no cloning. Apache-2.0, ungated.",
    "pocket-tts":
      "26 named speakers, CC-BY-4.0 weights, and a separate licence for each voice.",
    "pocket-tts-german": "The German package. Same weights licence, same per-voice caveat.",
    "pocket-tts-italian": "The Italian package. Same weights licence, same per-voice caveat.",
    "pocket-tts-portuguese":
      "The Portuguese package. Same weights licence, same per-voice caveat.",
    "pocket-tts-spanish": "The Spanish package. Same weights licence, same per-voice caveat.",
  } as Record<string, string>,
};

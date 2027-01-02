/**
 * Kokoro 82M's built-in voices, grouped by language, for `/voices/languages`.
 *
 * IDs, gender and grades are from the model's own list, read 2026-12-14:
 * https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md
 * (its "Overall Grade"; the Spanish and Portuguese voices have none there).
 *
 * The model also has five Japanese voices. They are left out because they fail
 * in Mirli: the GGUF it downloads ships without the UniDic resources Japanese
 * needs. `server/test/siteVoices.test.ts` keeps this list equal to the
 * catalog's `voice_ids`, less those five.
 *
 * Every voice in a language reads the same sentence. The audio is rendered by
 * `scripts/gen-voice-clips.ts`.
 */

import type { VoiceClip } from "./clips";

export interface KokoroVoice {
  id: string;
  grade?: string;
}

export interface KokoroLanguage {
  slug: string;
  name: string;
  /** BCP 47, for the sample sentence's `lang`. */
  tag: string;
  /** Short code for the row tile. */
  code: string;
  sample: string;
  /** Best grade first. */
  voices: KokoroVoice[];
}

export const KOKORO_LANGUAGES: KokoroLanguage[] = [
  {
    slug: "en-us",
    name: "American English",
    tag: "en-US",
    code: "US",
    sample: "Good evening. The last train leaves at nine, so we still have time for dinner.",
    voices: [
      { id: "af_heart", grade: "A" },
      { id: "af_bella", grade: "A-" },
      { id: "af_nicole", grade: "B-" },
      { id: "af_aoede", grade: "C+" },
      { id: "af_kore", grade: "C+" },
      { id: "af_sarah", grade: "C+" },
      { id: "am_fenrir", grade: "C+" },
      { id: "am_michael", grade: "C+" },
      { id: "am_puck", grade: "C+" },
      { id: "af_alloy", grade: "C" },
      { id: "af_nova", grade: "C" },
      { id: "af_sky", grade: "C-" },
      { id: "af_jessica", grade: "D" },
      { id: "af_river", grade: "D" },
      { id: "am_echo", grade: "D" },
      { id: "am_eric", grade: "D" },
      { id: "am_liam", grade: "D" },
      { id: "am_onyx", grade: "D" },
      { id: "am_santa", grade: "D-" },
      { id: "am_adam", grade: "F+" },
    ],
  },
  {
    slug: "en-gb",
    name: "British English",
    tag: "en-GB",
    code: "GB",
    sample: "Good evening. The last train leaves at nine, so we still have time for dinner.",
    voices: [
      { id: "bf_emma", grade: "B-" },
      { id: "bf_isabella", grade: "C" },
      { id: "bm_fable", grade: "C" },
      { id: "bm_george", grade: "C" },
      { id: "bm_lewis", grade: "D+" },
      { id: "bf_alice", grade: "D" },
      { id: "bf_lily", grade: "D" },
      { id: "bm_daniel", grade: "D" },
    ],
  },
  {
    slug: "es",
    name: "Spanish",
    tag: "es",
    code: "ES",
    sample: "Buenas noches. El último tren sale a las nueve, así que todavía tenemos tiempo para cenar.",
    voices: [
      { id: "ef_dora" },
      { id: "em_alex" },
      { id: "em_santa" },
    ],
  },
  {
    slug: "fr",
    name: "French",
    tag: "fr",
    code: "FR",
    sample: "Bonsoir. Le dernier train part à neuf heures, alors nous avons encore le temps de dîner.",
    voices: [
      { id: "ff_siwis", grade: "B-" },
    ],
  },
  {
    slug: "it",
    name: "Italian",
    tag: "it",
    code: "IT",
    sample: "Buonasera. L'ultimo treno parte alle nove, quindi abbiamo ancora tempo per cenare.",
    voices: [
      { id: "if_sara", grade: "C" },
      { id: "im_nicola", grade: "C" },
    ],
  },
  {
    slug: "pt",
    name: "Brazilian Portuguese",
    tag: "pt-BR",
    code: "PT",
    sample: "Boa noite. O último trem sai às nove, então ainda temos tempo para jantar.",
    voices: [
      { id: "pf_dora" },
      { id: "pm_alex" },
      { id: "pm_santa" },
    ],
  },
  {
    slug: "zh",
    name: "Mandarin",
    tag: "zh-CN",
    code: "ZH",
    sample: "晚上好。最后一班火车九点开，所以我们还有时间吃晚饭。",
    voices: [
      { id: "zf_xiaobei", grade: "D" },
      { id: "zf_xiaoni", grade: "D" },
      { id: "zf_xiaoxiao", grade: "D" },
      { id: "zf_xiaoyi", grade: "D" },
      { id: "zm_yunjian", grade: "D" },
      { id: "zm_yunxi", grade: "D" },
      { id: "zm_yunxia", grade: "D" },
      { id: "zm_yunyang", grade: "D" },
    ],
  },
  {
    slug: "hi",
    name: "Hindi",
    tag: "hi",
    code: "HI",
    sample: "शुभ संध्या। आखिरी ट्रेन नौ बजे निकलती है, इसलिए हमारे पास अभी खाना खाने का समय है।",
    voices: [
      { id: "hf_alpha", grade: "C" },
      { id: "hf_beta", grade: "C" },
      { id: "hm_omega", grade: "C" },
      { id: "hm_psi", grade: "C" },
    ],
  },
];

/** The second letter of an ID is the voice's gender. */
export const kokoroGender = (id: string) => (id.charAt(1) === "f" ? "Female" : "Male");

export const kokoroClipSlug = (id: string) => `kokoro-${id.replace("_", "-")}`;

export const KOKORO_CLIPS: VoiceClip[] = KOKORO_LANGUAGES.flatMap((language) =>
  language.voices.map(({ id }) => ({
    slug: kokoroClipSlug(id),
    title: id,
    section: "languages" as const,
    language: { name: language.name, code: language.code },
    lines: [{ voice: { model: "audiocpp-kokoro" as const, voice: id, kind: "preset" as const }, text: language.sample }],
  })),
);

/**
 * Client for video dubbing (`server/src/routes/dubs.ts`). Under `VITE_MOCK=1`
 * an in-memory dub answers instead, with text and states but no media.
 */

import { api, IS_MOCK, request, type JobRef } from "@/lib/api";

export interface DubNeed {
  key: string;
  name: string;
  model: { name: string; license: string; size_bytes: number | null } | null;
  install: { kind: "audiocpp_engine" | "llm_engine" } | { kind: "model" | "llm_model"; id: string };
  ready: boolean;
}

/** A language, as the server lists it. `code` is also what goes in `lang`. */
export interface DubLanguageInfo {
  code: string;
  name: string;
  native: string;
  /** ISO 639-2, for the MP4's tracks. */
  iso: string;
  rtl?: true;
}

export interface DubOutputLanguage extends DubLanguageInfo {
  /** "weak": often misheard when read back. "unchecked": nothing here can listen to it. */
  check: "passed" | "weak" | "unchecked";
}

export interface DubSetup {
  max_duration_s: number;
  max_speakers: number;
  needs: DubNeed[];
  /** Languages a video can be in. */
  inputs: DubLanguageInfo[];
  /** Languages it can be dubbed into. */
  outputs: DubOutputLanguage[];
  /** Languages a subtitle file can be in. */
  text_languages: DubLanguageInfo[];
}

/** How subtitles look, in the player and burned into a video. */
export interface SubtitleStyle {
  size: "small" | "medium" | "large";
  position: "bottom" | "top";
  /** #rrggbb */
  color: string;
  background: "outline" | "box" | "none";
  font: "sans" | "serif" | "mono";
}

/** One subtitle. `text` has a line break between its rows. */
export interface SubtitleCue {
  start_s: number;
  end_s: number;
  text: string;
}

export interface DubSummary {
  id: string;
  name: string;
  created_at: string;
  duration_s: number;
  /** 0 until it has been transcribed. */
  lines: number;
  /** False for a dub made from a subtitle file alone. */
  has_video: boolean;
  video_ready: boolean;
  languages: { code: string; spoken: number }[];
}

export interface DubSpeaker {
  id: string;
  name: string;
  /** A library voice, or null for the speaker's own. */
  voice_id: string | null;
}

export interface DubLine {
  id: string;
  start_s: number;
  end_s: number;
  source: string;
  /** A `DubSpeaker` id. */
  speaker: string;
}

/** One line in one language. */
export interface DubText {
  line_id: string;
  text: string;
  translation_stale: boolean;
  take: { file: string; duration_s: number; heard: string | null; problem: string | null } | null;
  take_stale: boolean;
  /** Roughly how long it will take to say; null while its take is up to date, or when it can't be told. */
  estimate_s: number | null;
  place: { start_s: number; end_s: number; speed: number; long: boolean } | null;
}

export interface DubLanguage {
  code: string;
  /** One for each of the dub's lines, in the same order. */
  lines: DubText[];
  /** Changes with the dubbed sound; null while there is none. */
  mix_version: string | null;
}

export interface Dub {
  id: string;
  name: string;
  duration_s: number;
  audio_ready: boolean;
  /** Null for a dub made from a subtitle file alone: no picture, and no sound of its own. */
  video: { original_name: string; mime: string; ready: boolean } | null;
  /** Where the lines came from. */
  origin: "speech" | "subtitles";
  /** How far writing down the words has got; null before it starts and once it is complete. */
  unfinished: { done: number; total: number } | null;
  subtitle_style: SubtitleStyle;
  /** What the user said is spoken; null to detect it. */
  source_choice: string | null;
  /** What is spoken; null until it is known. */
  source_language: string | null;
  speakers: DubSpeaker[];
  consent_at: string | null;
  lines: DubLine[];
  languages: DubLanguage[];
  job_id: string | null;
}

/** Which lines, in which languages. Left out means all of them. */
export interface Which {
  languages?: string[];
  line_ids?: string[];
}

export interface DubPatch {
  name?: string;
  consent?: boolean;
  /** Null detects it. Takes effect when the video is transcribed again. */
  source_language?: string | null;
  /** All of them, in order. One left out is deleted with its takes. */
  languages?: string[];
  /** All of them. A new one has no id. The lines of one left out go to the first. */
  speakers?: { id?: string; name: string; voice_id: string | null }[];
  subtitle_style?: SubtitleStyle;
}

export interface DubApi {
  setup(): Promise<DubSetup>;
  list(): Promise<DubSummary[]>;
  get(id: string): Promise<Dub>;
  /** Store a video and its sound as a new dub. */
  create(
    file: File,
    sound: { wav: Blob; duration_s: number },
    into: { languages: string[]; source_language: string | null },
    signal?: AbortSignal,
  ): Promise<Dub>;
  update(id: string, patch: DubPatch): Promise<Dub>;
  remove(id: string): Promise<void>;
  updateLine(id: string, lineId: string, patch: { source?: string; speaker?: string }): Promise<Dub>;
  updateText(id: string, code: string, lineId: string, text: string): Promise<Dub>;
  /** Carries on where it stopped. With `restart`, writes down the words again. */
  prepare(id: string, options?: { restart?: boolean }): Promise<JobRef>;
  /** Make the lines those of an SRT or VTT file, at its times. Replaces every line. */
  addSubtitles(id: string, file: { text: string; language: string }): Promise<Dub>;
  /** A dub with no video, from an SRT or VTT file. */
  createFromSubtitles(file: {
    name: string;
    file_name: string;
    text: string;
    language: string;
    languages: string[];
  }): Promise<Dub>;
  translate(id: string, which?: Which): Promise<JobRef>;
  speak(id: string, which?: Which): Promise<JobRef>;
  subtitles(id: string, code: string): Promise<string>;
  /** The same subtitles, to draw. */
  cues(id: string, code: string): Promise<SubtitleCue[]>;
}

const at = (id: string) => `/api/dubs/${encodeURIComponent(id)}`;

export const dubMedia = {
  video: (id: string) => `${at(id)}/video`,
  original: (id: string) => `${at(id)}/audio`,
  mix: (id: string, language: Pick<DubLanguage, "code" | "mix_version">) =>
    `${at(id)}/languages/${language.code}/mix?v=${language.mix_version ?? ""}`,
};

/** The type a dropped file is sent as; some systems leave it blank. */
export function videoType(file: Pick<File, "name" | "type">): "video/mp4" | "video/quicktime" | null {
  if (file.type === "video/mp4" || file.type === "video/quicktime") return file.type;
  if (file.type) return null;
  if (/\.(mp4|m4v)$/i.test(file.name)) return "video/mp4";
  return /\.mov$/i.test(file.name) ? "video/quicktime" : null;
}

const post = (path: string, body?: unknown) =>
  request<JobRef>(path, { method: "POST", body: body === undefined ? undefined : JSON.stringify(body) });

const http: DubApi = {
  setup: () => request("/api/dubs/setup"),
  list: () => request("/api/dubs"),
  get: (id) => request(at(id)),
  create: async (file, sound, into, signal) => {
    const mime = videoType(file);
    if (!mime) throw new Error("Use an MP4 or MOV video.");
    const dub = await request<Dub>("/api/dubs", {
      method: "POST",
      body: JSON.stringify({
        name: file.name.replace(/\.[^.]+$/, "") || file.name,
        file_name: file.name,
        mime,
        duration_s: sound.duration_s,
        ...into,
      }),
    });
    try {
      await request(`${at(dub.id)}/video`, { method: "PUT", body: file, headers: { "Content-Type": mime }, signal });
      return await request<Dub>(`${at(dub.id)}/audio`, {
        method: "PUT",
        body: sound.wav,
        headers: { "Content-Type": "audio/wav" },
        signal,
      });
    } catch (error) {
      // Half a dub is no use: take it away again, and report the first error.
      await http.remove(dub.id).catch(() => {});
      throw error;
    }
  },
  update: (id, patch) => request(at(id), { method: "PATCH", body: JSON.stringify(patch) }),
  remove: (id) => request(at(id), { method: "DELETE" }),
  updateLine: (id, lineId, patch) =>
    request(`${at(id)}/lines/${encodeURIComponent(lineId)}`, { method: "PATCH", body: JSON.stringify(patch) }),
  updateText: (id, code, lineId, text) =>
    request(`${at(id)}/languages/${code}/lines/${encodeURIComponent(lineId)}`, { method: "PATCH", body: JSON.stringify({ text }) }),
  prepare: (id, options = {}) => post(`${at(id)}/prepare`, options),
  addSubtitles: (id, file) => request(`${at(id)}/subtitles`, { method: "PUT", body: JSON.stringify(file) }),
  createFromSubtitles: (file) => request("/api/dubs/from-subtitles", { method: "POST", body: JSON.stringify(file) }),
  translate: (id, which = {}) => post(`${at(id)}/translate`, which),
  speak: (id, which = {}) => post(`${at(id)}/speak`, which),
  subtitles: async (id, code) => {
    const res = await fetch(`${at(id)}/languages/${code}/subtitles?format=srt`);
    if (!res.ok) throw new Error("The subtitles could not be read.");
    return await res.text();
  },
  cues: async (id, code) => (await request<{ cues: SubtitleCue[] }>(`${at(id)}/languages/${code}/cues`)).cues,
};

/** Start whatever installs one missing piece. */
export async function installNeed(need: DubNeed): Promise<JobRef> {
  switch (need.install.kind) {
    case "audiocpp_engine":
      return await api.installAudioCppEngine();
    case "llm_engine":
      return await api.installLlmEngine();
    case "llm_model":
      return await api.downloadLlmModel(need.install.id);
    case "model": {
      const { id } = need.install;
      const { enabled_audiocpp_models: enabled } = await api.getSettings();
      if (!enabled.includes(id)) await api.updateSettings({ enabled_audiocpp_models: [...enabled, id] });
      return await api.downloadModel(id);
    }
  }
}

/** Lines "Speak" would speak: translated, and without an up-to-date take. */
export function linesToSpeak(language: DubLanguage): DubText[] {
  return language.lines.filter((l) => l.text.trim() && (!l.take || l.take_stale));
}

/* ----------------------------------------------------------------- mock */

const MOCK_LINES: { source: string; speaker: string; es: string; ja: string; ar: string }[] = [
  {
    source: "This is a sound studio on your own computer.",
    speaker: "s1",
    es: "Este es un estudio de sonido en tu propio ordenador.",
    ja: "これは、あなたのパソコンで動くサウンドスタジオです。",
    ar: "هذا استوديو صوتي على جهازك الخاص.",
  },
  { source: "Write a song.", speaker: "s1", es: "Escribe una canción.", ja: "曲を書いてみましょう。", ar: "اكتب أغنية." },
  {
    source: "Pick a voice and type what it says.",
    speaker: "s2",
    es: "Elige una voz y escribe lo que dice.",
    ja: "声を選んで、話す内容を入力します。",
    ar: "اختر صوتًا واكتب ما يقوله.",
  },
  {
    source: "Export it when you are done.",
    speaker: "s1",
    es: "Expórtalo cuando termines.",
    ja: "終わったら書き出します。",
    ar: "صدّره عندما تنتهي.",
  },
];

const mockStart = (n: number) => n * 5;

function mockText(n: number, text: string, more: Partial<DubText> = {}): DubText {
  const start_s = mockStart(n);
  return {
    line_id: `line-${n}`,
    text,
    translation_stale: false,
    take: { file: `take-${n}.wav`, duration_s: 3.6, heard: text, problem: null },
    take_stale: false,
    estimate_s: null,
    place: { start_s, end_s: start_s + 3.6, speed: 1, long: false },
    ...more,
  };
}

const unspoken = { take: null, place: null, estimate_s: 2.4 };

const mockInfo = (code: string, name: string, native: string, iso: string, more: Partial<DubOutputLanguage> = {}): DubOutputLanguage => ({
  code,
  name,
  native,
  iso,
  check: "passed",
  ...more,
});

const MOCK_LANGUAGES: DubOutputLanguage[] = [
  mockInfo("ar", "Arabic", "العربية", "ara", { rtl: true }),
  mockInfo("zh", "Chinese", "简体中文", "zho"),
  mockInfo("en", "English", "English", "eng"),
  mockInfo("fr", "French", "Français", "fra"),
  mockInfo("de", "German", "Deutsch", "deu"),
  mockInfo("hi", "Hindi", "हिन्दी", "hin", { check: "weak" }),
  mockInfo("ja", "Japanese", "日本語", "jpn"),
  mockInfo("es", "Spanish", "Español", "spa"),
];

const MOCK_STYLE: SubtitleStyle = { size: "medium", position: "bottom", color: "#ffffff", background: "outline", font: "sans" };

function createMock(): DubApi {
  let lastSpeaker = 2;
  let dubs: Dub[] = [
    {
      id: "mock-dub",
      name: "Product tour",
      duration_s: 40.7,
      audio_ready: true,
      video: { original_name: "tour.mp4", mime: "video/mp4", ready: false },
      origin: "speech",
      unfinished: null,
      subtitle_style: MOCK_STYLE,
      source_choice: null,
      source_language: "en",
      speakers: [
        { id: "s1", name: "Speaker 1", voice_id: null },
        { id: "s2", name: "Speaker 2", voice_id: null },
      ],
      consent_at: "2026-12-30T10:00:00.000Z",
      job_id: null,
      lines: MOCK_LINES.map(({ source, speaker }, n) => ({
        id: `line-${n}`,
        start_s: mockStart(n),
        end_s: mockStart(n) + 3.5,
        source,
        speaker,
      })),
      languages: [
        {
          code: "es",
          mix_version: "1",
          lines: MOCK_LINES.map(({ es }, n) =>
            mockText(
              n,
              es,
              [
                { take: { file: "take-0.wav", duration_s: 3.6, heard: "Este es un estudio de sonido en tu propio ordeñador.", problem: "unclear speech (30% of words wrong)" } },
                { take_stale: true },
                { place: { start_s: 10, end_s: 15.4, speed: 1.2, long: true } },
                unspoken,
              ][n],
            ),
          ),
        },
        { code: "ja", mix_version: "1", lines: MOCK_LINES.map(({ ja }, n) => mockText(n, ja)) },
        { code: "ar", mix_version: null, lines: MOCK_LINES.map(({ ar }, n) => mockText(n, ar, unspoken)) },
      ],
    },
    {
      id: "mock-new",
      name: "Interview",
      duration_s: 61,
      audio_ready: true,
      video: { original_name: "interview.mp4", mime: "video/mp4", ready: false },
      origin: "speech",
      unfinished: null,
      subtitle_style: MOCK_STYLE,
      source_choice: null,
      source_language: null,
      speakers: [{ id: "s1", name: "Speaker 1", voice_id: null }],
      consent_at: null,
      job_id: null,
      lines: [],
      languages: [{ code: "fr", mix_version: null, lines: [] }],
    },
    {
      id: "mock-long",
      name: "Lecture",
      duration_s: 1710,
      audio_ready: true,
      video: { original_name: "lecture.mp4", mime: "video/mp4", ready: false },
      origin: "speech",
      unfinished: { done: 17, total: 45 },
      subtitle_style: MOCK_STYLE,
      source_choice: null,
      source_language: null,
      speakers: [{ id: "s1", name: "Speaker 1", voice_id: null }],
      consent_at: null,
      job_id: null,
      lines: [],
      languages: [{ code: "de", mix_version: null, lines: [] }],
    },
    {
      id: "mock-subtitles",
      name: "Trailer",
      duration_s: 20,
      audio_ready: false,
      video: null,
      origin: "subtitles",
      unfinished: null,
      subtitle_style: MOCK_STYLE,
      source_choice: null,
      source_language: "en",
      speakers: [{ id: "s1", name: "Speaker 1", voice_id: null }],
      consent_at: null,
      job_id: null,
      lines: MOCK_LINES.map(({ source }, n) => ({
        id: `line-${n}`,
        start_s: mockStart(n),
        end_s: mockStart(n) + 3.5,
        source,
        speaker: "s1",
      })),
      languages: [{ code: "es", mix_version: null, lines: MOCK_LINES.map(({ es }, n) => mockText(n, es, unspoken)) }],
    },
  ];
  const find = (id: string) => {
    const dub = dubs.find((d) => d.id === id);
    if (!dub) throw new Error("Dub not found");
    return dub;
  };
  const put = (next: Dub) => {
    dubs = dubs.map((d) => (d.id === next.id ? next : d));
    return next;
  };
  const noModels = async (): Promise<never> => {
    throw new Error("The preview has no models to run.");
  };
  const blank = (dub: Dub, code: string): DubLanguage => ({
    code,
    mix_version: null,
    lines: dub.lines.map((l) => ({ ...mockText(0, ""), line_id: l.id, translation_stale: true, take: null, place: null })),
  });
  return {
    setup: async () => ({
      max_duration_s: 1800,
      max_speakers: 8,
      needs: [],
      inputs: MOCK_LANGUAGES.filter((l) => ["zh", "en", "fr", "de", "ja", "es"].includes(l.code)),
      outputs: MOCK_LANGUAGES,
      text_languages: MOCK_LANGUAGES,
    }),
    list: async () =>
      dubs.map((d) => ({
        id: d.id,
        name: d.name,
        created_at: "2026-12-30T10:00:00.000Z",
        duration_s: d.duration_s,
        lines: d.lines.length,
        has_video: d.video !== null,
        video_ready: d.video?.ready ?? false,
        languages: d.languages.map((l) => ({ code: l.code, spoken: l.lines.filter((t) => t.take).length })),
      })),
    get: async (id) => find(id),
    create: noModels,
    createFromSubtitles: noModels,
    addSubtitles: noModels,
    update: async (id, { consent, source_language, languages, speakers, name, subtitle_style }) => {
      const dub = find(id);
      const next: Dub = {
        ...dub,
        ...(name === undefined ? {} : { name }),
        ...(subtitle_style === undefined ? {} : { subtitle_style }),
        ...(source_language === undefined ? {} : { source_choice: source_language }),
        ...(consent === undefined ? {} : { consent_at: consent ? new Date().toISOString() : null }),
      };
      if (languages) next.languages = languages.map((code) => dub.languages.find((l) => l.code === code) ?? blank(dub, code));
      if (speakers) {
        next.speakers = speakers.map((s) => ({ ...s, id: s.id ?? `s${++lastSpeaker}` }));
        const kept = new Set(next.speakers.map((s) => s.id));
        next.lines = dub.lines.map((l) => (kept.has(l.speaker) ? l : { ...l, speaker: next.speakers[0]!.id }));
      }
      return put(next);
    },
    remove: async (id) => {
      dubs = dubs.filter((d) => d.id !== id);
    },
    updateLine: async (id, lineId, patch) => {
      const dub = find(id);
      return put({
        ...dub,
        lines: dub.lines.map((l) => (l.id === lineId ? { ...l, ...patch } : l)),
        languages: dub.languages.map((language) => ({
          ...language,
          lines: language.lines.map((t) =>
            t.line_id === lineId
              ? { ...t, translation_stale: t.translation_stale || patch.source !== undefined, take_stale: t.take_stale || patch.speaker !== undefined }
              : t,
          ),
        })),
      });
    },
    updateText: async (id, code, lineId, text) => {
      const dub = find(id);
      return put({
        ...dub,
        languages: dub.languages.map((language) =>
          language.code === code
            ? {
                ...language,
                lines: language.lines.map((t) =>
                  t.line_id === lineId ? { ...t, text, translation_stale: false, take_stale: t.take !== null } : t,
                ),
              }
            : language,
        ),
      });
    },
    prepare: noModels,
    translate: noModels,
    speak: noModels,
    subtitles: async () => "",
    cues: async (id, code) => {
      const dub = find(id);
      const language = dub.languages.find((l) => l.code === code);
      return dub.lines.flatMap((l, n) => {
        const t = language?.lines[n];
        return t?.text ? [{ start_s: t.place?.start_s ?? l.start_s, end_s: t.place?.end_s ?? l.end_s, text: t.text }] : [];
      });
    },
  };
}

export const dubApi: DubApi = IS_MOCK ? createMock() : http;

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

export interface DubSetup {
  max_duration_s: number;
  needs: DubNeed[];
}

export interface DubSummary {
  id: string;
  name: string;
  created_at: string;
  duration_s: number;
  lines: number;
  spoken: number;
}

export interface DubLine {
  id: string;
  start_s: number;
  end_s: number;
  source: string;
  target: string;
  translation_stale: boolean;
  take: { file: string; duration_s: number; heard: string | null; problem: string | null } | null;
  take_stale: boolean;
  place: { start_s: number; end_s: number; speed: number; long: boolean } | null;
}

export interface Dub {
  id: string;
  name: string;
  duration_s: number;
  audio_ready: boolean;
  video: { original_name: string; mime: string; ready: boolean };
  /** A library voice, or null for the speaker's own. */
  voice_id: string | null;
  consent_at: string | null;
  lines: DubLine[];
  job_id: string | null;
  /** Changes with the dubbed sound; null while there is none. */
  mix_version: string | null;
}

export interface DubApi {
  setup(): Promise<DubSetup>;
  list(): Promise<DubSummary[]>;
  get(id: string): Promise<Dub>;
  /** Store a video and its sound as a new dub. */
  create(file: File, sound: { wav: Blob; duration_s: number }): Promise<Dub>;
  update(id: string, patch: { name?: string; voice_id?: string | null; consent?: boolean }): Promise<Dub>;
  remove(id: string): Promise<void>;
  updateLine(id: string, lineId: string, patch: { source?: string; target?: string }): Promise<Dub>;
  prepare(id: string): Promise<JobRef>;
  translate(id: string, lineIds?: string[]): Promise<JobRef>;
  speak(id: string, lineIds?: string[]): Promise<JobRef>;
  subtitles(id: string): Promise<string>;
}

const at = (id: string) => `/api/dubs/${encodeURIComponent(id)}`;

export const dubMedia = {
  video: (id: string) => `${at(id)}/video`,
  original: (id: string) => `${at(id)}/audio`,
  mix: (dub: Pick<Dub, "id" | "mix_version">) => `${at(dub.id)}/mix?v=${dub.mix_version ?? ""}`,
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
  create: async (file, sound) => {
    const mime = videoType(file);
    if (!mime) throw new Error("Use an MP4 or MOV video.");
    const dub = await request<Dub>("/api/dubs", {
      method: "POST",
      body: JSON.stringify({
        name: file.name.replace(/\.[^.]+$/, "") || file.name,
        file_name: file.name,
        mime,
        duration_s: sound.duration_s,
      }),
    });
    try {
      await request(`${at(dub.id)}/video`, { method: "PUT", body: file, headers: { "Content-Type": mime } });
      return await request<Dub>(`${at(dub.id)}/audio`, {
        method: "PUT",
        body: sound.wav,
        headers: { "Content-Type": "audio/wav" },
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
  prepare: (id) => post(`${at(id)}/prepare`),
  translate: (id, lineIds) => post(`${at(id)}/translate`, { line_ids: lineIds }),
  speak: (id, lineIds) => post(`${at(id)}/speak`, { line_ids: lineIds }),
  subtitles: async (id) => {
    const res = await fetch(`${at(id)}/subtitles?format=srt`);
    if (!res.ok) throw new Error("The subtitles could not be read.");
    return await res.text();
  },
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

/** Lines "Dub it" would speak: translated, and without an up-to-date take. */
export function linesToSpeak(dub: Dub): DubLine[] {
  return dub.lines.filter((l) => l.target.trim() && (!l.take || l.take_stale));
}

/* ----------------------------------------------------------------- mock */

function mockLine(n: number, source: string, target: string, more: Partial<DubLine> = {}): DubLine {
  const start_s = n * 5;
  return {
    id: `line-${n}`,
    start_s,
    end_s: start_s + 3.5,
    source,
    target,
    translation_stale: false,
    take: { file: `take-${n}.wav`, duration_s: 3.6, heard: target, problem: null },
    take_stale: false,
    place: { start_s, end_s: start_s + 3.6, speed: 1, long: false },
    ...more,
  };
}

function createMock(): DubApi {
  let dubs: Dub[] = [
    {
      id: "mock-dub",
      name: "Product tour",
      duration_s: 40.7,
      audio_ready: true,
      video: { original_name: "tour.mp4", mime: "video/mp4", ready: false },
      voice_id: null,
      consent_at: "2026-12-30T10:00:00.000Z",
      job_id: null,
      mix_version: "1",
      lines: [
        mockLine(0, "This is a sound studio on your own computer.", "Este es un estudio de sonido en tu propio ordenador."),
        mockLine(1, "Write a song.", "Escribe una canción.", { take_stale: true }),
        mockLine(2, "Pick a voice and type what it says.", "Elige una voz y escribe lo que dice.", {
          place: { start_s: 10, end_s: 15.4, speed: 1.2, long: true },
        }),
        mockLine(3, "Export it when you are done.", "Expórtalo cuando termines.", { take: null, place: null }),
      ],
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
  return {
    setup: async () => ({ max_duration_s: 120, needs: [] }),
    list: async () =>
      dubs.map((d) => ({
        id: d.id,
        name: d.name,
        created_at: "2026-12-30T10:00:00.000Z",
        duration_s: d.duration_s,
        lines: d.lines.length,
        spoken: d.lines.filter((l) => l.take).length,
      })),
    get: async (id) => find(id),
    create: noModels,
    update: async (id, { consent, ...patch }) =>
      put({
        ...find(id),
        ...patch,
        ...(consent === undefined ? {} : { consent_at: consent ? new Date().toISOString() : null }),
      }),
    remove: async (id) => {
      dubs = dubs.filter((d) => d.id !== id);
    },
    updateLine: async (id, lineId, patch) => {
      const dub = find(id);
      return put({
        ...dub,
        lines: dub.lines.map((l) =>
          l.id === lineId
            ? { ...l, ...patch, translation_stale: patch.target === undefined, take_stale: patch.target !== undefined }
            : l,
        ),
      });
    },
    prepare: noModels,
    translate: noModels,
    speak: noModels,
    subtitles: async () => "",
  };
}

export const dubApi: DubApi = IS_MOCK ? createMock() : http;

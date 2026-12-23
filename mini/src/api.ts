/**
 * `@/lib/api` for Mirli Mini (vite.config.ts and tsconfig.json point the
 * specifier here). Everything the app's module exports, unchanged, except
 * `api`: there is no Mirli server behind Mini, so its `api` answers from the
 * browser.
 *
 * - Models: the WebGPU ones (webgpu-models.ts), downloaded, loaded and
 *   deleted in this tab. Nothing else, because nothing else runs here.
 * - Generate: a job like the server's (same phases, progress and result), so
 *   the app's composer, pending rows and cancel work unchanged.
 * - Sounds: the takes made in this tab, in memory, played from blob URLs.
 * - Everything else the app can do: an empty list, or an error that says it
 *   is in the app. The components already hide what a model does not support
 *   and what an empty list has nothing to show for.
 */

import type { Project, GenerateRequest, SpeakRequest, Job, MirliApi, Model, ModelSelfTest, Sound, SoundQuery } from "../../app/src/lib/api";
import { DESKTOP_CAPABILITIES } from "../../app/src/lib/api";
import { mockApi } from "../../app/src/lib/mock";
import { HTDEMUCS } from "mirli.js/audio";
import { drawCover, imageStatus } from "./cover";
import { confirmModel } from "./model-consent";
import { splitAudio } from "./split-audio";
import { toast } from "sonner";

import { deleteSong, isQuotaError, loadSongs, saveSong, updateSong } from "./song-store";

import {
  WEBGPU_SPECS,
  KOKORO,
  kokoroVoices,
  cancelWebGpuLoad,
  deleteWebGpuModel,
  hasWebGpu,
  isWebGpuModel,
  loadWebGpuModel,
  refreshWebGpuCache,
  renderBrowserAudio,
  selfTestWebGpuModel,
  takeName,
  unloadWebGpuModel,
  webGpuState,
  type WebGpuTake,
} from "./webgpu-models";

import { stockPortrait } from "../../app/src/lib/stock-voices";
import { kokoroAttributes } from "../../app/src/lib/voice-attributes";
import { webEvents } from "../../app/src/lib/web-events";
import { rememberTake } from "./analytics";
import { count as metric, exported, promptStats, timing } from "./telemetry";
export * from "../../app/src/lib/api";

export const IN_THE_APP = "That's in the Mirli app.";

/* ------------------------------------------------------------------- sounds */

/** The takes, loaded from this browser's database once (song-store.ts). */
const sounds: Sound[] = [];
webEvents.exportAudio = (file, format) => {
  const sound = sounds.find(s => s.file === file);
  if (!sound) return;
  if (format !== "error") exported.add(file);
  metric("audio_export", format, sound.model, file);
};
webEvents.play = sound => sound.preview ? metric("play", "mirli") : metric("play", "created", sound.model);
webEvents.select = (model, status) =>
  metric("model_select", status === "loaded" ? "loaded" : status === "installed" ? "cached" : "available", model);
const projectKey = "mirli.web.projects";
const projects = (): Project[] => JSON.parse(localStorage.getItem(projectKey) ?? "[]");
const retention = 30 * 86400000;
async function purge(id: string) {
  const sound = sounds.find(s => s.id === id && s.deleted_at);
  if (!sound) return;
  await deleteSong(id);
  exported.delete(sound.file);
  URL.revokeObjectURL(sound.file);
  const index = sounds.indexOf(sound);
  if (index >= 0) sounds.splice(index, 1);
}
let loaded: Promise<void> | null = null;
const ready = () =>
  (loaded ??= loadSongs().then(
    (kept) => void sounds.push(...kept.filter((k) => !sounds.some((s) => s.id === k.id))),
    () => {},
  ));

function wav16(take: WebGpuTake): Blob {
  const { samples, sampleRate, channels } = take;
  const buf = new ArrayBuffer(44 + samples.length * 2);
  const v = new DataView(buf);
  const tag = (at: number, s: string) => {
    for (let i = 0; i < 4; i++) v.setUint8(at + i, s.charCodeAt(i));
  };
  tag(0, "RIFF");
  v.setUint32(4, 36 + samples.length * 2, true);
  tag(8, "WAVE");
  tag(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, channels, true);
  v.setUint32(24, sampleRate, true);
  v.setUint32(28, sampleRate * channels * 2, true);
  v.setUint16(32, channels * 2, true);
  v.setUint16(34, 16, true);
  tag(36, "data");
  v.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Blob([buf], { type: "audio/wav" });
}

/** 256 normalised peaks, as the server stores with every sound. */
function peaksOf(take: WebGpuTake): number[] {
  const frames = take.samples.length / take.channels;
  const per = Math.max(1, Math.floor(frames / 256));
  const out: number[] = [];
  for (let b = 0; b < 256; b++) {
    let max = 0;
    for (let f = b * per; f < Math.min(frames, (b + 1) * per); f++) {
      for (let c = 0; c < take.channels; c++) max = Math.max(max, Math.abs(take.samples[f * take.channels + c]));
    }
    out.push(max);
  }
  const top = Math.max(...out, 1e-6);
  return out.map((p) => p / top);
}

function addSound(req: GenerateRequest, take: WebGpuTake, voiceId?: string | null, parent?: Sound): Sound {
  const blob = wav16(take);
  const sound: Sound = {
    id: `mini-${crypto.randomUUID()}`,
    created_at: new Date().toISOString(),
    model: req.model,
    parent_id: parent?.id,
    prompt: req.prompt,
    voice_id: voiceId,
    lyrics: req.lyrics ?? null,
    track_name: req.track_name ?? null,
    duration_s: take.samples.length / take.channels / take.sampleRate,
    seed: take.seed,
    steps: take.steps,
    cfg: null,
    sample_rate: take.sampleRate,
    channels: take.channels,
    file: URL.createObjectURL(blob),
    peaks: peaksOf(take),
    favorite: false,
    tags: req.tags ?? [],
    project_id: req.project_id, effective_project_id: req.project_id,
    name: takeName(req.prompt, req.track_name),
    size_bytes: blob.size,
    source: "app",
  };
  if (req.model !== "mirli-stereo" && req.model !== separator.id) rememberTake(sound.file);
  sounds.unshift(sound);
  const seconds = sound.duration_s;
  metric("output", seconds < 5 ? "under_5s" : seconds < 30 ? "5_30s" : seconds <= 60 ? "30_60s" : "over_60s", req.model);
  saveSong(sound, blob).then(() => metric("save", "saved", req.model)).catch((e) => {
    metric("save", isQuotaError(e) ? "quota" : "error", req.model);
    toast.error(
      isQuotaError(e)
        ? `"${sound.name}" won't be kept: this browser is out of space for this site. Download it to keep it.`
        : `"${sound.name}" won't be kept after this visit. Download it to keep it.`,
    );
  });
  return sound;
}

export async function splitFile(file: File, signal: AbortSignal, progress: (n: number) => void) {
  const model = "mirli-stereo";
  const url = URL.createObjectURL(file);
  const start = performance.now();
  metric("render_start", "split", model);
  try {
    await ready();
    const parts = await splitAudio(url, "stereo", signal, progress);
    signal.throwIfAborted();
    const result = Object.entries(parts).map(([name, samples]) => {
      const label = name === "center" ? "Center" : "Sides";
      return addSound({
        model, prompt: "", track_name: file.name.replace(/\.[^.]+$/, "") + " · " + label,
        duration_s: samples.length / 88200, tags: ["stem", name],
      }, { samples, channels: 2, sampleRate: 44100, seed: 0, steps: 0 });
    });
    metric("render_done", timing(performance.now() - start), model);
    return result;
  } catch (error) {
    metric("render_failed", signal.aborted ? "cancelled" : "error", model);
    throw error;
  } finally { URL.revokeObjectURL(url); }
}

function findSound(id: string): Sound {
  const s = sounds.find((x) => x.id === id);
  if (!s) throw new Error("That take is gone.");
  return s;
}

/* --------------------------------------------------------------------- jobs */

const jobs = new Map<string, Job>();
const listeners = new Map<string, Set<(job: Job) => void>>();
const aborts = new Map<string, AbortController>();
const downloads = new Map<string, string>();

function newJob(kind: Job["kind"], request: unknown): Job {
  const job: Job = {
    id: `mini-job-${crypto.randomUUID()}`,
    kind,
    status: "queued",
    phase: "queued",
    progress: 0,
    message: null,
    request,
    result: null,
    created_at: new Date().toISOString(),
  };
  jobs.set(job.id, job);
  aborts.set(job.id, new AbortController());
  return job;
}

function update(id: string, patch: Partial<Job>): void {
  const prev = jobs.get(id);
  if (!prev) return;
  const next = { ...prev, ...patch };
  if (patch.status === "running" && !prev.started_at) next.started_at = new Date().toISOString();
  if (patch.status === "done" || patch.status === "error" || patch.status === "cancelled") {
    if (!prev.finished_at) {
      const model = (prev.request as { model: string }).model;
      const load = prev.kind === "download";
      if (patch.status === "done") metric(load ? "model_ready" : "render_done", timing(Date.now() - Date.parse(prev.created_at)), model);
      else metric(load ? "model_failed" : "render_failed", patch.status, model);
    }
    next.finished_at = new Date().toISOString();
    aborts.delete(id);
  }
  jobs.set(id, next);
  listeners.get(id)?.forEach((cb) => cb(next));
}

function fail(id: string, e: unknown): void {
  const aborted = aborts.get(id)?.signal.aborted || (e instanceof DOMException && e.name === "AbortError");
  update(id, aborted ? { status: "cancelled" } : { status: "error", error: e instanceof Error ? e.message : String(e) });
}

function asModel(id: string): Model {
  const s = WEBGPU_SPECS.find((x) => x.id === id)!;
  const state = webGpuState(id);
  return { ...s.model, status: state.status, active_job_id: downloads.get(id) ?? null, error: state.status === "error" ? state.error : null } as Model;
}

function download(id: string): string {
  const running = downloads.get(id);
  if (running) return running;
  metric("model_load", webGpuState(id).cachedBytes > 0 ? "resume" : "first", id);
  const job = newJob("download", { model: id });
  downloads.set(id, job.id);
  aborts.get(job.id)!.signal.addEventListener("abort", () => cancelWebGpuLoad(id));
  update(job.id, { status: "running", phase: "downloading", message: "Loading in this browser" });
  const tick = setInterval(() => update(job.id, { progress: webGpuState(id).progress }), 500);
  loadWebGpuModel(id)
    .then(
      () => update(job.id, { status: "done", phase: "done", progress: 1, message: null, result: { sounds: [] } }),
      (e) => fail(job.id, e),
    )
    .finally(() => {
      clearInterval(tick);
      downloads.delete(id);
    });
  return job.id;
}

function render(req: GenerateRequest, speech?: SpeakRequest): string {
  promptStats(req.model, req.prompt);
  const job = speech ? newJob("speak", speech) : newJob("generate", req);
  const abort = aborts.get(job.id)!;
  void (async () => {
    try {
      const count = Math.max(1, req.variations ?? 1);
      const made: string[] = [];
      for (let i = 0; i < count; i++) {
        abort.signal.throwIfAborted();
        const base = i / count;
        if (webGpuState(req.model).status !== "loaded") update(job.id, { status: "running", phase: "loading", message: null });
        const take = await renderBrowserAudio(
          { model: req.model, voice: speech?.lines[0]?.voice_id, prompt: req.prompt, lyrics: req.lyrics, durationS: req.duration_s, seed: req.seed != null ? req.seed + i : null, steps: req.steps },
          (f) => update(job.id, { status: "running", phase: "generating", progress: base + (f * 0.95) / count }),
          abort.signal,
        );
        const voice = speech ? speech.lines[0]?.voice_id ?? (req.model === KOKORO.id ? "af_heart" : "phonon-default") : null;
        made.push(addSound(req, take, voice).id);
      }
      update(job.id, { status: "done", phase: "done", progress: 1, result: { sounds: made } });
    } catch (e) {
      fail(job.id, e);
    }
  })();
  return job.id;
}

/* ---------------------------------------------------------------------- api */

/** What Mini can do, in the shape the app's components gate on: models it
 *  downloads and runs itself, and none of the server's extras. */
const CAPABILITIES = {
  ...DESKTOP_CAPABILITIES,
  browser_only: true,
  filesystem: false,
  reveal: false,
  downloads: true,
  local_models: true,
  custom_endpoints: false,
  updates: false,
  gpu_status: false,
  agent_connect: false,
  skills_install: false,
  logs: false,
  setup_wizard: false,
  setup_locked: true,
};

/** The cache is measured once a page load; the engine re-measures after each change. */
let cacheChecked: Promise<void> | null = null;

export const separator: Model = {
  id: HTDEMUCS.id, name: HTDEMUCS.name, vendor: "Meta AI", family: "htdemucs",
  task: "sep", category: "utility", installed_deps: true, hf_repo: HTDEMUCS.repo,
  status: "not_installed", gated: false, params: [], extras: [], voice_ids: [],
  max_duration_s: 600, sample_rate: HTDEMUCS.sampleRate, channels: 2, vram_estimate_mb: 0,
  license: HTDEMUCS.license, browser_bytes: HTDEMUCS.downloadBytes,
  defaults: { duration_s: 0 }, supports: { ...WEBGPU_SPECS[0].model.supports, seed: false, steps: false, lyrics: false },
  description: "HTDemucs weights are for scientific use only. First use loads 181 MB. Selected stems are saved in this browser.",
};

const own: Partial<MirliApi> = {
  async getImageStatus() {
    return imageStatus(await hasWebGpu());
  },
  async generateSoundArtwork(id) {
    await ready();
    if (!await hasWebGpu()) throw new Error("Cover generation requires WebGPU.");
    const artwork = await drawCover(findSound(id));
    const sound = findSound(id);
    if (sound.deleted_at) throw new Error("This sound is in the trash.");
    const next = { ...sound, artwork };
    await updateSong(next);
    sound.artwork = artwork;
    return next;
  },
  async getCapabilities() {
    return CAPABILITIES;
  },
  async listModels() {
    const gpu = await hasWebGpu();
    await (cacheChecked ??= refreshWebGpuCache());
    return [...WEBGPU_SPECS.filter(s => gpu || !s.requiresWebGPU).map((s) => asModel(s.id)), separator];
  },
  async downloadModel(id) {
    if (!isWebGpuModel(id)) throw new Error(IN_THE_APP);
    await confirmModel(asModel(id));
    return { job_id: download(id) };
  },
  async loadModel(id) {
    await confirmModel(asModel(id));
    const start = performance.now();
    metric("model_load", "cached", id);
    try {
      await loadWebGpuModel(id);
      metric("model_ready", timing(performance.now() - start), id);
    } catch (error) {
      metric("model_failed", "error", id);
      throw error;
    }
    return asModel(id);
  },
  async unloadModel(id) {
    await unloadWebGpuModel(id);
    metric("model_unload", "ok", id);
    return asModel(id);
  },
  async deleteModelWeights(id) {
    await deleteWebGpuModel(id);
  },
  async clearModelDownloadFailure() {},
  async selfTestModel(id): Promise<ModelSelfTest> {
    await confirmModel(asModel(id));
    const r = await selfTestWebGpuModel(id);
    return { model: id, ok: r.ok, device: asModel(id).task === "tts" ? "Browser" : "WebGPU", elapsed_s: r.elapsedS, rendered_s: r.renderedS, error: r.error };
  },
  async listVoices() {
    const phonon = WEBGPU_SPECS.find(s => s.runtime === "phonon")!;
    return [{ id: "phonon-default", name: "Phonon English", artwork: stockPortrait("phonon-default"), model_id: phonon.id, kind: "builtin" as const,
      created_at: "2025-01-27T00:00:00Z" }, ...kokoroVoices.map(id => ({
      id, voice_id: id, attributes: kokoroAttributes(id), artwork: stockPortrait(id), model_id: KOKORO.id, kind: "builtin" as const,
      name: id[3].toUpperCase() + id.slice(4) + (id.startsWith("a") ? " (US)" : " (UK)"),
      created_at: "2025-01-27T00:00:00Z",
    }))];
  },
  async speak(req) {
    const model = WEBGPU_SPECS.find(s => s.id === req.model && s.model.task === "tts");
    if (!model || req.lines.some(line => line.voice_id && !(model.runtime === "phonon" && line.voice_id === "phonon-default") && !model.model.voice_ids.includes(line.voice_id))) throw new Error(IN_THE_APP);
    const prompt = req.lines.map(line => line.text.trim()).join(" ").trim();
    if (!prompt) throw new Error("Enter some text to read.");
    await confirmModel(asModel(model.id));
    return { job_id: render({ model: model.id, prompt, duration_s: 0, seed: req.seed, track_name: req.name, tags: req.tags, project_id: req.project_id }, req) };
  },
  async generate(req) {
    if (!isWebGpuModel(req.model)) throw new Error(IN_THE_APP);
    if (req.edit) throw new Error(IN_THE_APP);
    await confirmModel(asModel(req.model));
    return { job_id: render(req) };
  },

  async separateSound(modelId, sourceSoundId, stems) {
    const stereo = modelId === "mirli-stereo";
    if (!stereo && modelId !== separator.id) throw new Error("Unsupported separator");
    await ready();
    const source = findSound(sourceSoundId);
    if (!stereo) await confirmModel(separator);
    metric("render_start", "split", modelId);
    const job = newJob("separate", { model: modelId, source_sound_id: source.id, stems });
    const signal = aborts.get(job.id)!.signal;
    update(job.id, { status: "running", phase: "loading" });
    void splitAudio(source.file, stereo ? "stereo" : stems ?? { keep: [], rest: "discard" }, signal,
      progress => update(job.id, { phase: "generating", progress }))
      .then(parts => {
        signal.throwIfAborted();
        const ids = Object.entries(parts).map(([name, samples]) => addSound({
          model: modelId, prompt: source.prompt, track_name: source.name + " (" + name + ")",
          duration_s: source.duration_s, tags: [name], project_id: source.project_id,
        }, { samples, channels: 2, sampleRate: HTDEMUCS.sampleRate, seed: 0, steps: 0 }, null, source).id);
        update(job.id, { status: "done", phase: "done", progress: 1, result: { sounds: ids } });
      }).catch(error => fail(job.id, error));
    return { job_id: job.id };
  },

  async listJobs(limit) {
    return [...jobs.values()].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, limit ?? 50);
  },
  async getJob(id) {
    const job = jobs.get(id);
    if (!job) throw new Error("That job is gone: it ran before this tab was reloaded.");
    return job;
  },
  async cancelJob(id) {
    aborts.get(id)?.abort(new DOMException("Cancelled", "AbortError"));
    if (jobs.get(id)?.status === "queued") update(id, { status: "cancelled" });
    return own.getJob!(id);
  },
  subscribeJob(id, onJob, onError) {
    if (!jobs.has(id)) {
      onError?.(new Error("That job is gone."));
      return () => {};
    }
    const set = listeners.get(id) ?? new Set();
    set.add(onJob);
    listeners.set(id, set);
    queueMicrotask(() => {
      const job = jobs.get(id);
      if (job) onJob(job);
    });
    return () => set.delete(onJob);
  },

  async listProjects() {
    await ready();
    return projects().map(p => ({ ...p, sound_count: sounds.filter(s => !s.deleted_at && s.project_id === p.id).length }));
  },
  async createProject(name) {
    const project = { id: crypto.randomUUID(), name: name.trim(), created_at: new Date().toISOString(), sound_count: 0 };
    localStorage.setItem(projectKey, JSON.stringify([...projects(), project]));
    return project;
  },
  async deleteProject(id) {
    await ready();
    for (const sound of sounds.filter(s => s.project_id === id)) {
      await own.updateSound!(sound.id, { project_id: null });
    }
    localStorage.setItem(projectKey, JSON.stringify(projects().filter(p => p.id !== id)));
  },
  async listTags() {
    await ready();
    const counts = new Map<string, number>();
    for (const s of sounds) if (!s.deleted_at) for (const tag of s.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
    return Array.from(counts, ([tag, count]) => ({ tag, count }));
  },
  async listSounds(query?: SoundQuery) {
    await ready();
    let items = sounds.filter(s => !s.deleted_at && (!query?.models || query.models.includes(s.model) ||
      (s.model === "mirli-stereo" && query.models.includes(separator.id))));
    if (query?.model) items = items.filter(s => s.model === query.model);
    if (query?.tag) items = items.filter(s => s.tags.includes(query.tag!));
    if (query?.project_id) items = items.filter(s => s.project_id === query.project_id);
    if (query?.parent_id) items = items.filter(s => s.parent_id === query.parent_id);
    if (query?.voice_id) items = items.filter(s => s.voice_id === query.voice_id);
    if (query?.source) items = items.filter(s => s.source === query.source);
    if (query?.sort === "oldest") items.reverse();
    if (query?.sort === "name") items.sort((a,b) => a.name.localeCompare(b.name));
    if (query?.sort === "longest") items.sort((a,b) => b.duration_s - a.duration_s);
    if (query?.sort === "shortest") items.sort((a,b) => a.duration_s - b.duration_s);
    if (query?.favorite) items = items.filter((s) => s.favorite);
    if (query?.q) {
      const q = query.q.toLowerCase();
      items = items.filter((s) => `${s.name} ${s.prompt}`.toLowerCase().includes(q));
    }
    const from = query?.offset ?? 0;
    return { items: items.slice(from, from + (query?.limit ?? 100)), total: items.length };
  },
  async getSound(id) {
    await ready();
    return findSound(id);
  },
  async updateSound(id, patch) {
    await ready();
    const s = findSound(id);
    const next = { ...s, ...patch };
    next.effective_project_id = next.project_id;
    await updateSong(next);
    if (s.favorite !== next.favorite) metric("favorite", next.favorite ? "added" : "removed", s.model);
    Object.assign(s, next);
    return next;
  },
  async deleteSound(id) {
    await ready();
    const s = findSound(id);
    const next = { ...s, deleted_at: new Date().toISOString() };
    await updateSong(next);
    Object.assign(s, next);
  },
  async listTrash() {
    await ready();
    const items = [];
    for (const s of [...sounds]) {
      if (!s.deleted_at) continue;
      const expiry = Date.parse(s.deleted_at) + retention;
      if (expiry <= Date.now()) { await purge(s.id); continue; }
      items.push({ kind: "sound" as const, id: s.id, name: s.name, detail: s.prompt,
        deleted_at: s.deleted_at, purge_at: new Date(expiry).toISOString(), size_bytes: s.size_bytes ?? null });
    }
    return { days: 30, items };
  },
  async restoreFromTrash(kind, id) {
    if (kind !== "sound") throw new Error(IN_THE_APP);
    await ready();
    const s = findSound(id);
    const next = { ...s, deleted_at: undefined };
    await updateSong(next);
    delete s.deleted_at;
  },
  async purgeTrashItem(kind, id) {
    if (kind !== "sound") throw new Error(IN_THE_APP);
    await ready();
    await purge(id);
  },
  async emptyTrash() {
    await ready();
    const trashed = sounds.filter(s => s.deleted_at);
    await Promise.all(trashed.map(s => purge(s.id)));
    return { deleted: trashed.length };
  },
};

/** Reads that describe the app itself (settings, capabilities, health) come
 *  from the app's own mock, so the components get the shapes they expect. */
const READS_FROM_MOCK = new Set(["getSettings", "getHealth", "getLlmStatus", "getAuthStatus", "getVersion"]);

export const api: MirliApi = new Proxy(own as MirliApi, {
  get(target, key: string) {
    const mine = (target as unknown as Record<string, unknown>)[key];
    if (mine) return mine;
    const fromMock = (mockApi as unknown as Record<string, unknown>)[key];
    if (READS_FROM_MOCK.has(key) && typeof fromMock === "function") return fromMock;
    if (key.startsWith("list")) return async () => [];
    if (key.startsWith("subscribe") || key.startsWith("on")) return () => () => {};
    return async () => {
      throw new Error(IN_THE_APP);
    };
  },
});

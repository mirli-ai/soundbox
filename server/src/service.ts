/**
 * The application service — everything the HTTP routes and MCP tools share.
 *
 * Routes are thin adapters over this.
 * MCP tools call the same methods, which is why the two surfaces can't drift.
 */

import { randomInt, randomUUID } from "node:crypto";
import { constants as fsConstants, existsSync, mkdirSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { copyFile, mkdtemp, rename, rm, unlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve, extname } from "node:path";

import * as dsp from "./audio/dsp.js";
import { beforeEnding, endingRenderSeconds, fitEnding, promptTempo } from "./audio/ending.js";
import { MIN_LOOP_S, loopRenderSeconds, makeLoop, repeatLoop, seamWarnings } from "./audio/loop.js";
import * as qa from "./audio/qa.js";
import { setWavLoop, wavFrames } from "./audio/smpl.js";
import { repairAudio } from "./audio/repair.js";
import type { GenerationModel } from "./models/types.js";
import { partGapS, type SpokenPart } from "./audiobook/dialogue-parts.js"; // [audiobooks:voice]
import { runMusicMaster } from "./audio/music-master-worker.js";
import { runClean } from "./audio/clean-worker.js";
import { NoiseRemover } from "./audio/noise-remover.js";
import { fitRenderSeconds, fitStart } from "./audio/fitStart.js";
import { EXTEND_MARGIN_S, extendWindowed as extendInPasses } from "./audio/extendWindowed.js";
import * as reference from "./audio/reference.js";
import {
  VERSION,
  type AudioCppMode,
  type Config,
  type PublicSettings,
  type SettingsData,
} from "./config.js";
import {
  DEFAULT_PROFILE_ID,
  profileRoot,
  toInfo,
  uniqueId,
  writeRegistry,
  type ProfileInfo,
} from "./profiles.js";
import { Database, type ListSoundsOptions, type UpdateSoundPatch } from "./db.js";
import { normalizeChain } from "./devices.js";
import {
  AudioCppModel,
  CATALOG_EXTRA,
  MODELS,
  backend,
  catalog,
  catalogById,
  userModelSpecs,
  type EditSpec,
  type VcTarget,
} from "./models/audiocpp.js";
import { listGpus, pickGpu } from "./gpu.js";
import { HistoryStore } from "./history.js";
import { beds } from "./audiobook/beds.js"; // [audiobooks:soundscape]
import { duckLanes } from "./duck-lanes.js";
import { EmptyMixError, type MixPlan, type PlannedClip, renderMixLanes, runLaneBusses, sumLanes } from "./audiobook/export-mix.js"; // [audiobooks:export]
import { storyVideos } from "./story-video/service.js";
import { DOWNLOAD_FAILURES_FILE, DownloadFailureStore } from "./models/downloadFailures.js";
import { ModelManager } from "./models/manager.js";
import * as audiocppBinary from "./models/audiocppBinary.js";
import { compareVersions, normalizeVersion, parseVersion } from "./models/audiocppVersion.js";
import { migrateLayout } from "./models/audiocppMigrate.js";
import { cloneTranscriptOptions } from "./models/cloneTranscript.js";
import { withRequirements } from "./models/params.js";
import { llmModelSpec } from "./models/llmCatalog.js";
import { CancelledJob, ModelError, NothingToRead, StreamUnsupported } from "./errors.js";
import { buildFailure } from "./failure.js";
import { JobHandle, JobManager } from "./jobs.js";
import { LlmService, type LlmStatus } from "./llm/service.js";
import type { StudioContext } from "./llm/studio.js";
import type {
  AssistantModelCard,
  AssistantProposal,
  AssistantStudio,
  AssistantTurn,
} from "./llm/assistant.js";
import { ImageService, type ImageStatus } from "./image/service.js";
import { EndpointService } from "./endpoints/service.js";
import { EndpointSource } from "./endpoints/source.js";
import { type Capabilities, capabilitiesFromEnv, withSetup } from "./capabilities.js";

/**
 * What `GET /api/models/audiocpp/runtime` answers. Shaped like `LlmStatus`'s
 * `engine` block so the Models page can render both with one component.
 */
export interface AudioCppRuntimeStatus {
  mode: AudioCppMode;
  engine: audiocppBinary.InstallStatus;
  /** The packages folder actually in force. */
  models_dir: string;
  /** What a managed install would use, so the UI can label an override as one
   *  and offer to clear it. */
  models_dir_default: string;
  /** The job installing the runtime right now, whichever started it (Install
   *  runtime, or a model download that needed it first); null when none is.
   *  The app follows it so every place showing the runtime shows progress. */
  install_job_id: string | null;
  /** MIRLI_AUDIOCPP_BIN when set. It outranks any install, so while it names
   *  a missing file the app offers to fix the variable, not an install. */
  env_override: string | null;
  /** The newest audio.cpp release (`v0.9.7`), when the update check is on
   *  and GitHub answered; null otherwise. */
  latest_version: string | null;
  /** A managed runtime older than `latest_version`: Update runtime installs it
   *  beside the current one and switches once it starts. Never true for a
   *  binary of the user's own, which Mirli does not replace. */
  update_available: boolean;
  /** Downloaded models the runtime in use is too old for. Updating fixes
   *  them when the runtime is managed. */
  outdated_models: string[];
}
import { coverArtPrompt, voiceAvatarPrompt } from "./image/prompts.js";
import { imageModelSpec } from "./image/catalog.js";
import type { EnhanceCategory, EnhanceResult, ModelContext } from "./llm/enhance.js";
import { getLogger } from "./logging.js";
import { isUncPath, isWithin, samePath } from "./pathGuards.js";
import { TRAINED_VOICE_IMPORT, importSourceFile, resolveInside } from "./safePath.js";
import type {
  ModelSelfTest,
  AudioCppCatalogEntry,
  ModelInfo,
  EditKind,
  GenerateRequest,
  HealthStatus,
  Job,
  LoopPoints,
  McpStatus,
  McpToolInfo,
  ConvertRequest,
  Project,
  SegmentCreate,
  SegmentGenerate,
  SegmentPatch,
  RepaintRequest,
  CleanSettings,
  MasterSettings,
  SeparateRequest,
  Session,
  Sound,
  SoundWords,
  SoundEditRequest,
  SoundPage,
  SpeakRequest,
  SpeakStreamRequest,
  StemLevel,
  Story,
  StoryBuilder,
  StorySegment,
  StoryTrack,
  TagCount,
  TrackPatch,
  TrainedVoiceCreate,
  TrainedVoiceInfo,
  TrainerStatus,
  TrainVoiceRequest,
  Voice,
  VoiceCreate,
  VoiceDesignRequest,
  VoiceDesignSave,
  VoiceDesignTake,
  VoiceExport,
  VoicePatch,
} from "./schemas.js";
import { originLabel, trainVoiceRequestSchema, voiceDesignRequestSchema } from "./schemas.js";
import { emptyTrainedInfo } from "./db.js";
import { detectPitch } from "./audio/pitch.js";
import * as trainer from "./training/rvcTrainer.js";
import * as skillsMod from "./skills.js";
import {
  REST_STEM_NAME,
  selectStems,
  selectionSatisfied,
  stemKey,
  type StemSelection,
} from "./stems.js";
import { audibleLevels, mixStems } from "./stem-mix.js";
import { currentStems, isStemOf, PARTIAL_SPLIT } from "./stem-set.js";
import { StoryHub } from "./story-hub.js";
import { McpTelemetry } from "./telemetry.js";
import { SimilarSounds } from "./similar/index.js";
import { UpdateChecker } from "./updateCheck.js";
import { envVar } from "./env.js";
import { InstrumentLibrary, instrumentManifest } from "./instruments/index.js";
import { newVoiceLabels } from "./voices/attributes.js";
import { DesignTakes, designRequest } from "./voices/design.js";
import { pausedS, speakPlan, streamPlan, type Spoken } from "./speech/perform.js";
import { applyDictionary, prepareSpeech, spokenLanguage, type ReadNumbers, type SpokenContext } from "./speech/prepare.js";
import { hasWords, leftOut, MAX_READ_PAUSE_S, noWords, pauseSeconds, planSpeech, stripTags, type SpeechPlan } from "./speech/tags.js";
import { alignLanguage, timeWords, type SpokenPartTime, type WordTime } from "./speech/words.js";
import { voiceStores } from "./audiobook/render-access.js";
import type { PronunciationRule } from "./audiobook/types.js";
import { seedStarterVoices } from "./voices/starters.js";

const log = getLogger("mirli.service");

/** `replace(/\/+$/, "")` backtracks quadratically on a long run of slashes. */
function trimTrailingSlashes(value: string): string {
  let end = value.length;
  while (end > 0 && value.charCodeAt(end - 1) === 47) end -= 1;
  return value.slice(0, end);
}

function now(): string {
  return new Date().toISOString();
}

/** Who a conversion sings as, plus the name it gets in the library. A
 *  trained voice also carries its training record, for `auto_octave`. */
type ConvertTarget = VcTarget & { label: string; trained?: TrainedVoiceInfo | null };

/** Scale `audio` down so its sample peak is at most `db` dBFS. Never up. */
function ceilingDb(audio: dsp.Audio, db: number): dsp.Audio {
  let peak = 0;
  for (const ch of audio) for (const v of ch) peak = Math.max(peak, Math.abs(v));
  return peak > 10 ** (db / 20) ? dsp.peakNormalize(audio, db) : audio;
}

/**
 * Progress callback handed to `Model.generate()`.
 *
 * The Python version was a class so a wrapper model could reach the owning
 * `JobHandle` through a public attribute; audio.cpp's `ProgressFn` already
 * declares an optional `handle` property for exactly that, so the closure
 * carries it as a property instead of needing a class.
 */
function reporter(
  handle: JobHandle,
  base: number,
  span: number,
  label: string,
  phase = "generating",
) {
  const fn = (fraction: number, message = ""): void => {
    handle.progress(base + fraction * span, message || label, phase);
  };
  return Object.assign(fn, { handle });
}

/** The longest recording clean-up takes: it is held in memory whole. */
const CLEAN_MAX_S = 30 * 60;
/** That long, in stereo at 48 kHz. */
const CLEAN_MAX_SAMPLES = CLEAN_MAX_S * 48_000 * 2;

const EDIT_LABELS: Record<SoundEditRequest["op"], string> = {
  trim: "trimmed",
  normalize: "normalised",
  reverse: "reversed",
  gain: "gain",
  highpass: "high-pass",
  lowpass: "low-pass",
  pitch: "pitch shift",
  stretch: "time-stretch",
  declip: "de-clipped",
  declick: "de-clicked",
  repair: "repaired",
};

/** How a derived take is named after its source: "Night drive (extended)". */
const EDIT_KIND_LABEL: Record<EditKind, string> = {
  extend: "extended",
  cover: "cover",
  repaint: "repainted",
};

export function defaultName(prompt: string): string {
  const words = prompt.trim().split(/\s+/).filter(Boolean);
  let name = words.slice(0, 6).join(" ");
  if (words.length > 6) name += "…";
  return name ? name.slice(0, 1).toUpperCase() + name.slice(1) : "Untitled";
}

/** Format a number the way Python's `%g` does, so the refusal messages below
 *  read "10s" rather than "10.0s" and match the Python byte for byte. */
function g(value: number): string {
  return String(Number(value));
}

/**
 * Speak a line through the automatic check: a take the model botched
 * (silent, clipped inside the model, or garbled when `listen` can hear it) is
 * spoken again once, unless the seed was pinned. Returns the kept take, why
 * the first was thrown away, and what the kept take still has wrong.
 */
async function speakChecked(
  speak: () => Promise<Spoken>,
  pinned: boolean,
  onRetry: (faults: string[]) => void,
  listen?: (clip: { audio: dsp.Audio; sampleRate: number }) => Promise<qa.SpeechCheck | null>,
): Promise<{
  clip: Spoken;
  retryReasons: string[] | null;
  faults: string[];
  speech: qa.SpeechCheck | null;
}> {
  const take = async () => {
    const clip = await speak();
    const faults = clip.faults ? [...clip.faults] : qa.modelFaults(clip.audio, clip.sampleRate);
    // Only listen to a take that made sound: a silent one is already a fault.
    const speech = !faults.length && listen ? await listen(clip) : null;
    if (speech?.fault) faults.push(speech.fault);
    return { clip, faults, speech };
  };
  const first = await take();
  if (!first.faults.length || pinned) return { ...first, retryReasons: null };
  onRetry(first.faults);
  return { ...(await take()), retryReasons: first.faults };
}

/** What a render's parts found, for `writeChecked` to fold into the file's report. */
interface RenderFindings {
  /** Why an earlier take of this same render was thrown away. */
  retryReasons?: string[] | null;
  /** The model's own output, when the caller levelled it before writing
   *  (Convert vocals): the model-fault checks (silence, clipping inside the
   *  model) look at this, since a ceiling would hide them. */
  raw?: dsp.Audio;
  /** Faults in parts of it (a speak's lines) that the whole-file check cannot see. */
  failures?: string[];
  warnings?: string[];
  speech?: qa.AudioQa["speech"];
  /** Silence the text asked for. */
  pausedS?: number;
}

/**
 * The post chain, the automatic check, then the write: what every model
 * render goes through on its way into the library.
 */
function writeChecked(
  raw: dsp.Audio,
  sampleRate: number,
  path: string,
  options: dsp.ProcessOptions,
  findings: RenderFindings = {},
): dsp.ProcessResult & { qa: qa.AudioQa } {
  const processed = dsp.processAudio(raw, sampleRate, options);
  let report = qa.withFindings(
    qa.analyseRender(findings.raw ?? raw, processed, sampleRate, findings.pausedS),
    findings.failures ?? [],
    findings.warnings ?? [],
  );
  if (findings.retryReasons?.length) report = { ...report, retried: true, retry_reasons: findings.retryReasons };
  if (findings.speech) report = { ...report, speech: findings.speech };
  if (report.verdict === "fail") log.warning(`render ${path} failed its check: ${report.reasons.join("; ")}`);
  return { ...dsp.writeProcessed(processed, sampleRate, path), qa: report };
}

/** Sum line checks into the report's speech summary: WER weighted by words. */
function speechSummary(checks: qa.SpeechCheck[], model: string | null): qa.AudioQa["speech"] {
  const judged = checks.filter((c) => c.words > 0);
  if (!judged.length || !model) return undefined;
  const words = judged.reduce((t, c) => t + c.words, 0);
  const wer = judged.reduce((t, c) => t + c.wer * c.words, 0) / words;
  return { wer: Math.round(wer * 1000) / 1000, lines_checked: judged.length, model };
}

/**
 * Seconds of speech per job the quality check will transcribe. Transcribing
 * runs on the CPU at roughly a fifth of real time plus a second to start
 * (Qwen3-ASR 0.6B, measured on a desktop CPU), so this caps what the check
 * can add to a long read at about 15 seconds. Lines past the budget are not
 * listened to.
 */
const SPEECH_CHECK_BUDGET_S = 60;

/** What a script line is when its model can do none of the tags it is made of. */
const NOTHING_S = 0.1;

/** The shortest loop that can be marked by hand. A sampler can use one far
 *  shorter than a generated loop, but not one of no length. */
const MIN_MARKED_LOOP_S = 0.05;

/** Seed the generation. There is no global RNG to seed here (the sampler lives
 *  in the audio.cpp process and takes `--seed`), so this only *chooses* the
 *  seed — the Python `seed_everything()` also had to seed torch/numpy. */
function chooseSeed(seed: number | null | undefined): number {
  if (seed !== null && seed !== undefined) return seed;
  return Math.floor(Math.random() * 2 ** 31);
}

/** Nothing on the timeline is heard. A video export goes out silent instead. */
export class NothingToMixError extends ModelError {}

/** What "New story" names a story before you name it yourself. Also the
 *  marker `pruneEmptyStories` uses to tell an abandoned one from a deliberate
 *  blank. */
/** The job model name of the one-time download for calls. */
export const CALLS_SETUP = "calls";
const DEFAULT_STORY_TITLE = "Untitled story";

/**
 * Open a library database, optionally sweeping what a crash left behind.
 *
 * `prune` is for startup only. The sweep exists to clear sessions and stories
 * a previous *run* abandoned, and a profile switch is not a previous run — an
 * empty session you just started, switched away from and came back to is one
 * you still mean to use, not a stray.
 */
function openDatabase(path: string, prune: boolean): Database {
  const db = new Database(path);
  // No job survives a restart, so a voice left "training" was interrupted.
  const interrupted = db.resetInterruptedTraining();
  if (interrupted) log.info(`reset ${interrupted} trained voice(s) interrupted mid-training`);
  if (!prune) return db;
  // Strays from a crash, where the per-job cleanup never got to run.
  const pruned = db.pruneEmptySessions();
  if (pruned) log.info(`pruned ${pruned} empty session(s) left over from a previous run`);
  const prunedStories = db.pruneEmptyStories(DEFAULT_STORY_TITLE);
  if (prunedStories) log.info(`pruned ${prunedStories} unnamed empty story/stories`);
  return db;
}

/** What each file of an imported trained voice may be: the same kinds
 *  routes/training.ts checks against (see `TRAINED_VOICE_IMPORT`). */
const IMPORT_MODEL = TRAINED_VOICE_IMPORT.model;
const IMPORT_INDEX = TRAINED_VOICE_IMPORT.index;
const IMPORT_PORTRAIT = TRAINED_VOICE_IMPORT.portrait;
const IMPORT_DEMO = TRAINED_VOICE_IMPORT.demo;
/** The ids `randomUUID()` mints for voices. */
const VOICE_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** The model every trained singing voice converts through. */
export const TRAINED_VOICE_MODEL = "audiocpp-rvc";
/** Shortest clip worth adding, and the bounds on a voice's whole set. */
const MIN_TRAINING_CLIP_S = 1;
const MIN_TRAINING_S = 60;
const MAX_TRAINING_S = 60 * 60;

/** Median sung pitch of a clip in Hz, or null when nothing in it is pitched.
 *  The autotune detector over 2048-sample frames, a quarter-second apart at
 *  most: plenty to place a voice's register. */
export function medianPitch(audio: dsp.Audio, sampleRate: number): number | null {
  const left = audio[0];
  if (!left) return null;
  const right = audio[1];
  const size = 2048;
  const hop = Math.max(size, Math.floor(sampleRate / 4));
  const frame = new Float32Array(size);
  const found: number[] = [];
  for (let start = 0; start + size <= left.length; start += hop) {
    for (let i = 0; i < size; i += 1) {
      const l = left[start + i]!;
      frame[i] = right ? (l + right[start + i]!) / 2 : l;
    }
    const hz = detectPitch(frame, sampleRate);
    if (hz !== null) found.push(hz);
  }
  if (!found.length) return null;
  found.sort((a, b) => a - b);
  return found[Math.floor(found.length / 2)]!;
}

/**
 * The shift that puts a source in a trained voice's register: whole octaves,
 * so the melody's key is kept. Zero when either pitch is unknown. A spike
 * conversion of a 328 Hz soprano into a 117 Hz voice needed -12; with no shift
 * it still sounded like the soprano (docs/singing-voice-training.md).
 *
 * An octave is taken only once the gap passes 9 semitones, not 6: the
 * spike's own pair is 18 semitones apart, right where nearest-octave
 * rounding flips between -12 and -24, and RVC degrades faster with a big
 * shift than with a melody that sits a little high for the voice.
 */
export function suggestedShift(sourceHz: number | null, voiceHz: number | null): number {
  if (!sourceHz || !voiceHz) return 0;
  const semitones = 12 * Math.log2(voiceHz / sourceHz);
  const octaves = Math.floor((Math.abs(semitones) + 3) / 12);
  if (octaves === 0) return 0;
  return Math.max(-24, Math.min(24, Math.sign(semitones) * octaves * 12));
}

export class MirliService {
  readonly config: Config;
  /** Not `readonly`: switching profile closes this and opens the next
   *  profile's file. Everything else reaches the database through `svc.db` at
   *  call time, so the reassignment is the whole of it. */
  db: Database;
  readonly models: ModelManager;
  /** Each model's last failed download, kept on disk — see downloadFailures.ts. */
  readonly downloadFailures: DownloadFailureStore;
  /**
   * The audio.cpp runtime install in flight, and the job running it. Several
   * jobs can want the runtime at once (first-run setup queues one download per
   * kind of sound), and two installs unpacking into the same version folder
   * would trip over each other, so the later ones wait for this one.
   */
  private audiocppInstall: { done: Promise<unknown>; jobId: string } | null = null;
  /** What this server allows, from its environment at start; see capabilities.ts. */
  readonly serverCapabilities: Capabilities;
  readonly jobs: JobManager;
  readonly llm: LlmService;
  readonly image: ImageService;
  /** Custom audio endpoints — see endpoints/service.ts. */
  readonly endpoints: EndpointService;
  readonly telemetry: McpTelemetry;
  /** Live story activity — see story-hub.ts. */
  readonly stories = new StoryHub();
  /** Called after a segment is voiced; audiobook takes record each generation. */
  readonly segmentVoiced: ((e: { segment_id: string; sound_id: string; spoken_text: string; voice_id: string | null; model_id: string; request_options: Record<string, string>; seed: number | null }) => void)[] = []; // [audiobooks:voice]
  /** Sampled instruments for the MIDI dry render — see instruments/index.ts.
   *  Reads the models directory at call time, like everything under `paths`. */
  readonly instruments = new InstrumentLibrary(() => this.config.paths.models);
  readonly noiseRemover = new NoiseRemover(() => this.config.paths.models);

  /** Takes of designed voices nobody has saved yet — see voices/design.ts. */
  readonly designTakes = new DesignTakes(() => join(this.config.paths.cache, "voice-design"));

  /** The daily "is there a newer version?" question — see updateCheck.ts. */
  readonly updates: UpdateChecker;
  /** Sounds like a sound, and the background measuring behind it. */
  similar: SimilarSounds;

  constructor(config: Config) {
    this.config = config;
    this.db = openDatabase(config.paths.db, true);
    this.serverCapabilities = capabilitiesFromEnv();
    const endpointSource = new EndpointSource(
      this.serverCapabilities.custom_endpoints ? config.settings.audio_endpoints : [],
    );
    this.models = new ModelManager(
      config.paths.models,
      config.settings.effectiveHfToken(),
      config.settings.enabled_audiocpp_models,
      config.settings.effectiveAudiocppModelsDir(config.paths),
      [endpointSource],
      this.serverCapabilities.local_models,
    );
    this.models.setHubEndpoint(config.settings.effectiveHubEndpoint());
    this.endpoints = new EndpointService(
      config,
      this.models,
      endpointSource,
      this.serverCapabilities.custom_endpoints,
    );
    this.downloadFailures = new DownloadFailureStore(
      join(config.paths.models, DOWNLOAD_FAILURES_FILE),
    );
    this.jobs = new JobManager();
    this.llm = new LlmService(config);
    this.image = new ImageService(config);
    this.telemetry = new McpTelemetry(this.db, config);
    this.updates = new UpdateChecker(config);
    this.similar = new SimilarSounds(this.db, (id) => this.absolutePath(id));
  }

  /** Start the background machinery. The Python took the event loop to bind
   *  its worker thread to; here the job worker is a plain async loop. */
  start(): void {
    this.designTakes.clear(); // what a server that was killed left behind
    this.jobs.start();
    // Tests count voices from an empty library; test/starterVoices.test.ts
    // covers the seed itself.
    if (!process.env.VITEST) this.seedStarters();
    // Tests start it themselves: test/similar.test.ts.
    if (!process.env.VITEST) this.similar.start();
    // Tests and the dev server must not phone anyone: the endpoint counts
    // requests, and a contributor's restarts are not installs.
    if (!process.env.VITEST && this.serverCapabilities.updates) this.updates.start();
  }

  /** The website's voice cast, saved once per data folder (voices/starters.ts).
   *  Never fatal: a voice library that fails to seed is still a working app. */
  seedStarters(): string[] {
    try {
      mkdirSync(this.config.paths.artwork, { recursive: true });
      mkdirSync(this.config.paths.sounds, { recursive: true });
      return seedStarterVoices(this.db, this.config.paths);
    } catch (err) {
      console.warn(`starter voices: ${(err as Error).message}`);
      return [];
    }
  }

  async close(): Promise<void> {
    this.jobs.stop();
    await this.jobs.cancelAll("batch", 5000);
    this.designTakes.clear();
    this.updates.stop();
    this.telemetry.close();
    await this.similar.close();
    await this.models.unload();
    // Our child process, so it does not outlive us.
    await this.models.runtime.stop();
    await this.llm.close();
    await this.image.shutdown();
    this.db.close();
  }

  /* --------------------------------------------------------------- health */

  async health(): Promise<HealthStatus> {
    // Deviation: the Python asked torch for the device, the GPU name and VRAM.
    // There is no torch in this runtime — inference happens inside audio.cpp —
    // so `device` comes from the same ggml backend detection the model uses,
    // and the hardware detail comes from nvidia-smi (see gpu.ts). Without it
    // (Metal, AMD, Intel, CPU) those fields stay null rather than being guessed.
    // A server that doesn't show its hardware doesn't run nvidia-smi for it.
    const gpu = this.capabilities.gpu_status ? pickGpu(await listGpus()) : null;
    return {
      status: "ok",
      version: VERSION,
      device: backend(),
      gpu_name: gpu?.name ?? null,
      vram_total_mb: gpu?.vram_total_mb ?? null,
      vram_free_mb: gpu?.vram_free_mb ?? null,
      loaded_model: this.models.resident,
      queue_length: this.jobs.queueLength,
    };
  }

  /* -------------------------------------------------------------- models */

  /** What the profile may do now: the server's capabilities, narrowed by its setup. */
  get capabilities(): Capabilities {
    return withSetup(this.serverCapabilities, this.config.settings);
  }

  async listModels(): Promise<ModelInfo[]> {
    // The simple setup lists only models that run elsewhere, unless the
    // profile asked to keep the ones installed here.
    const local = this.capabilities.local_models;
    const infos = (await this.models.listInfo()).filter((m) => local || m.provider !== "local");
    for (const info of infos) {
      info.avg_duration_s = this.jobs.avgDuration("generate", info.id);
      this.overlayActiveDownload(info);
      this.overlayDownloadFailure(info);
    }
    return infos;
  }

  async getModel(modelId: string): Promise<ModelInfo> {
    const info = await this.models.get(modelId).status();
    info.avg_duration_s = this.jobs.avgDuration("generate", modelId);
    this.overlayActiveDownload(info);
    this.overlayDownloadFailure(info);
    return info;
  }

  /**
   * Attach the remembered download failure while it still explains something:
   * the model is not usable yet. Weights that turned up some other way (a
   * shared audio.cpp folder, a later download from another client) make the
   * old failure history rather than news, so it is not shown.
   */
  private overlayDownloadFailure(info: ModelInfo): void {
    const relevant = info.status === "not_installed" || info.status === "incomplete";
    info.download_failure = relevant ? this.downloadFailures.get(info.id) : null;
  }

  /** Dismiss a model's remembered download failure. */
  clearDownloadFailure(modelId: string): void {
    this.models.get(modelId); // an unknown id is an error, not a no-op
    this.downloadFailures.clear(modelId);
  }

  /**
   * Report `downloading` from the job queue itself rather than local model
   * state, so it's correct even if this is the first request a client has made
   * about the job (fresh load, or a reconnect after losing track of the job id
   * across a tab switch).
   */
  private overlayActiveDownload(info: ModelInfo): void {
    if (info.status === "error") return;
    const job = this.jobs.findActive("download", info.id);
    if (job === null) return;
    info.status = "downloading";
    info.active_job_id = job.id;
  }

  submitDownload(modelId: string): Job {
    this.models.get(modelId); // validate id before queueing
    // One download per model, ever. A second click (or a second client) while
    // the first is still in flight used to queue a duplicate job that sat
    // behind it and then re-downloaded the same 3 GB from scratch the moment
    // it finished, looking exactly like a download loop. Hand back the job
    // that is already running instead — the caller subscribes to it and sees
    // the real progress.
    const active = this.jobs.findActive("download", modelId);
    if (active !== null) return active;

    const runner = async (handle: JobHandle): Promise<Record<string, unknown>> => {
      // An audio.cpp model's weights are fetched through the audio.cpp runtime,
      // and the desktop build does not ship one, so a first download on a new
      // machine installs it first, in this same job. Everything that reaches
      // this method (Models, first-run setup, the API, agents) gets it, behind
      // the same `downloads` capability as the download itself.
      try {
        await this.ensureAudiocppEngineFor(modelId, handle);
      } catch (exc) {
        if (!(exc instanceof CancelledJob)) {
          this.downloadFailures.record(modelId, buildFailure(exc, { stage: "installing" }));
        }
        throw exc;
      }
      handle.phase("downloading", `Downloading ${modelId}`);
      const report = reporter(handle, 0.0, 1.0, `Downloading ${modelId}`, "downloading");
      // The fetch loop reports once per chunk, so checking here is what makes
      // a cancel actually stop the transfer. Without it the job was marked
      // cancelled while the socket kept pulling the remaining gigabytes.
      const cancellable = Object.assign(
        (fraction: number, message = ""): void => {
          handle.checkCancelled();
          report(fraction, message);
        },
        { handle },
      );
      try {
        await this.models.download(modelId, cancellable, handle.signal);
      } catch (raw) {
        // Ending a request by its signal throws whatever fetch or audio.cpp says.
        const exc = handle.cancelled ? new CancelledJob() : raw;
        // Remembered so the Models page can still say why after a restart. A
        // cancel is the user's own doing and is not a failure to report.
        if (!(exc instanceof CancelledJob)) {
          this.downloadFailures.record(modelId, buildFailure(exc, { stage: "downloading" }));
        }
        throw exc;
      }
      this.downloadFailures.clear(modelId);
      return { model: modelId };
    };

    return this.jobs.submit("download", { model: modelId }, runner);
  }

  async loadModel(modelId: string): Promise<ModelInfo> {
    return await this.models.load(modelId);
  }

  async unloadModel(modelId: string | null = null): Promise<ModelInfo | null> {
    return await this.models.unload(modelId);
  }

  async deleteWeights(modelId: string): Promise<void> {
    await this.models.deleteWeights(modelId);
    this.downloadFailures.clear(modelId);
  }

  /**
   * One short render through the normal path, timed, and thrown away: the
   * quickest way to learn whether a model actually runs here, and how fast,
   * without a sound landing in the library. Loads the model if it is not
   * resident, which is part of what is being measured.
   */
  async selfTestModel(modelId: string): Promise<ModelSelfTest> {
    const model = this.models.get(modelId); // throws ModelError on an unknown id
    const info = model.describe();
    const device = (await this.health()).device;
    const fail = (error: string, elapsedS = 0): ModelSelfTest => ({
      model: modelId,
      device,
      ok: false,
      elapsed_s: elapsedS,
      rendered_s: null,
      error,
    });
    if (info.task !== "gen" && info.task !== "tts") {
      return fail(
        `${info.name} is a ${info.task} model: the self-test renders a one-second clip from a ` +
          `prompt and has nothing to feed it. Run it on a real sound instead.`,
      );
    }
    if (info.requires_voice_reference) {
      return fail(
        `${info.name} only reads with a cloned voice, so it has no voice of its own to test ` +
          `with. Try it from the Voice Lab instead.`,
      );
    }

    // Through the queue, like any render: running beside a job could load
    // this model over one that is mid-render. The route waits for the job,
    // which the runner settles; a job cancelled before it starts settles it
    // from the poll below instead.
    let settle!: (result: ModelSelfTest) => void;
    const result = new Promise<ModelSelfTest>((resolve) => (settle = resolve));
    const job = this.jobs.submit("selftest", { model: modelId }, async (handle) => {
      const started = Date.now();
      try {
        if (!model.loaded) {
          handle.phase("loading", `Loading ${info.name}`);
          await this.models.load(modelId);
        }
        this.models.touch();
        handle.phase("generating", "Self-test");
        const rendered =
          info.task === "gen"
            ? await model.generate("a single short wooden click", 1, {
                steps: info.defaults.steps ?? null,
              })
            : await model.speak("Mirli self test.", {});
        const samples = rendered.audio[0]?.length ?? 0;
        settle({
          model: modelId,
          device,
          ok: true,
          elapsed_s: round3((Date.now() - started) / 1000),
          rendered_s: round3(samples / rendered.sampleRate),
          error: null,
        });
      } catch (exc) {
        settle(fail(exc instanceof Error ? exc.message : String(exc), round3((Date.now() - started) / 1000)));
      }
      return { sounds: [] };
    });
    const watch = setInterval(() => {
      const status = this.jobs.get(job.id)?.status;
      if (status === "cancelled") settle(fail("Cancelled before it ran."));
    }, 500);
    try {
      return await result;
    } finally {
      clearInterval(watch);
    }
  }

  /* ------------------------------------------------------------- generate */

  submitGenerate(request: GenerateRequest): Job {
    const model = this.models.get(request.model); // throws ModelError on unknown id
    const info = model.describe();
    // An extend past the maximum is not refused: runGenerate renders it as a
    // series of windowed passes (see `extendWindowed`).
    // So is a fitted ending, on a model that can extend.
    const passes = request.edit === "extend" || (request.fit === "end" && info.supports.extend);
    if (request.duration_s > info.max_duration_s && !passes) {
      throw new ModelError(
        `${info.name} generates at most ${g(info.max_duration_s)}s; ` +
          `${g(request.duration_s)}s was requested.`,
      );
    }
    if (info.max_cfg !== null && info.max_cfg !== undefined && request.cfg !== null && request.cfg !== undefined && request.cfg > info.max_cfg) {
      // Refused rather than clamped: silently rendering at a different guidance
      // than asked for is how you get a "why does seed 7 sound different" bug
      // report. Past this ceiling the output is broadband noise, so failing
      // loudly is the kinder outcome.
      throw new ModelError(
        `${info.name} is tuned for a guidance scale of ` +
          `${g(info.defaults.cfg ?? 1.0)} and degrades into noise above ` +
          `${g(info.max_cfg)}; cfg ${g(request.cfg)} was requested. ` +
          `Lower Guidance (cfg) to ${g(info.max_cfg)} or less.`,
      );
    }

    if (request.loop) {
      if (request.duration_s < MIN_LOOP_S) {
        throw new ModelError(
          `A loop needs at least ${MIN_LOOP_S}s; ${g(request.duration_s)}s is a one-shot. ` +
            `Ask for a longer duration, or turn Loop off.`,
        );
      }
      if (request.edit || request.separate) {
        throw new ModelError(
          `Loop works on a new render, so it cannot be combined with ` +
            `${request.edit ? `"${request.edit}"` : "a split into stems"}.`,
        );
      }
    }

    if (request.fit) {
      if (request.loop || request.edit) {
        throw new ModelError(
          `Fit works on a new render, so it cannot be combined with ${request.loop ? "Loop" : `"${request.edit}"`}.`,
        );
      }
      // Cutting speech to a length would end it in the middle of a word.
      if (info.task !== "gen") throw new ModelError(`${info.name} cannot fit a length. Choose a sound or music model.`);
      if (request.fit === "end" && info.category !== "music") {
        throw new ModelError(`Only music can be fitted to its ending, and ${info.name} isn't a music model.`);
      }
    }

    // A named separator is checked on submit, like the edit source above, so a
    // wrong id fails now rather than after a full render.
    if (request.separate?.model) {
      const sep = this.models.get(request.separate.model).describe();
      if (sep.task !== "sep") {
        throw new ModelError(`${sep.name} does not support stem separation.`);
      }
    }

    // Resolve the session up front rather than inside the runner: the id comes
    // back on the job's request, so a brand-new session shows up in the sidebar
    // the moment the job is queued instead of only once the first sound lands,
    // which can be minutes later.
    const req: GenerateRequest = {
      ...request,
      session_id: this.ensureSession({ ...request, title: request.prompt }),
    };

    const runner = async (handle: JobHandle): Promise<Record<string, unknown>> => {
      try {
        return await this.runGenerate(handle, req);
      } catch (exc) {
        // Cancelled or failed before writing anything: don't strand an empty
        // session in the sidebar. deleteIfEmpty only prunes a session with no
        // sounds, so a partly-successful batch stays.
        if (req.session_id) this.pruneSession(req.session_id, handle.id);
        throw exc;
      }
    };

    return this.jobs.submit("generate", { ...req }, runner);
  }

  private async runGenerate(
    handle: JobHandle,
    req: GenerateRequest,
  ): Promise<Record<string, unknown>> {
    const model = this.models.get(req.model);
    const info = model.describe();
    const origin = req.origin ?? null;

    // An edit of an existing sound: resolve the source before loading
    // anything, so a bad id fails in milliseconds rather than after a model
    // load. The schema already guarantees `edit` and `source_sound_id` come
    // together.
    let source: Sound | null = null;
    if (req.edit && req.source_sound_id) {
      if (!info.supports[req.edit]) {
        throw new ModelError(`${info.name} cannot ${req.edit} an existing sound.`);
      }
      source = this.db.getSound(req.source_sound_id);
      if (source === null) throw new ModelError(`Source sound '${req.source_sound_id}' not found.`);
      if (req.edit === "extend" && req.duration_s <= source.duration_s) {
        throw new ModelError(
          `Extending needs a duration longer than the source (${g(round3(source.duration_s))}s).`,
        );
      }
      // A target past the model's own ceiling is not refused: it is run as a
      // series of windowed passes instead. See `extendWindowed`.
      if (req.edit === "repaint" && (req.edit_options?.repaint_end_s ?? 0) > source.duration_s) {
        throw new ModelError(`Repaint window ends past the source (${g(round3(source.duration_s))}s).`);
      }
    }

    if (!model.loaded) {
      handle.phase("loading", `Loading ${info.name}`);
      await this.models.load(req.model, (f, m) => handle.progress(f * 0.3, m, "loading"));
    }
    this.models.touch();

    // The edit routes want the clip at the model's own rate — same
    // constraint as stem separation (see runSeparate), same fix: resample
    // into a temp file rather than push that onto every library sound.
    let editSpec: EditSpec | null = null;
    let editTmp: string | null = null;
    /** Set when the extend has to be windowed: the source's own samples. */
    let windowed: { audio: dsp.Audio; sampleRate: number } | null = null;
    if (source && req.edit) {
      const sourcePath = this.absolutePath(source.id);
      if (sourcePath === null) throw new ModelError(`Source sound '${source.id}' has no file on disk.`);
      let inputPath = sourcePath;
      const { audio: sourceAudio, sampleRate: sourceRate } = dsp.readWav(sourcePath);
      if (sourceRate !== info.sample_rate) {
        editTmp = await mkdtemp(join(tmpdir(), "soundbox-edit-resample-"));
        inputPath = join(editTmp, "resampled.wav");
        dsp.writeWav(
          inputPath,
          dsp.resampleAudio(sourceAudio, sourceRate, info.sample_rate),
          info.sample_rate,
        );
      }
      editSpec = {
        kind: req.edit,
        sourceAudioPath: inputPath,
        sourceDurationS: sourceAudio[0].length / sourceRate,
        options: req.edit_options ?? {},
      };
      // A target past what the model can render in one pass is run as a series
      // of windowed passes instead of refused — see `extendWindowed`. The
      // samples are kept rather than re-read there, since they are already
      // decoded here.
      if (req.edit === "extend" && req.duration_s > info.max_duration_s) {
        windowed = { audio: sourceAudio, sampleRate: sourceRate };
      }
    }

    const soundIds: string[] = [];
    const n = req.variations;
    // A loop spends some of the take on its crossfade, and a fit some on the
    // quiet before and after the sound.
    const renderS = req.loop
      ? loopRenderSeconds(req.duration_s, info.max_duration_s)
      : req.fit === "start"
        ? fitRenderSeconds(req.duration_s, info.max_duration_s)
        : req.fit === "end"
          ? endingRenderSeconds(req.duration_s, info.supports.extend ? Infinity : info.max_duration_s)
          : req.duration_s;
    /** More than one pass: render up to the maximum, then extend that. */
    const long = req.fit === "end" && renderS > info.max_duration_s;
    try {
      for (let i = 0; i < n; i++) {
        handle.checkCancelled();
        const base = 0.3 + (i / n) * 0.7;
        const span = 0.7 / n;
        const label = n > 1 ? `Variation ${i + 1}/${n}` : "Generating";
        handle.phase("generating", label);

        // Only reuse an explicit seed for the first variation — otherwise every
        // "variation" would be byte-identical.
        const pinned = i === 0 && req.seed !== null && req.seed !== undefined;
        let usedSeed = chooseSeed(i === 0 ? req.seed : null);

        const render = async (seed: number): Promise<{ audio: dsp.Audio; sampleRate: number }> => {
          try {
            // A target the model cannot reach in one render is assembled from
            // several windowed passes. Everything downstream — writing the file,
            // the peaks, the Sound row — is the same either way.
            if (windowed) return await this.extendWindowed(model, info, req, windowed, seed, handle);
            const take = await model.generate(req.prompt, Math.min(renderS, info.max_duration_s), {
                  negativePrompt: req.negative_prompt,
                  seed,
                  steps: req.steps,
                  cfg: req.cfg,
                  lyrics: info.supports.lyrics ? req.lyrics : null,
                  trackName: info.supports.lyrics ? req.track_name : null,
                  edit: editSpec,
                  // Each pass after this one has its own share of the bar.
                  progress: reporter(handle, base, long ? span * 0.3 : span, label),
                });
            if (!long) return take;
            // The ending written at the maximum is not the one wanted.
            const keepS = beforeEnding(take.audio, take.sampleRate, info.max_duration_s - EXTEND_MARGIN_S);
            const keep = Math.round(keepS * take.sampleRate);
            const first = { audio: take.audio.map((ch) => ch.slice(0, keep)), sampleRate: take.sampleRate };
            return await this.extendWindowed(model, info, { ...req, duration_s: renderS }, first, seed, handle, { from: base + span * 0.3, span: span * 0.6 });
          } catch (exc) {
            if (exc instanceof ModelError || exc instanceof CancelledJob) throw exc;
            // Deviation: the Python ran the exception through
            // `explain_runtime_error()`, which mapped torch OOM/CUDA failures to
            // advice. Those cases live inside the audio.cpp process now and the
            // adapter already turns its failures into ModelError with the child's
            // output attached, so anything reaching here is genuinely unexpected.
            throw new ModelError(exc instanceof Error ? exc.message : String(exc));
          }
        };

        // The automatic check (audio/qa.ts). A render the model botched (silent,
        // or clipped inside the model) is thrown away and made again once with a
        // new seed, unless the caller pinned the seed: then the same seed would
        // only make the same fault, and they asked for that exact render.
        let generated = await render(usedSeed);
        let retryReasons: string[] | null = null;
        // A fitted sound is judged on the part that is kept.
        const fitTake = () => {
          if (req.fit === "start") return fitStart(generated.audio, generated.sampleRate, req.duration_s);
          if (req.fit !== "end") return null;
          const audio = fitEnding(generated.audio, generated.sampleRate, req.duration_s, promptTempo(req.prompt));
          return { audio, sound: audio };
        };
        let fitted = fitTake();
        const faults = qa.modelFaults(fitted?.sound ?? generated.audio, generated.sampleRate);
        if (faults.length && !pinned) {
          handle.checkCancelled();
          log.info(`render ${i + 1} of ${req.model} failed its check (${faults.join("; ")}); retrying with a new seed`);
          handle.phase("generating", `${label}: trying again, the first take was ${faults[0]}`);
          retryReasons = faults;
          usedSeed = chooseSeed(null);
          generated = await render(usedSeed);
          fitted = fitTake();
        }

        handle.checkCancelled();
        handle.progress(base + span * 0.9, "Writing audio", "encoding");

        const soundId = randomUUID();
        const path = join(this.config.paths.sounds, `${soundId}.wav`);
        const settings = this.config.settings;
        // Trimmed before the loop is cut and not after: silence at the edges
        // has no business in the seam, and trimming a finished loop breaks it.
        const loop = req.loop
          ? makeLoop(
              settings.trim_silence ? dsp.trimSilence(generated.audio, generated.sampleRate) : generated.audio,
              generated.sampleRate,
              req.duration_s,
            )
          : null;
        // Judged on the sound alone, but a file that is mostly the silence after
        // it still says so.
        const padding =
          fitted && !qa.silenceWarnings(fitted.sound, generated.sampleRate).length
            ? qa.silenceWarnings(fitted.audio, generated.sampleRate)
            : [];
        const written = writeChecked(
          loop?.audio ?? fitted?.audio ?? generated.audio,
          generated.sampleRate,
          path,
          { trim: loop || fitted ? false : settings.trim_silence, normalizeLufs: settings.normalize_lufs },
          loop
            ? { retryReasons, raw: generated.audio, warnings: seamWarnings(loop.seam) }
            : fitted
              ? { retryReasons, raw: fitted.sound, warnings: padding }
              : { retryReasons },
        );
        const { durationS, peaks, channels, qa: report } = written;
        const sizeBytes = loop
          ? setWavLoop(path, { start: 0, end: dsp.frameCount(loop.audio) }, generated.sampleRate)
          : written.sizeBytes;

        const sound: Sound = {
          id: soundId,
          created_at: now(),
          model: req.model,
          prompt: req.prompt,
          negative_prompt: req.negative_prompt ?? null,
          lyrics: info.supports.lyrics ? req.lyrics ?? null : null,
          track_name: info.supports.lyrics ? req.track_name ?? null : null,
          edit: req.edit ?? null,
          edit_options: req.edit ? req.edit_options ?? null : null,
          duration_s: round3(durationS),
          seed: usedSeed,
          steps: info.supports.steps ? req.steps ?? null : null,
          cfg: info.supports.cfg ? req.cfg ?? null : null,
          sample_rate: generated.sampleRate,
          channels,
          file: `/files/${soundId}.wav`,
          peaks,
          favorite: false,
          tags: req.tags,
          name:
            (source && req.edit ? `${source.name} (${EDIT_KIND_LABEL[req.edit]})` : defaultName(req.prompt)) +
            (n > 1 ? ` ${i + 1}` : ""),
          size_bytes: sizeBytes,
          session_id: req.session_id ?? null,
          source: origin?.source ?? "api",
          client: originLabel(origin),
          parent_id: source?.id ?? null,
          qa: report,
          loop_points: loop
            ? { start_s: 0, end_s: dsp.frameCount(loop.audio) / generated.sampleRate }
            : null,
        };
        this.db.insertSound(sound, `${soundId}.wav`);
        soundIds.push(soundId);
        // After the sound is committed, never before: artwork is a follow-on
        // that must not delay or fail the generation it decorates.
        this.maybeQueueArtwork(sound);
      }
    } finally {
      if (editTmp) await rm(editTmp, { recursive: true, force: true }).catch(() => {});
    }

    this.models.touch();

    // Asked for stems rather than a mix: the render was the means, so the job
    // is not done until the split is. Reporting the mix first and separating
    // afterwards would hand back the one thing that was not wanted, and leave
    // the caller polling for the parts.
    if (req.separate && soundIds.length) {
      const sepModel = req.separate.model ?? (await this.pickSeparator());
      const stemIds: string[] = [];
      for (const id of soundIds) {
        const rendered = this.db.getSound(id);
        if (rendered === null) continue;
        const result = await this.runSeparate(
          handle,
          { model: sepModel, source_sound_id: id, stems: req.separate },
          rendered,
        );
        stemIds.push(...((result.sounds as string[]) ?? []));
      }
      this.models.touch();
      // `sounds` is what a caller lays out, so it is the stems. The mixes stay
      // in the library as their parents and are named rather than hidden.
      if (stemIds.length) return { sounds: stemIds, sources: soundIds };
    }

    return { sounds: soundIds };
  }

  /* -------------------------------------------------------------- sessions */

  listSessions(limit = 50): Session[] {
    return this.db.listSessions(limit);
  }

  getSession(sessionId: string): Session | null {
    return this.db.getSession(sessionId);
  }

  createSession(title?: string | null, projectId: string | null = null): Session {
    return this.db.createSession(randomUUID(), title || "New session", now(), projectId);
  }

  renameSession(sessionId: string, title: string): Session | null {
    return this.db.renameSession(sessionId, title);
  }

  setSessionProject(sessionId: string, projectId: string | null): Session | null {
    return this.db.setSessionProject(sessionId, projectId);
  }

  /** Delete a session and everything generated in it. */
  async deleteSession(sessionId: string): Promise<boolean> {
    // `sessionExists`, not `getSession`: purging the trash deletes sessions
    // that `getSession` no longer shows.
    if (!this.db.sessionExists(sessionId)) return false;
    for (const filename of this.db.deleteSession(sessionId)) {
      // Removing the row does not reclaim the disk, and the audio is the part
      // that actually takes space.
      await this.unlinkSoundFiles(filename);
    }
    return true;
  }

  /**
   * Resolve the session a generation belongs to, creating one if needed.
   *
   * Titling it from the first prompt is what makes the sidebar readable — a
   * list of "New session" entries is no more use than a list of uuids. A stale
   * id (the session was deleted mid-compose) starts a fresh one rather than
   * failing the generation the user just asked for.
   */
  /**
   * The session this request belongs in, creating one if it doesn't exist.
   *
   * Takes the title source rather than a whole GenerateRequest so a spoken
   * read threads into the sidebar exactly like a generated sound does — the
   * title comes from the script instead of a prompt, but nothing else about
   * "which conversation is this part of" differs by task.
   */
  ensureSession(req: {
    session_id?: string | null;
    project_id?: string | null;
    title: string;
  }): string {
    if (req.session_id && this.db.getSession(req.session_id) !== null) return req.session_id;
    return this.createSession(defaultName(req.title), req.project_id ?? null).id;
  }

  /* -------------------------------------------------------------- projects */

  listProjects(): Project[] {
    return this.db.listProjects();
  }

  createProject(name: string): Project {
    return this.db.createProject(randomUUID(), name, now());
  }

  /** Delete the project. Its sounds stay in the library, just unfiled —
   *  organisation, unlike a session, isn't history worth losing. */
  deleteProject(projectId: string): boolean {
    return this.db.deleteProject(projectId);
  }

  /* --------------------------------------------------------------- stories */

  listStories(limit = 50, withTimeline = false): Story[] {
    return this.db.listStories(limit, withTimeline);
  }

  getStory(storyId: string): Story | null {
    return this.db.getStory(storyId);
  }

  createStory(
    title?: string | null,
    projectId: string | null = null,
    builder: StoryBuilder = "script",
  ): Story {
    return this.db.createStory(
      randomUUID(),
      title || DEFAULT_STORY_TITLE,
      now(),
      projectId,
      builder,
    );
  }

  renameStory(storyId: string, title: string): Story | null {
    const story = this.db.renameStory(storyId, title);
    if (story) this.stories.changed(storyId);
    return story;
  }

  /** Set the story's default delivery. Empty puts every line that has no
   *  override of its own back on the model's defaults. */
  setStoryOptions(storyId: string, options: Record<string, string>): Story | null {
    const story = this.db.setStoryOptions(storyId, options);
    if (story !== null) this.stories.changed(storyId);
    return story;
  }

  setStoryProject(storyId: string, projectId: string | null): Story | null {
    const story = this.db.setStoryProject(storyId, projectId);
    if (story) this.stories.changed(storyId);
    return story;
  }

  /** Delete a story. `deleteSounds` decides whether its generated audio goes
   *  with it or stays in the library unfiled — see `Database.deleteStory`. */
  async deleteStory(storyId: string, deleteSounds = false): Promise<boolean> {
    if (this.db.getStory(storyId) === null) return false;
    const videoFiles = this.db.storyVideos.filenames(storyId);
    for (const filename of this.db.deleteStory(storyId, deleteSounds)) {
      await this.unlinkSoundFiles(filename);
    }
    await storyVideos(this).removeFiles(videoFiles);
    return true;
  }

  listSegments(storyId: string): StorySegment[] {
    return this.db.listSegments(storyId);
  }

  getSegment(segmentId: string): StorySegment | null {
    return this.db.getSegment(segmentId);
  }

  createSegment(storyId: string, values: SegmentCreate): StorySegment {
    // A clip needs a duration up front or it has no width and the
    // auto-placement after it has nothing to measure. An inserted sound gets
    // its own; a pause is *only* its duration, so the caller states it.
    let durationS: number | null = values.duration_s ?? null;
    if (values.sound_id) {
      const sound = this.db.getSound(values.sound_id);
      if (sound === null) throw new ModelError(`Sound '${values.sound_id}' not found.`);
      // A stated duration is a trimmed clip being put back; it can play less
      // of the sound than there is, never more, unless the sound is a loop.
      const available = Math.max(0, sound.duration_s - (values.trim_start_s ?? 0));
      durationS =
        values.duration_s == null
          ? available
          : sound.loop_points
            ? values.duration_s
            : Math.min(values.duration_s, available);
    }
    const segment = this.db.createSegment(randomUUID(), storyId, now(), {
      ...values,
      durationS,
    });
    this.stories.changed(storyId);
    return segment;
  }

  updateSegment(segmentId: string, patch: SegmentPatch): StorySegment | null {
    // A clip pointed at audio that is not there plays silence and says
    // nothing about why, so the id is checked here rather than discovered at
    // playback.
    if (patch.sound_id) {
      if (this.db.getSound(patch.sound_id) === null) {
        throw new ModelError(`Sound '${patch.sound_id}' not found.`);
      }
    }
    // A move re-reads the script to match, so undoing a drag (or an agent
    // moving a clip) keeps the two views in step without a second call.
    const segment = this.db.updateSegment(segmentId, patch, { followPlacement: true });
    if (segment) this.stories.changed(segment.story_id);
    return segment;
  }

  reorderSegments(storyId: string, orderedIds: string[]): boolean {
    const ok = this.db.reorderSegments(storyId, orderedIds);
    if (ok) this.stories.changed(storyId);
    return ok;
  }

  deleteSegment(segmentId: string): boolean {
    // Read the parent before the row goes, or there is nothing left to tell.
    const storyId = this.db.getSegment(segmentId)?.story_id ?? null;
    const ok = this.db.deleteSegment(segmentId);
    if (ok && storyId) this.stories.changed(storyId);
    return ok;
  }


  listTracks(storyId: string): StoryTrack[] {
    return this.db.listTracks(storyId);
  }

  /** Whether a story is a chapter of an audiobook. */
  isChapter(storyId: string): boolean {
    return this.db.audiobooks.chapterForStory(storyId) !== null;
  }

  updateTrack(storyId: string, trackIndex: number, patch: TrackPatch): StoryTrack | null {
    if (this.db.getStory(storyId) === null) return null;
    // A book's export and player lower its music by the bed's own settings.
    if (patch.duck && this.isChapter(storyId)) {
      throw new ModelError("An audiobook chapter's music is lowered with its own settings, in the book.");
    }
    // Every chain is normalised on the way in, whoever sent it, so what reads
    // back is always a chain the studio's rack can build.
    if (patch.devices !== undefined) patch = { ...patch, devices: normalizeChain(patch.devices) };
    const track = this.db.updateTrack(storyId, trackIndex, patch);
    this.stories.changed(storyId);
    return track;
  }

  /** Open a lane at `trackIndex`, sliding the lanes at and above it up, with
   *  the mix and devices given. How an undone lane removal comes back; its
   *  clips are recreated one by one after. Null when the story does not exist. */
  insertTrack(storyId: string, trackIndex: number, patch: TrackPatch): StoryTrack | null {
    if (this.db.getStory(storyId) === null) return null;
    if (patch.devices !== undefined) patch = { ...patch, devices: normalizeChain(patch.devices) };
    this.db.insertTrack(storyId, trackIndex);
    const track = this.db.updateTrack(storyId, trackIndex, patch);
    this.stories.changed(storyId);
    return track;
  }

  /** Remove a lane and the clips on it. Returns how many clips went, or null
   *  when the story does not exist. */
  deleteTrack(storyId: string, trackIndex: number): number | null {
    if (this.db.getStory(storyId) === null) return null;
    const removed = this.db.deleteTrack(storyId, trackIndex);
    this.stories.changed(storyId);
    return removed.length;
  }

  /**
   * Which tracks are audible, and how loud.
   *
   * Solo wins over mute, as it does on any desk: the moment one track is
   * soloed the question stops being "what have I silenced" and becomes "what
   * am I listening to". Returns null for a track that should not be heard, so
   * callers can skip rather than mix in silence.
   */
  private trackGains(storyId: string): Map<number, number | null> {
    const tracks = this.db.listTracks(storyId);
    const soloing = tracks.some((t) => t.soloed);
    const gains = new Map<number, number | null>();
    for (const t of tracks) {
      const audible = soloing ? t.soloed : !t.muted;
      gains.set(t.track_index, audible ? t.gain_db : null);
    }
    // A track with no row is at defaults: audible unless something else is
    // soloed, and at unity gain.
    gains.set(Number.NaN, soloing ? null : 0);
    return gains;
  }

  /**
   * Speak one segment and attach the result to it.
   *
   * The same per-line synthesis `runSpeak` does, for one line, kept in the
   * timeline's terms: the audio lands in the library as an ordinary Sound (so
   * it is playable, renameable and exportable like anything else) and the
   * segment simply points at it. Regenerating leaves the old take in the
   * library rather than destroying it — same non-destructive bargain as
   * `editSound`.
   */
  async generateSegment(
    segmentId: string,
    req: SegmentGenerate,
    handle?: JobHandle,
    parts?: SpokenPart[], // [audiobooks:voice]
  ): Promise<StorySegment | null> {
    const segment = this.db.getSegment(segmentId);
    if (segment === null) return null;
    const spoken = req.text ?? segment.text; // [audiobooks:voice]
    if (!spoken.trim()) throw new ModelError("This line has no text to speak.");

    const model = this.models.get(req.model);
    const info = model.describe();
    if (info.task !== "tts") {
      throw new ModelError(`${info.name} is not a text-to-speech model.`);
    }
    const { refPath, builtinId, requestOptions } = this.resolveVoice(
      segment.voice_id ?? null, info.family,
      this.deliveryFor(segment, info.family, req.request_options),
    );
    const plan = parts?.length ? null : this.speechPlan(spoken, info, segment.voice_id,
      { ...req.load_options, ...requestOptions }, req, segment);
    // Only tags this model cannot do: the line is there, with nothing heard.
    if (plan && !plan.pieces.length) plan.pieces.push({ pause_s: NOTHING_S });
    const silent = plan !== null && !hasWords(plan);
    if (!model.loaded && !silent) {
      handle?.phase("loading", `Loading ${info.name}`);
      await this.models.load(req.model, (f, m) => handle?.progress(f * 0.2, m, "loading"));
    }
    this.models.touch();
    const aligner = req.word_timings ? await this.requireAligner() : null;

    handle?.phase("generating", "Speaking");
    const listener = silent ? null : await this.qaListener();
    const budget = { seconds: SPEECH_CHECK_BUDGET_S };
    const { clip, retryReasons, faults, speech } = await speakChecked(
      () =>
        parts?.length // [audiobooks:voice] dialogue in the character's voice, the rest narrated
          ? this.speakParts(segment, parts, req, handle)
          : speakPlan(model, plan!, { // [audiobooks:voice]
              voiceRefPath: refPath,
              voiceId: builtinId,
              seed: req.seed ?? null,
              steps: req.steps ?? null,
              cfg: req.cfg ?? null,
              loadOptions: req.load_options,
              requestOptions,
              progress: handle ? reporter(handle, 0.2, 0.7, "Speaking") : undefined,
            }, () => handle?.checkCancelled()),
      silent || (req.seed !== null && req.seed !== undefined),
      (f) => handle?.phase("generating", `Speaking: trying again, the first take was ${f[0]}`),
      listener ? (c) => this.listenTo(c, this.scriptsFor(spoken, info, segment.voice_id, { ...req.load_options, ...requestOptions }, req, segment), listener, budget) : undefined,
    );

    let timed: SoundWords | null = null;
    if (aligner) {
      handle?.progress(0.9, "Timing the words", "generating");
      const context = this.spokenContext(info, segment.voice_id, { ...req.load_options, ...requestOptions }, req, segment);
      const words = await this.wordsOf(spoken, clip, spokenLanguage(stripTags(spoken), context), aligner, handle);
      timed = { words: (words ?? []).map((w) => ({ ...w, line: 1 })), untimed_lines: words ? [] : [1] };
    }

    handle?.checkCancelled();
    handle?.progress(0.93, "Writing audio", "encoding");
    const story = this.db.getStory(segment.story_id);
    const sound = this.writeSound(clip.audio, clip.sampleRate, {
      model: req.model,
      prompt: segment.text.slice(0, 2000),
      name: defaultName(segment.speaker ? `${segment.speaker}: ${segment.text}` : segment.text),
      seed: req.seed ?? null,
      steps: info.supports.steps ? req.steps ?? null : null,
      cfg: info.supports.cfg ? req.cfg ?? null : null,
      projectId: story?.project_id ?? null,
      voiceId: segment.voice_id ?? null,
      // Never trim: a line's leading silence is part of its timing, and the
      // timeline positions clips itself.
      trim: false,
      normalize: true,
      check: {
        retryReasons,
        // Silence and clipping are in the file's own check already, unless
        // it was read in parts; what the listener heard is news to it.
        failures: clip.faults ? faults : speech?.fault ? [speech.fault] : [],
        pausedS: clip.paused_s,
        warnings: speech?.warning ? [speech.warning] : [],
        speech: speechSummary(speech ? [speech] : [], listener?.id ?? null),
      },
    });

    if (timed) this.db.setWords(sound.id, timed);

    this.models.touch();
    const voiced = this.db.setSegmentSound(segmentId, sound.id, sound.duration_s);
    for (const cb of this.segmentVoiced) cb({ segment_id: segmentId, sound_id: sound.id, spoken_text: spoken, voice_id: segment.voice_id ?? null, model_id: req.model, request_options: requestOptions, seed: req.seed ?? null }); // [audiobooks:voice] record a take
    this.stories.changed(segment.story_id);

    // A line that has never been placed sits at 0:00, because until it has
    // audio there is no length to append it after — so every unvoiced line in
    // a fresh story stacks in the same spot. Now that this one has a duration,
    // lay it after whatever else is on its track. Only when it is still at
    // zero: a clip the user has already dragged somewhere keeps its place.
    if (voiced && voiced.start_s === 0) {
      const trackEnd = this.db
        .listSegments(segment.story_id)
        .filter((s) => s.id !== segmentId && s.track_index === voiced.track_index)
        .reduce((end, s) => Math.max(end, s.start_s + (s.duration_s ?? 0)), 0);
      if (trackEnd > 0) {
        return this.db.updateSegment(segmentId, { start_s: round3(trackEnd) });
      }
    }
    return voiced;
  }

  /**
   * What this line is actually read with.
   *
   * Three layers, narrowest last: the story's default delivery, then the
   * line's own override, then anything the caller sent for this take alone.
   * That order is the point of storing them at all — a script is written once
   * with one delivery and then argued with on two lines, and a re-read has to
   * reproduce those two lines rather than flattening everything back to the
   * model's defaults.
   *
   * `withRequirements` closes the trap on the way out: a family can list a knob
   * that does nothing until its companion is set (VibeVoice's `temperature`
   * needs `do_sample=true`), and a slider that silently does nothing is worse
   * than no slider at all.
   */
  private deliveryFor(
    segment: StorySegment,
    family: string,
    override?: Record<string, string>,
  ): Record<string, string> {
    const story = this.db.getStory(segment.story_id);
    return withRequirements(family, {
      ...(story?.request_options ?? {}),
      ...segment.request_options,
      ...(override ?? {}),
    });
  }

  /** Speaking a line goes through the job queue for the same reason every
   *  other generation does: it takes real time, and the UI already knows how
   *  to show a job's progress. */
  submitSegmentGenerate(segmentId: string, request: SegmentGenerate): Job {
    const segment = this.db.getSegment(segmentId);
    if (segment === null) {
      throw new ModelError("Line not found.");
    }
    const info = this.models.get(request.model).describe();
    this.resolveVoice(segment.voice_id ?? null, info.family);
    // Throws on a line that splits into too many parts.
    planSpeech(request.text ?? segment.text, info.family);
    return this.jobs.submit("segment", { ...request, segment_id: segmentId }, async (handle) => {
      const segment = await this.generateSegment(segmentId, request, handle);
      const left = leftOut(request.text ?? segment?.text ?? "", info.family);
      const untimed = (request.word_timings && segment?.sound_id && this.soundWords(segment.sound_id)?.untimed_lines) || [];
      return {
        sounds: segment?.sound_id ? [segment.sound_id] : [], segment_id: segmentId,
        ...(left.length ? { tags_left_out: left } : {}),
        ...(untimed.length ? { untimed_lines: untimed } : {}),
      };
    });
  }

  /**
   * Mix a story down to the library. With `mastering`, the mix is mastered
   * too and both are kept: the master first, with the mix as its `parent_id`
   * so the two can be compared. With `file`, the first of them is written out
   * in that format as well.
   */
  submitStoryExport(
    storyId: string,
    mastering: MasterSettings | null = null,
    file: "wav" | "mp3" | "ogg" | "opus" | null = null,
  ): Job {
    if (this.db.getStory(storyId) === null) {
      throw new ModelError("Story not found.");
    }
    const request = { story_id: storyId, ...(mastering ? { mastering } : {}), ...(file ? { file } : {}) };
    return this.jobs.submit("export", request, async (handle) => {
      /** The sound is in the library by now, so a file that can't be written
       *  is reported beside it rather than failing the job. */
      const written = async (sound: Sound) => {
        if (file === null) return {};
        handle.progress(0.95, "Writing the file", "encoding");
        const { exportSounds } = await import("./soundExport/index.js");
        try {
          return {
            file: await exportSounds(this, [sound.id], {
              format: file, sample_rate: 48_000, bit_depth: 24, channels: "source",
              // As mixed: 0 only stops the resampling from clipping it.
              peak_db: 0, naming: "{name}", name_case: "keep", name: "story",
              // Cancelled while it was written: the file goes too.
            }, () => handle.checkCancelled()),
          };
        } catch (exc) {
          if (handle.cancelled) throw exc;
          return { file_error: exc instanceof Error ? exc.message : String(exc) };
        }
      };
      const sound = this.exportStory(storyId, handle);
      if (sound === null) return { sounds: [], story_id: storyId };
      /** What this export made, newest first. */
      const made = [sound];
      try {
        if (mastering) made.unshift(await this.masterSound(sound, mastering, handle));
        return { sounds: made.map((s) => s.id), story_id: storyId, ...(await written(made[0]!)) };
      } catch (exc) {
        // All of it or none: a failed or cancelled export must not leave a
        // sound behind that nothing reports.
        for (const s of made) {
          await this.discardSound(s.id).catch((e) => log.info(`kept the export ${s.id}: ${String(e)}`));
        }
        throw exc;
      }
    });
  }

  /** Master a library sound into a new one. The original is not changed. */
  submitMaster(soundId: string, settings: MasterSettings): Job {
    const source = this.db.getSound(soundId);
    if (source === null) throw new ModelError(`Sound '${soundId}' not found.`);
    return this.jobs.submit("master", { sound_id: soundId, ...settings }, async (handle) => {
      const sound = await this.masterSound(source, settings, handle);
      return { sounds: [sound.id] };
    });
  }

  private async masterSound(source: Sound, settings: MasterSettings, handle: JobHandle): Promise<Sound> {
    handle.progress(0.6, "Mastering", "encoding");
    const sourcePath = this.absolutePath(source.id);
    if (sourcePath === null) throw new ModelError(`Sound '${source.id}' has no file on disk.`);
    const id = randomUUID();
    const path = join(this.config.paths.sounds, `${id}.wav`);
    // The source can be deleted for good while the worker runs: a master may
    // not point at it, and nothing may be left on disk.
    const current = () => {
      const found = this.db.getSound(source.id);
      if (found === null) throw new ModelError("The original was deleted while it was being mastered.");
      return found;
    };
    let result: Awaited<ReturnType<typeof runMusicMaster>>;
    let original: Sound;
    try {
      result = await runMusicMaster({ source: sourcePath, target: path, settings }, handle.signal);
      handle.checkCancelled();
      original = current();
    } catch (exc) {
      await rm(path, { force: true });
      if (!(exc instanceof CancelledJob)) current();
      throw exc;
    }
    const sound: Sound = {
      id,
      created_at: now(),
      model: original.model,
      prompt: original.prompt,
      negative_prompt: original.negative_prompt,
      lyrics: original.lyrics,
      duration_s: round3(result.durationS),
      seed: original.seed,
      steps: original.steps,
      cfg: original.cfg,
      sample_rate: result.sampleRate,
      channels: result.channels,
      file: `/files/${id}.wav`,
      peaks: result.peaks,
      favorite: false,
      tags: original.tags,
      name: `${original.name} (${settings.character} master)`,
      size_bytes: result.sizeBytes,
      session_id: original.session_id,
      project_id: original.project_id,
      source: original.source,
      client: original.client,
      parent_id: original.id,
      mastering: result.mastering,
    };
    this.db.insertSound(sound, `${id}.wav`);
    return sound;
  }

  /** Take noise, hum and echo out of a recording, into a new sound. */
  submitClean(soundId: string, settings: CleanSettings): Job {
    const source = this.db.getSound(soundId);
    if (source === null) throw new ModelError(`Sound '${soundId}' not found.`);
    const samples = source.duration_s * source.sample_rate * source.channels;
    if (source.duration_s > CLEAN_MAX_S || samples > CLEAN_MAX_SAMPLES) {
      const minutes = Math.floor(Math.min(CLEAN_MAX_S, CLEAN_MAX_SAMPLES / (source.sample_rate * source.channels)) / 60);
      throw new ModelError(`Clean-up takes recordings like this up to ${minutes} minutes long.`);
    }
    // Hum and echo are arithmetic in this server. Noise starts a program here,
    // and the first time fetches its model.
    if (settings.noise && !(this.capabilities.local_models && (this.capabilities.downloads || this.noiseRemover.status().installed))) {
      throw new ModelError("This server can't remove noise. Hum and echo still work.");
    }
    return this.jobs.submit("clean", { sound_id: soundId, ...settings }, (handle) => this.runClean(source, settings, handle));
  }

  private async runClean(source: Sound, settings: CleanSettings, handle: JobHandle): Promise<Record<string, unknown>> {
    const sourcePath = this.absolutePath(source.id);
    if (sourcePath === null) throw new ModelError(`Sound '${source.id}' has no file on disk.`);
    // Asked first, so a missing runtime is not found out after the echo pass.
    if (settings.noise) await this.noiseRemover.runtime();
    const id = randomUUID();
    const target = join(this.config.paths.sounds, `${id}.wav`);
    const tmp = await mkdtemp(join(tmpdir(), "mirli-clean-"));
    // The server closing does not wait for this job to tidy up.
    const sweep = () => {
      try {
        rmSync(tmp, { recursive: true, force: true });
      } catch {
        // Windows, while audio.cpp still has a file there open.
      }
    };
    process.once("exit", sweep);
    let kept = false;
    try {
      const message = settings.echo ? "Reducing echo" : settings.hum ? "Removing hum" : "Removing noise";
      handle.progress(0.05, message, "generating");
      const first = await runClean(
        { step: "before", source: sourcePath, hum: settings.hum, echo: settings.echo, target, parts: settings.noise ? join(tmp, "ch") : null },
        handle.signal,
        (f) => handle.progress(0.05 + 0.45 * f, message, "generating"),
      );
      if (!settings.noise && first.humHz === null && !(settings.echo && first.echoable)) {
        throw new ModelError(
          settings.hum && first.hummable ? "No hum found." : `The recording is too short to remove ${settings.hum ? "hum" : "echo"} from.`,
        );
      }
      let made = first.made;
      if (made === null) {
        const parts = await this.noiseRemover.run(first.parts, handle.signal, reporter(handle, 0.5, 0.35, "Removing noise"));
        handle.checkCancelled();
        ({ made } = await runClean(
          { step: "after", parts, frames: first.frames, sampleRate: first.sampleRate, target },
          handle.signal,
          (f) => handle.progress(0.85 + 0.1 * f, "Removing noise", "generating"),
        ));
      }
      handle.checkCancelled();

      // The recording can be deleted for good while this runs.
      const original = this.db.getSound(source.id);
      if (original === null) throw new ModelError("The recording was deleted while it was being cleaned.");
      const sound: Sound = {
        ...original,
        id,
        created_at: now(),
        name: `${original.name} (cleaned)`,
        file: `/files/${id}.wav`,
        peaks: made!.peaks,
        size_bytes: made!.sizeBytes,
        duration_s: round3(made!.durationS),
        sample_rate: first.sampleRate,
        channels: made!.channels,
        favorite: false,
        parent_id: original.id,
        split_id: null,
        edit: null,
        edit_options: null,
        loop_points: null,
        artwork: null,
        qa: null,
        mastering: null,
      };
      this.db.insertSound(sound, `${id}.wav`);
      kept = true;
      return { sounds: [id], hum_hz: first.humHz && Math.round(first.humHz * 10) / 10 };
    } finally {
      process.off("exit", sweep);
      if (!kept) await rm(target, { force: true }).catch(() => {});
      await rm(tmp, { recursive: true, force: true }).catch(() => {});
    }
  }

  /**
   * Cut a generated segment in two at `atS`, seconds into the clip as it plays
   * on the timeline — not into its source sound, which a trimmed clip only
   * plays part of.
   *
   * Both halves become real derived Sounds (`parent_id` pointing at the take
   * they came from) rather than start/end offsets into the original, because
   * every other thing that consumes a segment — playback, export, the library
   * — already knows how to handle a Sound and would otherwise each need to
   * learn about partial clips. Each half is cut from the part of the source
   * the clip actually plays, `trim_start_s` onward for `duration_s`, so both
   * are untrimmed clips of exactly what was heard either side of the cut. The
   * second half keeps the original's place in time by starting exactly where
   * the first half ends.
   */
  splitSegment(segmentId: string, atS: number): StorySegment[] | null {
    const segment = this.db.getSegment(segmentId);
    if (segment === null) return null;
    if (!segment.sound_id || !segment.sound) {
      throw new ModelError("This line has not been generated yet, so there is nothing to split.");
    }
    // What plays: `duration_s` of the source from `trim_start_s`, or the rest
    // of the source when no length is set — the same reading the export makes.
    const inPoint = segment.trim_start_s ?? 0;
    const available = segment.sound.duration_s - inPoint;
    const loop = segment.sound.loop_points;
    const repeats = Boolean(loop) && (segment.duration_s ?? 0) > available + 0.001;
    const duration = repeats ? segment.duration_s! : Math.min(segment.duration_s ?? available, available);
    if (atS <= 0 || atS >= duration) {
      throw new ModelError("Split point has to fall inside the clip.");
    }

    const filename = this.db.getFilename(segment.sound_id);
    if (filename === null) throw new ModelError("The audio for this line is missing.");
    const { audio, sampleRate } = dsp.readWav(join(this.config.paths.sounds, filename));

    const source = segment.sound;
    // A repeating clip is written out as it plays, then cut like any other.
    const played = repeats ? repeatLoop(audio, sampleRate, loop!, inPoint, duration) : audio;
    const from = repeats ? 0 : inPoint;
    const cut = from + atS;
    const halves = [
      { audio: dsp.trimRange(played, sampleRate, from, cut), suffix: "a" },
      { audio: dsp.trimRange(played, sampleRate, cut, from + duration), suffix: "b" },
    ].map(({ audio: half, suffix }) =>
      this.writeSound(half, sampleRate, {
        model: source.model,
        prompt: source.prompt,
        name: `${source.name} (${suffix})`,
        seed: source.seed ?? null,
        steps: source.steps ?? null,
        cfg: source.cfg ?? null,
        projectId: source.project_id ?? null,
        parentId: source.id,
        trim: false,
        // Nor normalised: loudness is measured per file, so each half would
        // get its own gain and the level would jump where they meet. A split
        // only moves where the take is cut, never how loud it is.
        normalize: false,
      }),
    );

    // The text goes with the first half rather than being guessed at: there is
    // no honest way to know which words fell either side of an arbitrary cut,
    // and silently truncating a line's script would be worse than leaving the
    // second half's text for the user to fill in.
    //
    // The clip's edges go with the edges they belong to: the head keeps the
    // fade in and the tail takes the fade out, and neither fades at the cut,
    // where the two halves meet and should play straight through. Gain and
    // mute are the clip's, so both halves keep them. The head's trim goes to
    // 0 because its new sound already starts at the old in-point.
    const [head, rest] = [halves[0]!, halves[1]!];
    this.db.updateSegment(segmentId, {
      sound_id: head.id,
      duration_s: head.duration_s,
      trim_start_s: 0,
      fade_out_s: 0,
      // A half is no longer the take its notes describe: re-rendering them
      // would put the whole phrase back into half the space. So the cut
      // leaves two audio clips, and the notes stay on whichever of the
      // take's other clip (its cover, or its dry render) was not cut.
      ...(segment.midi ? { midi: null } : {}),
    });
    const tail = this.db.createSegment(randomUUID(), segment.story_id, now(), {
      speaker: segment.speaker,
      voice_id: segment.voice_id,
      text: "",
      language: segment.language,
      track_index: segment.track_index,
      position: segment.position + 1,
      start_s: segment.start_s + head.duration_s,
      sound_id: rest.id,
      durationS: rest.duration_s,
      fade_out_s: segment.fade_out_s,
      gain_db: segment.gain_db,
      muted: segment.muted,
    });

    this.stories.changed(segment.story_id);
    return [this.db.getSegment(segmentId)!, this.db.getSegment(tail.id)!];
  }

  /**
   * Extend a clip past the model's own maximum length, by feeding it its own
   * tail in windowed passes.
   *
   * "Extend" is a repaint whose window starts past the end of the source, so
   * the target length is what runs into `max_duration_s` — a 60-second clip on
   * a 60-second model has nowhere to go, and every model here caps somewhere.
   * How the passes are sized, and why each renders past what it keeps, is in
   * ./audio/extendWindowed.ts.
   */
  private async extendWindowed(
    model: ReturnType<ModelManager["get"]>,
    info: ReturnType<ReturnType<ModelManager["get"]>["describe"]>,
    req: GenerateRequest,
    source: { audio: dsp.Audio; sampleRate: number },
    seed: number | null,
    handle: JobHandle,
    /** Its part of the progress bar. */
    bar: { from: number; span: number } = { from: 0.3, span: 0.6 },
  ): Promise<{ audio: dsp.Audio; sampleRate: number }> {
    const rate = info.sample_rate;
    // Everything below works at the model's rate; the caller resamples the
    // finished take back if the source was recorded at another.
    const sourceAtRate =
      source.sampleRate === rate
        ? source.audio
        : dsp.resampleAudio(source.audio, source.sampleRate, rate);

    const audio = await extendInPasses(
      sourceAtRate,
      rate,
      req.duration_s,
      info.max_duration_s,
      async ({ tail, wantS, pass, passes }) => {
        handle.checkCancelled();
        const label = `Extending — pass ${pass + 1} of ${passes}`;
        handle.phase("generating", label);
        handle.progress(bar.from + (pass / passes) * bar.span, label);

        // The tail, written where the CLI can read it. A fresh directory per
        // pass rather than one file rewritten, so a crashed pass cannot leave
        // a half-written clip for the next one to read.
        const tmp = await mkdtemp(join(tmpdir(), "soundbox-extend-"));
        try {
          const tailPath = join(tmp, "tail.wav");
          dsp.writeWav(tailPath, tail, rate);
          const result = await model.generate(req.prompt, wantS, {
            negativePrompt: req.negative_prompt,
            seed,
            steps: req.steps,
            cfg: req.cfg,
            lyrics: req.lyrics,
            trackName: req.track_name,
            edit: {
              kind: "extend",
              sourceAudioPath: tailPath,
              sourceDurationS: dsp.frameCount(tail) / rate,
              options: req.edit_options ?? {},
            },
          });
          return result.sampleRate === rate
            ? result.audio
            : dsp.resampleAudio(result.audio, result.sampleRate, rate);
        } finally {
          await rm(tmp, { recursive: true, force: true }).catch(() => {});
        }
      },
      req.edit_options?.extend_window_s,
      req.fit === "end" ? (result, latest) => beforeEnding(result, rate, latest) : undefined,
    );
    return { audio, sampleRate: rate };
  }

  /**
   * Flatten a story's timeline into one sound.
   *
   * Unlike `runSpeak`'s concatenation, this honours where clips actually sit:
   * each one is written at its own `start_s`, gaps stay silent, and clips that
   * overlap — the reason tracks exist — sum together. Muted clips are skipped
   * and per-clip gain is applied on the way in. Each track's device rack then
   * runs over that track's clips (see ./audio/rack.ts) before its fader, so
   * what you export is what the timeline was playing, effects included.
   */
  exportStory(storyId: string, handle?: JobHandle): Sound | null {
    // [audiobooks:export] mixdown factored into mixStory so audiobook export
    // can master the buffer before anything is written.
    const mix = this.mixStory(storyId, handle);
    if (mix === null) return null;
    const { story, segments, audio: mixed, sampleRate } = mix;
    return this.writeSound(mixed, sampleRate, {
      model: "story",
      prompt: segments.map((s) => (s.speaker ? `${s.speaker}: ${s.text}` : s.text)).join("\n").slice(0, 2000),
      name: story.title,
      seed: null,
      steps: null,
      cfg: null,
      projectId: story.project_id ?? null,
      trim: false,
      // One gain over the whole mixdown, so the clips keep their levels
      // relative to each other; only the file's overall loudness moves.
      normalize: true,
    });
  }

  /**
   * What `mixStory` will mix, as data: the audible clips of a story with
   * their files, placement, trims, fades and gains, and the chapter's bed
   * lanes. Reads the database only. Null when the story does not exist;
   * throws when no line has audio. [audiobooks:export]
   */
  planMix(
    storyId: string,
    options: { tracks?: (lane: number) => boolean; includeBeds?: boolean } = {},
  ) {
    const story = this.db.getStory(storyId);
    if (story === null) return null;
    // A track's mute/solo and its gain sit on top of each clip's own — the
    // clip says "leave this line out", the track says "I am not listening to
    // this part". Both have to be honoured or the export is not what was
    // playing.
    const gains = this.trackGains(storyId);
    const tracks = new Map(this.db.listTracks(storyId).map((t) => [t.track_index, t]));
    const trackGain = (lane: number): number | null =>
      gains.has(lane) ? gains.get(lane)! : gains.get(Number.NaN)!;
    const segments = this.db
      .listSegments(storyId)
      .filter(
        (s) =>
          !s.muted && s.sound_id && trackGain(s.track_index) !== null && (options.tracks?.(s.track_index) ?? true),
      );
    if (segments.length === 0) {
      throw new NothingToMixError("Nothing to export: no line in this story has audio yet.");
    }

    /**
     * How long each clip fades at each end.
     *
     * Two sources, taking whichever is longer. A clip's own `fade_in_s` and
     * `fade_out_s` are what someone asked for. On top of that, two clips that
     * overlap on the same lane get a crossfade across the overlap for free:
     * without one they sum, which is a lump in the level at best and a click
     * at both edges at worst, and *nobody* overlaps two clips wanting that.
     *
     * The timeline applies exactly this rule when it schedules playback, so
     * what you hear while arranging is what the mixdown writes.
     */
    const crossfades = new Map<string, { in: number; out: number }>();
    {
      const lanes = new Map<number, typeof segments>();
      for (const segment of segments) {
        const lane = lanes.get(segment.track_index) ?? [];
        lane.push(segment);
        lanes.set(segment.track_index, lane);
        crossfades.set(segment.id, {
          in: segment.fade_in_s ?? 0,
          out: segment.fade_out_s ?? 0,
        });
      }
      for (const lane of lanes.values()) {
        const order = [...lane].sort((a, b) => a.start_s - b.start_s);
        for (let i = 0; i < order.length - 1; i += 1) {
          const first = order[i];
          const next = order[i + 1];
          const firstEnd = first.start_s + (first.duration_s ?? 0);
          const overlap = firstEnd - next.start_s;
          if (overlap <= 0) continue;
          // Never longer than either clip: a short clip dropped on top of a
          // long one crossfades over its own length, not the overlap's.
          const span = Math.min(overlap, first.duration_s ?? overlap, next.duration_s ?? overlap);
          const a = crossfades.get(first.id)!;
          const b = crossfades.get(next.id)!;
          a.out = Math.max(a.out, span);
          b.in = Math.max(b.in, span);
        }
      }
    }

    // [audiobooks:export] The clips as data: the file each reads from, its
    // trim, fades (with the crossfades above) and gain. `renderMixLanes`
    // does the reading and DSP, here or on the audiobook export worker.
    const clips: PlannedClip[] = [];
    for (const segment of segments) {
      const filename = this.db.getFilename(segment.sound_id!);
      if (filename === null) continue; // sound deleted out from under the story
      const fades = crossfades.get(segment.id)!;
      clips.push({
        path: join(this.config.paths.sounds, filename),
        start_s: segment.start_s,
        lane: segment.track_index,
        trim_start_s: segment.trim_start_s ?? 0,
        length_s: segment.duration_s ?? null,
        fade_in_s: fades.in,
        fade_out_s: fades.out,
        gain_db: segment.gain_db,
        loop: segment.sound?.loop_points ?? null,
      });
    }
    // Each lane is a bus: its devices run over its clips' sum, then its
    // fader, the order the studio plays them in (see device-chain.ts).
    const laneIds = new Set(clips.map((c) => c.lane));
    const plan: MixPlan = {
      clips,
      beds: [...beds(this).bedTracks(storyId)], // [audiobooks:export]
      includeBeds: options.includeBeds ?? true,
      lanes: [...laneIds].map((lane) => [
        lane,
        {
          devices: (tracks.get(lane)?.devices ?? []).filter((d) => !d.bypassed),
          gain_db: trackGain(lane) ?? 0,
        },
      ]),
    };
    return { story, segments, plan };
  }

  /**
   * The mixdown behind `exportStory`, returned as a buffer rather than
   * written: every audible clip at its `start_s` with trims, fades,
   * crossfades and clip + track gain applied. Timeline second t is frame
   * t * sampleRate of the result. Null when the story does not exist; throws
   * when nothing in it has audio. [audiobooks:export]
   */
  mixStory(
    storyId: string,
    handle?: JobHandle,
    options: { tracks?: (lane: number) => boolean; includeBeds?: boolean } = {},
  ) {
    const planned = this.planMix(storyId, options);
    if (planned === null) return null;
    const { story, segments, plan } = planned;
    handle?.phase("encoding", "Reading clips");
    let rendered;
    try {
      rendered = renderMixLanes(plan, dsp.readWav);
    } catch (exc) {
      if (exc instanceof EmptyMixError) throw new NothingToMixError(exc.message);
      throw exc;
    }
    const { sampleRate } = rendered;
    handle?.progress(0.5, "Running the tracks' devices", "encoding");
    // Each track is laid into its own lane buffer (same rate, length and
    // channels, all starting at 0), run through its devices and fader, then
    // the lanes are summed and clipped. Lanes also let audiobook beds be
    // ducked under narration here.
    const bussed = runLaneBusses(rendered.lanes, plan.lanes, sampleRate);
    let lanes = bussed.lanes;
    lanes = beds(this).duckChapterLanes(story.id, lanes, sampleRate, options.includeBeds ?? true); // [audiobooks:soundscape]
    const bedLanes = new Set(plan.beds.map(([lane]) => lane));
    const faders = new Map(plan.lanes!.map(([lane, bus]) => [lane, bus.gain_db]));
    lanes = duckLanes(
      lanes, rendered.lanes, (lane) => faders.get(lane) ?? 0, this.db.listTracks(storyId),
      this.db.listSegments(storyId), sampleRate, (lane) => bedLanes.has(lane),
    );
    return { story, segments, audio: dsp.trimTail(sumLanes(lanes), bussed.dryFrames), sampleRate };
  }

  /**
   * Resolve a saved voice id into what the model layer actually takes: a
   * reference clip on disk, or a name from the family's own builtin list.
   *
   * Shared by `runSpeak` (which resolves every line up front, before
   * synthesising anything) and by single-segment generation, so a stale voice
   * id fails the same way in both.
   */
  /**
   * Speak a line as several parts, each in its own voice and model, and join
   * them into one clip. Audiobooks use it so a character reads only the words
   * inside quotes and the narrator reads the attribution around them. Each
   * part is trimmed, then the pause between parts follows the punctuation the
   * earlier part ends on. [audiobooks:voice]
   */
  private async speakParts(
    segment: StorySegment,
    parts: SpokenPart[],
    req: SegmentGenerate,
    handle?: JobHandle,
  ): Promise<Spoken> {
    const faults = new Set<string>();
    let paused = 0;
    const pieces: { audio: dsp.Audio; text: string; before_s: number; parts: SpokenPartTime[] }[] = [];
    let rate = 0;
    /** Silence from a part that was only a pause, put before the next one. */
    let owed = 0;
    for (const [i, part] of parts.entries()) {
      const m = this.models.get(part.model);
      const info = m.describe();
      if (info.task !== "tts") throw new ModelError(`${info.name} is not a text-to-speech model.`);
      if (!m.loaded) {
        handle?.phase("loading", `Loading ${info.name}`);
        await this.models.load(part.model);
        handle?.phase("generating", "Speaking");
      }
      this.models.touch();
      const v = this.resolveVoice(part.voice_id, info.family, this.deliveryFor(segment, info.family, req.request_options));
      const plan = this.speechPlan(part.text, info, part.voice_id, { ...req.load_options, ...v.requestOptions }, req, segment);
      const silent = pausedS(plan);
      paused += silent;
      if (!hasWords(plan)) {
        owed += silent;
        continue;
      }
      const clip = await speakPlan(m, plan, {
        voiceRefPath: v.refPath,
        voiceId: v.builtinId,
        seed: req.seed ?? null,
        steps: req.steps ?? null,
        cfg: req.cfg ?? null,
        loadOptions: req.load_options,
        requestOptions: v.requestOptions,
      }, () => handle?.checkCancelled());
      handle?.progress(0.2 + (0.7 * (i + 1)) / parts.length, "Speaking", "generating");
      for (const fault of clip.faults ?? qa.modelFaults(clip.audio, clip.sampleRate)) faults.add(fault);
      if (!rate) rate = clip.sampleRate;
      const audio = clip.sampleRate === rate ? clip.audio : dsp.resampleAudio(clip.audio, clip.sampleRate, rate);
      // A plan with pauses is trimmed inside: trimming it here would cut a
      // pause written at either end of it.
      const kept = plan.pieces.length > 1 ? audio : dsp.trimSilence(audio, rate);
      const said = plan.pieces.length > 1 ? clip.parts ?? [] : plan.pieces.flatMap((p) => ("text" in p ? [{ text: p.text, start_s: 0, end_s: dsp.frameCount(kept) / rate }] : []));
      pieces.push({ audio: kept, text: stripTags(part.text), before_s: owed, parts: said });
      owed = 0;
    }
    if (!pieces.length) {
      const { sample_rate, channels } = this.models.get(parts[0]!.model).describe();
      const seconds = owed || NOTHING_S;
      return {
        audio: Array.from({ length: channels }, () => new Float32Array(Math.round(seconds * sample_rate))),
        sampleRate: sample_rate, faults: [], paused_s: seconds,
      };
    }
    const joined: dsp.Audio[] = [];
    const said: SpokenPartTime[] = [];
    pieces.forEach((p, i) => {
      if (i > 0 || p.before_s) {
        const gap = Math.round(((i > 0 ? partGapS(pieces[i - 1]!.text) : 0) + p.before_s) * rate);
        joined.push(Array.from({ length: p.audio.length }, () => new Float32Array(gap)));
      }
      const at = joined.reduce((n, a) => n + dsp.frameCount(a), 0) / rate;
      said.push(...p.parts.map((s) => ({ ...s, start_s: at + s.start_s, end_s: at + s.end_s })));
      joined.push(p.audio);
    });
    return { audio: dsp.concatAudio(joined, rate), sampleRate: rate, faults: [...faults], paused_s: paused, parts: said };
  }

  /** `text` as the model should get it: the one step every read goes through. */
  private speechPlan(...[text, info, ...rest]: Parameters<MirliService["wording"]>): SpeechPlan {
    return planSpeech(this.wording(text, info, ...rest), info.family);
  }

  /**
   * What a transcript of a good read can say: the line as written, with the
   * dictionary's words, or with its numbers in words. A listener writes "$5"
   * as "five dollars", whoever turned it into words.
   */
  private scriptsFor(...[text, info, voiceId, options, how, segment]: Parameters<MirliService["wording"]>): string[] {
    const rules = this.rulesFor(how, segment);
    return [...new Set([
      text,
      applyDictionary(text, rules, info.family),
      this.wording(text, info, voiceId, options, { ...how, read_numbers: "on" }, segment),
    ])];
  }

  /** The line in the words the model is given, tags still in it. */
  private wording(
    text: string,
    info: ModelInfo,
    voiceId: string | null | undefined,
    options: Record<string, string>,
    how: { read_numbers?: ReadNumbers | null; use_dictionary?: boolean | null },
    segment?: StorySegment,
  ): string {
    return prepareSpeech(text, this.spokenContext(info, voiceId, options, how, segment));
  }

  /** What is known about a line besides its words. */
  private spokenContext(
    info: ModelInfo,
    voiceId: string | null | undefined,
    options: Record<string, string>,
    how: { read_numbers?: ReadNumbers | null; use_dictionary?: boolean | null },
    segment?: StorySegment,
  ): SpokenContext {
    const builtin = voiceId?.startsWith(BUILTIN_VOICE_PREFIX) ? voiceId.slice(BUILTIN_VOICE_PREFIX.length) : null;
    const saved = voiceId && !builtin ? this.db.getVoice(voiceId) : null;
    const about = saved?.attributes ?? info.voice_attributes?.[builtin ?? "default"];
    return {
      family: info.family,
      language: options.language ?? options.lang,
      textLanguage: this.textLanguage(segment),
      voiceLanguage: about?.language,
      voiceAccent: about?.accent,
      readNumbers: how.read_numbers ?? this.config.settings.read_numbers,
      rules: this.rulesFor(how, segment),
    };
  }

  /** The installed model that times words, or a refusal that says what to get. */
  async requireAligner(): Promise<GenerationModel> {
    for (const info of await this.listModels()) {
      if (info.task !== "align" || (info.status !== "installed" && info.status !== "loaded")) continue;
      const model = this.models.get(info.id);
      if (model.alignOnCpu) return model;
    }
    throw new ModelError("Word timings need the Qwen3 Forced Aligner model. Download it from the Models page.");
  }

  /** When each word of a spoken line is said, or null when it can't be told. */
  private async wordsOf(
    text: string,
    clip: Spoken,
    language: string | null,
    aligner: GenerationModel,
    handle?: JobHandle,
  ): Promise<WordTime[] | null> {
    // A line of pauses has no words to time.
    if (!clip.parts?.length) return [];
    const name = alignLanguage(language);
    if (!name) return null;
    // Nothing to show for it, but cancelling the job stops the aligner by it.
    const progress = handle && Object.assign(() => {}, { handle });
    let tmp: string | null = null;
    try {
      const dir = (tmp = await mkdtemp(join(tmpdir(), "soundbox-words-")));
      return await timeWords(text, clip.parts, async (part, said) => {
        handle?.checkCancelled();
        const path = join(dir, "part.wav");
        const from = Math.round(part.start_s * clip.sampleRate);
        const to = Math.round(part.end_s * clip.sampleRate);
        const mono = Float32Array.from({ length: to - from }, (_, i) =>
          clip.audio.reduce((t, ch) => t + (ch[from + i] ?? 0), 0) / clip.audio.length);
        dsp.writeWav(path, dsp.resampleAudio([mono], clip.sampleRate, 16000), 16000);
        return aligner.alignOnCpu!(path, said, name, progress);
      });
    } catch (exc) {
      if (exc instanceof CancelledJob) throw exc;
      log.warning(`could not time the words of a line: ${exc instanceof Error ? exc.message : String(exc)}`);
      return null;
    } finally {
      if (tmp) await rm(tmp, { recursive: true, force: true }).catch(() => {});
    }
  }

  /** When each word of a sound is said; null for one that was not timed. */
  soundWords(soundId: string): SoundWords | null {
    return this.db.getWords(soundId);
  }

  /** The dictionary for a read: in a book's chapter, the book's own rules come first. */
  private rulesFor(how: { use_dictionary?: boolean | null }, segment?: StorySegment): PronunciationRule[] | undefined {
    if (how.use_dictionary === false) return undefined;
    const store = voiceStores(this.db).pronunciations;
    const book = segment && store.bookOfStory(segment.story_id);
    return book ? store.rulesFor(book.id) : store.list(null);
  }

  /** What a line is marked as. Its book says so when the line has only the default. */
  private textLanguage(segment?: StorySegment): string | null {
    if (!segment) return null;
    if (segment.language && !/^en/i.test(segment.language)) return segment.language;
    return voiceStores(this.db).pronunciations.bookOfStory(segment.story_id)?.language ?? segment.language ?? null;
  }

  private resolveVoice(
    voiceId: string | null,
    family: string,
    options: Record<string, string> = {},
  ): {
    refPath: string | null;
    builtinId: string | null;
    requestOptions: Record<string, string>;
  } {
    const requestOptions = { ...options };
    if (!voiceId) return { refPath: null, builtinId: null, requestOptions };
    if (voiceId.startsWith(BUILTIN_VOICE_PREFIX)) {
      return { refPath: null, builtinId: voiceId.slice(BUILTIN_VOICE_PREFIX.length), requestOptions };
    }
    const voice = this.db.getVoice(voiceId);
    if (voice === null) throw new ModelError(`Voice '${voiceId}' not found.`);
    if (voice.kind === "builtin") {
      return { refPath: null, builtinId: voice.voice_id ?? null, requestOptions };
    }
    if (voice.kind === "trained") {
      throw new ModelError(
        `'${voice.name}' is a trained singing voice. It converts recordings and can't read a script.`,
      );
    }
    const refPath = this.voiceRefPath(voice.id);
    if (refPath === null) {
      throw new ModelError(`Voice '${voice.name}' has no reference clip on disk.`);
    }
    if (family === "fish_audio") {
      // listVoiceSamples and voiceSampleFilenames use the same ORDER BY.
      // Never skip an untranscribed clip: its speech is still in voice_ref.
      const samples = voice.samples ?? [];
      const missing = samples.flatMap((s, i) => s.reference_text?.trim() ? [] : [i + 1]);
      if (!samples.length || missing.length) {
        throw new ModelError(
          `Fish Audio: voice “${voice.name}” needs a Reference Transcript` +
          (missing.length ? ` for clip(s) ${missing.join(", ")}` : "") +
          ". Open Voice Lab → Edit voice and enter the exact words spoken in each reference clip.",
        );
      }
      requestOptions.reference_text = samples.map((s) => s.reference_text!.trim()).join(" ");
    } else {
      Object.assign(requestOptions, cloneTranscriptOptions(family, voice.samples ?? [], requestOptions));
    }
    return { refPath, builtinId: null, requestOptions };
  }

  /**
   * Write audio to the library as a new Sound row and file.
   *
   * The tail end of every generation path is the same — encode, measure,
   * insert — and the story paths (per-segment reads, split halves, the export
   * mixdown) each need it without also needing the job/session machinery
   * `runSpeak` wraps around it.
   */
  /**
   * Take audio that came from outside — a microphone take, a file the user
   * picked — and give it a place in the library.
   *
   * Recordings are library sounds like any other on purpose: the timeline
   * references clips by `sound_id` and the export reads them off disk, so a
   * take that lived only in the browser could be arranged and then vanish from
   * its own mixdown. The provenance fields say where it came from rather than
   * inventing a model that never ran.
   *
   * Never trimmed on the way in. A generated clip has silence at its edges
   * because the model padded it; a take has silence at its edges because the
   * person was breathing, and cutting that is an edit, not an import.
   */
  importSound(
    audio: dsp.Audio,
    sampleRate: number,
    options: { name: string; source: string; projectId?: string | null; normalize?: boolean },
  ): Sound {
    return this.writeSound(audio, sampleRate, {
      model: options.source,
      prompt: "",
      name: options.name,
      seed: null,
      steps: null,
      cfg: null,
      projectId: options.projectId ?? null,
      trim: false,
      normalize: options.normalize ?? true,
    });
  }

  private writeSound(
    audio: dsp.Audio,
    sampleRate: number,
    meta: {
      model: string;
      prompt: string;
      name: string;
      seed: number | null;
      steps: number | null;
      cfg: number | null;
      projectId: string | null;
      parentId?: string | null;
      /** The saved Voice that read this, for spoken sounds — see `Sound.voice_id`. */
      voiceId?: string | null;
      trim: boolean;
      /** Bring it to the `normalize_lufs` setting; false writes it at the level it came in at. */
      normalize: boolean;
      /** Run the automatic check and store its report: set for model renders,
       *  left off for imports, splits and mixes of audio already in the library. */
      check?: RenderFindings;
    },
  ): Sound {
    const soundId = randomUUID();
    const path = join(this.config.paths.sounds, `${soundId}.wav`);
    const options = {
      trim: meta.trim,
      normalizeLufs: meta.normalize ? this.config.settings.normalize_lufs : null,
    };
    const { sizeBytes, durationS, peaks, channels, qa: report } = meta.check
      ? writeChecked(audio, sampleRate, path, options, meta.check)
      : { ...dsp.processAndWrite(audio, sampleRate, path, options), qa: null };
    const sound: Sound = {
      id: soundId,
      created_at: now(),
      model: meta.model,
      prompt: meta.prompt,
      negative_prompt: null,
      duration_s: round3(durationS),
      seed: meta.seed,
      steps: meta.steps,
      cfg: meta.cfg,
      sample_rate: sampleRate,
      channels,
      file: `/files/${soundId}.wav`,
      peaks,
      favorite: false,
      tags: [],
      name: meta.name,
      size_bytes: sizeBytes,
      session_id: null,
      project_id: meta.projectId,
      source: "app",
      parent_id: meta.parentId ?? null,
      voice_id: meta.voiceId ?? null,
      qa: report,
    };
    this.db.insertSound(sound, `${soundId}.wav`);
    return sound;
  }

  /* --------------------------------------------------------------- library */

  listSounds(options: ListSoundsOptions = {}): SoundPage {
    const [items, total] = this.db.listSounds(options);
    return { items, total };
  }

  getSound(soundId: string): Sound | null {
    return this.db.getSound(soundId);
  }

  /** Mark where a sound repeats, or clear it with null, in the library and in
   *  its WAV file. Null when there is no such sound. */
  setLoopPoints(soundId: string, loop: LoopPoints | null): Sound | null {
    const sound = this.db.getSound(soundId);
    const path = this.absolutePath(soundId);
    if (sound === null || path === null) return null;
    let points: LoopPoints | null = null;
    let frames: { start: number; end: number } | null = null;
    if (loop) {
      const rate = sound.sample_rate;
      const start = Math.round(loop.start_s * rate);
      const end = Math.min(Math.round(loop.end_s * rate), wavFrames(path));
      // `duration_s` is rounded to the millisecond, so a selection that runs
      // to the end can point just past the last frame.
      if (loop.end_s > sound.duration_s + 0.001) {
        throw new ModelError(`The loop ends past the sound, which is ${g(sound.duration_s)}s long.`);
      }
      if (end - start < MIN_MARKED_LOOP_S * rate) {
        throw new ModelError(`A loop's end must be at least ${MIN_MARKED_LOOP_S}s after its start.`);
      }
      frames = { start, end };
      points = { start_s: start / rate, end_s: end / rate };
    }
    this.db.setLoopPoints(soundId, points, setWavLoop(path, frames, sound.sample_rate));
    return this.db.getSound(soundId);
  }

  updateSound(soundId: string, patch: UpdateSoundPatch): Sound | null {
    return this.db.updateSound(soundId, patch);
  }

  async deleteSound(soundId: string): Promise<boolean> {
    const filename = this.db.deleteSound(soundId);
    if (filename === null) return false;
    await this.unlinkSoundFiles(filename);
    return true;
  }

  /** A sound's audio, and the copies `/files/?format=` left in the cache. */
  private async unlinkSoundFiles(filename: string): Promise<void> {
    await unlinkQuiet(join(this.config.paths.sounds, filename));
    const stem = filename.replace(/\.[^.]*$/, "");
    for (const format of ["mp3", "ogg", "opus"]) {
      await unlinkQuiet(join(this.config.paths.cache, `${stem}.${format}`));
    }
  }

  /**
   * Delete a sound that was only made to be sent to a caller, and the session
   * the job opened for it when nothing else is in it. For routes that render
   * for another program and should leave the library as they found it.
   */
  async discardSound(soundId: string): Promise<boolean> {
    const sessionId = this.db.getSound(soundId)?.session_id ?? null;
    const deleted = await this.deleteSound(soundId);
    if (deleted && sessionId) this.pruneSession(sessionId);
    return deleted;
  }

  listTags(): TagCount[] {
    return this.db.listTags();
  }

  /**
   * Apply one non-destructive edit, writing a new derived sound rather than
   * touching the source — see `Sound.parent_id`.
   */
  editSound(soundId: string, req: SoundEditRequest): Sound | null {
    const source = this.db.getSound(soundId);
    if (source === null) return null;
    const filename = this.db.getFilename(soundId)!; // getSound just succeeded
    const { audio, sampleRate } = dsp.readWav(join(this.config.paths.sounds, filename));
    let a = audio;
    let report: qa.AudioQa | null = null;

    try {
      switch (req.op) {
        case "trim":
          if (req.start_s === null || req.start_s === undefined || req.end_s === null || req.end_s === undefined) {
            throw new ModelError("Trim needs both start_s and end_s.");
          }
          a = dsp.trimRange(a, sampleRate, req.start_s, req.end_s);
          break;
        case "normalize":
          a = dsp.normalizeLoudness(
            a,
            sampleRate,
            req.target_lufs !== null && req.target_lufs !== undefined ? req.target_lufs : -16.0,
          );
          break;
        case "reverse":
          a = dsp.reverse(a);
          break;
        case "gain":
          if (req.gain_db === null || req.gain_db === undefined) {
            throw new ModelError("Gain needs gain_db.");
          }
          a = dsp.applyGainDb(a, req.gain_db);
          break;
        case "highpass":
          if (req.cutoff_hz === null || req.cutoff_hz === undefined) {
            throw new ModelError("High-pass needs cutoff_hz.");
          }
          a = dsp.highpass(a, sampleRate, req.cutoff_hz);
          break;
        case "lowpass":
          if (req.cutoff_hz === null || req.cutoff_hz === undefined) {
            throw new ModelError("Low-pass needs cutoff_hz.");
          }
          a = dsp.lowpass(a, sampleRate, req.cutoff_hz);
          break;
        case "pitch":
          if (req.semitones === null || req.semitones === undefined) {
            throw new ModelError("Pitch shift needs semitones.");
          }
          a = dsp.pitchShift(a, sampleRate, req.semitones);
          break;
        case "stretch":
          if (req.rate === null || req.rate === undefined) {
            throw new ModelError("Time-stretch needs rate.");
          }
          a = dsp.timeStretch(a, req.rate);
          break;
        case "declip":
        case "declick":
        case "repair": {
          const done = repairAudio(a, sampleRate, req.op);
          if (!done.peaks && !done.clicks) {
            throw new ModelError(
              { declip: "No clipped peaks found.", declick: "No clicks found.", repair: "No clipped peaks or clicks found." }[req.op],
            );
          }
          a = done.audio;
          report = qa.recheck(a, sampleRate, source.qa);
          break;
        }
        default:
          // The schema already restricts this.
          throw new ModelError(`Unknown edit op '${String(req.op)}'`);
      }
    } catch (exc) {
      // A DSP-level RangeError/TypeError becomes a 400 with its own text, the
      // same as the Python's ValueError/RuntimeError funnel.
      if (exc instanceof ModelError) throw exc;
      throw new ModelError(exc instanceof Error ? exc.message : String(exc));
    }

    return this.saveDerived(source, a, sampleRate, {
      name: `${source.name} (${EDIT_LABELS[req.op]})`,
      // A repair is the same take in better shape, so it stays where the take
      // is filed and keeps its voice.
      ...(report ? { project_id: source.project_id, voice_id: source.voice_id, qa: report } : {}),
    });
  }

  /** Save audio made from a library sound as a new sound beside it. */
  saveDerived(
    source: Sound,
    audio: dsp.Audio,
    sampleRate: number,
    fields: Pick<Sound, "name"> & Partial<Pick<Sound, "project_id" | "voice_id" | "qa">>,
  ): Sound {
    const id = randomUUID();
    const path = join(this.config.paths.sounds, `${id}.wav`);
    return this.addDerived(source, id, { ...dsp.writeProcessed(dsp.clip(audio), sampleRate, path), sampleRate }, fields);
  }

  /** The same for audio already written as `<id>.wav` in the sounds folder. */
  addDerived(
    source: Sound,
    id: string,
    written: dsp.ProcessResult & { sampleRate: number },
    fields: Pick<Sound, "name"> & Partial<Pick<Sound, "project_id" | "voice_id" | "qa">>,
  ): Sound {
    return this.addWritten(id, written, {
      created_at: now(),
      model: source.model,
      prompt: source.prompt,
      negative_prompt: source.negative_prompt,
      seed: source.seed,
      steps: source.steps,
      cfg: source.cfg,
      favorite: false,
      tags: source.tags,
      session_id: source.session_id,
      source: source.source,
      client: source.client,
      parent_id: source.id,
      ...fields,
    });
  }

  /** `importSound` for audio already written as `<id>.wav` in the sounds folder. */
  addImported(id: string, written: dsp.ProcessResult & { sampleRate: number }, name: string): Sound {
    return this.addWritten(id, written, {
      created_at: now(),
      model: "import",
      prompt: "",
      name,
      seed: null,
      steps: null,
      cfg: null,
      favorite: false,
      tags: [],
      source: "app",
    });
  }

  private addWritten(
    id: string,
    written: dsp.ProcessResult & { sampleRate: number },
    fields: Omit<Sound, "id" | "file" | "duration_s" | "sample_rate" | "channels" | "peaks" | "size_bytes">,
  ): Sound {
    const sound: Sound = {
      ...fields,
      id,
      file: `/files/${id}.wav`,
      duration_s: round3(written.durationS),
      sample_rate: written.sampleRate,
      channels: written.channels,
      peaks: written.peaks,
      size_bytes: written.sizeBytes,
    };
    try {
      this.db.insertSound(sound, `${id}.wav`);
    } catch (exc) {
      // The source was deleted for good meanwhile. Nothing may point at the file.
      rmSync(join(this.config.paths.sounds, `${id}.wav`), { force: true });
      throw exc;
    }
    return sound;
  }

  /* -------------------------------------------------------------- repaint */

  /**
   * Regenerate one window of an existing sound, leaving the rest of it alone.
   *
   * This is `submitGenerate` with `edit: "repaint"` underneath — the same job,
   * the same route, the same derived-sound bookkeeping. It exists as its own
   * entry point because the caller that reaches for it is the waveform editor
   * with a range highlighted, and all that caller knows is the window. Which
   * model, how long the result is, and what was being sung all follow from the
   * source, so asking for them again would be asking the wrong questions:
   * a repaint that comes back a different length, or singing something else,
   * is a new take rather than a repaint.
   *
   * Async only because choosing a model needs the catalogue's install status.
   * Everything it can refuse — a window past the end of the clip, a model that
   * cannot repaint, a clip longer than the model can hold — it refuses here,
   * on the click, rather than minutes into a render.
   */
  async submitRepaint(request: RepaintRequest): Promise<Job> {
    const source = this.db.getSound(request.source_sound_id);
    if (source === null) {
      throw new ModelError(`Sound '${request.source_sound_id}' not found.`);
    }
    if (request.end_s > source.duration_s) {
      throw new ModelError(
        `Repaint window ends past the source (${g(round3(source.duration_s))}s).`,
      );
    }

    const model = await this.pickRepainter(request.model ?? null, source.model);
    const info = this.models.get(model).describe();
    // A repaint renders the whole clip and keeps the part outside the window,
    // so a source longer than the model can render in one pass would come back
    // truncated. Extend has a windowed path for that; repaint does not, and
    // silently returning a shorter track is the worst of the options.
    if (source.duration_s > info.max_duration_s) {
      throw new ModelError(
        `${info.name} can only repaint clips up to ${g(round3(info.max_duration_s))}s; ` +
          `this one is ${g(round3(source.duration_s))}s.`,
      );
    }

    return this.submitGenerate({
      model,
      // The source's own prompt is the default on purpose: with no new
      // description, "repaint this bar" means "the same music, another roll".
      prompt: request.prompt?.trim() || source.prompt,
      negative_prompt: source.negative_prompt ?? null,
      duration_s: round3(source.duration_s),
      seed: request.seed ?? null,
      steps: info.supports.steps ? source.steps ?? null : null,
      cfg: info.supports.cfg ? source.cfg ?? null : null,
      lyrics: request.lyrics ?? source.lyrics ?? null,
      track_name: source.track_name ?? null,
      source_sound_id: source.id,
      edit: "repaint",
      edit_options: {
        repaint_start_s: round3(request.start_s),
        repaint_end_s: round3(request.end_s),
        repaint_mode: request.mode ?? null,
        repaint_strength: request.strength ?? null,
      },
      variations: request.variations,
      tags: source.tags,
      session_id: request.session_id ?? source.session_id ?? null,
      project_id: request.project_id ?? null,
      origin: request.origin ?? null,
      separate: null,
    });
  }

  /**
   * A model that can repaint, preferring the one that made the clip.
   *
   * Staying on the source's own model matters more here than anywhere else:
   * the untouched part of the render has to sound like the part being
   * replaced, and two families do not agree about that.
   */
  private async pickRepainter(
    requested: string | null,
    sourceModel: string,
  ): Promise<string> {
    if (requested) {
      const info = this.models.get(requested).describe(); // throws on unknown id
      if (!info.supports.repaint) {
        throw new ModelError(`${info.name} cannot repaint an existing sound.`);
      }
      return requested;
    }
    const able = (await this.listModels()).filter((m) => m.supports.repaint);
    const own = able.find((m) => m.id === sourceModel);
    if (own) return own.id;
    const ready = able.filter((m) => m.status === "loaded" || m.status === "installed");
    if (!ready.length) {
      throw new ModelError(
        "No installed model can repaint. Download one that can — ACE-Step — from the Models tab.",
      );
    }
    return (ready.find((m) => m.status === "loaded") ?? ready[0]).id;
  }

  /* ------------------------------------------------------------- separate */

  /**
   * Split an existing library Sound into stems.
   *
   * Mirrors submitGenerate's job-submission shape — separation runs through
   * audio.cpp too and can take a while, so it's a queued job like generate,
   * not a synchronous call like editSound. Unlike generate, there's no prompt
   * or duration to validate; the only precondition is that the source sound
   * exists.
   */
  submitSeparate(request: SeparateRequest): Job {
    const model = this.models.get(request.model); // throws ModelError on unknown id
    const info = model.describe();
    if (info.task !== "sep") {
      throw new ModelError(`${info.name} does not support stem separation.`);
    }
    const source = this.db.getSound(request.source_sound_id);
    if (source === null) {
      throw new ModelError(`Sound '${request.source_sound_id}' not found.`);
    }

    const runner = async (handle: JobHandle): Promise<Record<string, unknown>> =>
      this.runSeparate(handle, request, source);

    return this.jobs.submit("separate", { ...request }, runner);
  }

  /** Split a WAV file into the stems asked for, without saving them. `rest` is
   *  what was left out of `write`, or summed into its last. */
  async separateFile(
    handle: JobHandle,
    modelId: string,
    sourcePath: string,
    wanted: StemSelection | null,
  ) {
    const model = this.models.get(modelId);

    if (!model.loaded) {
      handle.phase("loading", `Loading ${model.describe().name}`);
      await this.models.load(modelId, (f, m) => handle.progress(f * 0.3, m, "loading"));
    }
    this.models.touch();

    // htdemucs (and presumably its sibling loaders) reject anything that
    // isn't exactly their trained rate — confirmed live: a 48kHz ACE-Step
    // source against htdemucs's 44100 fails with "sample rate mismatch",
    // not a silent resample. Convert here rather than push that requirement
    // onto every source sound.
    const info = model.describe();
    let sepInputPath = sourcePath;
    let tmpDir: string | null = null;
    const { audio: sourceAudio, sampleRate: sourceRate } = dsp.readWav(sourcePath);
    if (sourceRate !== info.sample_rate) {
      tmpDir = await mkdtemp(join(tmpdir(), "soundbox-sep-resample-"));
      sepInputPath = join(tmpDir, "resampled.wav");
      dsp.writeWav(
        sepInputPath,
        dsp.resampleAudio(sourceAudio, sourceRate, info.sample_rate),
        info.sample_rate,
      );
    }

    handle.checkCancelled();
    handle.phase("generating", "Separating stems");
    let stems;
    try {
      stems = await model.separate(sepInputPath, {
        progress: reporter(handle, 0.3, 0.65, "Separating stems"),
      });
    } finally {
      if (tmpDir) await rm(tmpDir, { recursive: true, force: true }).catch(() => {});
    }

    handle.checkCancelled();

    // What comes back is always the full set — the separator has no idea only
    // the vocal was wanted — so choosing happens here, before anything is
    // written. A discarded stem never becomes a library sound at all.
    const { kept, rest, missing } = selectStems(stems, wanted);
    if (kept.length === 0) {
      throw new ModelError(
        `${model.describe().name} produced ${stems.map((s) => s.stemName).join(", ") || "no stems"}` +
          (missing.length ? `; nothing matched ${missing.join(", ")}.` : "."),
      );
    }
    const write = [...kept];
    if (wanted?.rest === "merge" && rest.length) {
      // Summed rather than re-rendered: these are the pieces of one mix, so
      // adding them back together *is* the original minus what was taken out,
      // sample for sample.
      const rate = rest[0].audio.sampleRate;
      write.push({
        stemName: REST_STEM_NAME,
        audio: {
          audio: dsp.mixTimeline(
            rest.map((s) => ({ audio: s.audio.audio, startS: 0 })),
            rate,
          ),
          sampleRate: rate,
        },
      });
    }
    return { write, rest };
  }

  /** Split `source` and file its stems under it. Used by `submitSeparate`, a
   *  batch and the studio. */
  async runSeparate(
    handle: JobHandle,
    req: SeparateRequest,
    source: Sound,
  ): Promise<Record<string, unknown>> {
    const sourcePath = this.absolutePath(source.id);
    if (sourcePath === null) throw new ModelError(`Source sound '${source.id}' has no file on disk.`);
    const wanted = req.stems ?? null;
    const { write, rest } = await this.separateFile(handle, req.model, sourcePath, wanted);

    handle.progress(0.95, "Writing stems", "encoding");

    // One id for the whole split, marked when stems were thrown away.
    const splitId = randomUUID() + (rest.length && wanted?.rest !== "merge" ? PARTIAL_SPLIT : "");
    const soundIds: string[] = [];
    let path = "";
    try {
      for (const { stemName, audio } of write) {
        const soundId = randomUUID();
        path = join(this.config.paths.sounds, `${soundId}.wav`);
        const { sizeBytes, durationS, peaks, channels } = dsp.processAndWrite(
          audio.audio,
          audio.sampleRate,
          path,
          // Stems are already normalized/trimmed as part of the source — don't
          // re-trim silence out of a stem that's legitimately silent for long
          // stretches (e.g. "vocals" on an instrumental section), and don't
          // level each one on its own: that lifts a quiet part to the loudness
          // of a loud one, and the stems no longer add up to the track.
          { trim: false, normalizeLufs: null },
        );

        const sound: Sound = {
          id: soundId,
          created_at: now(),
          model: req.model,
          prompt: source.prompt,
          negative_prompt: source.negative_prompt,
          duration_s: round3(durationS),
          seed: source.seed,
          steps: null,
          cfg: null,
          sample_rate: audio.sampleRate,
          channels,
          file: `/files/${soundId}.wav`,
          peaks,
          favorite: false,
          tags: source.tags,
          name: `${source.name} (${stemName})`,
          size_bytes: sizeBytes,
          session_id: source.session_id,
          source: source.source,
          client: source.client,
          parent_id: source.id,
          split_id: splitId,
        };
        this.db.insertSound(sound, `${soundId}.wav`);
        soundIds.push(soundId);
      }
    } catch (exc) {
      // All of the stems, or none: some of them look like a whole split.
      rmSync(path, { force: true });
      for (const id of soundIds) await this.deleteSound(id);
      throw exc;
    }

    this.models.touch();
    return { sounds: soundIds };
  }




  /**
   * Stems this sound has already been split into, oldest first.
   *
   * Children are matched by which model made them rather than by name: an
   * edit and a split half are also children with a "(something)" suffix, and
   * laying a trimmed copy out as though it were a stem would be wrong. Only a
   * separation model produces stems.
   */
  private async existingStems(soundId: string): Promise<{ id: string; stemName: string }[]> {
    const separators = new Set(
      (await this.listModels()).filter((m) => m.task === "sep").map((m) => m.id),
    );
    if (separators.size === 0) return [];
    const [children] = this.db.listSounds({ parent_id: soundId, limit: 64 });
    const parentModel = this.db.getSound(soundId)?.model;
    const stems = children.filter((c) => isStemOf(c, parentModel, separators));

    // One set, not every set ever made: the one the sound's page shows.
    return currentStems(stems)
      .sort((a, b) => a.name.localeCompare(b.name))
      // The stem's own name is the parenthesised suffix the separation gave
      // it ("Take 3 (vocals)"), which is what a selection is matched against.
      .map((c) => ({ id: c.id, stemName: /\(([^()]*)\)\s*$/.exec(c.name)?.[1] ?? c.name }));
  }

  /**
   * The files behind a sound's stems, in the order asked for. Throws when one
   * is not a stem of this sound, so a request cannot mix or pack anything else.
   */
  stemFiles(soundId: string, stemIds: readonly string[]): { id: string; name: string; path: string }[] {
    return stemIds.map((id) => {
      const stem = this.db.getSound(id);
      if (stem === null || stem.parent_id !== soundId) {
        throw new ModelError(`Sound '${id}' is not a stem of this sound.`);
      }
      const path = this.absolutePath(id);
      if (path === null || !existsSync(path)) throw new ModelError(`${stem.name} has no file on disk.`);
      return { id, name: stem.name, path };
    });
  }

  /** Render a balance of a sound's stems to a new sound made from it. Null
   *  when the source does not exist. See ./stem-mix.ts. */
  saveStemMix(soundId: string, levels: StemLevel[]): Sound | null {
    const source = this.db.getSound(soundId);
    if (source === null) return null;
    const files = new Map(this.stemFiles(soundId, levels.map((l) => l.sound_id)).map((f) => [f.id, f.path]));
    const audible = audibleLevels(levels);
    if (audible.length === 0) throw new ModelError("Every stem is muted.");
    const { audio, sampleRate } = mixStems(
      audible.map((l) => ({ path: files.get(l.sound_id)!, gain_db: l.gain_db })),
    );
    return this.writeSound(audio, sampleRate, {
      model: "mix",
      prompt: source.prompt,
      name: `${source.name} (mix)`,
      seed: null,
      steps: null,
      cfg: null,
      projectId: source.effective_project_id ?? null,
      parentId: source.id,
      trim: false,
      // The level is part of the balance someone set.
      normalize: false,
    });
  }

  /* ----------------------------------------------------------- transcribe */

  /**
   * The transcription model the quality check listens with: an installed one
   * that can run on the CPU beside whatever holds the GPU. Null when none is
   * installed, which turns the speech check off rather than failing anything.
   */
  private async qaListener(): Promise<{ id: string; model: GenerationModel } | null> {
    try {
      const ready = (await this.listModels()).filter(
        (m) => m.task === "asr" && (m.status === "loaded" || m.status === "installed"),
      );
      for (const info of ready) {
        const model = this.models.get(info.id);
        if (model.transcribeOnCpu) return { id: info.id, model };
      }
    } catch (exc) {
      log.info(`speech check unavailable: ${String(exc)}`);
    }
    return null;
  }

  /**
   * Transcribe one spoken take and judge it against its script. Null when
   * the take would overrun the job's budget or the transcription failed: an
   * unheard line is unjudged, never failed.
   *
   * `scripts` are the ways a right read can be written down: a name as typed
   * and as the dictionary respells it. The closest one counts.
   */
  private async listenTo(
    clip: { audio: dsp.Audio; sampleRate: number },
    scripts: string[],
    listener: { id: string; model: GenerationModel },
    budget: { seconds: number },
  ): Promise<qa.SpeechCheck | null> {
    const seconds = dsp.frameCount(clip.audio) / clip.sampleRate;
    if (seconds > budget.seconds || qa.werTokens(scripts[0]!).length < qa.WER_MIN_WORDS) return null;
    budget.seconds -= seconds;
    const tmp = await mkdtemp(join(tmpdir(), "soundbox-qa-listen-"));
    try {
      const path = join(tmp, "line.wav");
      const mono =
        clip.audio.length > 1
          ? [clip.audio[0]!.map((_, i) => clip.audio.reduce((t, ch) => t + ch[i]!, 0) / clip.audio.length)]
          : clip.audio;
      dsp.writeWav(path, dsp.resampleAudio(mono, clip.sampleRate, 16000), 16000);
      const heard = await listener.model.transcribeOnCpu!(path);
      if (heard === null) return null;
      return scripts.map((s) => qa.judgeSpeech(s, heard)).reduce((best, c) => (c.wer < best.wer ? c : best));
    } catch (exc) {
      log.info(`speech check skipped a line: ${exc instanceof Error ? exc.message : String(exc)}`);
      return null;
    } finally {
      await rm(tmp, { recursive: true, force: true }).catch(() => {});
    }
  }

  /** A ready speech-recognition model, preferring one already loaded. */
  async pickTranscriber(): Promise<string> {
    const ready = (await this.listModels()).filter(
      (m) => m.task === "asr" && (m.status === "loaded" || m.status === "installed"),
    );
    if (!ready.length) {
      throw new ModelError(
        "No transcription model is installed. Download one (e.g. Qwen3-ASR) from the Models tab.",
      );
    }
    return (ready.find((m) => m.status === "loaded") ?? ready[0]).id;
  }

  /**
   * Turn a voice clip into its words. Queued like any other GPU job, so it
   * waits its turn and loads through the manager, which keeps one model
   * resident at a time.
   *
   * The clip is converted to 16 kHz mono first — what speech recognisers are
   * trained on — so an uploaded 48 kHz stereo file transcribes the same.
   */
  submitTranscribe(clip: { audio: dsp.Audio; sampleRate: number }, modelId: string, language: string | null): Job {
    const model = this.models.get(modelId); // throws ModelError on unknown id
    const info = model.describe();
    if (info.task !== "asr" || !model.transcribe) {
      throw new ModelError(`${info.name} does not transcribe speech.`);
    }
    const runner = async (handle: JobHandle): Promise<Record<string, unknown>> => {
      if (!model.loaded) {
        handle.phase("loading", `Loading ${info.name}`);
        await this.models.load(modelId, (f, m) => handle.progress(f * 0.4, m, "loading"));
      }
      this.models.touch();
      handle.checkCancelled();
      const tmp = await mkdtemp(join(tmpdir(), "soundbox-asr-"));
      try {
        const path = join(tmp, "clip.wav");
        const mono =
          clip.audio.length > 1
            ? [clip.audio[0]!.map((_, i) => clip.audio.reduce((t, ch) => t + ch[i]!, 0) / clip.audio.length)]
            : clip.audio;
        dsp.writeWav(path, dsp.resampleAudio(mono, clip.sampleRate, 16000), 16000);
        handle.phase("generating", "Transcribing");
        const out = await model.transcribe!(path, {
          language,
          progress: reporter(handle, 0.4, 0.55, "Transcribing"),
        });
        return { text: out.text, language: out.language, model: modelId };
      } finally {
        await rm(tmp, { recursive: true, force: true }).catch(() => {});
      }
    };
    return this.jobs.submit("transcribe", { model: modelId, language }, runner);
  }

  /** The id of the separator asked for, or of one that is installed. */
  async separatorFor(modelId?: string | null): Promise<string> {
    if (!modelId) return this.pickSeparator();
    const info = this.models.get(modelId).describe(); // throws ModelError on unknown id
    if (info.task !== "sep") throw new ModelError(`${info.name} does not support stem separation.`);
    return modelId;
  }

  /** A ready stem-separation model, preferring one already loaded. Named
   *  rather than inlined so the "none installed" wording lives in one place —
   *  it is the message a user is most likely to see here. */
  private async pickSeparator(): Promise<string> {
    const ready = (await this.listModels()).filter(
      (m) => m.task === "sep" && (m.status === "loaded" || m.status === "installed"),
    );
    if (!ready.length) {
      throw new ModelError(
        "No stem-separation model is installed. Download one from the Models tab.",
      );
    }
    return (ready.find((m) => m.status === "loaded") ?? ready[0]).id;
  }

  /**
   * Open a library sound in the studio, splitting it into tracks if it can be.
   *
   * The interesting case is a mixed-down sound you want back in pieces: a
   * track whose vocal you need under new narration, a take you want to rebalance.
   * Separation already produces named stems as ordinary Sounds, so the studio
   * just needs them laid out — one per lane, all starting together, which is
   * what "back in pieces" means for something that was mixed.
   *
   * A job rather than a plain call because separation is slow, and the same
   * reason it is one endpoint rather than three round trips: a story half-built
   * because the client navigated away mid-separation is worse than no story.
   */
  submitStoryFromSound(
    soundId: string,
    options: {
      separate?: boolean;
      model?: string | null;
      stems?: StemSelection | null;
      /** Stems that already exist, laid out with this balance. */
      levels?: StemLevel[] | null;
    } = {},
  ): Job {
    const source = this.db.getSound(soundId);
    if (source === null) throw new ModelError(`Sound '${soundId}' not found.`);
    const levels = options.levels?.length ? options.levels : null;
    if (levels) this.stemFiles(soundId, levels.map((l) => l.sound_id));

    // A sound derived from another — a stem, a split half, an edit — has
    // already been taken apart as far as it goes. Asking a separator to split
    // a vocal stem out of a vocal stem produces four near-identical files and
    // no information, so this quietly opens it whole instead of refusing: the
    // user asked to work with it, and that part still makes sense.
    const separate = levels === null && (options.separate ?? false) && source.parent_id == null;

    // An explicitly named model is checked now, so a wrong id fails on the
    // click. Choosing one automatically needs the async catalogue, so it
    // happens first thing in the runner — still before any slow work.
    if (separate && options.model) {
      const info = this.models.get(options.model).describe();
      if (info.task !== "sep") {
        throw new ModelError(`${info.name} does not support stem separation.`);
      }
    }

    return this.jobs.submit(
      "separate",
      { source_sound_id: soundId, model: options.model ?? undefined, open_in_studio: true },
      async (handle) => {
        let ids = levels?.map((l) => l.sound_id) ?? [soundId];
        if (separate) {
          // Splitting the same sound twice would double its stems in the
          // library for no gain — separation is deterministic enough that the
          // second set is the first set again. Reuse what is there, but only
          // when it actually answers this request: a previous split that kept
          // the vocal alone has nothing to say about one that wants the drums.
          const selection = options.stems ?? null;
          const existing = await this.existingStems(soundId);
          if (existing.length && selectionSatisfied(existing.map((e) => e.stemName), selection)) {
            const { kept } = selectStems(existing, selection);
            const merged =
              selection?.rest === "merge"
                ? existing.filter((e) => stemKey(e.stemName) === REST_STEM_NAME)
                : [];
            ids = [...kept, ...merged].map((e) => e.id);
          } else {
            const sepModel = options.model ?? (await this.pickSeparator());
            const result = await this.runSeparate(
              handle,
              { model: sepModel, source_sound_id: soundId, stems: selection },
              source,
            );
            const stems = (result.sounds as string[]) ?? [];
            // A separator that produced nothing still leaves us a story worth
            // opening — the original, on one track.
            if (stems.length) ids = stems;
          }
        }

        // Stems on lanes are an arrangement, so this opens in the Music
        // Builder — there is no script to write, and the Script Builder would
        // greet a split-up track with an empty cast list.
        const story = this.createStory(source.name, null, "music");
        ids.forEach((id, lane) => {
          const sound = this.db.getSound(id);
          this.db.createSegment(randomUUID(), story.id, now(), {
            // The stem's own name is already "{source} ({stem})", so the
            // speaker column reads as the lane's label without further work.
            speaker: sound?.name ?? null,
            text: "",
            // One lane each, all starting at zero: they were simultaneous in
            // the mix and stacking them anywhere else would be a lie.
            track_index: lane,
            start_s: 0,
            sound_id: id,
            durationS: sound?.duration_s ?? null,
          });
        });
        levels?.forEach(({ gain_db, muted, soloed }, lane) => {
          this.updateTrack(story.id, lane, { gain_db, muted, soloed });
        });
        return { story_id: story.id, sounds: ids };
      },
    );
  }

  /* ------------------------------------------------------------------ voices */

  listVoices(): Voice[] {
    return this.db.listVoices();
  }

  getVoice(voiceId: string): Voice | null {
    return this.db.getVoice(voiceId);
  }

  /**
   * Save a voice.
   *
   * A clone voice needs reference audio, which arrives one of two ways: an
   * uploaded clip (`uploadedWav`, already decoded) or an existing library
   * sound (`source_sound_id`) — the latter is what turns a generated read into
   * a reusable voice. Either way the clip is copied into the sounds directory
   * under the voice's own id, so deleting the original sound can't strand the
   * voice that was cloned from it.
   */
  createVoice(req: VoiceCreate, uploadedWav?: { audio: dsp.Audio; sampleRate: number }): Voice {
    const id = randomUUID();
    const created = now();

    if (req.kind === "builtin") {
      if (!req.voice_id) {
        throw new ModelError("A builtin voice needs the model's voice_id.");
      }
      // Validate against the family's actual list rather than trusting the
      // client: a cloning-only family (empty voice_ids) has no --voice-id to
      // select at all, so a "builtin" pointed at one would sail past every
      // check here and only fail once audio.cpp is already spawned — see the
      // Chatterbox "supports VoiceCloning and VoiceConversion" case.
      if (req.model_id) {
        const info = this.models.get(req.model_id).describe();
        if (!info.voice_ids.includes(req.voice_id)) {
          throw new ModelError(
            info.voice_ids.length === 0
              ? `${info.name} has no built-in voices — it only works from a reference ` +
                `clip. Create a "clone" voice instead.`
              : `'${req.voice_id}' isn't one of ${info.name}'s built-in voices ` +
                `(${info.voice_ids.join(", ")}).`,
          );
        }
      }
      this.db.createVoice(
        {
          id,
          name: req.name,
          kind: "builtin",
          created_at: created,
          voice_id: req.voice_id,
          model_id: req.model_id ?? null,
          notes: req.notes ?? null,
          ...newVoiceLabels({ id, kind: "builtin", model_id: req.model_id ?? null, voice_id: req.voice_id }, req),
        },
        null,
      );
      return this.db.getVoice(id)!;
    }

    // A clone is tied to a model too. The clip itself is portable — any
    // family that takes a --voice-ref could read it — but a voice is the
    // thing the UI picks, and letting it name its own model is what lets
    // every surface offer voices instead of models. Validated before the clip
    // is written so a typo'd or non-tts id fails at save time rather than at
    // speak time, and leaves no orphaned file behind.
    if (req.model_id) {
      const info = this.models.get(req.model_id).describe();
      if (info.task !== "tts") {
        throw new ModelError(`${info.name} is not a text-to-speech model.`);
      }
      if (!info.supports.voice_reference) {
        throw new ModelError(`${info.name} cannot read from a reference clip.`);
      }
    }

    const clip = this.prepareReferenceClip(
      uploadedWav ?? this.sourceSoundAudio(req.source_sound_id),
      req.tidy ?? false,
    );

    // The first clip takes the voice's own id, so its file keeps the
    // `voice-<id>.wav` name every clone has always had, and a one-clip voice
    // is laid out exactly as it was before voices could hold several.
    const filename = `voice-${id}.wav`;
    // Written as-is (or as tidied) rather than through processAndWrite: a
    // reference clip is an input to the model, not a deliverable, and
    // loudness-normalising it would change the voice we're trying to capture.
    dsp.writeWav(join(this.config.paths.sounds, filename), clip.audio, clip.sampleRate);

    this.db.createVoice(
      {
        id,
        name: req.name,
        kind: "clone",
        created_at: created,
        reference_file: `/files/${filename}`,
        model_id: req.model_id ?? null,
        notes: req.notes ?? null,
        ...newVoiceLabels({ id, kind: "clone", model_id: req.model_id ?? null, voice_id: null }, req),
      },
      filename,
    );
    this.db.addVoiceSample({
      id,
      voice_id: id,
      filename,
      duration_s: dsp.frameCount(clip.audio) / clip.sampleRate,
      created_at: created,
      reference_text: req.reference_text,
    });
    return this.db.getVoice(id)!;
  }

  /** A library sound's audio, for a clip taken from the library rather than
   *  uploaded. */
  private sourceSoundAudio(soundId: string | null | undefined): {
    audio: dsp.Audio;
    sampleRate: number;
  } {
    if (!soundId) {
      throw new ModelError("A clone voice needs either an uploaded clip or a source_sound_id.");
    }
    const path = this.absolutePath(soundId);
    if (path === null) throw new ModelError(`Sound '${soundId}' not found.`);
    return dsp.readWav(path);
  }

  /** Refuse a clip that cannot make a voice, then tidy it if asked. */
  private prepareReferenceClip(
    clip: { audio: dsp.Audio; sampleRate: number },
    tidy: boolean,
  ): { audio: dsp.Audio; sampleRate: number } {
    reference.checkReference(clip.audio, clip.sampleRate);
    if (!tidy) return clip;
    const audio = reference.tidyReference(clip.audio, clip.sampleRate);
    // Trimming can only shorten it; recheck so a clip that was mostly silence
    // fails with the same message rather than saving a half-second voice.
    reference.checkReference(audio, clip.sampleRate);
    return { audio, sampleRate: clip.sampleRate };
  }

  /**
   * Add another clip to a clone voice.
   *
   * Several clips of the same speaker clone better than one — more phonemes,
   * more of their range — and it means a voice can be improved later without
   * being remade under a new id, which would orphan every script line cast to
   * it. The clips are joined into the one reference file the model reads.
   */
  addVoiceSample(
    voiceId: string,
    source: { audio: dsp.Audio; sampleRate: number } | { source_sound_id: string },
    tidy = false,
    referenceText?: string | null,
  ): Voice {
    const voice = this.db.getVoice(voiceId);
    if (voice === null) throw new ModelError(`Voice '${voiceId}' not found.`);
    if (voice.kind !== "clone") {
      throw new ModelError(
        `'${voice.name}' is a built-in voice — it has no clips, the model ships it.`,
      );
    }
    const existing = voice.samples ?? [];
    if (existing.length >= reference.MAX_SAMPLES) {
      throw new ModelError(
        `'${voice.name}' already has ${reference.MAX_SAMPLES} clips. Remove one before adding another.`,
      );
    }
    const clip = this.prepareReferenceClip(
      "source_sound_id" in source ? this.sourceSoundAudio(source.source_sound_id) : source,
      tidy,
    );
    const seconds = dsp.frameCount(clip.audio) / clip.sampleRate;
    const already = existing.reduce((n, s) => n + (s.duration_s ?? 0), 0);
    if (already + seconds > reference.MAX_COMBINED_S) {
      throw new ModelError(
        `With this clip '${voice.name}' would have ${Math.round(already + seconds)}s of reference ` +
          `audio. Keep it under ${reference.MAX_COMBINED_S}s — past that, models stop listening.`,
      );
    }

    const sampleId = randomUUID();
    const filename = `voice-${voiceId}-${sampleId.slice(0, 8)}.wav`;
    dsp.writeWav(join(this.config.paths.sounds, filename), clip.audio, clip.sampleRate);
    this.db.addVoiceSample({
      id: sampleId,
      voice_id: voiceId,
      filename,
      duration_s: seconds,
      // Preserve append order even when imports add several clips in one ms.
      created_at: new Date(Math.max(Date.now(),
        Date.parse(existing[existing.length - 1]!.created_at) + 1)).toISOString(),
      reference_text: referenceText,
    });
    this.rebuildVoiceReference(voiceId);
    return this.db.getVoice(voiceId)!;
  }

  /** Remove one clip. A clone keeps at least one — with none it is not a
   *  voice — so removing the last is refused rather than leaving a voice
   *  that fails at speak time. */
  async deleteVoiceSample(voiceId: string, sampleId: string): Promise<Voice | null> {
    const voice = this.db.getVoice(voiceId);
    if (voice === null) return null;
    const samples = voice.samples ?? [];
    if (!samples.some((s) => s.id === sampleId)) return null;
    if (voice.kind === "trained") {
      // Training clips are a working set, not a reference: any of them can
      // go, but not out from under a run that is reading them.
      if (voice.trained?.status === "training") {
        throw new ModelError(`'${voice.name}' is training. Cancel it before changing its clips.`);
      }
      const gone = this.db.deleteVoiceSample(voiceId, sampleId);
      if (gone) await rm(join(this.config.paths.sounds, gone), { force: true }).catch(() => {});
      return this.db.getVoice(voiceId);
    }
    if (samples.length <= 1) {
      throw new ModelError(
        `That is the only clip '${voice.name}' has. Add another first, or delete the voice.`,
      );
    }
    const filename = this.db.deleteVoiceSample(voiceId, sampleId);
    this.rebuildVoiceReference(voiceId);
    if (filename) {
      await rm(join(this.config.paths.sounds, filename), { force: true }).catch(() => {});
    }
    return this.db.getVoice(voiceId);
  }

  /**
   * Point a clone's `--voice-ref` at the right file after its clips changed:
   * the clip itself when there is one, otherwise a freshly joined file.
   *
   * The joined file gets a new name on every rebuild rather than being
   * overwritten. The app plays `reference_file` through a plain <audio>, and a
   * browser holding the old bytes under the same URL would keep playing a
   * reference the model no longer reads.
   */
  private rebuildVoiceReference(voiceId: string): void {
    const files = this.db.voiceSampleFilenames(voiceId);
    if (files.length === 0) return;
    const dir = this.config.paths.sounds;
    let target: string;
    if (files.length === 1) {
      target = files[0]!;
    } else {
      const joined = reference.combineReferences(files.map((f) => dsp.readWav(join(dir, f))));
      target = `voice-${voiceId}-joined-${randomUUID().slice(0, 8)}.wav`;
      dsp.writeWav(join(dir, target), joined.audio, joined.sampleRate);
    }
    const previous = this.db.setVoiceFilename(voiceId, target);
    // Only a joined file is ours to delete here — a sample's own file is
    // removed with its sample, and a previous single-clip reference is still
    // that clip.
    if (previous && previous !== target && !files.includes(previous)) {
      // Before returning, not in the background: a caller that looks in the
      // folder straight after (and the test that does) must not find it.
      try {
        rmSync(join(dir, previous), { force: true });
      } catch {
        // Held open by something else: leave it, as the async delete did.
      }
    }
  }

  /**
   * A voice as a portable file — see `voiceExportSchema`.
   *
   * The clips travel, the joined reference does not: import rebuilds it, so a
   * future change to how clips are joined applies to imported voices too.
   */
  exportVoice(voiceId: string): VoiceExport | null {
    const voice = this.db.getVoice(voiceId);
    if (voice === null) return null;
    if (voice.kind === "trained") {
      // Its model is 130 MB and its clips can be an hour: not a JSON file.
      throw new ModelError("Trained singing voices can't be exported to a file yet.");
    }
    const kind = voice.kind;
    const dir = this.config.paths.sounds;
    const samples = this.db.voiceSampleFilenames(voiceId).map((filename, i) => ({
      wav_base64: readFileSync(join(dir, filename)).toString("base64"),
      duration_s: voice.samples?.[i]?.duration_s ?? null,
      reference_text: voice.samples?.[i]?.reference_text ?? null,
    }));
    return {
      format: "soundbox-voice",
      version: 1,
      exported_at: now(),
      voice: {
        name: voice.name,
        kind,
        voice_id: voice.voice_id ?? null,
        model_id: voice.model_id ?? null,
        notes: voice.notes ?? null,
        tags: voice.tags ?? [],
        attributes: voice.attributes,
      },
      samples,
    };
  }

  /**
   * Recreate a voice from an exported file, under a new id.
   *
   * A name already in the library gets " (2)", " (3)"… rather than replacing
   * the existing voice: an import is a copy, and two voices called "Narrator"
   * would make every voice picker ambiguous. A model this library does not
   * know (an export from a newer Mirli, or a custom entry) is dropped
   * rather than failing the import — the clips still work with any model
   * that clones, and the voice can be pointed at one afterwards. A built-in
   * whose model is unknown has nothing left to speak with, so that one fails.
   */
  async importVoice(file: VoiceExport): Promise<Voice> {
    const names = new Set(this.db.listVoices().map((v) => v.name));
    let name = file.voice.name;
    for (let n = 2; names.has(name); n++) name = `${file.voice.name} (${n})`;

    const labels = {
      tags: file.voice.tags ?? undefined,
      attributes: file.voice.attributes ?? undefined,
    };
    let modelId = file.voice.model_id ?? null;
    if (modelId !== null) {
      try {
        this.models.get(modelId).describe();
      } catch {
        modelId = null;
      }
    }

    if (file.voice.kind === "builtin") {
      if (modelId === null) {
        throw new ModelError(
          `'${file.voice.name}' is a built-in voice of ${file.voice.model_id ?? "an unnamed model"}, ` +
            "which this Mirli doesn't have.",
        );
      }
      return this.createVoice({
        name,
        kind: "builtin",
        voice_id: file.voice.voice_id ?? null,
        model_id: modelId,
        notes: file.voice.notes ?? null,
        ...labels,
      });
    }

    if (file.samples.length === 0) {
      throw new ModelError("That file has no clips in it, so there is no voice to make.");
    }
    const clips = file.samples.map((sample, i) => {
      try {
        return dsp.decodeWav(Buffer.from(sample.wav_base64, "base64"));
      } catch {
        throw new ModelError(`Clip ${i + 1} in that file isn't a readable WAV.`);
      }
    });
    const voice = this.createVoice(
      { name, kind: "clone", model_id: modelId, notes: file.voice.notes ?? null, ...labels,
        reference_text: file.samples[0]?.reference_text },
      clips[0],
    );
    try {
      for (let i = 1; i < clips.length; i++) {
        this.addVoiceSample(voice.id, clips[i]!, false, file.samples[i]?.reference_text);
      }
    } catch (err) {
      // All or nothing: a half-imported voice would look complete and sound
      // like a fraction of the speaker.
      await this.deleteVoice(voice.id);
      throw err;
    }
    return this.db.getVoice(voice.id)!;
  }

  updateVoice(voiceId: string, patch: VoicePatch): Voice | null {
    const voice = this.db.getVoice(voiceId);
    if (voice === null) return null;
    if (patch.samples) {
      const ids = new Set(voice.samples?.map((s) => s.id));
      if (patch.samples.some((s) => !ids.has(s.id))) {
        throw new ModelError("A transcript can only be changed for this voice's own clips.");
      }
    }
    if (patch.model_id !== undefined && (patch.model_id ?? null) !== (voice.model_id ?? null)) {
      if (voice.kind !== "clone") throw new ModelError(`${voice.name} is one of its model's own voices and can't move to another.`);
      // Same check as saving a clone: a text-to-speech model that reads from
      // a reference clip.
      if (patch.model_id) {
        const info = this.models.get(patch.model_id).describe();
        if (info.task !== "tts") throw new ModelError(`${info.name} is not a text-to-speech model.`);
        if (!info.supports.voice_reference) throw new ModelError(`${info.name} cannot read from a reference clip.`);
      }
    }
    return this.db.updateVoice(voiceId, patch);
  }

  /** Deletes the voice and its reference clip. The clip lives under the
   *  voice's own id (see createVoice), so nothing else references it. */
  async deleteVoice(voiceId: string): Promise<boolean> {
    const existing = this.db.getVoice(voiceId);
    if (existing?.kind === "trained" && existing.trained?.status === "training") {
      throw new ModelError(`'${existing.name}' is training. Cancel it before deleting the voice.`);
    }
    if (existing?.kind === "trained") {
      await rm(this.trainedVoiceDir(existing.id), { recursive: true, force: true }).catch(() => {});
    }
    const files = new Set(this.db.voiceSampleFilenames(voiceId));
    const reference = this.db.voiceFilename(voiceId);
    if (reference) files.add(reference);
    if (!this.db.deleteVoice(voiceId)) return false;
    for (const filename of files) {
      await rm(join(this.config.paths.sounds, filename), { force: true }).catch(() => {});
    }
    return true;
  }

  /** Absolute path to a clone voice's reference clip, for `--voice-ref`. */
  private voiceRefPath(voiceId: string): string | null {
    const filename = this.db.voiceFilename(voiceId);
    return filename === null ? null : resolve(this.config.paths.sounds, filename);
  }

  /* ---------------------------------------------------------- voice design */

  /** Queue takes of a voice that exists only as a description. */
  async submitVoiceDesign(raw: VoiceDesignRequest): Promise<Job> {
    const req = voiceDesignRequestSchema.parse(raw);
    const modelId = req.model || (await this.pickDesigner());
    const model = this.models.get(modelId);
    const info = model.describe();
    const design = info.voice_design;
    if (!design) throw new ModelError(`${info.name} cannot make a voice from a description.`);
    // The line is heard to judge a voice, and becomes its transcript: words only.
    const text = stripTags(req.text || "") || design.sample_text;
    const asked = designRequest(design.option, req.description, text);

    const runner = async (handle: JobHandle): Promise<Record<string, unknown>> => {
      if (!model.loaded) {
        handle.phase("loading", `Loading ${info.name}`);
        await this.models.load(modelId, (f, m) => handle.progress(f * 0.2, m, "loading"));
      }
      const listener = await this.qaListener();
      const budget = { seconds: SPEECH_CHECK_BUDGET_S };
      const takes: VoiceDesignTake[] = [];
      let fault = "";
      try {
        for (let i = 0; i < req.count; i++) {
          handle.checkCancelled();
          this.models.touch();
          const label = `Take ${i + 1} of ${req.count}`;
          handle.phase("generating", label);
          const pinned = req.seed !== null && req.seed !== undefined;
          let seed = 0;
          const spoken = await speakChecked(
            () => {
              seed = pinned ? req.seed! + i : randomInt(2 ** 31 - 1);
              return model.speak(asked.text, {
                seed,
                requestOptions: asked.requestOptions,
                progress: reporter(handle, 0.2 + (i / req.count) * 0.75, 0.75 / req.count, label),
              });
            },
            pinned,
            (f) => log.info(`${label} of a designed voice failed its check (${f.join("; ")}); making it again`),
            listener ? (c) => this.listenTo(c, [text], listener, budget) : undefined,
          );
          // A take with a fault would make a voice with that fault, and one
          // that says other words would be saved with the wrong transcript.
          let clip;
          try {
            if (spoken.faults.length) throw new ModelError(spoken.faults[0]!);
            clip = this.prepareReferenceClip(spoken.clip, true);
            // VoxCPM2's takes of one line came out 25 dB apart, so they are
            // levelled like any render: the voice is judged, not the volume.
            clip.audio = dsp.processAudio(clip.audio, clip.sampleRate, { trim: false });
          } catch (exc) {
            fault = exc instanceof Error ? exc.message : String(exc);
            log.info(`${label} of a designed voice was dropped: ${fault}`);
            continue;
          }
          const id = randomUUID();
          const take: VoiceDesignTake = {
            id,
            file: `/api/voices/design/takes/${id}`,
            model: modelId,
            description: req.description,
            text,
            seed,
            duration_s: round3(dsp.frameCount(clip.audio) / clip.sampleRate),
          };
          this.designTakes.add(take, clip);
          takes.push(take);
        }
        handle.checkCancelled();
        this.designTakes.trim();
      } catch (exc) {
        for (const t of takes) this.designTakes.delete(t.id);
        throw exc;
      }
      if (!takes.length) throw new ModelError(`No usable take: ${fault}`);
      return { sounds: [], takes };
    };
    return this.jobs.submit("design", { ...req, model: modelId, text }, runner);
  }

  /** A ready model that designs voices, preferring the loaded one. */
  private async pickDesigner(): Promise<string> {
    const ready = (await this.readyTts()).filter((m) => m.voice_design);
    const pick = ready.find((m) => m.status === "loaded") ?? ready[0];
    if (!pick) {
      throw new ModelError(
        "No model that designs voices is installed. Download one, such as VoxCPM2, from the Models tab.",
      );
    }
    return pick.id;
  }

  /** Installed text-to-speech models that don't bill per read. */
  private async readyTts(): Promise<ModelInfo[]> {
    return (await this.listModels()).filter(
      (m) => m.task === "tts" && !m.metered && (m.status === "loaded" || m.status === "installed"),
    );
  }

  /** Save a take as a clone voice. Null when the take is gone. */
  async saveDesignedVoice(takeId: string, req: VoiceDesignSave): Promise<Voice | null> {
    const found = this.designTakes.get(takeId);
    if (found === null) return null;
    const designer = this.models.get(found.model).describe();
    let modelId = req.model_id ?? null;
    if (!modelId && designer.supports.voice_reference) modelId = designer.id;
    if (!modelId) {
      // Qwen3 TTS VoiceDesign cannot clone; its own guide hands the clip to
      // the Base model, so the same family comes first.
      const cloners = (await this.readyTts()).filter((m) => m.supports.voice_reference);
      modelId = (cloners.find((m) => m.family === designer.family) ?? cloners[0])?.id ?? null;
      if (!modelId) {
        throw new ModelError(
          `${designer.name} cannot read from a clip, so the voice needs a cloning model too. Download one from the Models tab.`,
        );
      }
    }
    // Picking a model waits, and the take may have gone meanwhile.
    const take = this.designTakes.get(takeId);
    if (take === null) return null;
    const voice = this.createVoice(
      { name: req.name, kind: "clone", model_id: modelId, notes: take.description, reference_text: take.text },
      dsp.readWav(take.path),
    );
    this.designTakes.delete(takeId);
    return voice;
  }

  /* ---------------------------------------------------------- trained voices */

  /** Swapped by the tests for a scripted fake; null runs real processes. */
  trainerSpawner: trainer.Spawner | null = null;
  /** Swapped by the tests: where the trainer is looked for. */
  trainerEnv: NodeJS.ProcessEnv = process.env;
  private installJobId: string | null = null;
  private readonly trainJobs = new Map<string, string>();

  private trainerRuntime(): trainer.TrainerRuntime {
    return trainer.resolveRuntime(this.config.paths.runtimes, this.trainerEnv);
  }

  /**
   * `<data dir>/voice-models/<id>`: a trained voice's model files.
   *
   * Callers pass the id read back from the database, never the one in the
   * request URL, and it must be one of the UUIDs the server itself mints:
   * nothing a client sends can name a folder outside `voice-models`.
   */
  private trainedVoiceDir(voiceId: string): string {
    if (!VOICE_ID.test(voiceId)) throw new ModelError(`'${voiceId}' is not a voice id.`);
    return resolveInside(this.config.paths.voiceModels, voiceId, "voice id");
  }

  private activeJob(jobId: string | null | undefined): string | null {
    if (!jobId) return null;
    const job = this.jobs.get(jobId);
    return job && (job.status === "queued" || job.status === "running") ? job.id : null;
  }

  trainerStatus(): TrainerStatus {
    const runtime = this.trainerRuntime();
    return {
      installed: trainer.isInstalled(runtime),
      source: runtime.source,
      python: runtime.python,
      applio_dir: runtime.applioDir,
      install_job_id: this.activeJob(this.installJobId),
      problem: trainer.platformProblem(),
    };
  }

  /** Set up the trainer's Python environment (about 7 GB). Runs as a job on
   *  the same queue as everything else, so it can be watched and cancelled. */
  submitInstallTrainer(): Job {
    const running = this.activeJob(this.installJobId);
    if (running) return this.jobs.get(running)!;
    const runtime = this.trainerRuntime();
    if (trainer.isInstalled(runtime)) throw new ModelError("The voice trainer is already installed.");
    const job = this.jobs.submit("install_trainer", { model: "rvc-trainer" }, async (handle) => {
      handle.phase("installing", "Setting up the voice trainer");
      try {
        await trainer.installTrainer(runtime, {
          spawn: this.trainerSpawner ?? undefined,
          isCancelled: () => handle.cancelled,
          progress: (f, message) => {
            if (!handle.cancelled) handle.progress(f * 0.99, message, "installing");
          },
        });
      } catch (err) {
        if (err instanceof trainer.TrainingCancelled) throw new CancelledJob();
        throw new ModelError(err instanceof Error ? err.message : String(err));
      }
      return { sounds: [], installed: true };
    });
    this.installJobId = job.id;
    return job;
  }

  listTrainedVoices(): Voice[] {
    return this.db.listVoices(["trained"]);
  }

  /** Start a trained singing voice. Consent is checked by the schema (it must
   *  be `true`); the clips come next, then training. */
  createTrainedVoice(req: TrainedVoiceCreate): Voice {
    const id = randomUUID();
    this.db.createVoice(
      {
        id,
        name: req.name,
        kind: "trained",
        created_at: now(),
        model_id: TRAINED_VOICE_MODEL,
        notes: req.notes ?? null,
        trained: emptyTrainedInfo(),
      },
      null,
    );
    return this.db.getVoice(id)!;
  }

  private trainedVoice(voiceId: string): Voice & { trained: TrainedVoiceInfo } {
    const voice = this.db.getVoice(voiceId);
    if (voice === null) throw new ModelError(`Voice '${voiceId}' not found.`);
    if (voice.kind !== "trained" || !voice.trained) {
      throw new ModelError(`'${voice.name}' is not a trained singing voice.`);
    }
    return voice as Voice & { trained: TrainedVoiceInfo };
  }

  /**
   * Add a training clip: a WAV from disk or the mic, or a library sound.
   *
   * Kept exactly as given (no tidy, no loudness change), like a clone's
   * reference: the trainer slices on silence and normalises on its own.
   */
  addTrainingClip(
    voiceId: string,
    source: { audio: dsp.Audio; sampleRate: number } | { source_sound_id: string },
  ): Voice {
    const voice = this.trainedVoice(voiceId);
    if (voice.trained.status === "training") {
      throw new ModelError(`'${voice.name}' is training. Cancel it before adding clips.`);
    }
    const clip = "source_sound_id" in source ? this.sourceSoundAudio(source.source_sound_id) : source;
    const seconds = dsp.frameCount(clip.audio) / clip.sampleRate;
    if (seconds < MIN_TRAINING_CLIP_S) {
      throw new ModelError(
        `That clip is ${seconds.toFixed(1)}s. Training clips need at least ${MIN_TRAINING_CLIP_S}s of singing.`,
      );
    }
    const existing = voice.samples ?? [];
    const already = existing.reduce((n, s) => n + (s.duration_s ?? 0), 0);
    if (already + seconds > MAX_TRAINING_S) {
      throw new ModelError(
        `With this clip '${voice.name}' would have ${Math.round((already + seconds) / 60)} minutes of audio. ` +
          `Keep it under ${MAX_TRAINING_S / 60}: past about 30 minutes training only gets slower.`,
      );
    }
    const sampleId = randomUUID();
    const filename = `train-${voiceId}-${sampleId.slice(0, 8)}.wav`;
    dsp.writeWav(join(this.config.paths.sounds, filename), clip.audio, clip.sampleRate);
    const last = existing[existing.length - 1];
    this.db.addVoiceSample({
      id: sampleId,
      voice_id: voiceId,
      filename,
      duration_s: seconds,
      created_at: new Date(Math.max(Date.now(), last ? Date.parse(last.created_at) + 1 : 0)).toISOString(),
    });
    return this.db.getVoice(voiceId)!;
  }

  /** The training job for this voice, if one is queued or running. */
  trainingJobFor(voiceId: string): string | null {
    return this.activeJob(this.trainJobs.get(voiceId));
  }

  /**
   * Train (or retrain) a voice from its clips.
   *
   * The model being replaced keeps working until the new one is saved: a
   * retrain that fails or is cancelled leaves the voice as it was.
   */
  submitTrainVoice(voiceId: string, raw: TrainVoiceRequest = {}): Job {
    const req = trainVoiceRequestSchema.parse(raw);
    const voice = this.trainedVoice(voiceId);
    const running = this.trainingJobFor(voiceId);
    if (running) return this.jobs.get(running)!;
    const runtime = this.trainerRuntime();
    if (!trainer.isInstalled(runtime)) {
      throw new ModelError("The voice trainer is not installed yet. Install it first (about 7 GB).");
    }
    const clips = voice.samples ?? [];
    const total = clips.reduce((n, s) => n + (s.duration_s ?? 0), 0);
    if (total < MIN_TRAINING_S) {
      throw new ModelError(
        `'${voice.name}' has ${Math.round(total)}s of clips. Training needs at least ` +
          `${MIN_TRAINING_S / 60} minute, and about 10 minutes sounds much better.`,
      );
    }
    const before = voice.trained;
    this.db.setTrainedInfo(voiceId, { ...before, status: "training", last_error: null });
    const id = voice.id; // the database's copy, not the request's
    let started = false;
    const job = this.jobs.submit(
      "train_voice",
      { model: "rvc-trainer", voice_id: id, epochs: req.epochs, batch_size: req.batch_size },
      (handle) => {
        started = true;
        return this.runTrainVoice(handle, id, req.epochs, req.batch_size, total, before, runtime);
      },
    );
    this.trainJobs.set(voiceId, job.id);
    // A job cancelled while still queued never reaches runTrainVoice, so its
    // own cleanup never runs. Put the voice back here, or it stays "training"
    // (and can't be edited or deleted) until the server restarts.
    const updates = this.jobs.subscribe(job.id);
    void (async () => {
      try {
        for await (const snap of updates) {
          if (snap.status === "cancelled" && !started) {
            this.db.setTrainedInfo(id, { ...before, status: before.trained_at ? "ready" : "draft", last_error: null });
          }
          if (["done", "error", "cancelled"].includes(snap.status)) break;
        }
      } finally {
        this.jobs.unsubscribe(job.id, updates);
      }
    })();
    return job;
  }

  private async runTrainVoice(
    handle: JobHandle,
    voiceId: string,
    epochs: number,
    batchSize: number,
    datasetSeconds: number,
    before: TrainedVoiceInfo,
    runtime: trainer.TrainerRuntime,
  ): Promise<Record<string, unknown>> {
    const started = Date.now();
    const dir = this.trainedVoiceDir(voiceId);
    const staging = join(dir, "staging");
    const dataset = await mkdtemp(join(tmpdir(), "mirli-train-"));
    const fail = (message: string) => {
      // Back to what it was before this run, with the reason attached.
      this.db.setTrainedInfo(voiceId, {
        ...before,
        status: before.trained_at ? "ready" : "draft",
        last_error: message,
      });
    };
    try {
      handle.phase("loading", "Freeing the GPU");
      // Training wants the whole card; a resident generation model would
      // halve what it has and can push it out of memory.
      await this.unloadResidentLocal();
      const files = this.db.voiceSampleFilenames(voiceId);
      for (const [i, name] of files.entries()) {
        await copyFile(
          join(this.config.paths.sounds, name),
          join(dataset, `clip-${String(i).padStart(3, "0")}.wav`),
        );
      }
      await rm(staging, { recursive: true, force: true });
      const result = await trainer.trainVoice({
        runtime,
        datasetDir: dataset,
        outDir: staging,
        workName: `mirli-${voiceId.slice(0, 8)}`,
        epochs,
        batchSize,
        spawn: this.trainerSpawner ?? undefined,
        isCancelled: () => handle.cancelled,
        progress: (phase, f, message) => {
          // Never throw from here: it runs inside a stream's data handler.
          if (handle.cancelled) return;
          handle.progress(f * 0.99, message, phase === "train" ? "generating" : "loading");
        },
      });
      // Swap the new model in only now, so a failed retrain kept the old one.
      await rm(join(dir, "model.pth"), { force: true });
      await rm(join(dir, "model.index"), { force: true });
      await rename(result.modelPath, join(dir, "model.pth"));
      if (result.indexPath) await rename(result.indexPath, join(dir, "model.index"));
      await rm(staging, { recursive: true, force: true });
      const info: TrainedVoiceInfo = {
        status: "ready",
        f0_median_hz: result.f0MedianHz === null ? null : Math.round(result.f0MedianHz * 10) / 10,
        sample_rate: trainer.TRAIN_SAMPLE_RATE,
        epochs,
        has_index: result.indexPath !== null,
        dataset_s: Math.round(datasetSeconds * 10) / 10,
        train_s: Math.round((Date.now() - started) / 1000),
        trained_at: now(),
        last_error: null,
      };
      this.db.setTrainedInfo(voiceId, info);
      return { sounds: [], voices: [voiceId] };
    } catch (err) {
      await rm(staging, { recursive: true, force: true }).catch(() => {});
      if (err instanceof trainer.TrainingCancelled || err instanceof CancelledJob) {
        fail("Training was cancelled.");
        throw new CancelledJob();
      }
      const message = err instanceof Error ? err.message : String(err);
      fail(message.split("\n")[0] ?? message);
      throw new ModelError(message);
    } finally {
      await rm(dataset, { recursive: true, force: true }).catch(() => {});
    }
  }

  /**
   * Make a trained voice from an RVC model that already exists: a `.pth`
   * (with its `.index`, if there is one) trained elsewhere, in Applio or by
   * hand. The files are copied in, the voice is ready at once, and nothing
   * is trained. A portrait and a demo song can come along for the voice's
   * card. Paths are on this machine; the route checks them.
   */
  async importTrainedModel(
    voiceId: string,
    files: {
      model: string;
      index?: string | null;
      portrait?: string | null;
      demo?: string | null;
      f0_median_hz?: number | null;
      epochs?: number | null;
      dataset_s?: number | null;
      sample_rate?: number | null;
    },
  ): Promise<Voice> {
    const voice = this.trainedVoice(voiceId);
    if (voice.trained.status === "training") throw new ModelError(`'${voice.name}' is training. Wait for it, then import.`);
    const dir = this.trainedVoiceDir(voice.id);
    // The route checks these too; the service does not trust its caller.
    const model = importSourceFile(files.model, IMPORT_MODEL);
    const index = files.index ? importSourceFile(files.index, IMPORT_INDEX) : null;
    const portrait = files.portrait ? importSourceFile(files.portrait, IMPORT_PORTRAIT) : null;
    const demo = files.demo ? importSourceFile(files.demo, IMPORT_DEMO) : null;
    mkdirSync(dir, { recursive: true });
    await copyFile(model, join(dir, "model.pth"));
    await rm(join(dir, "model.index"), { force: true });
    if (index) await copyFile(index, join(dir, "model.index"));
    for (const [what, from] of [["portrait", portrait], ["demo", demo]] as const) {
      for (const old of readdirSync(dir).filter((n) => n.startsWith(`${what}.`))) await rm(join(dir, old), { force: true });
      if (from) await copyFile(from, resolveInside(dir, `${what}${extname(from).toLowerCase()}`, "file name"));
    }
    // The portrait is the voice's avatar too, wherever a voice is shown.
    if (portrait) {
      const name = `voice-${voice.id}${extname(portrait).toLowerCase()}`;
      await copyFile(portrait, resolveInside(this.config.paths.artwork, name, "artwork name"));
      const previous = this.db.setVoiceArtwork(voiceId, name);
      if (previous && previous !== name) await this.image.deleteArtwork(previous);
    }
    this.db.setTrainedInfo(voiceId, {
      status: "ready",
      f0_median_hz: files.f0_median_hz ?? null,
      sample_rate: files.sample_rate ?? 40000,
      epochs: files.epochs ?? null,
      has_index: index !== null,
      dataset_s: files.dataset_s ?? null,
      train_s: null,
      trained_at: now(),
      last_error: null,
    });
    return this.db.getVoice(voiceId)!;
  }

  /** A ready trained voice, as the sing pipeline wants it (sing.ts). */
  singVoice(voiceId: string): { id: string; name: string; slug: null; median_hz: number; pth: string; index: string | null } | null {
    const voice = this.db.getVoice(voiceId);
    if (!voice || voice.kind !== "trained" || voice.trained?.status !== "ready") return null;
    const files = this.trainedModelFiles(voiceId);
    if (!files) return null;
    return { id: voiceId, name: voice.name, slug: null, median_hz: voice.trained.f0_median_hz ?? 0, pth: files.model, index: files.index };
  }

  /** A trained voice's portrait or demo song, if it has one. */
  trainedVoiceAsset(voiceId: string, what: "portrait" | "demo"): string | null {
    // The id comes straight from the URL: anything that is not a voice id
    // has no asset, rather than an error.
    if (!VOICE_ID.test(voiceId)) return null;
    const dir = this.trainedVoiceDir(voiceId);
    if (!existsSync(dir)) return null;
    const name = readdirSync(dir).find((n) => n.startsWith(`${what}.`));
    return name ? join(dir, name) : null;
  }

  /** Paths a ready trained voice converts with. */
  private trainedModelFiles(voiceId: string): { model: string; index: string | null } | null {
    const dir = this.trainedVoiceDir(voiceId);
    const model = join(dir, "model.pth");
    if (!existsSync(model)) return null;
    const index = join(dir, "model.index");
    return { model, index: existsSync(index) ? index : null };
  }

  /* ------------------------------------------------------------------- speak */

  /** Delete a session with no sounds in it, unless a job other than `except`
   *  is still to fill it. */
  private pruneSession(sessionId: string, except?: string): void {
    if (this.jobs.needsSession(sessionId, except)) return;
    if (this.db.deleteIfEmpty(sessionId)) log.info(`pruned empty session ${sessionId}`);
  }

  submitSpeak(request: SpeakRequest): Job {
    // Every model the read touches, checked before queueing: throws
    // ModelError on an unknown id or one that cannot speak.
    for (const id of new Set([request.model, ...request.lines.map((l) => l.model ?? request.model)])) {
      const info = this.models.get(id).describe();
      if (info.task !== "tts") {
        throw new ModelError(`${info.name} is not a text-to-speech model.`);
      }
    }
    const plans = request.lines.map((line) => {
      const info = this.models.get(line.model ?? request.model).describe();
      this.resolveVoice(line.voice_id ?? null, info.family);
      return planSpeech(line.text, info.family);
    });
    if (plans.every((p) => !p.pieces.length)) throw new NothingToRead(noWords(plans[0]!));
    const silent = request.lines.reduce((s, l) => s + pauseSeconds(l.text), 0);
    if (silent > MAX_READ_PAUSE_S) {
      throw new ModelError(`The pauses add up to ${Math.round(silent)} seconds, and ${MAX_READ_PAUSE_S} is the most in one read.`);
    }

    // Same session handling as generate, for the same reason: a read started
    // from the composer is part of a thread, and the session has to exist by
    // the time the job is queued so the sidebar shows it immediately rather
    // than once the audio lands.
    const sessionId = this.ensureSession({
      session_id: request.session_id,
      project_id: request.project_id,
      title: request.name || request.lines[0]?.text || "Spoken",
    });
    const req: SpeakRequest = { ...request, session_id: sessionId };

    const runner = async (handle: JobHandle): Promise<Record<string, unknown>> => {
      try {
        return await this.runSpeak(handle, req, sessionId);
      } catch (exc) {
        this.pruneSession(sessionId, handle.id);
        throw exc;
      }
    };
    // A read that never starts must not leave the session made for it. One the
    // caller named is theirs, and stays.
    const dropSession = () => {
      if (!request.session_id) this.pruneSession(sessionId);
    };
    try {
      return this.jobs.submit("speak", { ...req }, runner, dropSession);
    } catch (exc) {
      dropSession();
      throw exc;
    }
  }

  /**
   * Synthesise a script, one line per audio.cpp invocation, concatenated.
   *
   * Per-line rather than one call with the whole script because that is what
   * makes multi-speaker work at all: each line can carry a different voice,
   * including voices belonging to different families. The cost is one process
   * start per turn, which is the same trade the rest of this adapter already
   * makes.
   */
  private async runSpeak(
    handle: JobHandle,
    req: SpeakRequest,
    sessionId: string | null,
  ): Promise<Record<string, unknown>> {
    const model = this.models.get(req.model);
    const info = model.describe();
    if (info.task !== "tts") {
      throw new ModelError(`${info.name} is not a text-to-speech model.`);
    }

    // Resolve every voice before synthesising anything: failing on line 40 of
    // a 60-line script after five minutes of work, because one voice id was
    // stale, is the worst possible time to find out.
    const resolved = req.lines.map((line) => {
      const lineInfo = this.models.get(line.model ?? req.model).describe();
      const voice = this.resolveVoice(line.voice_id ?? null, lineInfo.family,
        withRequirements(lineInfo.family, req.request_options));
      const plan = this.speechPlan(line.text, lineInfo, line.voice_id,
        { ...req.load_options, ...voice.requestOptions }, req);
      return { line, plan, ...voice };
    });

    const aligner = req.word_timings ? await this.requireAligner() : null;
    const clips: Spoken[] = [];
    /** The line each clip is, as some have none. */
    const clipLines: number[] = [];
    let spokenRate: number | null = null;
    const retryReasons: string[] = [];
    const lineFaults: string[] = [];
    const lineWarnings: string[] = [];
    const speechChecks: qa.SpeechCheck[] = [];
    const listener = await this.qaListener();
    const budget = { seconds: SPEECH_CHECK_BUDGET_S };
    const n = resolved.length;
    for (let i = 0; i < n; i++) {
      handle.checkCancelled();
      const { line, plan, refPath, builtinId, requestOptions } = resolved[i]!;
      if (!hasWords(plan)) {
        // Only tags its model cannot do: nothing to hear, so no gap for it either.
        if (!plan.pieces.length) continue;
        clips.push(await speakPlan(this.models.get(line.model ?? req.model), plan, {}));
        clipLines.push(i);
        continue;
      }
      const base = 0.2 + (i / n) * 0.7;
      const span = 0.7 / n;
      const label = n > 1 ? `Line ${i + 1}/${n}` : "Speaking";

      // A line can name its own model — a dialogue whose voices were made on
      // different families. Loading is per line so a swap happens only when
      // the model actually changes between turns.
      const lineModelId = line.model ?? req.model;
      const lineModel = this.models.get(lineModelId);
      const lineInfo = lineModel.describe();
      if (!lineModel.loaded) {
        handle.phase("loading", `Loading ${lineInfo.name}`);
        await this.models.load(lineModelId, (f, m) =>
          handle.progress(i === 0 ? f * 0.2 : base, m, "loading"),
        );
      }
      this.models.touch();
      handle.phase("generating", label);

      // Each line is checked on its own: one silent line in a dialogue would
      // never show in a whole-file check, and re-speaking one line is cheaper
      // than re-speaking the read.
      const spoken = await speakChecked(
        () =>
          speakPlan(lineModel, plan, {
            voiceRefPath: refPath,
            voiceId: builtinId,
            // One delivery for the whole read: `speak` is the one-off path with
            // no story behind it, so there is nothing per-line to merge.
            requestOptions,
            // One seed for the whole read, not one per line: varying it between
            // turns makes the same character drift audibly mid-conversation.
            seed: req.seed ?? null,
            steps: req.steps ?? null,
            cfg: req.cfg ?? null,
            loadOptions: req.load_options,
            progress: reporter(handle, base, span, label),
          }, () => handle.checkCancelled()),
        req.seed !== null && req.seed !== undefined,
        (f) => {
          log.info(`line ${i + 1} of a ${req.model} read failed its check (${f.join("; ")}); speaking it again`);
          handle.phase("generating", `${label}: trying again, the first take was ${f[0]}`);
        },
        listener ? (c) => this.listenTo(c, this.scriptsFor(line.text, lineInfo, line.voice_id, { ...req.load_options, ...requestOptions }, req), listener, budget) : undefined,
      );
      clips.push(spoken.clip);
      clipLines.push(i);
      spokenRate ??= spoken.clip.sampleRate;
      const where = n > 1 ? `line ${i + 1}: ` : "";
      if (spoken.retryReasons) retryReasons.push(...spoken.retryReasons.map((r) => where + r));
      // One line's silence or clipping is invisible in a whole dialogue, so a
      // multi-line read carries them over; a single line's are the file's own.
      // What the listener heard is never in the file check, so it always is.
      const heard = spoken.speech?.fault ?? null;
      const carried = n > 1 || spoken.clip.faults ? spoken.faults : spoken.faults.filter((f) => f === heard);
      lineFaults.push(...carried.map((r) => where + r));
      if (spoken.speech?.warning) lineWarnings.push(where + spoken.speech.warning);
      if (spoken.speech) speechChecks.push(spoken.speech);
    }

    const timed: SoundWords | null = aligner ? { words: [], untimed_lines: [] } : null;
    if (timed) {
      let at = 0;
      for (const [k, clip] of clips.entries()) {
        const i = clipLines[k]!;
        handle.checkCancelled();
        handle.progress(0.9 + (0.03 * i) / n, n > 1 ? `Timing the words of line ${i + 1}/${n}` : "Timing the words", "generating");
        const { line, requestOptions } = resolved[i]!;
        const lineInfo = this.models.get(line.model ?? req.model).describe();
        const context = this.spokenContext(lineInfo, line.voice_id, { ...req.load_options, ...requestOptions }, req);
        const words = await this.wordsOf(line.text, clip, spokenLanguage(stripTags(line.text), { ...context, language: req.text_language || context.language }), aligner!, handle);
        if (words) timed.words.push(...words.map((w) => ({ ...w, start_s: round3(at + w.start_s), end_s: round3(at + w.end_s), line: i + 1 })));
        else timed.untimed_lines.push(i + 1);
        at += dsp.frameCount(clip.audio) / clip.sampleRate + req.gap_s;
      }
    }

    handle.checkCancelled();
    handle.progress(0.93, "Joining lines", "encoding");

    const sampleRate = spokenRate ?? clips[0]!.sampleRate;
    // Lines can come from different families at different rates; the join has
    // to happen at one rate, and the first spoken line's is as good a choice
    // as any. Silence has only the rate its model is listed with.
    const parts = clips.map((c) =>
      c.sampleRate === sampleRate ? c.audio : dsp.resampleAudio(c.audio, c.sampleRate, sampleRate),
    );
    const joined = dsp.concatAudio(parts, sampleRate, req.gap_s);

    const soundId = randomUUID();
    const path = join(this.config.paths.sounds, `${soundId}.wav`);
    const settings = this.config.settings;
    const { sizeBytes, durationS, peaks, channels, qa: report } = writeChecked(
      joined,
      sampleRate,
      path,
      // Never trim: the gaps between turns are deliberate, and leading silence
      // is part of a performance's timing.
      { trim: false, normalizeLufs: settings.normalize_lufs },
      {
        retryReasons: retryReasons.length ? retryReasons : null,
        failures: lineFaults,
        warnings: lineWarnings,
        speech: speechSummary(speechChecks, listener?.id ?? null),
        pausedS: clips.reduce((s, c) => s + (c.paused_s ?? 0), 0),
      },
    );

    // The script itself is the prompt — it's what you'd search the library for.
    const script = req.lines
      .map((l) => (l.speaker ? `${l.speaker}: ${l.text}` : l.text))
      .join("\n");
    const origin = req.origin ?? null;

    // One avatar can only stand for one reader: a read where every line used
    // the same saved voice gets that voice stamped on it, a mixed dialogue
    // (or a model-default read) gets nothing.
    const lineVoices = new Set(req.lines.map((l) => l.voice_id ?? null));
    const soleVoice = lineVoices.size === 1 ? savedVoiceId([...lineVoices][0]!) : null;

    const sound: Sound = {
      id: soundId,
      created_at: now(),
      model: req.model,
      prompt: script.slice(0, 2000),
      negative_prompt: null,
      duration_s: round3(durationS),
      seed: req.seed ?? null,
      steps: info.supports.steps ? req.steps ?? null : null,
      cfg: info.supports.cfg ? req.cfg ?? null : null,
      sample_rate: sampleRate,
      channels,
      file: `/files/${soundId}.wav`,
      peaks,
      favorite: false,
      tags: req.tags,
      name: req.name || defaultName(req.lines[0]!.text),
      size_bytes: sizeBytes,
      session_id: sessionId,
      project_id: req.project_id ?? null,
      source: origin?.source ?? "api",
      client: originLabel(origin),
      voice_id: soleVoice,
      qa: report,
    };
    this.db.insertSound(sound, `${soundId}.wav`);
    if (timed) this.db.setWords(soundId, timed);

    this.models.touch();
    const left = new Set(resolved.flatMap((r) => r.plan.left_out));
    return { sounds: [soundId], ...(left.size ? { tags_left_out: [...left] } : {}), ...(timed?.untimed_lines.length ? { untimed_lines: timed.untimed_lines } : {}) };
  }

  /* ------------------------------------------------------------ speak stream */

  /**
   * Speak one line, yielding 16-bit PCM as the model produces it.
   *
   * Not a job: it holds the GPU for as long as the caller is listening and
   * gives it back when the stream ends or `signal` fires (the client hung up).
   * Throws before yielding anything if the model can't stream or the GPU is
   * taken, so the route can still answer with a normal status code.
   *
   * The first item is always `start` (rate and channels are only known once
   * the first chunk is decoded), then `audio` chunks, then `done`.
   */
  async *speakStream(
    req: SpeakStreamRequest,
    signal: AbortSignal,
  ): AsyncGenerator<SpeakStreamEvent> {
    const model = this.models.get(req.model);
    const info = model.describe();
    if (info.task !== "tts") throw new ModelError(`${info.name} is not a text-to-speech model.`);
    if (typeof model.speakStream !== "function") {
      throw new StreamUnsupported(`${info.name} can't stream. Use /api/speak instead.`);
    }
    // Same voice resolution as /api/speak, so a Fish clone gets its clips'
    // reference transcripts (and fails early, before the GPU, without them).
    const { refPath, builtinId, requestOptions } = this.resolveVoice(
      req.voice_id ?? null,
      info.family,
      withRequirements(info.family, req.request_options),
    );
    const plan = this.speechPlan(req.text, info, req.voice_id, requestOptions, req);
    if (!plan.pieces.length) throw new NothingToRead(noWords(plan));

    const release = this.jobs.acquireExclusive();
    const startedAt = Date.now();
    const kept: dsp.Audio[] = [];
    let sampleRate = 0;
    let channels = 0;
    let frames = 0;
    let firstAudioMs: number | null = null;
    let upstreamTtft: number | null = null;
    try {
      if (!model.loaded) await this.models.load(req.model, () => {});
      this.models.touch();
      const chunks = streamPlan(model as Parameters<typeof streamPlan>[0], plan, {
        voiceRefPath: refPath,
        voiceId: builtinId,
        seed: req.seed ?? null,
        steps: req.steps ?? null,
        cfg: req.cfg ?? null,
        requestOptions,
        signal,
      });
      for await (const chunk of chunks) {
        if (signal.aborted) throw new CancelledJob();
        if (chunk.kind === "done") {
          upstreamTtft = chunk.ttftMs;
          continue;
        }
        if (sampleRate === 0) {
          sampleRate = chunk.sampleRate;
          channels = chunk.audio.length;
          firstAudioMs = Date.now() - startedAt;
          yield { kind: "start", sampleRate, channels };
        }
        // One stream, one format: a family that changed rate or layout mid-read
        // would play back garbled, so say so rather than send it.
        if (chunk.sampleRate !== sampleRate || chunk.audio.length !== channels) {
          throw new ModelError("The model changed audio format mid-stream.");
        }
        const n = dsp.frameCount(chunk.audio);
        frames += n;
        if (req.save) kept.push(chunk.audio);
        yield { kind: "audio", pcm: toPcm16(chunk.audio), frames: n };
      }
      if (sampleRate === 0) throw new ModelError(`${info.name} streamed no audio.`);

      let soundId: string | null = null;
      if (req.save) {
        const sound = this.writeSound(dsp.concatAudio(kept, sampleRate, 0), sampleRate, {
          model: req.model,
          prompt: req.text.slice(0, 2000),
          name: req.name || defaultName(req.text),
          seed: req.seed ?? null,
          steps: info.supports.steps ? req.steps ?? null : null,
          cfg: info.supports.cfg ? req.cfg ?? null : null,
          projectId: req.project_id ?? null,
          voiceId: savedVoiceId(req.voice_id),
          trim: false,
          // What was heard is what's kept: normalising afterwards would make
          // the saved file louder or quieter than the stream that played.
          normalize: false,
          // Checked but never re-spoken: the listener has already heard it.
          check: { pausedS: pausedS(plan) },
        });
        if (req.tags.length) this.db.updateSound(sound.id, { tags: req.tags });
        soundId = sound.id;
      }
      this.models.touch();
      yield {
        kind: "done",
        durationS: round3(frames / sampleRate),
        // Ours includes the model load and the trip through audio.cpp, which
        // is what a caller actually waits; upstream's starts once it's loaded.
        ttftMs: firstAudioMs,
        modelTtftMs: upstreamTtft,
        soundId,
      };
    } finally {
      release();
    }
  }

  /* ----------------------------------------------------------------- convert */

  submitConvert(request: ConvertRequest): Job {
    const source = this.db.getSound(request.source_sound_id);
    if (source === null) {
      throw new ModelError(`Sound '${request.source_sound_id}' not found.`);
    }
    // A trained voice is an RVC model: it runs on that family whatever model
    // the caller named, since no other family can read it.
    if (request.voice_id && !request.model_voice) {
      const voice = this.db.getVoice(request.voice_id);
      if (voice?.kind === "trained") {
        if (voice.trained?.status !== "ready" || this.trainedModelFiles(voice.id) === null) {
          throw new ModelError(`'${voice.name}' has not finished training yet.`);
        }
        request = { ...request, model: TRAINED_VOICE_MODEL };
      }
    }
    const info = this.models.get(request.model).describe(); // throws on an unknown id
    if (info.task !== "vc") throw new ModelError(`${info.name} is not a voice-conversion model.`);
    // Resolved now, not in the job: a voice the model cannot use is the
    // caller's mistake and should come back as a 400, not a failed job.
    const target = this.vcTarget(request, info);
    // Only for the mapped singing models, whose limit was measured; the older
    // speech entries' 60 s is a guess nobody has enforced.
    if (info.vc_controls && source.duration_s > info.max_duration_s) {
      throw new ModelError(
        `'${source.name}' is ${Math.round(source.duration_s)} s long; ${info.name} takes up to ` +
          `${Math.round(info.max_duration_s)} s. Trim it first.`,
      );
    }
    if (request.isolate_vocals && request.separator) {
      const sep = this.models.get(request.separator).describe();
      if (sep.task !== "sep") throw new ModelError(`${sep.name} does not separate stems.`);
    }
    const runner = async (handle: JobHandle): Promise<Record<string, unknown>> =>
      this.runConvert(handle, request, source, target);
    return this.jobs.submit("convert", { ...request }, runner);
  }

  /**
   * Who a conversion should sound like, as files and names the model takes.
   *
   * Three sources, checked in this order:
   *   - `model_voice`: a voice the package ships (RVC's four).
   *   - a "trained" voice: its RVC model and retrieval index in
   *     `voice-models/<id>/` (see runTrainVoice).
   *   - a saved clone's reference clip, for a zero-shot family (Seed-VC).
   */
  private vcTarget(req: ConvertRequest, info: ModelInfo): ConvertTarget {
    if (req.model_voice) {
      if (!info.voice_ids.includes(req.model_voice)) {
        throw new ModelError(
          info.voice_ids.length
            ? `${info.name} has no voice '${req.model_voice}' (it has ${info.voice_ids.join(", ")}).`
            : `${info.name} ships no voices; pick a saved voice instead.`,
        );
      }
      const name = req.model_voice;
      return { voiceId: name, label: name.charAt(0).toUpperCase() + name.slice(1) };
    }
    if (!req.voice_id) throw new ModelError("Pick a voice to convert to.");
    const voice = this.db.getVoice(req.voice_id);
    if (voice === null) throw new ModelError(`Voice '${req.voice_id}' not found.`);
    if (voice.kind === "trained") {
      const files = this.trainedModelFiles(voice.id);
      if (files === null) throw new ModelError(`'${voice.name}' has no trained model on disk. Train it again.`);
      if (!info.vc_controls?.voice_model_option) {
        throw new ModelError(`${info.name} cannot load a trained voice model.`);
      }
      return { modelPath: files.model, indexPath: files.index, label: voice.name, trained: voice.trained ?? null };
    }
    if (voice.kind !== "clone") {
      throw new ModelError(
        `'${voice.name}' is a built-in voice. Voice conversion needs a cloned voice with a reference clip to match against.`,
      );
    }
    if (info.vc_controls && !info.vc_controls.voice_reference) {
      throw new ModelError(
        `${info.name} cannot use a reference clip: its voices are trained models. ` +
          `Train '${voice.name}' first, or pick one of its own voices.`,
      );
    }
    const refPath = this.voiceRefPath(voice.id);
    if (refPath === null) throw new ModelError(`Voice '${voice.name}' has no reference clip.`);
    return { refPath, label: voice.name };
  }

  private async runConvert(
    handle: JobHandle,
    req: ConvertRequest,
    source: Sound,
    target: ConvertTarget,
  ): Promise<Record<string, unknown>> {
    const sourcePath = this.absolutePath(source.id);
    if (sourcePath === null) throw new ModelError(`Source sound '${source.id}' has no file on disk.`);
    let { audio: input, sampleRate: inputRate } = dsp.readWav(sourcePath);

    // A mix goes in, its vocal comes out: split first and keep only that
    // stem. The stems are scratch, not library sounds — the user asked for a
    // conversion, and a pile of drums and bass would be clutter.
    if (req.isolate_vocals) {
      const sepId = req.separator ?? (await this.pickSeparator());
      const sep = this.models.get(sepId);
      if (!sep.loaded) {
        handle.phase("loading", `Loading ${sep.describe().name}`);
        await this.models.load(sepId, (f, m) => handle.progress(f * 0.1, m, "loading"));
      }
      const sepRate = sep.describe().sample_rate;
      const dir = await mkdtemp(join(tmpdir(), "soundbox-vc-isolate-"));
      try {
        const path = join(dir, "mix.wav");
        dsp.writeWav(path, inputRate === sepRate ? input : dsp.resampleAudio(input, inputRate, sepRate), sepRate);
        handle.checkCancelled();
        handle.phase("generating", "Removing the instrumental");
        const stems = await sep.separate(path, {
          progress: reporter(handle, 0.1, 0.25, "Removing the instrumental"),
        });
        const vocals = selectStems(stems, { keep: ["vocals"], rest: "discard" }).kept[0];
        if (!vocals) {
          throw new ModelError(
            `${sep.describe().name} produced ${stems.map((x) => x.stemName).join(", ") || "no stems"}, no vocals.`,
          );
        }
        input = dsp.toChannelsFirst(vocals.audio.audio);
        inputRate = vocals.audio.sampleRate;
      } finally {
        await rm(dir, { recursive: true, force: true }).catch(() => {});
      }
    }

    const model = this.models.get(req.model);
    const info = model.describe();
    if (!model.loaded) {
      handle.phase("loading", `Loading ${info.name}`);
      await this.models.load(req.model, (f, m) => handle.progress(0.25 + f * 0.1, m, "loading"));
    }
    this.models.touch();

    // Mono at the model's rate: these loaders are trained at one rate and
    // reject anything else rather than resampling, and a vocal is one voice.
    const mono = input.length > 1 ? [dsp.mixToMono(input)] : input;
    const tmpDir = await mkdtemp(join(tmpdir(), "soundbox-vc-input-"));
    const inputPath = join(tmpDir, "input.wav");
    dsp.writeWav(
      inputPath,
      inputRate === info.sample_rate ? mono : dsp.resampleAudio(mono, inputRate, info.sample_rate),
      info.sample_rate,
    );

    // A trained voice sings at its own pitch: with auto_octave, move the
    // melody by the octave that brings the source (its vocal, once isolated)
    // nearest it.
    const semitones =
      req.auto_octave && target.trained
        ? suggestedShift(medianPitch(mono, inputRate), target.trained.f0_median_hz)
        : (req.semitones ?? 0);

    handle.checkCancelled();
    handle.phase("generating", "Converting voice");
    let converted;
    const run = (t: VcTarget) =>
      model.convert(inputPath, t, {
        seed: req.seed ?? null,
        semitones,
        strength: req.strength ?? null,
        progress: reporter(handle, 0.35, 0.6, "Converting voice"),
      });
    try {
      try {
        converted = await run(target);
      } catch (err) {
        // audio.cpp before 0.9.x lists the index option but refuses it
        // (docs/singing-voice-training.md). The model alone still converts.
        if (!target.indexPath || !/retrieval_index_path/.test(String(err))) throw err;
        log.warning(`${req.model}: this audio.cpp refuses retrieval_index_path; converting without the index`);
        converted = await run({ ...target, indexPath: null });
      }
    } finally {
      await rm(tmpDir, { recursive: true, force: true }).catch(() => {});
    }

    handle.checkCancelled();
    handle.progress(0.95, "Writing audio", "encoding");

    const soundId = randomUUID();
    const path = join(this.config.paths.sounds, `${soundId}.wav`);
    const settings = this.config.settings;
    // Re-levelled like any render: Seed-VC's singing route comes out hot
    // (-11 LUFS, touching full scale), RVC's quiet (-21 LUFS). Then a -1 dBFS
    // ceiling rather than the usual -0.1: RVC leaves isolated spikes well
    // above the vocal, and levelled to -0.1 they overshoot between samples
    // (+0.1 dBTP measured on a 4-minute conversion).
    let leveled = dsp.toChannelsFirst(converted.audio);
    if (settings.normalize_lufs !== null) {
      leveled = dsp.normalizeLoudness(leveled, converted.sampleRate, settings.normalize_lufs);
    }
    leveled = ceilingDb(leveled, -1);
    const { sizeBytes, durationS, peaks, channels, qa: report } = writeChecked(
      leveled,
      converted.sampleRate,
      path,
      { trim: false, normalizeLufs: null },
      { raw: dsp.toChannelsFirst(converted.audio) },
    );

    const shift = semitones ? ` ${semitones > 0 ? "+" : ""}${semitones} ${Math.abs(semitones) === 1 ? "semitone" : "semitones"}` : "";
    const origin = req.origin ?? null;
    const sound: Sound = {
      id: soundId,
      created_at: now(),
      model: req.model,
      prompt: source.prompt,
      negative_prompt: null,
      duration_s: round3(durationS),
      seed: req.seed ?? null,
      steps: null,
      cfg: null,
      sample_rate: converted.sampleRate,
      channels,
      file: `/files/${soundId}.wav`,
      peaks,
      favorite: false,
      tags: source.tags,
      name: `${source.name} (${target.label}${shift})`,
      size_bytes: sizeBytes,
      session_id: req.session_id ?? source.session_id,
      project_id: req.project_id ?? null,
      source: origin?.source ?? source.source,
      client: originLabel(origin) ?? source.client,
      parent_id: source.id,
      voice_id: req.voice_id ?? null,
      qa: report,
    };
    this.db.insertSound(sound, `${soundId}.wav`);

    this.models.touch();
    return target.trained ? { sounds: [soundId], pitch_shift: semitones } : { sounds: [soundId] };
  }

  /** Filesystem path — MCP clients need this, HTTP clients need `file`. */
  absolutePath(soundId: string): string | null {
    const filename = this.db.getFilename(soundId);
    if (filename === null) return null;
    return resolve(this.config.paths.sounds, filename);
  }

  /* -------------------------------------------------------------- settings */

  getSettings(): PublicSettings {
    return this.config.settings.public(this.config.paths);
  }

  /** Run when settings change, or a profile switch brings other ones, before
   *  anything that can fail: one of them closes a port. For what app.ts owns
   *  and this service does not know about. */
  readonly onSettings: (() => Promise<void>)[] = [];

  async updateSettings(patch: Partial<SettingsData>): Promise<PublicSettings> {
    // Read before the patch lands: once the config has taken it, the folder we
    // would be migrating *from* is gone.
    const previousSounds = "sounds_dir" in patch ? this.config.paths.sounds : null;
    if (previousSounds !== null) this.assertSoundsDirUsable(patch.sounds_dir ?? null);
    this.config.updateSettings(patch);
    for (const hook of this.onSettings) await hook();
    if (previousSounds !== null && previousSounds !== this.config.paths.sounds) {
      await this.moveSounds(previousSounds, this.config.paths.sounds);
    }
    if (("setup" in patch || "setup_include_local" in patch) && !this.capabilities.local_models) {
      // The simple setup hides local models and refuses to load or unload
      // them, so one left resident would hold VRAM nobody can free from here.
      await this.unloadResidentLocal();
    }
    if ("hf_token" in patch) this.models.setHfToken(this.config.settings.effectiveHfToken());
    if ("hf_endpoint" in patch) this.models.setHubEndpoint(this.config.settings.effectiveHubEndpoint());
    if ("otel_endpoint" in patch) this.telemetry.otel.reconfigure();
    if ("enabled_audiocpp_models" in patch) {
      await this.models.setAudiocppEnabled(this.config.settings.enabled_audiocpp_models);
    }
    if ("audiocpp_mode" in patch || "audiocpp_models_dir" in patch) {
      // Where the weights live just moved, so every cached model's idea of
      // whether it is downloaded is stale.
      this.models.setAudiocppRoot(
        this.config.settings.effectiveAudiocppModelsDir(this.config.paths),
      );
      // A different folder holds a different set of weights — including, for
      // someone pointing at their own audio.cpp, models this install has never
      // downloaded but can run today.
      await this.adoptDownloadedModels();
    }
    if ("llm_mode" in patch || "llm_model" in patch) {
      // Stop the managed process rather than let the next enhance() call keep
      // talking to whatever model it already had loaded.
      this.llm.reconfigure();
    }
    if (Object.keys(patch).some((k) => k.startsWith("image_"))) {
      // Same reason: the engine may be holding the checkpoint that just
      // stopped being the one we'd use.
      await this.image.onSettingsChanged();
    }
    return this.getSettings();
  }

  private async unloadResidentLocal(): Promise<void> {
    const resident = this.models.resident;
    if (resident === null) return;
    const info = await this.models.get(resident).status();
    if (info.provider === "local") await this.models.unload(resident);
  }

  /**
   * Refuse a sounds-folder change we already know will not work.
   *
   * Checked before the patch is written rather than after, because
   * `Config.rebuildPaths` creates the directory as a side effect of applying
   * it: a path that cannot be created would otherwise throw with the new value
   * already persisted, leaving the next start pointed at a folder that isn't
   * there.
   */
  private assertSoundsDirUsable(target: string | null): void {
    if (this.jobs.hasActive()) {
      throw new ModelError(
        "Something is still generating. Let it finish or cancel it, then change the sounds folder.",
      );
    }
    const from = this.config.paths.sounds;
    const to = target?.trim() ? resolve(target.trim()) : this.config.paths.defaultSounds;
    // A network share is refused outright on Windows: resolving a UNC path
    // makes the OS contact that host (and offer it this user's credentials),
    // which no settings field should be able to trigger on its own.
    if (isUncPath(target?.trim() ?? "")) {
      throw new ModelError("The sounds folder has to be on this machine, not a network share.");
    }
    // Nested folders can't be moved into one another: the move would walk
    // into its own destination, and either folder is then a subtree of the
    // other's library.
    if (!samePath(from, to) && (isWithin(to, from) || isWithin(from, to))) {
      throw new ModelError(
        `The new sounds folder can't be inside the current one (${from}), or contain it.`,
      );
    }
    if (!target?.trim()) return;
    try {
      mkdirSync(resolve(target.trim()), { recursive: true });
    } catch (err) {
      throw new ModelError(
        `Could not use that sounds folder: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  /**
   * Carry the existing library across when the sounds folder changes.
   *
   * Not optional politeness: the database stores bare filenames and every
   * lookup joins them onto whatever `paths.sounds` currently is, so a change
   * without a move would leave every sound in the library pointing at a file
   * that is no longer where it is looked for. `rename` first for the common
   * same-disk case, falling back to copy-then-delete because the whole point
   * of the setting is pointing at a *different* drive.
   *
   * Only the files the database names are moved — not everything in the
   * folder. The old folder may be shared with another profile, or be a folder
   * the user already kept other things in, and none of that is ours to carry
   * off. A file that already exists at the destination is left where it is,
   * both copies intact, rather than overwritten: it may be someone's.
   *
   * Best-effort per file: one unreadable file should not strand the rest of
   * the library in the old folder, so failures are logged and the move goes on.
   */
  private async moveSounds(from: string, to: string): Promise<void> {
    let moved = 0;
    let failed = 0;
    let clashed = 0;
    for (const name of this.db.soundsDirFilenames()) {
      // Rows hold bare names; one that somehow holds a path must not steer a
      // move outside the two folders.
      if (!name || name !== basename(name) || name === "." || name === "..") {
        log.warning(`not moving library entry with unexpected filename ${JSON.stringify(name)}`);
        failed += 1;
        continue;
      }
      const src = join(from, name);
      const dst = join(to, name);
      if (!existsSync(src)) continue; // already gone; nothing to carry
      if (existsSync(dst)) {
        clashed += 1;
        log.warning(`${dst} already exists; left ${src} in place rather than overwrite it`);
        continue;
      }
      try {
        await rename(src, dst);
        moved += 1;
      } catch {
        try {
          // COPYFILE_EXCL: never clobber a file that appeared since the check.
          await copyFile(src, dst, fsConstants.COPYFILE_EXCL);
          await unlink(src).catch(() => {});
          moved += 1;
        } catch (err) {
          failed += 1;
          log.warning(`could not move ${name} to ${to}: ${String(err)}`);
        }
      }
    }
    log.info(
      `sounds folder ${from} -> ${to} (${moved} moved, ${clashed} already there, ${failed} failed)`,
    );
    if (failed > 0 || clashed > 0) {
      const parts: string[] = [];
      if (failed > 0) parts.push(`${failed} file(s) could not be moved`);
      if (clashed > 0) parts.push(`${clashed} file(s) already had a same-named file there`);
      throw new ModelError(
        `The sounds folder is now ${to}, but ${parts.join(" and ")} — those were left in ${from}. ` +
          "Sort them out by hand — the library expects them by name in the new folder.",
      );
    }
  }

  /* -------------------------------------------------------------- profiles */

  /** Every profile, and which one this server is currently running as. */
  listProfiles(): { active: string; profiles: ProfileInfo[] } {
    const registry = this.config.registry();
    return {
      active: registry.active,
      profiles: registry.profiles.map((p) => toInfo(this.config.base, p, registry.active)),
    };
  }

  /**
   * Create an empty profile. Does not switch to it — creating and opening are
   * separate decisions, and a "New profile" that yanked you out of the work
   * you were doing would be the wrong default for both of them.
   */
  createProfile(name: string): ProfileInfo {
    const trimmed = name.trim();
    if (!trimmed) throw new ModelError("A profile needs a name.");
    const registry = this.config.registry();
    const record = {
      id: uniqueId(trimmed, registry.profiles.map((p) => p.id)),
      name: trimmed,
      created_at: now(),
    };
    // The directory is made now rather than on first switch, so the profile
    // has a real `data_dir` to show in the UI and the failure (a read-only
    // disk, a bad --data-dir) surfaces here rather than mid-switch.
    const root = profileRoot(this.config.base, record.id);
    mkdirSync(resolveInside(dirname(root), record.id, "profile id"), { recursive: true });
    writeRegistry(this.config.base, {
      ...registry,
      profiles: [...registry.profiles, record],
    });
    log.info(`created profile ${record.id} (${record.name})`);
    return toInfo(this.config.base, record, registry.active);
  }

  /** Rename a profile. The id — and so the directory on disk — is fixed at
   *  creation: renaming a directory out from under an open database is not
   *  worth the convenience of a tidy path. */
  renameProfile(id: string, name: string): ProfileInfo | null {
    const trimmed = name.trim();
    if (!trimmed) throw new ModelError("A profile needs a name.");
    const registry = this.config.registry();
    const record = registry.profiles.find((p) => p.id === id);
    if (!record) return null;
    const renamed = { ...record, name: trimmed };
    writeRegistry(this.config.base, {
      ...registry,
      profiles: registry.profiles.map((p) => (p.id === id ? renamed : p)),
    });
    return toInfo(this.config.base, renamed, registry.active);
  }

  /**
   * Forget a profile, and optionally delete its library.
   *
   * `deleteData` is off by default and the caller has to ask for it: the
   * directory holds generated audio that exists nowhere else, and "remove this
   * from the list" is a much smaller thing to want than "delete the sounds".
   */
  async deleteProfile(id: string, deleteData = false): Promise<boolean> {
    if (id === DEFAULT_PROFILE_ID) {
      throw new ModelError("The default profile cannot be deleted — it is the data directory itself.");
    }
    if (id === this.config.profile) {
      throw new ModelError("Switch to another profile before deleting this one.");
    }
    const registry = this.config.registry();
    if (!registry.profiles.some((p) => p.id === id)) return false;
    writeRegistry(this.config.base, {
      ...registry,
      profiles: registry.profiles.filter((p) => p.id !== id),
    });
    if (deleteData) {
      await rm(profileRoot(this.config.base, id), { recursive: true, force: true });
    }
    log.info(`deleted profile ${id}${deleteData ? " and its data" : ""}`);
    return true;
  }

  /**
   * Open another profile's library, in place, without restarting the server.
   *
   * The pieces that are per-profile are reconciled here; the ones that are not
   * — the loaded model in VRAM, the downloaded weights, the runtime binaries —
   * are deliberately left alone, which is what makes a switch take a moment
   * rather than a re-download. See `profiles.ts`.
   *
   * Refused while work is in flight. A generation writes its WAV into
   * `paths.sounds` and its row into the database at the end; moving both out
   * from under it mid-job would file the result in the wrong library or lose
   * it outright.
   */
  async switchProfile(id: string): Promise<{ active: string; profiles: ProfileInfo[] }> {
    if (id === this.config.profile) return this.listProfiles();
    if (!this.config.registry().profiles.some((p) => p.id === id)) {
      throw new ModelError(`No profile called "${id}".`);
    }
    if (this.jobs.hasActive()) {
      throw new ModelError(
        "Something is still generating. Let it finish or cancel it, then switch profile.",
      );
    }

    const previous = this.config.profile;
    this.designTakes.clear();
    const { started } = this.similar;
    void this.similar.close();
    this.db.close();
    this.config.useProfile(id);
    this.db = openDatabase(this.config.paths.db, false);
    this.telemetry.useDatabase(this.db);
    this.similar = new SimilarSounds(this.db, (soundId) => this.absolutePath(soundId));
    if (started) this.similar.start();
    for (const hook of this.onSettings) await hook();

    // Settings are per-profile, so the ones that describe the shared model
    // pool have to be re-applied: which audio.cpp models are on and the token
    // used to fetch gated weights.
    this.models.setHfToken(this.config.settings.effectiveHfToken());
    this.models.setHubEndpoint(this.config.settings.effectiveHubEndpoint());
    await this.models.setAudiocppEnabled(this.config.settings.enabled_audiocpp_models);
    this.models.setAudiocppRoot(
      this.config.settings.effectiveAudiocppModelsDir(this.config.paths),
    );
    // After the root is set, so it looks in the folder this profile actually
    // uses: what is on the disk is enabled here too, without a second tick.
    await this.adoptDownloadedModels();
    // Endpoints are per-profile too, and unlike weights nothing is shared.
    await this.endpoints.reload();
    this.telemetry.otel.reconfigure();
    // Both engines may be running the model the *previous* profile chose.
    this.llm.reconfigure();
    await this.image.onSettingsChanged();

    log.info(`switched profile ${previous} -> ${id} (${this.config.paths.root})`);
    return this.listProfiles();
  }

  /* ---------------------------------------------------------------- history */

  /**
   * What happened in a studio, and who caused it.
   *
   * Thin over `db.history` on purpose — history has no business logic worth
   * the name, it is a list you append to and read back. The one decision
   * here is the title, which comes from the first thing said rather than
   * being asked for: nobody names a conversation before having it.
   */
  createConversation(title: string | null, storyId: string | null) {
    return this.db.history.create(title?.trim() || "New conversation", storyId);
  }

  listConversations(limit = 50) {
    return this.db.history.list(limit);
  }

  getConversation(id: string) {
    return this.db.history.get(id);
  }

  conversationForStory(storyId: string) {
    return this.db.history.forStory(storyId);
  }

  conversationEntries(id: string) {
    return this.db.history.entries(id);
  }

  /**
   * Append, and name the conversation if it has not been named.
   *
   * A thread created before its first message has the placeholder title, and
   * the first thing a person says is a better name than anything they would
   * have typed into a "name this" box beforehand. Done here rather than in
   * the store so the store stays a list.
   */
  appendConversationEntries(id: string, entries: Parameters<typeof this.db.history.append>[1]) {
    const before = this.db.history.get(id);
    const appended = this.db.history.append(id, entries);
    if (before && before.entry_count === 0 && before.title === "New conversation") {
      const first = entries.find((e) => e.role === "user" && e.content?.trim());
      if (first?.content) this.db.history.rename(id, HistoryStore.titleFrom(first.content));
    }
    return appended;
  }

  renameConversation(id: string, title: string) {
    return this.db.history.rename(id, title.trim());
  }

  deleteConversation(id: string): boolean {
    return this.db.history.remove(id);
  }

  /* -------------------------------------------------------------------- llm */

  async llmStatus(): Promise<LlmStatus> {
    return await this.llm.status();
  }

  async enhancePrompt(input: {
    prompt: string;
    n: number;
    category?: EnhanceCategory;
    lyrics?: boolean;
    /** Model id the rewrite is actually for — resolved below into the real
     *  facts the prompt guidance is grounded in (loader family, default step
     *  count, guidance-scale ceiling), not just echoed back. */
    model?: string;
  }): Promise<EnhanceResult> {
    return await this.llm.enhance({
      prompt: input.prompt,
      n: input.n,
      category: input.category,
      lyrics: input.lyrics,
      model: input.model ? this.modelContext(input.model) : null,
    });
  }

  /** Turn a studio instruction into edits — see `llm/studio.ts`. The actions
   *  come back for the page to apply; nothing is written from here, so an
   *  agentic edit lands on the same undo stack as a manual one. */
  async studioCommand(instruction: string, context: StudioContext) {
    return await this.llm.studioCommand(instruction, context);
  }

  /**
   * One turn of the studio assistant. The catalogue it reasons over is the
   * live one — installed state, licence, limits — so a model that is not
   * ready is marked as such on its card rather than proposed and bounced.
   */
  async assistantChat(
    turns: AssistantTurn[],
    draft: AssistantProposal | null,
    studio: AssistantStudio | null = null,
  ) {
    return await this.llm.assistantChat(turns, {
      models: await this.assistantModelCards(),
      draft,
      studio,
    });
  }

  /** Empty-thread chips, from the same catalogue the chat uses. */
  async assistantOpeners(studio: AssistantStudio | null = null) {
    return await this.llm.assistantOpeners({
      models: await this.assistantModelCards(),
      studio,
    });
  }

  private async assistantModelCards(): Promise<AssistantModelCard[]> {
    const models = (await this.listModels()).filter((m) => m.task === "gen");
    return models.map((m) => ({
      id: m.id,
      name: m.name,
      vendor: m.vendor,
      category: m.category,
      family: m.family,
      license: { name: m.license.name, commercial: m.license.commercial },
      max_duration_s: m.max_duration_s,
      ready: m.status === "installed" || m.status === "loaded",
      supports: {
        lyrics: m.supports.lyrics,
        negative_prompt: m.supports.negative_prompt,
        extend: m.supports.extend,
        cover: m.supports.cover,
      },
      defaults: {
        duration_s: m.defaults.duration_s ?? 10,
        steps: m.defaults.steps ?? null,
        cfg: m.defaults.cfg ?? null,
      },
      description: m.description,
    }));
  }

  async enhanceLyrics(theme: string, style?: string | null): Promise<string> {
    return await this.llm.enhanceLyrics({ theme, style });
  }

  /** Best-effort: an unknown or omitted model id just means the rewrite falls
   *  back to generic guidance, not a failed enhance call. */
  private modelContext(modelId: string): ModelContext | null {
    try {
      // `describe()` rather than the adapter's own `spec`: the two model
      // classes have different spec types, and everything wanted here is on
      // the wire type they share.
      const info = this.models.get(modelId).describe();
      return {
        family: info.family,
        defaultSteps: info.defaults.steps ?? null,
        maxCfg: info.max_cfg ?? null,
      };
    } catch {
      return null;
    }
  }

  submitLlmEngineInstall(version?: string): Job {
    const active = this.jobs.findActive("download", "llm-engine");
    if (active !== null) return active;
    const runner = async (handle: JobHandle): Promise<Record<string, unknown>> => {
      handle.phase("installing", "Installing prompt-assistant engine");
      await this.llm.installEngine(version, (fraction, message) =>
        handle.progress(fraction, message, "installing"),
      );
      return { model: "llm-engine" };
    };
    return this.jobs.submit("download", { model: "llm-engine" }, runner);
  }

  submitLlmModelDownload(modelId: string): Job {
    if (!llmModelSpec(modelId)) {
      throw new ModelError(`Unknown prompt-assistant model '${modelId}'.`);
    }
    const jobModel = `llm:${modelId}`;
    const active = this.jobs.findActive("download", jobModel);
    if (active !== null) return active;
    const runner = async (handle: JobHandle): Promise<Record<string, unknown>> => {
      handle.phase("downloading", `Downloading ${modelId}`);
      await this.llm.downloadModel(modelId, (fraction, message) =>
        handle.progress(fraction, message, "downloading"),
      );
      return { model: jobModel };
    };
    return this.jobs.submit("download", { model: jobModel }, runner);
  }

  async deleteLlmModel(modelId: string): Promise<void> {
    await this.llm.deleteModel(modelId);
  }

  /* ------------------------------------------------------------ instruments */

  submitInstrumentDownload(id: string): Job {
    const manifest = instrumentManifest(id);
    if (!manifest) throw new ModelError(`Unknown instrument '${id}'.`);
    const jobModel = `instrument:${id}`;
    const active = this.jobs.findActive("download", jobModel);
    if (active !== null) return active;
    const runner = async (handle: JobHandle): Promise<Record<string, unknown>> => {
      handle.phase("downloading", `Downloading ${manifest.label} samples`);
      await this.instruments.install(id, (fraction, message) =>
        handle.progress(fraction, message, "downloading"),
      );
      return { model: jobModel };
    };
    return this.jobs.submit("download", { model: jobModel }, runner);
  }

  /* ------------------------------------------------------------------ image */

  async imageStatus(): Promise<ImageStatus> {
    return await this.image.status();
  }

  submitImageEngineInstall(version?: string): Job {
    const active = this.jobs.findActive("download", "image-engine");
    if (active !== null) return active;
    const runner = async (handle: JobHandle): Promise<Record<string, unknown>> => {
      handle.phase("installing", "Installing artwork engine");
      await this.image.installEngine(version, (fraction, message) =>
        handle.progress(fraction, message, "installing"),
      );
      return { model: "image-engine" };
    };
    return this.jobs.submit("download", { model: "image-engine" }, runner);
  }

  submitImageModelDownload(modelId: string): Job {
    if (!imageModelSpec(modelId)) throw new ModelError(`Unknown artwork model '${modelId}'.`);
    const jobModel = `image:${modelId}`;
    const active = this.jobs.findActive("download", jobModel);
    if (active !== null) return active;
    const runner = async (handle: JobHandle): Promise<Record<string, unknown>> => {
      handle.phase("downloading", `Downloading ${modelId}`);
      await this.image.downloadModel(modelId, (fraction, message) =>
        handle.progress(fraction, message, "downloading"),
      );
      return { model: jobModel };
    };
    return this.jobs.submit("download", { model: jobModel }, runner);
  }

  async deleteImageModel(modelId: string): Promise<void> {
    await this.image.deleteModel(modelId);
  }

  /**
   * Draw cover art for one sound and attach it, replacing any it already had.
   *
   * The old file is deleted only after the new one exists: a failed render
   * should leave the sound with the cover it had, not with none.
   */
  async generateSoundArtwork(soundId: string): Promise<Sound> {
    const sound = this.db.getSound(soundId);
    if (sound === null) throw new ModelError(`Sound '${soundId}' not found.`);
    const art = await this.image.generate({
      prompt: coverArtPrompt(sound),
      kind: "cover",
      // Same sound, same picture: the seed is the sound's own, so a redraw
      // after an edit changes the art for a reason rather than at random.
      seed: sound.seed ?? null,
    });
    const previous = this.db.setSoundArtwork(soundId, art.filename);
    if (previous) await this.image.deleteArtwork(previous);
    const updated = this.db.getSound(soundId);
    if (updated === null) throw new ModelError(`Sound '${soundId}' not found.`);
    return updated;
  }

  async clearSoundArtwork(soundId: string): Promise<void> {
    const previous = this.db.setSoundArtwork(soundId, null);
    if (previous) await this.image.deleteArtwork(previous);
  }

  async generateVoiceArtwork(voiceId: string): Promise<Voice> {
    const voice = this.db.getVoice(voiceId);
    if (voice === null) throw new ModelError(`Voice '${voiceId}' not found.`);
    const art = await this.image.generate({
      prompt: voiceAvatarPrompt(voice),
      kind: "avatar",
    });
    const previous = this.db.setVoiceArtwork(voiceId, art.filename);
    if (previous) await this.image.deleteArtwork(previous);
    const updated = this.db.getVoice(voiceId);
    if (updated === null) throw new ModelError(`Voice '${voiceId}' not found.`);
    return updated;
  }

  async clearVoiceArtwork(voiceId: string): Promise<void> {
    const previous = this.db.setVoiceArtwork(voiceId, null);
    if (previous) await this.image.deleteArtwork(previous);
  }

  /**
   * Queue cover art for a freshly generated music sound, if the user asked
   * for that.
   *
   * Deliberately fire-and-forget and deliberately *after* the generate job has
   * returned: the image engine wants the same VRAM the audio model is holding,
   * so this must never sit between the user and their audio. A failure is
   * logged and dropped — nobody should see a generation reported as failed
   * because a picture didn't render.
   */
  maybeQueueArtwork(sound: Sound): void {
    if (!this.config.settings.image_auto_artwork) return;
    if (this.config.settings.image_mode === "off") return;
    if (this.modelCategory(sound.model) !== "music") return;
    void this.generateSoundArtwork(sound.id).catch((exc) => {
      log.warning(`artwork for ${sound.id} failed: ${exc instanceof Error ? exc.message : exc}`);
    });
  }

  /** A model's category, or null if it isn't one we know. The catalog first,
   *  then the registry, which is the only place a custom endpoint is known. */
  private modelCategory(modelId: string): string | null {
    const fromCatalog = catalogById().get(modelId)?.category;
    if (fromCatalog) return fromCatalog;
    try {
      return this.models.get(modelId).describe().category;
    } catch {
      return null;
    }
  }

  /** Every audio.cpp model the adapter knows about, verified or not, with
   *  whether the user currently has it enabled — the UI's Enable Model toggle
   *  reads this list. */
  audiocppCatalog(): AudioCppCatalogEntry[] {
    const enabled = new Set(this.config.settings.enabled_audiocpp_models);
    // Weights on the shared disk enable a model everywhere — see
    // `adoptDownloadedModels`. The row has to agree with the list, or the
    // toggle reads "off" beside a model the picker is already offering.
    const onDisk = this.models.downloadedCatalogIds;
    const entry = (
      spec: (typeof MODELS)[number],
      alwaysOn: boolean,
      isEnabled: boolean,
    ): AudioCppCatalogEntry => ({
      source: spec.source,
      id: spec.id,
      name: spec.name,
      vendor: spec.vendor,
      description: spec.description,
      license: spec.license,
      verified: spec.verified,
      always_on: alwaysOn,
      enabled: isEnabled || onDisk.has(spec.id),
      on_disk: onDisk.has(spec.id),
      category: spec.category,
    });
    // The user's own entries are always-on for the same reason they carry no
    // Settings toggle: putting one in custom.json is the decision. They come
    // last and shadow a built-in of the same id, matching `modelSpecs()`.
    const custom = userModelSpecs();
    const shadowed = new Set(custom.map((s) => s.id));
    return [
      ...MODELS.filter((s) => !shadowed.has(s.id)).map((spec) => entry(spec, true, true)),
      ...CATALOG_EXTRA.filter((s) => !shadowed.has(s.id)).map((spec) =>
        entry(spec, false, enabled.has(spec.id)),
      ),
      ...custom.map((spec) => entry(spec, true, true)),
    ];
  }

  /**
   * Move any weights still in the pre-0.2 per-model-id layout into audio.cpp's.
   *
   * Runs once at startup and is idempotent. Failures are logged rather than
   * raised: the worst case is one model reading as not-downloaded, which the
   * Download button fixes, and that is much better than refusing to start.
   */
  /**
   * Put every already-downloaded model back in the list, whatever profile
   * ticked it.
   *
   * Weights live under the install root, shared by every profile; the enable
   * list lives in each profile's own settings.json. That split is right for
   * both — nobody wants a second copy of ten gigabytes, and nobody wants one
   * profile's model choices imposed on another — but it left a gap: a model
   * downloaded in profile A read as missing in profile B, with a toggle
   * offering to "enable" something already sitting on the disk.
   *
   * Presence on disk is therefore its own opt-in, applied on top of the
   * profile's list rather than written into it. Nothing is persisted here, so
   * this stays true by construction rather than by remembering to sync a file.
   */
  async adoptDownloadedModels(): Promise<void> {
    try {
      const adopted = await this.models.adoptDownloaded();
      if (adopted.length) {
        log.info(
          `audio.cpp models: ${adopted.length} already downloaded on this machine, ` +
            `enabled for this profile (${adopted.join(", ")})`,
        );
      }
    } catch (exc) {
      log.warning(
        `could not check which models are downloaded: ${exc instanceof Error ? exc.message : exc}`,
      );
    }
  }

  async migrateAudiocppLayout(): Promise<void> {
    try {
      // The whole catalog, not just the enabled models: a user who downloaded
      // an extra and later switched it off still has its weights on disk, and
      // leaving those behind in the old layout would strand them.
      const result = await migrateLayout(this.models.audiocppRoot, catalog());
      if (result.moved.length) {
        log.info(
          `audio.cpp weights: moved ${result.moved.length} package(s) into the shared layout ` +
            `(${result.moved.join(", ")})`,
        );
      }
      for (const f of result.failed) {
        log.warning(`audio.cpp weights: could not move ${f.id} — ${f.error}`);
      }
    } catch (exc) {
      log.warning(`audio.cpp weights: layout migration skipped — ${String(exc)}`);
    }
  }

  /**
   * Which audio.cpp binary is in force, and where its weights live.
   *
   * The information existed only in `mirli model status audiocpp` before
   * this — so a user whose binary resolved via MIRLI_AUDIOCPP_BIN or PATH
   * had no way to see in the app which one won, or what backend it picked.
   */
  async audiocppRuntime(): Promise<AudioCppRuntimeStatus> {
    const engine = await audiocppBinary.status();
    // The one GitHub request this makes goes under the update check's switch:
    // off there means off here (docs/PRIVACY.md). Only a managed runtime is
    // ours to update, so nothing is asked for anyone else's.
    const latest =
      engine.source === "managed" && this.updates.status().enabled
        ? await audiocppBinary.latestReleaseTag()
        : null;
    const current = engine.runtime_version ?? normalizeVersion(engine.version);
    const outdated: string[] = [];
    for (const info of await this.models.listInfo()) {
      // Downloaded and held back only by the runtime's age.
      if (info.runtime_outdated && info.status === "needs_runtime") outdated.push(info.id);
    }
    return {
      mode: this.config.settings.audiocpp_mode,
      engine,
      models_dir: this.models.audiocppRoot,
      models_dir_default: join(this.config.paths.models, "audiocpp"),
      install_job_id:
        this.audiocppInstall?.jobId ?? this.jobs.findActive("download", "audiocpp-engine")?.id ?? null,
      env_override: audiocppBinary.binaryOverride(),
      latest_version: latest,
      update_available:
        latest !== null && current !== null && parseVersion(latest) !== null && compareVersions(latest, current) > 0,
      outdated_models: outdated,
    };
  }

  /** Go back to the runtime version an update replaced. */
  async rollbackAudiocppEngine(): Promise<AudioCppRuntimeStatus> {
    await audiocppBinary.rollback();
    this.models.runtime.binaryChanged();
    return await this.audiocppRuntime();
  }

  /**
   * Install the runtime on its own (Models, Settings, `mirli model install
   * audiocpp` over HTTP). With no version or backend asked for, an install
   * already running (one a model download started, say) is the answer: the
   * caller follows that job rather than queueing a second one.
   */
  submitAudiocppEngineInstall(version?: string, backend?: string): Job {
    const active = this.jobs.findActive("download", "audiocpp-engine");
    if (active !== null) return active;
    if (version === undefined && backend === undefined && this.audiocppInstall) {
      const running = this.jobs.get(this.audiocppInstall.jobId);
      if (running && (running.status === "queued" || running.status === "running")) return running;
    }
    const runner = async (handle: JobHandle): Promise<Record<string, unknown>> => {
      await this.installAudiocppEngine(handle, version, backend);
      return { model: "audiocpp-engine" };
    };
    return this.jobs.submit("download", { model: "audiocpp-engine" }, runner);
  }

  /**
   * Before an audio.cpp model's download: install the runtime when none is
   * found. Does nothing for other models, when a runtime resolves, or when
   * MIRLI_AUDIOCPP_BIN is set. That variable outranks any install, so a copy
   * would never be used, and the download goes on to `requireDeps`, which
   * names the variable as what to fix.
   */
  private async ensureAudiocppEngineFor(modelId: string, handle: JobHandle): Promise<void> {
    const model = this.models.get(modelId);
    if (!(model instanceof AudioCppModel)) return;
    if (audiocppBinary.binaryOverride() !== null) return;
    const binary = await audiocppBinary.findBinary();
    if (binary === null) {
      await this.installAudiocppEngine(handle);
      return;
    }
    // A managed runtime older than this model: update it on the way, the same
    // as installing a missing one. A copy on PATH is the user's, so the
    // download goes ahead and the model reports what to update.
    if (audiocppBinary.isManagedPath(binary) && !(await model.depsInstalled())) {
      await this.installAudiocppEngine(handle);
    }
  }

  /**
   * The one-time download calls need (calls/bundledWorker.ts): engines and
   * models that aren't on this machine yet. One job, however often it's asked for.
   */
  submitCallsSetup(
    setup: (
      progress: (fraction: number, message: string) => void,
      installAudiocpp: () => Promise<void>,
    ) => Promise<void>,
  ): Job {
    const active = this.jobs.findActive("download", CALLS_SETUP);
    if (active !== null) return active;
    return this.jobs.submit("download", { model: CALLS_SETUP }, async (handle) => {
      handle.phase("downloading", "Setting up calls");
      await setup(
        (fraction, message) => handle.progress(fraction, message, "downloading"),
        () => this.installAudiocppEngine(handle),
      );
      return { model: CALLS_SETUP };
    });
  }

  /**
   * One audio.cpp install at a time. A job that finds another install running
   * waits for it, then stops there if that left a runtime and it asked for no
   * particular version or backend; otherwise it installs.
   */
  private async installAudiocppEngine(
    handle: JobHandle,
    version?: string,
    backend?: string,
  ): Promise<void> {
    const specific = version !== undefined || backend !== undefined;
    while (this.audiocppInstall) {
      handle.phase("installing", "Waiting for the audio.cpp runtime install to finish");
      await this.audiocppInstall.done.catch(() => undefined);
      handle.checkCancelled();
      // Checked again after the await: another waiter may have started the
      // next install in the meantime, and the loop then waits for that one.
      if (!this.audiocppInstall && !specific && (await audiocppBinary.findBinary()) !== null) return;
    }
    handle.phase("installing", "Installing the audio.cpp runtime");
    const done = audiocppBinary.install(
      version ?? audiocppBinary.DEFAULT_VERSION,
      backend ?? null,
      (fraction, message) => handle.progress(fraction, message, "installing"),
      handle.signal,
    ).catch((exc: unknown) => {
      throw handle.cancelled ? new CancelledJob() : exc;
    });
    const entry = { done, jobId: handle.job.id };
    this.audiocppInstall = entry;
    try {
      await done;
      // The running audiocpp_server is the old binary: the next request
      // starts the new one.
      this.models.runtime.binaryChanged();
    } finally {
      if (this.audiocppInstall === entry) this.audiocppInstall = null;
    }
  }

  /* ------------------------------------------------------------------- mcp */

  /** Everything the Agents page needs in one call. `tools` comes from the
   *  mounted MCP server (the API layer has it; the service doesn't). */
  mcpStatus(baseUrl: string, tools: McpToolInfo[]): McpStatus {
    const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const totals = this.db.mcpCallTotals(since24h);
    for (const t of tools) t.calls = totals.per_tool[t.name] ?? 0;
    const clients = this.db.mcpClients(this.telemetry.activeSince());
    const running = this.telemetry.running();
    const sessions = new Set(running.map((c) => c.session_id).filter(Boolean));
    return {
      endpoint: `${trimTrailingSlashes(baseUrl)}/mcp`,
      // The absolute path to this install's own bridge, not a name.
      //
      // `npx mirli-mcp` cannot work: the package is private and named
      // @soundbox/server, so nothing resolves from the registry. npm does link
      // the bin, but only into the checkout's own node_modules/.bin, which is
      // not on the PATH an MCP client spawns with — so a bare `mirli-mcp`
      // fails too, and fails as "command not found" with nothing to go on.
      // Printing the resolved path means the copy button yields a line that
      // works on the machine reading it.
      //
      // Always the dist build. Under `npm run dev` this file is running from
      // src through tsx, but the bridge a client spawns is plain node, which
      // cannot execute the TypeScript sitting next to it.
      stdio_command: `node ${resolve(import.meta.dirname, "..", "dist", "mcp", "stdio.js")}`,
      server_name: "mirli",
      server_version: VERSION,
      tools,
      clients,
      calls_total: totals.calls,
      errors_total: totals.errors,
      sounds_total: this.db.countSoundsBySource().mcp ?? 0,
      calls_24h: totals.calls_24h,
      last_call_at: totals.last_call_at,
      active_sessions: sessions.size,
      otel: this.telemetry.otel.status,
      skills: skillsMod.listSkills(),
      skill_targets: skillsMod.targets(),
    };
  }

  /* ------------------------------------------------------------------ logs */

  /**
   * Last `lines` of the persistent log file, oldest first.
   *
   * Cheap and best-effort: no log file yet (e.g. logging to file disabled, or
   * nothing written) just means an empty list, not an error — this backs an
   * optional debugging endpoint, not a contract.
   */
  tailLog(lines = 200): string[] {
    // The entry point records the file it actually opened; each server instance
    // has its own so a sidecar's lines don't interleave with ours.
    const envPath = envVar("MIRLI_LOG_FILE");
    const path = envPath ? envPath : join(this.config.paths.root, "soundbox.log");
    let text: string;
    try {
      text = readFileSync(path, "utf-8");
    } catch {
      return [];
    }
    const all = text.split("\n");
    if (all.length && all[all.length - 1] === "") all.pop();
    return all.slice(-lines);
  }
}

/** Match Python's `round(x, 3)` closely enough for a duration in seconds. */
function round3(value: number): number {
  return Math.round(value * 1e3) / 1e3;
}

/** `Path.unlink(missing_ok=True)`: a file already gone is not a failure. */
async function unlinkQuiet(path: string): Promise<void> {
  try {
    await unlink(path);
  } catch {
    /* already gone */
  }
}

/**
 * A model's own built-in voice named directly, without a saved Voice for it:
 * `builtin:<name>` in a `voice_id`, where the name is one of the model's
 * `voice_ids`. Saved voices have UUID ids, so the two cannot collide. The
 * OpenAI-compatible routes use it so a client can ask for a model's voice by
 * name; a sound read this way records no voice, since there is no row to
 * point at.
 */
export const BUILTIN_VOICE_PREFIX = "builtin:";

/** The saved Voice a `voice_id` names, or null for none or a `builtin:` one. */
function savedVoiceId(voiceId: string | null | undefined): string | null {
  return voiceId && !voiceId.startsWith(BUILTIN_VOICE_PREFIX) ? voiceId : null;
}

/** One item of `MirliService.speakStream`. */
export type SpeakStreamEvent =
  | { kind: "start"; sampleRate: number; channels: number }
  | { kind: "audio"; pcm: Buffer; frames: number }
  | {
      kind: "done";
      durationS: number;
      ttftMs: number | null;
      modelTtftMs: number | null;
      soundId: string | null;
    };

/** Channels-first float audio → interleaved little-endian 16-bit PCM. */
export function toPcm16(audio: dsp.Audio): Buffer {
  const channels = audio.length;
  const frames = channels ? audio[0]!.length : 0;
  const out = Buffer.allocUnsafe(frames * channels * 2);
  let o = 0;
  for (let f = 0; f < frames; f++) {
    for (let c = 0; c < channels; c++) {
      const v = Math.max(-1, Math.min(1, audio[c]![f]!));
      out.writeInt16LE(Math.round(v < 0 ? v * 0x8000 : v * 0x7fff), o);
      o += 2;
    }
  }
  return out;
}

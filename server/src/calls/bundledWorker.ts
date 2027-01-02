/**
 * The voice worker Mirli runs itself.
 *
 * The Windows installer carries `live/voice` beside the server
 * (scripts/desktop-stage.mjs). This finds that copy, fetches what it needs once
 * (up to about 6 GB of models plus the engines, too much for an installer),
 * starts it when a call is placed, and stops it when nobody has called for a
 * while, because it holds about 8.5 GB of VRAM.
 *
 * A worker someone started themselves wins: if one answers it is used and left
 * alone, and setting MIRLI_CALL_VOICE_URL turns all of this off.
 */

import { type ChildProcess, spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { stat } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { MODEL_HEADROOM_BYTES, TransferRate, downloadToFile, retryLine } from "../download.js";
import { getLogger } from "../logging.js";
import { gpuBackend } from "../models/audiocpp.js";
import { Hub, type HubEndpoint, HUB_ORIGIN } from "../models/hub.js";
import { findBinary } from "../models/audiocppBinary.js";
import { findServerBinary } from "../models/audiocppRuntime.js";
import * as llama from "../models/llamaServerBinary.js";
import { downloadWeights, llmModelSpec, weightsPath } from "../models/llmCatalog.js";
import { WorkerError } from "./workers.js";

const log = getLogger("mirli.calls");

/** Laid out like the repo in both a checkout and an installed app. */
const WORKER_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "live", "voice");

/** Loading three engines takes 10 to 25 s, longer the first time off a slow disk. */
const START_TIMEOUT_MS = 120_000;
const STOP_GRACE_MS = 5_000;
const LLM_ID = "qwen3-1.7b";

const GGUF = "https://huggingface.co/audio-cpp/audio.cpp-gguf/resolve/32c1ce1fea57a513eb9386aa62408d47b1cf7ab2/";

/** The same files, at the same paths, as `npm run setup` in live/voice. */
export const WEIGHTS = [
  {
    path: "VoxCPM2-GGUF/voxcpm2-q8_0.gguf",
    url: `${GGUF}VoxCPM2-GGUF/voxcpm2-q8_0.gguf`,
    bytes: 2_955_007_488,
    sha256: "8df1faf274e1bdeedef1fd9ddd6aba6632536f66f2e080991d2352af35ceef72",
  },
  {
    path: "Nemotron-3.5-ASR-Streaming-0.6B-GGUF/nemotron-3.5-asr-streaming-0.6b-q8_0.gguf",
    url: `${GGUF}Nemotron-3.5-ASR-Streaming-0.6B-GGUF/nemotron-3.5-asr-streaming-0.6b-q8_0.gguf`,
    bytes: 930_625_888,
    sha256: "c58b62c1bdd6c5d7b14b08126c5bd16c1289fee6e0d6ac0761dbd3aa6d714935",
  },
  {
    path: "silero_vad.onnx",
    url: "https://github.com/snakers4/silero-vad/raw/v5.1.2/src/silero_vad/data/silero_vad.onnx",
    bytes: 2_327_524,
    sha256: "2623a2953f6ff3d2c1e61740c6cdb7168133479b267dfef114a4a3cc5bdd788f",
  },
] as const;

/**
 * absent: no worker came with this Mirli (or MIRLI_CALL_VOICE_URL names another).
 * unsupported: there is one, but it needs Windows and an NVIDIA GPU.
 * needs_setup: something is still to be downloaded. stopped: ready; a call starts it.
 */
export type WorkerState = "absent" | "unsupported" | "needs_setup" | "stopped" | "starting" | "running";

export interface BundledStatus {
  state: WorkerState;
  /** Model bytes still to download; the engines' sizes aren't known ahead. */
  download_bytes: number;
  /** Why the last start failed, until one works. */
  error: string | null;
}

interface Piece {
  bytes: number;
  fetch: (progress: (fraction: number, message: string) => void) => Promise<unknown>;
}

export interface BundledWorkerOptions {
  voiceUrl: string;
  secret: string;
  /** Read at each start: a profile or settings change moves these. */
  paths: () => { root: string; sounds: string; models: string };
  hfToken: () => string | null;
  /** The Hugging Face mirror in Settings or HF_ENDPOINT, if any. */
  hubEndpoint?: () => HubEndpoint | null;
  dir?: string;
  env?: NodeJS.ProcessEnv;
  platform?: NodeJS.Platform;
  /** Whether the machine can run it. Injected by tests. */
  hasCuda?: () => boolean;
  /** What is missing. Injected by tests. */
  missing?: () => Promise<Piece[]>;
  startTimeoutMs?: number;
}

const isFile = (path: string) => stat(path).then((s) => s.isFile(), () => false);

export class BundledWorker {
  private proc: ChildProcess | null = null;
  private starting: Promise<void> | null = null;
  private lastError: string | null = null;
  private lastUsed = Date.now();
  private readonly dir: string;
  private readonly env: NodeJS.ProcessEnv;

  constructor(private readonly opts: BundledWorkerOptions) {
    this.dir = opts.dir ?? WORKER_DIR;
    this.env = opts.env ?? process.env;
  }

  /** The worker's own rule for its folder (live/voice/lib/config.mjs), so a setup made from source is reused. */
  private get liveDir(): string {
    const spike = join(homedir(), ".mirli-spike");
    return this.env.MIRLI_LIVE_DIR ?? this.env.SPIKE_DIR ?? (existsSync(spike) ? spike : join(homedir(), ".mirli-live"));
  }

  private get modelsDir(): string {
    return this.env.SPIKE_MODELS_DIR ?? join(this.liveDir, "models");
  }

  private get support(): "absent" | "unsupported" | "ok" {
    // A checkout has the folder too; without its packages it can't run.
    if (this.env.MIRLI_CALL_VOICE_URL || !existsSync(join(this.dir, "node_modules", "ws"))) return "absent";
    const cuda = this.opts.hasCuda ?? (() => gpuBackend() === "cuda");
    return (this.opts.platform ?? process.platform) === "win32" && cuda() ? "ok" : "unsupported";
  }

  private async missing(installAudiocpp?: () => Promise<void>): Promise<Piece[]> {
    if (this.opts.missing) return this.opts.missing();
    const out: Piece[] = [];
    if ((await findServerBinary()) === null) {
      out.push({
        bytes: 0,
        fetch: async () => {
          await installAudiocpp?.();
          if ((await findServerBinary()) === null) {
            throw new Error("The audio.cpp runtime in use has no audiocpp_server, which calls need. Update it in Settings, or unset MIRLI_AUDIOCPP_BIN.");
          }
        },
      });
    }
    for (const w of WEIGHTS) {
      const dest = join(this.modelsDir, w.path);
      if (await isFile(dest)) continue;
      out.push({
        bytes: w.bytes,
        fetch: async (progress) => {
          const rate = new TransferRate();
          let fraction = 0;
          // No token: these files are public. The pinned hash holds for a mirror too.
          const hub = w.url.startsWith(`${HUB_ORIGIN}/`) ? new Hub(this.opts.hubEndpoint?.() ?? null, null) : null;
          const url = hub ? w.url.replace(HUB_ORIGIN, hub.origin) : w.url;
          await downloadToFile(url, dest, {
            fetch: hub?.fetch,
            expectedBytes: w.bytes,
            expectedSha256: w.sha256,
            headroomBytes: MODEL_HEADROOM_BYTES,
            onRetry: (n) => progress(fraction, retryLine(n)),
            onProgress: (done, total) => progress((fraction = total ? done / total : 0), rate.line(done, total)),
          });
        },
      });
    }
    // LLM_PROVIDER=claude or openai brings its own model.
    if ((this.env.LLM_PROVIDER ?? "local") === "local") {
      if (!this.env.LLAMA_SERVER_BIN && (await llama.findBinary()) === null) {
        out.push({ bytes: 0, fetch: (progress) => llama.install(undefined, null, progress) });
      }
      const spec = llmModelSpec(LLM_ID)!;
      const models = this.opts.paths().models;
      if (!this.env.LLM_GGUF && !(await isFile(weightsPath(models, spec)))) {
        out.push({ bytes: spec.size_bytes, fetch: (progress) => downloadWeights(models, spec, this.opts.hfToken(), progress, this.opts.hubEndpoint?.() ?? null) });
      }
    }
    return out;
  }

  async status(): Promise<BundledStatus> {
    const base = { download_bytes: 0, error: this.lastError };
    const support = this.support;
    if (support !== "ok") return { ...base, state: support };
    if (this.starting) return { ...base, state: "starting" };
    if (this.proc) return { ...base, state: "running" };
    const missing = await this.missing();
    if (!missing.length) return { ...base, state: "stopped" };
    return { ...base, state: "needs_setup", download_bytes: missing.reduce((n, p) => n + p.bytes, 0) };
  }

  /** Download whatever is missing. Files already there, from a setup by hand or a half-finished one, are kept. */
  async setup(progress: (fraction: number, message: string) => void, installAudiocpp: () => Promise<void>): Promise<void> {
    if (this.support !== "ok") throw new Error("Calls need Windows and an NVIDIA GPU.");
    const pieces = await this.missing(installAudiocpp);
    for (const [i, piece] of pieces.entries()) {
      const step = `${i + 1} of ${pieces.length}`;
      progress(i / pieces.length, step);
      await piece.fetch((f, message) => progress((i + Math.min(1, f)) / pieces.length, `${step} · ${message}`));
    }
    this.lastError = null;
  }

  /** Make sure a worker answers, starting ours if it can. Callers that start together share one start. */
  async ensureRunning(): Promise<void> {
    this.lastUsed = Date.now();
    if (this.starting) return this.starting;
    if (await this.answers()) return;
    if (this.starting) return this.starting;
    if (this.support !== "ok") return; // the caller's own request then says the worker isn't there
    const start = this.start().finally(() => { this.starting = null; });
    this.starting = start;
    return start;
  }

  private answers(): Promise<boolean> {
    return fetch(`${this.opts.voiceUrl}/readyz`, { signal: AbortSignal.timeout(1500) }).then((r) => r.ok, () => false);
  }

  private async start(): Promise<void> {
    if ((await this.missing()).length) throw new WorkerError(409, "Calls aren't set up yet. Open Calls in Mirli and press Set up calls.");
    if (this.proc) await this.stop(); // alive but not answering
    const { root, sounds, models } = this.opts.paths();
    const env: NodeJS.ProcessEnv = {
      ...this.env,
      MIRLI_LIVE_PORT: new URL(this.opts.voiceUrl).port,
      MIRLI_LIVE_DIR: this.liveDir,
      MIRLI_DATA_DIR: root,
      MIRLI_SOUNDS_DIR: sounds,
      MIRLI_CALL_SECRET: this.opts.secret,
      MIRLI_AUDIOCPP_BIN: (await findBinary()) ?? "",
      MIRLI_AUDIOCPP_BACKEND: "cuda",
      LLAMA_SERVER_BIN: this.env.LLAMA_SERVER_BIN ?? (await llama.findBinary()) ?? "",
      LLM_GGUF: this.env.LLM_GGUF ?? weightsPath(models, llmModelSpec(LLM_ID)!),
      SPIKE_RUN_LOG: "off", // no transcript of people's calls on disk
    };
    const tail: string[] = [];
    // The IPC channel is how it is stopped: see the top of live/voice/server.mjs.
    const proc = spawn(process.execPath, ["server.mjs"], { cwd: this.dir, env, windowsHide: true, stdio: ["ignore", "pipe", "pipe", "ipc"] });
    this.proc = proc;
    let gone: string | null = null;
    const onOut = (b: Buffer) => {
      for (const line of b.toString().split(/\r?\n/).filter(Boolean)) {
        log.info(`worker: ${line}`);
        tail.push(line);
        if (tail.length > 30) tail.shift();
      }
    };
    proc.stdout!.on("data", onOut);
    proc.stderr!.on("data", onOut);
    const left = (why: string) => {
      gone ??= why;
      if (this.proc === proc) this.proc = null;
    };
    proc.on("error", (e) => left(e.message));
    proc.on("exit", (code) => left(`exit code ${code}`));

    const deadline = Date.now() + (this.opts.startTimeoutMs ?? START_TIMEOUT_MS);
    while (!gone && Date.now() < deadline) {
      if (await this.answers()) {
        this.lastError = null;
        this.lastUsed = Date.now();
        return;
      }
      await new Promise((r) => setTimeout(r, 300));
    }
    if (!gone) await this.stop();
    const why = tail.find((l) => /error|memory|missing|not found/i.test(l)) ?? gone ?? "it took too long";
    this.lastError = `The voice worker didn't start: ${why}`.slice(0, 400);
    log.warning(`${this.lastError}\n${tail.join("\n")}`);
    throw new WorkerError(503, this.lastError);
  }

  touch(): void {
    this.lastUsed = Date.now();
  }

  /** Give the VRAM back after `minutes` without a call. 0 keeps it running, as for every other engine. */
  async maybeAutoStop(minutes: number): Promise<boolean> {
    if (!this.proc || this.starting || minutes <= 0 || Date.now() - this.lastUsed < minutes * 60_000) return false;
    await this.stop();
    return true;
  }

  async stop(): Promise<void> {
    const proc = this.proc;
    this.proc = null;
    if (!proc || proc.exitCode !== null) return;
    await new Promise<void>((resolve) => {
      const force = setTimeout(() => { proc.kill(); resolve(); }, STOP_GRACE_MS);
      proc.once("exit", () => { clearTimeout(force); resolve(); });
      if (proc.connected) proc.disconnect();
      else proc.kill();
    });
  }
}

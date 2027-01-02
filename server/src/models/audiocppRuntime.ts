/**
 * Lifecycle of the managed `audiocpp_server` child process.
 *
 * Mirli has always shipped this binary — it comes down in the same release
 * archive as `audiocpp_cli` — and never run it. That left Mirli
 * reimplementing, in TypeScript, work the runtime already does natively:
 * resolving which Hugging Face files a package needs, fetching them, and
 * deciding whether a package on disk counts as installed. Two implementations
 * of one job, and they disagreed — weights installed by a standalone audio.cpp
 * were invisible to Mirli and vice versa, because each looked for its own
 * bookkeeping.
 *
 * It now runs inference too. A one-shot `audiocpp_cli` reloaded the model on
 * every single generation: measured against Stable Audio Small, ~8.5s of a
 * ~8.8s invocation was process startup and model load, and the same request
 * against a resident model came back in ~190ms. The CLI path survives as the
 * fallback for an install whose binary has no management endpoints.
 *
 * The awkward corner is cancellation. audio.cpp exposes no per-request cancel,
 * so stopping a generation means killing the process running it — which takes
 * the resident model down with it and makes the next request pay the load
 * again. That trade is deliberate: cancelling is occasional, and the reload
 * was being paid every time.
 *
 * Modelled closely on `llm/runtime.ts`, which does the same dance for
 * llama-server. The differences are all in what makes this one *optional*:
 * the management endpoints are an opt-in build flag upstream
 * (`-DAUDIOCPP_BUILD_NATIVE_MODEL_MANAGER=ON`), and a user pointing
 * MIRLI_AUDIOCPP_BIN at their own build may well have a binary without
 * them — or no `audiocpp_server` beside it at all. Every entry point here can
 * answer "not available", and the caller falls back to the legacy downloader.
 */

import { type ChildProcessByStdio, spawn } from "node:child_process";
import { constants as fsConstants } from "node:fs";
import { access, readdir, rm, stat } from "node:fs/promises";
import { createServer } from "node:net";
import { dirname, join } from "node:path";
import type { Readable } from "node:stream";

import {
  assertDiskSpace,
  freeBytesAt,
  MODEL_HEADROOM_BYTES,
  TransferRate,
  type FreeBytesFn,
} from "../download.js";
import { EngineFault, LostConnection, CancelledJob, ModelError, RenderTimeout } from "../errors.js";
import { sseData } from "../audio/sse.js";
import { findBinary } from "./audiocppBinary.js";
import { withEspeakEnv } from "./espeak.js";
import { localFetch } from "./localFetch.js";

type ServerProcess = ChildProcessByStdio<null, Readable, Readable>;

export const SERVER_NAME =
  process.platform === "win32" ? "audiocpp_server.exe" : "audiocpp_server";

const HEALTH_TIMEOUT_MS = 60_000;
const HEALTH_POLL_MS = 250;
/** Management calls are metadata-sized; a download's own progress is polled
 *  separately, so nothing here should ever take long. */
const CALL_TIMEOUT_MS = 30_000;

async function freePort(): Promise<number> {
  return await new Promise((resolve, reject) => {
    const srv = createServer();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const address = srv.address();
      const port = typeof address === "object" && address ? address.port : null;
      srv.close(() => (port ? resolve(port) : reject(new Error("could not allocate a port"))));
    });
  });
}

async function isFile(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isFile();
  } catch {
    return false;
  }
}

/**
 * The `audiocpp_server` that belongs to the `audiocpp_cli` we resolved.
 *
 * Deliberately a sibling lookup rather than its own PATH search: the two
 * binaries share a release archive and a set of runtime DLLs, so pairing a
 * managed CLI with some other server found on PATH could mix versions whose
 * model_specs disagree.
 */
export async function findServerBinary(): Promise<string | null> {
  const cli = await findBinary();
  if (cli === null) return null;
  const candidate = join(dirname(cli), SERVER_NAME);
  if (!(await isFile(candidate))) return null;
  try {
    await access(candidate, fsConstants.X_OK);
  } catch {
    return null;
  }
  return candidate;
}

/** Why management is unavailable, in words a user could act on. */
export type UnavailableReason = "no-binary" | "no-server" | "no-management";

export interface ManagementCapability {
  available: boolean;
  reason: UnavailableReason | null;
  serverPath: string | null;
}

interface RunningServer {
  proc: ServerProcess;
  baseUrl: string;
  binaryPath: string;
  modelsRoot: string;
  backend: string | null;
  /** The last lines the process printed since the current request began. */
  stderrTail: string[];
  /** How the process ended, once it has. */
  exited: { code: number | null; signal: string | null } | null;
  /** Model ids loaded into *this* process. A replacement process starts with
   *  none, however many were resident in the one it replaced. */
  resident: Set<string>;
}

interface Health {
  status?: string;
  backend?: string;
  ui_management?: boolean;
}

/**
 * `GET /v1/ui/models/install-status?id=…`, verbatim.
 *
 * `state` runs idle → queued → … → cancelled, but the state names are not the
 * reliable part: `exit_code` stays -1 until the job finishes and is then 0 for
 * success, which is what this code keys off. A failed install reports state
 * "cancelled" with the real reason in `message`.
 */
export interface InstallStatus {
  id: string;
  state: string;
  message: string;
  exit_code: number;
  downloaded_bytes: number;
  total_bytes: number;
  progress_percent: number;
  started_at_ms: number;
  finished_at_ms: number;
}

const INSTALL_POLL_MS = 700;
/** How often a download may be handed to a new process before it is given up. */
const MAX_INSTALL_MOVES = 5;
/** Loading a multi-GB package off a cold disk is slow; this is not a request. */
const LOAD_TIMEOUT_MS = 10 * 60_000;
/** One render, through the server or the CLI. */
export const GENERATE_TIMEOUT_S = 1800;
/** How often an in-flight generation checks whether the job was cancelled. */
const CANCEL_POLL_MS = 250;

/** Just enough of `ProgressFn` to notice a cancellation, without importing it. */
export interface ProgressLike {
  handle?: { cancelled: boolean };
}

/** One item from `streamTask`: an event's audio as it arrives, then the end. */
export type StreamTaskEvent =
  | { kind: "audio"; audio: string | null; isFinal: boolean }
  | { kind: "done"; ttftMs: number | null };

/** One item from `streamSpeech`: raw interleaved s16le PCM, then the end. */
export type StreamSpeechEvent =
  | { kind: "pcm"; pcm: Buffer }
  | { kind: "done"; ttftMs: number | null };

/** One audio artifact from `/v1/tasks/run` — `audio` is a base64 WAV. */
export interface TaskAudio {
  id?: string;
  audio: string;
  sample_rate?: number;
  channels?: number;
}

/**
 * A task response.
 *
 * Single-output tasks answer with `audio` at the top level; separation answers
 * with `named_audio_outputs` and no top-level audio, one entry per stem, named
 * by whatever the loader produced rather than a fixed vocals/drums/bass/other.
 */
export interface TaskResult {
  audio?: string;
  sample_rate?: number;
  channels?: number;
  named_audio_outputs?: TaskAudio[];
  /** Speech recognition answers with text instead of audio. */
  text?: string;
  language?: string;
  segments?: unknown;
  timing?: Record<string, number>;
}

/** Pull the human part out of audio.cpp's `{"error":{"message":…}}` body. */
function extractError(text: string): string {
  try {
    const parsed = JSON.parse(text) as { error?: { message?: string } };
    if (parsed.error?.message) return parsed.error.message;
  } catch {
    // Not JSON — the raw body is the best we have.
  }
  return text.slice(0, 400);
}

/**
 * What the process printed, when a request failed for lack of memory.
 *
 * The reply names only the part that failed ("failed to allocate VibeVoice
 * decoder prefill graph"). Which memory ran out is in the log.
 */
function memoryNote(server: RunningServer | null, reply: string): string {
  if (!/alloc|memory/i.test(reply)) return "";
  const where = server?.backend && server.backend !== "cpu" ? `GPU (${server.backend})` : "processor";
  return [`\n\nRunning on the ${where}.`, ...(server?.stderrTail?.slice(-8) ?? [])].join("\n");
}

export class AudioCppRuntime {
  /** How free disk space is measured before a package install. Replaced by
   *  tests. */
  freeBytes: FreeBytesFn = freeBytesAt;
  /** How long one render may take. Replaced by tests. */
  runTimeoutS = GENERATE_TIMEOUT_S;
  /** How long to wait for a process to be reported dead after its connection
   *  dropped: a few seconds when Windows is writing a crash report. Replaced
   *  by tests. */
  exitWaitMs = 3_000;
  private running: RunningServer | null = null;
  private starting: Promise<RunningServer | null> | null = null;
  private lastUsed = Date.now();
  /** Cached negative result, so a machine without management doesn't pay a
   *  spawn-and-time-out on every status refresh. Cleared by `reconfigure()`. */
  private unavailable: UnavailableReason | null = null;
  /** Renders and reads the running process is working on. While there are any
   *  it is neither stopped as idle nor replaced. */
  private working = 0;
  /** Downloads it is working on. They only keep it from being stopped as idle:
   *  one goes on in the process that replaces it. */
  private installing = 0;
  /** The partial folders known to belong to each download not seen to finish.
   *  A process that is killed leaves its own behind. */
  private partial = new Map<string, Set<string>>();
  /** How long a partial folder must hold still before it is removed. Replaced
   *  by tests. */
  partialStillMs = 5_000;
  /** Set by `binaryChanged()`: the running process is an older binary. */
  private stale = false;

  /**
   * Forget what we learned about the binary.
   *
   * Called when the mode or the models root changes: the user may have just
   * pointed us at a different audio.cpp, and the running process is bound to
   * the old one's root.
   */
  async reconfigure(): Promise<void> {
    this.unavailable = null;
    await this.stop();
  }

  /**
   * The runtime was updated (or rolled back). Unlike `reconfigure()` this does
   * not stop the server on the spot: a render in progress finishes on the old
   * binary, and the next request starts the new one. Resident models reload
   * themselves there, the same as after an idle stop.
   */
  binaryChanged(): void {
    this.unavailable = null;
    this.stale = true;
  }

  async capability(): Promise<ManagementCapability> {
    if (this.unavailable !== null) {
      return { available: false, reason: this.unavailable, serverPath: null };
    }
    if ((await findBinary()) === null) {
      return { available: false, reason: "no-binary", serverPath: null };
    }
    const server = await findServerBinary();
    if (server === null) {
      return { available: false, reason: "no-server", serverPath: null };
    }
    return { available: true, reason: null, serverPath: server };
  }

  get isRunning(): boolean {
    return this.running !== null;
  }

  touch(): void {
    this.lastUsed = Date.now();
  }

  /**
   * Base URL of a server serving `modelsRoot`, starting one if needed.
   *
   * Returns null rather than throwing when management simply isn't available
   * on this install — that is an expected configuration, not a failure, and
   * every caller has a legacy path to fall back to.
   */
  async ensureRunning(modelsRoot: string, backend: string | null): Promise<string | null> {
    return (await this.ensureServer(modelsRoot, backend))?.baseUrl ?? null;
  }

  private async ensureServer(
    modelsRoot: string,
    backend: string | null,
  ): Promise<RunningServer | null> {
    // Model status asks for a server too, and must not end a render under way.
    if (this.running && this.working > 0) return this.running;
    const current = this.running;
    // Set before anything is awaited, so that two callers never start two.
    if (!this.starting && (this.stale || current?.modelsRoot !== modelsRoot || current.backend !== backend)) {
      this.starting = this.replace(modelsRoot, backend).finally(() => {
        this.starting = null;
      });
    }
    const server = this.starting ? await this.starting : current;
    this.lastUsed = Date.now();
    return server;
  }

  /** End the running process, if any, and start one for this root and backend:
   *  both are set once, at startup. */
  private async replace(modelsRoot: string, backend: string | null): Promise<RunningServer | null> {
    this.stale = false;
    await this.stop();
    void this.removePartial();
    const cap = await this.capability();
    if (!cap.available || cap.serverPath === null) {
      this.unavailable = cap.reason;
      return null;
    }
    try {
      const server = await this.start(cap.serverPath, modelsRoot, backend);
      this.running = server;
      return server;
    } catch (exc) {
      // A server that won't start is indistinguishable, from here, from one
      // built without management. Remember it so we stop retrying, and let
      // the caller use the downloader that does work.
      this.unavailable = "no-management";
      log(`audio.cpp management unavailable: ${String(exc)}`);
      return null;
    }
  }

  /**
   * Remove what downloads left behind when their process was killed.
   *
   * Not through audio.cpp's `clean-partial`, which removes every partial folder
   * of a model. Another audio.cpp can share the models folder and be
   * downloading to one of them. Only folders known to be ours go, and not
   * while they change: then the killed process is not gone yet.
   */
  private async removePartial(): Promise<void> {
    const left = [...this.partial].flatMap(([id, paths]) => [...paths].map((path) => ({ id, path })));
    await Promise.all(
      left.map(async ({ id, path }) => {
        try {
          const before = await folderState(path);
          await new Promise((r) => setTimeout(r, this.partialStillMs).unref());
          if (before !== null && before !== (await folderState(path))) return;
          await rm(path, { recursive: true, force: true });
          this.partial.get(id)?.delete(path);
        } catch (exc) {
          log(`could not remove the partial download ${path}: ${String(exc)}`);
        }
      }),
    );
  }

  /** How a process ended. Its connections drop before that is reported. */
  private async waitForExit(server: RunningServer): Promise<RunningServer["exited"]> {
    const until = Date.now() + this.exitWaitMs;
    while (!server.exited && Date.now() < until) await new Promise((r) => setTimeout(r, 50));
    return server.exited;
  }

  /** The error for a process that stopped answering in the middle of a
   *  request. One that is alive but silent is stopped, unless it has other work. */
  private async lostContact(server: RunningServer, exc: unknown): Promise<LostConnection> {
    const end = await this.waitForExit(server);
    const how = end ? `exited with ${end.signal ? `signal ${end.signal}` : `code ${end.code}`}` : "stopped answering";
    const error = new LostConnection(
      [`audio.cpp ${how} while it was working (${exc instanceof Error ? exc.message : String(exc)}).`, "", ...server.stderrTail.slice(-15)]
        .join("\n")
        .trim(),
    );
    if (!end && this.running === server && this.working <= 1) await this.stop();
    return error;
  }

  private async start(
    binaryPath: string,
    modelsRoot: string,
    backend: string | null,
  ): Promise<RunningServer> {
    const port = await freePort();
    const baseUrl = `http://127.0.0.1:${port}`;
    const args = [
      // `--ui` without `--config` is audio.cpp's documented "native
      // model-management host" mode, and it is the only way to get the
      // management endpoints: `--no-ui` is rejected outright unless a
      // `--config` is supplied. The embedded WebUI comes along with it, but it
      // is bound to 127.0.0.1 on a port we picked and never linked to.
      "--ui",
      "--ui-management",
      "--host",
      "127.0.0.1",
      "--port",
      String(port),
    ];
    if (backend) args.push("--backend", backend);

    const proc = spawn(binaryPath, args, {
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"],
      // The runtime DLLs sit beside the binary; on Windows they are found
      // relative to the working directory of the process that loads them.
      cwd: dirname(binaryPath),
      env: withEspeakEnv(),
    });

    const stderrTail: string[] = [];
    const onOutput = (chunk: Buffer) => {
      const lines = chunk.toString("utf-8").split(/\r?\n/).filter(Boolean);
      stderrTail.push(...lines);
      if (stderrTail.length > 40) stderrTail.splice(0, stderrTail.length - 40);
    };
    proc.stdout.on("data", onOutput);
    proc.stderr.on("data", onOutput);

    let exited: RunningServer["exited"] = null;
    let server: RunningServer | null = null;
    proc.on("exit", (code, signal) => {
      exited = { code, signal };
      if (server) server.exited = exited;
      if (this.running?.proc === proc) this.running = null;
    });

    try {
      const health = await this.waitForHealth(baseUrl, () => exited, stderrTail);
      // The management endpoints are an opt-in build flag upstream
      // (-DAUDIOCPP_BUILD_NATIVE_MODEL_MANAGER=ON), and /health says outright
      // whether this build has them. Much better than discovering it from a
      // 404 partway through someone's download.
      if (health.ui_management !== true) {
        throw new ModelError(
          "this audiocpp_server was built without the native model manager " +
            "(--ui-management is inert), so downloads fall back to Mirli's own.",
        );
      }
      await this.setModelsRoot(baseUrl, modelsRoot);
    } catch (exc) {
      proc.kill();
      throw exc;
    }

    server = { proc, baseUrl, binaryPath, modelsRoot, backend, stderrTail, exited, resident: new Set() };
    return server;
  }

  private async waitForHealth(
    baseUrl: string,
    getExited: () => { code: number | null } | null,
    stderrTail: string[],
  ): Promise<Health> {
    const deadline = Date.now() + HEALTH_TIMEOUT_MS;
    while (Date.now() < deadline) {
      const exited = getExited();
      if (exited) {
        throw new ModelError(
          `audiocpp_server exited (code ${exited.code}) before it became ready.\n\n` +
            stderrTail.slice(-15).join("\n"),
        );
      }
      try {
        const resp = await fetch(`${baseUrl}/health`, { signal: AbortSignal.timeout(2_000) });
        if (resp.ok) return (await resp.json()) as Health;
      } catch {
        // Not up yet — keep polling.
      }
      await new Promise((r) => setTimeout(r, HEALTH_POLL_MS));
    }
    throw new ModelError(
      `audiocpp_server did not become ready within ${HEALTH_TIMEOUT_MS / 1000}s.\n\n` +
        stderrTail.slice(-15).join("\n"),
    );
  }

  /**
   * Point the server at our packages folder.
   *
   * This is the hinge of the whole arrangement: in managed mode it is our own
   * `<base>/models/audiocpp`, and in external mode it is the user's audio.cpp
   * models folder — at which point both installs are managing one directory
   * and finally agree about what is installed.
   */
  private async setModelsRoot(baseUrl: string, modelsRoot: string): Promise<void> {
    const resp = await fetch(`${baseUrl}/v1/ui/models-root`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ path: modelsRoot }),
      signal: AbortSignal.timeout(CALL_TIMEOUT_MS),
    });
    if (!resp.ok) {
      throw new ModelError(
        `audiocpp_server refused models root '${modelsRoot}' (HTTP ${resp.status}). ` +
          `Check the folder exists and is writable.`,
      );
    }
  }

  /* ------------------------------------------------------------- requests */

  /** A management call against the running server, or null if unavailable. */
  async request<T>(
    modelsRoot: string,
    backend: string | null,
    path: string,
    init?: { method?: string; body?: unknown; signal?: AbortSignal; timeoutMs?: number },
  ): Promise<T | null> {
    const server = await this.ensureServer(modelsRoot, backend);
    if (server === null) return null;
    return await this.send<T>(server, path, init);
  }

  private async send<T>(
    server: RunningServer,
    path: string,
    init?: { method?: string; body?: unknown; signal?: AbortSignal; timeoutMs?: number },
  ): Promise<T | null> {
    this.lastUsed = Date.now();
    const resp = await localFetch(`${server.baseUrl}${path}`, {
      method: init?.method ?? "GET",
      headers: init?.body === undefined ? undefined : { "content-type": "application/json" },
      body: init?.body === undefined ? undefined : JSON.stringify(init.body),
      signal: init?.signal ?? AbortSignal.timeout(init?.timeoutMs ?? CALL_TIMEOUT_MS),
    });
    if (!resp.ok) {
      const text = await resp.text().catch(() => "");
      throw new ModelError(
        `audio.cpp management call ${path} failed (HTTP ${resp.status})${
          text ? `: ${extractError(text)}` : ""
        }${memoryNote(server, text)}`,
      );
    }
    if (resp.status === 204) return null;
    return (await resp.json()) as T;
  }

  /* -------------------------------------------------------------- packages */

  /**
   * Install one package through audio.cpp's own package manager.
   *
   * Returns false when this install has no management support, which is the
   * caller's cue to fall back to Mirli's downloader rather than fail. Any
   * other problem — a package the runtime rejects, a download that dies — is
   * thrown, because at that point delegation *was* the path taken and a silent
   * fallback would just download the same broken thing twice.
   */
  async installPackage(
    packageId: string,
    modelsRoot: string,
    backend: string | null,
    progress?: (fraction: number, message: string) => void,
    signal?: AbortSignal,
  ): Promise<boolean> {
    const server = await this.ensureServer(modelsRoot, backend);
    if (server === null) return false;
    const before = await partialFolders(modelsRoot);
    await this.send(server, "/v1/ui/models/install", { method: "POST", body: { id: packageId } });

    this.installing++;
    try {
      await this.pollInstall(server, before, packageId, modelsRoot, backend, progress, signal);
      this.partial.delete(packageId);
    } catch (exc) {
      // Whatever went wrong — the user cancelled (the progress callback throws
      // CancelledJob), the runtime failed, the poll died — an install still
      // queued on the other side would keep pulling gigabytes and leave
      // staging files behind. Stopping is cheap and safe if it already ended.
      await this.stopInstall(packageId, modelsRoot, backend);
      throw exc;
    } finally {
      this.installing--;
    }
    return true;
  }

  private async pollInstall(
    on: RunningServer,
    before: Set<string>,
    packageId: string,
    modelsRoot: string,
    backend: string | null,
    progress?: (fraction: number, message: string) => void,
    signal?: AbortSignal,
  ): Promise<void> {
    const rate = new TransferRate();
    let spaceChecked = false;
    let moves = 0;
    let folderSeen = false;
    const ours = this.partial.get(packageId) ?? new Set<string>();
    this.partial.set(packageId, ours);
    for (;;) {
      if (signal?.aborted) throw new ModelError("Download cancelled");

      // Whichever process runs now: asking for the one this began on would end
      // the one a changed Compute device just started.
      const server = await this.ensureServer(modelsRoot, this.running?.backend ?? backend);
      if (server === null) throw new ModelError("audio.cpp stopped reporting install status");
      let status: InstallStatus | null;
      try {
        if (server !== on) {
          // A new process knows nothing of the download, so ask it again.
          if (++moves > MAX_INSTALL_MOVES) throw new ModelError(`audio.cpp kept stopping while it downloaded ${packageId}.`);
          before = await partialFolders(modelsRoot);
          folderSeen = false;
          await this.send(server, "/v1/ui/models/install", { method: "POST", body: { id: packageId } });
          on = server;
        }
        status = await this.send<InstallStatus>(
          server,
          `/v1/ui/models/install-status?id=${encodeURIComponent(packageId)}`,
        );
      } catch (exc) {
        // Replaced, or gone, between two questions: ask the next one.
        if (!(exc instanceof ModelError) && (this.running !== server || (await this.waitForExit(server)))) continue;
        throw exc;
      }
      if (status === null) throw new ModelError("audio.cpp stopped reporting install status");

      // Once bytes arrive its folder exists, so a single new one is this
      // download's. With two, one may be another program's: claim neither.
      if (!folderSeen && status.downloaded_bytes > 0) {
        const added = [...(await partialFolders(modelsRoot))].filter((path) => !before.has(path));
        if (added.length === 1) ours.add(added[0]!);
        folderSeen = true;
      }

      // audio.cpp does the transfer here, so the size is only known once it
      // reports one. The first report that carries a total is the earliest
      // point to say "this will not fit"; throwing stops the install (see
      // installPackage) before most of it has been written.
      if (!spaceChecked && status.total_bytes > 0) {
        spaceChecked = true;
        try {
          await assertDiskSpace({
            path: modelsRoot,
            neededBytes: status.total_bytes,
            alreadyBytes: status.downloaded_bytes,
            headroomBytes: MODEL_HEADROOM_BYTES,
            freeBytes: this.freeBytes,
          });
        } catch (exc) {
          throw new ModelError(exc instanceof Error ? exc.message : String(exc));
        }
      }

      if (progress) {
        // Prefer real byte counts; `progress_percent` is -1 until the runtime
        // knows a total, and a bar that starts at -1% helps nobody. Held
        // inside 5%-95% so it never claims done before the files are in place.
        const fraction =
          status.total_bytes > 0
            ? status.downloaded_bytes / status.total_bytes
            : Math.max(0, status.progress_percent) / 100;
        const detail =
          status.total_bytes > 0
            ? rate.line(status.downloaded_bytes, status.total_bytes)
            : status.message;
        progress(0.05 + 0.9 * Math.min(1, fraction), `Downloading — ${detail}`);
      }

      // exit_code is the only unambiguous "finished" signal: it stays -1 while
      // the job runs, whatever the state is called.
      if (status.exit_code >= 0 || status.finished_at_ms > 0) {
        if (status.exit_code === 0) return;
        throw new ModelError(
          `audio.cpp could not install ${packageId}: ${status.message || "unknown error"}`,
        );
      }
      await new Promise((r) => setTimeout(r, INSTALL_POLL_MS));
    }
  }

  async stopInstall(packageId: string, modelsRoot: string, backend: string | null): Promise<void> {
    await this
      .request(modelsRoot, this.running?.backend ?? backend, "/v1/ui/models/install/stop", {
        method: "POST",
        body: { id: packageId },
      })
      .catch(() => undefined);
  }

  /**
   * Remove one package precision through the runtime.
   *
   * Necessary rather than cosmetic now that several catalog entries share a
   * directory: deleting `ACE-Step1.5-GGUF` wholesale to remove the turbo build
   * would take the base build with it. audio.cpp deletes per package.
   */
  async deletePackage(
    packageId: string,
    modelsRoot: string,
    backend: string | null,
  ): Promise<boolean> {
    const done = await this.request(modelsRoot, backend, "/v1/ui/models/delete", {
      method: "POST",
      body: { id: packageId },
    });
    return done !== null;
  }

  /* ------------------------------------------------------------- inference */

  /**
   * Make a model resident.
   *
   * `id` is ours to choose and `path` is the weights we resolved, so Mirli
   * keeps owning model identity — the runtime is being told what to hold, not
   * asked what it has.
   */
  async loadModel(
    req: {
      id: string;
      path: string;
      family: string;
      task: string;
      /** "offline" (audio.cpp's default) or "streaming"; one entry is one mode. */
      mode?: string;
      loadOptions?: Record<string, string>;
      sessionOptions?: Record<string, string>;
    },
    modelsRoot: string,
    backend: string | null,
  ): Promise<boolean> {
    const server = await this.ensureServer(modelsRoot, backend);
    if (server === null) return false;
    server.stderrTail?.splice(0);
    await this.send<{ loaded?: boolean }>(server, "/v1/models/load", {
      method: "POST",
      body: { ...req, load_options: req.loadOptions, session_options: req.sessionOptions },
      timeoutMs: LOAD_TIMEOUT_MS,
    });
    // Recorded against the process that answered, not whichever is current
    // now: if this one was replaced while the load was in flight, the new one
    // must not be credited with a model it never saw.
    server.resident.add(req.id);
    return true;
  }

  async unloadModel(id: string, modelsRoot: string, backend: string | null): Promise<void> {
    if (this.running && this.running.backend !== backend && this.working === 0) {
      await this.stop(); // It goes with its process, which the next request replaces.
      return;
    }
    this.running?.resident.delete(id);
    await this
      .request(modelsRoot, backend, "/v1/models/unload", { method: "POST", body: { id } })
      .catch(() => undefined);
  }

  /**
   * Whether `id` is loaded in the server process running right now.
   *
   * A model's own record of "I am resident" outlives the process it was
   * loaded into: a cancel, the idle stop, or a settings change pointing at a
   * different models folder all replace or end the process, and the next
   * request then reaches a server that answers "unknown model id". This is
   * how a model notices and loads itself again. So does a process on another
   * `backend`, unless it is rendering: it is then kept, and takes the request.
   */
  isResident(id: string, backend: string | null): boolean {
    const r = this.running;
    return r !== null && r.resident.has(id) && (r.backend === backend || this.rendering);
  }

  /** Whether the process is rendering, reading aloud or downloading. */
  get busy(): boolean {
    return this.working > 0 || this.installing > 0;
  }

  get rendering(): boolean {
    return this.working > 0;
  }

  /**
   * Run one inference request against a resident model.
   *
   * Returns null when management is unavailable, so the caller falls back to a
   * one-shot CLI invocation exactly as before.
   *
   * Cancellation is a blunt instrument here: audio.cpp exposes no per-request
   * cancel, so the only way to actually stop a generation is to kill the
   * process running it. That is what `progress.handle.cancelled` triggers
   * below — deliberate, and the cost is that the resident model dies with it
   * and the next request pays the load again. Cancelling is rare; paying eight
   * seconds on every generation was not.
   */
  async runTask(
    body: Record<string, unknown>,
    modelsRoot: string,
    backend: string | null,
    progress?: ProgressLike,
  ): Promise<TaskResult | null> {
    const server = await this.ensureServer(modelsRoot, backend);
    if (server === null) return null;
    const { baseUrl } = server;
    server.stderrTail.length = 0;

    const abort = new AbortController();
    let cancelled = false;
    let timedOut = false;
    // audio.cpp has no per-request cancel, so giving up also stops the process.
    const limit = setTimeout(() => {
      timedOut = true;
      abort.abort();
      void this.stop();
    }, this.runTimeoutS * 1000);
    // Poll rather than await a signal: the job system cancels by setting a
    // flag on the handle (see jobs.ts), and nothing pushes an event when it
    // flips.
    const watch = progress?.handle
      ? setInterval(() => {
          if (!progress.handle?.cancelled || cancelled) return;
          cancelled = true;
          abort.abort();
          void this.stop();
        }, CANCEL_POLL_MS)
      : null;

    this.working++;
    try {
      // Mirli calls these request_options (matching --request-option).
      // audio.cpp's generic task JSON parser reads them from `options`.
      // Sending request_options on the wire silently drops every family knob,
      // including Fish's required reference_text. Keep the translation here
      // so the HTTP API, MCP and CLI adapter share the Mirli contract.
      const { request_options, ...request } = body;
      if (request_options !== undefined) request["options"] = request_options;
      const resp = await localFetch(`${baseUrl}/v1/tasks/run`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(request),
        signal: abort.signal,
      });
      if (!resp.ok) {
        const text = await resp.text().catch(() => "");
        throw new ModelError(
          `audio.cpp could not run this request (HTTP ${resp.status})` +
            (text ? `: ${extractError(text)}` : "") +
            memoryNote(server, text),
        );
      }
      const text = await resp.text();
      try {
        return JSON.parse(text) as TaskResult;
      } catch {
        throw new EngineFault(`audio.cpp sent an answer that could not be read: ${text.slice(0, 200)}`);
      }
    } catch (exc) {
      if (cancelled) throw new CancelledJob();
      if (timedOut) throw new RenderTimeout(`audio.cpp did not finish within ${this.runTimeoutS}s.`);
      if (exc instanceof ModelError) throw exc;
      const lost = await this.lostContact(server, exc);
      // Cancelled during that wait: nothing should be loaded again for it.
      if (progress?.handle?.cancelled) throw new CancelledJob();
      throw lost;
    } finally {
      clearTimeout(limit);
      this.working--;
      this.lastUsed = Date.now();
      if (watch) clearInterval(watch);
    }
  }

  /**
   * Run one request through a resident *streaming* model, yielding each
   * event's audio (a base64 WAV) as audio.cpp produces it.
   *
   * Uses `/v1/tasks/stream` with `stream_format: "sse"`. `body` is the same
   * flat body `/v1/tasks/run` is sent, so voice, seed and request options
   * resolve exactly as they do for a finished read; `streamBody` reshapes it. The model must have been loaded with
   * `mode: "streaming"`; an offline entry is refused upstream.
   *
   * Returns null when management is unavailable (no server on this build).
   *
   * `signal` is how the caller says the listener went away. Aborting the
   * fetch alone may leave audio.cpp finishing a sentence nobody hears, and it
   * exposes no per-request cancel, so an abort before the stream completed
   * also stops the process — the same trade `runTask` makes on cancel.
   */
  async streamTask(
    body: Record<string, unknown>,
    modelsRoot: string,
    backend: string | null,
    signal: AbortSignal,
  ): Promise<AsyncGenerator<StreamTaskEvent> | null> {
    const server = await this.ensureServer(modelsRoot, backend);
    if (server === null) return null;
    const { baseUrl } = server;
    server.stderrTail.length = 0;

    const abort = new AbortController();
    // Counted from here, not from the first event: some builds send nothing
    // until the whole read is done. Leaving before then counts it out too.
    let counted = true;
    this.working++;
    const release = () => {
      signal.removeEventListener("abort", onAbort);
      if (counted) this.working--;
      counted = false;
      this.lastUsed = Date.now();
    };
    const onAbort = () => {
      abort.abort();
      release();
    };
    if (signal.aborted) onAbort();
    else signal.addEventListener("abort", onAbort, { once: true });

    let resp: Response;
    try {
      resp = await localFetch(`${baseUrl}/v1/tasks/stream`, {
        method: "POST",
        headers: { "content-type": "application/json", accept: "text/event-stream" },
        // Upstream's documented shape for this route: the model id at the top,
        // the task fields under `request` (see audio.cpp app/server/api.md).
        body: JSON.stringify(streamBody(body)),
        signal: abort.signal,
        quietMs: this.runTimeoutS * 1000,
      });
    } catch (exc) {
      const lost = signal.aborted ? null : await this.lostContact(server, exc);
      release();
      if (lost === null || signal.aborted) throw new CancelledJob();
      throw lost;
    }
    if (!resp.ok || resp.body === null) {
      release();
      const text = await resp.text().catch(() => "");
      throw new ModelError(
        `audio.cpp could not stream this request (HTTP ${resp.status})` +
          (text ? `: ${extractError(text)}` : ""),
      );
    }

    const stream = resp.body;
    const isSse = (resp.headers.get("content-type") ?? "").includes("text/event-stream");
    return (async function* (runtime: AudioCppRuntime) {
      let finished = false;
      try {
        const messages = isSse
          ? sseMessages(stream as unknown as AsyncIterable<Uint8Array>)
          : jsonMessages(stream as unknown as AsyncIterable<Uint8Array>);
        for await (const parsed of messages) {
          runtime.lastUsed = Date.now();
          if (parsed["type"] === "task.stream.event") {
            const event = (parsed["event"] ?? {}) as Record<string, unknown>;
            const isFinal = event["is_final"] === true;
            const audios = eventAudio(event);
            if (!audios.length) yield { kind: "audio", audio: null, isFinal };
            for (const audio of audios) yield { kind: "audio", audio, isFinal };
          } else if (parsed["type"] === "task.stream.done") {
            finished = true;
            const result = (parsed["result"] ?? {}) as Record<string, unknown>;
            const timing = (result["timing"] ?? {}) as Record<string, unknown>;
            yield {
              kind: "done",
              ttftMs: typeof timing["ttft_ms"] === "number" ? timing["ttft_ms"] : null,
            };
          } else if ("error" in parsed) {
            throw new ModelError(`audio.cpp stream failed: ${extractError(JSON.stringify(parsed))}`);
          }
        }
        finished = true;
      } catch (exc) {
        if (signal.aborted) throw new CancelledJob();
        if (exc instanceof ModelError) throw exc;
        const lost = await runtime.lostContact(server, exc);
        if (signal.aborted) throw new CancelledJob();
        throw lost;
      } finally {
        release();
        if (!finished) {
          abort.abort();
          // Only kill the runtime if the listener actually left mid-read: a
          // stream that errored upstream has already stopped on its own.
          if (signal.aborted) await runtime.stop();
        }
      }
    })(this);
  }

  /**
   * Stream one TTS line over `/v1/audio/speech` (OpenAI-shaped SSE), yielding
   * raw 16-bit PCM as each chunk is made.
   *
   * Preferred over `streamTask` because it actually streams on the builds we
   * run: `/v1/tasks/stream` there holds every event until the line is done.
   * The catch is that its deltas carry no sample rate, so the caller has to
   * know it already (see `AudioCppModel.speakStream`).
   *
   * Cancellation works like `streamTask`: a listener leaving mid-stream stops
   * the process, since audio.cpp has no per-request cancel.
   */
  async streamSpeech(
    body: Record<string, unknown>,
    modelsRoot: string,
    backend: string | null,
    signal: AbortSignal,
  ): Promise<AsyncGenerator<StreamSpeechEvent> | null> {
    const server = await this.ensureServer(modelsRoot, backend);
    if (server === null) return null;
    const { baseUrl } = server;
    server.stderrTail.length = 0;
    const abort = new AbortController();
    // Counted from here, not from the first event: some builds send nothing
    // until the whole read is done. Leaving before then counts it out too.
    let counted = true;
    this.working++;
    const release = () => {
      signal.removeEventListener("abort", onAbort);
      if (counted) this.working--;
      counted = false;
      this.lastUsed = Date.now();
    };
    const onAbort = () => {
      abort.abort();
      release();
    };
    if (signal.aborted) onAbort();
    else signal.addEventListener("abort", onAbort, { once: true });

    let resp: Response;
    try {
      resp = await localFetch(`${baseUrl}/v1/audio/speech`, {
        method: "POST",
        headers: { "content-type": "application/json", accept: "text/event-stream" },
        body: JSON.stringify({ ...body, response_format: "pcm", stream_format: "sse" }),
        signal: abort.signal,
        quietMs: this.runTimeoutS * 1000,
      });
    } catch (exc) {
      const lost = signal.aborted ? null : await this.lostContact(server, exc);
      release();
      if (lost === null || signal.aborted) throw new CancelledJob();
      throw lost;
    }
    if (!resp.ok || resp.body === null) {
      release();
      const text = await resp.text().catch(() => "");
      throw new ModelError(
        `audio.cpp could not stream this request (HTTP ${resp.status})` +
          (text ? `: ${extractError(text)}` : ""),
      );
    }
    const stream = resp.body as unknown as AsyncIterable<Uint8Array>;
    return (async function* (runtime: AudioCppRuntime) {
      let finished = false;
      try {
        for await (const msg of sseMessages(stream)) {
          runtime.lastUsed = Date.now();
          if (msg["type"] === "speech.audio.delta" && typeof msg["audio"] === "string") {
            yield { kind: "pcm", pcm: Buffer.from(msg["audio"], "base64") };
          } else if (msg["type"] === "speech.audio.done") {
            finished = true;
            const timing = (msg["timing"] ?? {}) as Record<string, unknown>;
            yield {
              kind: "done",
              ttftMs: typeof timing["ttft_ms"] === "number" ? timing["ttft_ms"] : null,
            };
          } else if ("error" in msg) {
            throw new ModelError(`audio.cpp stream failed: ${extractError(JSON.stringify(msg))}`);
          }
        }
        finished = true;
      } catch (exc) {
        if (signal.aborted) throw new CancelledJob();
        if (exc instanceof ModelError) throw exc;
        const lost = await runtime.lostContact(server, exc);
        if (signal.aborted) throw new CancelledJob();
        throw lost;
      } finally {
        release();
        if (!finished) {
          abort.abort();
          if (signal.aborted) await runtime.stop();
        }
      }
    })(this);
  }

  /* -------------------------------------------------------------- shutdown */

  /** Called by the same 30s tick that drives `ModelManager.maybeAutoUnload`. */
  async maybeAutoStop(idleMinutes: number): Promise<boolean> {
    if (idleMinutes <= 0 || this.running === null || this.busy) return false;
    if (Date.now() - this.lastUsed < idleMinutes * 60_000) return false;
    await this.stop();
    return true;
  }

  async stop(): Promise<void> {
    const r = this.running;
    this.running = null;
    if (!r) return;
    await new Promise<void>((resolve) => {
      r.proc.once("exit", () => resolve());
      r.proc.kill();
      setTimeout(resolve, 3_000).unref();
    });
  }
}

/** audio.cpp's partial downloads in a models folder: `.<model folder>.<random>`. */
async function partialFolders(root: string): Promise<Set<string>> {
  const entries = await readdir(root, { withFileTypes: true }).catch(() => []);
  return new Set(entries.filter((e) => e.isDirectory() && /^\..+\.\w+$/.test(e.name)).map((e) => join(root, e.name)));
}

/** What changes while something is written to a folder, or null if it is gone. */
async function folderState(path: string): Promise<string | null> {
  const names = await readdir(path, { recursive: true }).catch(() => null);
  if (names === null) return null;
  const files = await Promise.all(names.map(async (name) => {
    const info = await stat(join(path, name)).catch(() => null);
    return `${name} ${info?.size} ${info?.mtimeMs}`;
  }));
  return files.sort().join("\n");
}

function log(message: string): void {
  process.stderr.write(`${message}\n`);
}

/** `{ model, family, ...fields }` → `{ model, stream_format, request: fields }`. */
export function streamBody(body: Record<string, unknown>): Record<string, unknown> {
  const { model, family: _family, ...request } = body;
  return { model, stream_format: "sse", request };
}

/** SSE `data:` payloads as parsed messages, up to `[DONE]`. */
async function* sseMessages(body: AsyncIterable<Uint8Array>): AsyncGenerator<Record<string, unknown>> {
  for await (const data of sseData(body)) {
    if (data === "[DONE]") return;
    try {
      yield JSON.parse(data) as Record<string, unknown>;
    } catch {
      // A line that isn't JSON carries nothing we can play.
    }
  }
}

/**
 * The one-body answer, as the same messages SSE would have sent.
 *
 * Some audio.cpp builds ignore `stream_format: "sse"` on `/v1/tasks/stream`
 * and send `{ events, result }` once the run is over (seen on the build the
 * dev machine runs). Nothing arrives early that way, but the audio is the
 * same, so it is played rather than refused.
 */
async function* jsonMessages(body: AsyncIterable<Uint8Array>): AsyncGenerator<Record<string, unknown>> {
  const parts: Buffer[] = [];
  for await (const chunk of body) parts.push(Buffer.from(chunk));
  const text = Buffer.concat(parts).toString("utf8");
  const parsed = JSON.parse(text) as Record<string, unknown>;
  if ("error" in parsed) throw new ModelError(`audio.cpp stream failed: ${extractError(text)}`);
  for (const event of (parsed["events"] as unknown[] | undefined) ?? []) {
    yield { type: "task.stream.event", event };
  }
  yield { type: "task.stream.done", result: parsed["result"] ?? {} };
}

/**
 * An event's audio, wherever this build put it: `audio` at the top, or one
 * entry per chunk in `named_audio_outputs` (Supertonic, on the dev build).
 */
export function eventAudio(event: Record<string, unknown>): string[] {
  if (typeof event["audio"] === "string") return [event["audio"]];
  const named = event["named_audio_outputs"];
  if (!Array.isArray(named)) return [];
  return named
    .map((o) => (o as { audio?: unknown }).audio)
    .filter((a): a is string => typeof a === "string");
}

/**
 * The `/v1/tasks/run`-style TTS body as a `/v1/audio/speech` body.
 *
 * The speech route reads the text as `input` and a built-in voice as
 * `voice`; everything that isn't a named field goes in `options`, which is
 * where the task route puts steps and cfg too.
 */
export function speechBody(body: Record<string, unknown>): Record<string, unknown> {
  const options = { ...((body["options"] as Record<string, string> | undefined) ?? {}) };
  if (body["num_inference_steps"] !== undefined) {
    options["num_inference_steps"] = String(body["num_inference_steps"]);
  }
  if (body["guidance_scale"] !== undefined) options["guidance_scale"] = String(body["guidance_scale"]);
  const out: Record<string, unknown> = { model: body["model"], input: body["text"] };
  if (body["voice_id"] !== undefined) out["voice"] = body["voice_id"];
  if (body["voice_ref"] !== undefined) out["voice_ref"] = body["voice_ref"];
  if (body["seed"] !== undefined) out["seed"] = body["seed"];
  if (Object.keys(options).length) out["options"] = options;
  return out;
}

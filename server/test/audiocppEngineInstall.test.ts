/**
 * A first download on a machine with no audio.cpp runtime installs the runtime
 * first, in the same job, so a fresh desktop install can make sound without a
 * command line. The binary module is mocked: nothing here touches GitHub or
 * depends on whether this machine has audio.cpp.
 */

import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { FastifyInstance } from "fastify";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import * as audiocppBinary from "../src/models/audiocppBinary.js";
import { buildApp } from "../src/app.js";
import { Config } from "../src/config.js";
import { AudioCppModel, MODELS } from "../src/models/audiocpp.js";
import type { ModelInfo } from "../src/schemas.js";

vi.mock("../src/models/audiocppBinary.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../src/models/audiocppBinary.js")>();
  return {
    ...actual,
    findBinary: vi.fn(),
    binaryOverride: vi.fn(),
    install: vi.fn(),
  };
});

const findBinary = vi.mocked(audiocppBinary.findBinary);
const binaryOverride = vi.mocked(audiocppBinary.binaryOverride);
const install = vi.mocked(audiocppBinary.install);

const MODEL = "audiocpp-stable-audio-3-sfx";
const OTHER = "audiocpp-stable-audio-3-small-music";
const CSRF = { "x-soundbox": "1" };
const FAKE_BIN = "/fake/bin/audiocpp/v0.9.6/audiocpp_cli";

let dir: string;
let app: FastifyInstance | null = null;
/** What the mocked findBinary answers: set by a finished mocked install. */
let installed: boolean;

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "mirli-engine-"));
  installed = false;
  findBinary.mockImplementation(async () => (installed ? FAKE_BIN : null));
  binaryOverride.mockReturnValue(null);
  install.mockImplementation(async (_version, _backend, progress) => {
    progress?.(0.5, "Downloading audio-v0.9.6-bin-windows-x64-cpu.zip");
    installed = true;
    progress?.(1, "Installed audio.cpp v0.9.6");
    return FAKE_BIN;
  });
});

afterEach(async () => {
  await app?.close();
  app = null;
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  findBinary.mockReset();
  binaryOverride.mockReset();
  install.mockReset();
  await rm(dir, { recursive: true, force: true });
});

async function open(): Promise<FastifyInstance> {
  app = buildApp(new Config(dir), { serveUi: false });
  await app.ready();
  return app;
}

/** Stub the weights download so only the runtime step is real. */
function stubWeights(id = MODEL) {
  return vi.spyOn(app!.soundbox.models.get(id), "download").mockResolvedValue();
}

async function post(url: string, payload?: unknown): Promise<string> {
  const res = await app!.inject({ method: "POST", url, headers: CSRF, payload: payload as object });
  expect(res.statusCode, res.body).toBe(202);
  return res.json().job_id as string;
}

async function settled(id: string) {
  await vi.waitFor(() =>
    expect(["done", "error", "cancelled"]).toContain(app!.soundbox.jobs.get(id)?.status),
  );
  return app!.soundbox.jobs.get(id)!;
}

const model = async (id = MODEL): Promise<ModelInfo> =>
  (await app!.inject({ method: "GET", url: `/api/models/${id}` })).json();

describe("downloading an audio.cpp model with no runtime", () => {
  it("installs the runtime first, then downloads the weights", async () => {
    await open();
    const phases: (string | undefined)[] = [];
    const phase = () => app!.soundbox.jobs.findActive("download", MODEL)?.phase;
    const realInstall = install.getMockImplementation()!;
    install.mockImplementation(async (...args) => {
      phases.push(phase());
      return realInstall(...args);
    });
    const weights = stubWeights().mockImplementation(async () => {
      // The runtime is in place before the weights are fetched through it.
      expect(installed).toBe(true);
      phases.push(phase());
    });

    const job = await settled(await post(`/api/models/${MODEL}/download`));

    expect(job.status, job.error ?? "").toBe("done");
    expect(install).toHaveBeenCalledTimes(1);
    expect(install.mock.calls[0]!.slice(0, 2)).toEqual([audiocppBinary.DEFAULT_VERSION, null]);
    expect(weights).toHaveBeenCalledTimes(1);
    expect(phases).toEqual(["installing", "downloading"]);
    expect((await model()).download_failure ?? null).toBeNull();
  });

  it("does not install when a runtime is already found", async () => {
    installed = true;
    await open();
    const weights = stubWeights();
    const job = await settled(await post(`/api/models/${MODEL}/download`));
    expect(job.status).toBe("done");
    expect(install).not.toHaveBeenCalled();
    expect(weights).toHaveBeenCalledTimes(1);
  });

  it("does not install over MIRLI_AUDIOCPP_BIN, and names it as what to fix", async () => {
    binaryOverride.mockReturnValue("D:/missing/audiocpp_cli.exe");
    await open();
    const weights = stubWeights();
    const job = await settled(await post(`/api/models/${MODEL}/download`));

    expect(job.status).toBe("error");
    expect(install).not.toHaveBeenCalled();
    expect(weights).not.toHaveBeenCalled();
    const failure = (await model()).download_failure!;
    expect(failure.topic).toBe("runtime_missing");
    expect(failure.detail).toContain("MIRLI_AUDIOCPP_BIN is set to D:/missing/audiocpp_cli.exe");
    expect(failure.fixes.map((f) => f.to)).toContain("/models");
  });

  it("records a failed install against the model and skips the weights", async () => {
    install.mockRejectedValue(
      new audiocppBinary.InstallError("Could not reach GitHub to fetch the audio.cpp release."),
    );
    await open();
    const weights = stubWeights();
    const job = await settled(await post(`/api/models/${MODEL}/download`));

    expect(job.status).toBe("error");
    expect(job.error).toContain("Could not reach GitHub");
    expect(weights).not.toHaveBeenCalled();
    expect((await model()).download_failure).toMatchObject({ stage: "installing" });
  });

  it("installs once when several downloads start together", async () => {
    let finish!: () => void;
    install.mockImplementation(
      () =>
        new Promise<string>((resolve) => {
          finish = () => {
            installed = true;
            resolve(FAKE_BIN);
          };
        }),
    );
    await open();
    const a = stubWeights(MODEL);
    const b = stubWeights(OTHER);

    const first = await post(`/api/models/${MODEL}/download`);
    const second = await post(`/api/models/${OTHER}/download`);
    await vi.waitFor(() => expect(install).toHaveBeenCalledTimes(1));

    // Install runtime, pressed while the download is installing it, follows
    // that job rather than starting another, and the runtime status points at
    // it so every place showing the runtime can show the progress.
    const runtime = (await app!.inject({ method: "GET", url: "/api/models/audiocpp/runtime" })).json();
    expect(runtime.install_job_id).toBe(first);
    expect(await post("/api/models/audiocpp/engine/install")).toBe(first);

    finish();
    expect((await settled(first)).status).toBe("done");
    expect((await settled(second)).status).toBe("done");
    expect(install).toHaveBeenCalledTimes(1);
    expect(a).toHaveBeenCalledTimes(1);
    expect(b).toHaveBeenCalledTimes(1);
    const after = (await app!.inject({ method: "GET", url: "/api/models/audiocpp/runtime" })).json();
    expect(after.install_job_id).toBeNull();
  });

  it("ends a stalled runtime download when the job is cancelled", async () => {
    install.mockImplementation(
      (_version, _backend, _progress, signal) =>
        new Promise<string>((_resolve, reject) => {
          signal!.addEventListener("abort", () => reject(new Error("socket hangup")));
        }),
    );
    await open();
    const weights = stubWeights();
    const id = await post(`/api/models/${MODEL}/download`);
    await vi.waitFor(() => expect(install).toHaveBeenCalledTimes(1));
    app!.soundbox.jobs.cancel(id);
    expect((await settled(id)).status).toBe("cancelled");
    expect(weights).not.toHaveBeenCalled();
    expect(JSON.stringify(await model())).not.toMatch(/hangup/);
  });

  it("ends a stalled transfer when the job is cancelled, and doesn't call it a failure", async () => {
    installed = true;
    await open();
    // No bytes and so no progress callback: only the signal can end it.
    const weights = stubWeights().mockImplementation(
      (_progress, signal) =>
        new Promise<void>((_resolve, reject) => {
          signal!.addEventListener("abort", () => reject(new DOMException("This operation was aborted", "AbortError")));
        }),
    );
    const id = await post(`/api/models/${MODEL}/download`);
    await vi.waitFor(() => expect(weights).toHaveBeenCalledTimes(1));
    app!.soundbox.jobs.cancel(id);
    const job = await settled(id);
    expect(job.status).toBe("cancelled");
    expect(JSON.stringify(await model())).not.toMatch(/aborted/);
  });

  it("is refused with the download when downloads are switched off", async () => {
    vi.stubEnv("MIRLI_DISABLE", "downloads");
    await open();
    const weights = stubWeights();
    for (const url of [`/api/models/${MODEL}/download`, "/api/models/audiocpp/engine/install"]) {
      const res = await app!.inject({ method: "POST", url, headers: CSRF });
      expect(res.statusCode, url).toBe(403);
    }
    expect(install).not.toHaveBeenCalled();
    expect(weights).not.toHaveBeenCalled();
  });
});

describe("installing the runtime on its own", () => {
  it("runs one job that installs the runtime", async () => {
    await open();
    const id = await post("/api/models/audiocpp/engine/install");
    const job = await settled(id);
    expect(job.status).toBe("done");
    expect(job.phase).toBe("done");
    expect(install).toHaveBeenCalledTimes(1);
  });

  it("passes an asked-for version and backend through", async () => {
    installed = true;
    await open();
    await settled(await post("/api/models/audiocpp/engine/install", { version: "v0.9.6", backend: "vulkan" }));
    expect(install.mock.calls[0]!.slice(0, 2)).toEqual(["v0.9.6", "vulkan"]);
  });
});

describe("an audio.cpp model's install fields", () => {
  const spec = MODELS.find((m) => m.id === MODEL)!;

  it("is installable by Mirli unless MIRLI_AUDIOCPP_BIN is set", () => {
    const m = new AudioCppModel(spec, dir);
    expect(m.describe()).toMatchObject({ auto_installable: true, manual_install_reason: null });

    binaryOverride.mockReturnValue("/opt/audiocpp_cli");
    expect(m.describe().auto_installable).toBe(false);
    expect(m.describe().manual_install_reason).toContain("MIRLI_AUDIOCPP_BIN is set to /opt/audiocpp_cli");
  });

  it("points a missing runtime at Install runtime in Models", async () => {
    const m = new AudioCppModel(spec, dir);
    await expect(m.requireDeps()).rejects.toThrow(/No audio\.cpp runtime found[\s\S]*Install runtime/);
  });
});

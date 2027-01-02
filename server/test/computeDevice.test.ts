/** Settings > Compute device decides where models run, and never ends a render under way. */
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { FastifyInstance } from "fastify";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { buildApp } from "../src/app.js";
import { Config } from "../src/config.js";
import { LostConnection, ModelError } from "../src/errors.js";
import { buildFailure } from "../src/failure.js";
import { backend, BACKEND_ENV, gpuBackend, setComputeDevice } from "../src/models/audiocpp.js";
import { AudioCppRuntime } from "../src/models/audiocppRuntime.js";

vi.mock("../src/models/audiocppBinary.js", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../src/models/audiocppBinary.js")>()),
  detectBackend: () => "cuda",
}));

beforeEach(() => vi.stubEnv(BACKEND_ENV, ""));
afterEach(() => {
  setComputeDevice("auto");
  vi.unstubAllEnvs();
});

describe("the Compute device setting", () => {
  let dir: string;
  let app: FastifyInstance;
  beforeEach(async () => void (dir = await mkdtemp(join(tmpdir(), "mirli-device-"))));
  afterEach(async () => {
    await app.close();
    await rm(dir, { recursive: true, force: true });
  });

  const device = async () => (await app.inject("/api/health")).json().device;

  it("is used at once, and after a restart", async () => {
    app = await buildApp(new Config(dir));
    expect(await device()).toBe("cuda");
    const saved = await app.inject({ method: "PATCH", url: "/api/settings", headers: { "x-soundbox": "1" }, payload: { device: "cpu" } });
    expect(saved.statusCode).toBe(200);
    expect(await device()).toBe("cpu");
    await app.close();
    app = await buildApp(new Config(dir));
    expect(await device()).toBe("cpu");
  });

  it("follows the profile", async () => {
    app = buildApp(new Config(dir));
    const call = (method: "POST" | "PATCH", url: string, payload: object = {}) =>
      app.inject({ method, url, headers: { "x-soundbox": "1" }, payload });
    const other = (await call("POST", "/api/profiles", { name: "Other" })).json().id;
    await call("PATCH", "/api/settings", { device: "cpu" });
    expect((await call("POST", `/api/profiles/${other}/activate`)).statusCode).toBe(200);
    expect(await device()).toBe("cuda");
    await call("POST", "/api/profiles/default/activate");
    expect(await device()).toBe("cpu");
  });

  it("an engine that stopped is a server error, which clients may try again", async () => {
    app = buildApp(new Config(dir));
    app.get("/api/test-stopped", () => Promise.reject(new LostConnection("audio.cpp stopped answering while it was working.")));
    app.get("/api/test-refused", () => Promise.reject(new ModelError("No such voice.")));
    expect((await app.inject("/api/test-stopped")).statusCode).toBe(500);
    expect((await app.inject("/api/test-refused")).statusCode).toBe(400);
  });
});

it("gives way to MIRLI_AUDIOCPP_BACKEND, and leaves calls on the GPU", () => {
  setComputeDevice("cpu");
  expect(backend()).toBe("cpu");
  expect(gpuBackend()).toBe("cuda");
  vi.stubEnv(BACKEND_ENV, "vulkan");
  expect(backend()).toBe("vulkan");
});

it("is offered when the GPU runs out of memory", () => {
  expect(buildFailure("CUDA out of memory").fixes).toContainEqual({ label: "Use the processor", to: "/settings?s=device" });
});

describe("the model server", () => {
  function runtime() {
    const rt = new AudioCppRuntime();
    const started: (string | null)[] = [];
    const stopped = vi.fn();
    vi.spyOn(rt, "capability").mockResolvedValue({ available: true, reason: null, serverPath: "/audiocpp_server" });
    Object.assign(rt, {
      start: async (binaryPath: string, modelsRoot: string, on: string | null) => {
        started.push(on);
        const proc = { once: (_: string, done: () => void) => done(), on() {}, kill: stopped, exitCode: 0 };
        return { proc, baseUrl: "http://127.0.0.1:1", binaryPath, modelsRoot, backend: on, stderrTail: [], exited: null, resident: new Set(["m"]) };
      },
    });
    return { rt, started, stopped };
  }

  it("is replaced by one on the new device with the next request", async () => {
    const { rt, started } = runtime();
    await rt.ensureRunning("/models", "cuda");
    await rt.ensureRunning("/models", "cuda");
    expect(rt.isResident("m", "cuda")).toBe(true);
    expect(rt.isResident("m", "cpu")).toBe(false);
    await rt.ensureRunning("/models", "cpu");
    expect(started).toEqual(["cuda", "cpu"]);
  });

  it("isn't replaced while it renders", async () => {
    const { rt, started, stopped } = runtime();
    await rt.ensureRunning("/models", "cuda");
    Object.assign(rt, { working: 1 });
    expect(rt.isResident("m", "cpu")).toBe(true);
    await rt.ensureRunning("/models", "cpu");
    await rt.unloadModel("other", "/models", "cpu");
    expect(started).toEqual(["cuda"]);
    expect(stopped).not.toHaveBeenCalled();
  });

  it("isn't started just to unload a model", async () => {
    const { rt, started } = runtime();
    await rt.ensureRunning("/models", "cuda");
    await rt.unloadModel("m", "/models", "cpu");
    expect(started).toEqual(["cuda"]);
    expect(rt.isRunning).toBe(false);
  });
});

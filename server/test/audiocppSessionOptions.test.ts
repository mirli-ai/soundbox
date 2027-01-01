/**
 * A catalog entry's `session_options` reach audio.cpp whichever way the model
 * runs: the one-shot CLI, the resident server, and its streaming entry.
 *
 * VoxCPM2 is why they exist. audio.cpp before 0.9.6 reserves up to 10.8 GB of
 * metadata arenas for it, enough to run Windows out of commit.
 */

import { EventEmitter } from "node:events";
import { createServer } from "node:http";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PassThrough } from "node:stream";

import { WaveFile } from "wavefile";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const spawned = vi.hoisted(() => ({ args: [] as string[][] }));

vi.mock("node:child_process", async (importOriginal) => {
  const actual = await importOriginal<typeof import("node:child_process")>();
  const fs = await import("node:fs");
  return {
    ...actual,
    /** An audiocpp_cli that writes one second of silence to `--out`. */
    spawn: (_program: string, args: string[]) => {
      spawned.args.push(args);
      const wav = new WaveFile();
      wav.fromScratch(1, 48000, "16", new Int16Array(48000));
      const out = args[args.indexOf("--out") + 1];
      if (args.includes("--out")) fs.writeFileSync(out!, wav.toBuffer());
      const child = Object.assign(new EventEmitter(), {
        pid: 1,
        exitCode: null,
        signalCode: null,
        stdout: new PassThrough(),
        stderr: new PassThrough(),
        kill: () => true,
      });
      setImmediate(() => {
        child.stdout.end();
        child.stderr.end();
        child.emit("exit", 0, null);
        child.emit("close", 0, null);
      });
      return child;
    },
  };
});

import { AudioCppModel, catalogById, type PackageInstaller } from "../src/models/audiocpp.js";
import { AudioCppRuntime } from "../src/models/audiocppRuntime.js";

const VOXCPM2 = "audiocpp-voxcpm2";
const KOKORO = "audiocpp-kokoro";

type LoadRequest = Parameters<NonNullable<PackageInstaller["loadModel"]>>[0];

let tmp: string;
const previousBin = process.env.MIRLI_AUDIOCPP_BIN;

beforeEach(async () => {
  spawned.args = [];
  tmp = await mkdtemp(join(tmpdir(), "mirli-session-options-"));
  process.env.MIRLI_AUDIOCPP_BIN = join(tmp, "audiocpp_cli");
  await writeFile(process.env.MIRLI_AUDIOCPP_BIN, "");
});

afterEach(async () => {
  vi.restoreAllMocks();
  if (previousBin === undefined) delete process.env.MIRLI_AUDIOCPP_BIN;
  else process.env.MIRLI_AUDIOCPP_BIN = previousBin;
  await rm(tmp, { recursive: true, force: true });
});

function model(id: string, host: PackageInstaller | null = null): AudioCppModel {
  const m = new AudioCppModel(catalogById().get(id)!, tmp, null, tmp, host);
  vi.spyOn(m, "weightsFile").mockResolvedValue(join(tmp, "weights.gguf"));
  vi.spyOn(m, "depsInstalled").mockResolvedValue(true);
  vi.spyOn(m, "requireDeps").mockResolvedValue(undefined);
  return m;
}

function host(loads: LoadRequest[]): PackageInstaller {
  return {
    installPackage: async () => true,
    deletePackage: async () => true,
    loadModel: async (req: LoadRequest) => {
      loads.push(req);
      return true;
    },
    streamTask: async () => null,
  } as unknown as PackageInstaller;
}

/** The `--session-option` values in one spawned command line. */
const sessionArgs = (args: string[]) => args.filter((_, i) => args[i - 1] === "--session-option");

describe("session options", () => {
  const options = catalogById().get(VOXCPM2)!.session_options;

  it("keep every VoxCPM2 metadata arena small", () => {
    const sizes = Object.entries(options).filter(([key]) => key.endsWith("_context_mb"));
    expect(sizes).toHaveLength(9);
    for (const [key, value] of sizes) expect(Number(value), key).toBeLessThanOrEqual(64);
  });

  it("go to the CLI", async () => {
    const m = model(VOXCPM2);
    await m.load();
    await m.speak("Hello.", {});
    const args = spawned.args.find((a) => a.includes("--text"))!;
    expect(sessionArgs(args)).toEqual(Object.entries(options).map(([k, v]) => `${k}=${v}`));
  });

  it("are left out for a model with none", async () => {
    const m = model(KOKORO);
    await m.load();
    await m.speak("Hello.", {});
    const args = spawned.args.find((a) => a.includes("--text"))!;
    expect(args).not.toContain("--session-option");
  });

  it("go to the model server, offline and streaming", async () => {
    const loads: LoadRequest[] = [];
    const m = model(VOXCPM2, host(loads));
    await m.load();
    await m.speakStream("Hello.", {}).next().catch(() => undefined);
    expect(loads.map((l) => [l.mode, l.sessionOptions])).toEqual([
      [undefined, options],
      ["streaming", options],
    ]);
  });

  it("are posted under the name the model server reads", async () => {
    let body: Record<string, unknown> = {};
    const server = createServer(async (req, res) => {
      const chunks: Buffer[] = [];
      for await (const chunk of req) chunks.push(Buffer.from(chunk as Buffer));
      body = JSON.parse(Buffer.concat(chunks).toString());
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify({ loaded: true }));
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    try {
      const { port } = server.address() as { port: number };
      const runtime = new AudioCppRuntime();
      const running = { baseUrl: `http://127.0.0.1:${port}`, resident: new Set<string>() };
      vi.spyOn(runtime as unknown as { ensureServer: () => Promise<unknown> }, "ensureServer").mockResolvedValue(running);
      await runtime.loadModel(
        { id: "v", path: "w.gguf", family: "voxcpm2", task: "tts", sessionOptions: options },
        tmp,
        "cpu",
      );
      expect(body["session_options"]).toEqual(options);
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });
});

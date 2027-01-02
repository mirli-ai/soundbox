/**
 * Updating the managed audio.cpp runtime: which installed version is in use,
 * switching only to a version that starts, keeping the one it replaced, and
 * going back to it. Real files in a scratch data directory; GitHub is a
 * stubbed fetch. The "binary" is this Node executable, which exits 0 for
 * --version like a real audiocpp_cli does. It is copied once at most, as doing
 * it for every folder took seconds on a slow disk.
 */

import { copyFile, link, mkdir, mkdtemp, readFile, rm, utimes, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import {
  BINARY_NAME,
  InstallError,
  _resetVersionCaches,
  activeVersion,
  findManagedBinary,
  install,
  latestReleaseTag,
  rollback,
  verifyRuntime,
} from "../src/models/audiocppBinary.js";
import { Config, setConfig } from "../src/config.js";

// Windows links only to a file the user owns, which an installed Node isn't.
let programs: string;
let program: string;
beforeAll(async () => {
  programs = await mkdtemp(join(tmpdir(), "mirli-rt-program-"));
  program = join(programs, "node.exe");
  if (process.platform === "win32") await copyFile(process.execPath, program);
}, 60_000);
afterAll(() => rm(programs, { recursive: true, force: true, maxRetries: 5 }));

let data: string;
let root: string;

beforeEach(async () => {
  data = await mkdtemp(join(tmpdir(), "mirli-rt-update-"));
  root = join(data, "bin", "audiocpp");
  vi.stubEnv("MIRLI_DATA_DIR", data);
  // The install root hangs off the process-wide config, not the variable.
  setConfig(new Config(data));
  _resetVersionCaches();
});

afterEach(async () => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  await rm(data, { recursive: true, force: true });
});

/** A version directory holding a binary that runs (`works`) or a file that
 *  is not a program at all. */
async function version(name: string, works: boolean, mtime?: Date): Promise<string> {
  const dir = join(root, name);
  await mkdir(dir, { recursive: true });
  const bin = join(dir, BINARY_NAME);
  if (works) {
    if (process.platform === "win32") await link(program, bin);
    else await writeFile(bin, `#!/bin/sh\nexec "${process.execPath}" "$@"\n`, { mode: 0o755 });
  } else {
    await writeFile(bin, "not a program");
  }
  if (mtime) await utimes(dir, mtime, mtime);
  return bin;
}

/** GitHub's "latest release" answer, with no assets: anything that gets as
 *  far as picking a download fails, which is what the tests below rely on. */
function stubLatest(tag: string) {
  const fetchMock = vi.fn(async () => new Response(JSON.stringify({ tag_name: tag, assets: [] }), { status: 200 }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

const active = async () => JSON.parse(await readFile(join(root, "active.json"), "utf-8"));

describe("which managed version is in use", () => {
  it("falls back to the newest directory when there is no pointer", async () => {
    await version("release-0.6.1", true, new Date(2026, 0, 1));
    const newer = await version("v0.9.7", true, new Date(2026, 5, 1));
    expect(await findManagedBinary()).toBe(newer);
  });

  it("follows active.json over directory times", async () => {
    const old = await version("release-0.6.1", true, new Date(2026, 5, 1));
    await version("v0.9.7", true, new Date(2026, 0, 1));
    await writeFile(join(root, "active.json"), JSON.stringify({ version: "release-0.6.1", previous: null }));
    expect(await findManagedBinary()).toBe(old);
    expect(await activeVersion()).toBe("release-0.6.1");
  });

  it("ignores a pointer that names a path outside the install root", async () => {
    const only = await version("v0.9.7", true);
    await writeFile(join(root, "active.json"), JSON.stringify({ version: "../../evil", previous: null }));
    expect(await findManagedBinary()).toBe(only);
  });
});

describe("verifyRuntime", () => {
  it("passes a binary that starts and fails one that cannot", async () => {
    await version("good", true);
    await version("bad", false);
    expect(await verifyRuntime(join(root, "good"))).toBeNull();
    expect(await verifyRuntime(join(root, "bad"))).toMatch(/--version exited with code/);
  });
});

describe("updating to the newest release", () => {
  it("switches to a newer version already on disk without downloading it, and keeps the old one", async () => {
    await version("release-0.5", true, new Date(2026, 0, 1));
    await version("release-0.6.1", true, new Date(2026, 1, 1));
    const target = await version("v0.9.7", true, new Date(2025, 0, 1));
    await writeFile(join(root, "active.json"), JSON.stringify({ version: "release-0.6.1", previous: "release-0.5" }));
    const fetchMock = stubLatest("v0.9.7");

    expect(await install()).toBe(target);

    expect(await active()).toEqual({ version: "v0.9.7", previous: "release-0.6.1" });
    expect(await findManagedBinary()).toBe(target);
    // Only the release-metadata call: nothing was downloaded.
    expect(fetchMock).toHaveBeenCalledTimes(1);
    // Kept: the new one and the one it replaced. Anything older is removed.
    expect(existsSync(join(root, "release-0.6.1"))).toBe(true);
    expect(existsSync(join(root, "release-0.5"))).toBe(false);
  });

  it("keeps the current version when the new one cannot be installed", async () => {
    const current = await version("release-0.6.1", true);
    await writeFile(join(root, "active.json"), JSON.stringify({ version: "release-0.6.1", previous: null }));
    // On disk but broken, so it is reinstalled, and the stub has no assets.
    await version("v0.9.7", false);
    stubLatest("v0.9.7");

    await expect(install()).rejects.toBeInstanceOf(InstallError);

    expect(await active()).toEqual({ version: "release-0.6.1", previous: null });
    expect(await findManagedBinary()).toBe(current);
  });

  it("goes back to the version an update replaced", async () => {
    const old = await version("release-0.6.1", true);
    await version("v0.9.7", true);
    await writeFile(join(root, "active.json"), JSON.stringify({ version: "v0.9.7", previous: "release-0.6.1" }));

    expect(await rollback()).toBe("release-0.6.1");
    expect(await findManagedBinary()).toBe(old);
    expect(await active()).toEqual({ version: "release-0.6.1", previous: "v0.9.7" });
  });

  it("refuses a rollback with nothing to go back to", async () => {
    await version("v0.9.7", true);
    await expect(rollback()).rejects.toBeInstanceOf(InstallError);
  });
});

describe("latestReleaseTag", () => {
  it("asks GitHub once and reuses the answer", async () => {
    const fetchMock = stubLatest("v0.9.7");
    expect(await latestReleaseTag(1_000)).toBe("v0.9.7");
    expect(await latestReleaseTag(2_000)).toBe("v0.9.7");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("answers null when GitHub can't be reached, and doesn't retry at once", async () => {
    const fetchMock = vi.fn(async () => {
      throw new TypeError("fetch failed");
    });
    vi.stubGlobal("fetch", fetchMock);
    expect(await latestReleaseTag(1_000)).toBeNull();
    expect(await latestReleaseTag(2_000)).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

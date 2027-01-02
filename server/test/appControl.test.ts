/**
 * Windows refusing to run the audio.cpp runtime (issue #287). The block itself
 * can't be staged without changing a PC's security settings, so these feed in
 * what Windows hands back: Node's `spawn UNKNOWN`, the 0xC0E90002 exit code
 * and `reg query` output. On Windows, a file that is not a program produces
 * the same `spawn UNKNOWN` for real.
 */

import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const reg = vi.hoisted(() => ({ state: "0x0" }));
vi.mock("node:child_process", async (importActual) => {
  const actual = await importActual<typeof import("node:child_process")>();
  return {
    ...actual,
    // Only ever called for reg.exe here.
    execFile: (_file: string, _args: string[], _opts: object, done: (err: null, stdout: string) => void) =>
      done(null, `    VerifiedAndReputablePolicyState    REG_DWORD    ${reg.state}\r\n`),
  };
});

import { explainBlocked, parsePolicyState } from "../src/models/appControl.js";
import { runChild } from "../src/models/audiocpp.js";
import { BINARY_NAME, verifyRuntime } from "../src/models/audiocppBinary.js";
import { buildFailure } from "../src/failure.js";
import { run } from "../src/sing.js";

const unknown = Object.assign(new Error("spawn UNKNOWN"), { code: "UNKNOWN", errno: -4094 });
const on = async () => true;
const off = async () => false;

describe("parsePolicyState", () => {
  it.each([
    ["0x1", true],
    ["0x2", false],
    ["0x0", false],
  ])("%s → %s", (value, expected) => {
    const out = `\r\nHKEY_LOCAL_MACHINE\\SYSTEM\\CurrentControlSet\\Control\\CI\\Policy\r\n    VerifiedAndReputablePolicyState    REG_DWORD    ${value}\r\n\r\n`;
    expect(parsePolicyState(out)).toBe(expected);
  });

  it("reads anything else as off", () => {
    expect(parsePolicyState("")).toBe(false);
  });
});

describe("explainBlocked", () => {
  it("names Smart App Control when it is on and the program was refused", async () => {
    expect(await explainBlocked("audiocpp_cli.exe", { error: unknown }, "win32", on)).toBe(
      "Windows Smart App Control blocked audiocpp_cli.exe.",
    );
  });

  it("does not blame it for a damaged file when it is off", async () => {
    expect(await explainBlocked("audiocpp_cli.exe", { error: unknown }, "win32", off)).toBeNull();
  });

  it("recognises a refused library by its exit code, signed or unsigned", async () => {
    for (const code of [0xc0e90002, 0xc0e90002 | 0]) {
      expect(await explainBlocked("audiocpp_cli.exe", { code }, "win32", on)).toMatch(
        /^Windows Smart App Control blocked a library/,
      );
      expect(await explainBlocked("audiocpp_cli.exe", { code }, "win32", off)).toMatch(
        /^A Windows app control policy blocked a library/,
      );
    }
  });

  it("leaves other failures, and other systems, alone", async () => {
    const missing = Object.assign(new Error("spawn ENOENT"), { code: "ENOENT" });
    expect(await explainBlocked("x", { error: missing }, "win32", on)).toBeNull();
    expect(await explainBlocked("x", { code: 1 }, "win32", on)).toBeNull();
    expect(await explainBlocked("x", { code: null }, "win32", on)).toBeNull();
    expect(await explainBlocked("x", { error: unknown }, "linux", on)).toBeNull();
  });
});

describe.runIf(process.platform === "win32")("a runtime Windows will not start", () => {
  let dir: string;
  let binary: string;
  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), "mirli-appcontrol-"));
    binary = join(dir, BINARY_NAME);
    await writeFile(binary, "not a program");
  });
  afterEach(async () => {
    reg.state = "0x0";
    await rm(dir, { recursive: true, force: true });
  });

  it("says so when a render starts it", async () => {
    reg.state = "0x1";
    const exc = await runChild(binary, ["--version"]).catch((e: unknown) => e);
    const failure = buildFailure(exc);
    expect(failure.topic).toBe("app_control_blocked");
    expect(failure.terminal).toBe(true);
    expect(failure.detail).toContain("spawn UNKNOWN");
  });

  it("says so when singing starts it", async () => {
    reg.state = "0x1";
    const exc = await run(binary, ["--version"]).catch((e: unknown) => e);
    expect(buildFailure(exc).topic).toBe("app_control_blocked");
  });

  it("says so when an install checks it", async () => {
    reg.state = "0x1";
    expect(await verifyRuntime(dir)).toBe(`Windows Smart App Control blocked ${BINARY_NAME}`);
  });

  it("reports a runtime that cannot start when Smart App Control is off", async () => {
    const exc = await runChild(binary, ["--version"]).catch((e: unknown) => e);
    expect(buildFailure(exc).topic).toBe("runtime_missing");
    expect(await verifyRuntime(dir)).toMatch(/--version exited with code/);
  });
});

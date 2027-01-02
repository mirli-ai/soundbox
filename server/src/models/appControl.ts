/**
 * Telling "Windows refused to run this file" apart from every other reason a
 * program does not start.
 *
 * Smart App Control, and the App Control policies companies set, block
 * programs and libraries that are neither signed nor known to Microsoft. The
 * audio.cpp builds are unsigned, so they can be blocked (issue #287). Nothing
 * in Mirli can or should get round that; what it can do is say so, instead of
 * showing "spawn UNKNOWN".
 *
 * A block reaches us in one of two ways:
 *
 * - The program itself is refused. CreateProcess fails with Windows error
 *   4551 (ERROR_SYSTEM_INTEGRITY_POLICY_VIOLATION). libuv has no name for it,
 *   so Node throws `spawn UNKNOWN`. A damaged .exe gives the same error, so
 *   this only counts as a block when Smart App Control is on.
 * - A library it loads is refused. The program starts and ends at once with
 *   the status 0xC0E90002 (STATUS_SYSTEM_INTEGRITY_POLICY_VIOLATION), which
 *   means nothing else.
 */

import { execFile } from "node:child_process";
import { join } from "node:path";

/** STATUS_SYSTEM_INTEGRITY_POLICY_VIOLATION, as an unsigned exit code. */
const STATUS_POLICY_VIOLATION = 0xc0e90002;

const POLICY_KEY = "HKLM\\SYSTEM\\CurrentControlSet\\Control\\CI\\Policy";
const POLICY_VALUE = "VerifiedAndReputablePolicyState";

/**
 * Whether `reg query` says Smart App Control is enforcing. 1 is on, 2 is
 * evaluation (which blocks nothing) and 0 is off:
 * https://learn.microsoft.com/en-us/windows/apps/develop/smart-app-control/test-your-app-with-smart-app-control
 * Exported for tests.
 */
export function parsePolicyState(stdout: string): boolean {
  const match = /VerifiedAndReputablePolicyState\s+REG_DWORD\s+0x([0-9a-f]+)/i.exec(stdout);
  return match !== null && parseInt(match[1]!, 16) === 1;
}

/** Whether Smart App Control is on. Only reads; false when it can't tell,
 *  which includes Windows 10, where it does not exist. Never throws. */
export function smartAppControlOn(): Promise<boolean> {
  if (process.platform !== "win32") return Promise.resolve(false);
  const systemRoot = process.env.SystemRoot || process.env.windir || "C:\\Windows";
  return new Promise((resolve) => {
    execFile(
      join(systemRoot, "System32", "reg.exe"),
      ["query", POLICY_KEY, "/v", POLICY_VALUE],
      { timeout: 5_000, windowsHide: true },
      (err, stdout) => resolve(!err && parsePolicyState(String(stdout))),
    );
  });
}

/** How a program failed: the error spawning it, or the code it exited with. */
export interface StartFailure {
  error?: unknown;
  code?: number | null;
}

/**
 * One sentence saying Windows blocked `name`, or null when that is not what
 * happened. `failure.ts` recognises the wording.
 */
export async function explainBlocked(
  name: string,
  failure: StartFailure,
  platform: NodeJS.Platform = process.platform,
  isOn: () => Promise<boolean> = smartAppControlOn,
): Promise<string | null> {
  if (platform !== "win32") return null;
  // `>>> 0`: the same status can arrive as a negative 32-bit number.
  const refusedLibrary = typeof failure.code === "number" && failure.code >>> 0 === STATUS_POLICY_VIOLATION;
  const refusedProgram = (failure.error as NodeJS.ErrnoException | undefined)?.code === "UNKNOWN";
  if (!refusedLibrary && !refusedProgram) return null;
  const on = await isOn();
  const what = refusedLibrary ? `a library ${name} needs` : name;
  if (on) return `Windows Smart App Control blocked ${what}.`;
  return refusedLibrary ? `A Windows app control policy blocked ${what}.` : null;
}

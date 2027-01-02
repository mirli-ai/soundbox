import { spawn } from "node:child_process";
import { dirname } from "node:path";

import { HttpError } from "./routes/helpers.js";

/** The command that opens this platform's file manager with `path` selected. */
export function revealCommand(path: string, platform: NodeJS.Platform = process.platform): [string, string[]] {
  // Quoted here, not by Node: explorer takes a bare comma for the end of the path.
  if (platform === "win32") return ["explorer.exe", [`/select,"${path}"`]];
  if (platform === "darwin") return ["open", ["-R", path]];
  return ["xdg-open", [dirname(path)]];
}

/** Open the OS file manager with `path` selected. Refused with a reason when
 *  there is none to open, as on a server without a desktop. */
export async function revealInFileManager(path: string, [command, args] = revealCommand(path)): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const child = spawn(command, args, { detached: true, stdio: "ignore", windowsVerbatimArguments: true });
    child.once("spawn", () => {
      child.unref();
      resolve();
    });
    child.on("error", () => reject(new HttpError(501, "There is no file manager to open on the computer Mirli runs on.")));
  });
}

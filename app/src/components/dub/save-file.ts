/**
 * Where an export is written: a file or folder the user picks, as it is made,
 * or else an ordinary download. Ask from the click itself; browsers refuse a
 * picker that comes much later.
 */

import { saveBlob } from "@/lib/format";

/** `make` writes to the stream and leaves it open, or returns the file when there is none. */
type Make = (to: FileSystemWritableFileStream | null) => Promise<Blob | null>;
export type Save = (fileName: string, make: Make) => Promise<void>;

type Handle = FileSystemFileHandle & { remove?: () => Promise<void> };
/** Chrome and Edge only. */
interface Pickers {
  showSaveFilePicker?: (options: { suggestedName: string }) => Promise<Handle>;
  showDirectoryPicker?: (options: { mode: "readwrite" }) => Promise<FileSystemDirectoryHandle>;
}
const pickers = () => window as Window & Pickers;

const download: Save = async (fileName, make) => {
  const file = await make(null);
  if (file) saveBlob(file, fileName);
};

async function writeTo(handle: Handle, make: Make): Promise<void> {
  const stream = await handle.createWritable();
  try {
    await make(stream);
    await stream.close();
  } catch (error) {
    await stream.abort().catch(() => {});
    // Picking a name has already made an empty file.
    const size = await handle.getFile().then((f) => f.size, () => null);
    if (size === 0) await handle.remove?.().catch(() => {});
    throw error;
  }
}

/** Null when the user closed the picker. One the browser won't open here means a download. */
async function pick<T>(open: () => Promise<T>, save: (picked: T) => Save): Promise<Save | null> {
  try {
    return save(await open());
  } catch (error) {
    return error instanceof DOMException && error.name === "AbortError" ? null : download;
  }
}

export async function chooseFile(suggestedName: string): Promise<Save | null> {
  const { showSaveFilePicker } = pickers();
  if (!showSaveFilePicker) return download;
  return await pick(
    () => showSaveFilePicker.call(window, { suggestedName }),
    (handle) => (_name, make) => writeTo(handle, make),
  );
}

/** "Talk.mp4", or "Talk (2).mp4" when there is one already, as downloads do. */
export async function freeName(name: string, taken: (name: string) => Promise<boolean>): Promise<string> {
  const dot = name.lastIndexOf(".");
  let free = name;
  for (let n = 2; await taken(free); n++) free = `${name.slice(0, dot)} (${n})${name.slice(dot)}`;
  return free;
}

/** For several files: a browser lets one click save only one. */
export async function chooseFolder(): Promise<Save | null> {
  const { showDirectoryPicker } = pickers();
  if (!showDirectoryPicker) return download;
  return await pick(
    () => showDirectoryPicker.call(window, { mode: "readwrite" }),
    (folder) => async (fileName, make) => {
      const taken = (name: string) =>
        folder.getFileHandle(name).then(
          () => true,
          (error: unknown) => !(error instanceof DOMException && error.name === "NotFoundError"),
        );
      const handle = await folder.getFileHandle(await freeName(fileName, taken), { create: true });
      await writeTo(handle, make);
    },
  );
}

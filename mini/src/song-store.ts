/**
 * Mini's takes, kept in this browser between visits.
 *
 * IndexedDB, not localStorage: a 30 s stereo take is about 5.8 MB of WAV and
 * localStorage holds about 5 MB of strings per site. A database of Mini's own
 * ("mirli-mini-v1"): the model's caches are deleted by name when the model
 * is, and songs must outlive that. `sounds` holds each take's details (no
 * `file`: blob URLs die with the page) and `audio` its WAV, by sound id.
 *
 * The WAV is kept as bytes (an ArrayBuffer), not a Blob: Chromium keeps a
 * stored Blob as a file of its own, and after a reload reading it back failed
 * with NotReadableError (seen in the desktop app's browser pane). Bytes are
 * stored inline and always read back.
 */

import type { Sound } from "@/lib/api";

const DB = "mirli-mini-v1";
const META = "sounds";
const AUDIO = "audio";

let opening: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  opening ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore(META, { keyPath: "id" });
      req.result.createObjectStore(AUDIO);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return opening;
}

function done(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = tx.onabort = () => reject(tx.error ?? new DOMException("Aborted", "AbortError"));
  });
}

type Stored = Omit<Sound, "file">;

const stored = (s: Sound): Stored => {
  const { file: _file, ...rest } = s;
  return rest;
};

/** Keep a new take: its details and its audio, in one transaction. */
export async function saveSong(sound: Sound, wav: Blob): Promise<void> {
  const bytes = await wav.arrayBuffer();
  const db = await open();
  const tx = db.transaction([META, AUDIO], "readwrite");
  tx.objectStore(META).put(stored(sound));
  tx.objectStore(AUDIO).put(bytes, sound.id);
  await done(tx);
}

/** Rename, favourite, tag: the details only. */
export async function updateSong(sound: Sound): Promise<void> {
  const db = await open();
  const tx = db.transaction(META, "readwrite");
  tx.objectStore(META).put(stored(sound));
  await done(tx);
}

export async function deleteSong(id: string): Promise<void> {
  const db = await open();
  const tx = db.transaction([META, AUDIO], "readwrite");
  tx.objectStore(META).delete(id);
  tx.objectStore(AUDIO).delete(id);
  await done(tx);
}

/** Every kept take, newest first, each with a fresh blob URL for its audio. */
export async function loadSongs(): Promise<Sound[]> {
  const db = await open();
  const tx = db.transaction([META, AUDIO], "readonly");
  const metas = await new Promise<Stored[]>((resolve, reject) => {
    const req = tx.objectStore(META).getAll();
    req.onsuccess = () => resolve(req.result as Stored[]);
    req.onerror = () => reject(req.error);
  });
  const out: Sound[] = [];
  for (const m of metas) {
    const wav = await new Promise<unknown>((resolve, reject) => {
      const req = tx.objectStore(AUDIO).get(m.id);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    // Details without audio bytes: evicted, or an unreadable Blob from an
    // earlier build. Nothing to play, so leave it out.
    if (wav instanceof ArrayBuffer) out.push({ ...m, file: URL.createObjectURL(new Blob([wav], { type: "audio/wav" })) });
  }
  return out.sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export function isQuotaError(e: unknown): boolean {
  return e instanceof DOMException && (e.name === "QuotaExceededError" || e.name === "NS_ERROR_DOM_QUOTA_REACHED");
}

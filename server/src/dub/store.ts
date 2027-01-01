/**
 * Dubs on disk: `<profile>/dubs/<id>/`, one folder each, holding `dub.json`,
 * the video as it was dropped, its audio, the two halves it was split into and
 * one WAV per take. Deleting the folder deletes the dub.
 */

import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import type { Config } from "../config.js";

export interface DubTake {
  /** File name inside the dub's folder. Changes with every take. */
  file: string;
  /** What it says: the take is stale once the line's translation differs. */
  text: string;
  /** The voice it was read in; null is the speaker's own. */
  voice_id: string | null;
  duration_s: number;
  seed: number;
  /** What the listen-back check heard, or null when it did not run. */
  heard: string | null;
  /** "garbled (64% of words wrong)", or null when the take passed. */
  problem: string | null;
}

export interface DubLine {
  id: string;
  start_s: number;
  end_s: number;
  source: string;
  target: string;
  /** The source text `target` was translated from; stale once it differs. */
  translated_from: string | null;
  take: DubTake | null;
}

export interface Dub {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
  duration_s: number;
  /** The dropped file's name and type, for the player and the export. */
  video: { file: string; original_name: string; mime: string; ready: boolean };
  audio_ready: boolean;
  source_language: "en";
  target_language: "es";
  /** A library voice, or null for the speaker's own. */
  voice_id: string | null;
  /** When the user confirmed they may use the speaker's voice. */
  consent_at: string | null;
  /** Loudness of the original speech, which the takes are brought to. */
  speech_lufs: number | null;
  /** Which version of the mix is on disk (`DubService.mix`). */
  mixed: string | null;
  lines: DubLine[];
}

const ID = /^[0-9a-f-]{36}$/;

export class DubStore {
  constructor(private readonly config: Config) {}

  private get root(): string {
    return join(this.config.paths.root, "dubs");
  }

  /** The dub's folder. Throws on an id that is not one of ours. */
  dir(id: string): string {
    if (!ID.test(id)) throw new Error("Invalid dub id.");
    return join(this.root, id);
  }

  path(id: string, file: string): string {
    if (!/^[a-z0-9][a-z0-9.-]*$/i.test(file) || file.includes("..")) throw new Error("Invalid file name.");
    return join(this.dir(id), file);
  }

  get(id: string): Dub | null {
    if (!ID.test(id)) return null;
    const path = join(this.dir(id), "dub.json");
    if (!existsSync(path)) return null;
    return JSON.parse(readFileSync(path, "utf8")) as Dub;
  }

  list(): Dub[] {
    if (!existsSync(this.root)) return [];
    const out: Dub[] = [];
    for (const id of readdirSync(this.root)) {
      try {
        const dub = this.get(id);
        if (dub) out.push(dub);
      } catch {
        // One unreadable folder must not hide the rest.
      }
    }
    return out.sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  save(dub: Dub): Dub {
    mkdirSync(this.dir(dub.id), { recursive: true });
    const path = join(this.dir(dub.id), "dub.json");
    writeFileSync(`${path}.tmp`, JSON.stringify({ ...dub, updated_at: new Date().toISOString() }, null, 2), "utf8");
    renameSync(`${path}.tmp`, path);
    return this.get(dub.id)!;
  }

  /**
   * Read, change, write, with nothing in between: a job and an edit in the
   * page both change the same dub. Null when it has been deleted.
   */
  update(id: string, change: (dub: Dub) => void): Dub | null {
    const dub = this.get(id);
    if (!dub) return null;
    change(dub);
    return this.save(dub);
  }

  removeFile(id: string, file: string): void {
    rmSync(this.path(id, file), { force: true });
  }

  remove(id: string): void {
    rmSync(this.dir(id), { recursive: true, force: true });
  }
}

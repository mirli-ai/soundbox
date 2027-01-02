/**
 * Dubs on disk: `<profile>/dubs/<id>/`, one folder each, holding `dub.json`,
 * the video as it was dropped, its audio, the two halves it was split into and
 * one WAV per take. Deleting the folder deletes the dub.
 *
 * A dub is one video and any number of languages. What is said, when and by
 * whom is kept once; each language has its own translation, takes and mix.
 */

import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import type { Config } from "../config.js";
import { referenceSpan } from "./lines.js";

export interface DubTake {
  /** File name inside the dub's folder. Changes with every take. */
  file: string;
  /** What it says: the take is stale once the line's translation differs. */
  text: string;
  /** The voice it was read in (`voiceKey`): stale once the line's differs. */
  voice: string;
  duration_s: number;
  seed: number;
  /** What the listen-back check heard, or null when it did not run. */
  heard: string | null;
  /** "garbled (64% of words wrong)", or null when the take passed. */
  problem: string | null;
}

export interface DubSpeaker {
  id: string;
  name: string;
  /** A library voice, or null for the speaker's own. */
  voice_id: string | null;
}

export interface DubLine {
  id: string;
  start_s: number;
  end_s: number;
  source: string;
  /** A `DubSpeaker` id. */
  speaker: string;
}

/** One line in one language. */
export interface DubText {
  text: string;
  /** The source text it was translated from; stale once it differs. */
  translated_from: string | null;
  take: DubTake | null;
}

export interface DubLanguage {
  /** Which version of the mix is on disk (`DubService.mix`). */
  mixed: string | null;
  /** By line id. A line that is missing has not been translated. */
  lines: Record<string, DubText>;
}

export interface Dub {
  version: 2;
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
  duration_s: number;
  /** The dropped file's name and type, for the player and the export. */
  video: { file: string; original_name: string; mime: string; ready: boolean };
  audio_ready: boolean;
  /** What the user said is spoken, or null to have it detected. */
  source_choice: string | null;
  /** What is spoken; null until it is known. */
  source_language: string | null;
  speakers: DubSpeaker[];
  /** How many there have ever been: the id of one who is gone is never given out again. */
  speakers_made: number;
  /** When the user confirmed they may use the voices in the video. */
  consent_at: string | null;
  /** Loudness of the original speech, which the takes are brought to. */
  speech_lufs: number | null;
  lines: DubLine[];
  /** By language code, in the order they were added. */
  languages: Record<string, DubLanguage>;
}

/** The first version: English to Spanish, one speaker. */
interface DubV1 extends Omit<Dub, "version" | "source_choice" | "speakers" | "speakers_made" | "lines" | "languages"> {
  target_language: string;
  voice_id: string | null;
  mixed: string | null;
  lines: {
    id: string;
    start_s: number;
    end_s: number;
    source: string;
    target: string;
    translated_from: string | null;
    take: (Omit<DubTake, "voice"> & { voice_id: string | null }) | null;
  }[];
}

const FIRST_SPEAKER = "s1";

export const newSpeaker = (n: number): DubSpeaker => ({ id: `s${n}`, name: `Speaker ${n}`, voice_id: null });

export const speakerOf = (dub: Dub, line: DubLine): DubSpeaker =>
  dub.speakers.find((s) => s.id === line.speaker) ?? dub.speakers[0]!;

/** The stretch of the video a speaker's own voice is copied from: where they speak longest. */
export function ownSpan(dub: Dub, speaker: DubSpeaker): { start_s: number; end_s: number } | null {
  // Another speaker's line in between ends a stretch.
  const runs: DubLine[][] = [];
  let before: DubSpeaker | null = null;
  for (const line of dub.lines) {
    const by = speakerOf(dub, line);
    if (by.id === speaker.id) {
      if (before?.id === speaker.id) runs.at(-1)!.push(line);
      else runs.push([line]);
    }
    before = by;
  }
  const spans = runs.flatMap((run) => referenceSpan(run.map((l) => ({ ...l, text: l.source }))) ?? []);
  return spans.sort((a, b) => b.end_s - b.start_s - (a.end_s - a.start_s))[0] ?? null;
}

/**
 * Identifies the voice a speaker is read in: a library one, or their own. Their
 * own changes when it is copied from another part of the video, as it is once
 * somebody else's lines stop counting as theirs.
 */
export function voiceKey(dub: Dub, speaker: DubSpeaker): string {
  if (speaker.voice_id !== null) return speaker.voice_id;
  const span = ownSpan(dub, speaker);
  return `own:${speaker.id}@${span ? `${span.start_s}-${span.end_s}` : "none"}`;
}

/** A dub as this version stores it, whichever version wrote it. */
export function upgrade(raw: Dub | DubV1): Dub {
  if ("version" in raw) return raw;
  const { target_language, voice_id, mixed, lines, ...rest } = raw;
  const speaker = { ...newSpeaker(1), voice_id };
  const dub: Dub = {
    ...rest,
    version: 2,
    source_choice: raw.source_language,
    speakers: [speaker],
    speakers_made: 1,
    lines: lines.map(({ id, start_s, end_s, source }) => ({ id, start_s, end_s, source, speaker: FIRST_SPEAKER })),
    languages: {},
  };
  const own = voiceKey(dub, { ...speaker, voice_id: null });
  dub.languages[target_language] = {
    mixed,
    lines: Object.fromEntries(
      lines.map(({ id, target, translated_from, take }) => {
        if (!take) return [id, { text: target, translated_from, take: null }];
        const { voice_id: read, ...kept } = take;
        return [id, { text: target, translated_from, take: { ...kept, voice: read ?? own } }];
      }),
    ),
  };
  return dub;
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
    return upgrade(JSON.parse(readFileSync(path, "utf8")) as Dub | DubV1);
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

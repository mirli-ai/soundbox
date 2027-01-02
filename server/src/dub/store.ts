/**
 * Dubs on disk: `<profile>/dubs/<id>/`, one folder each, holding `dub.json`,
 * the video as it was dropped, its audio, the two halves it was split into, one
 * WAV per take and the dubbed sounds. Deleting the folder deletes the dub.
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
  /** By line id. A line that is missing has not been translated. */
  lines: Record<string, DubText>;
}

/** How subtitles look, in the player and burned into a video. */
export interface SubtitleStyle {
  size: "small" | "medium" | "large";
  position: "bottom" | "top";
  /** #rrggbb */
  color: string;
  background: "outline" | "box" | "none";
  font: "sans" | "serif" | "mono";
}

export const PLAIN_STYLE: SubtitleStyle = { size: "medium", position: "bottom", color: "#ffffff", background: "outline", font: "sans" };

/** One section of the video, on its way from sound to lines. */
export interface TranscriptSection {
  start_s: number;
  end_s: number;
  /** What was heard; null until it has been listened to. */
  said: { text: string; language: string | null } | null;
  lines: Omit<DubLine, "id" | "speaker">[] | null;
}

export interface Dub {
  version: 2;
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
  duration_s: number;
  /** The dropped file's name and type, for the player and the export.
   *  Null for a dub made from a subtitle file alone, which has no sound of its own either. */
  video: { file: string; original_name: string; mime: string; ready: boolean } | null;
  audio_ready: boolean;
  origin: "speech" | "subtitles";
  /** How much of the sound has been split into speech and the rest, from the start. */
  separated_s: number;
  /** The first transcription while it is not finished, and the language it was asked for in. */
  transcript: { choice: string | null; sections: TranscriptSection[] } | null;
  subtitle_style: SubtitleStyle;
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

/** What dubs had no need for while they were two minutes at most. */
type Added = "origin" | "separated_s" | "transcript" | "subtitle_style";
type Short = Omit<Dub, Added> & Partial<Pick<Dub, Added>>;

const withAdded = (dub: Short): Dub => ({
  origin: "speech",
  separated_s: dub.lines.length ? dub.duration_s : 0,
  transcript: null,
  subtitle_style: PLAIN_STYLE,
  ...dub,
});

/** The first version: English to Spanish, one speaker. */
interface DubV1 extends Omit<Dub, "version" | "source_choice" | "speakers" | "speakers_made" | "lines" | "languages" | Added> {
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
export function upgrade(raw: Short | DubV1): Dub {
  if ("version" in raw) return withAdded(raw);
  const { target_language, voice_id, mixed: _mixed, lines, ...rest } = raw;
  const speaker = { ...newSpeaker(1), voice_id };
  const dub: Dub = withAdded({
    ...rest,
    version: 2,
    source_choice: raw.source_language,
    speakers: [speaker],
    speakers_made: 1,
    lines: lines.map(({ id, start_s, end_s, source }) => ({ id, start_s, end_s, source, speaker: FIRST_SPEAKER })),
    languages: {},
  });
  const own = voiceKey(dub, { ...speaker, voice_id: null });
  dub.languages[target_language] = {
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

  get root(): string {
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

  has(id: string): boolean {
    return existsSync(this.path(id, "dub.json"));
  }

  get(id: string): Dub | null {
    if (!ID.test(id)) return null;
    const path = join(this.dir(id), "dub.json");
    if (!existsSync(path)) return null;
    return upgrade(JSON.parse(readFileSync(path, "utf8")) as Short | DubV1);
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
    const saved = { ...dub, updated_at: new Date().toISOString() };
    writeFileSync(`${path}.tmp`, JSON.stringify(saved), "utf8");
    renameSync(`${path}.tmp`, path);
    return saved;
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

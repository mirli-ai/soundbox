/**
 * Dubs a video into any number of languages.
 *
 * `submitPrepare` splits the speech from the music and writes down what is
 * said, when and in which language. Every language is made from that:
 * `submitTranslate` translates it and `submitSpeak` reads the translation in
 * each speaker's voice (or a library one), listens back to every take and
 * reads again the ones that came out wrong. In between, the user can change
 * any line. Long videos go through in sections (`sections.ts`), and every job
 * starts from what the last one finished. The page reads and writes the video file itself (docs/DUBBING.md
 * says why), so this only ever handles audio and text.
 */

import { createHash, randomInt, randomUUID } from "node:crypto";
import { existsSync, readdirSync, renameSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";

import * as dsp from "../audio/dsp.js";
import * as qa from "../audio/qa.js";
import { readWavPart, wavInfo, writeWavPart } from "../audio/wavFile.js";
import { cues, toSrt, toVtt, type CaptionFormat, type Cue } from "../captions.js";
import { CancelledJob, ModelError } from "../errors.js";
import type { JobHandle } from "../jobs.js";
import type { Job } from "../schemas.js";
import type { MirliService } from "../service.js";
import { LocalDubEngine, type Clip, type DubEngine, type Report } from "./engine.js";
import { inputLanguage, outputLanguage, type OutputLanguage } from "./languages.js";
import { addClip, fitTake, MIX_PEAK_DB, placeTakes, slice, splitLines, timeText, type Placement, type SourceLine } from "./lines.js";
import { isSilent } from "./pieces.js";
import { Pace } from "./pace.js";
import { evenSections, MARGIN_S, SECTION_S, speechSections } from "./sections.js";
import {
  DubStore,
  newSpeaker,
  ownSpan,
  PLAIN_STYLE,
  speakerOf,
  voiceKey,
  type Dub,
  type DubLanguage,
  type DubLine,
  type DubSpeaker,
  type DubTake,
  type DubText,
  type TranscriptSection,
} from "./store.js";
import { spokenSeconds } from "./text.js";

/** Longest video, seconds. */
export const MAX_DUB_S = 1800;
/** How many times a line is read before its best take is kept. */
const ROUNDS = 3;
/** Lines read, checked and kept before the next ones begin: what stopping a job can lose. */
const BATCH = 40;
/** Seconds of the dubbed sound put together at a time. */
const MIX_PART_S = 30;
/** Most disk the dubbed sounds of one dub may take. The oldest go first, and are made again when asked for. */
const MIXES_BYTES = 1.5 * 1024 ** 3;
/** What a dub with no video plays after its last line. */
const TAIL_S = 1;
/** For a dub with no sound of its own. */
const SILENCE = { channels: 1, sampleRate: 48_000 };

const VOCALS = "vocals.wav";
const BACKGROUND = "background.wav";
const AUDIO = "audio.wav";
/** Most speakers one video can have. */
export const MAX_SPEAKERS = 8;

const BUSY = "Wait for this dub's job to finish, or cancel it.";

const mixFile = (code: string, version: string) => `mix-${code}-${version}.wav`;
const referenceFile = (speaker: string) => `reference-${speaker}.wav`;

/** One line in one language, as the page sees it. */
export interface TextView extends DubText {
  line_id: string;
  /** The original changed after this was translated. */
  translation_stale: boolean;
  /** The words or the voice changed after this was spoken. */
  take_stale: boolean;
  /** Roughly how long it takes to say, for a line with no up-to-date take. */
  estimate_s: number | null;
  place: Omit<Placement, "id"> | null;
}

export interface LanguageView {
  code: string;
  lines: TextView[];
  /** Changes whenever the dubbed audio does; null while there is none. */
  mix_version: string | null;
}

/** A dub as the page sees it: the stored one plus what follows from it. */
export interface DubView extends Omit<Dub, "languages" | "transcript" | "separated_s"> {
  languages: LanguageView[];
  /** How far writing down the words has got; null before it starts and once it is complete. */
  unfinished: { done: number; total: number } | null;
  /** The job working on this dub now, or waiting to. */
  job_id: string | null;
}

/** Chinese and Japanese numbers can be written either way, and sound the same. */
const HAN_NUMBERS = /[〇零一二三四五六七八九十百千万萬亿億两兩]/gu;

/** Numbers in digits aren't compared, so where only one side has digits the other's are left out too. */
function sameNumbers(text: string, heard: string): [string, string] {
  if (/\p{Nd}/u.test(text) === /\p{Nd}/u.test(heard) || !/\p{Script=Han}/u.test(text + heard)) return [text, heard];
  return [text.replace(HAN_NUMBERS, ""), heard.replace(HAN_NUMBERS, "")];
}

/** "garbled", or null when `heard` is close enough to `text`. */
export function judgeTake(text: string, heard: string): { score: number; problem: string | null } {
  const [said, back] = sameNumbers(text, heard);
  const check = qa.judgeSpeech(said, back);
  if (check.words >= qa.WER_MIN_WORDS) return { score: check.wer, problem: check.fault ?? check.warning };
  // Too short to count words in: compare the letters instead.
  // An accent more or less is spelling; a vowel sign in Hindi is another sound.
  const plain = (s: string) =>
    qa.werTokens(s).join("").normalize("NFD").replace(/(?<=[\p{Script=Latin}\p{Script=Greek}])\p{M}+/gu, "").normalize("NFC");
  const want = plain(said);
  // Nothing but numbers or signs: all that can be told is whether anything was said.
  if (!want) return heard.trim() ? { score: 0, problem: null } : { score: 1, problem: "garbled" };
  const { wer } = qa.wordErrorRate([...want].join(" "), [...plain(back)].join(" "));
  return { score: wer, problem: wer >= 0.5 ? "garbled" : null };
}

/** Whether the background is all there, which everything that is heard is laid over. */
const isSeparated = (dub: Dub) => !dub.video || dub.separated_s >= dub.duration_s - 1e-3;

const NOTHING: DubText = { text: "", translated_from: null, take: null };
const textOf = (language: DubLanguage, line: DubLine): DubText => language.lines[line.id] ?? NOTHING;

/** The voice each speaker is read in now, by their id. */
const voicesOf = (dub: Dub) => new Map(dub.speakers.map((s) => [s.id, voiceKey(dub, s)]));

/** A line with no words isn't spoken, so its take can't be out of date. */
function isTakeStale(dub: Dub, line: DubLine, text: DubText, voices: ReadonlyMap<string, string>): boolean {
  if (!text.take || !text.text.trim()) return false;
  return text.take.text !== text.text || text.take.voice !== voices.get(speakerOf(dub, line).id);
}

const isTranslationStale = (line: DubLine, text: DubText) => text.translated_from !== line.source;

/** One line to translate or speak, in one language. */
interface Task {
  code: string;
  line: DubLine;
  text: string;
}

export class DubService {
  readonly store: DubStore;
  /** Swapped by the tests for fakes. */
  engine: DubEngine;

  constructor(private readonly svc: MirliService) {
    this.store = new DubStore(svc.config);
    this.engine = new LocalDubEngine(svc);
  }

  /* -------------------------------------------------------------- reading */

  private language(dub: Dub, code: string): DubLanguage {
    const language = dub.languages[code];
    if (!language) throw new ModelError("This video has no dub in that language.");
    return language;
  }

  private places(dub: Dub, language: DubLanguage): Placement[] {
    return placeTakes(
      dub.lines.map((l) => {
        const text = textOf(language, l);
        return { id: l.id, start_s: l.start_s, take_s: text.text.trim() ? (text.take?.duration_s ?? null) : null };
      }),
      // With no video there is nothing to run past the end of.
      dub.video ? dub.duration_s : Infinity,
    );
  }

  private mixVersion(language: DubLanguage, places: Placement[]): string | null {
    if (!places.length) return null;
    const files = places.map((p) => [p, language.lines[p.id]!.take!.file]);
    return createHash("sha256").update(JSON.stringify(files)).digest("hex").slice(0, 16);
  }

  private unfinished(dub: Dub): { done: number; total: number } | null {
    const parts = evenSections(dub.duration_s);
    const separated = parts.filter((p) => p.end_s <= dub.separated_s + 1e-3).length;
    if (dub.lines.length) return isSeparated(dub) ? null : { done: separated, total: parts.length };
    const sections = dub.transcript?.sections ?? [];
    const done = separated + sections.filter((s) => s.said).length + sections.filter((s) => s.lines).length;
    const total = parts.length + 2 * (sections.length || parts.length);
    return done === 0 || done === total ? null : { done, total };
  }

  view(dub: Dub): DubView {
    const voices = voicesOf(dub);
    const { transcript: _transcript, separated_s: _separated, ...shown } = dub;
    return {
      ...shown,
      unfinished: this.unfinished(dub),
      languages: Object.entries(dub.languages).map(([code, language]) => {
        const places = this.places(dub, language);
        const placed = new Map(places.map((p) => [p.id, p]));
        return {
          code,
          mix_version: this.playable(dub, code, places),
          lines: dub.lines.map((l) => {
            const text = textOf(language, l);
            const place = placed.get(l.id);
            const stale = isTakeStale(dub, l, text, voices);
            return {
              ...text,
              line_id: l.id,
              translation_stale: isTranslationStale(l, text),
              take_stale: stale,
              estimate_s: text.text.trim() && (!text.take || stale) ? spokenSeconds(text.text, code) : null,
              place: place ? { start_s: place.start_s, end_s: place.end_s, speed: place.speed, long: place.long } : null,
            };
          }),
        };
      }),
      job_id: this.activeJob(dub.id)?.id ?? null,
    };
  }

  activeJob(dubId: string): Job | null {
    return (
      this.svc.jobs
        .list(Infinity)
        .find((j) => j.kind === "dub" && j.request["dub_id"] === dubId && (j.status === "queued" || j.status === "running")) ??
      null
    );
  }

  private readonly mixing = new Map<string, Promise<unknown>>();

  /**
   * By mix file prefix: what is played of a language while a job is speaking
   * it, or null for nothing. Every line would be a new half hour to mix.
   */
  private readonly held = new Map<string, string | null>();

  /** The version of the dubbed audio to play now. */
  private playable(dub: Dub, code: string, places: Placement[]): string | null {
    const held = this.held.get(this.store.path(dub.id, mixFile(code, "")));
    return held === undefined ? this.mixVersion(this.language(dub, code), places) : held;
  }

  /** The dubbed audio, mixed now if anything changed since it last was. */
  async mix(dub: Dub, code: string): Promise<{ path: string; version: string }> {
    const language = this.language(dub, code);
    const places = this.places(dub, language);
    const version = this.playable(dub, code, places);
    if (version === null) throw new ModelError(places.length ? "This language is still being spoken." : "No line has been spoken yet.");
    const path = this.store.path(dub.id, mixFile(code, version));
    // The page asks for it in parts, several at once.
    let work = this.mixing.get(path);
    if (!work) {
      if (existsSync(path)) return { path, version };
      work = this.writeMix(dub, language, places, path)
        .then(() => this.dropMixes(dub.id, path))
        .finally(() => this.mixing.delete(path));
      this.mixing.set(path, work);
    }
    try {
      await work;
    } catch (error) {
      // A take that was replaced meanwhile is gone: mix what there is now.
      const now = this.store.get(dub.id);
      const then = now?.languages[code];
      if (!now || !then || this.playable(now, code, this.places(now, then)) === version) throw error;
      return await this.mix(now, code);
    }
    return { path, version };
  }

  /** The background with every take laid over it, exactly as long as the video when there is one. */
  private async writeMix(dub: Dub, language: DubLanguage, places: Placement[], path: string): Promise<void> {
    const background = this.store.path(dub.id, BACKGROUND);
    const has = existsSync(background);
    const { channels, sampleRate } = has ? wavInfo(background) : SILENCE;
    const seconds = dub.video ? dub.duration_s : Math.max(dub.duration_s, places.at(-1)!.end_s + TAIL_S);
    const frames = Math.round(seconds * sampleRate);
    const size = MIX_PART_S * sampleRate;
    // The whole has to be added up before its peak is known.
    const raw = `${path}.raw`;
    // Writing a file makes its folder, so a deleted dub has to be noticed first.
    const write = (...args: Parameters<typeof writeWavPart>) => {
      if (!this.store.has(dub.id)) throw new ModelError("This dub was deleted.");
      writeWavPart(...args);
    };
    let peak = 0;
    let waiting = places.map((at) => ({ at, frame: Math.round(at.start_s * sampleRate), audio: null as dsp.Audio | null }));
    try {
      for (let from = 0; from < frames; from += size) {
        const to = Math.min(frames, from + size);
        const part = has
          ? slice(readWavPart(background, from / sampleRate, to / sampleRate).audio, sampleRate, 0, (to - from) / sampleRate)
          : Array.from({ length: channels }, () => new Float32Array(to - from));
        for (const take of waiting) {
          if (take.frame >= to) break;
          if (!take.audio) {
            const clip = dsp.readWav(this.store.path(dub.id, language.lines[take.at.id]!.take!.file));
            take.audio = fitTake(clip.audio, clip.sampleRate, take.at, sampleRate);
          }
          addClip(part, from, take.audio, take.frame);
        }
        waiting = waiting.filter((t) => !t.audio || t.frame + dsp.frameCount(t.audio) > to);
        if (loudEnough(part)) peak = Math.max(peak, dsp.truePeak(part));
        write(raw, part, sampleRate, from, "32f");
        await breathe();
      }
      const ceiling = 10 ** (MIX_PEAK_DB / 20);
      const gain = peak > ceiling ? ceiling / peak : 1;
      const made = `${path}.part`;
      for (let from = 0; from < frames; from += size) {
        const { audio } = readWavPart(raw, from / sampleRate, Math.min(frames, from + size) / sampleRate);
        write(made, gain === 1 ? audio : audio.map((ch) => ch.map((v) => v * gain)), sampleRate, from);
        await breathe();
      }
      renameSync(made, path);
    } finally {
      rmSync(raw, { force: true });
      rmSync(`${path}.part`, { force: true });
    }
  }

  /** Delete dubbed sounds nothing plays any more, and the oldest when they take too much room. */
  private dropMixes(id: string, keep: string): void {
    const dub = this.store.get(id);
    if (!dub) return;
    const current = new Set(
      Object.entries(dub.languages).flatMap(([code, language]) => {
        const version = this.playable(dub, code, this.places(dub, language));
        return version ? [this.store.path(id, mixFile(code, version))] : [];
      }),
    );
    let room = MIXES_BYTES;
    const files = readdirSync(this.store.dir(id));
    // What a stopped server left half made.
    for (const file of files) {
      const whole = /^(mix-.*\.wav)\.(?:raw|part)$/.exec(file)?.[1];
      if (whole && !this.mixing.has(this.store.path(id, whole))) this.store.removeFile(id, file);
    }
    const mixes = files
      .filter((f) => /^mix-.*\.wav$/.test(f))
      .map((f) => join(this.store.dir(id), f))
      .map((path) => ({ path, ...statSync(path) }))
      .sort((a, b) => b.mtimeMs - a.mtimeMs);
    for (const { path, size } of mixes) {
      room -= size;
      if (path === keep || (current.has(path) && room >= 0)) continue;
      // One that is being played stays until the next time.
      try {
        rmSync(path, { force: true });
      } catch {
        // Still open.
      }
    }
  }

  cues(dub: Dub, code: string): Cue[] {
    const language = this.language(dub, code);
    const places = new Map(this.places(dub, language).map((p) => [p.id, p]));
    return cues(
      dub.lines
        .map((l) => ({ line: l, text: textOf(language, l).text }))
        .filter(({ text }) => text.trim())
        .map(({ line, text }) => {
          const at = places.get(line.id) ?? line;
          return { start_s: at.start_s, end_s: at.end_s, text };
        }),
      { language: code },
    );
  }

  subtitles(dub: Dub, code: string, format: CaptionFormat): string {
    const list = this.cues(dub, code);
    return format === "srt" ? toSrt(list) : toVtt(list);
  }

  /* -------------------------------------------------------------- editing */

  create(fields: {
    name: string;
    video: Dub["video"];
    duration_s: number;
    source_choice: string | null;
    languages: string[];
  }): Dub {
    const now = new Date().toISOString();
    return this.store.save({
      version: 2,
      id: randomUUID(),
      name: fields.name,
      created_at: now,
      updated_at: now,
      duration_s: fields.duration_s,
      video: fields.video,
      audio_ready: false,
      origin: "speech",
      separated_s: 0,
      transcript: null,
      subtitle_style: PLAIN_STYLE,
      source_choice: fields.source_choice,
      source_language: null,
      speakers: [newSpeaker(1)],
      speakers_made: 1,
      consent_at: null,
      speech_lufs: null,
      lines: [],
      languages: Object.fromEntries(fields.languages.map((code) => [code, { lines: {} }])),
    });
  }

  /** Make the dub's lines these, and drop every translation and take. */
  private setLines(id: string, lines: readonly SourceLine[], more: (dub: Dub) => void): Dub | null {
    const takes: string[] = [];
    const dub = this.store.update(id, (d) => {
      for (const language of Object.values(d.languages)) {
        takes.push(...Object.values(language.lines).flatMap((t) => (t.take ? [t.take.file] : [])));
        language.lines = {};
      }
      const speaker = d.speakers[0]!.id;
      d.lines = lines.map(({ text, start_s, end_s }) => ({ id: randomUUID(), start_s, end_s, source: text, speaker }));
      d.transcript = null;
      more(d);
    });
    for (const file of takes) this.store.removeFile(id, file);
    return dub;
  }

  /** Dub what a subtitle file says, when it says it. */
  useSubtitles(dub: Dub, lines: readonly SourceLine[], language: string): Dub | null {
    if (this.activeJob(dub.id)) throw new ModelError(BUSY);
    const inside = dub.video ? lines.filter((l) => l.start_s < dub.duration_s).map((l) => ({ ...l, end_s: Math.min(l.end_s, dub.duration_s) })) : lines;
    if (!inside.length) throw new ModelError("None of these subtitles are inside the video.");
    return this.setLines(dub.id, inside, (d) => {
      d.origin = "subtitles";
      d.source_language = language;
      if (!d.video) d.duration_s = Math.max(...inside.map((l) => l.end_s)) + TAIL_S;
    });
  }

  /** The lines, the background and the takes all come from the sound, so it is
   *  fixed once a job has started on it. */
  canSetAudio(dub: Dub): boolean {
    return dub.video !== null && !this.activeJob(dub.id) && !dub.lines.length && dub.separated_s === 0;
  }

  /** Keep the video's own sound, which the page decoded and was written to `file`. */
  setAudio(dub: Dub, file: string): Dub | null {
    let seconds: number;
    try {
      ({ seconds } = wavInfo(file));
      readWavPart(file, 0, 0.1);
    } catch {
      throw new ModelError("That file isn't readable as a WAV.");
    }
    if (seconds > MAX_DUB_S + 1) throw new ModelError(`Videos can be up to ${MAX_DUB_S / 60} minutes long.`);
    renameSync(file, this.store.path(dub.id, AUDIO));
    return this.store.update(dub.id, (d) => {
      d.audio_ready = true;
      d.duration_s = seconds;
    });
  }

  audioPath(dub: Dub): string {
    return this.store.path(dub.id, AUDIO);
  }

  /** Make the dub's languages exactly these. A language that goes takes its takes with it. */
  setLanguages(id: string, codes: string[]): Dub | null {
    const gone: string[] = [];
    const dub = this.store.update(id, (d) => {
      for (const [code, language] of Object.entries(d.languages)) {
        if (codes.includes(code)) continue;
        gone.push(...Object.values(language.lines).flatMap((t) => (t.take ? [t.take.file] : [])));
      }
      d.languages = Object.fromEntries(codes.map((code) => [code, d.languages[code] ?? { lines: {} }]));
    });
    for (const file of gone) this.store.removeFile(id, file);
    if (dub) this.dropMixes(id, "");
    return dub;
  }

  /* ----------------------------------------------------------------- jobs */

  /**
   * Split, transcribe, time and translate, from wherever the last job stopped.
   * `restart` writes down the words again, and replaces every line once it has:
   * stopped before then, it changes nothing.
   */
  submitPrepare(dub: Dub, restart = false): Job {
    if (this.activeJob(dub.id)) throw new ModelError(BUSY);
    if (!dub.audio_ready && (dub.video || !dub.lines.length)) throw new ModelError("This video has no sound yet.");
    if (restart && !dub.audio_ready) throw new ModelError("This dub has no sound to transcribe.");
    const listen = restart || !dub.lines.length;
    return this.submit(dub, "prepare", async (handle, pace) => {
      const seconds = dub.duration_s;
      pace.plan("separate", dub.audio_ready ? seconds - dub.separated_s : 0, SECTION_S);
      if (listen) {
        const sections = dub.transcript?.choice === dub.source_choice ? dub.transcript.sections : [];
        const left = (ready: (s: TranscriptSection) => unknown) => seconds - sections.filter(ready).reduce((n, s) => n + s.end_s - s.start_s, 0);
        pace.plan("transcribe", left((s) => s.said), SECTION_S);
        pace.plan("align", left((s) => s.lines), SECTION_S);
        const { density } = pace.history;
        pace.plan("translate", density === null ? null : density * seconds * Object.keys(dub.languages).length, BLOCK_WORK);
      } else pace.plan("translate", workIn(this.toTranslate(dub, this.stale(dub))), BLOCK_WORK);

      if (dub.audio_ready) await this.separate(handle, pace, dub.id);
      if (listen) await this.transcribe(handle, pace, dub.id);
      const now = this.alive(dub.id);
      const tasks = this.stale(now);
      const work = workIn(this.toTranslate(now, tasks));
      const languages = new Set(this.toTranslate(now, tasks).map((t) => t.code)).size;
      await this.translateTasks(handle, pace, now, tasks, 0.7, 0.3);
      if (listen && languages) pace.history.density = work / languages / seconds;
    });
  }

  /** A job on a dub that says how long it still takes. */
  private submit(dub: Dub, step: string, run: (handle: JobHandle, pace: Pace) => Promise<object | void>): Job {
    return this.svc.jobs.submit("dub", { dub_id: dub.id, name: dub.name, step }, async (handle) => {
      const pace = new Pace(join(this.store.root, "pace.json"));
      try {
        return { dub_id: dub.id, ...(await run(handle, pace)) };
      } finally {
        pace.save();
      }
    });
  }

  /** Split the speech from everything else, a section at a time. */
  private async separate(handle: JobHandle, pace: Pace, id: string): Promise<void> {
    const dub = this.alive(id);
    const audio = this.store.path(id, AUDIO);
    const vocalsFile = this.store.path(id, VOCALS);
    const backgroundFile = this.store.path(id, BACKGROUND);
    const parts = evenSections(dub.duration_s);
    const todo = parts.filter((p) => p.end_s > dub.separated_s + 1e-3);
    if (todo.length) {
      const report = part(handle, 0, 0.35, "Separating speech from music", pace);
      pace.start("separate");
      for (const section of todo) {
        const at = parts.indexOf(section);
        const { start_s, end_s } = section;
        const from = Math.max(0, start_s - MARGIN_S);
        const original = readWavPart(audio, from, Math.min(dub.duration_s, end_s + MARGIN_S));
        const { vocals, background } = await this.engine.separate(original, stepOf(report, at, parts.length));
        // Writing a file makes its folder, so a deleted dub has to be noticed first.
        this.alive(id);
        for (const [file, clip] of [[vocalsFile, vocals], [backgroundFile, background]] as const) {
          const first = Math.round(start_s * clip.sampleRate);
          const seconds = (Math.round(end_s * clip.sampleRate) - first) / clip.sampleRate;
          writeWavPart(file, slice(clip.audio, clip.sampleRate, start_s - from, seconds), clip.sampleRate, first);
        }
        this.store.update(id, (d) => {
          d.separated_s = end_s;
        });
        pace.done(end_s - start_s);
      }
    }
    if (this.alive(id).speech_lufs !== null) return;
    const blocks: number[] = [];
    for (const { start_s, end_s } of parts) {
      const { audio: speech, sampleRate } = readWavPart(vocalsFile, start_s, end_s);
      if (dsp.frameCount(speech) >= 0.4 * sampleRate) for (const b of dsp.loudnessBlocks(speech, sampleRate)) blocks.push(b);
      await breathe();
    }
    const lufs = blocks.length ? dsp.gatedLoudness(blocks) : -Infinity;
    this.store.update(id, (d) => {
      d.speech_lufs = Number.isFinite(lufs) ? lufs : null;
    });
  }

  /** Write down what is said and when, a section at a time, and make the lines of it. */
  private async transcribe(handle: JobHandle, pace: Pace, id: string): Promise<void> {
    const before = this.alive(id);
    const vocals = this.store.path(id, VOCALS);
    const read = (start_s: number, end_s: number) => readWavPart(vocals, start_s, end_s);
    const choice = before.source_choice;
    const sections: TranscriptSection[] =
      before.transcript?.choice === choice && before.transcript.sections.length
        ? before.transcript.sections
        : speechSections(before.duration_s, read).map((s) => ({ ...s, said: null, lines: null }));
    const save = () => {
      // Lines that are there stay as they are until the new ones are.
      if (this.alive(id).lines.length) return;
      this.store.update(id, (d) => {
        d.transcript = { choice, sections };
      });
    };

    const listening = part(handle, 0.35, 0.2, "Writing down the words", pace);
    pace.start("transcribe");
    for (const [i, section] of sections.entries()) {
      if (section.said) continue;
      const clip = read(section.start_s, section.end_s);
      // A model asked to write down silence makes something up.
      section.said = isSilent(clip.audio, clip.sampleRate) ? { text: "", language: null } : await this.engine.transcribe(clip, choice, stepOf(listening, i, sections.length));
      save();
      pace.done(section.end_s - section.start_s);
    }
    const none = () => new ModelError("No speech was found in this video.");
    if (!sections.some((s) => s.said!.text)) throw none();
    const source = inputLanguage(choice ?? mostSpoken(sections));
    if (!source) {
      const heard = sections.find((s) => s.said!.language)?.said!.language;
      throw new ModelError(
        heard ? `Dubbing from ${heard} isn't supported.` : "The spoken language wasn't recognised. Choose it and try again.",
      );
    }

    const timing = part(handle, 0.55, 0.15, "Timing each word", pace);
    pace.start("align");
    for (const [i, section] of sections.entries()) {
      if (section.lines) continue;
      const { text, language } = section.said!;
      const code = (choice ? null : inputLanguage(language)?.code) ?? source.code;
      const words = text ? await this.engine.align(read(section.start_s, section.end_s), text, code, stepOf(timing, i, sections.length)) : [];
      section.lines = (text ? splitLines(timeText(text, words, code), code) : []).map((l) => ({
        start_s: section.start_s + l.start_s,
        end_s: section.start_s + l.end_s,
        source: l.text,
      }));
      save();
      pace.done(section.end_s - section.start_s);
    }
    const lines = sections.flatMap((s) => s.lines!);
    if (!lines.length) throw none();
    this.alive(id);
    this.setLines(
      id,
      lines.map(({ source: text, ...at }) => ({ ...at, text })),
      (d) => {
        d.origin = "speech";
        d.source_language = source.code;
      },
    );
  }

  /** The lines named, or every line, in the languages named, or all of them. */
  private pick(dub: Dub, which: Which, wanted: (line: DubLine, text: DubText) => boolean): Task[] {
    return (which.languages ?? Object.keys(dub.languages)).flatMap((code) => {
      const language = this.language(dub, code);
      return dub.lines
        .filter((l) => (which.line_ids ? which.line_ids.includes(l.id) : wanted(l, textOf(language, l))))
        .map((line) => ({ code, line, text: textOf(language, line).text }));
    });
  }

  private stale(dub: Dub, which: Which = {}): Task[] {
    return this.pick(dub, which, isTranslationStale);
  }

  /** Translate the lines named, or every line whose original has changed. */
  submitTranslate(dub: Dub, which: Which = {}): Job {
    const tasks = this.stale(dub, which);
    if (!tasks.length) throw new ModelError("Every line is translated.");
    return this.submit(dub, "translate", (handle, pace) => this.translateTasks(handle, pace, dub, tasks, 0, 1));
  }

  /** What is already in the language spoken needs no model. */
  private toTranslate(dub: Dub, tasks: Task[]): Task[] {
    return tasks.filter((t) => t.code !== dub.source_language);
  }

  private async translateTasks(handle: JobHandle, pace: Pace, dub: Dub, tasks: Task[], from: number, size: number): Promise<void> {
    const rest = this.toTranslate(dub, tasks);
    pace.plan("translate", workIn(rest), BLOCK_WORK);
    pace.start("translate");
    const report = part(handle, from, size, "Translating", pace);
    report(0);
    for (const task of tasks) if (task.code === dub.source_language) this.setText(dub.id, task, task.line.source);
    if (!rest.length) return;
    let missed = 0;
    await this.engine.translate(
      dub.lines.map((l) => l.source),
      rest.map((t) => ({ line: dub.lines.indexOf(t.line), target: t.code })),
      (i, text) => {
        handle.checkCancelled();
        if (text) this.setText(dub.id, rest[i]!, text);
        else missed++;
        pace.done(workIn([rest[i]!]));
        report((i + 1) / rest.length, outputLanguage(rest[i]!.code)?.name);
      },
      (i) => {
        handle.checkCancelled();
        return Boolean(this.alive(dub.id).languages[rest[i]!.code]);
      },
    );
    if (missed) throw new ModelError(`${missed} ${missed === 1 ? "line" : "lines"} couldn't be translated. Reword the original, or type the translation.`);
  }

  /** Store a translation, unless the line was edited since it was asked for. */
  private setText(dubId: string, { code, line, text: before }: Task, text: string): void {
    this.store.update(dubId, (d) => {
      const now = d.lines.find((l) => l.id === line.id);
      const language = d.languages[code];
      if (!now || !language || now.source !== line.source) return;
      const old = textOf(language, now);
      if (old.text !== before) return;
      language.lines[line.id] = { ...old, text, translated_from: line.source };
    });
  }

  /** The clip a speaker is cloned from: their own longest stretch of speech, or a library voice's. */
  private reference(dub: Dub, speaker: DubSpeaker): string {
    if (speaker.voice_id !== null) return this.svc.voiceClipPath(speaker.voice_id);
    const span = ownSpan(dub, speaker);
    const vocals = this.store.path(dub.id, VOCALS);
    if (!span || !existsSync(vocals)) throw new ModelError(`${speaker.name} has no clear speech to copy the voice from.`);
    const { audio, sampleRate } = readWavPart(vocals, span.start_s, span.end_s);
    const path = this.store.path(dub.id, referenceFile(speaker.id));
    dsp.writeWav(path, [dsp.mixToMono(audio)], sampleRate);
    return path;
  }

  /**
   * Speak the lines named, or every line without an up-to-date take, one
   * language after the other, so each is finished before the next begins.
   * Within one, a batch is read first and checked after: the voice and the
   * transcription model swap places once per round and not once per line.
   */
  submitSpeak(dub: Dub, which: Which = {}): Job {
    const voices = voicesOf(dub);
    const tasks = this.pick(dub, which, (l, text) => !text.take || isTakeStale(dub, l, text, voices)).filter((t) =>
      t.text.trim(),
    );
    if (!tasks.length) throw new ModelError("Every line is spoken.");
    if (!isSeparated(dub)) throw new ModelError("The speech isn't separated from the music yet. Prepare this dub first.");
    const speakers = dub.speakers.filter((s) => tasks.some((t) => speakerOf(dub, t.line).id === s.id));
    if (dub.video && !dub.consent_at && speakers.some((s) => s.voice_id === null)) {
      throw new ModelError("Confirm you have permission to use the voices in this video first.");
    }
    if (!dub.video) {
      const voiceless = speakers.find((s) => s.voice_id === null);
      if (voiceless) throw new ModelError(`Choose a voice for ${voiceless.name}.`);
    }
    const refs = new Map(speakers.map((s) => [s.id, this.reference(dub, s)]));
    const codes = [...new Set(tasks.map((t) => t.code))];

    return this.submit(dub, "speak", async (handle, pace) => {
      pace.plan("speak", speechIn(tasks), speechIn(tasks) / codes.reduce((n, c) => n + Math.ceil(tasks.filter((t) => t.code === c).length / BATCH), 0));
      pace.start("speak");
      let unclear = 0;
      let before = 0;
      for (const [n, code] of codes.entries()) {
        const language = outputLanguage(code)!;
        const label = codes.length > 1 ? `${language.name} (${n + 1} of ${codes.length})` : language.name;
        const mine = tasks.filter((t) => t.code === code);
        const release = this.hold(dub.id, code);
        try {
          for (let first = 0; first < mine.length; first += BATCH) {
            const batch = mine.slice(first, first + BATCH);
            const span = { from: before / tasks.length, size: batch.length / tasks.length, first, of: mine.length };
            unclear += await this.speakBatch(handle, pace, dub, language, batch, refs, label, span);
            before += batch.length;
            pace.done(speechIn(batch));
          }
        } finally {
          release();
        }
        const done = this.alive(dub.id);
        const now = done.languages[code];
        // Only to have it ready: the player asks for it again, and shows what is wrong.
        if (now && this.places(done, now).length) await this.mix(done, code).catch(() => {});
      }
      return { unclear };
    });
  }

  /** Keep playing a language as it is now, until the function this gives is called. */
  private hold(id: string, code: string): () => void {
    const dub = this.alive(id);
    const language = dub.languages[code];
    const version = language ? this.mixVersion(language, this.places(dub, language)) : null;
    const key = this.store.path(id, mixFile(code, ""));
    this.held.set(key, version && existsSync(this.store.path(id, mixFile(code, version))) ? version : null);
    return () => this.held.delete(key);
  }

  private async speakBatch(
    handle: JobHandle,
    pace: Pace,
    dub: Dub,
    language: OutputLanguage,
    tasks: Task[],
    refs: ReadonlyMap<string, string>,
    label: string,
    /** Its share of the job, and which of the language's lines these are. */
    { from, size, first, of }: { from: number; size: number; first: number; of: number },
  ): Promise<number> {
    const voices = voicesOf(dub);
    const best = new Map<string, { clip: Clip; score: number; take: Omit<DubTake, "file"> }>();
    let todo = tasks;
    for (let round = 0; round < ROUNDS && todo.length; round++) {
      const report = part(
        handle,
        from + (round / ROUNDS) * size,
        size / ROUNDS,
        round ? `${label}: reading unclear lines again` : `Speaking ${label}`,
        pace,
      );
      const count = (i: number, n: number) => (round ? `${i + 1} of ${n}` : `${first + i + 1} of ${of}`);
      const fresh: { task: Task; clip: Clip; seed: number }[] = [];
      for (const [i, task] of todo.entries()) {
        const at: Report = Object.assign((f: number) => report(((i + f) / todo.length) * 0.7, `Line ${count(i, todo.length)}`), { handle });
        at(0);
        // The language, or every line, can be gone since this was asked for.
        const now = this.alive(dub.id);
        if (!now.languages[task.code] || !now.lines.some((l) => l.id === task.line.id)) continue;
        const seed = randomInt(1, 2 ** 31 - 1);
        const raw = await this.engine.speak(task.text, refs.get(speakerOf(dub, task.line).id)!, seed, at);
        fresh.push({ task, seed, clip: this.finish(raw, dub.speech_lufs) });
      }
      const again: Task[] = [];
      for (const [i, { task, clip, seed }] of fresh.entries()) {
        report(0.7 + (i / fresh.length) * 0.3, `Checking line ${count(i, fresh.length)}`);
        const silent = dsp.frameCount(clip.audio) === 0;
        const listening: Report = Object.assign(() => handle.checkCancelled(), { handle });
        // No listener for this language: the take is kept, and marked as not checked.
        const heard = silent ? "" : language.listener ? (await this.engine.transcribe(clip, language.listener, listening)).text : null;
        const { score, problem } = silent
          ? { score: Infinity, problem: "silent" }
          : heard === null
            ? { score: 0, problem: null }
            : judgeTake(task.text, heard);
        const kept = best.get(task.line.id);
        if (!kept || score < kept.score) {
          best.set(task.line.id, {
            clip,
            score,
            take: {
              text: task.text,
              voice: voices.get(speakerOf(dub, task.line).id)!,
              duration_s: dsp.frameCount(clip.audio) / clip.sampleRate,
              seed,
              heard,
              problem,
            },
          });
        }
        if (best.get(task.line.id)!.take.problem) again.push(task);
        else this.keep(dub.id, task, best.get(task.line.id)!);
      }
      todo = again;
    }
    for (const task of todo) this.keep(dub.id, task, best.get(task.line.id)!);
    return todo.length;
  }

  /** Cut the silence round a take and bring it to the original speech's level. */
  private finish(raw: Clip, lufs: number | null): Clip {
    const trimmed = dsp.trimSilence([dsp.mixToMono(raw.audio)], raw.sampleRate);
    const level = lufs === null || !dsp.frameCount(trimmed) ? trimmed : dsp.normalizeLoudness(trimmed, raw.sampleRate, lufs);
    return { audio: dsp.limitTruePeak(level), sampleRate: raw.sampleRate };
  }

  private keep(dubId: string, { code, line }: Task, best: { clip: Clip; take: Omit<DubTake, "file"> }): void {
    const text = this.alive(dubId).languages[code]?.lines[line.id];
    if (!text) return;
    const file = `take-${randomUUID()}.wav`;
    dsp.writeWav(this.store.path(dubId, file), best.clip.audio, best.clip.sampleRate);
    this.store.update(dubId, (d) => {
      const now = d.languages[code]?.lines[line.id];
      if (now) now.take = { file, ...best.take };
    });
    if (text.take) this.store.removeFile(dubId, text.take.file);
  }

  /** The dub as it is now; stops the job when it has been deleted. */
  private alive(id: string): Dub {
    const dub = this.store.get(id);
    if (!dub) throw new CancelledJob();
    return dub;
  }
}

/** Which lines, in which languages. Left out means all of them. */
export interface Which {
  languages?: string[];
  line_ids?: string[];
}

/** Report one step's 0..1 as its share of the whole job, and say whose job it is. */
function part(handle: JobHandle, from: number, size: number, label: string, pace: Pace) {
  handle.phase("generating", label);
  const report = (fraction: number, message = "") => {
    handle.job.eta_s = pace.remaining();
    handle.progress(from + Math.min(1, Math.max(0, fraction)) * size, message ? `${label}: ${message}` : label);
  };
  return Object.assign(report, { handle });
}

/** One of `n` equal steps of `report`. */
function stepOf(report: ReturnType<typeof part>, i: number, n: number): Report {
  const message = n > 1 ? `${i + 1} of ${n}` : "";
  const step: Report = Object.assign((fraction: number) => report((i + fraction) / n, message), { handle: report.handle });
  step(0);
  return step;
}

/** Let requests in between two parts of long work. */
const breathe = () => new Promise<void>((resolve) => setImmediate(resolve));

/** Whether the true peak, which takes a while to find, could be over the ceiling. */
const loudEnough = (audio: dsp.Audio): boolean => {
  const near = 10 ** (MIX_PEAK_DB / 20) / 2;
  return audio.some((ch) => ch.some((v) => Math.abs(v) > near));
};

/** The language most of the words are in, of those that were recognised. */
function mostSpoken(sections: readonly TranscriptSection[]): string | null {
  const size = new Map<string, number>();
  for (const { said } of sections) {
    const code = inputLanguage(said?.language ?? null)?.code;
    if (code) size.set(code, (size.get(code) ?? 0) + said!.text.length);
  }
  return [...size].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}

/** Units of `Pace` for translating: letters, and the prompt each line brings along. */
const workIn = (tasks: readonly Task[]) => tasks.reduce((n, t) => n + t.line.source.length + 20, 0);

/** About one block of lines (`translate.ts`), in those. */
const BLOCK_WORK = 400;

/** Units of `Pace` for speaking: seconds of speech, by length where they can't be told. */
const speechIn = (tasks: readonly Task[]) =>
  tasks.reduce((n, t) => n + 0.5 + (spokenSeconds(t.text, t.code) ?? t.text.length / 15), 0);

const services = new WeakMap<MirliService, DubService>();

export function dubs(svc: MirliService): DubService {
  let s = services.get(svc);
  if (!s) services.set(svc, (s = new DubService(svc)));
  return s;
}

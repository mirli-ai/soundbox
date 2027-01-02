/**
 * Dubs a short video into any number of languages.
 *
 * `submitPrepare` splits the speech from the music and writes down what is
 * said, when and in which language. Every language is made from that:
 * `submitTranslate` translates it and `submitSpeak` reads the translation in
 * each speaker's voice (or a library one), listens back to every take and
 * reads again the ones that came out wrong. In between, the user can change
 * any line. The page reads and writes the video file itself (docs/DUBBING.md
 * says why), so this only ever handles audio and text.
 */

import { createHash, randomInt, randomUUID } from "node:crypto";
import { existsSync } from "node:fs";

import * as dsp from "../audio/dsp.js";
import * as qa from "../audio/qa.js";
import { cues, toSrt, toVtt, type CaptionFormat } from "../captions.js";
import { CancelledJob, ModelError } from "../errors.js";
import type { JobHandle } from "../jobs.js";
import type { Job } from "../schemas.js";
import type { MirliService } from "../service.js";
import { LocalDubEngine, type Clip, type DubEngine, type Report } from "./engine.js";
import { inputLanguage, outputLanguage, type OutputLanguage } from "./languages.js";
import { mixDub, placeTakes, slice, splitLines, timeText, type Placement } from "./lines.js";
import {
  DubStore,
  newSpeaker,
  ownSpan,
  speakerOf,
  voiceKey,
  type Dub,
  type DubLanguage,
  type DubLine,
  type DubSpeaker,
  type DubTake,
  type DubText,
} from "./store.js";
import { spokenSeconds } from "./text.js";

/** Longest video the first version takes, seconds. */
export const MAX_DUB_S = 120;
/** How many times a line is read before its best take is kept. */
const ROUNDS = 3;

const VOCALS = "vocals.wav";
const BACKGROUND = "background.wav";
const AUDIO = "audio.wav";
/** Most speakers one video can have. */
export const MAX_SPEAKERS = 8;

const mixFile = (code: string) => `mix-${code}.wav`;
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
export interface DubView extends Omit<Dub, "languages"> {
  languages: LanguageView[];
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
      dub.duration_s,
    );
  }

  private mixVersion(language: DubLanguage, places: Placement[]): string | null {
    if (!places.length) return null;
    const files = places.map((p) => [p, language.lines[p.id]!.take!.file]);
    return createHash("sha256").update(JSON.stringify(files)).digest("hex").slice(0, 16);
  }

  view(dub: Dub): DubView {
    const voices = voicesOf(dub);
    return {
      ...dub,
      languages: Object.entries(dub.languages).map(([code, language]) => {
        const places = this.places(dub, language);
        return {
          code,
          mix_version: this.mixVersion(language, places),
          lines: dub.lines.map((l) => {
            const text = textOf(language, l);
            const place = places.find((p) => p.id === l.id);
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
        .list()
        .find((j) => j.kind === "dub" && j.request["dub_id"] === dubId && (j.status === "queued" || j.status === "running")) ??
      null
    );
  }

  /** The dubbed audio, mixed now if anything changed since it last was. */
  mix(dub: Dub, code: string): { path: string; version: string } {
    const language = this.language(dub, code);
    const places = this.places(dub, language);
    const version = this.mixVersion(language, places);
    if (version === null) throw new ModelError("No line has been spoken yet.");
    const path = this.store.path(dub.id, mixFile(code));
    if (language.mixed !== version || !existsSync(path)) {
      const background = dsp.readWav(this.store.path(dub.id, BACKGROUND));
      const takes = places.map((at) => ({
        ...dsp.readWav(this.store.path(dub.id, language.lines[at.id]!.take!.file)),
        at,
      }));
      const length = slice(background.audio, background.sampleRate, 0, dub.duration_s);
      dsp.writeWav(path, mixDub(length, background.sampleRate, takes), background.sampleRate);
      this.store.update(dub.id, (d) => {
        if (d.languages[code]) d.languages[code].mixed = version;
      });
    }
    return { path, version };
  }

  subtitles(dub: Dub, code: string, format: CaptionFormat): string {
    const language = this.language(dub, code);
    const places = this.places(dub, language);
    const list = cues(
      dub.lines
        .map((l) => ({ line: l, text: textOf(language, l).text }))
        .filter(({ text }) => text.trim())
        .map(({ line, text }) => {
          const at = places.find((p) => p.id === line.id) ?? line;
          return { start_s: at.start_s, end_s: at.end_s, text };
        }),
      { language: code },
    );
    return format === "srt" ? toSrt(list) : toVtt(list);
  }

  /* -------------------------------------------------------------- editing */

  create(fields: {
    name: string;
    original_name: string;
    mime: string;
    extension: string;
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
      video: {
        file: `video.${fields.extension}`,
        original_name: fields.original_name,
        mime: fields.mime,
        ready: false,
      },
      audio_ready: false,
      source_choice: fields.source_choice,
      source_language: null,
      speakers: [newSpeaker(1)],
      speakers_made: 1,
      consent_at: null,
      speech_lufs: null,
      lines: [],
      languages: Object.fromEntries(fields.languages.map((code) => [code, { mixed: null, lines: {} }])),
    });
  }

  /** The lines, the background and the takes all come from the sound, so it is
   *  fixed once a job has started on it. */
  canSetAudio(dub: Dub): boolean {
    return !this.activeJob(dub.id) && !dub.lines.length && !existsSync(this.store.path(dub.id, BACKGROUND));
  }

  /** Keep the video's own sound, as the page decoded it. */
  setAudio(dub: Dub, clip: Clip): Dub | null {
    const seconds = dsp.frameCount(clip.audio) / clip.sampleRate;
    if (seconds > MAX_DUB_S + 1) throw new ModelError(`Videos can be up to ${MAX_DUB_S / 60} minutes long.`);
    dsp.writeWav(this.store.path(dub.id, AUDIO), clip.audio, clip.sampleRate);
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
        gone.push(mixFile(code), ...Object.values(language.lines).flatMap((t) => (t.take ? [t.take.file] : [])));
      }
      d.languages = Object.fromEntries(codes.map((code) => [code, d.languages[code] ?? { mixed: null, lines: {} }]));
    });
    for (const file of gone) this.store.removeFile(id, file);
    return dub;
  }

  /* ----------------------------------------------------------------- jobs */

  /** Split, transcribe, time and translate. Replaces every line. */
  submitPrepare(dub: Dub): Job {
    if (!dub.audio_ready) throw new ModelError("This video has no sound yet.");
    return this.svc.jobs.submit("dub", { dub_id: dub.id, name: dub.name, step: "prepare" }, async (handle) => {
      const original = dsp.readWav(this.store.path(dub.id, AUDIO));
      const { vocals, background } = await this.engine.separate(
        original,
        part(handle, 0, 0.35, "Separating speech from music"),
      );
      const speechLufs = dsp.integratedLoudness(vocals.audio, vocals.sampleRate);
      this.alive(dub.id);
      dsp.writeWav(this.store.path(dub.id, VOCALS), vocals.audio, vocals.sampleRate);
      dsp.writeWav(this.store.path(dub.id, BACKGROUND), background.audio, background.sampleRate);

      const said = await this.engine.transcribe(vocals, dub.source_choice, part(handle, 0.35, 0.2, "Writing down the words"));
      if (!said.text) throw new ModelError("No speech was found in this video.");
      const source = inputLanguage(dub.source_choice ?? said.language);
      if (!source) {
        throw new ModelError(
          said.language ? `Dubbing from ${said.language} isn't supported.` : "The spoken language wasn't recognised. Choose it and try again.",
        );
      }
      const words = await this.engine.align(vocals, said.text, source.code, part(handle, 0.55, 0.15, "Timing each word"));
      const found = splitLines(timeText(said.text, words, source.code), source.code);
      if (!found.length) throw new ModelError("No speech was found in this video.");

      // Writing a file makes its folder, so a deleted dub has to be noticed first.
      const before = this.alive(dub.id);
      const lines: DubLine[] = found.map((l) => ({
        id: randomUUID(),
        start_s: l.start_s,
        end_s: l.end_s,
        source: l.text,
        speaker: before.speakers[0]!.id,
      }));
      const now = this.store.update(dub.id, (d) => {
        d.lines = lines;
        d.source_language = source.code;
        d.speech_lufs = Number.isFinite(speechLufs) ? speechLufs : null;
        for (const language of Object.values(d.languages)) language.lines = {};
      });
      for (const language of Object.values(before.languages)) {
        for (const { take } of Object.values(language.lines)) if (take) this.store.removeFile(dub.id, take.file);
      }
      if (now) await this.translateTasks(handle, now, this.stale(now), 0.7, 0.3);
      return { dub_id: dub.id };
    });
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
    return this.svc.jobs.submit("dub", { dub_id: dub.id, name: dub.name, step: "translate" }, async (handle) => {
      await this.translateTasks(handle, dub, tasks, 0, 1);
      return { dub_id: dub.id };
    });
  }

  private async translateTasks(handle: JobHandle, dub: Dub, tasks: Task[], from: number, size: number) {
    const report = part(handle, from, size, "Translating");
    report(0);
    // What is already in the language spoken needs no model.
    const same = tasks.filter((t) => t.code === dub.source_language);
    for (const task of same) this.setText(dub.id, task, task.line.source);
    const rest = tasks.filter((t) => t.code !== dub.source_language);
    if (!rest.length) return;
    let missed = 0;
    await this.engine.translate(
      rest.map((t) => ({ text: t.line.source, target: t.code })),
      (i, text) => {
        handle.checkCancelled();
        if (text) this.setText(dub.id, rest[i]!, text);
        else missed++;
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
    const { audio, sampleRate } = dsp.readWav(vocals);
    const path = this.store.path(dub.id, referenceFile(speaker.id));
    dsp.writeWav(path, [dsp.mixToMono(slice(audio, sampleRate, span.start_s, span.end_s - span.start_s))], sampleRate);
    return path;
  }

  /**
   * Speak the lines named, or every line without an up-to-date take, one
   * language after the other, so each is finished before the next begins.
   * Within one, all are read first and checked after: the voice and the
   * transcription model swap places once per round and not once per line.
   */
  submitSpeak(dub: Dub, which: Which = {}): Job {
    const voices = voicesOf(dub);
    const tasks = this.pick(dub, which, (l, text) => !text.take || isTakeStale(dub, l, text, voices)).filter((t) =>
      t.text.trim(),
    );
    if (!tasks.length) throw new ModelError("Every line is spoken.");
    const speakers = dub.speakers.filter((s) => tasks.some((t) => speakerOf(dub, t.line).id === s.id));
    if (!dub.consent_at && speakers.some((s) => s.voice_id === null)) {
      throw new ModelError("Confirm you have permission to use the voices in this video first.");
    }
    const refs = new Map(speakers.map((s) => [s.id, this.reference(dub, s)]));
    const codes = [...new Set(tasks.map((t) => t.code))];

    return this.svc.jobs.submit("dub", { dub_id: dub.id, name: dub.name, step: "speak" }, async (handle) => {
      let unclear = 0;
      for (const [n, code] of codes.entries()) {
        const mine = tasks.filter((t) => t.code === code);
        const share = mine.length / tasks.length;
        const from = tasks.findIndex((t) => t.code === code) / tasks.length;
        unclear += await this.speakLanguage(handle, dub, outputLanguage(code)!, mine, refs, from, share, codes.length > 1 ? `${n + 1} of ${codes.length}` : "");
      }
      return { dub_id: dub.id, unclear };
    });
  }

  private async speakLanguage(
    handle: JobHandle,
    dub: Dub,
    language: OutputLanguage,
    tasks: Task[],
    refs: ReadonlyMap<string, string>,
    from: number,
    size: number,
    count: string,
  ): Promise<number> {
    const label = count ? `${language.name} (${count})` : language.name;
    const voices = voicesOf(dub);
    const best = new Map<string, { clip: Clip; score: number; take: Omit<DubTake, "file"> }>();
    let todo = tasks;
    for (let round = 0; round < ROUNDS && todo.length; round++) {
      const report = part(
        handle,
        from + (round / ROUNDS) * size,
        size / ROUNDS,
        round ? `${label}: reading unclear lines again` : `Speaking ${label}`,
      );
      const fresh: { task: Task; clip: Clip; seed: number }[] = [];
      for (const [i, task] of todo.entries()) {
        const at: Report = Object.assign(
          (f: number) => report(((i + f) / todo.length) * 0.7, `Line ${i + 1} of ${todo.length}`),
          { handle },
        );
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
        report(0.7 + (i / fresh.length) * 0.3, `Checking line ${i + 1} of ${fresh.length}`);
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
    const done = this.alive(dub.id);
    const now = done.languages[language.code];
    if (now && this.places(done, now).length) this.mix(done, language.code);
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
function part(handle: JobHandle, from: number, size: number, label: string) {
  handle.phase("generating", label);
  const report = (fraction: number, message = "") =>
    handle.progress(from + Math.min(1, Math.max(0, fraction)) * size, message ? `${label}: ${message}` : label);
  return Object.assign(report, { handle });
}

const services = new WeakMap<MirliService, DubService>();

export function dubs(svc: MirliService): DubService {
  let s = services.get(svc);
  if (!s) services.set(svc, (s = new DubService(svc)));
  return s;
}

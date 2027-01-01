/**
 * Dubs a short video with one speaker from English to Spanish.
 *
 * Two jobs: `submitPrepare` splits the speech from the music, writes down
 * what is said and when, and translates it; `submitSpeak` reads the
 * translation in the speaker's voice (or a library one), listens back to
 * every take and reads again the ones that came out wrong. In between, the
 * user can change any line. The page reads and writes the video file itself
 * (docs/DUBBING.md says why), so this only ever handles audio and text.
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
import { mixDub, placeTakes, referenceSpan, slice, splitLines, timeText, type Placement } from "./lines.js";
import { DubStore, type Dub, type DubLine, type DubTake } from "./store.js";

/** Longest video the first version takes, seconds. */
export const MAX_DUB_S = 120;
/** How many times a line is read before its best take is kept. */
const ROUNDS = 3;

const VOCALS = "vocals.wav";
const BACKGROUND = "background.wav";
const AUDIO = "audio.wav";
const REFERENCE = "reference.wav";
const MIX = "mix.wav";

/** A dub as the page sees it: the stored one plus what follows from it. */
export interface DubView extends Omit<Dub, "lines"> {
  lines: (DubLine & {
    /** The original changed after this was translated. */
    translation_stale: boolean;
    /** The words or the voice changed after this was spoken. */
    take_stale: boolean;
    place: Omit<Placement, "id"> | null;
  })[];
  /** The job working on this dub now, or waiting to. */
  job_id: string | null;
  /** Changes whenever the dubbed audio does; null while there is none. */
  mix_version: string | null;
}

/** "garbled", or null when `heard` is close enough to `text`. */
export function judgeTake(text: string, heard: string): { score: number; problem: string | null } {
  const check = qa.judgeSpeech(text, heard);
  if (check.words >= qa.WER_MIN_WORDS) return { score: check.wer, problem: check.fault ?? check.warning };
  // Too short to count words in: compare the letters instead.
  const plain = (s: string) => s.normalize("NFKD").toLowerCase().replace(/[^\p{L}]/gu, "");
  const want = plain(text);
  if (!want) return { score: 0, problem: null };
  const { wer } = qa.wordErrorRate([...want].join(" "), [...plain(heard)].join(" "));
  return { score: wer, problem: wer >= 0.5 ? "garbled" : null };
}

const isTakeStale = (dub: Dub, line: DubLine) =>
  line.take !== null && (line.take.text !== line.target || line.take.voice_id !== dub.voice_id);

export class DubService {
  readonly store: DubStore;
  /** Swapped by the tests for fakes. */
  engine: DubEngine;

  constructor(private readonly svc: MirliService) {
    this.store = new DubStore(svc.config);
    this.engine = new LocalDubEngine(svc);
  }

  /* -------------------------------------------------------------- reading */

  private places(dub: Dub): Placement[] {
    return placeTakes(
      dub.lines.map((l) => ({
        id: l.id,
        start_s: l.start_s,
        take_s: l.target.trim() ? (l.take?.duration_s ?? null) : null,
      })),
      dub.duration_s,
    );
  }

  private mixVersion(dub: Dub, places: Placement[]): string | null {
    if (!places.length) return null;
    const files = places.map((p) => [p, dub.lines.find((l) => l.id === p.id)!.take!.file]);
    return createHash("sha256").update(JSON.stringify(files)).digest("hex").slice(0, 16);
  }

  view(dub: Dub): DubView {
    const places = this.places(dub);
    return {
      ...dub,
      lines: dub.lines.map((l) => {
        const place = places.find((p) => p.id === l.id);
        return {
          ...l,
          translation_stale: l.translated_from !== l.source,
          take_stale: isTakeStale(dub, l),
          place: place ? { start_s: place.start_s, end_s: place.end_s, speed: place.speed, long: place.long } : null,
        };
      }),
      job_id: this.activeJob(dub.id)?.id ?? null,
      mix_version: this.mixVersion(dub, places),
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
  mix(dub: Dub): { path: string; version: string } {
    const places = this.places(dub);
    const version = this.mixVersion(dub, places);
    if (version === null) throw new ModelError("No line has been spoken yet.");
    const path = this.store.path(dub.id, MIX);
    if (dub.mixed !== version || !existsSync(path)) {
      const background = dsp.readWav(this.store.path(dub.id, BACKGROUND));
      const takes = places.map((at) => {
        const line = dub.lines.find((l) => l.id === at.id)!;
        return { ...dsp.readWav(this.store.path(dub.id, line.take!.file)), at };
      });
      const length = slice(background.audio, background.sampleRate, 0, dub.duration_s);
      dsp.writeWav(path, mixDub(length, background.sampleRate, takes), background.sampleRate);
      this.store.update(dub.id, (d) => {
        d.mixed = version;
      });
    }
    return { path, version };
  }

  subtitles(dub: Dub, format: CaptionFormat): string {
    const places = this.places(dub);
    const list = cues(
      dub.lines
        .filter((l) => l.target.trim())
        .map((l) => {
          const at = places.find((p) => p.id === l.id) ?? l;
          return { start_s: at.start_s, end_s: at.end_s, text: l.target };
        }),
    );
    return format === "srt" ? toSrt(list) : toVtt(list);
  }

  /* -------------------------------------------------------------- editing */

  create(fields: { name: string; original_name: string; mime: string; extension: string; duration_s: number }): Dub {
    const now = new Date().toISOString();
    return this.store.save({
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
      source_language: "en",
      target_language: "es",
      voice_id: null,
      consent_at: null,
      speech_lufs: null,
      mixed: null,
      lines: [],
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

      const text = await this.engine.transcribe(vocals, dub.source_language, part(handle, 0.35, 0.2, "Writing down the words"));
      if (!text) throw new ModelError("No speech was found in this video.");
      const words = await this.engine.align(vocals, text, dub.source_language, part(handle, 0.55, 0.15, "Timing each word"));
      const found = splitLines(timeText(text, words));
      if (!found.length) throw new ModelError("No speech was found in this video.");

      // Writing a file makes its folder, so a deleted dub has to be noticed first.
      const before = this.alive(dub.id).lines;
      const span = referenceSpan(found);
      if (span) {
        const clip = slice(vocals.audio, vocals.sampleRate, span.start_s, span.end_s - span.start_s);
        dsp.writeWav(this.store.path(dub.id, REFERENCE), [dsp.mixToMono(clip)], vocals.sampleRate);
      }
      const lines: DubLine[] = found.map((l) => ({
        id: randomUUID(),
        start_s: l.start_s,
        end_s: l.end_s,
        source: l.text,
        target: "",
        translated_from: null,
        take: null,
      }));
      this.store.update(dub.id, (d) => {
        d.lines = lines;
        d.speech_lufs = Number.isFinite(speechLufs) ? speechLufs : null;
      });
      for (const old of before) if (old.take) this.store.removeFile(dub.id, old.take.file);
      await this.translateLines(handle, dub, lines, 0.7, 0.3);
      return { dub_id: dub.id };
    });
  }

  /** Translate the lines named, or every line whose original has changed. */
  submitTranslate(dub: Dub, lineIds?: string[]): Job {
    const lines = dub.lines.filter((l) => (lineIds ? lineIds.includes(l.id) : l.translated_from !== l.source));
    if (!lines.length) throw new ModelError("Every line is translated.");
    return this.svc.jobs.submit("dub", { dub_id: dub.id, name: dub.name, step: "translate" }, async (handle) => {
      await this.translateLines(handle, dub, lines, 0, 1);
      return { dub_id: dub.id };
    });
  }

  private async translateLines(handle: JobHandle, dub: Dub, lines: DubLine[], from: number, size: number) {
    const report = part(handle, from, size, "Translating");
    report(0);
    await this.engine.translate(lines.map((l) => l.source), dub.target_language, (i, text) => {
      const { id, source, target } = lines[i]!;
      this.store.update(dub.id, (d) => {
        const line = d.lines.find((l) => l.id === id);
        // Edited since this was asked for: the edit wins.
        if (!line || line.source !== source || line.target !== target) return;
        line.target = text;
        line.translated_from = source;
      });
      report((i + 1) / lines.length);
    });
  }

  /**
   * Speak the lines named, or every line without an up-to-date take.
   * All are read first and checked after, so the voice and the transcription
   * model swap places once per round and not once per line.
   */
  submitSpeak(dub: Dub, lineIds?: string[]): Job {
    if (dub.voice_id === null && !dub.consent_at) {
      throw new ModelError("Confirm you have permission to use the speaker's voice first.");
    }
    const ref = dub.voice_id === null ? this.store.path(dub.id, REFERENCE) : this.svc.voiceClipPath(dub.voice_id);
    if (!existsSync(ref)) throw new ModelError("There is no clear speech in this video to copy the voice from.");
    const lines = dub.lines.filter(
      (l) => l.target.trim() && (lineIds ? lineIds.includes(l.id) : !l.take || isTakeStale(dub, l)),
    );
    if (!lines.length) throw new ModelError("Every line is spoken.");

    return this.svc.jobs.submit("dub", { dub_id: dub.id, name: dub.name, step: "speak" }, async (handle) => {
      const best = new Map<string, { clip: Clip; score: number; take: Omit<DubTake, "file"> }>();
      let todo = lines;
      for (let round = 0; round < ROUNDS && todo.length; round++) {
        const report = part(handle, round / ROUNDS, 1 / ROUNDS, round ? "Reading unclear lines again" : "Speaking");
        const fresh: { line: DubLine; clip: Clip; seed: number }[] = [];
        for (const [i, line] of todo.entries()) {
          const at: Report = Object.assign(
            (f: number) => report(((i + f) / todo.length) * 0.7, `Line ${i + 1} of ${todo.length}`),
            { handle },
          );
          at(0);
          const seed = randomInt(1, 2 ** 31 - 1);
          const raw = await this.engine.speak(line.target, ref, seed, at);
          fresh.push({ line, seed, clip: this.finish(raw, dub.speech_lufs) });
        }
        const again: DubLine[] = [];
        for (const [i, { line, clip, seed }] of fresh.entries()) {
          report(0.7 + (i / fresh.length) * 0.3, `Checking line ${i + 1} of ${fresh.length}`);
          const silent = dsp.frameCount(clip.audio) === 0;
          const listening: Report = Object.assign(() => handle.checkCancelled(), { handle });
          const heard = silent ? "" : await this.engine.transcribe(clip, dub.target_language, listening);
          const { score, problem } = silent ? { score: Infinity, problem: "silent" } : judgeTake(line.target, heard);
          const kept = best.get(line.id);
          if (!kept || score < kept.score) {
            best.set(line.id, {
              clip,
              score,
              take: {
                text: line.target,
                voice_id: dub.voice_id,
                duration_s: dsp.frameCount(clip.audio) / clip.sampleRate,
                seed,
                heard,
                problem,
              },
            });
          }
          if (best.get(line.id)!.take.problem) again.push(line);
          else this.keep(dub.id, line.id, best.get(line.id)!);
        }
        todo = again;
      }
      for (const line of todo) this.keep(dub.id, line.id, best.get(line.id)!);
      const done = this.alive(dub.id);
      if (this.places(done).length) this.mix(done);
      return { dub_id: dub.id, unclear: todo.length };
    });
  }

  /** Cut the silence round a take and bring it to the original speech's level. */
  private finish(raw: Clip, lufs: number | null): Clip {
    const trimmed = dsp.trimSilence([dsp.mixToMono(raw.audio)], raw.sampleRate);
    const level = lufs === null || !dsp.frameCount(trimmed) ? trimmed : dsp.normalizeLoudness(trimmed, raw.sampleRate, lufs);
    return { audio: dsp.limitTruePeak(level), sampleRate: raw.sampleRate };
  }

  private keep(dubId: string, lineId: string, best: { clip: Clip; take: Omit<DubTake, "file"> }): void {
    const line = this.alive(dubId).lines.find((l) => l.id === lineId);
    if (!line) return;
    const file = `take-${randomUUID()}.wav`;
    dsp.writeWav(this.store.path(dubId, file), best.clip.audio, best.clip.sampleRate);
    this.store.update(dubId, (d) => {
      const now = d.lines.find((l) => l.id === lineId);
      if (now) now.take = { file, ...best.take };
    });
    if (line.take) this.store.removeFile(dubId, line.take.file);
  }

  /** The dub as it is now; stops the job when it has been deleted. */
  private alive(id: string): Dub {
    const dub = this.store.get(id);
    if (!dub) throw new CancelledJob();
    return dub;
  }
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

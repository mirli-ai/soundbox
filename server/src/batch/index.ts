/**
 * One job over many sounds: repair, trim, loudness and conversion, or a split
 * into stems, for library sounds or the audio files of a folder.
 *
 * A file that fails says why and the rest go on. What was finished before a
 * cancel stays. The sources are only read.
 */

import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, rmSync, statSync } from "node:fs";
import { basename, extname, join } from "node:path";

import { z } from "zod";

import * as dsp from "../audio/dsp.js";
import { capture, detectFfmpeg } from "../audio/encode.js";
import { CancelledJob, ModelError } from "../errors.js";
import type { JobHandle } from "../jobs.js";
import { type ImportKind, checkLocalDir, importSourceFile, resolveEntry } from "../safePath.js";
import { type Job, type Sound, stemSelectionSchema } from "../schemas.js";
import type { MirliService } from "../service.js";
import { encodeFile, formatProblem } from "../soundExport/encode.js";
import { ExportFolder, MAX_EXPORT_SOUNDS, presetStore } from "../soundExport/index.js";
import { type PresetSettings, presetSettingsSchema } from "../soundExport/presets.js";
import { BatchWorker, type Steps } from "./worker.js";

export const MAX_BATCH = MAX_EXPORT_SOUNDS;
export const BATCH_TYPES = [".wav", ".mp3", ".ogg", ".opus", ".flac", ".m4a", ".aac", ".aif", ".aiff"];

const MB = 1024 * 1024;
const SOURCE: ImportKind = { what: "file", exts: BATCH_TYPES, maxBytes: 1024 * MB };
/** ffmpeg stops there, so that a small file can't unpack to fill the disk. */
const MAX_DECODED = 2048 * MB;
const DECODE_TIMEOUT_MS = 10 * 60_000;

export const batchShape = {
  sound_ids: z.array(z.string()).min(1).max(MAX_BATCH).optional(),
  /** Every audio file directly in this folder, on the server's machine. */
  folder: z.string().trim().min(1).max(4096).optional(),
  repair: z.boolean().default(false),
  trim: z.boolean().default(false),
  loudness_lufs: z.number().min(-40).max(-5).nullable().default(null),
  /** Into stems. Runs on its own: stems of an edited copy would not add up to
   *  the sound they are filed under. */
  split: z.object({ model: z.string().nullish(), stems: stemSelectionSchema.nullish() }).nullable().default(null),
  /** New sounds in the library, or files in a new folder. */
  save: z.enum(["library", "files"]).default("library"),
  /** What the files are like: one of these with `save: "files"`. */
  preset_id: z.string().optional(),
  settings: presetSettingsSchema.optional(),
};

export const batchSchema = z
  .object(batchShape)
  .strict()
  .refine((b) => (b.sound_ids === undefined) !== (b.folder === undefined), { message: "Send either sound_ids or folder" })
  .refine((b) => !b.split || !(b.repair || b.trim || b.loudness_lufs !== null), {
    message: "split can't be combined with repair, trim or loudness_lufs",
  })
  .refine((b) => b.save === "files" || b.split || b.repair || b.trim || b.loudness_lufs !== null, {
    message: "Pick at least one of repair, trim, loudness_lufs and split, or save files",
  })
  .refine((b) => Number(b.preset_id !== undefined) + Number(b.settings !== undefined) === (b.save === "files" ? 1 : 0), {
    message: 'Send either preset_id or settings with save "files", and neither without it',
  });

export type BatchRequest = z.infer<typeof batchSchema>;

export interface BatchItem {
  name: string;
  /** The library sound it came from, or null for a file. */
  sound_id: string | null;
  /** `unchanged`: there was nothing to do, so nothing was saved. */
  status: "waiting" | "running" | "done" | "unchanged" | "failed";
  error: string | null;
  /** New sounds in the library. */
  sounds: string[];
  /** New files, by name, in the result's `folder`. */
  files: string[];
  repaired: number;
  trimmed_s: number;
  lufs: number | null;
}

export interface BatchResult {
  items: BatchItem[];
  /** Every new sound in the library. */
  sounds: string[];
  /** Set once files have been written: see `/api/sound-exports`. */
  export: { id: string; folder: string } | null;
}

interface Source {
  item: BatchItem;
  path: string | null;
  sound: Sound | null;
}

function item(name: string, soundId: string | null): BatchItem {
  return { name, sound_id: soundId, status: "waiting", error: null, sounds: [], files: [], repaired: 0, trimmed_s: 0, lufs: null };
}

function librarySources(svc: MirliService, ids: string[]): Source[] {
  return [...new Set(ids)].map((id) => {
    const sound = svc.db.getVisibleSound(id);
    if (!sound) throw new ModelError(`No sound with id ${id}`);
    return { item: item(sound.name, id), path: svc.absolutePath(id), sound };
  });
}

function folderSources(folder: string): Source[] {
  const dir = checkLocalDir(folder);
  let names: string[];
  try {
    names = readdirSync(dir).filter((n) => BATCH_TYPES.includes(extname(n).toLowerCase()));
  } catch {
    throw new ModelError(`'${folder}' is not a folder this server can read.`);
  }
  if (!names.length) throw new ModelError(`There are no audio files in '${folder}'.`);
  if (names.length > MAX_BATCH) {
    throw new ModelError(`There are ${names.length} audio files in '${folder}'. A batch takes up to ${MAX_BATCH}.`);
  }
  names.sort(new Intl.Collator("en", { numeric: true }).compare);
  return names.map((name) => ({ item: item(name, null), path: resolveEntry(dir, name), sound: null }));
}

/** Refuses what can be refused now, then queues the job. */
export async function submitBatch(svc: MirliService, req: BatchRequest): Promise<Job> {
  const sources = req.folder !== undefined ? folderSources(req.folder) : librarySources(svc, req.sound_ids!);
  let preset: (PresetSettings & { name?: string }) | null = null;
  if (req.save === "files") {
    preset = req.settings ?? presetStore(svc).get(req.preset_id!);
    const problem = await formatProblem(preset.format);
    if (problem) throw new ModelError(problem);
  }
  const separator = req.split ? await svc.separatorFor(req.split.model) : null;
  const { sound_ids: _, settings: __, ...rest } = req;
  const result: BatchResult = { items: sources.map((s) => s.item), sounds: [], export: null };
  const job = svc.jobs.submit("batch", { ...rest, count: sources.length, model: separator }, (handle) =>
    new Batch(svc, handle, req, sources, result, preset, separator).run(),
  );
  // From the start, so that whoever follows the job sees each file finish.
  job.result = result as unknown as Record<string, unknown>;
  return job;
}

class Batch {
  private readonly worker: BatchWorker;
  private folder: ExportFolder | null = null;
  private readonly temp = new Set<string>();

  constructor(
    private readonly svc: MirliService,
    private readonly handle: JobHandle,
    private readonly req: BatchRequest,
    private readonly sources: Source[],
    private readonly result: BatchResult,
    private readonly preset: (PresetSettings & { name?: string }) | null,
    private readonly separator: string | null,
  ) {
    this.worker = new BatchWorker(handle.signal);
    // Every event carries every item.
    handle.publishGapMs = 250;
  }

  async run(): Promise<Record<string, unknown>> {
    this.clearOld();
    try {
      for (const [i, source] of this.sources.entries()) {
        const part = this.handle.part(i, this.sources.length);
        source.item.status = "running";
        part.progress(0, `${i + 1} of ${this.sources.length}`, this.separator ? "generating" : "encoding");
        try {
          await this.one(source, part);
        } catch (exc) {
          if (exc instanceof CancelledJob || this.handle.cancelled) {
            source.item.status = "waiting";
            throw new CancelledJob();
          }
          source.item.status = "failed";
          source.item.error = exc instanceof Error ? exc.message : String(exc);
        } finally {
          this.clean();
        }
      }
    } finally {
      await this.worker.close();
      this.finishFolder();
    }
    const failed = this.sources.filter((s) => s.item.status === "failed").length;
    this.handle.job.message = failed ? `${failed} of ${this.sources.length} failed` : "Complete";
    return this.result as unknown as Record<string, unknown>;
  }

  private async one(source: Source, part: JobHandle): Promise<void> {
    const { item } = source;
    if (source.sound) {
      // It may have been deleted since the batch was queued.
      source.sound = this.svc.db.getVisibleSound(source.sound.id);
      if (!source.sound) throw new ModelError("This sound was deleted.");
    }
    if (!source.path) throw new ModelError("This sound has no file on disk.");
    const path = source.sound ? source.path : await this.readable(source.path);
    if (this.req.split) await this.split(source, path, part);
    else await this.edit(source, path);
    if (item.status === "running") item.status = "done";
  }

  private async edit(source: Source, path: string): Promise<void> {
    const { item, sound } = source;
    const { repair, trim, loudness_lufs } = this.req;
    const steps: Steps = { repair, trim, loudness_lufs };
    if (this.preset) {
      item.files.push(await this.writeFile(source, source.sound?.name ?? stem(item.name), path, steps));
      return;
    }
    const id = randomUUID();
    const target = join(this.svc.config.paths.sounds, `${id}.wav`);
    try {
      const { written, qa, ...changes } = await this.worker.run({ source: path, target, steps, qa: sound?.qa });
      this.handle.checkCancelled();
      Object.assign(item, changes);
      if (!written) {
        item.status = "unchanged";
        return;
      }
      const made = sound
        ? this.svc.addDerived(sound, id, written, {
            name: `${sound.name} (${labels(item, steps)})`,
            project_id: sound.project_id,
            voice_id: sound.voice_id,
            ...(qa ? { qa } : {}),
          })
        : this.svc.addImported(id, written, stem(item.name));
      // Trimming moves them.
      if (sound?.loop_points && !changes.trimmed_s) {
        try {
          this.svc.setLoopPoints(made.id, sound.loop_points);
        } catch (exc) {
          await this.svc.deleteSound(made.id);
          throw exc;
        }
      }
      this.keep(item, made.id);
    } catch (exc) {
      rmSync(target, { force: true });
      throw exc;
    }
  }

  private async split(source: Source, path: string, part: JobHandle): Promise<void> {
    const { item } = source;
    const model = this.separator!;
    const stems = this.req.split!.stems ?? null;
    if (this.preset) {
      const { write } = await this.svc.separateFile(part, model, path, stems);
      const name = source.sound?.name ?? stem(item.name);
      try {
        for (const s of write) {
          this.handle.checkCancelled();
          const wav = this.tempPath();
          dsp.writeWav(wav, s.audio.audio, s.audio.sampleRate);
          item.files.push(await this.writeFile(source, `${name} (${s.stemName})`, wav, undefined, s.stemName));
        }
      } catch (exc) {
        // All of its stems, or none.
        for (const file of item.files.splice(0)) this.folder?.remove(file);
        throw exc;
      }
      return;
    }
    // Stems are filed under the sound they came from, so a file comes in first.
    let sound = source.sound;
    if (!sound) {
      const { audio, sampleRate } = dsp.readWav(path);
      sound = this.svc.importSound(audio, sampleRate, { name: stem(item.name), source: "import", normalize: false });
    }
    try {
      const made = await this.svc.runSeparate(part, { model, source_sound_id: sound.id, stems }, sound);
      if (!source.sound) this.keep(item, sound.id);
      for (const id of made.sounds as string[]) this.keep(item, id);
    } catch (exc) {
      if (!source.sound) await this.svc.deleteSound(sound.id);
      throw exc;
    }
  }

  private keep(item: BatchItem, soundId: string): void {
    item.sounds.push(soundId);
    this.result.sounds.push(soundId);
  }

  /** One file in the export folder, which is made for the first of them. */
  private async writeFile(
    source: Source,
    name: string,
    path: string,
    steps: Steps = { repair: false, trim: false, loudness_lufs: null },
    part?: string,
  ): Promise<string> {
    const preset = this.preset!;
    const folder = (this.folder ??= new ExportFolder(this.svc, preset, this.sources.length));
    this.result.export = { id: folder.id, folder: folder.folder };
    return folder.add({ id: source.sound?.id ?? null, name, part, tags: source.sound?.tags ?? [] }, async (dst) => {
      const wav = preset.format === "wav" ? dst : this.tempPath();
      const { written, qa: _, ...changes } = await this.worker.run({ source: path, target: wav, steps, preset });
      Object.assign(source.item, changes);
      if (preset.format !== "wav") await encodeFile(preset.format, wav, dst, preset.sample_rate, this.handle.signal);
      this.handle.checkCancelled();
      return { frames: written!.frames, channels: written!.channels, size_bytes: statSync(dst).size };
    });
  }

  private finishFolder(): void {
    if (!this.folder) return;
    if (this.folder.empty) {
      this.folder.discard();
      this.result.export = null;
    } else this.folder.finish();
  }

  /** A file from a folder as a WAV: itself, or what ffmpeg makes of it. */
  private async readable(path: string): Promise<string> {
    importSourceFile(path, SOURCE);
    const ext = extname(path).slice(1).toLowerCase();
    const wav = ext === "wav";
    if (wav && readable(path)) return path;
    if (!(await detectFfmpeg()).available) {
      if (wav) return path;
      throw new ModelError(`${ext.toUpperCase()} files need ffmpeg, which was not found on PATH.`);
    }
    const target = this.tempPath();
    const { code, out } = await capture(
      // Only from disk: a playlist renamed to .mp3 could name a web address.
      ["-v", "error", "-nostdin", "-y", "-protocol_whitelist", "file", "-i", path, "-map", "0:a:0", "-vn",
        "-fs", String(MAX_DECODED), "-c:a", "pcm_f32le", "-f", "wav", target],
      DECODE_TIMEOUT_MS,
      this.handle.signal,
    );
    this.handle.checkCancelled();
    if (code !== 0 && wav) throw new ModelError("This WAV can't be read.");
    if (code !== 0) throw new ModelError(`This file can't be read: ${out.trim().split(/\r?\n/).at(-1) || "no audio in it"}`);
    if (statSync(target).size >= MAX_DECODED - MB) throw new ModelError("This file is too long.");
    return target;
  }

  private tempPath(): string {
    mkdirSync(this.svc.config.paths.cache, { recursive: true });
    const path = join(this.svc.config.paths.cache, `batch-${randomUUID()}.wav`);
    this.temp.add(path);
    return path;
  }

  /** What a crash left. A day old, in case another server shares the folder. */
  private clearOld(): void {
    const { cache } = this.svc.config.paths;
    if (!existsSync(cache)) return;
    for (const name of readdirSync(cache)) {
      if (!/^batch-.*\.wav$/.test(name)) continue;
      const path = join(cache, name);
      const age = Date.now() - (statSync(path, { throwIfNoEntry: false })?.mtimeMs ?? Date.now());
      if (age > 24 * 3600_000) rmSync(path, { force: true });
    }
  }

  private clean(): void {
    for (const path of this.temp) rmSync(path, { force: true });
    this.temp.clear();
  }
}

/** Whether we can decode a WAV ourselves. ADPCM, for one, takes ffmpeg. */
function readable(path: string): boolean {
  try {
    return dsp.readWavPart(path, 0.1) !== null;
  } catch {
    return false;
  }
}

const stem = (file: string): string => basename(file, extname(file));

/** As an edit made by hand is named. */
function labels(done: BatchItem, steps: Steps): string {
  return [
    ...(done.repaired ? ["repaired"] : []),
    ...(done.trimmed_s ? ["trimmed"] : []),
    ...(steps.loudness_lufs !== null ? ["normalised"] : []),
  ].join(", ");
}

/**
 * Export library sounds through a preset: one folder per export, under
 * `<profile>/exports/sounds/`, holding the files and a `manifest.json`.
 *
 * The folder is inside the data directory rather than anywhere the caller
 * names, so an HTTP request can't choose where on the disk Mirli writes.
 */

import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { setImmediate as nextTick } from "node:timers/promises";

import { ModelError } from "../errors.js";
import type { MirliService } from "../service.js";
import { type Engine, type SetPlayback, checkEngine, engineFile, engineNotes } from "./engines.js";
import { type WrittenSound, formatProblem, formatProblems, writeSound } from "./encode.js";
import type { ExportPreset, PresetSettings } from "./presets.js";
import { PresetStore } from "./presets.js";

export const MANIFEST_NAME = "manifest.json";
export const MAX_EXPORT_SOUNDS = 500;

export interface ManifestSound {
  file: string;
  /** Null for a file that isn't in the library. */
  id: string | null;
  name: string;
  tags: string[];
  /** Length of the audio written, before any padding a lossy codec adds. */
  duration_s: number;
  frames: number;
  sample_rate: number;
  /** Null for the lossy formats, which have none. */
  bit_depth: 16 | 24 | null;
  channels: number;
  size_bytes: number;
}

export interface Manifest {
  version: 1;
  created_at: string;
  preset: PresetSettings & { name: string | null };
  /** The variation set this is, when it was exported as one. */
  set?: SetPlayback & {
    engine: Engine | null;
    /** What the engine's file leaves to set up by hand. */
    notes: string[];
  };
  /** Files beside the sounds that set them up in an engine. */
  helpers?: string[];
  sounds: ManifestSound[];
}

/** Export as a variation set, for an engine or for none. */
export interface ExportedSet {
  set: SetPlayback;
  engine: Engine | null;
}

export interface SoundExport {
  /** The folder's name, which the download and reveal routes take. */
  id: string;
  folder: string;
  manifest_path: string;
  manifest: Manifest;
}

export type PresetWithStatus = ExportPreset & {
  /** Why this machine can't write the preset's format, or null when it can. */
  problem: string | null;
};

export function presetStore(svc: MirliService): PresetStore {
  return new PresetStore(svc.config.paths.root);
}

export async function listPresets(svc: MirliService): Promise<PresetWithStatus[]> {
  const problems = await formatProblems();
  return presetStore(svc)
    .list()
    .map((p) => ({ ...p, problem: problems[p.format] }));
}

/* ----------------------------------------------------------------- names */

/** `Vault door slam` as snake, kebab or Pascal case. Accents are dropped;
 *  letters of other alphabets are kept. */
export function applyCase(name: string, style: PresetSettings["name_case"]): string {
  if (style === "keep") return name;
  const words = name.normalize("NFKD").replace(/['’\u0300-\u036f]/g, "").normalize("NFC").match(/[\p{L}\p{N}]+/gu) ?? [];
  if (style === "pascal") return words.map((w) => w[0]!.toUpperCase() + w.slice(1)).join("");
  return words.join(style === "snake" ? "_" : "-").toLowerCase();
}

/** Names Windows keeps for devices, whatever the extension. */
const RESERVED = /^(con|prn|aux|nul|conin\$|conout\$|com[\d¹²³]|lpt[\d¹²³])$/i;

/** Linux and macOS take 255 bytes of UTF-8 in a name. This leaves room for a
 *  number, the extension and the `.<uuid>.part` suffix of an encode. */
const MAX_STEM_BYTES = 180;
const MAX_STEM_CHARS = 100;

/** The start of `text` that fits both limits, never splitting a character. */
function truncate(text: string): string {
  let out = "";
  let bytes = 0;
  for (const ch of Array.from(text).slice(0, MAX_STEM_CHARS)) {
    bytes += Buffer.byteLength(ch);
    if (bytes > MAX_STEM_BYTES) break;
    out += ch;
  }
  return out;
}

function safeStem(stem: string): string {
  const spaced = stem
    // With the u flag, \p{Surrogate} is only a half with no partner.
    .replace(/[<>:"/\\|?*\u0000-\u001f]|\p{Surrogate}/gu, " ")
    .replace(/\s+/g, " ");
  const clean = truncate(spaced)
    // Windows drops trailing dots and spaces; a leading dot hides the file.
    .replace(/^[. ]+|[. ]+$/g, "");
  if (!clean) return "sound";
  return RESERVED.test(clean.split(".")[0]!.trimEnd()) ? `_${clean}` : clean;
}

/** `part`: which one, of several files from the same sound. */
type Named = { id: string | null; name: string; part?: string };

/** One file name per sound, in order, no two alike on a disk that ignores case. */
export function fileNames(sounds: Named[], preset: PresetSettings): string[] {
  return sounds.map(fileNamer(preset, sounds.length));
}

/** The same for about `total` sounds, as they come. */
function fileNamer(preset: PresetSettings, total: number): (sound: Named) => string {
  const width = Math.max(2, String(total).length);
  const joiner = preset.name_case === "kebab" ? "-" : "_";
  const taken = new Set<string>([MANIFEST_NAME]);
  let index = 0;
  return (sound) => {
    const name = applyCase(sound.name, preset.name_case) || "sound";
    const values: Record<string, string> = {
      name,
      index: String(++index).padStart(width, "0"),
      id: sound.id === null ? name : [sound.id, ...(sound.part ? [sound.part] : [])].join(joiner),
    };
    const stem = safeStem(preset.naming.replace(/\{(\w+)\}/g, (_, token: string) => values[token] ?? ""));
    let file = `${stem}.${preset.format}`;
    for (let n = 2; taken.has(file.toLowerCase()); n++) file = `${stem}${joiner}${n}.${preset.format}`;
    taken.add(file.toLowerCase());
    return file;
  };
}

/* ---------------------------------------------------------------- export */

export function exportsRoot(svc: MirliService): string {
  return join(svc.config.paths.root, "exports", "sounds");
}

/** `20261222-101530-godot`: sorts by date and says what it is. */
function makeFolder(svc: MirliService, label: string, now: Date): { id: string; folder: string } {
  const pad = (n: number): string => String(n).padStart(2, "0");
  const stamp =
    `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}` +
    `-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  const slug = applyCase(label, "kebab").replace(/[^a-z0-9-]/g, "").slice(0, 40) || "custom";
  mkdirSync(exportsRoot(svc), { recursive: true });
  for (let n = 1; ; n++) {
    const id = `${stamp}-${slug}${n > 1 ? `-${n}` : ""}`;
    const folder = join(exportsRoot(svc), id);
    try {
      mkdirSync(folder);
      return { id, folder };
    } catch (exc) {
      if ((exc as NodeJS.ErrnoException).code !== "EEXIST") throw exc;
    }
  }
}

/** An export being written. It counts as one once `finish` has written the
 *  manifest. */
export class ExportFolder {
  readonly id: string;
  readonly folder: string;
  private readonly sounds: ManifestSound[] = [];
  private readonly now = new Date();
  private readonly nameOf: (sound: Named) => string;

  constructor(
    svc: MirliService,
    private readonly preset: PresetSettings & { name?: string },
    total: number,
  ) {
    this.nameOf = fileNamer(preset, total);
    ({ id: this.id, folder: this.folder } = makeFolder(svc, preset.name ?? "custom", this.now));
  }

  get empty(): boolean {
    return this.sounds.length === 0;
  }

  /** `write` makes the file, at the path it is given. Returns its name. */
  async add(sound: Named & { tags: string[] }, write: (path: string) => Promise<WrittenSound>): Promise<string> {
    const { preset } = this;
    const file = this.nameOf(sound);
    const path = join(this.folder, file);
    let written: WrittenSound;
    try {
      written = await write(path);
    } catch (exc) {
      rmSync(path, { force: true });
      throw exc;
    }
    this.sounds.push({
      file,
      id: sound.id,
      name: sound.name,
      tags: sound.tags,
      duration_s: Math.round((written.frames / preset.sample_rate) * 1e6) / 1e6,
      frames: written.frames,
      sample_rate: preset.sample_rate,
      bit_depth: preset.format === "wav" ? preset.bit_depth : null,
      channels: written.channels,
      size_bytes: written.size_bytes,
    });
    return file;
  }

  /** Take back what `add` made. */
  remove(file: string): void {
    const at = this.sounds.findIndex((s) => s.file === file);
    if (at >= 0) this.sounds.splice(at, 1);
    rmSync(join(this.folder, file), { force: true });
  }

  finish(asSet?: ExportedSet): SoundExport {
    const { preset, sounds } = this;
    const helpers: string[] = [];
    if (asSet?.engine) {
      const stem = safeStem(applyCase(asSet.set.name, preset.name_case) || "sound");
      const helper = engineFile(asSet.engine, asSet.set, sounds.map((s) => s.file), stem);
      writeFileSync(join(this.folder, helper.name), helper.text, "utf-8");
      helpers.push(helper.name);
    }
    const manifest: Manifest = {
      version: 1,
      created_at: this.now.toISOString(),
      preset: {
        name: preset.name ?? null,
        format: preset.format,
        sample_rate: preset.sample_rate,
        bit_depth: preset.bit_depth,
        channels: preset.channels,
        peak_db: preset.peak_db,
        naming: preset.naming,
        name_case: preset.name_case,
      },
      ...(asSet
        ? {
            set: {
              id: asSet.set.id,
              name: asSet.set.name,
              mode: asSet.set.mode,
              pitch_semitones: asSet.set.pitch_semitones,
              volume_db: asSet.set.volume_db,
              engine: asSet.engine,
              notes: asSet.engine ? engineNotes(asSet.engine, asSet.set) : [],
            },
            helpers,
          }
        : {}),
      sounds,
    };
    // Last, so a folder with a manifest is a finished one.
    const manifestPath = join(this.folder, MANIFEST_NAME);
    writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), "utf-8");
    return { id: this.id, folder: this.folder, manifest_path: manifestPath, manifest };
  }

  discard(): void {
    rmSync(this.folder, { recursive: true, force: true });
  }
}

export async function exportSounds(
  svc: MirliService,
  soundIds: string[],
  preset: PresetSettings & { name?: string },
  onProgress: (done: number, total: number) => void = () => {},
  asSet?: ExportedSet,
): Promise<SoundExport> {
  // Everything that can be refused is refused before a folder exists.
  const problem = await formatProblem(preset.format);
  if (problem) throw new ModelError(problem);
  const sources = [...new Set(soundIds)].map((id) => {
    const sound = svc.db.getVisibleSound(id);
    const path = sound && svc.absolutePath(id);
    if (!sound || !path) throw new ModelError(`No sound with id ${id}`);
    return { sound, path };
  });
  if (asSet?.engine) checkEngine(asSet.engine, preset.format, sources.length);

  const out = new ExportFolder(svc, preset, sources.length);
  try {
    for (const [i, { sound, path }] of sources.entries()) {
      // Decoding and resampling are synchronous; let other requests in between.
      await nextTick();
      await out.add(sound, (dst) => writeSound(path, dst, preset, svc.config.paths.cache));
      onProgress(i + 1, sources.length);
    }
    return out.finish(asSet);
  } catch (exc) {
    out.discard();
    throw exc;
  }
}

/** A finished export by id, or null. */
export function findExport(svc: MirliService, id: string): { folder: string; manifest: Manifest } | null {
  if (!/^\d{8}-\d{6}-[a-z0-9-]+$/.test(id)) return null;
  const folder = join(exportsRoot(svc), id);
  try {
    return { folder, manifest: JSON.parse(readFileSync(join(folder, MANIFEST_NAME), "utf-8")) as Manifest };
  } catch {
    return null;
  }
}

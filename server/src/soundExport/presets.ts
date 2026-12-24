/**
 * Export presets: what a sound file has to be to drop into an engine, a web
 * page or a phone app.
 *
 * The built-in ones follow what each target's own documentation says it
 * imports; `docs` is the page the format came from. Where a target takes
 * anything and names no preference (Unity's and Unreal's sample rate, and every
 * peak ceiling), the value is Mirli's pick, and docs/EXPORT-PRESETS.md says
 * which is which.
 *
 * Custom presets live in `<profile>/export-presets.json`, beside
 * `settings.json` rather than in it: they have their own routes, and settings
 * is a flat list of keys a client may PATCH.
 */

import { randomUUID } from "node:crypto";
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { z } from "zod";

import { ModelError } from "../errors.js";
import { getLogger } from "../logging.js";

export const EXPORT_FORMATS = ["wav", "ogg", "opus", "mp3"] as const;
export type SoundFormat = (typeof EXPORT_FORMATS)[number];

export const SAMPLE_RATES = [22050, 44100, 48000] as const;

const TOKEN = /\{([^{}]*)\}/g;
const TOKENS = ["name", "index", "id"];

export const presetSettingsSchema = z
  .object({
    format: z.enum(EXPORT_FORMATS),
    sample_rate: z.union([z.literal(22050), z.literal(44100), z.literal(48000)]),
    /** WAV only; the lossy formats have no bit depth. */
    bit_depth: z.union([z.literal(16), z.literal(24)]).default(16),
    /** "source" keeps whatever the sound has. */
    channels: z.enum(["source", "mono", "stereo"]).default("source"),
    /** True-peak ceiling in dBTP: louder sounds are turned down to it, quieter
     *  ones are left alone. Null for no ceiling. */
    peak_db: z.number().min(-24).max(0).nullable().default(-1),
    /** File name without its extension: {name}, {index} and {id}. */
    naming: z
      .string()
      .trim()
      .min(1)
      .max(100)
      .default("{name}")
      .superRefine((pattern, ctx) => {
        const used = [...pattern.matchAll(TOKEN)].map((m) => m[1]!);
        const unknown = used.filter((t) => !TOKENS.includes(t));
        if (unknown.length) {
          ctx.addIssue({ code: "custom", message: `Unknown naming token {${unknown[0]}}. Use {name}, {index} or {id}.` });
        } else if (!used.length) {
          ctx.addIssue({ code: "custom", message: "The naming pattern needs {name}, {index} or {id}." });
        }
        if (/[<>:"/\\|?*\u0000-\u001f]/.test(pattern)) {
          ctx.addIssue({ code: "custom", message: 'A file name can\'t contain < > : " / \\ | ? or *.' });
        }
      }),
    /** How {name} is written: as typed, snake_case, kebab-case or PascalCase. */
    name_case: z.enum(["keep", "snake", "kebab", "pascal"]).default("keep"),
  })
  .superRefine((p, ctx) => {
    // libopus takes 48, 24, 16, 12 and 8 kHz, so of the rates here only 48.
    if (p.format === "opus" && p.sample_rate !== 48000) {
      ctx.addIssue({ code: "custom", path: ["sample_rate"], message: "Opus files are 48 kHz." });
    }
  });

export type PresetSettings = z.infer<typeof presetSettingsSchema>;

export const presetNameSchema = z.string().trim().min(1).max(60);

export interface ExportPreset extends PresetSettings {
  id: string;
  name: string;
  built_in: boolean;
  /** The documentation a built-in's format follows. */
  docs: string | null;
}

const GODOT_DOCS = "https://docs.godotengine.org/en/stable/tutorials/assets_pipeline/importing_audio_samples.html";

const BUILT_IN: readonly ExportPreset[] = [
  {
    // "Use WAV for short and repetitive sound effects", most of which "can
    // generally be converted to mono". 44.1 kHz is the engine's own default mix
    // rate, and snake_case file names are its style guide's rule.
    id: "godot",
    name: "Godot",
    format: "wav",
    sample_rate: 44100,
    bit_depth: 16,
    channels: "mono",
    peak_db: -1,
    naming: "{name}",
    name_case: "snake",
    built_in: true,
    docs: GODOT_DOCS,
  },
  {
    // The same page: Ogg Vorbis for music, speech and long effects.
    id: "godot-music",
    name: "Godot music",
    format: "ogg",
    sample_rate: 44100,
    bit_depth: 16,
    channels: "source",
    peak_db: -1,
    naming: "{name}",
    name_case: "snake",
    built_in: true,
    docs: GODOT_DOCS,
  },
  {
    // Imports WAV, MP3, OGG, AIFF and FLAC, not Opus, and encodes per platform
    // itself, so it gets the lossless source.
    id: "unity",
    name: "Unity",
    format: "wav",
    sample_rate: 48000,
    bit_depth: 16,
    channels: "source",
    peak_db: -1,
    naming: "{name}",
    name_case: "pascal",
    built_in: true,
    docs: "https://docs.unity.com/en-us/engine/current/manual/audio/files/compatibility",
  },
  {
    // Takes 16- or 24-bit at any rate, converts to 16-bit without dither, and
    // recommends importing 16-bit for that reason.
    id: "unreal",
    name: "Unreal",
    format: "wav",
    sample_rate: 48000,
    bit_depth: 16,
    channels: "source",
    peak_db: -1,
    naming: "{name}",
    name_case: "pascal",
    built_in: true,
    docs: "https://dev.epicgames.com/documentation/en-us/unreal-engine/importing-audio-files",
  },
  {
    // MP3 is the one format offered here that every listed browser plays.
    id: "web",
    name: "Web",
    format: "mp3",
    sample_rate: 44100,
    bit_depth: 16,
    channels: "source",
    peak_db: -1,
    naming: "{name}",
    name_case: "kebab",
    built_in: true,
    docs: "https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Audio_codecs",
  },
  {
    // Android and iOS both decode MP3; Vorbis is Android only.
    id: "mobile",
    name: "Mobile",
    format: "mp3",
    sample_rate: 44100,
    bit_depth: 16,
    channels: "source",
    peak_db: -1,
    naming: "{name}",
    name_case: "snake",
    built_in: true,
    docs: "https://developer.android.com/media/platform/supported-formats",
  },
];

const storedSchema = z.object({ id: z.string(), name: presetNameSchema }).and(presetSettingsSchema);

/** Thrown for a preset id that isn't there; the route answers 404. */
export class NoSuchPreset extends Error {
  constructor(id: string) {
    super(`No export preset with id ${id}`);
    this.name = "NoSuchPreset";
  }
}

export class PresetStore {
  private readonly path: string;

  constructor(profileRoot: string) {
    this.path = join(profileRoot, "export-presets.json");
  }

  /** The built-ins, and the saved presets that can be read. A damaged file
   *  must not take the built-ins with it. */
  list(): ExportPreset[] {
    let entries: unknown[] = [];
    try {
      entries = this.stored();
    } catch (exc) {
      getLogger("export-presets").warning((exc as Error).message);
    }
    const custom = entries.flatMap((entry) => {
      const parsed = storedSchema.safeParse(entry);
      return parsed.success ? [{ ...parsed.data, built_in: false, docs: null }] : [];
    });
    return [...BUILT_IN.map((p) => ({ ...p })), ...custom];
  }

  get(id: string): ExportPreset {
    const found = this.list().find((p) => p.id === id);
    if (!found) throw new NoSuchPreset(id);
    return found;
  }

  create(name: string, settings: PresetSettings): ExportPreset {
    const entries = this.stored();
    this.checkName(name, null);
    const id = randomUUID();
    this.write([...entries, { ...settings, id, name }]);
    return { ...settings, id, name, built_in: false, docs: null };
  }

  replace(id: string, name: string, settings: PresetSettings): ExportPreset {
    const entries = this.stored();
    this.mustBeCustom(id);
    this.checkName(name, id);
    this.write(entries.map((e) => (idOf(e) === id ? { ...settings, id, name } : e)));
    return { ...settings, id, name, built_in: false, docs: null };
  }

  delete(id: string): void {
    const entries = this.stored();
    this.mustBeCustom(id);
    this.write(entries.filter((e) => idOf(e) !== id));
  }

  private mustBeCustom(id: string): void {
    if (this.get(id).built_in) throw new ModelError("Built-in presets can't be changed. Save a copy under another name.");
  }

  private checkName(name: string, ownId: string | null): void {
    const taken = this.list().some((p) => p.id !== ownId && p.name.toLowerCase() === name.toLowerCase());
    if (taken) throw new ModelError(`There is already a preset called ${name}.`);
  }

  /** The file's entries as written, including any this version can't use, so
   *  that a save keeps them. Throws rather than answer an unreadable file with
   *  an empty list, which the next save would write over it. */
  private stored(): unknown[] {
    if (!existsSync(this.path)) return [];
    let raw: unknown;
    try {
      raw = JSON.parse(readFileSync(this.path, "utf-8"));
    } catch {
      raw = null;
    }
    if (!Array.isArray(raw)) throw new ModelError(`Could not read the saved presets in ${this.path}.`);
    return raw;
  }

  private write(entries: unknown[]): void {
    const tmp = `${this.path}.tmp`;
    writeFileSync(tmp, JSON.stringify(entries, null, 2), "utf-8");
    renameSync(tmp, this.path);
  }
}

const idOf = (entry: unknown): unknown => (entry as { id?: unknown } | null)?.id;
